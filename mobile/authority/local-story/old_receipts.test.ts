// A save past the receipts it keeps (save.md, Receipts), through the real authority: what a press at
// the edge deletes goes in its own transaction, and a command is never decided twice.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { newWorld } from '../../../kernel/ts/src/index.ts';
import { elapsedBundle, sqliteHost } from './__tests__/elapsed-host.test.ts';
import { openStory, type Reply, type Saved } from './authority.ts';
import { cartridgeOf, CONTEXT, SEED } from './session.ts';

const bundle = elapsedBundle();
const fresh = newWorld(cartridgeOf(bundle), CONTEXT as never, SEED as never);
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const press = (n: number, action_key: string) => ({
  ...{ invocation_id: id(n), actor_id: fresh.character, action_key, target_ids: [], input: {} },
});
const look = (n: number) => press(n, 'look');

function open(path: string) {
  const p = sqliteHost(path);
  const story = openStory(p.db, [{ content_hash: bundle.sha256, fresh }], p.host);
  if (story.kind !== 'open') throw new Error(story.kind);
  const has = (n: number) =>
    !!p.sql.prepare('SELECT 1 FROM receipt WHERE invocation_id = ?').get(id(n));
  const revision = () => p.sql.prepare('SELECT revision FROM head').get()!.revision;
  const entries = () =>
    p.sql
      .prepare('SELECT record FROM trace WHERE command_id IS NOT NULL ORDER BY rowid')
      .all()
      .map((r) => JSON.parse(r.record as string).data.command.payload)
      .map((c) => (c.type === 'elapsed' ? [c.from, c.until] : c.type));
  return { ...p, story, has, revision, entries };
}
const tick = (p: ReturnType<typeof open>) => {
  p.clock.wall += 250; // 12.5 game seconds
  p.clock.mono += 250;
  p.story.pulse('active', p.story.runId());
};
const first = (p: ReturnType<typeof open>) =>
  assert.equal((p.story.invoke(look(1)) as Saved).revision, 1);
/** A save whose next press pushes its first receipt, press 1 (a Look), out of the window: 1,000 receipts,
 * the rest copies of a refusal the kernel gave (press 2: no such action). */
function edge(t: TestContext, begin = first) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-old-receipts-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'save.db');
  const p = open(path);
  begin(p);
  assert.equal(((p.story.invoke(press(2, 'dance')) as Saved).decision as { kind: string }).kind, 'rejected'); // prettier-ignore
  p.sql
    .exec(`INSERT INTO receipt WITH RECURSIVE n(i) AS (SELECT 3 UNION ALL SELECT i + 1 FROM n WHERE i < 1000)
    SELECT scope, 'copy-' || i, 'copy-' || i, actor_id, intent_digest_version, intent_digest, command, revision, response
    FROM receipt, n WHERE invocation_id = '${id(2)}'`);
  p.sql.close();
  return path;
}

// The child of the kill test: `kill <save> before|after` presses 3 and SIGKILLs itself at its COMMIT.
if (process.argv[2] === 'kill') {
  const [path, when] = process.argv.slice(3) as [string, string];
  const p = open(path);
  const exec = p.db.execSync.bind(p.db);
  p.db.execSync = (q: string) => {
    if (q === 'COMMIT' && when === 'before') process.kill(process.pid, 'SIGKILL');
    exec(q);
    if (q === 'COMMIT') process.kill(process.pid, 'SIGKILL');
  };
  p.story.invoke(look(3));
  process.exit(1); // not killed: the parent sees no SIGKILL
}

// Breaks: a press whose receipt is gone is decided a second time, now or after a reopen; or one whose
// receipt is kept, or the newest, no longer replays.
test('a retry replays while its receipt is kept, and after that is refused, never decided again', (t) => {
  const path = edge(t);
  const p = open(path);
  const again = (r: Reply) => [r.kind, (r as Saved).replay, (r as Saved).revision];
  assert.deepEqual(again(p.story.invoke(look(1))), ['saved', true, 1]);
  assert.deepEqual(again(p.story.invoke(look(3))), ['saved', false, 2]);
  assert.equal(p.has(1), false);
  for (const q of [p, open(path)]) {
    assert.deepEqual(q.story.invoke(look(1)), { kind: 'stale_view' });
    assert.deepEqual(again(q.story.invoke(look(3))), ['saved', true, 2]);
    assert.equal(q.revision(), 2);
    q.sql.close();
  }
});

// Breaks: the old receipt goes in a transaction of its own, before the press's or after it, so a kill,
// a failed COMMIT or an unknown one leaves the one without the other.
for (const [name, committed] of [
  ['a kill before COMMIT', false],
  ['a kill after COMMIT', true],
  ['a failed COMMIT', false],
  ['a lost acknowledgement', true],
] as const)
  test(`${name} at the edge leaves ${committed ? 'the new' : 'the old'} save, and the retry settles`, (t) => {
    const path = edge(t);
    if (name.startsWith('a kill')) {
      const when = committed ? 'after' : 'before';
      const { signal } = spawnSync(process.execPath, [fileURLToPath(import.meta.url), 'kill', path, when]); // prettier-ignore
      assert.equal(signal, 'SIGKILL');
    } else {
      const p = open(path);
      p.sql.exec('PRAGMA foreign_keys = ON; CREATE TABLE parent(id INTEGER PRIMARY KEY); CREATE TABLE child(id INTEGER REFERENCES parent(id) DEFERRABLE INITIALLY DEFERRED)'); // prettier-ignore
      p.fault.kind = committed ? 'lost' : 'failed';
      p.fault.armed = true;
      assert.deepEqual(p.story.invoke(look(3)), { kind: 'pending' });
      p.sql.close();
    }
    const q = open(path);
    assert.deepEqual(
      [q.has(1), q.has(3), q.revision()],
      [!committed, committed, committed ? 2 : 1],
    );
    const retry = q.story.invoke(look(3)) as Saved;
    assert.deepEqual([retry.replay, retry.revision], [committed, 2]);
    assert.deepEqual([q.has(1), q.has(3)], [false, true]);
    q.sql.close();
  });

// Breaks: a catch-up takes an entry whose receipt was dropped for the tick a longer one absorbed, and
// erases the trace of everything older than the window.
test("a catch-up keeps the trace's old entries and swaps only the absorbed tick", (t) => {
  const p = open(edge(t));
  p.story.invoke(look(3)); // drops press 1
  [p, p].forEach(tick); // the second absorbs the first: the trace is behind
  p.story.invoke(look(4));
  assert.equal(p.has(1), false);
  assert.deepEqual(p.entries(), ['look', 'look', [64_800, 64_825], 'look']);
  p.sql.close();
});

// Breaks: once trace writes have failed for longer than the window, the next catch-up takes the last
// entry it did write for an absorbed tick, as its receipt is gone too, and each press erases one more.
for (const [name, begin, entry] of [
  ['press', first, 'look'],
  ['tick', tick, [64_800, 64_812]],
] as const)
  test(`a ${name} the trace wrote stays when its receipt went before a catch-up`, (t) => {
    const p = open(edge(t, begin));
    p.sql.exec("CREATE TRIGGER full BEFORE INSERT ON trace BEGIN SELECT RAISE(FAIL, 'full'); END");
    p.story.invoke(look(3));
    p.sql.exec('DROP TRIGGER full');
    assert.equal(p.sql.prepare('SELECT min(rowid) AS n FROM receipt').get()!.n, 2);
    p.story.invoke(look(4));
    assert.deepEqual(p.entries(), [entry, 'look', 'look']);
    p.sql.close();
  });

// size: allow 530, one file of real damage to one pair of names; its helpers are used by every test
// The daily spare copy (docs/system/save.md, The spare copy) on real files: real SQLite, a real rename for the phone's
// move, real damage, and a process killed at each step. Days are local ones: the clock starts a second before midnight.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  truncateSync,
  writeFileSync,
  writeSync,
  closeSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundled, elapsedBundle } from './__tests__/elapsed-host.test.ts';
import { localSession, type Bundled } from './session.ts';
import type { Files } from './spare.ts';
import type { Db } from './store.ts';

const DEC31 = new Date(2026, 11, 31, 23, 59, 59).getTime();
const JAN1 = DEC31 + 2000;
const bundle = elapsedBundle();
const otherWords = () => {
  const c = JSON.parse(bundle.canonical);
  c.text[Object.keys(c.text)[0]!] = 'Other words.';
  return bundled(c);
};
const otherRules = () => elapsedBundle({ rate: 60 });

/** One run of the app on the save in `dir`. `step` is told each statement and file operation before it happens. */
function launch(
  dir: string,
  wall: number,
  {
    b = bundle as Bundled,
    step = (_: string) => {},
    move = renameSync,
    given = (_: DatabaseSync) => {}, // the connection as SQLite hands it over
  } = {},
) {
  const path = (suffix: string) => join(dir, `save.db${suffix}`);
  const held: { sql?: DatabaseSync } = {};
  const adapt = (sql: DatabaseSync): Db & { closeSync(): void } => ({
    execSync: (q) => (step(q), void sql.exec(q)),
    runSync: (q, ...p) => (step(q), sql.prepare(q).run(...p)),
    getFirstSync: <T>(q: string, ...p: (string | number | null)[]) =>
      (sql.prepare(q).get(...p) ?? null) as T | null,
    getAllSync: <T>(q: string, ...p: (string | number | null)[]) => sql.prepare(q).all(...p) as T[],
    isInTransactionSync: () => sql.isTransaction,
    closeSync: () => (step('close'), sql.close()),
  });
  const close = () => {
    if (held.sql?.isOpen) held.sql.close();
    held.sql = undefined;
  };
  const files: Files = {
    path,
    open: (suffix) => (step(`open ${suffix}`), adapt(new DatabaseSync(path(suffix)))),
    remove: (suffix) => (step(`remove ${suffix}`), rmSync(path(suffix), { force: true })),
    keep() {
      close();
      step('keep');
      move(path(''), path('.kept'));
    },
  };
  const session = localSession(
    () => {
      step('open');
      given((held.sql = new DatabaseSync(path(''))));
      return adapt(held.sql);
    },
    () => (close(), step('remove'), rmSync(path(''))),
    b,
    {
      kernel_version: `loka-kernel@${'0'.repeat(40)}`,
      newId: randomUUID,
      time: { wall: () => wall, monotonic: () => 0 },
    },
    files,
  );
  return { session, close, sql: () => held.sql! };
}
type App = ReturnType<typeof launch>;
const press = ({ session }: App) =>
  assert.equal(
    session.game()!.invoke({ action_key: 'look' as never, target_ids: [], input: {} }).kind,
    'saved',
  );
const run = ({ sql }: App) => sql().prepare('SELECT run_id FROM save').get()!.run_id;
const names = (dir: string) => readdirSync(dir).sort();
const day = (dir: string, suffix: string) => {
  const sql = new DatabaseSync(join(dir, `save.db${suffix}`)); // not read-only: a killed process's journal rolls back
  try {
    return Number(sql.prepare('PRAGMA user_version').get()!.user_version);
  } finally {
    sql.close();
  }
};
/** Zeroes `length` bytes of the save: the header (not a database), or any other page (malformed). */
const zero = (file: string, at: number, length: number) => {
  const fd = openSync(file, 'r+');
  writeSync(fd, Buffer.alloc(length), 0, length, at);
  closeSync(fd);
};
const header = (dir: string) => zero(join(dir, 'save.db'), 0, 100);
/** Zeroes the first page of one table or index of an open save. */
const page = (sql: DatabaseSync, name: string) => {
  const { n } = sql.prepare('SELECT rootpage AS n FROM sqlite_master WHERE name = ?').get(name)!;
  const size = Number(sql.prepare('PRAGMA page_size').get()!.page_size);
  zero(sql.location()!, (Number(n) - 1) * size, size);
  sql.exec('PRAGMA shrink_memory'); // else SQLite reads and copies its own sound cache
};

/** A played save with its copy of December 31; `id` is its run. */
function played(t: { after(f: () => void): void }) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-spare-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const app = launch(dir, DEC31);
  press(app);
  app.session.copy();
  const id = run(app);
  assert.deepEqual(names(dir), ['save.db', 'save.db.a']);
  assert.equal(day(dir, '.a'), 20261231);
  return { dir, app, id };
}

// Breaks: a copy at every hide; yesterday's kept beside today's; the save's own settings left to SQLite's defaults or
// slowed by the copy's full sync.
test('the first hide of a day makes one copy, the next day replaces it, and the save keeps its settings', (t) => {
  const { dir, app } = played(t);
  const made = statSync(join(dir, 'save.db.a')).mtimeMs;
  press(app);
  app.session.copy();
  assert.equal(statSync(join(dir, 'save.db.a')).mtimeMs, made);
  app.close();
  const next = launch(dir, JAN1, {
    given: (sql) => sql.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = OFF'),
  });
  next.session.copy();
  assert.deepEqual(names(dir), ['save.db', 'save.db.b']);
  assert.equal(day(dir, '.b'), 20270101);
  const set = (name: string) => next.sql().prepare(`PRAGMA ${name}`).get()![name];
  assert.deepEqual([set('journal_mode'), set('synchronous'), set('fullfsync')], ['delete', 2, 0]);
  next.close();
});

// Breaks: a save that cannot be opened, or read, takes the place of the good copy on a new day; or the copy is
// marked before the game has opened it (SQLite finds no fault in the first of these saves).
test('a bad save never replaces the good copy', (t) => {
  const unparsed = (sql: DatabaseSync) => void sql.exec("UPDATE receipt SET response = '{'");
  const unread = (sql: DatabaseSync) => page(sql, 'state_row');
  for (const damage of [unparsed, unread]) {
    const { dir, app, id } = played(t);
    app.close();
    const good = readFileSync(join(dir, 'save.db.a'));
    const next = launch(dir, JAN1); // opens sound, and is damaged while it is played
    damage(next.sql());
    next.session.copy();
    next.close();
    assert.deepEqual(names(dir), ['save.db', 'save.db.a'], damage.name);
    assert.deepEqual(readFileSync(join(dir, 'save.db.a')), good, damage.name);
    const offered = launch(dir, JAN1);
    assert.equal(offered.session.failed()?.spare, 20261231, damage.name);
    offered.session.restore();
    assert.equal(run(offered), id);
    offered.close();
  }
});

// Breaks: a file that is gone or empty starts a new game without a word beside a good copy; or a first install, with no
// copy or only a damaged one, is refused.
test('a lost save is refused beside its copy; with no copy it is a new game', (t) => {
  const { dir, app, id } = played(t);
  app.close();
  const save = join(dir, 'save.db');
  for (const lose of [() => rmSync(save), () => truncateSync(save)]) {
    lose();
    const lost = launch(dir, JAN1);
    assert.equal(lost.session.game(), undefined);
    assert.equal(lost.session.failed()!.kind, 'save_corrupt');
    assert.equal(lost.session.failed()!.startOver, true);
    lost.session.restore();
    assert.equal(run(lost), id);
    lost.close();
    assert.ok(!existsSync(`${save}.kept`)); // an empty file is nothing to keep
  }
  rmSync(save);
  zero(`${save}.a`, 0, 100);
  const first = launch(dir, JAN1);
  assert.ok(first.session.game(), JSON.stringify(first.session.failed()));
  first.close();
  assert.deepEqual(names(dir), ['save.db']); // looking for copies leaves none behind
});

// Breaks: a damaged page the open meets late offers no copy; the damaged save deleted; the wrong run opened; the copy spent by the press; the restored save, still marked
// with the copy's day, offered or copied wrongly later.
test('the offered copy plays on, and the damaged save is kept beside it', (t) => {
  const { dir, app, id } = played(t);
  press(app);
  page(app.sql(), 'sqlite_autoindex_receipt_1'); // read after the story opened: SQLite's own error, no save_corrupt
  app.close();
  const damaged = readFileSync(join(dir, 'save.db'));
  const at = launch(dir, DEC31);
  assert.equal(at.session.failed()!.spare, 20261231);
  at.session.restore();
  assert.equal(at.session.failed(), undefined);
  assert.equal(run(at), id);
  assert.equal(at.sql().prepare('SELECT count(*) AS n FROM receipt').get()!.n, 1); // the press after the copy is lost
  press(at);
  at.close();
  assert.deepEqual(readFileSync(join(dir, 'save.db.kept')), damaged);
  const next = launch(dir, JAN1);
  next.session.copy();
  next.close();
  assert.deepEqual(names(dir), ['save.db', 'save.db.b', 'save.db.kept']);
  header(dir);
  const again = launch(dir, JAN1);
  assert.equal(again.session.failed()!.spare, 20270101);
  again.session.restore();
  assert.ok(Number(again.sql().prepare('SELECT count(*) AS n FROM receipt').get()!.n) >= 2);
  again.close();
});

// Breaks: a failed move loses the page's offer, or the half or empty file a failed restore leaves is set aside over the damaged
// save on the second press.
test('a restore that fails is offered again and never loses the kept save', (t) => {
  const { dir, app, id } = played(t);
  app.close();
  header(dir);
  const damaged = readFileSync(join(dir, 'save.db'));
  let fail = 'move';
  const save = join(dir, 'save.db');
  const at = launch(dir, JAN1, {
    move: (from, to) => {
      if (fail === 'move') throw new Error('no space');
      renameSync(from, to);
    },
    step: (q) => {
      if (fail !== 'write' || !q.includes('VACUUM')) return;
      writeFileSync(save, 'half a file');
      throw new Error('no space');
    },
  });
  for (fail of ['move', 'write']) {
    at.session.restore();
    assert.equal(at.session.game(), undefined, fail);
    assert.equal(at.session.failed()!.spare, 20261231, fail);
  }
  fail = '';
  at.session.restore();
  assert.equal(run(at), id);
  assert.deepEqual(readFileSync(join(dir, 'save.db.kept')), damaged);
  at.close();
});

// Breaks: an offer over a save with nothing wrong with it, which the press would put an older game in the place of.
test('no copy is offered where the save is sound', (t) => {
  const { dir, app } = played(t);
  const refused = (at: App) => {
    assert.equal(at.session.game(), undefined);
    assert.equal(at.session.failed()!.spare, undefined);
    at.session.restore(); // and a press that should not be there does nothing
    at.close();
    return at.session.failed()!.kind;
  };
  app.close();
  const before = readFileSync(join(dir, 'save.db'));
  assert.equal(refused(launch(dir, JAN1, { b: otherRules() })), 'pinned_release_missing');
  const closed = (sql: DatabaseSync) => sql.close(); // an open that fails for another reason
  assert.equal(refused(launch(dir, JAN1, { given: closed })), undefined);
  assert.deepEqual(readFileSync(join(dir, 'save.db')), before);
  const sql = new DatabaseSync(join(dir, 'save.db'));
  sql.exec("UPDATE save SET format = 'loka-save-v9'");
  sql.close();
  assert.equal(refused(launch(dir, JAN1)), 'unsupported_save_format');
  assert.ok(!existsSync(join(dir, 'save.db.kept')));
});

// Breaks: a copy of the same rules in other words is not offered after an update; one the game refuses is offered, then
// refused after the press, or deleted, or hides the older copy that would open.
test('an update: a copy of other words is offered, one of other rules is not and stays', (t) => {
  const { dir, app, id } = played(t);
  app.close();
  header(dir);
  const refused = launch(dir, JAN1, { b: otherRules() });
  assert.equal(refused.session.failed()!.kind, 'save_corrupt'); // as without a copy beside it
  assert.equal(refused.session.failed()!.spare, undefined);
  assert.equal(refused.session.failed()!.startOver, true);
  refused.close();
  assert.ok(names(dir).includes('save.db.a'));
  const newer = new DatabaseSync(join(dir, 'save.db.b'));
  newer.exec('PRAGMA user_version = 20270101; CREATE TABLE of_no_game (x)');
  newer.exec("CREATE TABLE save AS SELECT 'loka-save-v9' AS format");
  newer.close();
  const at = launch(dir, JAN1, { b: otherWords() });
  assert.equal(at.session.failed()!.spare, 20261231);
  at.session.restore();
  assert.equal(run(at), id);
  at.close();
  assert.ok(names(dir).includes('save.db.b'));
});

// Breaks: a new game offers the old run, after Start over in place or over a file it had to delete; or the old run's
// copy stops the new game's own on the same day.
test('Start over takes the copies and the kept save with it', (t) => {
  for (const unreadable of [false, true]) {
    const { dir, app, id } = played(t);
    copyFileSync(join(dir, 'save.db'), join(dir, 'save.db.kept'));
    app.close();
    if (unreadable) header(dir);
    const at = launch(dir, DEC31);
    assert.equal(at.session.startOver(), undefined);
    assert.notEqual(run(at), id);
    assert.deepEqual(names(dir), ['save.db']);
    at.session.copy();
    const fresh = run(at);
    at.close();
    header(dir);
    const damaged = launch(dir, DEC31);
    damaged.session.restore();
    assert.equal(run(damaged), fresh);
    damaged.close();
  }
});

// Breaks: Start over pressed on a save that broke in play deletes its copy before the player has heard of one, or a
// Start over that the save refused forgets the copies of the game it left standing.
test('damage met in play: Start over first offers the copy, and only a new game takes the copies', (t) => {
  const { dir, app, id } = played(t);
  page(app.sql(), 'receipt');
  assert.equal(app.session.startOver(), undefined);
  assert.equal(app.session.game(), undefined);
  assert.equal(app.session.failed()!.spare, 20261231);
  app.session.restore();
  assert.equal(run(app), id);
  const other = new DatabaseSync(join(dir, 'save.db'));
  other.exec("UPDATE save SET run_id = 'another'");
  other.close();
  app.session.startOver();
  assert.equal(day(dir, '.a'), 20261231);
  app.close();
});

// Breaks: a copy that cannot be opened just now is taken for a refused one, and Start over, offered alone, deletes it.
test('a good copy that cannot be opened now is never started over', (t) => {
  // EXCLUSIVE: its day cannot be read. IMMEDIATE: it reads, and the game's open cannot write.
  for (const lock of ['EXCLUSIVE', 'IMMEDIATE'])
    for (const inPlay of [false, true]) {
      const where = `${lock}, in play: ${inPlay}`;
      const { dir, app, id } = played(t);
      app.close();
      const other = new DatabaseSync(join(dir, 'save.db.a'));
      if (!inPlay) {
        header(dir);
        other.exec(`BEGIN ${lock}`);
      }
      const at = launch(dir, JAN1);
      if (inPlay) {
        page(at.sql(), 'receipt');
        other.exec(`BEGIN ${lock}`);
      }
      const said = at.session.startOver();
      assert.match(inPlay ? said! : at.session.failed()!.message!, /locked/, where);
      assert.ok(!at.session.failed()?.startOver, where);
      other.exec('ROLLBACK');
      other.close();
      assert.equal(day(dir, '.a'), 20261231, where);
      let then = at;
      if (inPlay) at.session.startOver();
      else {
        at.close();
        then = launch(dir, JAN1);
      }
      assert.equal(then.session.failed()!.spare, 20261231, where);
      then.session.restore();
      assert.equal(run(then), id, where);
      then.close();
    }
});

// Breaks: a save whose identity was damaged in play is taken for a new game, and the next hide deletes its good copy or
// puts an empty game in its place.
test('a hide after the save lost its identity in play keeps the good copy', (t) => {
  for (const wall of [DEC31, JAN1])
    for (const damage of ['run', 'emptied']) {
      const { dir, app, id } = played(t);
      app.close();
      const at = launch(dir, wall);
      if (damage === 'run') {
        const other = new DatabaseSync(join(dir, 'save.db'));
        const digit = String(id).startsWith('0') ? '1' : '0';
        other.prepare('UPDATE save SET run_id = ?').run(digit + String(id).slice(1));
        other.close();
      } else {
        truncateSync(join(dir, 'save.db'));
        at.sql().exec('PRAGMA shrink_memory');
      }
      at.session.copy();
      at.close();
      const then = launch(dir, JAN1);
      then.session.restore();
      assert.equal(run(then), id, `${damage} ${wall}`);
      then.close();
    }
});

// Breaks: looking for the second name, which fails on a full disk, hides the good copy under the first.
test('a name that cannot be read hides no good copy under the other', (t) => {
  const { dir, app, id } = played(t);
  app.close();
  header(dir);
  const step = (q: string) => {
    if (q === 'open .b') throw new Error('unable to open database file');
  };
  const at = launch(dir, JAN1, { step });
  at.session.restore();
  assert.equal(run(at), id);
  at.close();
});

// Breaks: the only copy, which could not be read just now, makes way for one that then fails too.
test('an only copy that cannot be read is not replaced', (t) => {
  const { dir, app } = played(t);
  app.close();
  const step = (q: string) => {
    if (q === 'open .a') throw new Error('unable to open database file');
  };
  const at = launch(dir, JAN1, { step });
  at.session.copy();
  at.close();
  assert.equal(day(dir, '.a'), 20261231);
});

// Breaks: an app stopped between the new game and the forgetting keeps the old run's copy as the new game's for the day.
test('a copy the last Start over left behind is replaced by the new game on its first hide', (t) => {
  const { dir, app, id } = played(t);
  copyFileSync(join(dir, 'save.db'), join(dir, 'save.db.kept'));
  app.close();
  const step = (q: string) => {
    if (q === 'remove .a') throw new Error('stopped');
  };
  const stopped = launch(dir, DEC31, { step });
  stopped.session.startOver();
  const fresh = run(stopped);
  assert.notEqual(fresh, id);
  stopped.close();
  const at = launch(dir, DEC31);
  at.session.copy();
  at.close();
  assert.deepEqual(names(dir), ['save.db', 'save.db.b']);
  header(dir);
  const damaged = launch(dir, DEC31);
  damaged.session.restore();
  assert.equal(run(damaged), fresh);
  damaged.close();
});

// The child of the test below: does one job on the save in KILL_DIR and is killed before its KILL_AT-th step.
if (process.env.KILL_DIR) {
  let left = Number(process.env.KILL_AT);
  const step = () => void (left-- === 0 && process.kill(process.pid, 'SIGKILL'));
  const at = launch(process.env.KILL_DIR, JAN1, { b: otherWords(), step });
  at.session.copy();
  at.session.restore();
  assert.ok(at.session.game());
  process.exit(0);
}

// Breaks: a moment without a good copy or the good save: the old copy removed before the new one is marked, a copy
// marked before it is whole, an offer that spoils the copy it opens (its pin moves, time away is added), a restore
// that cannot be pressed again; a save played on from a copy handing its old mark to a copy not yet opened; the older of two good copies offered.
test('a process killed at any step of copying, offering or restoring leaves a copy the game opens', (t) => {
  for (const job of ['copy', 'restore']) {
    const { dir: from, app, id } = played(t);
    press(app);
    app.sql().exec('PRAGMA user_version = 20261231'); // as a save played on from that copy has
    app.close();
    if (job === 'restore') header(from);
    let killed = 0;
    for (let at = 0, done = false; !done; at++) {
      const dir = mkdtempSync(join(tmpdir(), 'loka-spare-kill-'));
      for (const name of names(from)) copyFileSync(join(from, name), join(dir, name));
      const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], {
        env: { ...process.env, KILL_DIR: dir, KILL_AT: String(at), NODE_TEST_CONTEXT: undefined },
        encoding: 'utf8',
      });
      done = child.status === 0;
      assert.ok(done || child.signal === 'SIGKILL', child.stderr);
      if (!done) killed++;
      const where = `${job}, killed before step ${at}: ${names(dir)}`;
      const days = ['.a', '.b'].filter((x) => existsSync(join(dir, `save.db${x}`))).map((x) => day(dir, x)); // prettier-ignore
      const good = days.filter(Boolean).sort();
      assert.ok(good.length && new Set(good).size === good.length, `${where}: ${days}`);
      const opens = launch(dir, JAN1, { b: otherWords() });
      if (job === 'copy') assert.ok(opens.session.game(), where); // the good save
      opens.session.restore();
      assert.equal(run(opens), id, where);
      opens.close();
      header(dir); // and now it is damaged: its copy is there
      const offered = launch(dir, JAN1, { b: otherWords() });
      assert.equal(offered.session.failed()!.spare, good.at(-1), where);
      offered.session.restore();
      assert.equal(run(offered), id, where);
      offered.close();
      rmSync(dir, { recursive: true, force: true });
    }
    assert.ok(killed > 10, `${job}: ${killed} steps`);
  }
});

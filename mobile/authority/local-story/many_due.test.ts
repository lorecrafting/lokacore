// Many timers due at one instant, through the real driver and a reopened save (mechanics.md,
// schedule@1). The ferry world's one routine and `n - 1` hourly restocks, all due 19:00.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { bundled, coldReopen, elapsedBundle, elapsedHost } from './__tests__/elapsed-host.test.ts';

const F = 'ferry_sampler@0.0.1';
const ref = (kind: string, key: string) => ({
  cartridge_id: 'ferry_sampler',
  cartridge_version: '0.0.1',
  kind,
  key,
});
const at = (key: string) => ({ in: 'room', room: ref('room', key) });

// Each restock moves `per` things; `rules` rules answer each hour, each with a step an hour later.
function timers(n: number, per = 1, rules = 0) {
  const c = JSON.parse(elapsedBundle().canonical);
  c.replenish = {};
  const store = { ...c.rooms[`${F}:room/village_green`], key: 'store', exits: {} };
  c.rooms[`${F}:room/store`] = store; // away from the player, whose page is slow in a crowded room
  for (let i = 1; i < n; i++) {
    const keys = Array.from({ length: per }, (_, k) => `sack_${i}_${k}`);
    for (const key of keys)
      c.items[`${F}:item/${key}`] = {
        ...c.items[`${F}:item/lantern`],
        key,
        location: at('store'),
      };
    c.replenish[`${F}:replenish/sack_${i}`] = {
      key: `sack_${i}`,
      items: keys.map((key) => ref('item', key)),
      from: at('store'),
      to: at('village_green'),
      cap: per,
      count: per,
      every: 3600,
    };
  }
  c.reactions ??= {};
  if (rules) {
    c.manifest.requires.capabilities.reaction = c.lock.capabilities.reaction = 1;
    const value_type = { type: 'int', default: 0, minimum: 0, maximum: 1000 };
    const fact = { version: 1, key: 'tolls', meaning: 'tolls', scopes: ['instance'], value_type };
    c.facts[`${F}:fact/tolls`] = fact;
  }
  for (let i = 0; i < rules; i++)
    c.reactions[`${F}:reaction/toll_${i}`] = {
      key: `toll_${i}`,
      on: { event: 'clock_hour' },
      after: 3600,
      steps: [{ op: 'fact.adjust', fact: ref('fact', 'tolls'), amount: 1 }],
    };
  return bundled(c);
}

// Breaks: a due job's own next run spends `created_jobs`, so 65 jobs of one instant fault at every
// tick and time never moves again; or the count that does bind (`pending_jobs`, 1,024) is
// off by one, or a save past it reopens without its timers. Over it time stays, as nothing may run
// a part of an instant: the compiler refuses such a world (TIMERS_CROWDED).
// Or the due jobs share one budget: 500 restocks of 7 things pass `operations` together, and 65
// rules answering one hour pass `created_jobs`.
for (const [n, moves, per, rules] of [
  [65, true, 1, 0],
  [1023, true, 1, 0],
  [1024, true, 1, 0],
  [1025, false, 1, 0],
  [501, true, 7, 0],
  [1, true, 1, 65],
] as const)
  test(`${n} timers of ${per} and ${rules} rules due at one instant ${moves ? 'all run' : 'fault'}, and the save reopens`, (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'loka-many-due-'));
    t.after(() => rmSync(dir, { recursive: true }));
    const path = join(dir, 'save.db');
    const bundle = timers(n, per, rules);
    const p = elapsedHost(path, undefined, bundle);
    p.game.pulse('active');
    p.clock.wall += 80_000; // 4,000 game seconds from 18:00
    p.clock.mono += 80_000;
    let status = p.game.pulse('active');
    for (let i = 0; i < 5 && status.kind === 'catching_up'; i++) status = p.game.pulse('drain');
    assert.equal(status.kind, moves ? 'ready' : 'fault');
    const live = p.game.world().state;
    p.sql.close();

    const q = elapsedHost(path, p.clock, bundle);
    const { state, roomIds, entityIds } = q.game.world();
    assert.deepEqual(state, live);
    assert.equal(state.clock, moves ? 68_800 : 64_800);
    const pending = Object.values(state.jobs!).filter((j) => j.status === 'pending');
    assert.equal(pending.length, n + (rules && rules + 1)); // and the hour's own job
    const green = roomIds[`${F}:room/village_green`];
    const moved = Object.entries(entityIds).filter(
      ([key, id]) => key.includes('item/sack_') && state.containers[id!] === green,
    );
    assert.equal(moved.length, moves ? (n - 1) * per : 0);
    q.sql.close();
  });

const HOUR = 72_000; // one game hour in real milliseconds, at rate 50
type Host = ReturnType<typeof elapsedHost>;
function tick(p: Host, ms = HOUR) {
  p.clock.wall += ms;
  p.clock.mono += ms;
  let { kind } = p.game.pulse('active');
  while (kind === 'catching_up') kind = p.game.pulse('drain').kind;
  return kind;
}
const saved = (p: Host): Record<string, any> =>
  Object.fromEntries(
    p.sql
      .prepare("SELECT key, value FROM state_row WHERE section = 'jobs'")
      .all()
      .map((r) => [r.key, JSON.parse(r.value as string)]),
  );
const folder = (t: TestContext) => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-finished-jobs-'));
  t.after(() => rmSync(dir, { recursive: true }));
  return join(dir, 'save.db');
};

// Breaks: a finished job's row stays in memory or in the file, one more every hour; the file keeps
// other rows than the memory; or a replay of the receipts gives another state than the rows.
test('a week of hourly timers saves only the three that wait', (t) => {
  const path = folder(t);
  const bundle = timers(3); // one routine and two restocks, each with one next run
  const p = elapsedHost(path, undefined, bundle);
  tick(p, 0);
  for (let hour = 1; hour <= 168; hour++) {
    assert.equal(tick(p), 'ready');
    assert.equal(Object.keys(saved(p)).length, 3, `hour ${hour}`);
    assert.deepEqual(p.game.world().state.jobs, saved(p), `hour ${hour}`);
  }
  assert.equal(p.game.world().state.clock, 64_800 + 168 * 3600);
  p.sql.close();
  coldReopen(path, bundle);
});

// Breaks: load refuses the finished rows that a save from before this rule holds, or the next
// decision faults on them.
test('a save that still holds finished rows opens and its timers go on', (t) => {
  const path = folder(t);
  const bundle = timers(3);
  const p = elapsedHost(path, undefined, bundle);
  tick(p, 0);
  const [row] = Object.values(saved(p)).filter((j) => j.job.kind === 'replenish');
  for (const [i, status] of ['completed', 'cancelled'].entries())
    p.sql
      .prepare("INSERT INTO state_row VALUES ('jobs', ?, ?)")
      .run(
        `00000000-0000-4000-8000-00000000000${i}`,
        JSON.stringify({ ...row, status, due_time: 60_000 }),
      );
  p.sql.close();
  const q = elapsedHost(path, p.clock, bundle);
  assert.equal(tick(q), 'ready');
  const status = Object.values(saved(q)).map((j) => j.status);
  assert.deepEqual(status.sort(), ['cancelled', 'completed', 'pending', 'pending', 'pending']);
  q.sql.close();
});

// Breaks: the save keeps every silent hour of a long absence, or drops the hour a day began in, so a
// line told on that day reads as told days before. By hand, from 18:00 of day 1 (64,800 of 86,400):
// 20 hours on is 136,800, day 2; 1,200 more is 4,456,800, 51.6 days, day 52.
test('after 1,200 silent hours each line of the Chronicle is still on its day', (t) => {
  const path = folder(t);
  const bundle = timers(3);
  const p = elapsedHost(path, undefined, bundle);
  tick(p, 0);
  const coil = () =>
    assert.equal(
      p.game.invoke({ action_key: 'coil_rope', target_ids: [], input: {} } as never).kind,
      'saved',
    );
  coil();
  assert.equal(tick(p, 20 * HOUR), 'ready');
  coil();
  assert.equal(tick(p, 1200 * HOUR), 'ready');
  coil();
  const days = (q: Host) => q.game.chronicle().map((e) => e.day);
  assert.deepEqual(days(p), [1, 2, 52]);
  // Two lines and the hour of midnight of day 2, then some of the 50 later midnights.
  const { n } = p.sql.prepare('SELECT count(*) AS n FROM receipt').get()!;
  assert.ok((n as number) > 1002 && (n as number) < 1060, `${n} receipts`);
  p.sql.close();
  const q = elapsedHost(path, p.clock, bundle);
  assert.deepEqual(days(q), [1, 2, 52]);
  q.sql.close();
});

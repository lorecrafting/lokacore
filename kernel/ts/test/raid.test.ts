// size: allow 750, the raid sampler (row 37a) and its delayed reactions (row FD1) share one compiled world with row 38
// Toolbox row 37a on the compiled raid sampler (mechanics.md "Phased world events"): the lunar
// cycle is 2000 units, new at 0, full at 1000; the `raid` rule spawns one `raiders` bundle (cap 2,
// targets 0, wander every hour) at the first full-moon clock_hour while `raided` is false, and
// `calm` clears it at the new moon.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { newWorld, step, stepElapsed } from '../src/index.ts';
import type { DeltaOp } from '../src/contracts.gen.ts';
import type { Cartridge, World } from '../src/runtime/decision.ts';
import { apply } from '../src/runtime/apply.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import { cmp } from '../src/foundation/validate.ts';
import { holds } from '../src/mechanics/policy.ts';
import { cartridgeOf, reload } from './harness.ts';

const scratch = mkdtempSync(join(tmpdir(), 'loka-raid-sampler-'));
let artifact: Uint8Array;
try {
  const file = join(scratch, 'artifact.json');
  execFileSync('mix', ['loka.compile', 'cartridges/raid_sampler', file], {
    cwd: fileURLToPath(new URL('../../../', import.meta.url)),
    stdio: 'pipe',
  });
  artifact = readFileSync(file);
} finally {
  rmSync(scratch, { recursive: true });
}
const VILLAGE = 'raid_sampler@0.0.1:room/village';

const base = cartridgeOf(artifact);
function world(edit?: (c: any) => void, context = '3d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f') {
  const r = reload(base, edit);
  assert.ok(r.ok, JSON.stringify(r));
  return newWorld(r.cartridge as Cartridge, context as never, [1, 2, 3, 4]);
}
let n = 0;
// Advances `hour` units (one hour by default) at a time to `until`, keeping each accepted delta.
function elapsed(w: World, until: number, receipts: DeltaOp[][] = [], hour = 100): World {
  while (w.state.clock < until) {
    const run_id = `aaaaaaaa-0000-4000-8000-${String(++n).padStart(12, '0')}` as never;
    const from = w.state.clock;
    const to = Math.min(until, from - (from % hour) + hour);
    const r = stepElapsed(
      w,
      {
        id: elapsedCommandId(run_id, w.context, from, to) as never,
        world_context_id: w.context,
        payload: { type: 'elapsed', actor_id: w.character, run_id, from, until: to },
      },
      n,
    );
    assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
    if (r.decision.kind === 'accepted') receipts.push([...r.decision.delta.ops]);
    w = r.world;
  }
  return w;
}
const raiders = (w: World) =>
  Object.keys(w.entities).filter(
    (e) => w.state.created?.[e]?.origin.kind === 'spawned' && w.entities[e]!.kind === 'npc',
  );
function act(w: World, payload: object): World {
  const id = `bbbbbbbb-0000-4000-8000-${String(++n).padStart(12, '0')}` as never;
  const r = step(
    w,
    { id, world_context_id: w.context, payload: { actor_id: w.character, ...payload } } as never,
    n,
  );
  assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
  return r.world;
}
const slot = (w: World, n: number) =>
  Object.entries(w.state.population_slots!).find(([k]) => JSON.parse(k).slot === n)![1];
const fact = (w: World, key: string) =>
  Object.entries(w.state.facts ?? {}).find(([k]) => JSON.parse(k).fact.key === key)?.[1];
const raided = (w: World) => fact(w, 'raided') ?? false;

// Breaks: genesis or an hour before the full moon births a raider (the plan's own job, or the
// rule firing outside the full phase).
test('a: no raider before the full moon', () => {
  const w = elapsed(world(), 999);
  assert.deepEqual(raiders(w), []);
  assert.equal(raided(w), false);
});

// Breaks: the reaction drops the spawn step (no raider), births outside the home, or a later
// hour of the same phase spawns again (the once-per-cycle fact not read).
test('b, c: the first full-moon hour births one raider in the village, once', () => {
  let w = elapsed(world(), 1000);
  assert.equal(raiders(w).length, 1);
  assert.equal(w.state.containers[raiders(w)[0]!], w.roomIds[VILLAGE]);
  assert.equal(raided(w), true);
  w = elapsed(w, 1900);
  assert.equal(raiders(w).length, 1);
});

// Breaks: the new moon does not reset the fact (no second raider), or the step ignores the cap
// (a third raider at the third full moon) or faults when no slot is free.
test('d, e: one raider per full moon up to cap 2, then nothing and no fault', () => {
  let w = elapsed(world(), 2000);
  assert.equal(raided(w), false);
  w = elapsed(w, 3000);
  assert.deepEqual(
    raiders(w).map((e) => w.state.containers[e]),
    [w.roomIds[VILLAGE], w.roomIds[VILLAGE]],
  );
  w = elapsed(w, 5000);
  assert.equal(raiders(w).length, 2);
  assert.equal(raided(w), true);
});

// Breaks: the step refills a dead member's slot before its replacement_delay (10000) is due, or
// fills from the lowest slot (the plan job's end).
test('a slain raider slot waits out its delay; the next full moon fills slot 1', () => {
  let w = elapsed(world(), 1000);
  const raider = raiders(w)[0]!;
  assert.equal(slot(w, 2).member_id, raider);
  w = act(act(w, { type: 'move', direction: 'north' }), { type: 'attack', target_id: raider });
  w = elapsed(w, 3000);
  assert.notEqual(slot(w, 2).replacement_due, null);
  assert.equal(slot(w, 2).member_id, raider);
  assert.notEqual(slot(w, 1).member_id, null);
});

// Break: a second step of one delivery does not skip the slot the first took (both birth slot 2).
test('a rule with two spawn steps births two raiders, slots 2 then 1', () => {
  const twice = (c: any) => {
    const apply = c.reactions['raid_sampler@0.0.1:reaction/raid'].steps;
    apply.unshift(apply[0]);
  };
  const w = elapsed(world(twice), 1000);
  assert.equal(raiders(w).length, 2);
  assert.ok(slot(w, 1).member_id && slot(w, 2).member_id);
});

// The full moon from 100: the raid's calendar job and the plan's job (wander boundary every hour)
// are both due at 100; same-time jobs run in job id order, so context 1111… runs the calendar job
// first and 4444… the plan's (the job ids depend on the content: row 38's defender moved them,
// so a content change may need a new context here). `probe` also gives the plan target 1 and chance 100, so its own job
// births slot 1 at 100 too.
const CONTEXTS = ['11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444'];
const fullAt100 = (c: any) => (c.calendar.lunar.phases[1].at = 100);
const probe = (c: any) => {
  fullAt100(c);
  Object.assign(Object.values(c.populations)[0]!, { day_target: 1, night_target: 1, chance: 100 });
};
const calendarFirst = (w: World) => {
  const plan = Object.values(w.state.population_plans!)[0]!.job_id;
  const due = Object.keys(w.state.jobs!).filter((id) => w.state.jobs![id]!.due_time === 100);
  return due.sort(cmp)[0] !== plan;
};

// Breaks: the plan's wander moves a spawned member (conflicting_write on its containment when the
// calendar job runs first, or in any order a later hour of one advance), or the spawn takes the
// plan job's slot 1 (one raider when the calendar job runs first, two when the plan's runs first).
test('a spawn and the plan wander at one time: the same raiders in both job orders', () => {
  assert.deepEqual(
    CONTEXTS.map((c) => calendarFirst(world(probe, c))),
    [true, false],
  );
  for (const context of CONTEXTS)
    for (const [edit, count] of [
      [fullAt100, 1],
      [probe, 2],
    ] as const) {
      const at100 = elapsed(world(edit, context), 100);
      const home = at100.roomIds[VILLAGE];
      assert.deepEqual(
        raiders(at100).map((e) => at100.state.containers[e]),
        Array(count).fill(home),
      );
      // One advance over four wander boundaries: the spawned raider is still home.
      const at400 = elapsed(world(edit, context), 400, [], 400);
      const spawned = raiders(at400).find((e) => slot(at400, 2).member_id === e)!;
      assert.equal(at400.state.containers[spawned], home);
    }
});

// Breaks: the spawn is not in the committed delta (a world rebuilt from the receipts lacks the
// raider) or the rebuilt world respawns it at a later hour of the same phase.
test('f: a world rebuilt from the receipts holds the one raider and does not respawn', () => {
  const receipts: DeltaOp[][] = [];
  const live = elapsed(world(), 1000, receipts);
  let rebuilt = world();
  for (const ops of receipts) {
    const r = apply(rebuilt, ops);
    assert.ok('world' in r, JSON.stringify(r));
    rebuilt = r.world;
  }
  assert.deepEqual(rebuilt.state, live.state);
  assert.equal(raiders(elapsed(rebuilt, 1900)).length, 1);
});

// Row 37b: the `aftermath` rule adds 1 to the instance fact `aftermaths` on `raided`'s
// fact_changed to false, which fires only at the first new-moon hour after a raid.
const aftermaths = (w: World) => fact(w, 'aftermaths') ?? 0;

// Breaks: the rule counts the raid's own change to true, counts every new-moon hour (a clock_hour
// trigger), or a world rebuilt from the receipts counts the closed cycle again.
test('37b: the aftermath applies once per cycle, across new-moon hours and a rebuild', () => {
  const receipts: DeltaOp[][] = [];
  let w = elapsed(world(), 1900, receipts);
  assert.equal(aftermaths(w), 0);
  w = elapsed(w, 2100, receipts);
  assert.equal(aftermaths(w), 1);
  let rebuilt = world();
  for (const ops of receipts) {
    const r = apply(rebuilt, ops);
    assert.ok('world' in r, JSON.stringify(r));
    rebuilt = r.world;
  }
  assert.deepEqual(rebuilt.state, w.state);
  rebuilt = elapsed(rebuilt, 2900);
  assert.equal(aftermaths(rebuilt), 1);
  rebuilt = elapsed(rebuilt, 4900);
  assert.equal(aftermaths(rebuilt), 2);
});

// Row FD1: `aftershock` (after 600) adds 1 to `aftershocks` while `raided` is true; `raid` stamps
// `raided_at` with its time.
const AFTERSHOCK = 'raid_sampler@0.0.1:reaction/aftershock';
const reactionJobs = (w: World) =>
  Object.values(w.state.jobs ?? {}).filter((j) => j.job.kind === 'reaction');
const statuses = (w: World) => reactionJobs(w).map((j) => [j.due_time, j.status]);

// Breaks: the delay is dropped (the step runs at the raid), the job is due early or late, runs
// twice, or never runs.
test('FD1: a raid at 1000 adds its aftershock at 1600, not before, once', () => {
  let w = elapsed(world(), 1000);
  assert.deepEqual(statuses(w), [[1600, 'pending']]);
  w = elapsed(w, 1500);
  assert.equal(fact(w, 'aftershocks') ?? 0, 0);
  w = elapsed(w, 1600);
  assert.equal(fact(w, 'aftershocks'), 1);
  w = elapsed(w, 1900);
  assert.deepEqual([fact(w, 'aftershocks'), statuses(w)], [1, [[1600, 'completed']]]);
});

// Breaks: two delayed jobs writing one fact in one advance take separate writer groups
// (conflicting_write, both stay pending and wedge later waits), or the result depends on chunking.
test('FD1: two delayed rules on one fact both apply, in hourly waits or one wait', () => {
  const twin = (a: number, b: number) => (c: any) => {
    c.reactions[AFTERSHOCK].after = a;
    c.reactions[AFTERSHOCK + '2'] = { ...c.reactions[AFTERSHOCK], key: 'aftershock2', after: b };
  };
  for (const [a, b] of [
    [600, 600],
    [600, 700],
  ]) {
    const at1000 = elapsed(world(twin(a!, b!)), 1000);
    const hourly = elapsed(at1000, 1800);
    const once = elapsed(at1000, 1800, [], 100000);
    for (const w of [hourly, once])
      assert.deepEqual(
        [fact(w, 'aftershocks'), statuses(w).map(([, s]) => s)],
        [2, ['completed', 'completed']],
      );
  }
});

// Breaks: the delayed run's fact rows miss the advance's holder map (proposal.ts jobs() call site),
// so a reaction to its write takes a fresh group on the same row (conflicting_write).
test('FD1: a reaction to a delayed write adds to the same fact in one advance', () => {
  const echo = (c: any) => {
    const { after: _, ...rule } = c.reactions[AFTERSHOCK];
    const fact = rule.steps[0].fact; // aftershocks
    c.reactions['raid_sampler@0.0.1:reaction/echo'] = {
      ...rule,
      key: 'echo',
      on: { event: 'fact_changed', fact },
      when: { op: 'fact_compare', fact, equals: 1 },
    };
  };
  const at1000 = elapsed(world(echo), 1000);
  for (const w of [elapsed(at1000, 1800), elapsed(at1000, 1800, [], 100000)])
    assert.deepEqual([fact(w, 'aftershocks'), statuses(w)], [2, [[1600, 'completed']]]);
});

// Breaks: two delayed experience.grant jobs for one actor in one advance take separate writer groups
// on the levelling row (conflicting_write, both stay pending and wedge later waits). This stands in
// for a delayed grant beside kill credit: both reach the row through oneWrite (proposal.ts).
test('FD1: two delayed experience grants due in one advance both count', () => {
  const xp = (c: any) => {
    const level_up = 'item.player_corpse.short'; // any catalog key: no level is reached
    c.world.levelling = { thresholds: [30, 100], points_per_level: 1, level_up };
    c.manifest.requires.capabilities.attribute = c.lock.capabilities.attribute = 1;
    c.reactions[AFTERSHOCK].steps = [{ op: 'experience.grant', amount: 5 }];
    c.reactions[AFTERSHOCK + '2'] = { ...c.reactions[AFTERSHOCK], key: 'aftershock2' };
  };
  const at1000 = elapsed(world(xp), 1000);
  for (const w of [elapsed(at1000, 1800), elapsed(at1000, 1800, [], 100000)])
    assert.deepEqual(
      [
        Object.values(w.state.levelling ?? {}).map((l) => l.experience),
        statuses(w).map(([, s]) => s),
      ],
      [[10], ['completed', 'completed']],
    );
});

const R = (kind: string, key: string) => ({ ...REF, kind, key });
const REF = { cartridge_id: 'raid_sampler', cartridge_version: '0.0.1' };
const shaken = (c: any) => {
  c.lock.capabilities.status = c.manifest.requires.capabilities.status = 1;
  c.statuses = {
    'raid_sampler@0.0.1:status/shaken': {
      key: 'shaken',
      duration: 1200,
      tick_every: 600,
      per_tick: -1,
      resource: R('resource', 'mv'),
      name: 'band.hurt',
      narration: { applied: 'band.hurt', tick: 'band.hurt', expired: 'band.hurt' },
    },
  };
};

// Breaks: two delayed jobs moving one body's status in one advance take separate writer groups
// (conflicting_write on the status row, both stay pending and wedge later waits). The cure is due
// 1 s after the apply, so the order is the due time's, not the job ids'.
test('FD1: a delayed status.apply at 1600 and status.cure at 1601 both run, in hourly waits or one', () => {
  const pair = (c: any) => {
    shaken(c);
    const rule = c.reactions[AFTERSHOCK];
    delete c.reactions[AFTERSHOCK];
    for (const [key, op, after] of [
      ['shake', 'status.apply', 600],
      ['steady', 'status.cure', 601],
    ])
      c.reactions[`raid_sampler@0.0.1:reaction/${key}`] = {
        ...rule,
        key,
        after,
        steps: [{ op, status: R('status', 'shaken') }],
      };
  };
  const at1000 = elapsed(world(pair), 1000);
  for (const w of [elapsed(at1000, 1800), elapsed(at1000, 1800, [], 100000)])
    assert.deepEqual(
      [Object.values(w.state.statuses ?? {}).map((s) => s.active), statuses(w).sort()],
      [
        [false],
        [
          [1600, 'completed'],
          [1601, 'completed'],
        ],
      ],
    );
});

// Breaks: a job run's delayed rule is clamped to the wait end (1801 in one wait), faults
// nonfuture_job, or is due before the cause plus `after`. `echo` (after 100) follows the 1600
// aftershock, so one wait to 1800 runs it at 1700 as hourly waits do.
test('FD1: a cause at 1600 inside a wait to 1800 runs at 1700, in one wait as in hourly waits', () => {
  const echo = (c: any) => {
    const shock = c.reactions[AFTERSHOCK];
    const fact = { ...shock.steps[0].fact, key: 'raided_at' };
    c.reactions[AFTERSHOCK + '_echo'] = {
      ...shock,
      key: 'aftershock_echo',
      on: { event: 'fact_changed', fact: shock.steps[0].fact },
      after: 100,
      steps: [{ op: 'fact.stamp', fact }],
    };
  };
  const at1000 = elapsed(world(echo), 1000);
  const once = elapsed(at1000, 1800, [], 100000);
  const hourly = elapsed(at1000, 1800);
  const ran = [
    [1600, 'completed'],
    [1700, 'completed'],
  ];
  assert.deepEqual([statuses(once), statuses(hourly)], [ran, ran]);
  assert.deepEqual([fact(once, 'raided_at'), fact(hourly, 'raided_at')], [1700, 1700]);
  // Row 37a: one wait to 1900 fires `raid` at its end, so the stamp is 1900 and the job due 2500.
  const long = elapsed(world(), 1900, [], 100000);
  assert.deepEqual([fact(long, 'raided_at'), statuses(long)], [1900, [[2500, 'pending']]]);
});

// One elapsed advance.
const wait = (w: World, from: number, until: number) => {
  const run_id = 'cccccccc-0000-4000-8000-000000000001' as never;
  const payload = { type: 'elapsed', actor_id: w.character, run_id, from, until };
  const id = elapsedCommandId(run_id, w.context, from, until) as never;
  return stepElapsed(w, { id, world_context_id: w.context, payload } as never, 1);
};
const wait1700 = (w: World) => wait(w, 1000, 1700);

// The rules an advance dropped, each with its job's due time and the limit it passed.
const drops = (s: ReturnType<typeof wait1700>) =>
  (s.dropped ?? []).map(({ rule, due_time, limit }) => [rule, due_time, limit]);
const changed = (key: string) => ({ event: 'fact_changed', fact: R('fact', key) });
const shock = changed('aftershocks'); // the aftershock's change, at 1600
const told = { event: 'custom_event', custom: 'told' };
const tell = { op: 'event.emit', event: 'told' };
const count = (key: string) => ({ op: 'fact.adjust', fact: R('fact', key), amount: 1 });
const put = (c: any, rules: Record<string, [on: object, steps: object[], after?: number]>) => {
  for (const [key, [on, steps, after]] of Object.entries(rules))
    c.reactions[`raid_sampler@0.0.1:reaction/${key}`] = { key, on, steps, ...(after && { after }) };
};
const tally = (c: any, key: string) => {
  const zero = c.facts['raid_sampler@0.0.1:fact/aftermaths'];
  const value_type = { ...zero.value_type, maximum: 1e6 }; // no test counts that far
  c.facts[`raid_sampler@0.0.1:fact/${key}`] = { ...zero, key, value_type };
};

// Breaks: a job's fire counts in its rule's answers, a rule's answers at one instant in those at the next, or its
// steps at one instant are not added up. `link` (after 1) adds 1 to `aftershocks` below 5: each link reads 17,000
// leaves when it fires and again when it answers with the next. One answer at an instant is under 32,768, two are not.
test('FD1: a reaction to a delayed fire that passes the step budget is dropped, the fire stays', () => {
  const link = (second: boolean) => (c: any) => {
    const since = { op: 'time_since', fact: R('fact', 'raided_at'), at_least: 0 };
    const stop = { op: 'not', item: { op: 'fact_compare', fact: shock.fact, equals: 5 } };
    const when = { op: 'all', items: [stop, ...Array(16_999).fill(since)] };
    put(c, { link: [shock, [count('aftershocks')]] });
    Object.assign(c.reactions['raid_sampler@0.0.1:reaction/link'], { after: 1, when });
    if (second) c.reactions[`${AFTERSHOCK}2`] = { ...c.reactions[AFTERSHOCK], key: 'aftershock2' };
  };
  for (const [second, dropped] of [
    [false, []],
    [true, [['link', 1600, 'query_steps']]],
  ] as const) {
    const s = wait1700(elapsed(world(link(second)), 1000));
    assert.deepEqual([fact(s.world, 'aftershocks'), drops(s)], [5, dropped]);
  }
});

// Breaks: a rule's answers are not counted, so one that answers without end stops only at a limit it never writes to;
// or another rule's answers count in them. Eight rules emit 1,024 `told` each: `echo` may answer 8,192, not one more.
test('FD1: a rule that passes the delivery cap at one instant is dropped', () => {
  const crowd = (more: number) => (c: any) => {
    for (let i = 0; i < 8; i++) put(c, { [`a${i}`]: [shock, Array(1024).fill(tell)] });
    put(c, { b: [shock, Array(more).fill(tell)] });
    put(c, { echo: [told, []], heard: [shock, [count('aftermaths')]] });
  };
  for (const [more, dropped] of [
    [0, []],
    [1, [['echo', 1600, 'deliveries']]],
  ] as const) {
    const s = wait1700(elapsed(world(crowd(more)), 1000));
    assert.deepEqual([fact(s.world, 'aftermaths'), drops(s)], [1, dropped]);
  }
});

// Breaks: each job due at one instant, or each event, gives a rule a fresh budget, so one mistake is paid for again
// with every timer; a dropped rule is tried again at its instant, or never again; another rule's answers go with it.
// Three aftershocks at 1600 and two at 1601: `half` spends over half a limit on each, 2,100 operations of 4,096 or 1,000
// events of over 540 bytes (`output_bytes` is 1,048,576).
test("a rule's answers to all jobs due at one instant share one budget; the next instant's is new", () => {
  const same = { op: 'fact.assign', fact: R('fact', 'raided'), value: true };
  for (const [limit, n, step] of [
    ['operations', 2099, same],
    ['output_bytes', 1000, tell],
  ] as const) {
    const w = world((c) => {
      for (const [i, after] of [600, 600, 601, 601].entries())
        put(c, { [`aftershock${i}`]: [c.reactions[AFTERSHOCK].on, [count('aftershocks')], after] });
      for (const key of ['halves', 'echoes']) tally(c, key);
      const half = [count('halves'), ...Array(n).fill(step)];
      put(c, { half: [shock, half], echo: [shock, [count('echoes')]] });
    });
    const s = wait1700(elapsed(w, 1000));
    const facts = ['aftershocks', 'halves', 'echoes'].map((key) => fact(s.world, key));
    const dropped = [1600, 1601].map((due) => ['half', due, limit]);
    assert.deepEqual([facts, drops(s)], [[5, 2, 5], dropped]);
  }
});

// Breaks: jobs that finish make no room for the ones a rule adds, so honest late steps are lost for good; or a rule's
// answers do not add up, so one that adds a job at each never stops. 33 delayed rules start at 1000 and 33 at 1100, all
// due at 1600: 66 finish there and `echo` answers each with a job at 1700. Told n times by one job, it may add 64.
test('a rule may add 64 jobs at an instant, and more only while as many finish', () => {
  const late = (c: any) => {
    const { on, steps } = c.reactions[AFTERSHOCK];
    tally(c, 'gongs');
    put(c, { gong: [on, [count('gongs')], 100] });
    for (let i = 0; i < 33; i++) {
      if (i) put(c, { [`aftershock${i}`]: [on, steps, 600] });
      put(c, { [`second${i}`]: [changed('gongs'), steps, 500] });
    }
  };
  for (const [n, on, ran, dropped] of [
    [0, shock, 66, []],
    [64, told, 64, []],
    [65, told, 64, [['echo', 1600, 'created_jobs']]],
  ] as const) {
    const w = world((c) => {
      if (n) put(c, { loud: [shock, Array(n).fill(tell)] });
      else late(c);
      put(c, { echo: [on, [count('aftermaths')], 100] });
    });
    const s = wait(elapsed(w, 1500), 1500, 1600);
    assert.deepEqual([fact(elapsed(s.world, 1700), 'aftermaths'), drops(s)], [ran, dropped]);
  }
});

// Breaks: a rule over 64 is let off for each job that finishes, so two that feed each other wait in ever greater numbers
// until `pending_jobs` stops time. Each run makes one `xa` and one `xb`: 1 of each at 1100, 2, 4, then 64 from 1700 on.
test('late steps that double each hour stay at 64 a rule, and time goes on', () => {
  const both = [count('a'), count('b')];
  const w = world((c) => {
    ['a', 'b'].forEach((key) => tally(c, key));
    const start = [c.reactions[AFTERSHOCK].on, both] as [object, object[]];
    put(c, { start, xa: [changed('a'), both, 100], xb: [changed('b'), both, 100] });
  });
  const jobs = Object.values(elapsed(w, 4000).state.jobs!).filter((j) => j.status === 'pending');
  const waiting = ['xa', 'xb'].map((key) => jobs.filter((j) => j.job.key === key).length);
  assert.deepEqual(waiting, [64, 64]);
});

// Breaks: a dropped delivery leaves something behind: its line is told, its event is answered or recorded, or `move`
// joins the writer group its own move had. `loud` does all that, then passes `output_bytes`; `echo` answers `told`.
test('a dropped delivery is taken back whole', () => {
  const move = { op: 'npc.move', plan: R('population', 'raiders'), room: R('room', 'field') };
  const add = [count('aftermaths')];
  const loud = [tell, move, { op: 'narrate', text: 'item.knife.short' }];
  const at = (steps: object[]) => {
    const rest = { echo: [told, add], mark: [shock, add], move: [shock, [move]] };
    const all: any = steps.length ? { loud: [shock, steps], ...rest } : rest;
    const edit = (c: any) => put(c, all);
    const s = wait1700(elapsed(world(edit), 1000));
    const { delta, narration = [], events } = s.decision as any;
    const left = [delta, narration, events.map((e: any) => e.payload), s.world.state];
    return { left, lines: narration.length, told: fact(s.world, 'aftermaths'), drops: drops(s) };
  };
  const [dropped, never] = [at([...loud, ...Array(4000).fill(add[0])]), at([])];
  assert.deepEqual(dropped.drops, [['loud', 1600, 'output_bytes']]);
  assert.deepEqual(dropped.left, never.left);
  const { lines, told: answered } = at(loud); // the same line and event, undropped
  assert.deepEqual([lines, answered], [1, 2]);
});

// Breaks: a rule's other faults, returned or thrown, are dropped too, so an engine bug passes for an author's
// mistake and is never seen. The loader refuses both rules, so they are put in after it.
test("only a rule's own limit or arithmetic is dropped: a failed precondition stops the advance", () => {
  const w = elapsed(world(), 1000);
  for (const step of [
    { op: 'quest.activate', quest: R('quest', 'hold_the_gate') }, // returned: a fact's change opens no quest
    { op: 'damage', amount: 1, kind: 'fire' }, // thrown: not a step a rule may take
  ]) {
    const reactions = { ...w.cartridge.reactions } as any;
    put({ reactions }, { bad: [shock, [step]] });
    const s = wait1700({ ...w, cartridge: { ...w.cartridge, reactions } });
    const got = [s.decision.kind, s.dropped, s.world.state.clock];
    assert.deepEqual(got, ['fault', undefined, 1000], step.op);
  }
});

// Breaks: a job's or a rule's steps at an instant do not start at 0, so one that reads the whole limit is refused or
// dropped. The rules' `when` is put in after the loader and the press, which reads it too.
test('a job, and a rule answering it, may each read 32,768 leaves at one instant, not one more', () => {
  const w = elapsed(
    world((c) => put(c, { echo: [shock, [count('aftermaths')]] })),
    1000,
  );
  const at = (key: string, n: number) => {
    const reactions = structuredClone(w.cartridge.reactions) as any;
    const leaf = { op: 'fact_compare', fact: R('fact', 'raided'), equals: true };
    reactions[key].when = { op: 'all', items: Array(n).fill(leaf) };
    const s = wait1700({ ...w, cartridge: { ...w.cartridge, reactions } });
    return [s.decision.kind, s.limit, drops(s)];
  };
  const echo = 'raid_sampler@0.0.1:reaction/echo';
  assert.deepEqual(at(AFTERSHOCK, 32_768), ['accepted', undefined, []]);
  assert.deepEqual(at(AFTERSHOCK, 32_769), ['fault', 'query_steps', []]);
  assert.deepEqual(at(echo, 32_768), ['accepted', undefined, []]);
  assert.deepEqual(at(echo, 32_769), ['accepted', undefined, [['echo', 1600, 'query_steps']]]);
});

// Breaks: a due job's own work over its budget commits when a rule answers it (the charge before the first rule
// loses its fault), or a bug of the engine inside a rule passes for a dropped delivery.
test("only a rule's own fault is dropped: a job's own work over its budget and an engine bug are not", () => {
  const echo = (c: any) => {
    const on = { event: 'fact_changed', fact: R('fact', 'aftershocks') };
    c.reactions['raid_sampler@0.0.1:reaction/echo'] = { key: 'echo', on, steps: [] };
  };
  const own = world((c) => {
    echo(c);
    c.reactions[AFTERSHOCK].steps = Array(4000).fill(c.reactions[AFTERSHOCK].steps[0]);
  });
  const { decision, limit, dropped } = wait1700(elapsed(own, 1000));
  assert.deepEqual([decision.kind, limit, dropped], ['fault', 'output_bytes', undefined]);
  const w = elapsed(world(echo), 1000);
  const bug = () => {
    throw new TypeError('bug');
  };
  Object.defineProperty(w.cartridge.reactions!['raid_sampler@0.0.1:reaction/echo'], 'steps', {
    get: bug,
  });
  assert.throws(() => wait1700(w), TypeError);
});

// Breaks (protocol.md, Budgets): what a dropped delivery wrote is left in the containers the job's other deliveries
// read. On the 1600 aftershock the raider goes to the field (`m1`); `m2` sends it back but passes `output_bytes`,
// judged once it is applied; `m3` sends it back too, and moves nothing if it already sees it there.
test("a dropped reaction's moves are unseen by the next one", () => {
  const w = world((c) => {
    const on = { event: 'fact_changed', fact: R('fact', 'aftershocks') };
    const plan = R('population', 'raiders');
    const move = (key: string) => ({ op: 'npc.move', plan, room: R('room', key) });
    const add = { op: 'fact.adjust', fact: R('fact', 'aftermaths'), amount: 1 };
    const m2 = [move('village'), ...Array(4000).fill(add)];
    for (const [key, steps] of Object.entries({ m1: [move('field')], m2, m3: [move('village')] }))
      c.reactions[`raid_sampler@0.0.1:reaction/${key}`] = { key, on, steps };
  });
  const s = wait1700(elapsed(w, 1000));
  assert.deepEqual(drops(s), [['m2', 1600, 'output_bytes']]);
  const at = raiders(s.world).map((r) => s.world.state.containers[r]);
  assert.deepEqual(at, [s.world.roomIds[VILLAGE]]);
});

// Breaks: the job's `when` is not re-read at its due time (a guard cannot cancel it), or a rule
// gone from the cartridge, or a step that faults then, wedges the job instead of completing it.
test('FD1: a false `when` at the due time, or a removed rule, only completes the job', () => {
  // after 1100: due 2100, past `calm` clearing `raided` at the new moon (2000).
  const late = elapsed(
    world((c) => (c.reactions[AFTERSHOCK].after = 1100)),
    2200,
  );
  assert.deepEqual([fact(late, 'aftershocks') ?? 0, statuses(late)], [0, [[2100, 'completed']]]);
  const w = elapsed(world(), 1000);
  const reactions = { ...w.cartridge.reactions };
  delete reactions[AFTERSHOCK];
  const gone = elapsed({ ...w, cartridge: { ...w.cartridge, reactions } }, 1700);
  assert.deepEqual([fact(gone, 'aftershocks') ?? 0, statuses(gone)], [0, [[1600, 'completed']]]);
  // A step that faults at the due time (no such quest to fail) completes the job too.
  const quest = {
    cartridge_id: 'raid_sampler',
    cartridge_version: '0.0.1',
    kind: 'quest',
    key: 'none',
  };
  const fails = {
    ...w.cartridge.reactions![AFTERSHOCK]!,
    steps: [{ op: 'quest.fail', quest, outcome: 'x' }],
  };
  const faulting = { ...w.cartridge.reactions, [AFTERSHOCK]: fails } as never;
  const stuck = elapsed({ ...w, cartridge: { ...w.cartridge, reactions: faulting } }, 1700);
  assert.deepEqual(statuses(stuck), [[1600, 'completed']]);
});

// Breaks: a delayed step that throws (an adjust of a weapon's durability fact) leaves its job
// pending, so the next advance and every later one faults (elapsed asserts each is accepted).
test('FD1: a delayed step that throws completes its job and writes nothing', () => {
  const w = elapsed(world(), 1000);
  const fact_ = w.cartridge.reactions![AFTERSHOCK]!.steps[0] as { fact: unknown };
  const blade = { weapon: { durability: { fact: fact_.fact } } };
  const items = { ...w.cartridge.items, 'raid_sampler@0.0.1:item/blade': blade } as never;
  const worn = elapsed({ ...w, cartridge: { ...w.cartridge, items } }, 1700);
  const later = elapsed(worn, 1800);
  assert.deepEqual(
    [fact(later, 'aftershocks'), statuses(later)],
    [undefined, [[1600, 'completed']]],
  );
});

// Breaks: time_since reads `<` for `>=`, compares the wrong side, or an unset fact reads false.
test('FD1: time_since 600 after a stamp at 1000 is false at 1599 and true at 1600', () => {
  const since = {
    op: 'time_since',
    fact: {
      cartridge_id: 'raid_sampler',
      cartridge_version: '0.0.1',
      key: 'raided_at',
      kind: 'fact',
    },
    at_least: 600,
  } as never;
  const at = (w: World, clock: number) =>
    holds({ ...w, state: { ...w.state, clock } }, w.character, since, { steps: { n: 0 } });
  const raidedW = elapsed(world(), 1000);
  assert.equal(fact(raidedW, 'raided_at'), 1000);
  assert.deepEqual([at(raidedW, 1599), at(raidedW, 1600)], [false, true]);
  const fresh = world();
  assert.deepEqual([at(fresh, 599), at(fresh, 600)], [false, true]);
});

// Row 38 (protect objective): `called_to_hold` activates hold_the_gate for the player whose body
// enters the village while raided; `defender_fell` fails it on the defender's death; `gate_held`
// resolves it, per holder, when raided turns false.
const gate = (w: World) =>
  Object.values(w.state.quests ?? {})
    .filter((q) => q.quest.key === 'hold_the_gate')
    .map((q) => [q.scope, q.state, q.outcome]);
const holder = (w: World, state: string, outcome?: string) => [
  [{ kind: 'player', character_id: w.character }, state, outcome],
];
const defender = (w: World) =>
  Object.keys(w.entities).find((e) => w.entities[e]!.kind === 'npc' && !raiders(w).includes(e))!;

// Breaks: entering activates while the gate is not raided (the `when` not read for the entrant).
test('38: entering the village before the raid activates nothing; no holder resolves nothing', () => {
  let w = elapsed(act(world(), { type: 'move', direction: 'north' }), 999);
  assert.deepEqual(gate(w), []);
  w = elapsed(w, 2000);
  assert.deepEqual(gate(w), []);
});

// Breaks: the entrant is not the delivery actor (activation lands on the root's actor or
// nowhere), or the resolve step does not reach the holder on a world-caused fact_changed.
test('38: entering while raided activates for the entrant; the new moon resolves it held', () => {
  let w = act(elapsed(world(), 1000), { type: 'move', direction: 'north' });
  assert.deepEqual(gate(w), holder(w, 'active'));
  w = elapsed(act(w, { type: 'move', direction: 'south' }), 2000);
  assert.deepEqual(gate(w), holder(w, 'resolved', 'held'));
});

// Breaks: quest.fail is legal only under fact_changed (the death does not fail it), or the resolve
// step does not skip a terminal holder (the new moon overwrites failed or faults).
test('38: the defender dying fails it fallen; the new moon leaves it failed', () => {
  let w = act(elapsed(world(), 1000), { type: 'move', direction: 'north' });
  w = elapsed(act(w, { type: 'attack', target_id: defender(w) }), 1200);
  assert.deepEqual(gate(w), holder(w, 'failed', 'fallen'));
  w = elapsed(w, 2000);
  assert.deepEqual(gate(w), holder(w, 'failed', 'fallen'));
});

// Breaks: the activation `when` does not read the defender (a player entering after it fell takes
// a quest the new moon then resolves held), or a fail with no holder writes or faults.
test('38: with the defender already dead, entering while raided activates nothing', () => {
  let w = act(world(), { type: 'move', direction: 'north' });
  w = elapsed(act(w, { type: 'attack', target_id: defender(w) }), 1000);
  w = act(act(w, { type: 'move', direction: 'south' }), { type: 'move', direction: 'north' });
  assert.equal(raided(w), true);
  assert.deepEqual(gate(w), []);
});

// Breaks: an NPC entrant activates for the root player (reaction.ts drops `npc ||`; the actor falls
// back to the player, whose view holds the `when`). The defender walks field -> village on schedule.
test('38: the defender walking into the raided village activates nothing', () => {
  let w = world((c) => {
    const d = c.npcs['raid_sampler@0.0.1:npc/defender'];
    const at = (key: string) => ({ ...d.room, key });
    d.daily_schedule = { '0': at('field'), '2': at('village') };
    d.room = at('field');
  });
  // The player waits in the village, so the root player's `when` (npc_present) holds on entry.
  w = elapsed(act(w, { type: 'move', direction: 'north' }), 1100);
  assert.equal(raided(w), true);
  assert.notEqual(w.state.containers[defender(w)], w.roomIds[VILLAGE]);
  w = elapsed(w, 1300);
  assert.equal(w.state.containers[defender(w)], w.roomIds[VILLAGE]);
  assert.deepEqual(gate(w), []);
});

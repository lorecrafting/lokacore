// mutate-covers: src/mechanics/delayed.ts, src/runtime/proposal_spared.ts
// What stopped time for good in a save (loka-biqt2, loka-urh0g, loka-nvfrv). A tick that faults writes nothing, so each
// test starts from what a stuck save holds, the state just before that tick, and time goes on from there.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { DeltaOp, StoryRunId } from '../src/contracts.gen.ts';
import { newWorld, step, stepElapsed } from '../src/index.ts';
import type { World } from '../src/runtime/decision.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import { compose, key, type State } from '../src/foundation/compose.ts';
import { base } from '../src/runtime/apply.ts';
import { check } from '../src/runtime/invariants.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import * as bell from './bell_fixture.ts';
import * as deer from './deer_fixture.ts';
import { cmd, commands, ctx } from './harness.ts';
import {
  compiled,
  HOURLY,
  loaded,
  rule,
  settled,
  typed,
  waited,
  type Edit,
} from './one_instant_fixture.ts';

const begin = (c: World['cartridge']) =>
  newWorld(c, ctx('11111111-0000-4000-8000-000000000001'), [1, 2, 3, 4]);
const fresh = () => commands('bbbbbbbb-0000-4000-8000');
const clocked = (c: any, start: number) => {
  delete c.manifest.time_policy;
  c.calendar = { ...deer.content.calendar, start };
  c.lock.capabilities.calendar = c.manifest.requires.capabilities.calendar = 1;
};
let n = 0;
/** Waits to `until` hour by hour; the rules whose answers were dropped, each with its hour and code. */
function dropping(w: World, until: number) {
  const dropped: unknown[] = [];
  while (w.state.clock < until) {
    const id = `dddddddd-0000-4000-8000-${String(++n).padStart(12, '0')}`;
    const payload = { actor_id: w.character, type: 'wait', until: w.state.clock + 3600 };
    const r = step(w, cmd({ id, world_context_id: w.context, payload }), n);
    assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
    for (const d of r.dropped ?? []) dropped.push([d.rule, (d.due_time / 3600) % 24, d.code]);
    w = r.world;
  }
  return { world: w, dropped };
}

const Q = 'quest_sampler@0.0.1';
const asQ = typed('quest_sampler');
const quest = asQ('quest', 'find_key');

// Breaks: a clock rule finishes a quest whose goal is unmet: every later tick faults. The whole answer is dropped, the
// pay before it too, and the next hour's stands once the key is found.
test('a clock rule that finishes a quest before its goal is met does nothing until it is', () => {
  const fact = asQ('fact', 'keeper_trust');
  const c = loaded(compiled('quest_sampler'), (c) => {
    clocked(c, 25200);
    rule(c, Q, HOURLY, { op: 'fact.assign', fact, value: 2 });
    c.reactions[`${Q}:reaction/meets`].steps.push({ op: 'quest.resolve', quest, outcome: 'done' });
  });
  const s = fresh();
  const show = (w: World) => [
    Object.values(w.state.quests!).map((q) => q.outcome ?? q.state),
    Object.entries(w.state.facts ?? {}).find(([k]) => k.includes('keeper_trust'))?.[1],
  ];
  const { world, dropped } = dropping(s.play(begin(c), { type: 'accept_quest', quest }), 32400);
  assert.deepEqual(
    dropped,
    [8, 9].map((hour) => ['meets', hour, 'precondition_failed']),
  );
  assert.deepEqual(show(world), [['active'], undefined]);
  const found = s.play(world, { type: 'take', item_id: world.entityIds[`${Q}:item/key`] });
  assert.deepEqual(show(waited(found, s, 36000)), [['done'], 2]);
});

// Breaks: the pack bell answers a bell rung by the clock, which no one rang: it throws, and every later tick faults.
test('a bell the clock rings quiets no pack, and the day goes on', () => {
  const fact = bell.ref('fact', 'bell_rung');
  const w = bell.genesis((c) => {
    delete c.manifest.time_policy;
    rule(c, bell.prefix, HOURLY, { op: 'fact.assign', fact, value: true }, 20);
  });
  const { world, dropped } = dropping(w, bell.START + 86400);
  assert.deepEqual(dropped, [['bell_suppress_goblins', 20, 'evaluator_error']]);
  assert.equal(world.state.clock, bell.START + 86400);
});

// Breaks: poison takes hp from a person who has none, until a tick would kill who cannot die, and faults for good.
// Hourly poison of 12 ticks each: the 36th comes in the fourth hour.
test('a person without hp who is poisoned hour after hour gets well each time', () => {
  const R = 'recap_sampler';
  const [status, npc] = [typed(R)('status', 'poison'), typed(R)('npc', 'maud')];
  const c = loaded(compiled(R), (c) =>
    rule(c, `${R}@0.0.1`, HOURLY, { op: 'status.apply', status, npc }),
  );
  const s = fresh();
  const ill = (w: World) => Object.values(w.state.statuses!).filter((r) => r.active).length;
  let w = begin(c);
  for (let hour = 28800; hour <= 46800; hour += 3600) {
    w = waited(w, s, hour + 660); // it ends 720 after the hour
    assert.equal(ill(w), 1);
    w = waited(w, s, hour + 720);
    assert.equal(ill(w), 0);
  }
});

const H = 'shoo_sampler';
const walk = (s: ReturnType<typeof commands>, w: World, ...way: string[]) =>
  way.reduce((v, direction) => s.play(v, { type: 'move', direction }), w);
/** The room each deer stands in, by its kind. */
const herd = (w: World) =>
  Object.fromEntries(
    Object.entries(w.state.created!)
      .filter(([, i]) => i.origin.kind === 'spawned' && i.origin.role === 'prey')
      .map(([id, i]) => [
        i.definition.key,
        Object.keys(w.roomIds)
          .find((r) => w.roomIds[r] === w.state.containers[id])!
          .split('/')[1],
      ]),
  );

// Breaks: prey a rule put outside its area flees by a way it has no words for: every later tick faults.
test('a deer a rule sent out of its area does not flee from there', () => {
  const room = (k: string) => typed(H)('room', k);
  const sent = (c: any) => {
    const on = { event: 'entity_entered_room', room: room('reed_bank') };
    rule(c, `${H}@0.0.1`, on, {
      op: 'npc.move',
      plan: typed(H)('population', 'oak_deer'),
      room: room('reed_bank'),
    });
  };
  const s = fresh();
  const seen = walk(s, begin(loaded(deer.content, sent)), 'south', 'south', 'north', 'south');
  assert.equal(herd(seen).oak_deer, 'reed_bank');
  assert.equal(herd(waited(seen, s, seen.state.clock + 310)).oak_deer, 'reed_bank');
});

// Breaks: a deer that flees, comes back to the player and flees again in one wait: its second flight is refused, and so is
// every wait as long. One wait ends as the same time in steps.
test('a deer that flees twice in one wait ends where it does in short ones', () => {
  const s = fresh();
  const w = walk(s, begin(deer.content), 'south', 'south', 'west');
  assert.equal(w.state.clock, 64800);
  const show = (v: World) => [
    herd(v),
    Object.values(v.state.population_slots!).map((x) => x.last_flight_at),
  ];
  const [one, steps] = [Infinity, 300].map((stride) => show(s.elapsed(w, 79200, stride)));
  assert.deepEqual(one, steps);
  // It wanders back to the player each hour and flees 300 later; the last hour that ends inside the wait is 75600.
  assert.ok((one![1] as unknown[]).includes(75900));
});

// Breaks: the independent guard, which only the simulator runs, refuses the second flight of one wait, or either guard
// lets a deer have fled that never moved.
test('both guards admit a second flight in one wait, and no flight without a move', () => {
  const s = fresh();
  const w = walk(s, begin(deer.content), 'south', 'south', 'west');
  const run_id = 'cccccccc-0000-4000-8000-000000000001' as StoryRunId;
  const state = base(w) as unknown as State;
  const guard = (ops: readonly DeltaOp[], result: object) =>
    check('delta_preconditions_hold', { state, delta: { ops }, result });
  const fled = (until: number) => {
    const payload = { type: 'elapsed', actor_id: w.character, run_id, from: 64800, until };
    const id = elapsedCommandId(run_id, w.context, 64800, until);
    const { decision } = stepElapsed(w, cmd({ id, world_context_id: w.context, payload }), s.n);
    assert.ok(decision.kind === 'accepted');
    const { ops } = decision.delta;
    const result = compose(state, { ops }) as { changes: { target: { kind: string } }[] };
    assert.deepEqual(['fault' in result, guard(ops, result)], [false, true]);
    return { ops, result };
  };
  fled(79200);
  const { ops, result } = fled(65100); // the first flight alone
  const still = ops.filter((o) => o.op !== 'entity.transfer');
  assert.equal(still.length, ops.length - 1);
  assert.ok('fault' in compose(state, { ops: still }));
  const stayed = result.changes.filter((c) => c.target.kind !== 'containment');
  assert.equal(stayed.length, result.changes.length - 1);
  assert.equal(guard(still, { ...result, changes: stayed }), false);
});

// Breaks: an hour a person's wage and a rule both write one pool is refused in one wait, for good.
test('a wage and a clock rule on one purse, over hours in one wait', () => {
  const as = typed('hireling_sampler');
  const coins = as('resource', 'coins');
  const c = loaded(compiled('hireling_sampler'), (c) => {
    clocked(c, 27000);
    c.world.group.wage.every = 3600;
    rule(c, 'hireling_sampler@0.0.1', HOURLY, { op: 'resource.adjust', resource: coins, by: 1 });
  });
  const born = begin(c);
  const hal = born.entityIds['hireling_sampler@0.0.1:npc/hal']!;
  const scope = { kind: 'player', character_id: born.character };
  const hired = key({ kind: 'fact', fact: as('fact', 'hired'), scope, subject_id: hal });
  const facts = { ...born.state.facts, [hired]: true };
  const w = { ...born, state: { ...born.state, facts } } as World;
  const s = fresh();
  const steps = [28800, 30600, 32400, 34200].reduce((v, until) => waited(v, s, until), w);
  const coin = (v: World) => [v.body, hal].map((id) => level(v, id, coins));
  // Two wages of 3 from 10 coins; the clock's rule pays 1 at the last hour of a wait, so once in one and twice in steps.
  assert.deepEqual([waited(w, s, 34200), steps].map(coin), [
    [5, 6],
    [6, 6],
  ]);
});

// Breaks: a lasting drain on an empty pool passes over the clock's hour in one long wait, so what a rule gives then stays.
test('what an hourly rule gives is drained again in one long wait as in short ones', () => {
  const as = typed('scars_sampler');
  const mv = as('resource', 'mv');
  const c = loaded(compiled('scars_sampler'), (c) => {
    const pool = c.resources['scars_sampler@0.0.1:resource/mv'];
    Object.assign(pool, { start: 9, gain: 0 });
    delete pool.regen;
    Object.assign(c.statuses['scars_sampler@0.0.1:status/scar'], { resource: mv, per_tick: -1 });
    rule(c, 'scars_sampler@0.0.1', HOURLY, { op: 'resource.adjust', resource: mv, by: 50 });
    const [key, on] = ['scarred', { event: 'entity_entered_room', room: as('room', 'den') }];
    const steps = [{ op: 'status.apply', status: as('status', 'scar') }];
    c.reactions['scars_sampler@0.0.1:reaction/scarred'] = { key, on, steps };
  });
  const s = fresh();
  const w = walk(s, begin(c), 'east');
  const hour = w.state.clock - (w.state.clock % 3600) + 3600;
  const short = waited(waited(w, s, hour), s, hour + 1200);
  // A tick a minute, 20 of them after the hour.
  for (const v of [waited(w, s, hour + 1200), short]) assert.equal(level(v, v.body, mv), 30);
});

// mutate-covers: src/mechanics/population

// A spawn's copies with their template's Attitude (disposition; loka-hcnlh.184.39), on the controlled goblin pack: 18:00,
// h1 and h2 in the pit, the drill yard north of it, an hourly wander that takes h1 there first. Hostile to a player who
// has not found the cellar; the lines are the sampler's.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type World } from '../src/index.ts';
import { key } from '../src/foundation/compose.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import type { EntityId } from '../src/contracts.gen.ts';
import type { JobRow } from '../src/runtime/rows.ts';
import { encountersValid } from '../src/mechanics/combat/saved.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import { genesis, h1, h2, home, nest, prefix, ref, run, shrine } from './c4_pack_fixture.ts';
import { step, stepElapsed } from './harness.ts';

const GOBLIN = `${prefix}:npc/goblin`;
const HOSTILE = { op: 'fact_compare', fact: ref('fact', 'cellar_found'), equals: false };
const attitude =
  (more: object = { attacks_on_arrival: true }) =>
  (c: any) => {
    c.npcs[GOBLIN].disposition = { hostile: HOSTILE, engage: 'combat.goblin_targeted', ...more };
  };
/** The goblins' world, changed by `change`, the player standing at `body` and each entity of `at` in its room. */
function world(
  change: (c: any) => void,
  body: EntityId,
  at: Record<string, EntityId> = {},
  start = 64800,
  wander?: number,
) {
  // prettier-ignore
  const w = genesis(change, start, wander);
  const containers = { ...w.state.containers, [w.body]: body, [h1]: home, [h2]: home, ...at };
  return { ...w, state: { ...w.state, containers } } as World;
}
let n = 0;
function act(w: World, payload: object) {
  const id = `aaaaaaaa-0000-4000-8000-${String(++n).padStart(12, '0')}`;
  return told(step(w, { id, world_context_id: w.context, payload: { actor_id: w.character, ...payload } } as any, n)); // prettier-ignore
}
/** Time passes until `until` while the player stands there. */
function pass(w: World, until: number) {
  const from = w.state.clock;
  const payload = { type: 'elapsed', actor_id: w.character, run_id: run, from, until };
  const id = elapsedCommandId(run, w.context, from, until);
  return told(stepElapsed(w, { id, world_context_id: w.context, payload } as any, ++n));
}
function told(s: ReturnType<typeof step>) {
  assert.equal(s.decision.kind, 'accepted', JSON.stringify(s.decision));
  const d = s.decision as unknown as { narration?: { key: string }[] };
  const row = Object.values(s.world.state.encounters ?? {}).find((e) => e.status === 'open');
  assert.ok(encountersValid(s.world), 'the save opens again');
  return { world: s.world, row, said: (d.narration ?? []).map((t) => t.key) };
}
const here = (w: World, room: EntityId) =>
  [...new Set(Object.values(w.state.created ?? {}).map((c) => c.id as EntityId))]
    .filter((id) => w.entities[id]?.kind === 'npc' && w.state.containers[id] === room)
    .sort();

// Breaks: a copy that wanders in on the player attacks no one, or without its pack, or though its Attitude does not say so.
test('a wandering copy attacks the player it comes upon, its pack beside it', () => {
  const met = pass(world(attitude(), nest), 68400);
  assert.ok(met.row, 'a fight');
  const pack = here(met.world, nest);
  assert.ok(pack.includes(met.row.npc_id));
  assert.deepEqual(met.row.active_ids, pack);
  assert.deepEqual(met.said.slice(0, pack.length), ['combat.goblin_targeted', ...pack.slice(1).map(() => 'combat.goblin_joined')]); // prettier-ignore
  assert.equal(met.world.state.jobs![met.row.job_id]!.due_time, 68405);
  assert.equal(pass(world(attitude({}), nest), 68400).row, undefined);
  const calm = world(() => {}, nest);
  assert.equal(pass(calm, 68400).row, undefined);
});

// Breaks: a copy born in the same wait listed among its pack, which the engine rejects as a fault.
test('one born in the wait joins no fight in it', () => {
  const met = pass(world(attitude(), home), 72000); // two are born at 20:00, as the others wander back
  assert.ok(met.row);
  assert.ok(here(met.world, home).length > met.row.active_ids!.length, 'it is there');
});

// Breaks: a copy that arrests fights instead, or lets the player by.
test('a copy may arrest', () => {
  const taken = { to: ref('room', 'wayside_shrine'), narration: 'combat.goblin_targeted' };
  const arrests = (c: any) => (c.npcs[GOBLIN].disposition = { hostile: HOSTILE, arrest: taken });
  const met = act(world(arrests, nest), { type: 'move', direction: 'south' });
  assert.deepEqual([met.row, met.world.state.containers[met.world.body]], [undefined, shrine]);
});

// Breaks: a hostile pack lets the player walk in among it, or one of it fights alone, which no save reopens.
test('a hostile pack attacks the player who walks in on it', () => {
  const met = act(world(attitude({}), nest), { type: 'move', direction: 'south' });
  assert.deepEqual(met.row?.active_ids, here(met.world, home));
  assert.ok(met.row!.active_ids!.length >= 2);
  const lone = act(world((c) => (attitude({})(c), delete c.populations[`${prefix}:population/goblins`].pack), nest), { type: 'move', direction: 'south' }); // prettier-ignore
  assert.ok(lone.row && lone.row.active_ids === undefined, 'no pack: one');
});

// Breaks: a copy born where the player stands attacks at once: it did not walk in.
test('a copy born in the room does not attack', () => {
  const away = Object.fromEntries(
    here(
      world(() => {}, home),
      home,
    ).map((id) => [id, nest]),
  );
  const w = world(attitude(), home, away, 68400, 86400); // 19:00; two more come at 20:00
  const met = pass(w, 72000);
  assert.equal(here(met.world, home).length, 2);
  assert.equal(met.row, undefined);
});

// Breaks: a pack a bell keeps off attacks, a fight Attack refuses and the engine rejects; or it lets the player by another
// who is hostile there.
test('a pack kept off attacks no one, and hides no one who does', () => {
  const men = ['raider', 'gil', 'boar', 'wight', 'guard'];
  const w = world((c) => {
    attitude({})(c);
    for (const k of men) c.npcs[`${prefix}:npc/${k}`].disposition = c.npcs[GOBLIN].disposition;
  }, nest);
  const plan = key(ref('population', 'goblins'));
  const row = { ...w.state.population_plans![plan]!, suppression: { ends_at: 90000 } } as any;
  const population_plans = { ...w.state.population_plans, [plan]: row };
  const off = { ...w, state: { ...w.state, population_plans } } as World;
  assert.equal(act(off, { type: 'move', direction: 'south' }).row, undefined);
  const ids = men.map((k) => w.entityIds[`${prefix}:npc/${k}`]!);
  const pack: string[] = [h1, h2];
  const last = ids.find((id) => pack.some((p) => id > p))!; // asked after one of the pack
  assert.ok(last);
  const containers = { ...off.state.containers, [last]: home };
  const beside = { ...off, state: { ...off.state, containers } } as World;
  assert.equal(act(beside, { type: 'move', direction: 'south' }).row?.npc_id, last);
});

/** A spell that burns `amount` hp of the one it is cast at. */
const flames =
  (amount: number, more: object = {}) =>
  (c: any) => {
    const flamma = `${prefix}:action/flamma`;
    c.scripted_actions[flamma] = {
      ...c.scripted_actions[`${prefix}:action/ward`],
      ...{ key: 'flamma', policy: { op: 'level_compare', at_least: 1 } },
      target: { kind: 'spell', word: 'flamma', learned: ref('fact', 'ward_taught'), aimed: { scopes: ['room_occupants'] } }, // prettier-ignore
      outcomes: { success: { steps: [{ op: 'damage', kind: 'fire', amount }], narration: { actor: 'narration.ward' } } }, // prettier-ignore
      ...more,
    };
    c.facts[`${prefix}:fact/ward_taught`].value_type.default = true;
  };

// Breaks: a damage spell on one of a pack opens a fight without the others, which the engine rejects as a fault.
test('a pack fights back against a spell', () => {
  const w = world(flames(2), home);
  const cast = act(w, { type: 'cast', word: 'flamma', target_id: h1 }); // not the first in order: the round is against it
  assert.equal(level(cast.world, h1, resourceRef(cast.world, 'hp')), 6);
  assert.deepEqual([cast.row?.npc_id, cast.row?.active_ids], [h1, here(cast.world, home)]);
  assert.ok(cast.said.includes('combat.goblin_joined'));
});

// Breaks (loka-kgd.229): a plan's births, its return from a suppression or an encounter plan's roll write the slot this
// very command's kill wrote, a fault. The goblins' delay and wander are an hour here, and the spell's hour ends at their
// next occurrence: 18:00 to 19:00; an encounter's goblin, which only a roll births, comes at 19:00, so all is an hour
// later there.
test('a kill that takes as long as the replacement waits is accepted', () => {
  const goblins = ref('population', 'goblins');
  const slot1 = (w: World) =>
    w.state.population_slots![key({ kind: 'population_slot', plan: goblins, slot: 1 })]!;
  const job_id = run;
  const quiet = { generation: 1, ends_at: 68400, job_id, cause_event_id: run };
  for (const [kind, duration, reborn] of [
    ['plan', 3599, 68400],
    ['plan', 3600, 72000],
    ['suppressed', 3600, 72000],
    ['encounter', 3599, 72000],
    ['encounter', 3600, 75600],
  ] as const) {
    let w = genesis((c) => {
      flames(8, { duration })(c);
      const plan = c.populations[`${prefix}:population/goblins`];
      Object.assign(plan, {
        replacement_delay: 3600,
        ...(kind === 'encounter' && { chance: 100 }),
      });
    }, 64800);
    w = { ...w, state: { ...w.state, containers: { ...w.state.containers, [w.body]: home } } };
    if (kind === 'encounter') w = pass(w, 68400).world;
    if (kind === 'suppressed') {
      const job: JobRow = { job: goblins, due_time: 68400, status: 'pending' };
      const jobs = { ...w.state.jobs, [job_id]: job };
      const plans = w.state.population_plans!;
      const plan = { ...plans[key(goblins)]!, suppression: quiet };
      const population_plans = { ...plans, [key(goblins)]: plan };
      w = { ...w, state: { ...w.state, jobs, population_plans } };
    }
    const [start, prey] = [w.state.clock, slot1(w).member_id!];
    const cast = act(w, { type: 'cast', word: 'flamma', target_id: prey }).world;
    assert.equal(cast.state.clock, start + duration);
    assert.deepEqual([slot1(cast).member_id, slot1(cast).replacement_due], [prey, start + 3600]);
    if (reborn - 1 > cast.state.clock)
      assert.equal(slot1(pass(cast, reborn - 1).world).member_id, prey);
    const after = slot1(pass(cast, reborn).world);
    assert.deepEqual([after.member_id !== prey, after.replacement_due], [true, null], kind);
  }
});

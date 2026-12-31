// Toolbox row 11 off the player's own move: a fleeing goblin or deer never takes a face that
// declares hidden_until (mechanics.md hidden passages), nor a climb face (row 30, rope and climb),
// and the player's Flee skips a face hidden from them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type World } from '../src/index.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import { escapeDirections } from '../src/mechanics/combat/flee.ts';
import {
  h1,
  h2,
  home,
  nest,
  fixture,
  wounded,
  begun,
  due,
  seated,
  run,
} from './c4_pack_fixture.ts';
import { barrierState } from '../src/mechanics/lookups.ts';
import { fresh } from './deer_fixture.ts';
import { key as rowKey } from '../src/foundation/compose.ts';
import { step, stepElapsed } from './harness.ts';

/**
 * `world` with the exit `direction` of room `room` given `face`: hidden until a false-default bool
 * fact is true, a climb face (row 30; its item is never read by an NPC), or a closed barrier door
 * (row W26's npcPassage).
 */
function hide<W extends World>(
  world: W,
  room: string,
  direction: 'north' | 'south',
  face: 'hidden' | 'climb' | 'door' = 'hidden',
): W {
  const [id] = Object.entries(world.cartridge.facts!).find(
    ([, f]) => f.value_type.type === 'bool' && f.value_type.default === false,
  )!;
  const [, cartridge_id, cartridge_version, key] = /^(.+)@(.+):fact\/(.+)$/.exec(id)!;
  const fact = { cartridge_id, cartridge_version, kind: 'fact', key };
  const r = world.rooms[room]!;
  const barrier = { ...fact, kind: 'barrier' };
  const exits = {
    ...r.exits,
    [direction]: {
      ...r.exits[direction]!,
      ...{
        door: { barrier },
        climb: { climb: { item: { ...fact, kind: 'item' }, damage: 1, fell: 'x' } },
        hidden: { hidden_until: { fact, equals: true } },
      }[face],
    },
  };
  const barrierInitial = { ...world.barrierInitial, [rowKey(barrier)]: 'closed' };
  return { ...world, barrierInitial, rooms: { ...world.rooms, [room]: { ...r, exits } } } as W;
}

// Breaks: a wounded goblin flees through a hidden or climb face or a closed door (its only area
// exit), naming it in enemy_fled.
const named = { hidden: 'hidden', climb: 'a climb', door: 'a closed door' };
for (const face of ['hidden', 'climb', 'door'] as const)
  test(`a wounded goblin whose only area exit is ${named[face]} stays in combat`, () => {
    const result = due(hide(seated(begun(wounded(fixture(), 1))), home, 'north', face));
    assert.equal(result.decision.kind, 'accepted', JSON.stringify(result.decision));
    assert.equal(result.world.state.containers[h2], home);
    const row = Object.values(result.world.state.encounters ?? {})[0]!;
    assert.deepEqual(row.active_ids, [h1, h2].sort());
  });

// Breaks: an engaged player's Flee draws a direction through a face hidden from them. The fight is
// in the drill yard, whose five KAT exits all lead on.
test('Flee offers only the unhidden exits', () => {
  const f = fixture();
  const containers = { ...f.state.containers, [f.body]: nest, [h2]: nest };
  const w = begun({ ...f, state: { ...f.state, containers } });
  assert.deepEqual(escapeDirections(w, w.character), ['down', 'east', 'north', 'south', 'west']);
  const hidden = hide(w, nest, 'north');
  assert.deepEqual(escapeDirections(hidden, w.character), ['down', 'east', 'south', 'west']);
});

// Breaks: a sighted deer takes refuge through a hidden or climb face (its only area exit).
for (const face of ['hidden', 'climb'] as const)
  test(`a sighted deer whose only refuge is ${named[face]} stays put`, () => {
    let w = fresh();
    for (const [n, direction] of [
      [1, 'south'],
      [2, 'south'],
      [3, 'west'],
    ] as const)
      w = step(
        w,
        {
          id: `aaaaaaaa-0000-4000-8000-00000000000${n}` as never,
          world_context_id: w.context,
          payload: { type: 'move', actor_id: w.character, direction: direction as never },
        },
        n,
      ).world;
    const willow = w.state.containers[w.body]!;
    const deer = Object.keys(w.state.created ?? {}).find(
      (id) =>
        w.state.containers[id] === willow &&
        w.state.created![id]!.origin.kind === 'spawned' &&
        w.state.created![id]!.origin.role === 'prey',
    )!;
    assert.ok(deer);
    const hidden = hide(w, willow, 'south', face);
    const r = stepElapsed(
      hidden,
      {
        id: elapsedCommandId(run, w.context, w.state.clock, 65100) as never,
        world_context_id: w.context,
        payload: {
          type: 'elapsed',
          actor_id: w.character,
          run_id: run,
          from: w.state.clock,
          until: 65100,
        },
      },
      5,
    );
    assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
    assert.equal(r.world.state.containers[deer], willow);
  });

// One hour of elapsed play from `w`: the fixture's first hourly wander moves slot 1 from the goblin
// pit to the drill yard (north, the pit's only exit in the KAT), as c4_pack_elapsed.test.ts checks.
function hour(w: World) {
  const [from, until] = [w.state.clock, w.state.clock + 3600];
  const payload = { type: 'elapsed', actor_id: w.character, run_id: run, from, until } as const;
  const id = elapsedCommandId(run, w.context, from, until) as never;
  const r = stepElapsed(w, { id, world_context_id: w.context, payload }, 2);
  assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
  return { world: r.world, events: r.decision.kind === 'accepted' ? r.decision.events : [] };
}

// Breaks: population wander crosses a hidden or climb face, or a closed door without `walks`
// (wanderOne off npcPassage); the plain fixture is the control (the goblin reaches the drill yard).
test('a wandering goblin crosses no hidden, climb or closed face; the plain exit it does', () => {
  assert.equal(hour(fixture()).world.state.containers[h1], nest);
  for (const face of ['hidden', 'climb', 'door'] as const)
    assert.equal(hour(hide(fixture(), home, 'north', face)).world.state.containers[h1], home, face);
});

/**
 * The fixture with its plan marked `walks` (toolbox row W26) and a door north of the pit in
 * `state`, keyed to an item goblin 1 holds when `held`.
 */
function walking(state: 'closed' | 'locked', held: boolean) {
  const w = hide(fixture(), home, 'north', 'door');
  const door = w.rooms[home]!.exits.north!.barrier!;
  const [plan] = Object.keys(w.cartridge.populations!);
  const [item] = Object.entries(w.entityIds).find(([k]) => k.includes(':item/'))!;
  const [, cartridge_id, cartridge_version, k] = /^(.+)@(.+):item\/(.+)$/.exec(item)!;
  const key_item = { cartridge_id, cartridge_version, kind: 'item', key: k };
  const def = { key: door.key, keywords: ['door'], name: 'x', initial: state, key_item };
  const cartridge = {
    ...w.cartridge,
    barriers: {
      ...w.cartridge.barriers,
      [`${cartridge_id}@${cartridge_version}:barrier/${door.key}`]: def,
    },
    populations: {
      ...w.cartridge.populations,
      [plan!]: { ...w.cartridge.populations![plan!], walks: true },
    },
  };
  const containers = { ...w.state.containers, ...(held && { [w.entityIds[item]!]: h1 }) };
  return {
    world: {
      ...w,
      cartridge,
      barrierInitial: { ...w.barrierInitial, [rowKey(door)]: state },
      state: { ...w.state, containers },
    } as World,
    door,
  };
}

// Breaks: a walking wander refused at a closed door, let through a locked one without the key, or
// through with it but not re-locking it (four barrier_changed, locked after).
test('a walking goblin crosses a closed door, and a locked one only with its key, re-locking it', () => {
  const changed = (r: ReturnType<typeof hour>) =>
    r.events.flatMap((e) =>
      e.payload.type === 'barrier_changed' ? [[e.payload.from, e.payload.to]] : [],
    );
  const closed = hour(walking('closed', false).world);
  assert.equal(closed.world.state.containers[h1], nest);
  assert.deepEqual(changed(closed), []);
  assert.equal(hour(walking('locked', false).world).world.state.containers[h1], home);
  const { world, door } = walking('locked', true);
  const keyed = hour(world);
  assert.equal(keyed.world.state.containers[h1], nest);
  assert.equal(barrierState(keyed.world, door), 'locked');
  assert.deepEqual(changed(keyed), [
    ['locked', 'closed'],
    ['closed', 'open'],
    ['open', 'closed'],
    ['closed', 'locked'],
  ]);
});

// size: allow 530, every crow transport journey shares the act/advance helpers above its tests
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { genesis, ref, prefix, START } from './crow_fixture.ts';
import { gameView, step, stepElapsed, type World } from '../src/index.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import { key } from '../src/foundation/compose.ts';
import { runPopulation } from '../src/mechanics/population/shared.ts';
import { rooted } from './combat_fixture.ts';
import { ended } from './harness.ts';

const run = 'bbbbbbbb-0000-4000-8000-000000000008' as never;
const initial = () => genesis();
const entity = (w: World, kind: string, name: string) => w.entityIds[`${prefix}:${kind}/${name}`];

function command(world: World, payload: object, ordinal: number) {
  const result = step(
    world,
    {
      id: `aaaaaaaa-0000-4000-8000-${String(ordinal).padStart(12, '0')}` as never,
      world_context_id: world.context,
      payload: { ...payload, actor_id: world.character } as never,
    },
    ordinal,
  );
  assert.equal(result.decision.kind, 'accepted', JSON.stringify(result.decision));
  return result.world;
}
const act = (world: World, type: 'take' | 'drop', item_id: string, ordinal: number) =>
  command(world, { type, item_id }, ordinal);
const elapse = (world: World, until: number, ordinal: number) =>
  stepElapsed(
    world,
    {
      id: elapsedCommandId(run, world.context, world.state.clock, until) as never,
      world_context_id: world.context,
      payload: {
        type: 'elapsed',
        actor_id: world.character,
        run_id: run,
        from: world.state.clock,
        until,
      },
    },
    ordinal,
  );
function advance(world: World, until: number) {
  while (world.state.clock < until) {
    const due = Object.values(world.state.jobs ?? {})
      .filter((j) => j.status === 'pending')
      .map((j) => j.due_time)
      .filter((at) => at > world.state.clock);
    const to = Math.min(until, ...due);
    const result = elapse(world, to, 100 + to);
    assert.equal(result.decision.kind, 'accepted', JSON.stringify(result.decision));
    world = result.world;
  }
  return world;
}

// Breaks: a dropped coin is copied, credited to the player, or remains with the crow after delivery.
test('one exact dropped coin travels through one crow to the open nest', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  const nest = entity(world, 'item', 'crow_nest');
  world = act(world, 'take', coin, 1);
  world = act(world, 'drop', coin, 2);
  const bound = Object.values(world.state.crows ?? {}).filter((row) => row.phase === 'acquire');
  assert.equal(bound.length, 1);
  assert.equal(bound[0]!.item_id, coin);
  world = advance(world, START + 150);
  assert.equal(world.state.containers[coin], bound[0]!.member_id);
  assert.equal(
    gameView(world).entities.find((e) => e.id === bound[0]!.member_id)?.carrying,
    'npc.crow.carrying',
  );
  world = advance(world, START + 600);
  assert.equal(world.state.containers[coin], nest);
  assert.equal(Object.values(world.state.containers).filter((id) => id === nest).length, 1);
  world = advance(world, START + 900);
  assert.equal(world.state.containers[bound[0]!.member_id], world.roomIds[`${prefix}:room/burrow`]);
  assert.equal(
    Object.values(world.state.crows ?? {}).find((row) => row.member_id === bound[0]!.member_id)
      ?.phase,
    'idle',
  );
});

// Breaks (loka-kgd.102, status reader 4): a crow rooted mid-return walks home anyway, or one rooted
// at home reschedules its return forever instead of clearing its row.
test('a rooted crow holds its return leg and still clears its row at home', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 51);
  world = act(world, 'drop', coin, 52);
  world = advance(world, START + 600);
  const crow = Object.values(world.state.crows ?? {}).find((row) => row.phase === 'return')!;
  const nestRoom = world.state.containers[crow.member_id];
  const held = advance(rooted(world, crow.member_id), START + 900);
  const row = Object.values(held.state.crows!).find((r) => r.member_id === crow.member_id)!;
  assert.equal(held.state.containers[crow.member_id], nestRoom);
  assert.equal(row.phase, 'return');
  assert.equal(held.state.jobs![row.job_id!]!.status, 'pending');

  const home = world.roomIds[`${prefix}:room/burrow`];
  const carried = {
    ...held,
    state: { ...held.state, containers: { ...held.state.containers, [crow.member_id]: home } },
  };
  const cleared = advance(carried, START + 1200);
  assert.equal(cleared.state.containers[crow.member_id], home);
  assert.equal(
    Object.values(cleared.state.crows!).find((r) => r.member_id === crow.member_id)!.phase,
    'idle',
  );
});

// Breaks: accepted Attack leaves the coin hidden on a fighting crow or an active transport job.
test('Attack releases carried coin and pauses the crow return', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 31);
  world = act(world, 'drop', coin, 32);
  world = advance(world, START + 150);
  const carrier = Object.values(world.state.crows ?? {}).find((row) => row.phase === 'leg')!;
  const oldJob = carrier.job_id!;
  assert.equal(
    gameView(world)
      .entities.find((e) => e.id === carrier.member_id)
      ?.actions.some((a) => a.action_key === 'shoo' && a.available),
    true,
  );
  const attack = step(
    world,
    {
      id: 'aaaaaaaa-0000-4000-8000-000000000033' as never,
      world_context_id: world.context,
      payload: { type: 'attack', actor_id: world.character, target_id: carrier.member_id },
    },
    33,
  );
  assert.equal(attack.decision.kind, 'accepted', JSON.stringify(attack.decision));
  world = attack.world;
  assert.equal(ended(attack, oldJob), 'job.cancel');
  assert.equal(world.state.containers[coin], world.roomIds[`${prefix}:room/burrow`]);
  assert.equal(
    gameView(world)
      .entities.find((e) => e.id === carrier.member_id)
      ?.actions.some((a) => a.action_key === 'shoo' && a.available),
    false,
  );
  assert.equal(
    Object.values(world.state.crows ?? {}).find((row) => row.member_id === carrier.member_id)
      ?.phase,
    'paused_return',
  );
  world = advance(world, START + 450);
  assert.notEqual(
    Object.values(world.state.crows ?? {}).find((row) => row.member_id === carrier.member_id)
      ?.phase,
    'paused_return',
  );
  assert.equal(world.state.containers[coin], world.roomIds[`${prefix}:room/burrow`]);
});

// Breaks: a closed original nest admits deposit, or the now empty crow still offers Shoo.
test('closed original nest causes a dry room fallback before the next leg', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 41);
  world = act(world, 'drop', coin, 42);
  world = advance(world, START + 150);
  const carrier = Object.values(world.state.crows ?? {}).find((row) => row.phase === 'leg')!;
  const lid = ref('barrier', 'crow_nest_lid');
  world = {
    ...world,
    state: {
      ...world.state,
      barriers: { ...world.state.barriers, [key({ kind: 'barrier', barrier: lid })]: 'closed' },
    },
  };
  world = advance(world, START + 300);
  assert.equal(world.state.containers[coin], world.roomIds[`${prefix}:room/burrow`]);
  assert.equal(
    Object.values(world.state.crows ?? {}).find((row) => row.member_id === carrier.member_id)
      ?.phase,
    'idle',
  );
  const afterView = gameView(world).entities.find((e) => e.id === carrier.member_id);
  assert.ok(afterView);
  assert.equal(
    afterView.actions.some((a) => a.action_key === 'shoo'),
    false,
  );
});

// Breaks: a full nest accepts a ninth direct root or strands the carried coin.
test('full original nest causes a conserved room fallback', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  const nest = entity(world, 'item', 'crow_nest');
  const filler = entity(world, 'item', 'bandage');
  world = act(world, 'take', coin, 45);
  world = act(world, 'drop', coin, 46);
  world = advance(world, START + 150);
  world = {
    ...world,
    capacities: { ...world.capacities, [nest]: 1 },
    state: { ...world.state, containers: { ...world.state.containers, [filler]: nest } },
  };
  world = advance(world, START + 300);
  assert.equal(world.state.containers[coin], world.roomIds[`${prefix}:room/burrow`]);
  assert.equal(world.state.containers[filler], nest);
});

// Breaks: ordinary wander moves a crow on the boundary where its return job reached home.
test('a same-time return home suppresses the ordinary wander for that member', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 51);
  world = advance(world, START + 2700);
  world = act(world, 'drop', coin, 52);
  const member = Object.values(world.state.crows ?? {}).find(
    (row) => row.phase === 'acquire',
  )!.member_id;
  world = advance(world, START + 3450);
  const origin = world.state.created?.[member]?.origin;
  assert.equal(origin?.kind, 'spawned');
  if (origin?.kind !== 'spawned') return;
  const control = world.state.population_plans?.[key(origin.by)]!;
  const popJob = world.state.jobs?.[control.job_id]!;
  const home = Object.values(world.state.crows ?? {}).find(
    (row) => row.member_id === member,
  )!.job_id!;
  // The return as this instant's decision sees it: run, its row not yet gone.
  const returned = { ...world.state.jobs![home]!, status: 'completed' as const };
  world = advance(world, START + 3600);
  assert.equal(world.state.containers[member], world.roomIds[`${prefix}:room/burrow`]);
  assert.equal(
    Object.values(world.state.crows ?? {}).find((row) => row.member_id === member)?.phase,
    'idle',
  );
  const crowFirst = {
    ...world,
    state: {
      ...world.state,
      population_plans: { ...world.state.population_plans, [key(origin.by)]: control },
      jobs: { ...world.state.jobs, [control.job_id]: popJob, [home]: returned },
    },
  };
  const population = runPopulation(
    crowFirst,
    { id: 'aaaaaaaa-0000-4000-8000-000000000053' as never },
    control.job_id,
    popJob,
    () => 'aaaaaaaa-0000-4000-8000-000000000054' as never,
  );
  assert.equal(population.kind, 'accepted');
  if (population.kind === 'accepted')
    assert.equal(
      population.delta.ops.some((op) => op.op === 'entity.transfer' && op.entity_id === member),
      false,
    );
});

// Breaks: the leg that Shoo, or Attack then Flee, cancelled at the crow's home still suppresses the
// wander due at that leg's own instant.
test('a crow made idle at home wanders at the instant its cancelled leg was due', () => {
  for (const how of ['shoo', 'attack']) {
    let world = initial();
    const coin = entity(world, 'item', 'old_coin');
    world = act(world, 'take', coin, 71);
    world = advance(world, START + 3300);
    world = act(world, 'drop', coin, 72);
    world = advance(world, START + 3450);
    const crow = Object.values(world.state.crows ?? {}).find((r) => r.phase === 'leg')!;
    assert.equal(world.state.jobs?.[crow.job_id!]?.due_time, START + 3600);
    if (how === 'shoo') world = command(world, { type: 'shoo', crow_id: crow.member_id }, 73);
    else {
      world = command(world, { type: 'attack', target_id: crow.member_id }, 73);
      world = command(world, { type: 'flee' }, 74);
    }
    const idle = Object.values(world.state.crows ?? {}).find((r) => r.member_id === crow.member_id);
    assert.equal(idle?.phase, 'idle', how);
    assert.equal(world.state.containers[crow.member_id], world.roomIds[`${prefix}:room/burrow`]);
    world = advance(world, START + 3600);
    assert.equal(world.state.containers[crow.member_id], world.roomIds[`${prefix}:room/den`], how);
  }
});

// Breaks: a stale acquisition after Take suppresses an otherwise due ordinary wander.
test('same-time stale acquire permits the ordinary crow wander', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 61);
  world = advance(world, START + 3450);
  world = act(world, 'drop', coin, 62);
  const row = Object.values(world.state.crows ?? {}).find((r) => r.phase === 'acquire')!;
  const origin = world.state.created?.[row.member_id]?.origin;
  assert.equal(origin?.kind, 'spawned');
  if (origin?.kind !== 'spawned') return;
  const control = world.state.population_plans?.[key(origin.by)]!;
  const popJob = world.state.jobs?.[control.job_id]!;
  const oldJob = row.job_id!;
  const stale = { ...world.state.jobs![oldJob]!, status: 'completed' as const };
  world = act(world, 'take', coin, 63);
  world = advance(world, START + 3600);
  assert.equal(world.state.jobs?.[oldJob], undefined);
  const crowFirst = {
    ...world,
    state: {
      ...world.state,
      containers: {
        ...world.state.containers,
        [row.member_id]: world.roomIds[`${prefix}:room/burrow`],
      },
      population_plans: { ...world.state.population_plans, [key(origin.by)]: control },
      jobs: { ...world.state.jobs, [control.job_id]: popJob, [oldJob]: stale },
    },
  };
  const population = runPopulation(
    crowFirst,
    { id: 'aaaaaaaa-0000-4000-8000-000000000064' as never },
    control.job_id,
    popJob,
    () => 'aaaaaaaa-0000-4000-8000-000000000065' as never,
  );
  assert.equal(population.kind, 'accepted');
  if (population.kind === 'accepted')
    assert.equal(
      population.delta.ops.some(
        (op) =>
          op.op === 'entity.transfer' &&
          op.entity_id === row.member_id &&
          op.destination_id === world.roomIds[`${prefix}:room/den`],
      ),
      true,
    );
});

// Breaks: a job claiming return can execute against a still carrying leg occurrence.
test('crow job phase must match the current occurrence before moving custody', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 71);
  world = act(world, 'drop', coin, 72);
  world = advance(world, START + 150);
  const row = Object.values(world.state.crows ?? {}).find((r) => r.phase === 'leg')!;
  const job = world.state.jobs?.[row.job_id!]!;
  world = {
    ...world,
    state: {
      ...world.state,
      jobs: { ...world.state.jobs, [row.job_id!]: { ...job, crow_phase: 'return' } },
    },
  };
  const result = elapse(world, START + 300, 173);
  assert.equal(result.decision.kind, 'fault');
  assert.equal(result.world.state.containers[coin], row.member_id);
});

// Breaks: a crow row whose member was not spawned as this slot's hound generation still moves custody.
test('crow job refuses a carrier whose spawn origin names another role or generation', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 71);
  world = act(world, 'drop', coin, 72);
  world = advance(world, START + 150);
  const row = Object.values(world.state.crows ?? {}).find((r) => r.phase === 'leg')!;
  const member = world.state.created![row.member_id];
  const origin = member.origin as { generation: number };
  for (const forged of [{ role: 'prey' }, { generation: origin.generation + 1 }]) {
    const created = { ...world.state.created };
    created[row.member_id] = { ...member, origin: { ...origin, ...forged } } as typeof member;
    const result = elapse({ ...world, state: { ...world.state, created } }, START + 300, 173);
    assert.equal(result.decision.kind, 'fault', JSON.stringify(forged));
    assert.equal(result.world.state.containers[coin], row.member_id);
  }
});

// Breaks: a stale first Drop job steals a coin that was Taken and dropped again under a new cause.
test('Take before the due acquisition cancels the old intent', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 11);
  world = act(world, 'drop', coin, 12);
  const old = Object.values(world.state.crows ?? {}).find((row) => row.phase === 'acquire')!;
  world = act(world, 'take', coin, 13);
  assert.equal(
    Object.values(world.state.crows ?? {}).find((row) => row.member_id === old.member_id)?.phase,
    'idle',
  );
  world = advance(world, START + 150);
  assert.equal(world.state.containers[coin], world.body);
});

// Breaks: Shoo duplicates custody, leaves an active carrier job, or permits a second Shoo.
test('Shoo releases the exact carried coin and cancels its pending transport leg', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 21);
  world = act(world, 'drop', coin, 22);
  world = advance(world, START + 150);
  const carrier = Object.values(world.state.crows ?? {}).find((row) => row.phase === 'leg')!;
  const oldJob = carrier.job_id!;
  const shoo = step(
    world,
    {
      id: 'aaaaaaaa-0000-4000-8000-000000000023' as never,
      world_context_id: world.context,
      payload: { type: 'shoo', actor_id: world.character, crow_id: carrier.member_id },
    },
    23,
  );
  assert.equal(shoo.decision.kind, 'accepted', JSON.stringify(shoo.decision));
  world = shoo.world;
  assert.equal(ended(shoo, oldJob), 'job.cancel');
  assert.equal(world.state.containers[coin], world.roomIds[`${prefix}:room/burrow`]);
  assert.equal(
    Object.values(world.state.crows ?? {}).find((row) => row.member_id === carrier.member_id)
      ?.phase,
    'idle',
  );
  const again = step(
    world,
    {
      id: 'aaaaaaaa-0000-4000-8000-000000000024' as never,
      world_context_id: world.context,
      payload: { type: 'shoo', actor_id: world.character, crow_id: carrier.member_id },
    },
    24,
  );
  assert.equal(again.decision.kind, 'rejected');
});

// Breaks: one crow returning reserves the coin globally and blocks another eligible home crow.
test('a second home crow may bind a later Drop while the first returns', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 81);
  world = act(world, 'drop', coin, 82);
  world = advance(world, START + 300);
  const first = Object.values(world.state.crows ?? {}).find((r) => r.phase === 'leg')!;
  assert.equal(world.state.containers[first.member_id], world.roomIds[`${prefix}:room/den`]);
  world = command(world, { type: 'move', direction: 'west' }, 83);
  const shoo = step(
    world,
    {
      id: 'aaaaaaaa-0000-4000-8000-000000000084' as never,
      world_context_id: world.context,
      payload: { type: 'shoo', actor_id: world.character, crow_id: first.member_id },
    },
    84,
  );
  assert.equal(shoo.decision.kind, 'accepted', JSON.stringify(shoo.decision));
  world = act(shoo.world, 'take', coin, 85);
  world = command(world, { type: 'move', direction: 'east' }, 86);
  world = act(world, 'drop', coin, 87);
  const rows = Object.values(world.state.crows ?? {});
  assert.equal(rows.find((r) => r.member_id === first.member_id)?.phase, 'return');
  const second = rows.find((r) => r.phase === 'acquire');
  assert.ok(second);
  assert.notEqual(second.member_id, first.member_id);
  assert.equal(second.item_id, coin);
});

// Breaks: another scheduled custody change leaves the Drop intent stale and blocks elapsed forever.
test('crow acquisition harmlessly completes when another transfer moved the exact coin', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 201);
  world = act(world, 'drop', coin, 202);
  const job = Object.values(world.state.crows!).find((row) => row.phase === 'acquire')!.job_id!;
  const moved = world.roomIds[`${prefix}:room/den`];
  world = {
    ...world,
    state: { ...world.state, containers: { ...world.state.containers, [coin]: moved } },
  };
  world = advance(world, START + 150);
  assert.equal(world.state.containers[coin], moved);
  assert.equal(world.state.jobs?.[job], undefined);
  assert.equal(
    Object.values(world.state.crows!).find((row) => row.job_id === job),
    undefined,
  );
});

// Breaks: accepted Flee closes combat but strands a surviving carrier in paused_return forever.
test('Flee resumes the same surviving crow and preserves its released coin', () => {
  let world = initial();
  const coin = entity(world, 'item', 'old_coin');
  world = act(world, 'take', coin, 91);
  world = act(world, 'drop', coin, 92);
  world = advance(world, START + 300);
  const carrier = Object.values(world.state.crows ?? {}).find((r) => r.phase === 'leg')!;
  world = command(world, { type: 'move', direction: 'west' }, 93);
  world = command(world, { type: 'attack', target_id: carrier.member_id }, 94);
  assert.equal(
    Object.values(world.state.crows ?? {}).find((r) => r.member_id === carrier.member_id)?.phase,
    'paused_return',
  );
  world = command(world, { type: 'flee' }, 95);
  const resumed = Object.values(world.state.crows ?? {}).find(
    (r) => r.member_id === carrier.member_id,
  )!;
  assert.equal(resumed.phase, 'return');
  assert.equal(resumed.generation, carrier.generation);
  assert.equal(resumed.encounter_id, null);
  assert.equal(world.state.jobs?.[resumed.job_id!]?.status, 'pending');
  assert.equal(world.state.containers[coin], world.roomIds[`${prefix}:room/den`]);
  assert.equal(
    Object.values(world.state.encounters ?? {}).some((r) => r.status === 'open'),
    false,
  );
  world = advance(world, START + 450);
  assert.equal(world.state.containers[carrier.member_id], world.roomIds[`${prefix}:room/burrow`]);
  assert.equal(
    Object.values(world.state.crows ?? {}).find((r) => r.member_id === carrier.member_id)?.phase,
    'idle',
  );
  assert.equal(world.state.containers[coin], world.roomIds[`${prefix}:room/den`]);
});

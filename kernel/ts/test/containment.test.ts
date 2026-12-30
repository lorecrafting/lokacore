// size: allow 621, containment and carrying behavior share the same minimal custody fixture
// Containment: take, drop, give, has_item, items and NPCs in the world, target resolution and
// examine over them (R5 S4; 21 §7, §8; 03 §23; 04 §5.3). The world is built from the items
// known answer (protocol/fixtures/containers_cartridge_items_hash.json). Ids and the state hash are
// Python's hashlib over the IdSource input and the canonical state (numeric profile), never the
// kernel's; outcomes and rejection codes are hand-written from the rule's header.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hash } from '../src/foundation/canonical.ts';
import type { Command } from '../src/contracts.gen.ts';
import { accepted, allocator } from '../src/runtime/decision.ts';
import { carrying } from '../src/mechanics/containment/shared.ts';
import { decide as containment } from '../src/mechanics/containment/rule.ts';
import { resolved } from '../src/commands/actions.ts';
import { check } from '../src/runtime/invariants.ts';
import { loadCartridge, type Cartridge, type World } from '../src/index.ts';
import { describe } from '../src/mechanics/description_variant/shared.ts';
import { sight } from '../src/mechanics/movement/rule.ts';
import { resolve } from '../src/commands/target.ts';
import { admit, adopt, gameView, INSTALLED, newWorld, step } from '../src/runtime/world.ts';
import { holds } from '../src/runtime/invariants_world.ts';
import { read } from './read.ts';

const kat = read('protocol/fixtures/containers_cartridge_items_hash.json');
const CONTEXT = '0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f';
const CHARACTER = 'bd595711-ea5f-89a5-abb0-046cd349d2f9'; // ordinal 0
const BODY = '3d4829ad-9e43-81ef-bc10-66b1b267e157'; // 1
const FERRY = '1a7c3699-2844-8a55-b29f-eac079c7bf50'; // 2: rooms in ref order
const GREEN = '91fde0fc-dd14-846f-826e-245e45d16ec7'; // 3
const POST = '953a909b-3a29-8c5c-9e3f-4105b9a47c4b'; // 4: the mooring post detail
const BRAM = 'ff864ad5-cd56-80c8-9392-dc88bdc28fd2'; // 5: NPCs, then items in ref order
const OIL = '6a70d262-b6ea-8b64-9809-ec7f79d1521e'; // 6: lamp_oil, in the satchel
const LANTERN = '0f5f2329-bcff-82f4-948a-3d22a75fb068'; // 7: on the green
const SATCHEL = 'd530207e-b845-8be5-9d53-b44b2cf5d8a1'; // 8: at the landing, capacity 1
const OIL_VIEW = {
  id: OIL,
  name: 'item.lamp_oil.short',
  description: 'item.lamp_oil.description',
  kind: 'item',
  container_id: SATCHEL,
};
const CMD = 'e5f6a7b8-c9d0-8e1f-8a2b-4c5d6e7f8a9b';
const EVENT = 'e2870386-6797-8a1b-8e1a-b2c028c16c49'; // IdSource [context, CMD, 0], Python
const SEED = [1, 2, 3, 4];

const loaded = loadCartridge(
  new TextEncoder().encode(`{"cartridge":${kat.canonical},"content_hash":"${kat.sha256}"}`),
  INSTALLED,
);
assert.ok(loaded.ok, JSON.stringify(loaded));
const fresh = () => newWorld(loaded.cartridge as Cartridge, CONTEXT as World['context'], SEED);
const cmd = (payload: object): Command =>
  ({ id: CMD, world_context_id: CONTEXT, payload: { actor_id: CHARACTER, ...payload } }) as Command;
const take = (item_id: string) => cmd({ type: 'take', item_id });
const drop = (item_id: string) => cmd({ type: 'drop', item_id });
const give = (item_id: string, recipient_id: string) =>
  cmd({ type: 'give', item_id, recipient_id });
const move = (direction: string) => cmd({ type: 'move', direction });
const run = (w: World, ...cs: Command[]) => cs.reduce((x, c) => step(x, c, 0).world, w);
// An engine verb as the GameView advertises it on an entity (commands/actions.ts).
const verb = (key: string, scope: string) => ({
  available: true,
  action_key: key,
  label: `action.${key}`,
  target: { kind: 'entity', scopes: [scope] },
  input: [],
});

// Breaks: entity ids minted from other ordinals or in another order, an item placed at the
// wrong container, a capacity lost, or the GameView listing what is elsewhere or a verb on the
// wrong entity (take on the NPC, drop on an item in the room).
test('a fresh world mints NPCs then items after the details and places each', () => {
  const w = fresh();
  assert.deepEqual(w.state.containers, {
    [BODY]: FERRY,
    [BRAM]: FERRY,
    [OIL]: SATCHEL,
    [LANTERN]: GREEN,
    [SATCHEL]: FERRY,
  });
  assert.deepEqual(w.capacities, { [BRAM]: 1, [SATCHEL]: 1, [OIL]: 0, [LANTERN]: 0 });
  const view = gameView(w);
  assert.deepEqual(view.entities, [
    {
      id: BRAM,
      name: 'npc.bram.short',
      description: 'npc.bram.description',
      room_line: 'npc.bram.room',
      kind: 'npc',
      actions: [],
    },
    {
      id: SATCHEL,
      name: 'item.satchel.short',
      description: 'item.satchel.description',
      room_line: 'item.satchel.room',
      kind: 'item',
      actions: [verb('take', 'room_contents')],
      contents: [{ ...OIL_VIEW, actions: [verb('take', 'room_contents')] }],
    },
  ]);
  assert.deepEqual(view.inventory, []);
});

// Breaks: a take that proposes another op, source or destination, a missing event, the
// contents of a container left behind (stored twice), or the change not adopted.
test('take proposes one transfer to the body and item_acquired, at the Python state hash', () => {
  const { decision, world } = step(fresh(), take(SATCHEL), 0);
  assert.deepEqual(decision, {
    kind: 'accepted',
    outcome: 'taken',
    delta: {
      ops: [
        {
          op: 'entity.transfer',
          writer_group: 0,
          entity_id: SATCHEL,
          source_id: FERRY,
          destination_id: BODY,
        },
      ],
    },
    events: [
      {
        id: EVENT,
        world_context_id: CONTEXT,
        scope: { kind: 'player', character_id: CHARACTER },
        actor_id: CHARACTER,
        logical_time: 0,
        position: 1,
        causation_id: CMD,
        correlation_id: CMD,
        payload: { type: 'item_acquired', item_id: SATCHEL, holder_id: BODY },
      },
    ],
    effects: [],
    rng: SEED,
    // One engine line, outside the delta (loka-kgd.185); the Book words it from the shared table.
    narration: [
      {
        key: 'item.taken',
        bindings: { item: 'item.satchel.short' },
        participants: { actor: BODY },
      },
    ],
  });
  assert.equal(
    hash(world.state as never),
    'fb828aedb07fd77bab6905d0707c214e7dc85f0d0f067e1f118cd6b237ccf06b',
  );
  // A container without a barrier is open (c1-locks Q1): the oil comes out of the satchel.
  const oil = step(fresh(), take(OIL), 0).decision;
  assert.equal(oil.kind === 'accepted' && oil.outcome, 'taken');
  assert.equal(oil.kind === 'accepted' && (oil.delta.ops[0] as never)['source_id'], SATCHEL);
  const held = [
    verb('drop', 'inventory'),
    { ...verb('give', 'inventory'), target_ids: [SATCHEL, BRAM] },
  ];
  assert.deepEqual(gameView(world).inventory, [
    {
      id: SATCHEL,
      name: 'item.satchel.short',
      description: 'item.satchel.description',
      kind: 'item',
      actions: held,
      contents: [{ ...OIL_VIEW, actions: [verb('take', 'room_contents')] }], // take's own TargetSpec
    },
  ]);
});

// Breaks: a drop or give with the wrong destination or event, or a wrong event payload.
test('drop leaves the item in the room with item_dropped; give hands it to the NPC', () => {
  const held = run(fresh(), take(SATCHEL));
  const dropped = step(held, drop(SATCHEL), 0);
  assert.equal(dropped.world.state.containers[SATCHEL], FERRY);
  assert.deepEqual(dropped.decision.kind === 'accepted' && dropped.decision.events[0].payload, {
    type: 'item_dropped',
    item_id: SATCHEL,
    room_id: FERRY,
  });
  const given = step(held, give(SATCHEL, BRAM), 0);
  assert.equal(given.world.state.containers[SATCHEL], BRAM);
  assert.deepEqual(given.decision.kind === 'accepted' && given.decision.events[0].payload, {
    type: 'item_acquired',
    item_id: SATCHEL,
    holder_id: BRAM,
  });
});

// Breaks: an accepted drop, give or put with no line, a line with the wrong key, a missing
// recipient or container binding, or the actor's character id where its body belongs.
test('each accepted drop, give and put narrates exactly one line with its item and actor', () => {
  const held = run(fresh(), take(SATCHEL));
  const said = (w: World, c: Command) => {
    const d = step(w, c, 0).decision;
    return d.kind === 'accepted' ? d.narration : d;
  };
  const satchel = 'item.satchel.short';
  assert.deepEqual(said(held, drop(SATCHEL)), [
    { key: 'item.dropped', bindings: { item: satchel }, participants: { actor: BODY } },
  ]);
  assert.deepEqual(said(held, give(SATCHEL, BRAM)), [
    {
      key: 'item.given',
      bindings: { item: satchel, to: 'npc.bram.short' },
      participants: { actor: BODY, recipient: BRAM },
    },
  ]);
  const oil = run(held, take(OIL));
  assert.deepEqual(said(oil, cmd({ type: 'put', item_id: OIL, container_id: SATCHEL })), [
    {
      key: 'item.put',
      bindings: { item: 'item.lamp_oil.short', container: satchel },
      participants: { actor: BODY, container: SATCHEL },
    },
  ]);
});

// Breaks: a missing or wrong check, a rejection that changes the world (04 §5.0), or an
// invariant a sequence of commands can break.
test('each bad take, drop and give is rejected with its code and consumes nothing', () => {
  const holding = run(fresh(), take(SATCHEL), move('north'), take(LANTERN), move('south'));
  const full = run(holding, give(LANTERN, BRAM));
  const rows: [World, Command, string][] = [
    [fresh(), take('11111111-2222-4333-8444-555555555555'), 'not_found'],
    [fresh(), take(POST), 'not_found'], // a detail is no entity
    [fresh(), take(BRAM), 'invalid_target'],
    [fresh(), take(LANTERN), 'not_present'], // on the green
    [holding, take(SATCHEL), 'invalid_state'], // already held
    [fresh(), drop(SATCHEL), 'not_owned'],
    [fresh(), give(SATCHEL, BRAM), 'not_owned'],
    [holding, give(SATCHEL, POST), 'not_found'],
    [holding, give(SATCHEL, LANTERN), 'invalid_target'],
    [run(holding, move('north')), give(SATCHEL, BRAM), 'not_present'],
    [full, give(SATCHEL, BRAM), 'invalid_state'], // Bram's capacity is 1
  ];
  for (const [w, c, code] of rows) {
    const r = step(w, c, 0);
    assert.deepEqual(r.decision, { kind: 'rejected', error: { code } }, JSON.stringify(c.payload));
    assert.equal(r.world, w);
  }
  for (const w of [holding, full, run(full, drop(SATCHEL))])
    for (const id of ['one_container_per_item', 'containment_acyclic', 'player_in_one_room'])
      assert.ok(holds(id, w), id);
});

// Breaks: an invariant check that always holds.
test('the containment invariants fail on a broken world', () => {
  const w = fresh();
  const at = (containers: object) => ({ ...w, state: { ...w.state, containers } }) as World;
  const c = w.state.containers;
  assert.equal(holds('one_container_per_item', at({ ...c, [LANTERN]: CMD })), false);
  const { [LANTERN]: _, ...lost } = c;
  assert.equal(holds('one_container_per_item', at(lost)), false);
  assert.equal(holds('containment_acyclic', at({ ...c, [SATCHEL]: OIL })), false); // a cycle
  assert.equal(holds('containment_acyclic', at({ ...c, [LANTERN]: SATCHEL })), false); // 2 > 1
  assert.ok(holds('containment_acyclic', at({ ...c, [LANTERN]: BRAM })));
  assert.equal(holds('containment_acyclic', at({ ...c, [BODY]: CMD })), false); // no room
});

// Breaks: a per-entity walk over every container, which the simulator runs every step
// (quadratic: 4,000 items in one room took about a second, 20,000 about half a minute).
// Linear takes tens of ms here; the bound leaves room for a slow CI machine.
test('containment_acyclic is linear in the items of one room', () => {
  const w = fresh();
  const many = Array.from({ length: 20_000 }, (_, i) => [`coin${i}`, FERRY]);
  const containers = { ...w.state.containers, ...Object.fromEntries(many) };
  const t = performance.now();
  assert.ok(holds('containment_acyclic', { ...w, state: { ...w.state, containers } } as World));
  assert.ok(performance.now() - t < 2000);
});

// Breaks: the declared capacities or the containment cycle check missing from the proposal
// path (foundation/compose.ts), so a transfer the rule did not guard would commit.
test('a transfer past a capacity or into its own contents faults and commits nothing', () => {
  const w = fresh();
  const transfer = (entity_id: string, source_id: string, destination_id: string) => {
    const ops = [{ op: 'entity.transfer', writer_group: 0, entity_id, source_id, destination_id }];
    const decision = admit('containment', accepted(w, 'x', ops as never, []) as never);
    return adopt(w, decision, take(SATCHEL) as never, allocator(w, take(SATCHEL)), 0);
  };
  const target = (e: string) => ({ kind: 'containment', entity_id: e });
  for (const [r, code, e] of [
    [transfer(LANTERN, GREEN, SATCHEL), 'capacity_exceeded', LANTERN],
    [transfer(SATCHEL, FERRY, OIL), 'containment_cycle', SATCHEL],
  ] as const) {
    assert.deepEqual(r.decision, { kind: 'fault', code, target: target(e) });
    assert.equal(r.world, w);
  }
});

// Breaks: has_item reading the wrong holder, only direct contents, or another actor's body.
test('has_item holds for an item the actor carries, also inside a carried container', () => {
  const line = (w: World, actor = CHARACTER) => {
    const lantern = w.entities[LANTERN] as any;
    const of = { description: lantern.room_line, variants: lantern.room_line_variants };
    return describe(w, actor as never, of);
  };
  assert.equal(line(fresh()), 'item.lantern.room');
  const carrying = run(fresh(), take(SATCHEL));
  assert.equal(line(carrying), 'item.lantern.room_oil'); // the oil is in the satchel
  assert.equal(line(carrying, BRAM), 'item.lantern.room'); // Bram has no body here
  assert.equal(line(run(carrying, give(SATCHEL, BRAM))), 'item.lantern.room');
});

// Breaks: entities outside the room or the body resolvable, contents of a container reachable,
// or keywords not matched.
test('target resolution names items and NPCs in the room and items the actor holds', () => {
  const r = (w: World, text: string) => resolve(w, CHARACTER as never, text);
  const w = fresh();
  assert.deepEqual(r(w, 'the ferryman'), { kind: 'unique', target_id: BRAM });
  assert.deepEqual(r(w, 'leather satchel'), { kind: 'unique', target_id: SATCHEL });
  assert.deepEqual(r(w, 'lantern'), { kind: 'none' }); // on the green
  assert.deepEqual(r(w, 'flask'), { kind: 'none' }); // inside the satchel
  const away = run(w, take(SATCHEL), move('north'));
  assert.deepEqual(r(away, 'satchel'), { kind: 'unique', target_id: SATCHEL }); // held
  assert.deepEqual(r(away, 'bram'), { kind: 'none' });
});

// Breaks: examine that ignores entities, or admits one elsewhere.
test('look with a target_id examines an item or NPC here or held, else not_present', () => {
  const look = (w: World, target_id: string) =>
    step(w, cmd({ type: 'look', target_id }), 0).decision;
  const examined = accepted(fresh(), 'examined', [], []);
  assert.deepEqual(look(fresh(), BRAM), examined);
  assert.deepEqual(look(fresh(), SATCHEL), examined);
  assert.deepEqual(look(run(fresh(), take(SATCHEL), move('north')), SATCHEL), examined);
  assert.deepEqual(look(fresh(), LANTERN), { kind: 'rejected', error: { code: 'not_present' } });
  assert.deepEqual(look(fresh(), OIL), { kind: 'rejected', error: { code: 'not_present' } });
});

// Breaks: scan omitting an NPC or an item in the room beyond, listing one inside a container
// there (the oil in the satchel), or changing anything: state, RNG, time, events (00 §4.1).
test('scan lists the NPCs and items in each room beyond, and changes nothing', () => {
  const w = fresh();
  const s = step(w, cmd({ type: 'scan' }), 0);
  const nothing = { delta: { ops: [] }, events: [], effects: [], rng: SEED };
  assert.deepEqual(s.decision, { kind: 'accepted', outcome: 'scanned', ...nothing });
  assert.deepEqual(s.world.state, w.state);
  assert.deepEqual(sight(w, BODY as never), [
    { direction: 'north', room: GREEN, entities: [LANTERN] },
  ]);
  const green = run(w, move('north'));
  const back = [{ direction: 'south', room: FERRY, entities: [BRAM, SATCHEL] }];
  assert.deepEqual(sight(green, BODY as never), back);
});

// Controlled carrying worlds reuse the frozen entity identities; no artifact answers are changed.
const massed = (masses: Record<string, number>, max_grams: number): World => {
  const w = fresh();
  return {
    ...w,
    cartridge: { ...w.cartridge, world: { ...w.cartridge.world, carry: { max_grams } } },
    entities: Object.fromEntries(
      Object.entries(w.entities).map(([id, e]) => [
        id,
        e.kind === 'item' ? { ...e, mass_grams: masses[e.key] } : e,
      ]),
    ),
  };
};
const forced = (w: World, entity_id: string, destination_id: string) => {
  const ops = [
    {
      op: 'entity.transfer',
      writer_group: 0,
      entity_id,
      source_id: w.state.containers[entity_id],
      destination_id,
    },
  ];
  const decision = admit('containment', accepted(w, 'forced', ops as never, []) as never);
  const result = adopt(w, decision, take(entity_id) as never, allocator(w, take(entity_id)), 0);
  assert.equal(result.decision.kind, 'accepted');
  return result.world;
};

// Breaks: dropping nested mass, using >= at equality, or advertising a Take the rule refuses.
// Held lantern 3000 + satchel shell 1000 + enclosed oil 2000 = 6000.
test('nested Take fits equality and reports the same carrying refusal in the view', () => {
  for (const [cap, kind] of [
    [6000, 'accepted'],
    [5999, 'rejected'],
  ] as const) {
    const w = forced(massed({ lantern: 3000, satchel: 1000, lamp_oil: 2000 }, cap), LANTERN, BODY);
    const result = step(w, take(SATCHEL), 0);
    assert.equal(result.decision.kind, kind);
    const view = gameView(w);
    const offered = view.entities
      .find((e) => e.id === SATCHEL)!
      .actions.find((a) => a.action_key === 'take')!;
    assert.equal(offered.available, kind === 'accepted');
    if (kind === 'rejected') {
      assert.deepEqual(result.decision, { kind: 'rejected', error: { code: 'over_load' } });
      assert.equal(result.world, w);
      assert.ok(!offered.available);
      if (!offered.available) assert.deepEqual(offered.reason, { code: 'over_load' });
    }
    const resolves = Object.fromEntries(
      Object.values(resolved(w, w.character)).map((a) => [a.key, a.command]),
    );
    assert.ok(
      check('gameview_agrees_with_admission', {
        view,
        command: take(SATCHEL),
        decision: result.decision,
        resolves,
      }),
    );
  }
});

// Breaks: naming the code by the total instead of the item (pass-1 R3), > vs >= at the item's own mass,
// or the view admission invariant not knowing over_load.
// Satchel 1000 + enclosed oil 2000 = 3000 alone; a held 1 g lantern makes the same Take over_load.
test('Take names too_heavy only when the item alone exceeds the ceiling, else over_load', () => {
  const alone = (cap: number) => massed({ lantern: 1, satchel: 1000, lamp_oil: 2000 }, cap);
  assert.equal(step(alone(3000), take(SATCHEL), 0).decision.kind, 'accepted');
  assert.deepEqual(step(alone(2999), take(SATCHEL), 0).decision, {
    kind: 'rejected',
    error: { code: 'too_heavy' },
  });
  const loaded = forced(alone(3000), LANTERN, BODY);
  const decision = step(loaded, take(SATCHEL), 0).decision;
  assert.deepEqual(decision, { kind: 'rejected', error: { code: 'over_load' } });
  // The view shows over_load: a Take listed as available would disagree with admission.
  const view = gameView(loaded);
  const open = {
    ...view,
    entities: view.entities.map((e) =>
      e.id !== SATCHEL ? e : { ...e, actions: e.actions.map((a) => ({ ...a, available: true })) },
    ),
  };
  const observation = { view, command: take(SATCHEL), decision };
  assert.ok(check('gameview_agrees_with_admission', observation));
  assert.equal(check('gameview_agrees_with_admission', { ...observation, view: open }), false);
});

// Breaks: charging an owned extraction twice, prohibiting forced overload, or gating escape transfers.
// Forced bag+oil 3000 exceeds max 0; extracting oil changes no load and giving it sheds 2000.
test('forced overload preserves owned extraction, Give and Drop while blocking positive Take', () => {
  const w = forced(massed({ lantern: 1, satchel: 1000, lamp_oil: 2000 }, 0), SATCHEL, BODY);
  const extracted = step(w, take(OIL), 0);
  assert.equal(extracted.decision.kind, 'accepted');
  assert.equal(extracted.world.state.containers[OIL], BODY);
  const given = step(extracted.world, give(OIL, BRAM), 0);
  assert.equal(given.decision.kind, 'accepted');
  assert.equal(given.world.state.containers[OIL], BRAM);
  const dropped = step(given.world, drop(SATCHEL), 0);
  assert.equal(dropped.decision.kind, 'accepted');
  assert.equal(dropped.world.state.containers[SATCHEL], FERRY);
  const nearby = {
    ...w,
    state: { ...w.state, containers: { ...w.state.containers, [LANTERN]: FERRY as never } },
  };
  assert.deepEqual(step(nearby, take(LANTERN), 0).decision, {
    kind: 'rejected',
    error: { code: 'too_heavy' }, // 1 g alone exceeds the 0 g ceiling
  });
});

// Breaks: signed32 accumulation or deduplicating held instances by their shared definition.
// Two held lanterns weigh 1000 or 4294967294; a 1g external subtree exceeds the respective cap.
test('large masses and repeated definitions stay exact by item identity', () => {
  for (const [mass, cap] of [
    [500, 1000],
    [2147483647, 2147483647],
  ]) {
    let w = forced(massed({ lantern: mass, satchel: 0, lamp_oil: 1 }, cap), LANTERN, BODY);
    w = {
      ...w,
      entities: { ...w.entities, [EVENT]: w.entities[LANTERN] },
      state: { ...w.state, containers: { ...w.state.containers, [EVENT]: FERRY as never } },
    };
    w = forced(w, EVENT, BODY);
    assert.deepEqual(step(w, take(SATCHEL), 0).decision, {
      kind: 'rejected',
      error: { code: 'over_load' },
    });
    assert.equal(step(w, drop(LANTERN), 0).decision.kind, 'accepted');
  }
});

// Breaks: mistaking a zero shell for a zero subtree, treating explicit zero as missing,
// or concealing missing mass as a zero/too_heavy result.
test('zero subtree is neutral but positive contents and malformed mass remain distinct', () => {
  const w = massed({ lantern: 0, satchel: 0, lamp_oil: 1 }, 0);
  const nearby = {
    ...w,
    state: { ...w.state, containers: { ...w.state.containers, [LANTERN]: FERRY as never } },
  };
  assert.equal(step(nearby, take(LANTERN), 0).decision.kind, 'accepted');
  assert.deepEqual(step(w, take(SATCHEL), 0).decision, {
    kind: 'rejected',
    error: { code: 'too_heavy' },
  });
  const bad = massed({ lantern: 0, satchel: 0 }, 0); // oil mass deliberately omitted
  assert.deepEqual(step(bad, take(SATCHEL), 0).decision, {
    kind: 'fault',
    code: 'precondition_failed',
  });
});

// Breaks: resetting the supplied Steps, scanning uncharged custody rows or allocating an event
// after exhaustion. Reach edge + get-walk edge + ancestry row + five index rows + three nodes =
// eleven charges.
test('carrying charges prior policy work before accumulation and event allocation', () => {
  const w = massed({ lantern: 3000, satchel: 1000, lamp_oil: 2000 }, 6000);
  for (const [spent, kind] of [
    [32757, 'accepted'],
    [32758, 'fault'],
  ] as const) {
    const steps = { n: spent };
    const mint =
      kind === 'fault'
        ? () => {
            throw new Error('exhausted carrying allocated an event');
          }
        : allocator(w, take(SATCHEL));
    const decision = containment(w, take(SATCHEL) as never, mint, steps);
    assert.equal(decision.kind, kind);
    assert.equal(steps.n, spent + 11);
    if (kind === 'fault') assert.deepEqual(decision, { kind: 'fault', code: 'budget_exceeded' });
  }
});

// Breaks: slot-holder recognition scans entries outside the shared carrying budget.
test('slot-holder indexing shares the carrying budget before inspecting worn mass', () => {
  const base = massed({ lantern: 3000, satchel: 0, lamp_oil: 1 }, 0);
  const w: World = {
    ...base,
    slots: { cloak: EVENT as never },
    state: {
      ...base.state,
      containers: { [BODY]: FERRY, [OIL]: FERRY, [LANTERN]: EVENT, [EVENT]: BODY } as never,
    },
  };
  // Ancestry + four custody rows + oil/body/holder/lantern nodes + one slot entry = ten.
  assert.equal(carrying(w, w.body, { n: 32758 })(OIL as never), 'too_heavy');
  assert.equal(carrying(w, w.body, { n: 32759 })(OIL as never), 'budget_exceeded');
});

// Breaks: looking up a cached neutral result again after exhaustion or inventing an unknown
// zero result to escape the exhausted counter. Neutral admission never totals current load.
test('cached owned and zero neutral results survive later budget exhaustion', () => {
  const ownedBase = forced(massed({ lantern: 1, satchel: 1000, lamp_oil: 2000 }, 0), SATCHEL, BODY);
  const owned: World = {
    ...ownedBase,
    state: {
      ...ownedBase.state,
      containers: { ...ownedBase.state.containers, [LANTERN]: FERRY as never },
    },
  };
  const ownSteps = { n: 32766 };
  const own = carrying(owned, owned.body, ownSteps);
  assert.equal(own(OIL as never), undefined); // oil → satchel → body, two charges
  assert.equal(own(LANTERN as never), 'budget_exceeded');
  assert.equal(own(OIL as never), undefined);
  assert.equal(ownSteps.n, 32769);
  const zeroBase = massed({ lantern: 0, satchel: 1000, lamp_oil: 2000 }, 0);
  const zero: World = {
    ...zeroBase,
    state: {
      ...zeroBase.state,
      containers: { ...zeroBase.state.containers, [LANTERN]: FERRY as never },
    },
  };
  const zeroSteps = { n: 32761 };
  const empty = carrying(zero, zero.body, zeroSteps);
  assert.equal(empty(LANTERN as never), undefined); // ancestry + five rows + lantern = seven
  assert.equal(empty(SATCHEL as never), 'budget_exceeded');
  assert.equal(empty(LANTERN as never), undefined);
  assert.equal(zeroSteps.n, 32769);
});

// Breaks: key-based carrying projection or invariant lookup ignores an alias resolving to Take.
test('a Take alias advertises too_heavy and cannot evade the view admission invariant', () => {
  const base = massed({ lantern: 0, satchel: 1000, lamp_oil: 2000 }, 2000);
  const alias = {
    key: 'lift',
    name: 'item.satchel.short',
    accessibility: 'item.satchel.short',
    target: { kind: 'entity', scopes: ['room_contents'] },
    input: [],
    command: 'take',
    priority: 0,
    policy: { op: 'all', items: [] },
  };
  const w: World = {
    ...base,
    cartridge: {
      ...base.cartridge,
      actions: { ...base.cartridge.actions, 'items_sampler@0.0.1:action/lift': alias as never },
    },
  };
  const command = take(SATCHEL);
  const decision = step(w, command, 0, 'lift' as never).decision;
  assert.deepEqual(decision, { kind: 'rejected', error: { code: 'too_heavy' } });
  const view = gameView(w);
  const offer = view.entities
    .find((e) => e.id === SATCHEL)!
    .actions.find((a) => a.action_key === 'lift')!;
  assert.ok(!offer.available);
  if (!offer.available) assert.deepEqual(offer.reason, { code: 'too_heavy' });
  const observation = { view, command, decision, action_key: 'lift', resolves: { lift: 'take' } };
  assert.ok(check('gameview_agrees_with_admission', observation));
  const drift = {
    ...view,
    entities: view.entities.map((e) =>
      e.id !== SATCHEL
        ? e
        : {
            ...e,
            actions: e.actions.map((a) =>
              a.action_key !== 'lift' ? a : { ...a, available: true },
            ),
          },
    ),
  };
  assert.equal(check('gameview_agrees_with_admission', { ...observation, view: drift }), false);
});

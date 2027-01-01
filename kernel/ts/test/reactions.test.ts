// size: allow 520, every reaction step kind shares the green world and delivery harness
// reaction@1 (Early R7/R8 R; 21 §3.4, §11; 06 §14; 04 §5.2-§5.4): reaction deliveries in the
// proposal, their writer groups, causal positions and budgets, and the loader's reaction checks.
// Worlds are the green known answer (protocol/fixtures/cartridge_green_hash.json: 06:00, the
// player and Bram at the ferry landing, Maud on the green; Bram to the green at 19:00, Maud to the
// landing at 20:00; green_noticed and lamps_lit (19:00-20:00 only) on someone entering the green,
// gossip on green_busy changing while it is true, ring on entering the belfry, and four rules
// swinging bell_up and rope_taut forever), variants re-hashed with node:crypto over their
// canonical bytes. Ids are IdSource and job CommandIds over the literal inputs, computed with
// Python hashlib (numeric profile); limits are composition-profile.json's literals.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import type {
  CharacterId,
  Command,
  CommandId,
  DefinitionRef,
  DomainEvent,
  EntityId,
} from '../src/contracts.gen.ts';
import { loadCartridge, step as dropping, type Cartridge, type World } from '../src/index.ts';
import { encode } from '../src/foundation/canonical.ts';
import { accepted, allocator, type Event } from '../src/runtime/decision.ts';
import { admit, adopt, INSTALLED, newWorld } from '../src/runtime/world.ts';
import { FILTERS } from '../src/mechanics/reaction.ts';
import { read } from './read.ts';
import { ended, step } from './harness.ts';

const CONTEXT = '0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f';
const CMD = 'e5f6a7b8-c9d0-8e1f-8a2b-4c5d6e7f8a9b';
const G = 'green_sampler@0.0.1';
const ref = (kind: string, key: string) =>
  ({ cartridge_id: 'green_sampler', cartridge_version: '0.0.1', kind, key }) as DefinitionRef;
// Fresh-world ids under the nil CommandId: ordinal 1 the body, 3 the landing, 4 the green, 5
// Bram, 6 Maud, 7 Bram's first job, 8 Maud's; the run_job CommandIds of those jobs at 19:00 and
// 20:00.
const BODY = '3d4829ad-9e43-81ef-bc10-66b1b267e157';
const LANDING = '91fde0fc-dd14-846f-826e-245e45d16ec7';
const GREEN = '953a909b-3a29-8c5c-9e3f-4105b9a47c4b';
const BRAM = 'ff864ad5-cd56-80c8-9392-dc88bdc28fd2';
const MAUD = '6a70d262-b6ea-8b64-9809-ec7f79d1521e';
const BRAM_JOB = '0f5f2329-bcff-82f4-948a-3d22a75fb068';
const MAUD_JOB = 'd530207e-b845-8be5-9d53-b44b2cf5d8a1';
const RUN_BRAM = '2c814147-52f5-8be6-8919-4c4bf7939a69';
const RUN_MAUD = '11ea9088-1d7a-89a0-86d4-857aa3c872e8';
const H = (h: number) => h * 3600;

const load = (f: (c: any) => void) => {
  const c = structuredClone(read('protocol/fixtures/cartridge_green_hash.json').value);
  f(c);
  const text = encode(c);
  const h = createHash('sha256').update(text).digest('hex');
  return loadCartridge(new TextEncoder().encode(`{"cartridge":${text},"content_hash":"${h}"}`), {
    kernel_api: INSTALLED.kernel_api,
    capabilities: Object.fromEntries(Object.keys(c.lock.capabilities).map((k) => [k, [1]])),
    content_schema: 1,
    rule_ir: 1,
    client_features: [],
  });
};
const world = (f: (c: any) => void = () => {}): World => {
  const loaded = load(f);
  assert.ok(loaded.ok, JSON.stringify(loaded));
  return newWorld(loaded.cartridge as Cartridge, CONTEXT as World['context'], [1, 2, 3, 4]);
};
const cmd = (w: World, payload: object, id = CMD): Command =>
  ({ id, world_context_id: CONTEXT, payload: { actor_id: w.character, ...payload } }) as Command;
const move = (w: World, direction: string) => step(w, cmd(w, { type: 'move', direction }), 0);
const instance = { kind: 'instance', world_context_id: CONTEXT };
const assign = (fact: string, writer_group: number) => ({
  op: 'fact.assign',
  writer_group,
  fact: ref('fact', fact),
  scope: instance,
  expected: false,
  value: true,
});
// An event as position, logical time, payload (fact_changed by fact key), and the position of
// the event that caused it (0: the command or a run_job, by id).
const shape = (events: readonly DomainEvent[]) =>
  events.map((e) => [
    e.position,
    e.logical_time,
    e.payload.type === 'fact_changed'
      ? `${e.payload.fact.key} ${e.payload.old}>${e.payload.new}`
      : e.payload,
    events.find((c) => (c.id as string) === e.causation_id)?.position ?? e.causation_id,
    e.correlation_id,
  ]);
const facts = (w: World) =>
  Object.fromEntries(
    Object.entries(w.state.facts ?? {}).map(([k, v]) => [JSON.parse(k).fact.key, v]),
  );

// Breaks: a root event's reaction not delivered, delivered in the root's writer group or with a
// group a failed `when` consumed (lamps_lit is out of its hours at 06:00), its fact_changed not at
// the next position or not caused by its trigger, `when` read on committed state (gossip's
// green_busy is still false there), or a chain stopping at depth 1.
test('a move into the green triggers green_noticed, whose fact_changed triggers gossip', () => {
  const w = world();
  const s = move(w, 'north');
  assert.ok(s.decision.kind === 'accepted', JSON.stringify(s.decision));
  const ops = s.decision.delta.ops;
  assert.deepEqual(JSON.parse(JSON.stringify(ops.filter((o) => o.op === 'fact.assign'))), [
    assign('green_busy', 1),
    assign('gossip_spread', 2),
  ]);
  assert.deepEqual(
    new Set(ops.filter((o) => o.op !== 'fact.assign').map((o) => o.writer_group)),
    new Set([0]),
  );
  assert.deepEqual(shape(s.decision.events), [
    [1, H(6), { type: 'entity_entered_room', entity_id: BODY, room_id: GREEN }, CMD, CMD],
    [2, H(6), 'green_busy false>true', 1, CMD],
    [3, H(6), 'gossip_spread false>true', 2, CMD],
  ]);
  assert.deepEqual(facts(s.world), { green_busy: true, gossip_spread: true });
});

// Breaks: job-root reactions skipped or run only after every job (Maud's arrival would come
// before them), a job's writer group shared with its reactions or numbered apart from them (one
// counter: root 0, then each job and delivery in turn), deliveries in map order instead of rule
// key order (the second world inserts the rules reversed), a job-root reaction's `when` read at
// the advance's target (20:30, outside lamps_lit's 19:00-20:00) instead of the event's time, or
// its fact_changed at the target time.
test("a wait runs Bram's arrival's reactions to quiescence before Maud's job", () => {
  const reversed = (w: World) => {
    const reactions = Object.fromEntries(Object.entries(w.cartridge.reactions!).reverse());
    return newWorld({ ...w.cartridge, reactions }, CONTEXT as World['context'], [1, 2, 3, 4]);
  };
  for (const w of [world(), reversed(world())]) {
    const s = step(w, cmd(w, { type: 'wait', until: H(20) + 1800 }), 0);
    assert.ok(s.decision.kind === 'accepted', JSON.stringify(s.decision));
    assert.deepEqual(
      s.decision.delta.ops.map((o) => [o.writer_group, o.op, 'fact' in o ? o.fact.key : '']),
      [
        [0, 'time.advance', ''],
        [1, 'entity.transfer', ''],
        [1, 'job.complete', ''],
        [1, 'job.schedule', ''],
        [2, 'fact.assign', 'green_busy'],
        [3, 'fact.assign', 'lamps_lit'],
        [4, 'fact.assign', 'gossip_spread'],
        [5, 'entity.transfer', ''],
        [5, 'job.complete', ''],
        [5, 'job.schedule', ''],
      ],
    );
    assert.deepEqual(shape(s.decision.events), [
      [1, H(19), { type: 'entity_entered_room', entity_id: BRAM, room_id: GREEN }, RUN_BRAM, CMD],
      [2, H(19), 'green_busy false>true', 1, CMD],
      [3, H(19), 'lamps_lit false>true', 1, CMD],
      [4, H(19), 'gossip_spread false>true', 2, CMD],
      [5, H(20), { type: 'entity_entered_room', entity_id: MAUD, room_id: LANDING }, RUN_MAUD, CMD],
    ]);
    assert.deepEqual(facts(s.world), { green_busy: true, lamps_lit: true, gossip_spread: true });
    assert.deepEqual([ended(s, BRAM_JOB), ended(s, MAUD_JOB)], ['job.complete', 'job.complete']);
  }
});

// Breaks (04 §5.4, 06 §14): a cycle not stopped (the step never returns), stopped by truncating
// the chain and committing it (it would also fault conflicting_write: two groups write bell_up),
// or committing any part of the move, or the limit misnamed. By hand: ring at depth 1, then two
// deliveries and two guard leaves per depth, so depth 33 comes at delivery 64 and 63 leaves, far
// under deliveries (8192) and query_steps (32768): reaction_depth.
test('entering the belfry starts a cycle that faults budget_exceeded and commits nothing', () => {
  const green = move(world(), 'north').world;
  const s = move(green, 'east');
  assert.deepEqual(s.decision, { kind: 'fault', code: 'budget_exceeded' });
  assert.equal(s.limit, 'reaction_depth');
  assert.equal(s.world, green);
});

// A world whose reactions are only a chain of `n` rules: entering `room` sets c0, and each
// c(i-1) changing sets ci, so the last delivery is at reaction depth n.
const chain = (n: number, room = 'belfry') =>
  world((c) => {
    const bool = { version: 1, value_type: { type: 'bool', default: false }, scopes: ['instance'] };
    c.reactions = {};
    for (let i = 0; i < n; i++) {
      c.facts[`${G}:fact/c${i}`] = { ...bool, key: `c${i}`, meaning: 'a link' };
      c.reactions[`${G}:reaction/k${i}`] = {
        key: `k${i}`,
        on:
          i === 0
            ? { event: 'entity_entered_room', room: ref('room', room) }
            : { event: 'fact_changed', fact: ref('fact', `c${i - 1}`) },
        steps: [{ op: 'fact.assign', fact: ref('fact', `c${i}`), value: true }],
      };
    }
  });

// Breaks: no reaction_depth check (a chain one deeper than the limit commits), or an off-by-one
// limit (a chain at the limit faults).
test('a chain of 32 deliveries commits; one of 33 exceeds reaction_depth', () => {
  for (const [n, kind] of [
    [32, 'accepted'],
    [33, 'fault'],
  ] as const) {
    const s = move(move(chain(n), 'north').world, 'east');
    assert.equal(s.decision.kind, kind, `${n}`);
    assert.equal(s.limit, kind === 'fault' ? 'reaction_depth' : undefined);
    assert.equal('limit' in s, kind === 'fault'); // absent, not undefined, when accepted
  }
});

// A world whose reactions are only `n` rules on entering the belfry, each with an empty apply
// (no operation or event) and `rest`; policy@1 locked for an `all`; then `more`'s edit.
const belfry = (n: number, rest: object = {}, more = (_: any) => {}) =>
  world((c) => {
    c.manifest.requires.capabilities.policy = c.lock.capabilities.policy = 1;
    c.reactions = {};
    for (let i = 0; i < n; i++)
      c.reactions[`${G}:reaction/r${i}`] = {
        key: `r${i}`,
        on: { event: 'entity_entered_room', room: ref('room', 'belfry') },
        steps: [],
        ...rest,
      };
    more(c);
  });
// The move into the belfry: accepted, or the limit its budget fault names.
const enter = (w: World) => {
  const s = move(move(w, 'north').world, 'east');
  return s.limit ?? s.decision.kind;
};
const leaf = (equals: boolean) => ({ op: 'fact_compare', fact: ref('fact', 'bell_up'), equals });

// Breaks (04 §5.2, §5.4: a delivery is each rule an event triggers, its guard evaluated at
// delivery): no deliveries budget, an off-by-one limit, or a rule whose `when` is false not
// counted as a delivery (8193 of them commit).
test('8193 deliveries of one event exceed deliveries, whether their `when` holds or not', () => {
  const never = { when: leaf(true) }; // bell_up is false
  for (const rest of [{}, never]) {
    assert.equal(enter(belfry(8192, rest)), 'accepted');
    assert.equal(enter(belfry(8193, rest)), 'deliveries');
  }
});

const TRUE = { op: 'time_window', from: 0, to: 12 }; // true at 06:00
const all = (n: number) => ({
  when: { op: 'all', items: Array(n).fill(TRUE) },
});

// Breaks (04 §5.4 query_steps): reaction guards not counted, or an off-by-one limit. 1024 guards
// of 32 leaves evaluate exactly 32768; of 33, 33792. Each leaf is small, so the artifact stays
// under 4 MiB.
test('reaction guards past 32768 policy leaves exceed query_steps', () => {
  assert.equal(enter(belfry(1024, all(32))), 'accepted');
  assert.equal(enter(belfry(1024, all(33))), 'query_steps');
});

// The move action overridden by one whose policy is `all` of `n` TRUE leaves, then `tail`.
const slowMove =
  (n: number, tail: object[] = []) =>
  (c: any) => {
    c.actions[`${G}:action/move`] = {
      key: 'move',
      name: 'room.belfry.title',
      accessibility: 'room.belfry.title',
      target: { kind: 'none' },
      command: 'move',
      priority: 0,
      input: ['direction'],
      policy: { op: 'all', items: [...Array(n).fill(TRUE), ...tail] },
    };
  };
const FAULT = { kind: 'fault', code: 'budget_exceeded' };

// Breaks (04 §5.4 query_steps, one budget across the root and its descendants; "exhaustion
// returns a typed evaluation fault"): the action policy admission evaluates not counted, no check
// on the root (one that triggers no reaction never reaches the delivery check), or an admission
// past the limit answered with its refusal (32768 true leaves then one false one: 32769
// evaluated). 32769 leaves are about 1.3 MB.
test('a move whose action policy evaluates more than 32768 leaves exceeds query_steps', () => {
  assert.equal(move(belfry(0, {}, slowMove(32768)), 'north').decision.kind, 'accepted');
  const w = belfry(0, {}, slowMove(32769));
  const s = move(w, 'north');
  assert.deepEqual([s.decision, s.limit], [FAULT, 'query_steps']);
  assert.equal(s.world, w);
  const refused = move(belfry(0, {}, slowMove(32768, [leaf(true)])), 'north'); // bell_up false
  assert.deepEqual([refused.decision, refused.limit], [FAULT, 'query_steps']);
});

// Breaks: the counter reset between the root and its reactions (each part alone fits): 16384
// root leaves plus 1024 guards of 17 leaves (17408) is 33792.
test('a root and its reactions share one query_steps budget', () => {
  assert.equal(enter(belfry(0, {}, slowMove(16384))), 'accepted');
  assert.equal(enter(belfry(1024, all(17))), 'accepted');
  assert.equal(enter(belfry(1024, all(17), slowMove(16384))), 'query_steps');
});

// Breaks: the limit lost when the proposal so far faults (runtime/proposal.ts now(), composed at the first
// reaction's delivery before adopt composes the whole), or an operations fault misnamed. A root of
// 4097 one-second advances entering the belfry, one rule there.
test('a root over the operations limit names it, found at its first delivery', () => {
  const w = belfry(1);
  const SET = { id: CMD, payload: { actor_id: w.character } } as never;
  const t = w.state.clock;
  const ops = Array.from({ length: 4097 }, (_, i) => ({
    op: 'time.advance',
    writer_group: 0,
    from: t + i,
    to: t + i + 1,
  }));
  const room_id = w.roomIds[`${G}:room/belfry`];
  const entered = [
    { position: 1, payload: { type: 'entity_entered_room', entity_id: BODY, room_id } },
  ];
  const root = admit('movement', accepted(w, 'x', ops as never, entered as never) as never);
  assert.equal(adopt(w, root, SET, allocator(w, SET), 0).limit, 'operations');
});

// Breaks: limits over at one check named in call-site order (deliveries first), not 04 §5.4's.
// 24576 steps already spent, so delivery 8193 of a 1-leaf guard brings query_steps to 32769.
test('deliveries and query_steps over at one check name query_steps', () => {
  const w = belfry(8193, { when: leaf(true) }); // bell_up false
  const SET = { id: CMD, payload: { actor_id: w.character } } as never;
  const room_id = w.roomIds[`${G}:room/belfry`];
  const entered = [
    { position: 1, payload: { type: 'entity_entered_room', entity_id: BODY, room_id } },
  ];
  const root = admit('movement', accepted(w, 'x', [], entered as never) as never);
  assert.equal(adopt(w, root, SET, allocator(w, SET), 0, { n: 24576 }).limit, 'query_steps');
});

// Breaks (protocol.md, Budgets): a due job's reaction over a limit refuses the whole wait (time would never
// pass it), is dropped unrecorded, or takes the links before it along. Link 33 (c32) is one too deep.
test("a chain past reaction_depth from Bram's 19:00 arrival drops its last link, and the wait goes on", () => {
  const w = chain(33, 'village_green');
  const s = dropping(w, cmd(w, { type: 'wait', until: H(19) + 1800 }), 0);
  assert.equal(s.decision.kind, 'accepted');
  assert.deepEqual(
    [s.world.state.clock, facts(s.world).c31, facts(s.world).c32],
    [H(19) + 1800, true, undefined],
  );
  const dropped = { job_id: BRAM_JOB, due_time: H(19), rule: 'k32', code: 'budget_exceeded' };
  assert.deepEqual(s.dropped, [{ ...dropped, limit: 'reaction_depth' }]);
});

// Breaks: no events budget at the end of the proposal (a result of 4097 events commits), or an
// off-by-one limit. The events carry nothing else, so neither operations nor output_bytes runs out.
test('4097 events exceed the events budget; 4096 commit', () => {
  const w = world();
  const SET = { id: CMD, payload: { actor_id: w.character } } as never;
  for (const [n, kind] of [
    [4096, 'accepted'],
    [4097, 'fault'],
  ] as const) {
    const events = Array.from({ length: n }, (_, i) => ({
      position: i + 1,
      payload: { type: 'custom_event' },
    }));
    const r = adopt(
      w,
      admit('scripted_action', accepted(w, 'x', [], events as never) as never),
      SET,
      allocator(w, SET),
      0,
    );
    assert.equal(r.decision.kind, kind, `${n}`);
    assert.equal(r.limit, kind === 'fault' ? 'events' : undefined);
  }
});

const fails = (f: (c: any) => void, code: string, path: string, data: object = {}) =>
  assert.deepEqual(load(f), {
    ok: false,
    diagnostic: {
      severity: 'error',
      code,
      path,
      message_key: `diagnostics.${code.toLowerCase()}`,
      data,
      suggested_capabilities: [],
    },
  });
const at = (key: string) => `.cartridge.reactions["${G}:reaction/${key}"]`;
const rule = (c: any, key: string) => c.reactions[`${G}:reaction/${key}`];

// Breaks: the loader admitting a trigger of an unregistered event type or a reaction keyed outside
// its kind. Unresolved names and fact types are the compiler's (test/loka/content_green_test.exs).
test('the loader checks reaction trigger events and keys', () => {
  fails(
    (c) => (rule(c, 'ring').on.event = 'bell_rung'),
    'SCHEMA_VIOLATION',
    `${at('ring')}.on.event`,
    {
      error: 'unknown_variant',
    },
  );
  fails(
    (c) => (c.reactions[`${G}:quest/ring`] = rule(c, 'ring')),
    'SCHEMA_VIOLATION',
    `.cartridge.reactions["${G}:quest/ring"]`,
    { error: 'pattern_mismatch' },
  );
});

// Breaks (loka-kgd.25): a trigger filter the schema admits has no FILTERS entry, so `triggered`
// throws a TypeError instead of matching, or an entry the schema never admits lingers.
test('FILTERS names exactly the trigger filters reaction.schema.json admits', () => {
  const on = read('protocol/reaction.schema.json').$defs.ReactionRule.properties.on.oneOf;
  const fields = new Set(on.flatMap((b: { properties: object }) => Object.keys(b.properties)));
  fields.delete('event');
  assert.deepEqual(Object.keys(FILTERS).sort(), [...fields].sort());
});

// A world whose reactions are only `rules` (key -> trigger and steps), entering the belfry the
// root; scripted_action@1 locked for its custom_event (C3 D7).
const only = (rules: Record<string, [object, object[]]>) =>
  world((c) => {
    c.manifest.requires.capabilities.scripted_action = c.lock.capabilities.scripted_action = 1;
    c.reactions = {};
    for (const [key, [on, steps]] of Object.entries(rules))
      c.reactions[`${G}:reaction/${key}`] = { key, on, steps };
  });
const BELFRY = { event: 'entity_entered_room', room: ref('room', 'belfry') };
const RANG = { event: 'custom_event', custom: 'rang' };
const EMIT = { op: 'event.emit', event: 'rang' };
const SET = (fact: string) => ({ op: 'fact.assign', fact: ref('fact', fact), value: true });
// The move into the belfry's events after the root's: type (fact key), position, cause's position.
const reacted = (w: World) => {
  const s = move(move(w, 'north').world, 'east');
  assert.ok(s.decision.kind === 'accepted', JSON.stringify(s.decision));
  const events = s.decision.events;
  const from = events.findIndex((e) => e.payload.type === 'entity_entered_room');
  return events
    .slice(from + 1)
    .map((e) => [
      e.payload.type === 'fact_changed' ? e.payload.fact.key : e.payload.type,
      e.position,
      events.find((c) => (c.id as string) === e.causation_id)?.position,
    ]);
};

// Breaks (C3 D7): event.emit dropped or refused in a reaction, its custom_event not at its step's
// position (first or second, around a fact.assign), or not delivered to a custom_event rule in
// the same command.
test('a reaction event.emit emits custom_event in step order, which triggers its own rule', () => {
  const root = (steps: object[]) =>
    reacted(only({ ring: [BELFRY, steps], pull: [RANG, [SET('rope_taut')]] }));
  const entered = move(move(only({}), 'north').world, 'east').decision;
  assert.ok(entered.kind === 'accepted');
  const e = entered.events.find((x) => x.payload.type === 'entity_entered_room')!.position;
  assert.deepEqual(root([EMIT, SET('bell_up')]), [
    ['custom_event', e + 1, e],
    ['bell_up', e + 2, e],
    ['rope_taut', e + 3, e + 1],
  ]);
  assert.deepEqual(root([SET('bell_up'), EMIT]), [
    ['bell_up', e + 1, e],
    ['custom_event', e + 2, e],
    ['rope_taut', e + 3, e + 2],
  ]);
});

// Breaks (C3 A review 1, reaction.ts event.emit): a delivery with no subject (its doer, another
// character, has no body here) still emits its custom_event, so the rang rule pulls the rope.
test('a reaction event.emit on a delivery with no subject emits nothing', () => {
  const w = only({
    ring: [{ event: 'custom_event', custom: 'ping' }, [EMIT]],
    pull: [RANG, [SET('rope_taut')]],
  });
  // custom_event's subject is its doer, so the payload's subject_id gives the delivery none.
  const OTHER = {
    id: CMD as CommandId,
    payload: { actor_id: 'c0ffee00-0000-4000-8000-000000000001' as CharacterId },
  };
  const event = {
    type: 'custom_event',
    event: ref('event', 'ping'),
    subject_id: BODY as EntityId,
  } as const;
  const root = accepted(w, 'x', [], [{ position: 1, payload: event } as Event<'custom_event'>]);
  const r = adopt(w, admit('scripted_action', root), OTHER, allocator(w, OTHER), 0);
  assert.ok(r.decision.kind === 'accepted', JSON.stringify(r.decision));
  assert.deepEqual(
    r.decision.events.map((e) => e.payload.type),
    ['custom_event'],
  );
});

// Breaks (reaction.ts resource.adjust): a rule whose actor has no body here faults the whole root
// command, or writes the pool of a body that is not the actor's.
test('a reaction resource.adjust for an actor with no body writes nothing', () => {
  const refill = { op: 'resource.adjust', resource: ref('resource', 'hp'), by: 1 } as const;
  const w = only({ ring: [{ event: 'custom_event', custom: 'ping' }, [refill]] });
  const OTHER = {
    id: CMD as CommandId,
    payload: { actor_id: 'c0ffee00-0000-4000-8000-000000000001' as CharacterId },
  };
  const event = {
    type: 'custom_event',
    event: ref('event', 'ping'),
    subject_id: BODY as EntityId,
  } as const;
  const root = accepted(w, 'x', [], [{ position: 1, payload: event } as Event<'custom_event'>]);
  const r = adopt(w, admit('scripted_action', root), OTHER, allocator(w, OTHER), 0);
  assert.ok(r.decision.kind === 'accepted', JSON.stringify(r.decision));
  assert.deepEqual(r.decision.delta.ops, []);
});

// Breaks: custom_event deliveries outside the reaction_depth budget (a rule re-emitting its own
// event runs on to the deliveries limit, or forever).
test('a reaction re-emitting its own custom_event exceeds reaction_depth', () => {
  const w = move(only({ ring: [BELFRY, [EMIT]], again: [RANG, [EMIT]] }), 'north').world;
  const s = move(w, 'east');
  assert.deepEqual([s.decision, s.limit], [FAULT, 'reaction_depth']);
  assert.equal(s.world, w);
});

// Breaks (P review, reaction.ts assignment()): a step op the reaction context does not run
// (steps.ex) reaching the engine lowered as a fact write or skipped, not refused.
test('a reaction step outside the reaction context faults as evaluator_error', () => {
  const damage = { op: 'damage', amount: 1, kind: 'fire' };
  const w = move(only({ ring: [BELFRY, [damage]] }), 'north').world;
  assert.deepEqual(move(w, 'east').decision, { kind: 'fault', code: 'evaluator_error' });
});

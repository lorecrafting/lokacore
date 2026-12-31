// schedule@1 and calendar@1 (Early R7/R8 S; 04 §5.4; 06 §13; 21 §4, §10): the
// fresh world's first job, the due-job drain in wait and in a scripted action's duration, run_job and its
// job CommandId, the loader's schedule and calendar checks, and coil_rope's narration participants
// (Early R7/R8 N). Worlds are the ferry known answer
// (protocol/fixtures/cartridge_ferry_hash.json: the world starts at 06:00 with Bram at the ferry
// landing, his daily schedule landing from hour 6 and village green from hour 19, a one-hour
// coil_rope scripted action at the landing), variants re-hashed with node:crypto over their canonical
// bytes. Ids are IdSource and job CommandIds over the literal inputs, computed with
// Python hashlib (numeric profile); times are hand-derived from the fixed calendar units
// (command.schema.json LogicalTime: 3600 a hour, 86400 a day), and pre-release-proof.md's Bram
// (landing 06:00-19:00, green otherwise).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import type { Command, DefinitionRef } from '../src/contracts.gen.ts';
import { loadCartridge, type Cartridge, type World } from '../src/index.ts';
import { decode, encode } from '../src/foundation/canonical.ts';
import { accepted, allocator } from '../src/runtime/decision.ts';
import { admit, adopt, INSTALLED, newWorld } from '../src/runtime/world.ts';
import { validate } from '../src/foundation/validate.ts';
import { read } from './read.ts';
import { ended, step } from './harness.ts';

const CONTEXT = '0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f';
const CMD = 'e5f6a7b8-c9d0-8e1f-8a2b-4c5d6e7f8a9b';
const F = 'ferry_sampler@0.0.1';
const ref = (kind: string, key: string) =>
  ({ cartridge_id: 'ferry_sampler', cartridge_version: '0.0.1', kind, key }) as DefinitionRef;
const BRAM = ref('npc', 'bram');
// Fresh-world ids under the nil CommandId: ordinal 2 the landing, 3 the green, 4 the mooring
// post, 5 Bram, 6 his first job.
const LANDING = '1a7c3699-2844-8a55-b29f-eac079c7bf50';
const GREEN = '91fde0fc-dd14-846f-826e-245e45d16ec7';
const BRAM_ID = 'ff864ad5-cd56-80c8-9392-dc88bdc28fd2';
const J0 = '6a70d262-b6ea-8b64-9809-ec7f79d1521e';
// J1: ordinal 0 under J0's run_job at 19:00, whose CommandId is
// ["loka-job-command-v1", J0, 68400] (63bed74b-a081-88a7-9adc-a76f5846057f).
const J1 = '5786a91b-185a-8097-aff4-19944692e75c';
const RUN_J0 = '63bed74b-a081-88a7-9adc-a76f5846057f';
// Ordinal 1 under that run_job: Bram's entity_entered_room.
const ARRIVED = 'de2dcdb6-b269-8159-b084-258a27e0ec96';
const H = (h: number) => h * 3600;

const load = (f: (c: any) => void) => {
  const c = structuredClone(read('protocol/fixtures/cartridge_ferry_hash.json').value);
  // The ferry as S and N pinned it: without D1's lantern, quest and dialogue (dialogue.test.ts)
  // and D2's story point, so the fresh-world ordinals below stay theirs.
  for (const k of ['items', 'quests', 'dialogues', 'story_points']) delete c[k];
  f(c);
  // Canonical bytes (JSON.stringify would put the schedule's integer-like keys first).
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
const wait = (w: World, until: number) => step(w, cmd(w, { type: 'wait', until }), 0);
const job = (due_time: number, status: 'pending' | 'completed' = 'pending') => ({
  job: BRAM,
  due_time,
  status,
});

// Ada, a second scheduled NPC sorting before Bram, so her job takes ordinal 7 and Bram's 8.
const ADA_JOB = '0f5f2329-bcff-82f4-948a-3d22a75fb068';
const BRAM_JOB = 'd530207e-b845-8be5-9d53-b44b2cf5d8a1';
const withAda = (schedule: object) =>
  world((c) => {
    const bram = c.npcs[`${F}:npc/bram`];
    c.npcs[`${F}:npc/ada`] = { ...bram, key: 'ada', keywords: ['ada'], daily_schedule: schedule };
  });
const landing = ref('room', 'ferry_landing');
const green = ref('room', 'village_green');

// Breaks: the calendar start ignored (the world at midnight), the first job missing, minted
// under another ordinal, or due at a transition not strictly after the start.
test('a fresh world starts at 06:00 with Bram at the landing and his job due at 19:00', () => {
  const w = world();
  assert.equal(w.state.clock, H(6));
  assert.equal(w.state.containers[BRAM_ID], LANDING);
  assert.deepEqual(w.state.jobs, { [J0]: job(H(19)) });
  // A start on a listed hour schedules the next one (strictly later; 04 §5.4): 19:00 to 06:00.
  const late = world((c) => (c.calendar.start = H(19)));
  assert.deepEqual(late.state.jobs, { [J0]: job(H(24 + 6)) });
});

// Breaks: the drain skipped, a job run under the client CommandId tag or the wait's own, the
// next occurrence computed from the wait's target instead of the job's due time, the job's ops
// left in the root's writer group, Bram moved before his hour, or his arrival not reported (a
// reaction on entity_entered_room would never see him), reported at the wait's time instead of
// his, or not correlated to the wait.
test('wait to 19:00 moves Bram to the green through his job; 18:59 does not', () => {
  const w = world();
  const early = wait(w, H(19) - 60);
  assert.equal(early.decision.kind, 'accepted');
  assert.equal(early.world.state.containers[BRAM_ID], LANDING);
  assert.deepEqual(early.world.state.jobs, { [J0]: job(H(19)) });

  const { decision, world: after } = wait(w, H(19) + 1800);
  assert.equal(decision.kind, 'accepted');
  assert.deepEqual(decision.kind === 'accepted' && decision.delta.ops, [
    { op: 'time.advance', writer_group: 0, from: H(6), to: H(19) + 1800 },
    {
      op: 'entity.transfer',
      writer_group: 1,
      entity_id: BRAM_ID,
      source_id: LANDING,
      destination_id: GREEN,
    },
    { op: 'job.complete', writer_group: 1, job_id: J0 },
    { op: 'job.schedule', writer_group: 1, job_id: J1, job: BRAM, due_time: H(24 + 6) },
  ]);
  assert.deepEqual(decision.kind === 'accepted' && decision.events, [
    {
      id: ARRIVED,
      world_context_id: CONTEXT,
      scope: { kind: 'instance', world_context_id: CONTEXT },
      logical_time: H(19),
      position: 1,
      causation_id: RUN_J0,
      correlation_id: CMD,
      payload: { type: 'entity_entered_room', entity_id: BRAM_ID, room_id: GREEN },
    },
  ]);
  assert.equal(after.state.clock, H(19) + 1800);
  assert.equal(after.state.containers[BRAM_ID], GREEN);
  assert.deepEqual(after.state.jobs, { [J1]: job(H(30)) });
});

// Breaks: the successor scheduled inside the advance (the wait faults nonfuture_job, loka-qi0r),
// crossed hours collapsed into one move (Bram never seen at the green), the steps out of hour
// order, an hour run twice or skipped, the last step not scheduling the job after the target, or a
// crossed hour queued after later or equal-time jobs instead of in the drain's order.
test('one wait across two or three listed hours runs each hour in order', () => {
  const w = world();
  const arrivals = (d: ReturnType<typeof wait>['decision']) =>
    d.kind === 'accepted'
      ? d.events.map((e) => [e.logical_time, (e.payload as { room_id: string }).room_id])
      : d;
  const pending = (x: World) =>
    Object.values(x.state.jobs ?? {}).flatMap((j) => (j.status === 'pending' ? [j.due_time] : []));
  // 19:00 the green, 06:00 back at the landing, the next job at 19:00.
  const two = wait(w, H(30));
  assert.deepEqual(arrivals(two.decision), [
    [H(19), GREEN],
    [H(30), LANDING],
  ]);
  assert.equal(two.world.state.containers[BRAM_ID], LANDING);
  assert.deepEqual(pending(two.world), [H(43)]);
  // Then 19:00 again (the target itself): the green, the next job at 06:00.
  const three = wait(w, H(43));
  assert.deepEqual(arrivals(three.decision), [
    [H(19), GREEN],
    [H(30), LANDING],
    [H(43), GREEN],
  ]);
  assert.equal(three.world.state.containers[BRAM_ID], GREEN);
  assert.deepEqual(pending(three.world), [H(54)]);
  assert.equal(ended(three, J0), 'job.complete');
  // Each sub-step runs under the job CommandId of (J0, its hour), Python hashlib over
  // ["loka-job-command-v1", J0, hour]; one CommandId for all would repeat event ids.
  const events = three.decision.kind === 'accepted' ? three.decision.events : [];
  assert.deepEqual(
    events.map((e) => e.causation_id),
    [RUN_J0, 'e81a8c5c-15b7-83f6-809a-b21a31b09054', '05b69dc4-9af0-8572-9359-cf2d9d85615f'],
  );
  assert.equal(new Set(events.map((e) => e.id)).size, 3);
  assert.deepEqual(wait(w, H(43)), three);
  // Arrivals of a wait to 06:00 next day with Ada (her job id sorts first), as `hour npc`.
  const order = (schedule: object) => {
    const wa = withAda(schedule);
    const d = wait(wa, H(30)).decision;
    const bram = wa.entityIds[`${F}:npc/bram`];
    const npc = (e: { payload: object }) =>
      (e.payload as { entity_id: string }).entity_id === bram ? 'bram' : 'ada';
    return d.kind === 'accepted' ? d.events.map((e) => `${e.logical_time / 3600} ${npc(e)}`) : d;
  };
  // Ada landing from 06:00, green from 20:00: two crossed 06:00 hours tie, hers first.
  assert.deepEqual(order({ '6': landing, '20': green }), [
    '19 bram',
    '20 ada',
    '30 ada',
    '30 bram',
  ]);
  // Ada listed only at 06:00: her original job ties Bram's crossed 06:00 hour, hers first.
  assert.deepEqual(order({ '6': green }), ['19 bram', '30 ada', '30 bram']);
  // Each crossed hour is a drain step under due_jobs_per_advance (1024), two a day: 512 days is
  // 1024 steps and commits; 19:00 after that is 1025.
  assert.equal(wait(w, H(6 + 24 * 512)).decision.kind, 'accepted');
  const long = wait(w, H(19 + 24 * 512));
  assert.deepEqual(
    [long.decision, long.limit],
    [{ kind: 'fault', code: 'budget_exceeded' }, 'due_jobs_per_advance'],
  );
  assert.equal(long.world, w);
});

// Breaks: the drain sorted by job id only (due time ignored) or in row order.
test('due jobs run in due-time order across one advance', () => {
  const w = withAda({ '6': landing, '20': green });
  assert.deepEqual(w.state.jobs, {
    [ADA_JOB]: { job: ref('npc', 'ada'), due_time: H(20), status: 'pending' },
    [BRAM_JOB]: job(H(19)),
  });
  const { decision } = wait(w, H(20));
  const ops = decision.kind === 'accepted' ? decision.delta.ops : [];
  assert.deepEqual(
    ops.filter((o) => o.op === 'job.complete').map((o) => [o.writer_group, o.job_id]),
    [
      [1, BRAM_JOB],
      [2, ADA_JOB],
    ],
  );
});

// Breaks (ADR-072, loka-tf2yw.21): a proposal writing its jobs or moves into the state it starts from, not
// into its own copy, so one that faults half-way leaves them there and the next press reads them.
test('an advance that faults after two jobs leaves its state untouched, and a press on it answers the same', () => {
  const w = withAda({ '6': landing, '20': green });
  const lost = { ...job(H(21)), quest_instance_id: CMD }; // a deadline of no quest cannot run
  const state = { ...w.state, jobs: { ...w.state.jobs, [CMD]: lost } } as unknown as World['state'];
  const before = structuredClone(state);
  const held = wait({ ...w, state }, H(20));
  assert.equal(held.decision.kind, 'accepted');
  assert.deepEqual(state, before);
  assert.equal(wait({ ...w, state }, H(21)).decision.kind, 'fault');
  assert.deepEqual(state, before);
  assert.deepEqual(wait({ ...w, state }, H(20)), held);
});

// Breaks: equal due times ordered by row order, which a store or a canonical reload may change (slice Q's
// blocker), or by job id, a hash, instead of by who comes first in the definitions (Ada, then Bram).
test('jobs due at one time run in the order of their definition keys whatever the row order or ids', () => {
  const w = withAda({ '6': landing, '19': green });
  const reversed = Object.fromEntries(Object.entries(w.state.jobs!).reverse());
  const reloaded = decode(encode(w.state as never)) as unknown as World['state'];
  const { [ADA_JOB]: ada, [BRAM_JOB]: bram } = w.state.jobs!;
  const swapped = { [ADA_JOB]: bram!, [BRAM_JOB]: ada! };
  for (const [jobs, first, second] of [
    [reversed, ADA_JOB, BRAM_JOB],
    [reloaded.jobs, ADA_JOB, BRAM_JOB],
    [swapped, BRAM_JOB, ADA_JOB],
  ] as const) {
    const { decision } = wait({ ...w, state: { ...w.state, jobs } }, H(19));
    const ops = decision.kind === 'accepted' ? decision.delta.ops : [];
    assert.deepEqual(
      ops.filter((o) => o.op === 'job.complete').map((o) => [o.writer_group, o.job_id]),
      [
        [1, first],
        [2, second],
      ],
    );
  }
});

// Breaks: run_job admitted from outside the drain (a client could run or replay a job; 04 §1).
test('a run_job submitted to step is refused and changes nothing', () => {
  const w = world();
  const run = { id: CMD, world_context_id: CONTEXT, payload: { type: 'run_job', job_id: J0 } };
  const out = step(w, run as Command, 0);
  assert.deepEqual(out.decision, { kind: 'rejected', error: { code: 'not_found' } });
  assert.equal(out.world, w);
});

// Breaks: a scripted action's duration skipping a due job (04 §5.4: an action's time cost is an explicit
// advance), the job's ops sharing the scripted action's writer group.
test("a scripted action's duration runs the job due inside it in the player's proposal", () => {
  const w = wait(world(), H(18) + 1800).world;
  const { decision, world: after } = step(w, cmd(w, { type: 'perform', action: 'coil_rope' }), 0);
  assert.equal(decision.kind, 'accepted');
  const ops = decision.kind === 'accepted' ? decision.delta.ops : [];
  assert.deepEqual(
    ops.map((o) => [o.op, o.writer_group]),
    [
      ['time.advance', 0],
      ['entity.transfer', 1],
      ['job.complete', 1],
      ['job.schedule', 1],
    ],
  );
  // The scripted action's own events first (custom_event, action_completed), then Bram's arrival.
  assert.deepEqual(
    decision.kind === 'accepted' && decision.events.map((e) => [e.position, e.payload.type]),
    [
      [1, 'custom_event'],
      [2, 'action_completed'],
      [3, 'entity_entered_room'],
    ],
  );
  assert.equal(after.state.clock, H(19) + 1800);
  assert.equal(after.state.containers[BRAM_ID], GREEN);
});

// Breaks (resource.schema.json ResourceSpec start, a new body's value): a body that regenerates
// from time 0 to the calendar's start, so a 06:00 world starting with mv 0 can still move.
test('a body starts with its resources at their start values at the calendar start', () => {
  const w = world((c) => (c.resources[`${F}:resource/mv`].start = 0));
  const out = step(w, cmd(w, { type: 'move', direction: 'north' }), 0);
  assert.deepEqual(out.decision, { kind: 'rejected', error: { code: 'insufficient_resource' } });
});

// Breaks: an advance over the job budgets committing part of itself (time or jobs) instead of
// faulting whole (04 §5.4): 1,025 due jobs, over pending_jobs (1,024).
test('an advance over a job budget faults whole, in a wait and in a scripted action', () => {
  const w = world();
  const many = Object.fromEntries(
    Array.from({ length: 1025 }, (_, i) => [
      `00000000-0000-8000-8000-${String(i).padStart(12, '0')}`,
      job(H(19)),
    ]),
  );
  const crowded = { ...w, state: { ...w.state, jobs: many } };
  const budget = { kind: 'fault', code: 'budget_exceeded' };
  const waited = wait(crowded, H(20));
  assert.deepEqual([waited.decision, waited.limit], [budget, 'pending_jobs']);
  assert.equal(waited.world, crowded);
  const late = { ...crowded, state: { ...crowded.state, clock: H(18) + 1800 } };
  const performed = step(late, cmd(late, { type: 'perform', action: 'coil_rope' }), 0);
  assert.deepEqual([performed.decision, performed.limit], [budget, 'pending_jobs']);
  assert.equal(performed.world, late);
});

// Breaks: a job budget fault not naming its limit, another fault naming one, or limits over at the
// end of a proposal named in check order (compose's job limits, due_jobs_per_advance first, then
// events), not 04 §5.4's. A root of
// job.complete ops (one per job) or one job.schedule over `n` pending jobs; pending counts the
// state's pending jobs plus those scheduled minus those completed. Or: what a root spends is charged to the
// job it crosses, or the jobs' spending makes room for the root's.
test('a root over a job budget names its limit, pending_jobs before due_jobs_per_advance', () => {
  const w = world();
  const ids = (n: number) =>
    Array.from({ length: n }, (_, i) => `00000000-0000-8000-8000-${String(i).padStart(12, '0')}`);
  const at = (n: number) => ({
    ...w,
    state: { ...w.state, jobs: Object.fromEntries(ids(n).map((i) => [i, job(H(19))])) },
  });
  const SET = { id: CMD, payload: { actor_id: w.character } } as never;
  const adopted = (w: World, ops: object[], events: object[] = [], n = 0) => {
    const root = admit('scripted_action', accepted(w, 'x', ops as never, events as never) as never);
    return adopt(w, root, SET, allocator(w, SET), 0, { n });
  };
  const limit = (w: World, ops: object[]) => adopted(w, ops).limit;
  const complete = (n: number) =>
    ids(n).map((job_id) => ({ op: 'job.complete', writer_group: 0, job_id }));
  const NEW = '00000000-0000-8000-8000-ffffffffffff';
  const schedule = { op: 'job.schedule', writer_group: 0, job_id: NEW, job: BRAM, due_time: H(20) };
  assert.equal(limit(at(1024), [schedule]), 'pending_jobs'); // 1025 pending
  assert.equal(limit(at(1025), complete(1025)), 'due_jobs_per_advance'); // 0 pending, 1025 due
  assert.equal(limit(at(2050), complete(1025)), 'pending_jobs'); // 1025 pending, 1025 due
  const next = ids(65).map((id) => ({ ...schedule, job_id: id.replace('0', 'f') }));
  assert.equal(limit(at(65), [...complete(65), ...next]), undefined); // 65 next runs, none new
  assert.equal(limit(at(0), next), 'created_jobs'); // 65 new
  const custom = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ position: i + 1, payload: { type: 'custom_event' } }));
  assert.equal(adopted(at(1024), [schedule], custom(4097)).limit, 'events'); // before pending_jobs
  const advance = { op: 'time.advance', writer_group: 0, from: w.state.clock, to: H(19) };
  // The root's own 4,096 events are not the due job's, which adds Bram's arrival.
  assert.equal(adopted(w, [advance], custom(4096)).decision.kind, 'accepted');
  assert.equal(adopted(w, [advance], custom(4097)).limit, 'events');
  assert.equal(adopted(w, [advance], [], 32_768).decision.kind, 'accepted');
  assert.equal(adopted(w, [advance], [], 32_769).limit, 'query_steps'); // the root's, not the last job's
  assert.equal(limit(at(1), Array(4097).fill(complete(1)[0])), 'operations');
  const missing = adopted(at(0), complete(1)); // no such job: precondition_failed
  assert.deepEqual([missing.decision.kind, 'limit' in missing], ['fault', false]);
});

const fails = (f: (c: any) => void, code: string, path: string, data = {}) =>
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

// Narration participants (Early R7/R8 N; 06 §43 "pinned text keys and bindings"): ferry's
// coil_rope names the actor and Bram. BODY is ordinal 1 under the nil CommandId (runtime/fresh.ts).
const BODY = '3d4829ad-9e43-81ef-bc10-66b1b267e157';
const COIL = `.cartridge.scripted_actions["${F}:action/coil_rope"].outcomes.success.narration.participants`;
const coil = (c: any) => c.scripted_actions[`${F}:action/coil_rope`].outcomes.success.narration;

// Breaks: participants dropped from the committed line, the actor pinned to its CharacterId
// instead of its body, or an NPC to the wrong entity.
test("a scripted action's committed narration pins its participants' EntityIds", () => {
  const w = world();
  const { decision } = step(w, cmd(w, { type: 'perform', action: 'coil_rope' }), 0);
  assert.deepEqual(validate('DecisionResult', decision), []);
  assert.ok(decision.kind === 'accepted');
  assert.deepEqual(decision.narration, [
    { key: 'narration.coil_rope.actor', participants: { actor: BODY, bram: BRAM_ID } },
  ]);
  assert.deepEqual(decision.effects, []);
});

// Breaks: an item participant resolved through another field or to the actor's body. The rope,
// an item added at the landing, takes ordinal 6 (after Bram, before his job): IdSource over
// ["loka-id-v1", CONTEXT, nil, 6] in Python hashlib.
test("an item participant is pinned to the item's EntityId", () => {
  const w = world((c) => {
    const [short, room_line, description] = [
      'npc.bram.short',
      'npc.bram.room',
      'detail.mooring_post',
    ];
    const location = { in: 'room', room: ref('room', 'ferry_landing') };
    c.items = {
      [`${F}:item/rope`]: {
        key: 'rope',
        keywords: ['rope'],
        name: short,
        room_line,
        description,
        location,
      },
    };
    coil(c).participants.rope = { role: 'item', item: ref('item', 'rope') };
  });
  const { decision } = step(w, cmd(w, { type: 'perform', action: 'coil_rope' }), 0);
  assert.deepEqual(decision.kind === 'accepted' && decision.narration?.[0]?.participants, {
    actor: BODY,
    bram: BRAM_ID,
    rope: '6a70d262-b6ea-8b64-9809-ec7f79d1521e',
  });
});

// Breaks: a participant's field outside its role's branch (cartridge.schema.json DiagnosticCode
// UNKNOWN_FIELD) let in. Unresolved participants are the compiler's (content_ferry_test.exs).
test("the loader rejects a narration participant's field outside its role", () => {
  fails(
    (c) => (coil(c).participants.actor = { role: 'actor', npc: BRAM }),
    'UNKNOWN_FIELD',
    `${COIL}.actor.npc`,
  );
});

// size: allow 325, a move lined up and its cooldown at the round's time (loka-yv6fu.2); death@1 corpse decay's custody exception sits with the other transfer preconditions (loka-kgd.203)
import { recordKnowledge } from './compose_knowledge.ts';
import { cmp } from './validate.ts';
import { choice, pendingAtLimit } from './compose_choice.ts';
import { composeLiquid } from './compose_liquid.ts';
import { transitionBleed } from './compose_bleed.ts';
import { transitionStatus, expiredStatus } from './compose_status.ts';
import { setLevelling } from './compose_levelling.ts';
import { setBuilt } from './compose_built.ts';
import { quest, repeatPair } from './compose_quest.ts';
import { composeFuel } from './fuel.ts';
import { transitionPatrol } from './compose_patrol.ts';
import { transitionExpedition } from './compose_expedition.ts';
import { transitionEscort } from './compose_escort.ts';
import {
  populationTransition,
  initializePopulationResource,
  crowTransition,
} from './compose_population.ts';
import { packMemberRemains, packMemberInitiallyPresent } from './compose_pack.ts';
import { openEncounter, changeEncounter, linedUp } from './compose_encounter.ts';
import { composeJob, unrunJob } from './compose_job.ts';
import { target } from './compose_target.ts';
import { completeBirths, creationValid, initialPair, initialPlacement } from './creation.ts';
import { sightRebindValid } from './compose_sight_rebind.ts';
import type { Json } from './canonical.ts';
import { key, get, section, containment, read, rows, occurrence } from './compose_rows.ts';
import { composeAdjustment } from './resource.ts';
import {
  LIMITS,
  type DeltaOp,
  type ErrorCode,
  type MutationTarget,
  type StateDelta,
} from '../contracts.gen.ts';
import { transitionWater } from './compose_water.ts';
export type Obj = { readonly [key: string]: Json };
export type State = { readonly clock: number } & { readonly [section: string]: Json };
export type Change = { target: MutationTarget; value: Json };
export type Fault = { kind: 'fault'; code: ErrorCode; target?: MutationTarget };
export type Result = { changes: Change[] } | { fault: Fault };
export type Written = { group: number; target: MutationTarget; value: Json };
export type Ctx = { state: State; horizon: number; at: number; overlay: Map<string, Written> };
export type Outcome = { value: Json } | { code: ErrorCode };
const DOOR: Record<string, string[]> = {
  closed: ['open', 'locked'],
  open: ['closed'],
  locked: ['closed'],
};
export { key, get } from './compose_rows.ts';
export const same = (a: unknown, b: unknown): boolean => key(a ?? null) === key(b ?? null);
export { target } from './compose_target.ts';
export { current, type Stored } from './resource.ts';
export function compose(state: State, delta: StateDelta, final = true, jobs?: Spent): Result {
  const { ops } = delta;
  if (typeof state.clock !== 'number') return fault('precondition_failed', { kind: 'clock' });
  if (exceeded(state, ops, final, jobs))
    return { fault: { kind: 'fault', code: 'budget_exceeded' } };
  let horizon = state.clock;
  for (const op of ops) if (op.op === 'time.advance') horizon = op.to;
  const ctx: Ctx = { state, horizon, at: final ? horizon : state.clock, overlay: new Map() };
  for (const [index, op] of ops.entries()) {
    const t = target(op);
    if (!initialPair(op, ops[index + 1]) || !repeatPair(op, ops[index + 1]))
      return fault('precondition_failed', t);
    const k = key(t);
    const prior = ctx.overlay.get(k);
    if (
      prior &&
      prior.group !== op.writer_group &&
      !sightRebindValid(state, ops, index, prior.group)
    )
      return fault('conflicting_write', t);
    const out = apply(op, read(t, ctx), ctx);
    if ('code' in out) return fault(out.code, t);
    ctx.overlay.set(k, { group: op.writer_group, target: t, value: out.value });
  }
  const rows = [...ctx.overlay].sort(([a], [b]) => cmp(a, b)); // key order picks the first fault
  const limit = rows.find(([, w]) => w.target.kind === 'choice' && pendingAtLimit(w.value));
  if (limit) return fault('precondition_failed', limit[1].target);
  const unrun = final && rows.find(([, w]) => unrunJob(w, horizon));
  if (unrun) return fault('nonfuture_job', unrun[1].target);
  const expired = final && rows.find(([, w]) => expiredStatus(w, horizon));
  if (expired) return fault('precondition_failed', expired[1].target);
  if (final && !completeBirths(ops, state)) return fault('precondition_failed', { kind: 'clock' });
  return { changes: rows.map(([, w]) => ({ target: w.target, value: w.value })) };
}
/** What the due jobs of an advance spent, each judged on its own (runtime/proposal_spent.ts). */
export type Spent = { operations: number; created_jobs: number };
/** What `ops` spend of the limits beside what the due `jobs` did. */
export function counts(state: State, ops: readonly DeltaOp[], spent?: Spent) {
  const count = (name: string) => ops.filter((o) => o.op === name).length;
  const rows = Object.values(section(state, 'jobs'));
  const pending = rows.filter((j) => get(j, 'status') === 'pending').length;
  return {
    operations: ops.length - (spent?.operations ?? 0),
    // A due job's next run takes its place, so however many are due at once may run (loka-tf2yw.15).
    created_jobs: count('job.schedule') - count('job.complete') - (spent?.created_jobs ?? 0),
    due_jobs_per_advance: count('job.complete'),
    pending_jobs: pending + count('job.schedule') - count('job.complete') - count('job.cancel'),
  };
}

/** The limit `ops` exceed. A slice of a proposal (not `final`) does not rescan the state's jobs: the whole one does. */
export const exceeded = (state: State, ops: readonly DeltaOp[], final: boolean, jobs?: Spent) =>
  over(counts(final ? state : { clock: 0 }, ops, jobs));

export type Limit = keyof typeof LIMITS;
export const LIMIT_ORDER = (
  'operations query_steps events deliveries reaction_depth selector_cardinality created_jobs ' +
  'pending_jobs due_jobs_per_advance scene_auto_advances output_bytes'
).split(' ') as Limit[];

export const over = (counts: Partial<Record<Limit, number>>): Limit | undefined =>
  LIMIT_ORDER.find((k) => counts[k]! > LIMITS[k]);
const fault = (code: ErrorCode, t: MutationTarget): Result => ({
  fault: { kind: 'fault', code, target: t },
});
export const check = (ok: boolean, value: Json): Outcome =>
  ok ? { value } : { code: 'precondition_failed' };
const put = (row: Json | undefined, extra: Obj): Json => ({ ...((row ?? {}) as Obj), ...extra });
// size: allow 42, one dispatch over the closed delta op union
function apply(op: DeltaOp, row: Json | undefined, ctx: Ctx): Outcome {
  if ('continuation_id' in op)
    return choice(op, row, section(ctx.state, 'choices')[op.continuation_id]);
  if (op.op === 'liquid.set') return composeLiquid(op, row, ctx.state);
  if (op.op === 'fuel.set') return composeFuel(op, row, ctx.state);
  if (op.op === 'entity.create') return createEntity(op, row, ctx.state);
  if (op.op === 'bleed.transition') return transitionBleed(op, row, ctx.state, ctx.at, ctx.overlay);
  if (op.op === 'status.transition')
    return transitionStatus(op, row, ctx.state, ctx.at, ctx.overlay);
  if (op.op === 'levelling.set') return setLevelling(op, row);
  if (op.op === 'built.set') return setBuilt(op, row, ctx);
  switch (op.op) {
    case 'visit.record':
    case 'observation.record':
      return recordKnowledge(op, row, ctx.horizon);
    case 'character.select':
      return check(row === undefined, op.value);
    case 'fact.assign':
      return assign(op, row, ctx);
    case 'entity.transfer':
      return transferOp(op, row, ctx);
    case 'quest.activate':
    case 'quest.retire':
    case 'quest.transition':
      return quest(op, row, () => rows('quest', 'quests', 'instance_id', ctx));
    case 'job.schedule':
    case 'job.complete':
    case 'job.cancel':
      return composeJob(op, row, ctx);
    case 'encounter.open':
    case 'encounter.advance':
    case 'encounter.close':
    case 'encounter.target':
    case 'encounter.queue':
      return encounter(op, row, ctx);
    case 'patrol.transition':
      return transitionPatrol(op, row);
    case 'expedition.transition':
      return transitionExpedition(op, row);
  }
  return applyWorld(op, row, ctx);
}

type WorldOp = Extract<
  DeltaOp,
  {
    op:
      | 'population.control'
      | 'population.slot'
      | 'crow.transition'
      | 'water.transition'
      | 'escort.transition'
      | 'time.advance'
      | 'resource.adjust'
      | 'resource.initialize'
      | 'cooldown.start'
      | 'barrier.transition';
  }
>;
function applyWorld(op: WorldOp, row: Json | undefined, ctx: Ctx): Outcome {
  switch (op.op) {
    case 'population.control':
    case 'population.slot':
      return populationTransition(op, row);
    case 'crow.transition':
      return crowTransition(op, row);
    case 'water.transition':
      return transitionWater(op, row, ctx.state, read(containment(op.value.body_id), ctx));
    case 'escort.transition':
      return transitionEscort(op, row);
    case 'time.advance':
      return check(row === op.from && op.to > op.from, op.to);
    case 'resource.adjust':
      return composeAdjustment(op, row, ctx.state, ctx.horizon);
    case 'resource.initialize':
      return initializePopulationResource(op, row, ctx);
    case 'cooldown.start':
      // a fight round starts one at its own due time inside an advance (mechanics.md "Moves")
      return check(
        same(row, op.from) && op.at >= (ctx.state.clock as number) && op.at <= ctx.horizon,
        op.at,
      );
    case 'barrier.transition':
      return barrier(op, row, ctx);
  }
}
function createEntity(
  op: Extract<DeltaOp, { op: 'entity.create' }>,
  row: Json | undefined,
  state: State,
): Outcome {
  return check(
    row === undefined && creationValid(op.identity as unknown as Json, state),
    op.identity as Json,
  );
}

function encounter(
  op: DeltaOp & { op: `encounter.${string}` },
  row: Json | undefined,
  ctx: Ctx,
): Outcome {
  if (op.op === 'encounter.queue') return linedUp(op, row);
  if (op.op !== 'encounter.open')
    return changeEncounter(
      op,
      row,
      (id, room) => packMemberRemains(id, room, op.writer_group, occurrence(ctx.state, op), ctx),
      (id, room) => packMemberInitiallyPresent(id, room, ctx.state),
    );
  return openEncounter(
    op,
    row,
    ctx.state,
    (id) => read(containment(id), ctx),
    rows('encounter', 'encounters', 'encounter_id', ctx),
  );
}

function transferOp(
  op: DeltaOp & { op: 'entity.transfer' },
  row: Json | undefined,
  ctx: Ctx,
): Outcome {
  if (op.source_id !== null) return transfer(op, row, ctx);
  const created = ctx.overlay.get(key({ kind: 'entity', entity_id: op.entity_id }));
  const parent = ctx.overlay.get(key({ kind: 'entity', entity_id: op.destination_id }));
  return check(
    initialPlacement(op, row, created?.group, ctx.state, parent?.value, created?.value),
    op.destination_id,
  );
}

function transfer(
  op: Extract<DeltaOp, { op: 'entity.transfer' }>,
  row: Json | undefined,
  ctx: Ctx,
): Outcome {
  const { entity_id: e, source_id: source, destination_id: d } = op;
  if (source === null) return { code: 'precondition_failed' };
  const known = section(ctx.state, 'known_entities') as Record<string, Obj>;
  if (
    known[e]?.kind === 'consumed' ||
    known[source]?.kind === 'consumed' ||
    (known[d]?.kind === 'consumed' &&
      !decayed(op, ctx) &&
      (known[e]?.kind !== 'item' ||
        known[source]?.kind !== 'body' ||
        (op.consumption === 'bandaged'
          ? known[e]?.bandage !== true
          : known[e]?.edible !== true))) ||
    (op.consumption === 'bandaged' && known[d]?.kind !== 'consumed')
  )
    return { code: 'precondition_failed' };
  if (row !== source) return { code: 'precondition_failed' };
  if (inside(d, e, ctx)) return { code: 'containment_cycle' };
  const cap = get(section(ctx.state, 'capacities'), d) as number | undefined;
  if (cap === undefined) return { value: d };
  const held = rows('containment', 'containers', 'entity_id', ctx).filter(
    ([x, c]) => c === d && x !== e,
  );
  if (held.length >= cap) return { code: 'capacity_exceeded' };
  return { value: d };
}

// death@1 decay: a death-created corpse (saved or created in this proposal) leaves its room.
const decayed = (op: Extract<DeltaOp, { op: 'entity.transfer' }>, ctx: Ctx) =>
  op.consumption === undefined &&
  (
    get(
      ctx.overlay.get(key({ kind: 'entity', entity_id: op.entity_id }))?.value ??
        section(ctx.state, 'created')[op.entity_id],
      'origin',
    ) as Obj | undefined
  )?.kind === 'death' &&
  (section(ctx.state, 'known_entities')[op.source_id!] as Obj | undefined)?.kind === 'room';

// d is e or inside it. Revisiting a container means a cyclic base: fail closed.
function inside(d: string, e: string, ctx: Ctx): boolean {
  const seen = new Set<Json>();
  for (let at: Json | undefined = d; at !== undefined; at = read(containment(at as string), ctx)) {
    if (at === e || seen.has(at)) return true;
    seen.add(at);
  }
  return false;
}

function barrier(
  op: DeltaOp & { op: 'barrier.transition' },
  row: Json | undefined,
  ctx: Ctx,
): Outcome {
  const now = row ?? get(section(ctx.state, 'barrier_initial'), key(op.barrier));
  return check(
    now === op.from && Object.hasOwn(DOOR, op.from) && DOOR[op.from].includes(op.to),
    op.to,
  );
}

function assign(op: Extract<DeltaOp, { op: 'fact.assign' }>, row: Json | undefined, ctx: Ctx) {
  const now = row ?? get(section(ctx.state, 'fact_defaults'), key(op.fact));
  return check(now !== undefined && same(now, op.expected), op.value);
}

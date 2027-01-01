// size: allow 321, one plan job: its births, those a save names, wander, suppression and resume
import type {
  CharacterId,
  Command,
  CommandId,
  DefinitionRef,
  DeltaOp,
  DomainEvent,
  EntityId,
  JobId,
} from '../../contracts.gen.ts';
import { apply } from '../../runtime/apply.ts';
import {
  accepted,
  bodyOf,
  refString,
  type JobRow,
  type Mint,
  type MintNamed,
  type World,
} from '../../runtime/decision.ts';
import { key } from '../../foundation/compose.ts';
import { KernelError } from '../../foundation/error.ts';
import { closeEncounter, engaged } from '../combat/shared.ts';
import { add } from '../../foundation/int.ts';
import { birth } from './birth.ts';
import { planRef } from './refs.ts';
import { hourOf } from '../calendar.ts';
import type { Written } from './open.ts';
import { births, encounter, wanders, type Plan, type Slots, type Walked } from './settle.ts';

export function suppressed(world: World, plan: DefinitionRef, at = world.state.clock) {
  const until = world.state.population_plans?.[key(plan)]?.suppression?.ends_at;
  return until !== undefined && until !== null && at < until;
}

/** One accepted bell cause owns one bounded suppression and its resume occurrence. */
// size: allow 46, one cause binds suppression, resume occurrence and hound encounter closure
export function suppress(
  world: World,
  actor: CharacterId,
  plan: DefinitionRef,
  duration: number,
  cause: DomainEvent,
  group: number,
  mint: Mint,
): DeltaOp[] {
  const control = world.state.population_plans?.[key(plan)];
  if (
    !world.populationSpecs[key(plan)]?.plan.pack ||
    !control ||
    cause.payload.type !== 'fact_changed' ||
    cause.payload.new !== true ||
    cause.actor_id !== actor ||
    suppressed(world, plan, cause.logical_time)
  )
    throw new KernelError('precondition_failed');
  const job_id = mint() as JobId;
  const ends_at = add(cause.logical_time, duration);
  const suppression = {
    generation: (control.suppression?.generation ?? 0) + 1,
    ends_at,
    job_id,
    cause_event_id: cause.id,
  };
  const body = bodyOf(world, actor);
  const fight = body && engaged(world, body);
  const origin = fight && world.state.created?.[fight.row.npc_id]?.origin;
  const close =
    origin?.kind === 'spawned' && key(origin.by) === key(plan) ? closeEncounter(world, body!) : [];
  return [
    {
      op: 'population.control',
      writer_group: group,
      plan,
      expected: control,
      value: { ...control, suppression },
    },
    { op: 'job.schedule', writer_group: group, job_id, job: plan, due_time: ends_at },
    ...close.map((op) => ({ ...op, writer_group: group })),
  ];
}

/** With the `saved` starting names, a plan starts with the members they name; its new slots fill in play. */
export function initialPopulation(
  world: World,
  mint: MintNamed,
  occurrence_id: CommandId,
  saved?: readonly string[],
): World {
  let current = world;
  for (const plan of Object.values(world.cartridge.populations ?? {})) {
    const ref = planRef(world, plan.key);
    const ops = initialOps(current, ref, plan, mint, occurrence_id, saved);
    const result = apply(current, ops);
    if ('fault' in result) throw new KernelError(result.fault.code);
    current = result.world;
  }
  return current;
}

function initialOps(
  world: World,
  ref: DefinitionRef,
  plan: World['populationSpecs'][string]['plan'],
  mint: MintNamed,
  occurrence_id: CommandId,
  saved?: readonly string[],
): DeltaOp[] {
  // Counted at the cartridge's own start, so the names are the same at any clock.
  const count = plan.chance ? 0 : targetAt(world, plan, world.cartridge.calendar?.start ?? 0);
  const born = (slot: number) =>
    saved?.includes(`job/population/${plan.key}`)
      ? saved.includes(`${memberOf(plan.key, slot)}/member`)
      : slot <= count;
  const ops = genesisSlots(world, ref, plan.cap, born, occurrence_id, mint);
  const wander = alignedAfter(world.state.clock, plan.wander_interval);
  const job_id = mint(`job/population/${plan.key}`) as JobId;
  ops.push(
    {
      op: 'job.schedule',
      writer_group: 0,
      job_id,
      job: ref,
      due_time: Math.min(wander, nightBoundary(world, plan, world.state.clock)),
    },
    {
      op: 'population.control',
      writer_group: 0,
      plan: ref,
      expected: null,
      value: { job_id, next_wander_due: wander },
    },
  );
  return ops;
}

function genesisSlots(
  world: World,
  ref: DefinitionRef,
  cap: number,
  born: (slot: number) => boolean,
  occurrence_id: CommandId,
  mint: MintNamed,
): DeltaOp[] {
  const ops: DeltaOp[] = [];
  const flight = !!(
    world.populationSpecs[key(ref)]?.plan.pack || world.populationSpecs[key(ref)]?.plan.sight
  );
  for (let slot = 1; slot <= cap; slot++) {
    const at = world.state.clock;
    const made = born(slot)
      ? birth(world, ref, slot, 1, occurrence_id, at, (part) =>
          mint(`${memberOf(ref.key, slot)}/${part}`),
        )
      : [];
    ops.push(...made, {
      op: 'population.slot',
      writer_group: 0,
      plan: ref,
      slot,
      expected: null,
      value: {
        generation: made.length ? 1 : 0,
        member_id: made.length
          ? (made[0] as Extract<DeltaOp, { op: 'entity.create' }>).identity.id
          : null,
        replacement_due: null,
        ...(flight && { last_flight_at: null }),
        ...(world.populationSpecs[key(ref)]?.plan.sight && { sight_job_id: null }),
      },
    });
  }
  return ops;
}

const memberOf = (plan: string, slot: number) => `population/${plan}/${slot}`;

const alignedAfter = (at: number, interval: number) => (Math.floor(at / interval) + 1) * interval;

function nightBoundary(world: World, plan: World['populationSpecs'][string]['plan'], at: number) {
  const calendar = world.cartridge.calendar!;
  const day = calendar.hours_per_day! * calendar.units_per_hour!;
  const next = (hour: number) =>
    at + ((hour * calendar.units_per_hour! - (at % day) + day - 1) % day) + 1;
  return Math.min(next(plan.night_start), next(plan.night_end));
}

/**
 * The current plan occurrence; stale bindings never mint a replacement. `at` later than the row's
 * due time is a crossed-hour sub-step (loka-6ql4, as loka-qi0r): the row ran and completed at its
 * own time, and plan control is written only by the last step, which schedules after the target.
 */
// size: allow 41, one job row in, its written slots with it (loka-kgd.229)
export function runPopulation(
  world: World,
  command: Pick<Command, 'id'>,
  job_id: JobId,
  row: JobRow,
  mint: Mint,
  at = row.due_time,
  written?: Written,
) {
  const plan = world.cartridge.populations?.[refString(row.job)];
  const control = world.state.population_plans?.[key(row.job)];
  if (!plan || !control) throw new KernelError('precondition_failed');
  if (control.suppression?.job_id === job_id)
    return resumePopulation(world, command, job_id, row, control, plan, mint, written);
  if (control.job_id !== job_id)
    return accepted<never>(world, 'job_ran', [{ op: 'job.complete', writer_group: 0, job_id }], []);
  const job = { ...row, due_time: at };
  // Control is unwritten while hours are crossed: the wander boundary hour-by-hour play would hold.
  const wanderDue =
    at > control.next_wander_due
      ? alignedAfter(at - 1, plan.wander_interval)
      : control.next_wander_due;
  const target = targetAt(world, plan, at);
  const slots = slotRows(world, job.job, plan.cap);
  const quiet = suppressed(world, job.job, at);
  const born = quiet
    ? { ops: [] as DeltaOp[], ids: new Set<string>(), rng: world.state.rng }
    : encounter(world, command.id, job, target, slots, mint, at === wanderDue, written);
  const walked: Walked = [];
  const ops: DeltaOp[] = [
    ...(row.status === 'pending' ? [{ op: 'job.complete', writer_group: 0, job_id } as const] : []),
    ...born.ops,
    ...(quiet
      ? []
      : wanders(world, command.id, job.job, plan, job, wanderDue, slots, born.ids, mint, walked)),
  ];
  const after = successor(world, plan, job, control, wanderDue, target, slots, mint);
  if (typeof after !== 'number') ops.push(...after);
  const ran = accepted(world, 'job_ran', ops, walked, undefined, born.rng);
  return typeof after === 'number' ? { ...ran, next: after } : ran;
}

function resumePopulation(
  world: World,
  command: Pick<Command, 'id'>,
  job_id: JobId,
  job: JobRow,
  control: NonNullable<World['state']['population_plans']>[string],
  plan: World['populationSpecs'][string]['plan'],
  mint: Mint,
  written?: Written,
) {
  const suppression = control.suppression!;
  if (suppression.ends_at !== job.due_time) throw new KernelError('precondition_failed');
  // An encounter plan births only on a wander-boundary draw (row 9).
  const born = births(
    world,
    command.id,
    job,
    plan.chance ? 0 : targetAt(world, plan, job.due_time),
    slotRows(world, job.job, plan.cap),
    mint,
    written,
  );
  return accepted<never>(
    world,
    'job_ran',
    [
      { op: 'job.complete', writer_group: 0, job_id },
      ...born.ops,
      {
        op: 'population.control',
        writer_group: 0,
        plan: job.job,
        expected: control,
        value: { ...control, suppression: { ...suppression, ends_at: null, job_id: null } },
      },
    ],
    [],
  );
}

function targetAt(world: World, plan: Plan, at: number) {
  const hour = hourOf(world.cartridge, at);
  return hour >= plan.night_start || hour < plan.night_end ? plan.night_target : plan.day_target;
}
/** Every slot row 1..cap of `plan`; a missing row is a broken save (precondition_failed). */
export function slotRows(world: World, plan: DefinitionRef, cap: number): Slots {
  return Array.from({ length: cap }, (_, i) => {
    const slot = i + 1;
    const row = world.state.population_slots?.[key({ kind: 'population_slot', plan, slot })];
    if (!row) throw new KernelError('precondition_failed');
    return { slot, row };
  });
}
/** The successor ops, or its due time when the advance crosses it too (a drain sub-step). */
function successor(
  world: World,
  plan: Plan,
  job: JobRow,
  control: NonNullable<World['state']['population_plans']>[string],
  wanderDue: number,
  target: number,
  slots: Slots,
  mint: Mint,
): DeltaOp[] | number {
  const wander =
    job.due_time === wanderDue ? alignedAfter(job.due_time, plan.wander_interval) : wanderDue;
  const eligibleDue = slots.flatMap(({ slot, row }) =>
    slot <= target && row.replacement_due !== null && row.replacement_due > job.due_time
      ? [row.replacement_due]
      : [],
  );
  const next = Math.min(wander, nightBoundary(world, plan, job.due_time), ...eligibleDue);
  if (next <= world.state.clock) return next;
  const job_id = mint() as JobId;
  return [
    { op: 'job.schedule', writer_group: 0, job_id, job: job.job, due_time: next },
    {
      op: 'population.control',
      writer_group: 0,
      plan: job.job,
      expected: control,
      value: { ...control, job_id, next_wander_due: wander },
    },
  ];
}

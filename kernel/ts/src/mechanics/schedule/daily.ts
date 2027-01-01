// schedule@1 (capability_registry.json definitions; 06 §13 Behavior/schedule profiles; 21 §10):
// an NPC's daily location schedule (entity.schema.json NpcDefinition daily_schedule), read by
// world creation and by schedule@1's run_job (mechanics/schedule/rule.ts); and the world's calendar job below.
import type { Command, DefinitionRef, DomainEvent, EntityId, JobId } from '../../contracts.gen.ts';
import {
  accepted,
  refString,
  type Cartridge,
  type JobRow,
  type Mint,
  type MintNamed,
  type Steps,
  type World,
  type NpcEntity,
} from '../../runtime/decision.ts';
import { holds } from '../policy.ts';
import { cmp } from '../../foundation/validate.ts';
import { hourOf, nextHour, units } from '../calendar.ts';
import { firstReplenish } from '../containment/job.ts';
import { firstWage } from '../escort/job.ts';
export { hourOf, nextHour };

/** The daily schedule of the NPC `npc` names: hour of day to room; empty when it has none. */
export function scheduleOf(
  world: World,
  npc: DefinitionRef,
): Readonly<Record<string, DefinitionRef>> {
  const e = world.entities[world.entityIds[refString(npc)]];
  return (e?.kind === 'npc' && e.daily_schedule) || {};
}

export const jobId = (mint: Mint) => mint() as JobId;

/**
 * Where `npc` belongs from its schedule hour `due` (toolbox row W10): the first of the hour's
 * `schedule_cases` whose `when` holds (absent holds), read with the player as the actor, the NPC as
 * the target and the clock at `due` (each leaf adds to `steps.n`), else the hour's daily_schedule
 * room; `walks` when the case walks (toolbox row W26).
 */
export function placeOf(world: World, npc: EntityId, due: number, steps: Steps) {
  const e = world.entities[npc] as NpcEntity;
  const hour = String(hourOf(world.cartridge, due));
  const at = { ...world, state: { ...world.state, clock: due } };
  const ctx = { target: npc, steps };
  const pick = e.schedule_cases?.[hour]?.find(
    // ast-grep-ignore: ts-rule-actor-from-command
    (c) => !c.when || holds(at, world.character, c.when, ctx),
  );
  return {
    room: world.roomIds[refString(pick?.room ?? e.daily_schedule![hour])],
    goal: pick?.goal,
    walks: pick?.walks,
  };
}

/**
 * A fresh world's jobs (world creation, numeric profile Initial world ids): one per NPC with a
 * non-empty daily schedule, in DefinitionRefString order, its id the next of `mint`, pending at
 * the schedule's first listed hour strictly after `clock` (04 §5.4: strictly later than now).
 */
export function firstJobs(cartridge: Cartridge, clock: number, mint: MintNamed) {
  const { id: cartridge_id, version: cartridge_version } = cartridge.manifest;
  const jobs: Record<string, JobRow> = {};
  for (const [, n] of Object.entries(cartridge.npcs ?? {}).sort(([a], [b]) => cmp(a, b)))
    if (Object.keys(n.daily_schedule ?? {}).length) {
      const job = { cartridge_id, cartridge_version, kind: 'npc', key: n.key };
      jobs[mint(`job/npc/${n.key}`)] = {
        job,
        due_time: nextHour(cartridge, n.daily_schedule!, clock),
        status: 'pending',
      };
    }
  return {
    ...jobs,
    ...firstClock(cartridge, clock, mint),
    ...firstReplenish(cartridge, clock, mint),
    ...firstWage(cartridge, clock, mint),
  };
}

/**
 * The entity_entered_room of `npc` entering `room` in run_job `run` (movement@1's event, as a
 * move reports it): its id the run's next ordinal, at the job's due time `at` (the visited time,
 * 04 §5.4), instance scope (no actor moved it), position 1 and the run as cause and correlation
 * (the host's drain renumbers the position and correlates it to the advance's command).
 */
export const entered = (
  world: World,
  run: Pick<Command, 'id'>,
  mint: Mint,
  npc: EntityId,
  room: EntityId,
  at: number,
) => happened(world, run, mint, at, { type: 'entity_entered_room', entity_id: npc, room_id: room });

/** An event `payload` of run_job `run`, as `entered` builds it (toolbox row W26: a door's change). */
export const happened = <P extends DomainEvent['payload']>(
  world: World,
  run: Pick<Command, 'id'>,
  mint: Mint,
  at: number,
  payload: P,
) => ({
  id: mint() as DomainEvent['id'],
  world_context_id: world.context,
  scope: { kind: 'instance', world_context_id: world.context } as const,
  logical_time: at,
  position: 1,
  causation_id: run.id as string as DomainEvent['causation_id'],
  correlation_id: run.id as string as DomainEvent['correlation_id'],
  payload,
});

// schedule@1's calendar job (toolbox row W25; docs/system/mechanics.md exposure): one pending job
// per world, only while the cartridge has a clock_hour reaction. A run emits one clock_hour at the
// last hour the advance crosses (the drain's `now`, proposal_hours.ts dueJobs) and schedules the
// next, so a settlement crossing many hours fires once (catch-up collapses) and reads nothing but the clock.
// The host never stops an elapsed step at this job (mobile/authority/local-story/elapsed.ts).
export const CLOCK_JOB = 'calendar';

const hourAfter = (cartridge: Cartridge, time: number) => {
  const { hour } = units(cartridge);
  return time - (time % hour) + hour;
};

/** The world's first calendar job, when a reaction listens for clock_hour. */
export function firstClock(
  cartridge: Cartridge,
  clock: number,
  mint: MintNamed,
): Record<string, JobRow> {
  if (!Object.values(cartridge.reactions ?? {}).some((r) => r.on.event === 'clock_hour')) return {};
  const { id: cartridge_id, version: cartridge_version } = cartridge.manifest;
  const job = { cartridge_id, cartridge_version, kind: CLOCK_JOB, key: 'clock_hour' };
  return {
    [mint(`job/${CLOCK_JOB}`)]: { job, due_time: hourAfter(cartridge, clock), status: 'pending' },
  };
}

/** One due calendar job: clock_hour at `now`, then the next hour boundary after it. */
export function runClock(
  world: World,
  run: Pick<Command, 'id'>,
  job_id: JobId,
  row: JobRow,
  mint: Mint,
  now = world.state.clock,
) {
  const due_time = hourAfter(world.cartridge, now);
  const next = mint() as JobId;
  const clockHour = {
    id: mint() as DomainEvent['id'],
    world_context_id: world.context,
    scope: { kind: 'instance', world_context_id: world.context } as const,
    logical_time: now,
    position: 1,
    causation_id: run.id as string as DomainEvent['causation_id'],
    correlation_id: run.id as string as DomainEvent['correlation_id'],
    payload: { type: 'clock_hour' } as const,
  };
  return accepted(
    world,
    'job_ran',
    [
      { op: 'job.complete', writer_group: 0, job_id },
      { op: 'job.schedule', writer_group: 0, job_id: next, job: row.job, due_time },
    ],
    [clockHour],
  );
}

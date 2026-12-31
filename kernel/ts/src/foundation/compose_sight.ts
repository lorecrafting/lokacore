import type { DeltaOp } from '../contracts.gen.ts';
import { encode, type Json } from './canonical.ts';
import type { State } from './compose.ts';

type Obj = Record<string, any>;
const key = (value: Json): string => encode(value);

export function sightSlot(
  s: Extract<DeltaOp, { op: 'population.slot' }>,
  ops: readonly DeltaOp[],
  state: State,
) {
  const prior = s.expected;
  const id = s.value.member_id;
  if (
    !prior ||
    !id ||
    prior.member_id !== id ||
    prior.generation !== s.value.generation ||
    s.value.replacement_due !== null ||
    s.value.last_flight_at !== prior.last_flight_at ||
    s.value.sight_job_id === prior.sight_job_id
  )
    return false;
  const scheduled = ops.find(
    (op) =>
      op.op === 'job.schedule' &&
      op.writer_group === s.writer_group &&
      op.job_id === s.value.sight_job_id,
  );
  const completed = ops.find(
    (op) =>
      op.op === 'job.complete' &&
      op.writer_group === s.writer_group &&
      op.job_id === prior?.sight_job_id,
  );
  if (scheduled?.op === 'job.schedule') return sightScheduleValid(s, ops, state, scheduled);
  return (
    s.value.sight_job_id == null &&
    completed?.op === 'job.complete' &&
    ((state.jobs ?? {}) as Record<string, Obj>)[completed.job_id]?.sight !== undefined
  );
}

function sightScheduleValid(
  s: Extract<DeltaOp, { op: 'population.slot' }>,
  ops: readonly DeltaOp[],
  state: State,
  scheduled: Extract<DeltaOp, { op: 'job.schedule' }>,
): boolean {
  const prior = s.expected!;
  const id = s.value.member_id;
  const sight = scheduled.sight;
  const plan = ((state.population_specs ?? {}) as Record<string, Obj>)[key(s.plan as Json)]
    ?.plan as Obj | undefined;
  const entered = ops.some(
    (op) =>
      op.op === 'entity.transfer' &&
      op.writer_group === s.writer_group &&
      op.source_id === sight?.source_id &&
      op.destination_id === sight?.destination_id &&
      (op.entity_id === id ||
        ((state.known_entities ?? {}) as Record<string, Obj>)[op.entity_id]?.kind === 'body'),
  );
  const old = prior.sight_job_id;
  return (
    !!plan?.sight &&
    !!sight &&
    key(scheduled.job) === key(s.plan as Json) &&
    sight.member_id === id &&
    sight.slot === s.slot &&
    sight.generation === s.value.generation &&
    (old == null ||
      ops.some(
        (op) =>
          op.op === 'job.cancel' &&
          op.writer_group === s.writer_group &&
          op.job_id === old &&
          op.sight_member_id === id,
      )) &&
    entered
  );
}

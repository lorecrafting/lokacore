import { key, same } from '../foundation/compose.ts';
type Any = any;

export function sightSlot(state: Any, ops: Any[], s: Any) {
  const prior = s.expected,
    id = s.value.member_id;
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
      op.job_id === prior.sight_job_id,
  );
  if (scheduled) return sightScheduleValid(state, ops, s, scheduled);
  return (
    s.value.sight_job_id == null && completed && state.jobs?.[completed.job_id]?.sight !== undefined
  );
}

function sightScheduleValid(state: Any, ops: Any[], s: Any, scheduled: Any): boolean {
  const prior = s.expected,
    id = s.value.member_id;
  const sight = scheduled.sight;
  const plan = state.population_specs?.[key(s.plan)]?.plan;
  const entered = ops.some(
    (op) =>
      op.op === 'entity.transfer' &&
      op.writer_group === s.writer_group &&
      op.source_id === sight?.source_id &&
      op.destination_id === sight?.destination_id &&
      (op.entity_id === id || state.known_entities?.[op.entity_id]?.kind === 'body'),
  );
  return (
    !!plan?.sight &&
    !!sight &&
    same(scheduled.job, s.plan) &&
    sight.member_id === id &&
    sight.slot === s.slot &&
    sight.generation === s.value.generation &&
    (prior.sight_job_id == null ||
      ops.some(
        (op) =>
          op.op === 'job.cancel' &&
          op.writer_group === s.writer_group &&
          op.job_id === prior.sight_job_id &&
          op.sight_member_id === id,
      )) &&
    entered
  );
}

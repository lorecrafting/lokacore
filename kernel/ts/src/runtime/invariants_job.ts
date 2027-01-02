// Independent replay of a job op's binding, by job kind, and of its cancel (invariants_encounter.ts).
type Any = any;

export function cancelValid(op: Any, row: Any) {
  if (op.bleed_body_id !== undefined || op.bleed_generation !== undefined)
    return (
      op.bleed_body_id !== undefined &&
      op.bleed_generation !== undefined &&
      row.bleed_body_id === op.bleed_body_id &&
      row.bleed_generation === op.bleed_generation &&
      [op.encounter_id, op.sight_member_id, op.water_generation, op.crow_member_id].every(
        (v) => v === undefined,
      )
    );
  return op.crow_member_id !== undefined
    ? row.crow_member_id === op.crow_member_id &&
        row.crow_generation === op.crow_generation &&
        op.encounter_id === undefined &&
        op.sight_member_id === undefined
    : op.sight_member_id !== undefined
      ? op.encounter_id === undefined &&
        op.water_generation === undefined &&
        row.sight?.member_id === op.sight_member_id
      : op.water_generation !== undefined
        ? row.water_generation === op.water_generation &&
          row.actor_id === op.actor_id &&
          op.encounter_id === undefined
        : op.encounter_id !== undefined && row.encounter_id === op.encounter_id;
}

// size: allow 55, one binding table per job kind (FD1: a reaction job carries actor_id; S3: an order job may; death@1 decay)
export function bindingValid(op: Any) {
  // death@1 decay or waking: bound by the corpse only (independent of compose_job.ts).
  if (op.corpse_id !== undefined || op.job.kind === 'decay')
    return (
      op.corpse_id != null &&
      (op.job.kind === 'decay' || op.job.kind === 'wake') &&
      Object.keys(op).every((k) =>
        ['op', 'writer_group', 'job_id', 'job', 'due_time', 'corpse_id'].includes(k),
      )
    );
  if (
    op.bleed_body_id !== undefined ||
    op.bleed_generation !== undefined ||
    op.job.kind === 'bleed'
  )
    return bleedBindingValid(op);
  if (
    op.crow_member_id !== undefined ||
    op.crow_generation !== undefined ||
    op.crow_phase !== undefined
  )
    return crowBindingValid(op);
  if (
    // Built rooms S3: an order job may carry its owner (a build commission's).
    (op.job.kind !== 'order' &&
      (op.quest_instance_id === undefined &&
        op.water_generation === undefined &&
        op.job.kind !== 'reaction') !==
        (op.actor_id === undefined)) ||
    (op.quest_instance_id !== undefined &&
      (op.job.kind !== 'quest' || op.encounter_id !== undefined)) ||
    (['reaction', 'order'].includes(op.job.kind) &&
      op.actor_id !== undefined &&
      op.encounter_id !== undefined)
  )
    return false;
  if (
    op.sight !== undefined &&
    (op.job.kind !== 'population' ||
      op.encounter_id !== undefined ||
      op.quest_instance_id !== undefined ||
      op.water_generation !== undefined ||
      op.actor_id !== undefined)
  )
    return false;
  if (
    (op.water_generation === undefined) !== (op.water_body_id === undefined) ||
    (op.water_generation !== undefined &&
      (op.job.kind !== 'room' ||
        op.quest_instance_id !== undefined ||
        op.encounter_id !== undefined))
  )
    return false;
  return true;
}

function bleedBindingValid(op: Any) {
  return (
    op.bleed_body_id !== undefined &&
    op.bleed_generation !== undefined &&
    op.job.kind === 'bleed' &&
    [
      op.encounter_id,
      op.quest_instance_id,
      op.actor_id,
      op.water_generation,
      op.water_body_id,
      op.sight,
      op.crow_member_id,
      op.crow_generation,
      op.crow_phase,
    ].every((v) => v === undefined)
  );
}

function crowBindingValid(op: Any) {
  return (
    op.crow_member_id !== undefined &&
    op.crow_generation !== undefined &&
    ['acquire', 'leg', 'return'].includes(op.crow_phase) &&
    op.job.kind === 'population' &&
    [
      op.encounter_id,
      op.quest_instance_id,
      op.actor_id,
      op.water_generation,
      op.water_body_id,
    ].every((v) => v === undefined)
  );
}

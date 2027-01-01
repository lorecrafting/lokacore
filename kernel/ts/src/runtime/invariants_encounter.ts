// Independent encounter/job replay: prove both guards and final rows without composing.
import { key, same } from '../foundation/compose.ts';
import { bindingValid, cancelValid } from './invariants_job.ts';
import { advancePack, memberInitiallyPresent, packMembers } from './invariants_pack.ts';

type Any = any;
export function encountersHold(state: Any, ops: Any[], result: Any): boolean {
  const encounters = new Map<string, Any>(Object.entries(state.encounters ?? {}));
  const jobs = new Map<string, Any>(Object.entries(state.jobs ?? {}));
  const containers = new Map<string, Any>(Object.entries(state.containers ?? {}));
  const slots = new Map<string, Any>(Object.entries(state.population_slots ?? {}));
  const written = new Map<string, Any>();
  const preceding: Any[] = [];
  let horizon = state.clock;
  for (const op of ops) if (op.op === 'time.advance') horizon = op.to;
  let at = horizon; // a job's run schedules later than its own due time
  for (const op of ops) {
    if (op.op === 'entity.transfer') containers.set(op.entity_id, op.destination_id);
    if (op.op === 'population.slot')
      slots.set(key({ kind: 'population_slot', plan: op.plan, slot: op.slot }), op.value);
    if (op.op.startsWith('encounter.')) {
      const row = encounter(op, encounters, containers, slots, state, preceding, horizon);
      if (!row) return false;
      encounters.set(op.encounter_id, row);
      written.set(op.encounter_id, {
        target: { kind: 'encounter', encounter_id: op.encounter_id },
        value: row,
      });
    }
    if (op.op.startsWith('job.')) {
      if (op.op === 'job.complete') at = jobs.get(op.job_id)?.due_time ?? at;
      const row = job(op, jobs.get(op.job_id), horizon, at);
      if (!row) return false;
      jobs.set(op.job_id, row);
      written.set(`job:${op.job_id}`, { target: { kind: 'job', job_id: op.job_id }, value: row });
    }
    preceding.push(op);
  }
  return [...written.values()].every((expected) =>
    result.changes.some((row: Any) => same(row, expected)),
  );
}

function encounter(
  op: Any,
  encounters: Map<string, Any>,
  containers: Map<string, Any>,
  slots: Map<string, Any>,
  state: Any,
  preceding: Any[],
  horizon: number,
): Any {
  const row = encounters.get(op.encounter_id);
  return op.op === 'encounter.open'
    ? openEncounter(op, row, encounters, containers, state)
    : changeEncounter(op, row, containers, slots, state, preceding);
}

function openEncounter(
  op: Any,
  row: Any,
  encounters: Map<string, Any>,
  containers: Map<string, Any>,
  state: Any,
) {
  const origin = state.created?.[op.npc_id]?.origin;
  const opted =
    origin?.kind === 'spawned' && !!state.population_specs?.[key(origin.by)]?.plan?.pack;
  if (
    row !== undefined ||
    !participants(op, containers, state.known_entities ?? {}) ||
    opted !== (op.active_ids !== undefined) ||
    (op.active_ids === undefined) !== (op.next_opponent_id === undefined) ||
    (op.active_ids !== undefined && !packMembers(op, state, containers))
  )
    return undefined;
  if (busy(op, encounters)) return undefined;
  return {
    character_id: op.character_id,
    body_id: op.body_id,
    npc_id: op.npc_id,
    room_id: op.room_id,
    status: 'open',
    round: 1,
    job_id: op.job_id,
    ...(op.active_ids !== undefined && {
      active_ids: op.active_ids,
      next_opponent_id: op.next_opponent_id,
    }),
  };
}

function busy(op: Any, encounters: Map<string, Any>) {
  return [...encounters.values()].some(
    (active) =>
      active.status === 'open' &&
      [active.body_id, ...(active.active_ids ?? [active.npc_id])].some(
        (id) => id === op.body_id || (op.active_ids ?? [op.npc_id]).includes(id),
      ),
  );
}

// A helpless list names some of `foes`, never none of them, in strictly rising id order.
function heldFrom(ids: Any, foes: string[]) {
  if (ids === undefined) return true;
  const sorted = [...new Set<string>(ids)].sort();
  return ids.length > 0 && same(ids, sorted) && sorted.every((id) => foes.includes(id));
}

function changeEncounter(
  op: Any,
  row: Any,
  containers: Map<string, Any>,
  slots: Map<string, Any>,
  state: Any,
  preceding: Any[],
) {
  if (row?.status !== 'open') return undefined;
  if (op.op === 'encounter.queue') return withQueue(row, op.queue);
  if (row.job_id !== op.job_id) return undefined;
  if (row.active_ids !== undefined && !same(row, op.expected)) return undefined;
  if (op.op === 'encounter.close')
    return {
      ...row,
      status: 'closed',
      ...(row.active_ids !== undefined && { active_ids: [], next_opponent_id: null }),
    };
  if (op.op === 'encounter.target')
    return row.active_ids?.includes(op.npc_id) &&
      op.npc_id !== row.npc_id &&
      memberInitiallyPresent(op.npc_id, row.room_id, state)
      ? { ...row, npc_id: op.npc_id }
      : undefined;
  if (
    row.round !== op.round ||
    op.job_id === op.next_job_id ||
    !Number.isSafeInteger(op.round + 1) ||
    (row.active_ids !== undefined && !advancePack(op, row, containers, slots, state, preceding)) ||
    !tailOf(row.queue ?? [], op.queue ?? []) ||
    !heldFrom(
      op.helpless_ids,
      (op.active_ids ?? [row.npc_id]).filter(
        (id: string) => row.round === 1 || row.helpless_ids?.includes(id),
      ),
    )
  )
    return undefined;
  return advanced(op, row);
}

// The moves lined up after a round: all of them still, or all but the first.
const tailOf = (before: string[], after: string[]) =>
  (after.length === before.length || after.length === before.length - 1) &&
  after.every((k, i) => k === before[i + before.length - after.length]);

function withQueue({ queue: _, ...row }: Any, queue: Any) {
  return queue?.length ? { ...row, queue } : row;
}

function advanced(op: Any, { helpless_ids: _, ...row }: Any) {
  return {
    ...withQueue(row, op.queue),
    round: op.round + 1,
    job_id: op.next_job_id,
    ...(row.active_ids !== undefined && {
      active_ids: op.active_ids,
      npc_id: op.npc_id,
      next_opponent_id: op.next_opponent_id,
    }),
    ...(op.helpless_ids !== undefined && { helpless_ids: op.helpless_ids }),
  };
}

function participants(op: Any, containers: Map<string, Any>, known: Any): boolean {
  return (
    known[op.body_id]?.kind === 'body' &&
    known[op.body_id]?.owner_id === op.character_id &&
    known[op.npc_id]?.kind === 'npc' &&
    known[op.room_id]?.kind === 'room' &&
    op.body_id !== op.npc_id &&
    containers.get(op.body_id) === op.room_id &&
    containers.get(op.npc_id) === op.room_id
  );
}

function job(op: Any, row: Any, horizon: number, at: number): Any {
  if (op.op === 'job.schedule') {
    if (row !== undefined || op.due_time <= at) return undefined;
    if (!bindingValid(op)) return undefined;
    const next: Any = { job: op.job, due_time: op.due_time, status: 'pending' };
    if (op.encounter_id !== undefined) next.encounter_id = op.encounter_id;
    if (op.quest_instance_id !== undefined) {
      next.quest_instance_id = op.quest_instance_id;
      next.actor_id = op.actor_id;
    }
    if (op.water_generation !== undefined) {
      next.actor_id = op.actor_id;
      next.water_generation = op.water_generation;
      next.water_body_id = op.water_body_id;
    }
    if (op.crow_member_id !== undefined) {
      next.crow_member_id = op.crow_member_id;
      next.crow_generation = op.crow_generation;
      next.crow_phase = op.crow_phase;
    }
    // FD1's stored actor; Built rooms S3: a build order's owner
    if (['reaction', 'order'].includes(op.job.kind) && op.actor_id !== undefined)
      next.actor_id = op.actor_id;
    if (op.sight !== undefined) next.sight = op.sight;
    if (op.corpse_id !== undefined) next.corpse_id = op.corpse_id;
    if (op.bleed_body_id !== undefined) {
      next.bleed_body_id = op.bleed_body_id;
      next.bleed_generation = op.bleed_generation;
    }

    return next;
  }
  if (row?.status !== 'pending') return undefined;
  if (op.op === 'job.cancel')
    return cancelValid(op, row) ? { ...row, status: 'cancelled' } : undefined;
  return row.due_time <= horizon ? { ...row, status: 'completed' } : undefined;
}

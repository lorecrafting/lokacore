// Portable encounter lifecycle; containment and encounter rows include the proposal overlay.
import type { DeltaOp, ErrorCode } from '../contracts.gen.ts';
import type { Json } from './canonical.ts';
import type { State } from './compose.ts';
import { encode } from './canonical.ts';
import { add } from './int.ts';
import { KernelError } from './error.ts';

type Row = { [key: string]: Json };
type EncounterOp = DeltaOp & { op: `encounter.${string}` };
type Outcome = { value: Json } | { code: ErrorCode };
const failed: Outcome = { code: 'precondition_failed' };

export function openEncounter(
  op: EncounterOp & { op: 'encounter.open' },
  row: Json | undefined,
  state: State,
  roomOf: (id: string) => Json | undefined, // after the proposal's earlier moves
  encounters: [string, Json][],
): Outcome {
  const roster = op.active_ids;
  const pack = roster !== undefined;
  const participants = pack ? roster : [op.npc_id];
  if (
    row !== undefined ||
    !openParticipants(op, state) ||
    roomOf(op.body_id) !== op.room_id ||
    roomOf(op.npc_id) !== op.room_id ||
    pack !== packOpted(op.npc_id, state) ||
    pack !== (op.next_opponent_id !== undefined) ||
    (pack && !packMembers(state, roster!, op.npc_id, op.next_opponent_id!)) ||
    (pack && roster!.some((id) => roomOf(id) !== op.room_id)) ||
    participantsBusy(encounters, op.body_id, participants)
  )
    return failed;
  return {
    value: {
      character_id: op.character_id,
      body_id: op.body_id,
      npc_id: op.npc_id,
      room_id: op.room_id,
      job_id: op.job_id,
      status: 'open',
      round: 1,
      ...(pack && { active_ids: [...roster!], next_opponent_id: op.next_opponent_id }),
    },
  };
}

/** No helpless foe (no field), or some of `foes`, each once in id order. */
const among = (ids: readonly string[] | undefined, foes: readonly string[]) =>
  !ids || (!!ids.length && ids.every((id, i) => foes.includes(id) && !(ids[i - 1]! >= id)));

function openParticipants(op: EncounterOp & { op: 'encounter.open' }, state: State) {
  const known = (state.known_entities ?? {}) as Record<string, Row>;
  return (
    known[op.body_id]?.kind === 'body' &&
    known[op.body_id]?.owner_id === op.character_id &&
    known[op.npc_id]?.kind === 'npc' &&
    known[op.room_id]?.kind === 'room' &&
    op.body_id !== op.npc_id
  );
}

function packOpted(id: string, state: State) {
  const origin = ((state.created ?? {}) as Record<string, Row>)[id]?.origin as Row | undefined;
  const spec =
    origin?.kind === 'spawned'
      ? ((state.population_specs ?? {}) as Record<string, Row>)[encode(origin.by)]
      : undefined;
  return !!(spec?.plan as Row | undefined)?.pack;
}

function participantsBusy(
  encounters: [string, Json][],
  body: string,
  participants: readonly string[],
) {
  return encounters.some(([, value]) => {
    const row = value as Row;
    return (
      row.status === 'open' &&
      [
        row.body_id as string,
        ...((row.active_ids as string[] | undefined) ?? [row.npc_id as string]),
      ].some((id) => id === body || participants.includes(id))
    );
  });
}

function packMembers(state: State, ids: readonly string[], primary: string, next: string) {
  if (
    !ids.length ||
    ids.length > 64 ||
    !ids.includes(primary) ||
    next !== primary ||
    ids.some((id, i) => i > 0 && ids[i - 1] >= id)
  )
    return false;
  const known = (state.known_entities ?? {}) as Record<string, Row>;
  const created = (state.created ?? {}) as Record<string, Row>;
  const slots = (state.population_slots ?? {}) as Record<string, Row>;
  const origin = created[primary]?.origin as Row | undefined;
  if (origin?.kind !== 'spawned' || origin.role !== 'hunter') return false;
  const spec = ((state.population_specs ?? {}) as Record<string, Row>)[encode(origin.by)];
  if (
    !(spec?.plan as Row | undefined)?.pack ||
    !Number.isSafeInteger(spec?.cap) ||
    ids.length > (spec.cap as number)
  )
    return false;
  return ids.every((id) => packMember(id, origin.by, known, created, slots));
}

function packMember(
  id: string,
  plan: Json,
  known: Record<string, Row>,
  created: Record<string, Row>,
  slots: Record<string, Row>,
) {
  const member = created[id]?.origin as Row | undefined;
  const slot =
    member && slots[encode({ kind: 'population_slot', plan: member.by, slot: member.slot })];
  return (
    known[id]?.kind === 'npc' &&
    member?.kind === 'spawned' &&
    member.role === 'hunter' &&
    member.member_id === id &&
    encode(member.by) === encode(plan) &&
    slot?.member_id === id &&
    slot.generation === member.generation &&
    slot.replacement_due === null
  );
}

export function changeEncounter(
  op: Exclude<EncounterOp, { op: 'encounter.open' | 'encounter.queue' }>,
  value: Json | undefined,
  present: (id: string, room: string) => boolean,
  initiallyPresent: (id: string, room: string) => boolean,
): Outcome {
  const row = value as Row | undefined;
  if (row?.status !== 'open' || row.job_id !== op.job_id) return failed;
  const pack = row.active_ids !== undefined;
  if (
    pack &&
    (op.expected === undefined || encode(row as Json) !== encode(op.expected as unknown as Json))
  )
    return failed;
  if (op.op === 'encounter.close')
    return {
      value: { ...row, status: 'closed', ...(pack && { active_ids: [], next_opponent_id: null }) },
    };
  if (op.op === 'encounter.target') return retarget(op, row, pack, present);
  if (row.round !== op.round || op.next_job_id === op.job_id) return failed;
  if (pack && !packAdvanceValid(op, row, present, initiallyPresent)) return failed;
  return advanced(op, row);
}

/** A press or Clear between rounds: an open row's whole new list. */
export const linedUp = (
  op: EncounterOp & { op: 'encounter.queue' },
  value: Json | undefined,
): Outcome => {
  const row = value as Row | undefined;
  return row?.status === 'open' ? { value: queued(row, op.queue) } : failed;
};

/** The row with `queue` lined up; an empty list leaves no field. */
function queued({ queue: _, ...rest }: Row, queue: readonly string[] = []): Row {
  return queue.length ? { ...rest, queue: [...queue] } : rest;
}

function advanced(op: Extract<EncounterOp, { op: 'encounter.advance' }>, row: Row): Outcome {
  const { helpless_ids, ...rest } = row;
  const foes: readonly string[] = op.active_ids ?? [row.npc_id as string];
  const listed = (helpless_ids ?? []) as string[];
  // round 1 writes the list, a later round only shortens it
  if (!among(op.helpless_ids, row.round === 1 ? foes : foes.filter((id) => listed.includes(id))))
    return failed;
  const [lined, left] = [(row.queue ?? []) as string[], op.queue ?? []];
  if (![lined, lined.slice(1)].some((q) => encode(q) === encode([...left]))) return failed;
  try {
    return {
      value: {
        ...queued(rest, op.queue),
        round: add(op.round, 1),
        job_id: op.next_job_id,
        ...(row.active_ids !== undefined && {
          active_ids: [...op.active_ids!],
          npc_id: op.npc_id,
          next_opponent_id: op.next_opponent_id,
        }),
        ...(op.helpless_ids && { helpless_ids: [...op.helpless_ids] }),
      },
    };
  } catch (error) {
    if (error instanceof KernelError && error.code === 'integer_overflow') return failed;
    throw error;
  }
}

function retarget(
  op: Extract<DeltaOp, { op: 'encounter.target' }>,
  row: Row,
  pack: boolean,
  present: (id: string, room: string) => boolean,
): Outcome {
  return pack &&
    op.npc_id !== row.npc_id &&
    (row.active_ids as string[]).includes(op.npc_id) &&
    present(op.npc_id, row.room_id as string)
    ? { value: { ...row, npc_id: op.npc_id } }
    : failed;
}

function packAdvanceValid(
  op: Extract<DeltaOp, { op: 'encounter.advance' }>,
  row: Row,
  present: (id: string, room: string) => boolean,
  initiallyPresent: (id: string, room: string) => boolean,
) {
  const old = row.active_ids as unknown as NonNullable<typeof op.active_ids>;
  const next = op.active_ids;
  if (
    !next?.length ||
    !next.includes(op.npc_id!) ||
    !next.includes(op.next_opponent_id!) ||
    next.some((id, i) => !old.includes(id) || (i > 0 && next[i - 1] >= id)) ||
    old.some((id) => next.includes(id) !== present(id, row.room_id as string))
  )
    return false;
  const starting = old.filter((id) => initiallyPresent(id, row.room_id as string));
  const cursor = row.next_opponent_id as (typeof old)[number];
  const selected = starting.includes(cursor)
    ? cursor
    : (starting.find((id) => id > cursor) ?? starting[0]);
  if (
    !selected ||
    op.npc_id !== (next.includes(row.npc_id as never) ? row.npc_id : next[0]) ||
    op.next_opponent_id !== (next.find((id) => id > selected) ?? next[0])
  )
    return false;
  return true;
}

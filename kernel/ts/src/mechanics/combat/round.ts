import { status } from '../skills.ts';
import type {
  AttackProfile,
  Command,
  DeltaOp,
  DomainEvent,
  EncounterId,
  EncounterRow,
  EntityId,
  JobId,
  ScriptedTarget,
  Text,
} from '../../contracts.gen.ts';
import { accepted, bodyOf, type JobRow, type Mint, type World } from '../../runtime/decision.ts';
import { apply } from '../../runtime/apply.ts';
import { add, mul } from '../../foundation/int.ts';
import { encode } from '../../foundation/canonical.ts';
import { same } from '../../foundation/compose.ts';
import { KernelError } from '../../foundation/error.ts';
import { uniformCounted, type RngState } from '../../foundation/rng.ts';
import { adjust, level, recoveryAdjustments, resourceRef } from '../resource.ts';
import { deathSequence } from '../death/sequence.ts';
import { living } from '../death/shared.ts';
import { fact, positionOf, standing } from '../position/shared.ts';
import { assigned } from '../fact.ts';
import { allyOf, npcRef, participantsPresent } from './shared.ts';
import { eligible, flight, next, packPlan } from './behavior.ts';
import { attack, playerFirst, prefix } from './round_attack.ts';
import { useMove } from './queued.ts';
import { happened, packRound, told } from './round_flow.ts';
import { successor } from './successor.ts';
import type { performed } from '../scripted_action/rule.ts';
import { suppressed } from '../population/shared.ts';
import { settled as crowSettled } from '../crow/behavior.ts';

export type CombatEvent = DomainEvent & {
  payload: Extract<DomainEvent['payload'], { type: 'attack_result' | 'entity_died' }>;
};
type MoveRun = Exclude<ReturnType<typeof performed>, { code: unknown }>;
type MoveStrike = NonNullable<Extract<ScriptedTarget, { kind: 'move' }>['strike']>;
export type Round = {
  ops: DeltaOp[];
  events: CombatEvent[];
  rng: RngState;
  draws: number;
  /** Raw draws the round may spend: eight, grown by each multi-swing opportunity (swings.ts). */
  budget: number;
  position: number;
  steps: { n: number };
  due_time: number;
  notes: Text[];
  /** Toolbox row 17: the player's opportunity this round was a shot; the foe's is skipped. */
  shot?: boolean;
  /** loka-kgd.200: a multi-swing attack's swing and hit counts, by its index in `events`. */
  volleys?: Record<number, { count: number; hits: number }>;
  /** The move this round used or dropped (queued.ts), told before the blows; `idle`: it took the player's turn. */
  move?: {
    events: MoveRun['events'];
    lines: readonly Text[];
    strike?: MoveStrike;
    idle: boolean;
  };
};

/** Current encounter occurrence only; an obsolete callback has no gameplay result. */
export function currentRound(world: World, job_id: JobId, job: JobRow) {
  const row = job.encounter_id && world.state.encounters?.[job.encounter_id];
  return row && row.status === 'open' && row.job_id === job_id ? row : undefined;
}

/** Diku rounds (loka-kgd.197): Attack's round 1, now, after its opening ops, on a job never scheduled. */
export function openingRound(
  world: World,
  opened: readonly DeltaOp[],
  command: Pick<Command, 'id'>,
  job_id: JobId,
  job: JobRow['job'],
  encounter_id: EncounterId,
  mint: Mint,
  steps: { n: number },
) {
  const now: JobRow = { job, due_time: world.state.clock, status: 'pending', encounter_id };
  return roundSequence(prefix(world, opened), command, job_id, now, mint, steps, true);
}

// size: allow 48, one due round checks suppression before existing attack and crow settlement delivery; an Attack opening (loka-kgd.197)
export function roundSequence(
  world: World,
  command: Pick<Command, 'id'>,
  job_id: JobId,
  job: JobRow,
  mint: Mint,
  steps = { n: 0 },
  opening = false,
) {
  const row = currentRound(world, job_id, job);
  if (!row) return accepted<never>(world, 'job_ran', [], []);
  const encounter_id = job.encounter_id!;
  const r: Round = {
    // an Attack's opening round (loka-kgd.197) runs on a job that was never scheduled
    ops: opening ? [] : [{ op: 'job.complete', writer_group: 0, job_id }],
    events: [],
    rng: world.state.rng,
    draws: 0,
    budget: 8,
    position: 0,
    steps,
    due_time: job.due_time,
    notes: [],
  };
  if (bodyOf(world, row.character_id) !== row.body_id || !same(npcRef(world, row.npc_id), job.job))
    throw new KernelError('precondition_failed');
  const close: DeltaOp = {
    op: 'encounter.close',
    writer_group: 0,
    encounter_id,
    job_id,
    ...(row.active_ids && { expected: row }),
  };
  const origin = world.state.created?.[row.npc_id]?.origin;
  if (
    origin?.kind === 'spawned' &&
    origin.role === 'hunter' &&
    suppressed(world, origin.by, job.due_time)
  )
    return accepted<never>(world, 'job_ran', [...r.ops, close], []);
  if (row.active_ids) return packRound(world, command, job, row, encounter_id, r, close, mint);
  ordinaryRound(world, command, job, row, encounter_id, r, close, mint);
  if (r.ops.some((op) => op.op === 'encounter.close'))
    r.ops.push(...crowSettled(prefix(world, r.ops, job.due_time), row.npc_id, mint));
  const narration = told(world, row, r);
  const timed = r.ops.map((op) => (op.op === 'resource.adjust' ? { ...op, at: job.due_time } : op));
  return accepted(world, 'job_ran', timed, happened(r), narration, r.rng);
}

function ordinaryRound(
  world: World,
  command: Pick<Command, 'id'>,
  job: JobRow,
  row: EncounterRow,
  encounter_id: EncounterId,
  r: Round,
  close: DeltaOp,
  mint: Mint,
) {
  if (!participantsPresent(world, row)) r.ops.push(close);
  else {
    useMove(world, command, mint, row, row.npc_id, r);
    const helper = allyOf(world, row);
    const order = playerFirst(world, row, r)
      ? [row.body_id, row.npc_id]
      : [row.npc_id, row.body_id];
    for (const attacker of helper ? [...order, helper] : order) {
      const at = prefix(world, r.ops, r.due_time);
      if (!participantsPresent(at, row) || at.state.encounters![encounter_id].status !== 'open')
        break;
      if (attacker === row.body_id && (r.move?.idle || !standing(at, row.character_id))) continue;
      if (attacker === row.npc_id && r.shot) continue;
      attack(at, command, mint, encounter_id, row, attacker, r, close);
    }
    const at = prefix(world, r.ops, r.due_time);
    if (at.state.encounters![encounter_id].status === 'open')
      r.ops.push(...successor(at, row, job, mint));
  }
}

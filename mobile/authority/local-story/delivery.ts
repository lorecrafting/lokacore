// Command delivery shared by player invocation and the narrow trusted elapsed entry (M1-A).
// Changed rows and receipts still commit through save; no timer, wall clock or new store.
import { encode, hash } from '../../../kernel/ts/src/foundation/canonical.ts';
import { elapsedCommandId } from '../../../kernel/ts/src/foundation/id_source.ts';
import type { Command, DecisionResult } from '../../../kernel/ts/src/contracts.gen.ts';
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import { stepElapsed } from '../../../kernel/ts/src/runtime/world.ts';
import type { Reply } from './authority.ts';
import { block, budget, drops, ids, save, scope, settle, type Story, type Trace } from './save.ts';
import type { Captured } from './commit.ts';
import { receipt, identityOf } from './store.ts';
import { ElapsedRecoveryError, changedRun, type Checkpoint } from './elapsed-store.ts';
import { onlyClock } from './receipt-history.ts';
import { catchUp, observe, traceCommand, type CommitState } from './trace.ts';

export type Elapsed = { expected_run_id: string; from: number; until: number; away?: true };
const ELAPSED_INTENT = 'loka-elapsed-intent-v1';

/** Run guard precedes receipts; matched-run replay precedes current-clock admission. */
export function elapsed(s: Story, evidence: Elapsed, checkpoint?: Checkpoint): Reply {
  if (fenced(s)) return { kind: 'pending' };
  if (evidence.expected_run_id !== s.meta.run_id) return { kind: 'stale_view' };
  if (s.elapsed) checkRun(s);
  const payload = {
    type: 'elapsed',
    actor_id: s.world.character,
    run_id: evidence.expected_run_id,
    from: evidence.from,
    until: evidence.until,
    ...(evidence.away && { away: true }),
  };
  const errors = validate('CommandPayload', payload);
  if (errors.length) return { kind: 'invalid', errors };
  const command_id = elapsedCommandId(
    s.meta.run_id,
    s.world.context,
    evidence.from,
    evidence.until,
  );
  const command = { id: command_id, world_context_id: s.world.context, payload } as Command;
  const digest = hash(command as never);
  let old: ReturnType<typeof receipt>;
  try {
    old = receipt(s.db, scope(s), command_id);
  } catch (e) {
    if (e instanceof SyntaxError) return { kind: 'conflict' };
    throw e;
  }
  if (old) {
    if (
      old.intent_digest_version !== ELAPSED_INTENT ||
      old.intent_digest !== digest ||
      validate('DecisionResult', old.response).length
    )
      return { kind: 'conflict' };
    return { kind: 'saved', replay: true, revision: old.revision, decision: old.response };
  }
  return commitElapsed(s, command, checkpoint ?? extended(s, evidence.until), !!checkpoint);
}

const extended = (s: Story, until: number) =>
  s.elapsed && { ...s.elapsed, target: Math.max(s.elapsed.target, until) };

/**
 * A driver tick that only moved the clock, as one receipt with this session's previous such tick
 * when that is still the newest receipt and ends where this one starts (save.md, Coalesced ticks).
 */
export function coalesced(idle: Story['idle'], tick: Command, d: DecisionResult) {
  if (!idle || !onlyClock(d) || tick.payload.type !== 'elapsed') return undefined;
  const prior = idle.command;
  if (
    prior.payload.type !== 'elapsed' ||
    prior.world_context_id !== tick.world_context_id ||
    prior.payload.run_id !== tick.payload.run_id ||
    prior.payload.until !== tick.payload.from ||
    idle.rng !== encode(d.rng as never)
  )
    return undefined;
  const { run_id, until } = tick.payload;
  const { from } = prior.payload;
  const command = {
    ...tick,
    id: elapsedCommandId(run_id, tick.world_context_id, from, until),
    payload: { ...tick.payload, from },
  } as Command;
  const ops = d.delta.ops.map((op) => ({ ...op, from }));
  const decision = { ...d, delta: { ...d.delta, ops } } as DecisionResult;
  return { command, decision, replaces: prior.id };
}

function commitElapsed(s: Story, tick: Command, checkpoint?: Checkpoint, driver = false): Reply {
  const next = stepElapsed(s.world, tick, s.revision + 1);
  const merged = driver ? coalesced(s.idle, tick, next.decision) : undefined;
  const { command, decision: d, replaces } = merged ?? { command: tick, decision: next.decision };
  const trace: Trace = (at, ...states) => traceAfter(s, command, d, at, states, replaces);
  if (d.kind === 'fault') {
    s.idle = undefined; // a fault closes the span, like every other thing between ticks
    trace(s.revision, 'unavailable');
    if (next.limit) observe(s.db, budget(s, command.id, next.limit));
    return { kind: 'fault', code: d.code };
  }
  if (d.kind === 'accepted' && d.effects.length) throw new Error('effect outbox not built');
  const dropped = drops(s, command.id, next); // before the save moves the revision
  const reply = save(
    s,
    next,
    trace,
    reached(s, d, s.revision + 1),
    {
      scope: scope(s),
      invocation_id: command.id,
      command_id: command.id,
      actor_id: s.world.character,
      intent_digest_version: ELAPSED_INTENT,
      intent_digest: hash(command as never),
      command: command as never,
      revision: d.kind === 'accepted' ? s.revision + 1 : s.revision,
      response: d as never,
    },
    d.kind === 'accepted' ? checkpoint : undefined,
    replaces,
  );
  if (reply.kind === 'saved') for (const record of dropped) observe(s.db, record);
  if (driver && onlyClock(d)) s.idle = { command, rng: encode(d.rng as never) };
  return reply;
}

export function checkRun(s: Story) {
  const changed = changedRun(identityOf(s.db), s.meta.run_id);
  if (changed) block(s, changed);
}

/** True while a fenced attempt's outcome is still unknown; otherwise settles it first. */
export function fenced(s: Story): boolean {
  if (s.blocked) throw s.blocked;
  try {
    if (s.fence) settle(s);
    return false;
  } catch (e) {
    if (e instanceof ElapsedRecoveryError) block(s, e);
    return true;
  }
}

/**
 * The pending reports of the story points an accepted decision reaches, its story_point_reached
 * events (23 §§3-5; 03 §26), each with its id allocated once here and committed with the
 * decision, its run, lineage, release and the run's binding. A receipt replay never comes here,
 * so it adds no second report. A report that is not a StoryPointReport (a bad host id) throws
 * before anything is stored.
 */
export function reached(s: Story, d: DecisionResult, observed_revision: number): Captured[] {
  if (d.kind !== 'accepted') return [];
  const { cartridge_id, cartridge_version, content_hash } = s.meta.pin;
  const release = { cartridge_id, cartridge_version, cartridge_hash: content_hash } as never;
  return d.events.flatMap(({ payload: p }) => {
    if (p.type !== 'story_point_reached') return [];
    const { lineage_id, run_id, binding } = s.meta;
    const m = { story_point: p.story_point.key, outcome: p.outcome };
    const report = { report_id: s.host.newId(), run_id, release, observed_revision, ...m };
    if (validate('StoryPointReport', report).length) throw new Error('not a StoryPointReport');
    return [{ lineage_id, binding, report: report as never }];
  });
}

/**
 * Traces a command after its commit. A trace that is behind catches up first (all but this
 * command), or this entry is skipped, so ordinals follow the commits (ADR-075 §4: the Commands by
 * ordinal replay); a skipped committed entry is caught up later from its receipt.
 */
export function traceAfter(
  s: Story,
  command: Command,
  d: DecisionResult,
  at: number,
  states: CommitState[],
  replaces?: string,
) {
  if (s.untraced) return;
  // An absorbed tick writes no trace of its own: the next catch-up swaps in the merged entry.
  if (replaces) {
    s.behind = true;
    if (states[0] === 'committed') return;
  }
  if (s.behind && (s.behind = !catchUp(s.db, ids(s), s.fresh.context, command.id))) return;
  const written = traceCommand(s.db, ids(s), command, d, at, states);
  if (!written && states.includes('committed')) s.behind = true;
}

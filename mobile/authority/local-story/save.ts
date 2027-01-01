// The local Story authority's in-memory story and the save of one NEW attempt (03 §§14-15):
// commit, then adopt, or fence an unknown COMMIT until the store settles it.
import type { Command, DecisionResult } from '../../../kernel/ts/src/contracts.gen.ts';
import type { World } from '../../../kernel/ts/src/runtime/decision.ts';
import type { Stepped } from '../../../kernel/ts/src/runtime/proposal_adopt.ts';
import type { Host, Release, Reply } from './authority.ts';
import { commit, type Captured } from './commit.ts';
import { CartridgeError, load, receipt, reconcile, identityOf } from './store.ts';
import type { Db, Meta, Receipt } from './store.ts';
import {
  ElapsedRecoveryError,
  changedRun,
  readElapsed,
  sameCheckpoint,
  type Checkpoint,
} from './elapsed-store.ts';
import type { CommitState, RunIds } from './trace.ts';

export type Trace = (at: number, ...states: CommitState[]) => void;
export type Story = {
  readonly db: Db;
  readonly releases: readonly [Release, ...Release[]];
  fresh: World; // the open save's release
  readonly host: Host;
  world: World;
  revision: number;
  meta: Meta; // undefined only on a corrupt save, until its new game is adopted
  // The fence of a new game whose COMMIT outcome is unknown, and its run.
  game?: { fence: () => undefined; run_id: string } | undefined;
  elapsed?: Checkpoint;
  // This process's newest receipt, when a clock-only driver tick: what the next tick may extend.
  idle?: { command: Command; rng: string } | undefined;
  corruptFile?: boolean; // actual SQLite corruption while opening, never an invented identity
  recoveryHeader?: { format: string; run_id?: string } | null;
  beforeWorld?: World;
  beforeToken?: string;
  blocked?: ElapsedRecoveryError;
  untraced?: true; // a fit's trial (fit.ts): what it does is never saved
  behind: boolean; // the trace misses a committed entry or its header; catch up before the next
  // Settles the attempt whose COMMIT outcome is unknown, throwing while it still is; no decision
  // runs until it has.
  fence?: (() => Receipt | undefined) | undefined;
};

/** Commits a NEW attempt's decision, then adopts it; the reply never claims an unknown save. */
// An unknown COMMIT is traced once settled, with its follow-up; a process that dies while fenced traces neither.
export function save(
  s: Story,
  next: { world: World; decision: DecisionResult },
  trace: Trace,
  reports: Captured[],
  r: Receipt,
  checkpoint?: Checkpoint,
  replaces?: string,
): Reply {
  s.idle = undefined;
  let committed: boolean;
  try {
    committed = commit(s.db, next.world, next.decision, r, reports, checkpoint, replaces);
  } catch (e) {
    if (e instanceof ElapsedRecoveryError) block(s, e);
    trace(r.revision, 'failed');
    throw e;
  }
  if (committed) {
    [s.world, s.revision] = [next.world, r.revision];
    if (checkpoint) s.elapsed = checkpoint;
    trace(r.revision, 'committed');
    return { kind: 'saved', replay: false, revision: r.revision, decision: r.response };
  }
  s.fence = () => {
    const got = reconciled(s, r, checkpoint);
    if (got) adopt(s);
    trace(r.revision, 'unknown', got ? 'committed' : 'failed');
    return got;
  };
  let settled: Receipt | undefined;
  try {
    settled = settle(s);
  } catch (e) {
    if (e instanceof ElapsedRecoveryError) block(s, e);
    return { kind: 'pending' };
  }
  if (!settled) throw new Error('COMMIT failed; nothing was saved');
  return { kind: 'saved', replay: false, revision: settled.revision, decision: settled.response };
}

function reconciled(s: Story, r: Receipt, checkpoint?: Checkpoint) {
  return reconcile(s.db, () => {
    if (s.elapsed) {
      const changed = changedRun(identityOf(s.db), s.meta.run_id);
      if (changed) throw changed;
    }
    const got = receipt(s.db, r.scope, r.invocation_id);
    if (s.elapsed) {
      const row = readElapsed(s.db, s.meta.run_id, s.world.state.clock);
      if (!row || !sameCheckpoint(row, got ? (checkpoint ?? s.elapsed) : s.elapsed))
        throw new ElapsedRecoveryError(
          'save_corrupt',
          'unexpected elapsed checkpoint; recovery required',
        );
    }
    return got;
  });
}

/** The fenced attempt's receipt once settled from the store, undefined if not committed. */
export function settle(s: Story): Receipt | undefined {
  const r = s.fence!(); // throws while still unknown
  s.fence = undefined;
  return r;
}

/** Memory takes the saved head, identity and world, after a commit it did not write itself. */
export function adopt(s: Story) {
  const noSave = () => {
    throw new Error('no save');
  };
  let saved;
  let why: string | undefined;
  try {
    saved = load(s.db, s.fresh, noSave, s.host.dev);
  } catch (e) {
    if (!(e instanceof CartridgeError)) throw e; // only the open names a dev cartridge_error
    why = e.message; // its cause, which a failed Start over shows (session.ts startOver)
  }
  if (!saved) throw new ElapsedRecoveryError('save_corrupt', why ?? 'save corrupt');
  Object.assign(s, saved);
}

// The run is in it, so an old run's token is never current again after newGame.
export const token = (s: Story) => `view:${s.meta.run_id}:${s.revision}`;
export const stale = (s: Story, view?: string) => !!view?.startsWith('view:') && view !== token(s);
export const scope = (s: Story) => `story/${s.meta.lineage_id}/${s.world.character}`;
export const ids = (s: Story): RunIds => ({
  content_hash: s.meta.pin.content_hash,
  kernel_version: s.host.kernel_version,
  seed: s.meta.seed as number[],
  run_id: s.meta.run_id,
});

/** A budget fault's evaluation.budget_exceeded (04 §5.4): the run's ids, its command and revision. */
export const budget = (s: Story, command_id: string, limit: string) => ({
  format: 'loka-obs-v1',
  event: 'evaluation.budget_exceeded',
  store: 'diagnostics',
  ids: { ...ids(s), command_id, revision: s.revision },
  data: { limit },
});

/** Each reaction to a due job that `next` took back so that time goes on (docs/system/protocol.md,
 * Budgets): its evaluation.delivery_dropped, on the revision `command_id` was decided against.
 */
export const drops = (s: Story, command_id: string, next: Stepped) =>
  (next.dropped ?? []).map((data) => ({
    ...budget(s, command_id, ''),
    event: 'evaluation.delivery_dropped',
    data,
  }));

export function block(s: Story, e: ElapsedRecoveryError): never {
  s.blocked = e;
  s.fence = undefined;
  throw e;
}

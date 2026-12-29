// A fixed-horizon host driver; lifecycle timers belong to the app/session consumer.
import type { ElapsedStatus } from '../../packages/game-view/session.ts';
import { elapsed, fenced, checkRun } from './delivery.ts';
import {
  accounted,
  ElapsedRecoveryError,
  changedRun,
  sameCheckpoint,
  readElapsed,
  elapsedRows,
  type Checkpoint,
  natural,
} from './elapsed-store.ts';
import { needsAncestry } from '../../../kernel/ts/src/commands/actions.ts';
import { awayCapMs } from '../../../kernel/ts/src/mechanics/calendar.ts';
import { CLOCK_JOB } from '../../../kernel/ts/src/mechanics/schedule/daily.ts';
import { closed } from '../../../kernel/ts/src/mechanics/ending.ts';
import { wakeDue } from '../../../kernel/ts/src/mechanics/death/job.ts';
import { folds } from '../../../kernel/ts/src/mechanics/status/job.ts';
import type { JobId } from '../../../kernel/ts/src/contracts.gen.ts';
import { adopt, type Story } from './save.ts';
import { identityOf, persistElapsed, reconcile, transaction } from './store.ts';

export type Clocks = { wall: () => number; monotonic: () => number };
export type Pulse = 'active' | 'resume' | 'pause' | 'drain';
const READY = { kind: 'ready' } as const;

/** Only a closed transaction's exact prior/next durable witnesses confirm administration. */
function metadata(s: Story, row: Checkpoint): ElapsedStatus {
  if (fenced(s)) return { kind: 'pending' };
  if (sameCheckpoint(s.elapsed, row)) return READY;
  const prior = s.elapsed,
    format = s.meta.format;
  const committed = transaction(s.db, () => {
    persistElapsed(s.db, row);
    s.db.runSync('UPDATE save SET format = ? WHERE run_id = ?', 'loka-save-v2', row.run_id);
  });
  if (committed) {
    s.elapsed = row;
    s.meta = { ...s.meta, format: 'loka-save-v2' };
    return READY;
  }
  s.fence = () =>
    reconcile(s.db, () => {
      const meta = identityOf(s.db);
      const changed = changedRun(meta, row.run_id);
      if (changed) throw changed;
      const got = readElapsed(s.db, row.run_id, s.world.state.clock);
      if (meta!.format === 'loka-save-v2' && sameCheckpoint(got, row)) adopt(s);
      else if (
        meta!.format !== format ||
        !sameCheckpoint(got, prior) ||
        (!prior && elapsedRows(s.db).length)
      )
        throw new ElapsedRecoveryError(
          'save_corrupt',
          'unexpected elapsed checkpoint; recovery required',
        );
      return undefined;
    });
  if (fenced(s)) return { kind: 'pending' };
  if (!sameCheckpoint(s.elapsed, row)) throw new Error('COMMIT failed; elapsed was not saved');
  return READY;
}

/** Catch-up cannot settle this save on any retry, unlike a storage failure, which may clear. */
export class CatchUpRefusedError extends Error {}

function boundary(s: Story, target: number): number {
  let until = target;
  for (const [id, job] of Object.entries(s.world.state.jobs ?? {})) {
    if (job.status !== 'pending') continue;
    if (job.due_time <= s.world.state.clock)
      throw new CatchUpRefusedError('already-due job; recovery required');
    // The calendar job (toolbox row W25) runs in whichever step passes it, once: never a stop.
    // Nor is a saturated tick the kernel will fold (mechanics.md, W8 Catch-up).
    if (job.job.kind !== CLOCK_JOB && !folds(s.world, id as JobId, job))
      until = Math.min(until, job.due_time);
  }
  return until;
}

export class ClockDriver {
  private baseline?: number;
  private resumeNeeded = false;
  private away = true; // the time still owed was, in part, spent away; a checkpoint opened with a debt owes it from before
  private run: string;
  lain = 0; // steps that began or ended with the player lying dead
  private status: ElapsedStatus = READY;
  private candidate?: { row: Checkpoint; mono: number; pause: boolean };
  private s: Story;
  private clocks: Clocks;
  private changed: (status: ElapsedStatus) => void;
  constructor(s: Story, clocks: Clocks, changed: (status: ElapsedStatus) => void) {
    this.run = s.meta.run_id;
    this.s = s;
    this.clocks = clocks;
    this.changed = changed;
  }
  private confirmed() {
    if (this.candidate && sameCheckpoint(this.s.elapsed, this.candidate.row)) {
      this.baseline = this.candidate.pause ? undefined : this.candidate.mono;
      this.candidate = undefined;
    }
  }
  private capture(mode: Exclude<Pulse, 'drain'>) {
    if (this.run !== this.s.meta.run_id) {
      this.run = this.s.meta.run_id;
      this.candidate = undefined;
      this.baseline = undefined;
    }
    if (this.candidate) return;
    const wall = this.clocks.wall(),
      mono = Math.floor(this.clocks.monotonic());
    if (![wall, mono].every(natural)) throw new Error('invalid elapsed clock evidence');
    const old = this.s.elapsed ?? {
      run_id: this.s.meta.run_id,
      wall_ms: wall,
      target: this.s.world.state.clock,
      remainder: 0,
    };
    const resumed = this.resumeNeeded || mode === 'resume';
    // World time starts at D11 selection: before it a capture only re-anchors, crediting nothing.
    const rate = this.s.world.cartridge.manifest.time_policy!.rate;
    // Time away: debt never exceeds the away cap, the rest is skipped (save.md). A session stays exact.
    const owed = Math.ceil((Math.max(0, old.target - this.s.world.state.clock) * 1000) / rate);
    const away = () =>
      Math.min(
        Math.max(0, wall - old.wall_ms),
        Math.max(0, awayCapMs(this.s.world.cartridge) - owed),
      );
    const live = !resumed && this.baseline !== undefined;
    this.away = !live || (this.away && owed > 0);
    const d =
      !this.s.elapsed ||
      needsAncestry(this.s.world, this.s.world.character) ||
      closed(this.s.world, this.s.world.character)
        ? 0
        : live
          ? mono - this.baseline!
          : away();
    this.candidate = { row: accounted(old, d, rate, wall), mono, pause: mode === 'pause' };
    if (resumed) this.resumeNeeded = false;
  }
  private advance(from: Checkpoint): ElapsedStatus {
    const until = boundary(this.s, this.target());
    const lying = wakeDue(this.s.world) !== undefined;
    if (lying) this.lain++; // before the reply, which may not tell whether the step was saved
    // A dead player's hours are owed by the wake job, not the row: it only keeps up with the clock,
    // so an absence that starts mid-wait overlaps the rest of it (save.md, Waking later).
    const row = until > from.target ? { ...from, target: until } : from;
    if (this.candidate) this.candidate.row = row; // confirmed() compares it
    const reply = elapsed(
      this.s,
      {
        expected_run_id: row.run_id,
        from: this.s.world.state.clock,
        until,
        // Nobody attacks a player who lies dead, as nobody attacks one who is away.
        ...((this.away || lying) && { away: true }),
      },
      row,
    );
    if (reply.kind === 'pending') return { kind: 'pending' };
    if (reply.kind === 'fault') return { kind: 'fault', code: reply.code }; // debt retained
    if (reply.kind !== 'saved')
      throw new CatchUpRefusedError(`elapsed delivery refused: ${reply.kind}`);
    const decision =
      reply.decision as unknown as import('../../../kernel/ts/src/contracts.gen.ts').DecisionResult;
    if (decision.kind === 'fault') return { kind: 'fault', code: decision.code };
    if (decision.kind === 'rejected') return { kind: 'fault', code: decision.error.code };
    if (wakeDue(this.s.world) !== undefined) this.lain++;
    this.confirmed();
    this.changed(this.s.world.state.clock < this.target() ? { kind: 'catching_up' } : READY);
    return READY;
  }
  private drain(): ElapsedStatus {
    if (fenced(this.s)) return { kind: 'pending' };
    this.confirmed();
    for (let n = 0; n < 16; n++) {
      const row = this.candidate?.row ?? this.s.elapsed;
      if (!row) return READY;
      if (this.s.world.state.clock >= this.target()) {
        const status = this.candidate ? metadata(this.s, row) : READY;
        this.confirmed();
        if (this.candidate) this.changed(status);
        return status;
      }
      const status = this.advance(row);
      if (status.kind !== 'ready') return status;
    }
    return this.s.world.state.clock < this.target() ? { kind: 'catching_up' } : READY;
  }
  check(expected: string) {
    if (fenced(this.s)) return false;
    if (expected !== this.s.meta.run_id) return false;
    checkRun(this.s);
    return true;
  }
  requestResume(expected: string) {
    if (expected === this.s.meta.run_id) this.resumeNeeded = true;
  }
  pulse(mode: Pulse, expected: string): ElapsedStatus {
    const retained = !!this.candidate;
    if (mode === 'resume') this.requestResume(expected);
    if (expected !== this.s.meta.run_id) return { kind: 'replaced' };
    if (!this.check(expected)) return { kind: 'pending' };
    this.confirmed();
    if (
      !retained &&
      mode !== 'drain' &&
      (mode !== 'active' || !(this.s.elapsed && this.target() > this.s.world.state.clock))
    )
      this.capture(mode);
    return (this.status = this.drain());
  }
  reserve(expected: string): { status: ElapsedStatus; target?: number } {
    if (expected !== this.s.meta.run_id) return { status: { kind: 'replaced' } };
    if (!this.check(expected)) return { status: { kind: 'pending' } };
    this.confirmed();
    // Prerequisite work gets this turn's budget; a new invocation must capture its own horizon later.
    if (this.candidate || this.target() > this.s.world.state.clock)
      return { status: (this.status = this.drain()) };
    this.capture('active');
    const target = this.target();
    return { status: (this.status = this.drain()), target };
  }
  state(): ElapsedStatus {
    if (this.s.blocked)
      return this.s.blocked.kind === 'stale_view'
        ? { kind: 'replaced' }
        : { kind: 'error', reason: 'save_corrupt', message: this.s.blocked.message };
    if (this.s.fence) return { kind: 'pending' };
    if (this.status.kind === 'fault') return this.status;
    return this.target() > this.s.world.state.clock ? { kind: 'catching_up' } : READY;
  }
  target() {
    const row = this.candidate?.row ?? this.s.elapsed;
    return Math.max(row?.target ?? this.s.world.state.clock, wakeDue(this.s.world) ?? 0);
  }
}

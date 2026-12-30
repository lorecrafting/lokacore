// What each job due as time advances spends of the budgets, apart from the root's and the others'
// (docs/system/protocol.md, Budgets): a big world has many jobs due together, not one runaway rule.
import type { DeltaOp, DomainEvent, ErrorCode, JobId, Text } from '../contracts.gen.ts';
import { encode } from '../foundation/canonical.ts';
import { counts, over, type Limit, type Spent } from '../foundation/compose.ts';
import { utf8 } from '../foundation/sha256.ts';
import type { Steps } from './decision.ts';

export type Sum = Spent & { events: number; output_bytes: number };
export const NOTHING: Sum = { operations: 0, created_jobs: 0, events: 0, output_bytes: 0 };

/** How much of the proposal is charged, what every due job has spent, and what the rule now answering has
 * (unset for a job's own work, which is judged piece by piece). */
export type Meter = { ops: number; events: number; lines: number; jobs: Sum; rule?: Sum };

/** A due job's reaction that was taken back so that time goes on: a side value, as `limit` is. */
export type Dropped = {
  job_id: JobId;
  due_time: number;
  rule: string;
  code: ErrorCode;
  limit?: Limit;
};

type Charged = {
  ops: readonly DeltaOp[];
  events: readonly DomainEvent[];
  narration: readonly Text[];
  steps: Steps;
  deliveries: number;
};

/** The meter with all the proposal holds charged. */
export const metered = (p: Charged, jobs: Sum): Meter => ({
  ops: p.ops.length,
  events: p.events.length,
  lines: p.narration.length,
  jobs,
});

/** The meter once the piece added since the last charge (a job's own work or one delivery) is charged, and the
 * limit passed by that piece or, with it, by its rule; `query_steps` and `deliveries` are the job's or the
 * rule's so far. */
export function charge(p: Charged, m: Meter): { meter: Meter; limit: Limit | undefined } {
  const [ops, events, lines] = [
    p.ops.slice(m.ops),
    p.events.slice(m.events),
    p.narration.slice(m.lines),
  ];
  const piece = {
    ...counts({ clock: 0 }, ops),
    events: events.length,
    output_bytes: utf8(encode([ops, events, lines] as never)).length,
  };
  const meter = metered(p, plus(m.jobs, piece));
  const read = { query_steps: p.steps.n, deliveries: p.deliveries };
  if (!m.rule) return { meter, limit: over({ ...piece, ...read }) };
  const rule = plus(m.rule, piece);
  // While as many due jobs have finished as were added, a rule's new ones only take their place.
  const created_jobs = meter.jobs.created_jobs > 0 ? rule.created_jobs : 0;
  return { meter: { ...meter, rule }, limit: over({ ...rule, ...read, created_jobs }) };
}

const plus = (a: Sum, b: Sum): Sum => ({
  operations: a.operations + b.operations,
  created_jobs: a.created_jobs + b.created_jobs,
  events: a.events + b.events,
  output_bytes: a.output_bytes + b.output_bytes,
});

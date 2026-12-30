// What each job due as time advances spends of the budgets, apart from the root's and the others'
// (docs/system/protocol.md, Budgets): a big world has many jobs due together, not one runaway rule.
import type { DeltaOp, DomainEvent, ErrorCode, JobId, Text } from '../contracts.gen.ts';
import { encode } from '../foundation/canonical.ts';
import { counts, over, type Limit, type Spent } from '../foundation/compose.ts';
import { utf8 } from '../foundation/sha256.ts';
import type { Steps } from './decision.ts';

type Sum = Spent & { events: number; output_bytes: number };
export const NOTHING: Sum = { operations: 0, created_jobs: 0, events: 0, output_bytes: 0 };

/** How much of the proposal is charged, and what every due job has spent. */
export type Meter = { ops: number; events: number; lines: number; jobs: Sum };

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

/** The meter once the piece added since the last charge (a job's own work or one delivery) is charged,
 * and the limit that piece passed; `query_steps` and `deliveries` are the job's so far. */
export function charge(p: Charged, m: Meter): { meter: Meter; limit: Limit | undefined } {
  const [ops, events, lines] = [
    p.ops.slice(m.ops),
    p.events.slice(m.events),
    p.narration.slice(m.lines),
  ];
  const { operations, created_jobs } = counts({ clock: 0 }, ops);
  const piece = {
    operations,
    created_jobs,
    events: events.length,
    output_bytes: utf8(encode([ops, events, lines] as never)).length,
  };
  const jobs = {
    operations: m.jobs.operations + operations,
    created_jobs: m.jobs.created_jobs + piece.created_jobs,
    events: m.jobs.events + piece.events,
    output_bytes: m.jobs.output_bytes + piece.output_bytes,
  };
  const limit = over({ ...piece, query_steps: p.steps.n, deliveries: p.deliveries });
  return { meter: metered(p, jobs), limit };
}

// A due job's delivery that faults is taken back alone, so time goes on (docs/system/protocol.md, Budgets).
import type { JobId } from '../contracts.gen.ts';
import { KernelError } from '../foundation/error.ts';
import type { P } from './proposal.ts';
import type { Admitted } from './proposal_admit.ts';

const UNEVALUATED = { kind: 'fault', code: 'evaluator_error' } as Admitted;

export type Ran = readonly [job_id: string, due_time: number];

/** One delivery of due job `job_id`'s events, `answer`, to `rule`. The tick would fault on it again for good, so
 * one that passes a limit or cannot be evaluated is taken back whole and noted. Any other fault is returned.
 */
export function spared(
  p: P,
  [job_id, due_time]: Ran,
  rule: string,
  answer: () => Admitted | undefined,
): Admitted | undefined {
  const [kept, steps] = [copied(p), p.steps.n];
  p.own = {}; // so `kept.at` is not written into
  const failed = attempted(p, answer);
  const code = failed?.kind === 'fault' ? failed.code : undefined;
  if (code !== 'budget_exceeded' && code !== 'evaluator_error') {
    const { jobs, containers } = kept.own; // still this proposal's, where the delivery wrote none
    p.own = { jobs: p.own.jobs ?? jobs, containers: p.own.containers ?? containers };
    return failed;
  }
  const { limit } = p;
  Object.assign(p, kept); // `limit` too: unset, for the job's own work passed
  p.steps.n = steps;
  const same = p.dropped.filter((d) => d.job_id === job_id && d.due_time === due_time);
  if (same.some((d) => d.rule === rule && d.code === code && d.limit === limit)) return;
  p.dropped.push({ job_id: job_id as JobId, due_time, rule, code, ...(limit && { limit }) });
}

/** Whether the run has passed `deliveries`: every delivery it has left would be dropped the same way. */
export function full(p: P, [job_id, due_time]: Ran): boolean {
  const last = p.dropped.at(-1);
  return last?.limit === 'deliveries' && last.job_id === job_id && last.due_time === due_time;
}

function attempted(p: P, answer: () => Admitted | undefined): Admitted | undefined {
  try {
    return answer();
  } catch (e) {
    if (!(e instanceof KernelError)) throw e;
    return UNEVALUATED;
  }
}

// `p` as it stands, with its own copy of what a delivery adds to.
const copied = (p: P): P => ({
  ...p,
  ops: [...p.ops],
  events: [...p.events],
  queue: [...p.queue],
  narration: [...p.narration],
  holders: new Map(p.holders),
  levelAt: p.levelAt,
  wokeAt: p.wokeAt,
});

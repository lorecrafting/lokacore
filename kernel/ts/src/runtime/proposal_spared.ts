// A due job's delivery that faults is taken back alone, so time goes on (docs/system/protocol.md, Budgets).
import type { JobId } from '../contracts.gen.ts';
import { KernelError } from '../foundation/error.ts';
import type { P } from './proposal.ts';
import type { Admitted } from './proposal_admit.ts';
import { NOTHING, type Sum } from './proposal_spent.ts';

const UNEVALUATED = { kind: 'fault', code: 'evaluator_error' } as Admitted;

export type Ran = readonly [job_id: string, due_time: number];

/** What one rule's answers to the jobs due at one instant have spent, and whether one of them was dropped. */
export type Share = { spent: Sum; steps: number; deliveries: number; dropped?: boolean };

const ARITHMETIC = ['integer_overflow', 'division_by_zero']; // the two codes an author's numbers can throw

/** One delivery of due job `job_id`'s events, `answer`, to `rule`. The tick would fault on it again for good, so one
 * that passes a limit, counted with the rule's others at this instant, or whose arithmetic fails is taken back whole
 * and noted, and the rule is not tried again at this instant. Any other fault is returned.
 */
export function spared(
  p: P,
  [job_id, due_time]: Ran,
  rule: string,
  answer: () => Admitted | undefined,
): Admitted | undefined {
  const share = p.rules.get(rule) ?? { spent: NOTHING, steps: 0, deliveries: 0 };
  if (share.dropped) return;
  const [kept, steps, deliveries] = [copied(p), p.steps.n, p.deliveries];
  p.own = {}; // so `kept.at` is not written into
  [p.steps.n, p.deliveries] = [share.steps, share.deliveries];
  p.meter = { ...p.meter, rule: share.spent };
  const failed = attempted(p, answer);
  const code = failed?.kind === 'fault' ? failed.code : undefined;
  if (code !== 'budget_exceeded' && code !== 'evaluator_error') {
    const { rule: spent = NOTHING, ...meter } = p.meter;
    p.rules.set(rule, { spent, steps: p.steps.n, deliveries: p.deliveries });
    [p.steps.n, p.deliveries, p.meter] = [steps, deliveries, meter];
    const { jobs, containers } = kept.own; // still this proposal's, where the delivery wrote none
    p.own = { jobs: p.own.jobs ?? jobs, containers: p.own.containers ?? containers };
    return failed;
  }
  const { limit } = p;
  Object.assign(p, kept); // `limit` too: unset, for the job's own work passed
  p.steps.n = steps;
  p.rules.set(rule, { ...share, dropped: true });
  p.dropped.push({ job_id: job_id as JobId, due_time, rule, code, ...(limit && { limit }) });
}

function attempted(p: P, answer: () => Admitted | undefined): Admitted | undefined {
  try {
    return answer();
  } catch (e) {
    if (!(e instanceof KernelError) || !ARITHMETIC.includes(e.code)) throw e;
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

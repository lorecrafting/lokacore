import { encode } from '../foundation/canonical.ts';
import { apply, base } from './apply.ts';
import { counts, over, target, type Limit } from '../foundation/compose.ts';
import type { DecisionResult, DeltaOp } from '../contracts.gen.ts';
import type { Mint, State, Steps, World } from './decision.ts';
import { typedFact } from '../mechanics/fact_typed.ts';
import { utf8 } from '../foundation/sha256.ts';
import { recoveryFault } from '../mechanics/resource.ts';
import { propose, BUDGET, type Actor } from './proposal.ts';
import type { Admitted } from './proposal_admit.ts';
import { NOTHING, type Dropped } from './proposal_spent.ts';
export type Stepped = {
  decision: DecisionResult;
  world: World;
  limit?: Limit;
  dropped?: Dropped[];
};
type Assign = Extract<DeltaOp, { op: 'fact.assign' }>;
/** Compose one admitted proposal atomically. Validate typed facts, whole-proposal budgets,
 * recovery metadata and choice revision stamps before adopting state and hydrated maps.
 * A fault discards every change, including the proposal-local RNG.
 */
export function adopt(
  world: World,
  decision: Admitted,
  command: Actor,
  mint: Mint,
  revision: number,
  steps: Steps = { n: 0 },
): Stepped {
  const proposed = propose(world, decision, command, mint, steps);
  const { decision: out, limit, jobs = NOTHING, dropped } = proposed;
  if (out.kind !== 'accepted') return faulted(out, world, limit);
  const assigns = out.delta.ops.filter((o) => o.op === 'fact.assign') as Assign[];
  const bad = assigns.find((o) => !typedFact(world, o, o.value));
  if (bad)
    return { decision: { kind: 'fault', code: 'precondition_failed', target: target(bad) }, world };
  // Every limit of the whole proposal in one call, so a tie names the first in 04 §5.4 order. What
  // each due job spent was judged on its own (proposal_spent.ts).
  const spent = over({
    ...counts(base(world), out.delta.ops, jobs),
    query_steps: steps.n,
    events: out.events.length - jobs.events,
    output_bytes: utf8(encode(out as never)).length - jobs.output_bytes,
  });
  if (spent) return faulted(BUDGET, world, spent);
  const applied = apply(world, out.delta.ops, true, {}, jobs);
  if ('fault' in applied) return faulted(applied.fault, world, applied.limit);
  const resource = recoveryFault({ ...world, state: applied.state }, out.delta.ops);
  if (resource)
    return { decision: { kind: 'fault', code: 'precondition_failed', target: resource }, world };
  const settled = unfinished(applied.state, out.delta.ops);
  let choices = settled.choices;
  for (const o of out.delta.ops)
    if (o.op === 'choice.open') {
      const row = { ...choices![o.continuation_id]!, opened_revision: revision };
      choices = { ...choices, [o.continuation_id]: row };
    }
  const state = { ...settled, ...(choices && { choices }), rng: out.rng } as World['state'];
  return { decision: out, world: { ...applied.world, state }, ...(dropped?.length && { dropped }) };
}

/** The jobs `ops` complete or cancel. */
export const finishedJobs = (ops: readonly DeltaOp[]) =>
  ops.flatMap((o) => (o.op === 'job.complete' || o.op === 'job.cancel' ? [o.job_id] : []));

/** The state without the jobs `ops` finish: no later decision reads one (docs/system/protocol.md, Composition).
 * Not in `apply`, whose callers read a finished job while its own decision is still being made. */
function unfinished(state: State, ops: readonly DeltaOp[]): State {
  const done = finishedJobs(ops);
  if (!done.length) return state; // mutate-skip: only saves the copy
  const { jobs, ...rest } = state;
  const left = { ...jobs };
  for (const id of done) delete left[id];
  return Object.keys(left).length ? { ...rest, jobs: left } : rest;
}

const faulted = (decision: DecisionResult, world: World, limit?: Limit): Stepped => ({
  decision,
  world,
  ...(limit && { limit }),
});

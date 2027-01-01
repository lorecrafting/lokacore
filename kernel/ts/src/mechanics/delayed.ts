// Row FD1 (docs/system/mechanics.md, delayed reactions): a delayed rule at its own time.
import type { CharacterId, CommandId, DomainEvent, JobId, ReactionRule } from '../contracts.gen.ts';
import { accepted, refString, type JobRow, type Mint, type World } from '../runtime/decision.ts';

export type Late = { rule: ReactionRule; actor_id: CharacterId };

/** The run of a reaction job only completes it; `lateRule` queues its rule. */
export const runDelayed = (world: World, job_id: JobId) =>
  accepted<never>(world, 'job_ran', [{ op: 'job.complete', writer_group: 0, job_id }], []); // mutate-skip: the drain sets the group

/** What the run `id` of a reaction job queues: its rule for the stored actor at the due time, as a delivery whose event
 * has no subject; nothing for another job, or for a rule gone from the cartridge. The job is completed by then, and a
 * fault takes back only the rule's own writes, as any rule's answer to a due job (runtime/proposal_spared.ts).
 */
export function lateRule(world: World, id: CommandId, row: JobRow, mint: Mint) {
  const rule = row.job.kind === 'reaction' && world.cartridge.reactions?.[refString(row.job)];
  if (!rule) return [];
  // A stand-in cause: no subject field (custom_event names none), the job's time, no death after it.
  const stand = { id, logical_time: row.due_time, position: Infinity };
  const cause = { ...stand, payload: { type: 'custom_event' } } as unknown as DomainEvent;
  return [{ cause, depth: -1, mint, earns: [], late: { rule, actor_id: row.actor_id! } }];
}

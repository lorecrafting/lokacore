// Toolbox row W24 load check (docs/system/save.md, Quest deadline recovery): a job row with a quest
// instance names a quest with a deadline, the save's character and, while its instance row exists, that
// instance's quest and actor. A generic deadline's instance may be gone (retired); a legacy one's, with a
// `fact`, may not, and its job is due at the authored time: the kernel faults at every later tick on either.
import { refString, type JobRow, type World } from '../../../kernel/ts/src/runtime/decision.ts';

export function foreignDeadlineJob(world: World, job: JobRow) {
  const deadline = world.cartridge.quests?.[refString(job.job)]?.deadline;
  if (!deadline || job.actor_id !== world.character) return true;
  const q = world.state.quests?.[job.quest_instance_id!];
  if (!q) return !!deadline.fact;
  return (
    refString(q.quest) !== refString(job.job) ||
    q.scope.kind !== 'player' ||
    q.scope.character_id !== job.actor_id ||
    (!!deadline.fact && job.due_time !== deadline.at)
  );
}

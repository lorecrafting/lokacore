# PM decision: no fault of a rule stops time (2026-12-31)

**Found** by reading and by random play with every kind of step planted on every kind of event (`loka-biqt2`, `loka-urh0g`,
`loka-nvfrv`): a rule that answers a due job and faults made the whole tick fault. The clock stayed put, the job came due
again, and time stood still for good in that save. The [record of 2026-12-29](pm-decision-each-due-job-its-own-budget-2026-12-29.md)
dropped such an answer only for a passed limit or an overflow, and kept every other fault as one that must be seen. A
player saw only a world that never moves again.

**So** when time advances:

- Any fault of a rule's answer to a due job drops that answer whole, with its record `evaluation.delivery_dropped`: a quest
  finished before its goal is met, a pack's bell rung with no player there, and an error of the engine too. The job's own work, other
  rules' answers and what the rule wrote earlier at that instant stay.
- It is still seen, by those who can mend it: the simulator and the test helpers of the kernel and the phone's host fail on
  every drop a test does not expect. Checks tells an author beforehand of two: a quest that a rule on an hour, on a status that
  ticks or ends, or on a death finishes without asking whether the goal is met; and a pack's bell rung by any rule, as only the
  player's own action can ring it.
- A round of a fight is a due job, but for the first of `combat.initiative`, which is part of the Attack. So the answer to
  a death is dropped like one to an hour, after the player's own kill too.
- A delayed rule (`after`) is the same: its job completes, and then the rule answers it. So a limit it passes, which stopped
  time before, and a fault, which left no record, are dropped and recorded. Its two runs at one instant are judged apart, as
  they were.
- A press of the player still refuses whole, and says why.
- The engine's own jobs are mended where they faulted, not guarded: a wage and an hourly rule on one purse in one long wait;
  a status that takes hp from a person who has none; a deer a rule put outside its area, which now stays put instead of
  fleeing by a way that is not its own; a deer that flees twice in one wait.

**No last guard.** A job whose own engine work faults still stops the advance. The other way is to skip or finish that job.
But a save that stands still wrote nothing, and goes on by itself with the next version that mends the cause. A routine
that a guard ended (a person's day, a restock, a wage) never comes back, and nothing tells the player.

**The cost of dropping a rule's answer.** An answer that comes once, such as a kill's or a delayed rule's, is lost for good when an
error of the engine drops it. A save that stood still could have gone on with it once the cause was mended.

**What can still stop time:**
- Too many waiting jobs (`pending_jobs`), judged only on the finished proposal, as the older record says.
- A fault in a job's own engine work or in what the engine adds to its events (a death's credit, a quest's earned exit, a
  crow's answer). None is known: about 76,000 random plays found none after this change, against several hundred before.
- A fault in the steps after the jobs: an attacker met on arrival, an escort who parts. They belong to no job, so they refuse
  the whole wait. None is known.
- A write that only the last check of the whole proposal refuses, such as a fact put out of its range. The compiler
  refuses such a rule, so only a cartridge it did not make can hold one.

**Two rules are two answers.** If one rule pays and another finishes the quest, the second can be dropped and the first
stays, and pays again the next hour. The author puts both steps in one rule ([steps](../system/cartridge.md#when-a-rule-cannot-do-its-step)).

**Replaces**, in the record of 2026-12-29: the point that no other fault than an overflow is dropped, and under "What can
still stop time" the points on a delayed rule and on any other fault of a rule's answer. The budgets themselves stay.

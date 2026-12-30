# PM decision: each due job has its own budget (2026-12-29)

**Found** by the engine audit (finding 2, `loka-tf2yw.21`): the [composition profile](../spec/conformance/composition-profile.json)
gives a decision "one shared aggregate budget", and one clock tick is one decision over every job due at that
instant. So 500 hourly restocks of 7 items passed `operations`, and 65 `clock_hour` rules with an `after` passed
`created_jobs`. The tick faulted, stayed due and faulted again: time stopped for good.

**So** when time advances (a tick, a wait, coming back), each due job is judged on its own, an exception to that
shared budget ([Budgets](../system/protocol.md#budgets) says which limit counts what). A budget is there to stop a
runaway rule; a sum over unrelated jobs punishes a big world instead.

- A rule's answer to a due job (one delivery) that faults `budget_exceeded` or `evaluator_error` is dropped and
  recorded (`evaluation.delivery_dropped`, a new observation event: none could carry job, rule and code). The job's
  own work, its other deliveries and its next run stay. The tick would only fault on it again.
- No number changes, and a press's own limits do not: one press still adds at most 64 jobs.
- `pending_jobs` and `due_jobs_per_advance` stay whole, so the compiler still refuses more than 1,024 starting
  timers ([Timers](../system/cartridge.md#timers)).
- Which limit a fault names can differ from before when two are passed at once: `pending_jobs` is now judged
  once, at the end, not after each job.
- No saved shape changes and `kernel_api` stays: a faulted tick wrote nothing, so a stuck save goes on.

**Known limit:** no total bounds an instant. 1,024 jobs may each write 4,096 rows, so only the world's size bounds
it. The largest honest instant measured, 1,023 restocks of 7 items each, takes 0.8 s to decide and commit and 1.1 to
1.4 s to reopen on an M1 Mac, and about 3 to 5 times that on a phone (a guess, not measured). Rules that run away now
cost time where they used to stop it: on that Mac a rule that answers its own event with 16 more takes 12 s an
instant, and 90 hourly rules whose 90 reactions each write 5 rows take 11 s. A rule that passes a limit is tried again
on each later event of the job: 64 tries of 4,097 writes take 3 s, so 4,000 would take minutes.

**What can still stop time:**
- A job whose own handler faults, and a fault found only when the whole proposal is composed. Handlers are engine code
  with tests, and no world is known to reach either, so skipping such a job is left out.
- What the engine itself adds to a job's events (a death's credit, a quest's earned exit, a crow's answer) and faults. The
  last two need an item a player takes or drops, which no due job does today.
- Any other fault of a rule's answer, such as `precondition_failed`: damaged state must not be hidden.

**Also known:** what a chain wrote before the dropped delivery stays. The root is judged on the whole less what the jobs
spent, so lines cleared on waking and merged writes leave it that much more room. Once a job has passed `deliveries`, no later
event of it is answered or recorded. A delayed rule that faults at its own due time is
completed without a record, as before.

**Not chosen:** several commits per instant, since a stop half-way would leave an instant half done; higher numbers
in the profile, which only move the wall.

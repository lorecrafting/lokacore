# PM decision: each due job has its own budget (2026-12-29)

**Found** by the engine audit (finding 2, `loka-tf2yw.21`): the [composition profile](../spec/conformance/composition-profile.json)
gives a decision "one shared aggregate budget", and one clock tick is one decision over every job due at that
instant. So 500 hourly restocks of 7 items passed `operations`, and 65 `clock_hour` rules with an `after` passed
`created_jobs`. The tick faulted, stayed due and faulted again: time stopped for good.

**So** when time advances (a tick, a wait, coming back), each due job is judged on its own, an exception to that
shared budget ([Budgets](../system/protocol.md#budgets) says which limit counts what). A budget is there to stop a
runaway rule; a sum over unrelated jobs punishes a big world instead.

- No number changes, and a press's own limits do not: one press still adds at most 64 jobs.
- `pending_jobs` and `due_jobs_per_advance` stay whole, so the compiler still refuses more than 1,024 starting
  timers ([Timers](../system/cartridge.md#timers)).
- Which limit a fault names can differ from before when two are passed at once: `pending_jobs` is now judged
  once, at the end, not after each job.
- No saved shape changes and `kernel_api` stays: a faulted tick wrote nothing, so a stuck save goes on.

**Known limit:** no total bounds an instant. 1,024 jobs may each write 4,096 rows, so only the world's size bounds
it. The largest measured, 1,023 restocks of 7 items each, takes 0.8 s to decide and commit and 1.1 s to
reopen on an M1 Mac, and about 3 to 5 times that on a phone (a guess, not measured).

**Not chosen:** several commits per instant, since a stop half-way would leave an instant half done; higher numbers
in the profile, which only move the wall.

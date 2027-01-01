# PM decision: each due job has its own budget (2026-12-29)

> Which faults are dropped, and what can still stop time, are replaced by [no fault of a rule stops time](pm-decision-no-rule-stops-time-2026-12-31.md) (2026-12-31).

**Found** by the engine audit (finding 2, `loka-tf2yw.21`): the [composition profile](../spec/conformance/composition-profile.json)
gives a decision "one shared aggregate budget", and one clock tick is one decision over every job due at that
instant. So 500 hourly restocks of 7 items passed `operations`, and 65 `clock_hour` rules with an `after` passed
`created_jobs`. The tick faulted, stayed due and faulted again: time stopped for good.

**So** when time advances (a tick, a wait, coming back), each due job is judged on its own, an exception to that
shared budget ([Budgets](../system/protocol.md#budgets) says which limit counts what). A budget is there to stop a
runaway rule; a sum over unrelated jobs punishes a big world instead.

- Each rule has one budget per instant: all it writes and reads in answer to the jobs due then counts together. Past
  a limit, that delivery is dropped with one record and the rule is not tried again at that instant. The job's own
  work, other rules' answers and its next run stay. The tick would only fault on it again.
- A rule may add more than 64 jobs at an instant only while the net new jobs (new less finished) of all due jobs so far
  in the advance are not above 0: 66 delayed rules that finish together make room for 66 late steps.
- The one other fault dropped so is `integer_overflow`, the only one a rule's own arithmetic can cause (no divisor a
  cartridge gives can be 0). A failed precondition, an unknown step or a missing pool still stops the advance: it is
  the engine's mistake or damaged state, and must be seen.
- The record is `evaluation.delivery_dropped`, a new observation event: none could carry job, rule and code.
- No number changes, and a press's own limits do not: one press still adds at most 64 jobs.
- `pending_jobs` and `due_jobs_per_advance` stay whole, so the compiler still refuses more than 1,024 starting
  timers ([Timers](../system/cartridge.md#timers)).
- Which limit a fault names can differ from before when two are passed at once: `pending_jobs` is now judged
  once, at the end, not after each job.
- No saved shape changes and `kernel_api` stays: a faulted tick wrote nothing, so a stuck save goes on.

**Known limits** (times are a whole pulse with its save, on an M1 Mac; a phone is perhaps 3 to 5 times slower, a guess):
- No total bounds an instant. 1,024 jobs may each write 4,096 rows, so only the world's size bounds it. The largest
  honest instant measured, 1,023 restocks of 7 items each, takes 0.8 s to decide and commit and 1.1 to 1.4 s to reopen.
- One author's mistake costs about 1 s an instant, but a design can cost more: 90 hourly rules whose 90 reactions each
  write 5 rows take 18 s. No rule there passes its budget. A flat cap would also cut large honest instants.
- An honest rule can be too busy. About 1,430 writes of one fact at one instant fill `output_bytes`: a rule that
  answered 960 events with two writes each was dropped part-way ([Timers](../system/cartridge.md#timers)).
- A rule with `after: 60` that feeds itself costs 0.4 to 0.7 s for each game minute. It catches up on that Mac; a
  phone may not (`loka-tf2yw.18`).
- What a rule wrote before its dropped delivery stays, so an exchange can be left half done. The worst measured: two
  rules that feed each other turn 100 coins into 1,514 in one hour, 4,414 with 30 jobs due together, and 9,064 over
  eight instants of `after: 60`.
- Jobs that finish later in the same advance make no room yet. One job whose answers add 80 late steps is cut at 64,
  also in a long wait where the late steps finish before its end; `main` judged the end of the wait and ran all 80. So are
  jobs that finish and each add more than one late step, once their rule has added over 64: letting them off let two
  rules that feed each other fill the waiting jobs in a day.
- A reaction and a scene with the same key share one budget, by reading: if the reaction is dropped, the scene does not
  start at that instant.
- The rule dropped is the one whose own budget ran out, which need not be the one that is wrong.
- A number that is not a safe integer reads as an overflow in integer arithmetic. JSON holds no NaN and opening a save
  checks its facts, but not an ordinary pool's value: a fraction in a damaged save's pool can get that far, and a rule
  that does sums on it would then be dropped and recorded where it used to fault. The engine never writes one.

**What can still stop time:**
- A delayed rule (`after`) that itself passes a limit when it runs. It is a job, so its writes are the job's own work,
  which is not dropped: an hourly rule with `after: 700` and about 1,430 writes of one fact (`output_bytes`), or 4,096
  writes of any kind (`operations`), faults on every tick from then on. It did before this decision too. Known limit, left as
  an extreme author's mistake.
- Too many waiting jobs (`pending_jobs`, 1,024), judged only when the whole proposal is composed, so the rule that
  passes it is not dropped. With 45 events an hour and one rule that answers each with a long `after` (about a day is
  enough), the next hour faults at about 990 waiting jobs, and so does every tick after it. It did before this decision
  too. No check warns: the compiler counts only the timers a world starts with. Known limit.
- Any other job whose own handler faults. Handlers are engine code with tests, and no world is known to reach it, so
  skipping such a job is left out.
- What the engine itself adds to a job's events (a death's credit, a quest's earned exit, a crow's answer) and faults. The
  last two need an item a player takes or drops, which no due job does today.
- Any other fault of a rule's answer, such as `precondition_failed`.

**Not recorded:** a drop whose COMMIT lost its answer and is then found to have worked. The save is right; only the
record is missing.

**Also known:** the root is judged on the whole less what the jobs
spent, so lines cleared on waking and merged writes leave it that much more room. A delayed rule that faults at its own due time is
completed without a record, as before.

**Not chosen:** one budget for each chain of answers to a job's own event. Chains take turns, so many timers that start the
same mistake each pay for it. Per rule and instant is also simpler:

| Hour crossed, on the same Mac | Budget per chain | Per rule and instant |
|---|---|---|
| Two rules that feed each other, one timer | 0.4 to 0.9 s | 1.1 s |
| The same, started by 20 hourly rules | 9 to 11.5 s | 1.1 s |
| The same, 5 jobs due together | 4.8 s | 1.1 s |
| The same, 30 jobs due together | over 100 s | 1.1 s |
| The same with `after: 60`, about 8 instants | 4 to 6 s | 5.8 s |

Also not chosen: several commits per instant, since a stop half-way would leave an instant half done; higher numbers
in the profile, which only move the wall.

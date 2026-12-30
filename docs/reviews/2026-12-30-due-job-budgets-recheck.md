# loka-tf2yw.21: one budget per rule per instant, and only a limit or an overflow is dropped, second independent review (engine)

- PR #1002, branch `builder/time-goes-on`, reviewed at `f68168eb6872dd5b775f723743945c7a190268aa`.
  The shared copy, the save, the host and the protocol have their own review.
- Governing: [Budgets](../system/protocol.md#budgets), the
  [decision](../decisions/pm-decision-each-due-job-its-own-budget-2026-12-29.md) and the PM's final ruling in the bead.
- First review of this half: [record](2026-12-30-due-job-budgets-review.md), at `6378d1c7f`.
- CI at this head: `ci`, `book-e2e` and `graph-diff` succeeded.
- `main` below is the merge base's kernel, run beside this one on the same small world (the raid sampler with other rules).

## Findings

- **S1 (should-fix)** `kernel/ts/src/runtime/proposal_spent.ts:55`: work that `main` does in full is now cut. `main` counts new
  jobs less the jobs that finish ([schedule@1](../system/mechanics.md), `mechanics.md:784`); a rule's own budget counts only what it
  adds. Shown: 40 delayed rules start at hour 1 and 40 at hour 2, all due at 700; each changes the fact `n`, and one rule answers each
  change with an `after`. `main`: 80 late steps run. This head: 64 run, then the rule is dropped (`created_jobs`) and 16 are lost for good.
  With 32 and 32 both run 64. Jobs with no next run cause it (delayed rules here; by reading, statuses that end too).
  Tried: judge a rule on the lesser of its own new jobs and the net new jobs of all due jobs so far (three changed lines in `charge`).
  All 80 run, and the 117 tests listed below stay green. It needs a test. Or the decision names the case as a known limit; the PM chooses.
- **S2 (should-fix, text)** `docs/decisions/pm-decision-each-due-job-its-own-budget-2026-12-29.md:49`: "no world is known to reach
  either" is false for a fault found when the whole proposal is composed. `pending_jobs` is judged only there, so the rule that passes it is not
  dropped. Shown: 45 events an hour, one rule that answers each with a long `after` (1,000 hours here; about a day is enough by the same
  sum, 45 times 24). At 990 waiting jobs the next hour faults with `pending_jobs`, and so does every tick after it: time stops for good, on `main`
  too. No check warns, since the compiler counts only the timers a world starts with. The decision, the PR text and `docs/system/protocol.md:191`
  ("a rule's answer that passes a limit ... is dropped alone") should say so. Dropping there too would be new work, the PM's choice.
- **N1 (nit)** `proposal_spent.ts:55`: no kernel test here fails when a rule's new jobs, events or bytes are not added up over its
  answers; only operations, steps and deliveries are pinned. One row for new jobs would come with S1.
- **N2 (nit, by reading)** `runtime/proposal.ts:301`: the budget is kept by the rule's key, and a scene's start uses the scene's key
  (`mechanics/scene/shared.ts`). A reaction and a scene with the same key share one budget, so if the reaction is dropped the scene does not
  start at that instant.
- **N3 (nit, by reading)** `docs/system/protocol.md:186` says a job's own work has the job's budget; the code judges operations, new jobs,
  events and bytes piece by piece (`proposal_spent.ts:19` says so). Only what the engine adds can make a second piece.

## The first review's findings

- **B1** fixed: with any returned fault dropped, `raid` "only a rule's own limit or arithmetic" fails.
- **S1** fixed: only `integer_overflow` is caught, and catching every `KernelError` fails the same test. Division by zero cannot happen: the two
  divisors are 100 and an attribute's `divisor`, which the schema holds at 1 or more.
- **S2** fixed by the ruling: a dropped rule rests for the instant. Two rules that feed each other take 0.5 s to decide.
- **S3** fixed: without the copy of the queue, the lines or the holders, `raid` "taken back whole" fails. `full` is gone.
- **N1** fixed: without the press's own steps given back, `schedule` "a root over a job budget" fails.

## Checked

- The rulings: one budget per rule per instant, new at the next; one record; no second try; a press's limits as on `main` (64 new jobs pass and
  65 fault, with five jobs due in the same advance).
- `main` against this head, 270 random worlds: 3,431 advances that `main` accepts give the same decision and state; seven that `main`
  faults go on here. Deciding the same step twice gave the same decision and drops each time. These worlds did not reach S1.
- 15 breaks by hand, each on the six kernel files: 11 red, each in a test that names it. Three green are N1; the last leaves a rule's step
  count on the job, which was not followed up.
- The known limits: a delayed rule with 1,400 writes of one fact runs and with 1,450 stops time, with 4,095 runs and with 4,096 stops time
  (`output_bytes`, then `operations`). 90 rules by 90 answers took 19.5 s to decide on a shared M1 (the record says 18 s).
- Tests here: `raid`, `reactions`, `schedule`, `levelling`, `elements`, `budget_record` (109 pass), `dropped` and `many_due` (8 pass).
- Expected values in the changed tests are worked out by hand, none from the code. No code to delete was found.

## Not checked

A phone; the times with a save; the Elixir replay (CI runs it); fights, deaths and quests in the random worlds; `bin/mutate_diff.sh`.

## Verdict

**CHANGES REQUIRED**: S1 (fix or name it as a limit) and S2 (text). The rest is sound.

# loka-tf2yw.21: one copy of the jobs and moves per proposal, the save, the host and the new event, second independent review (kernel, host, protocol)

- PR #1002, branch `builder/time-goes-on`, reviewed at `f68168eb6872dd5b775f723743945c7a190268aa`: the shared copy, the save,
  `mobile/authority/local-story/`, `evaluation.delivery_dropped` and their documents. The budgets and what is dropped have their own
  review (`2026-12-30-due-job-budgets-recheck.md`), which asks for changes; what replaces them is not reviewed here.
- Governing: [Budgets](../system/protocol.md#budgets), [saves](../system/save.md) and the
  [decision](../decisions/pm-decision-each-due-job-its-own-budget-2026-12-29.md).
- First review of this half: [record](2026-12-30-due-job-shared-copy-review.md), at `6378d1c7f`.
- CI at this head: `ci`, `book-e2e` and `graph-diff` succeeded.
- "Real host" is the phone's own game host on Node; `main` is the merge base, `bfee3be59`.

## Findings

- **S1 (should-fix, text)** `docs/system/protocol.md:195`: "any fault ... of the job's own work ... still refuses the whole advance" is false for a
  delayed rule, and disagrees with `docs/system/mechanics.md:3493` (a step that faults or throws then completes the job). Shown through the
  real host: an hourly rule with `after: 30` whose own sum overflows. Each run completes, writes nothing and leaves no record, and time goes
  on. Only a passed limit stops time there. The decision says it right; the specification should too.
- **N1 (nit)** `protocol/observation.schema.json:998`, and the two files generated from it: "One record per due time of a job, rule and code" is the rule before
  this one. Now a rule leaves one record per instant, naming the first job only. Shown: two delayed rules due at 130 whose changes one rule answers with
  an overflow leave one record, where the text promises two.
- **N2 (nit)** the decision, `:45`: "about 1,400 writes" stops nothing. On the ferry sampler 1,428 run and 1,429 stop time, on `main` too; line 31 says 1,430.
- **N3 (nit)** `mobile/authority/local-story/delivery.ts:103` and `:123`: no focused test fails when the record is made after the save (it then names the
  next revision) or is written while the COMMIT is still unknown. The code is right.

## The first review's findings

- **S1** done as ruled. The budget per rule does not cover a delayed rule's own run; the decision, the PR text and `docs/system/cartridge.md` say so.
  True on this head and on `main`: with `after: 700`, 4,094 writes fault with `output_bytes` and 4,096 with `operations`, on every tick.
- **N1** done as ruled, and true: with a COMMIT whose answer is lost, only that drop's record is missing; memory equals the save. When the COMMIT
  fails, nothing is written, and the next try records the drop once.
- **N2** done as ruled: the same 65 rules written as source compile, and run for four game hours through the real host with every step taken. `main`
  faults there with `created_jobs`.

## Checked

- **The live state is not written.** With the starting state deeply frozen at each proposal, 104 kernel and 89 host test files pass and no write hits it.
  They hold refused, faulted and dropped cases. By reading: the last composition starts from the live state with a copy of its own, so
  nothing a proposal wrote in place is adopted.
- **What changed since `6378d1c7f`** in this half: how a rule's copy is taken and given back, two tests and the texts. No change to the host or the schema.
- **Rows and receipt.** A made world whose rules spawn, move and write, then overflow: the save read back equals memory after every advance, a lost and a
  failed COMMIT included, and the receipts replay to the same state.
- **The event.** Registry, schema and generated types agree; the generator changes nothing. The limits are those of `evaluation.budget_exceeded`.
- **Breaks by hand**, on the six kernel and two host files: starting `own` as the live sections, keeping the shared copy over a delivery, giving back
  the older jobs, no record in a press, and no drops returned each turn a test red. Not reusing the copy stays green: it changes only speed.
- **Speed**, medians in the kernel, three to five runs each, `main` then this head: a try to move 0.04 and 0.04 ms (`ferry_sampler`), 0.27 to 0.55 and
  0.27 to 0.31 ms (`toolbox_showcase`, all refused); a wait of an hour 0.07 to 0.08 and 0.07 to 0.09 ms (`ferry_sampler`).
- No code to delete was found.

## Not checked

A phone; the Elixir replay by own run (CI is green); a press through the host timed again (the first review did); the times in `docs/lessons/mobile.md`; the
random play of the first review.

## Verdict

**APPROVE WITH NOTES** for this half at this head: S1 and three nits are open, all text or tests. The other half's changes must be reviewed when made.

## Re-check of the last changes

Only `f68168eb6..1db44c78e`, at `1db44c78e`. CI there: `ci`, `book-e2e` and `graph-diff` succeeded.

- **S2 (should-fix)** `kernel/ts/src/runtime/proposal_spent.ts:60`: the lesser of the two counts lets a runaway through that `f68168eb6`
  contained, and time stops for good. Two delayed rules, `xa` on fact `a` and `xb` on fact `b`, both `after: 100` (an hour in the raid sampler),
  each adding 1 to `a` and to `b`: every late run makes two more. The net reaches 65, `xb` is dropped, and `xa` then adds one job for each that
  finishes, so the net stays at 64 and `xa` is never judged over. The waiting jobs grow by 64 an hour. 24 hours after the start the tick
  faults with `pending_jobs`, and so does a longer one.
  With the old `charge` both rules are dropped each hour, 130 jobs wait and time goes on (watched to 4000). `main` stops sooner (`created_jobs`).
  It ends in the known limit of `loka-be3yv`, but this change opens the way there.
  Tried: a rule over 64 is let off only while the net of all due jobs is not above 0 (`created_jobs = net > 0 ? own : 0`, one line). 40 + 40 and
  100 + 100 still run in full and the runaway stays at 130. One row of `raid` changes: one job told 65 times is then cut at 64. Or the decision
  names this case; the PM chooses.
- Same cause, narrower: 100 jobs finish, one rule adds two for each, 895 others wait. `f68168eb6` drops the rule and time goes on past that
  hour; this head faults there with `pending_jobs`. The one line above cures it too.
- `created_jobs` cannot fault later at compose because of a due job: what the due jobs spent is taken off first.
- 40 + 40: 80 late steps run, as on `main` (the old `charge`: 64). 100 + 100: 200 run (old: 64; `main` stops time).
- The new rows: 66, 65 and 65 follow by hand from the counts in the comment. The late-step test fails on the old `charge`; the
  `output_bytes` row fails when bytes are not added up. `raid` 31 pass, `dropped` 2 pass at the head.
- The first findings above: S1, N1 and N2 are fixed and true. N3: a record made after the save now fails `dropped`; the rest stays by ruling.
- The new sentences are true, with one gap: the `pending_jobs` limit in the decision names only the 45-event world, not S2's two rules. One job
  that adds 80 late steps: 65 run here, 80 on `main`, as the decision says. The same-key and 45-event sentences were not run again here.

**Verdict at `1db44c78e`: CHANGES REQUIRED** for S2 only (the one line with its row, or the case named as a limit).

## Re-check of the fix for S2

Only `52f52d945c62614658fca80a7f0caa4a9ca0d450` (the merge of `main` before it was not read). CI there when looked at: `graph-diff` succeeded,
`book-e2e` was running and `ci` was queued.

- **S2** fixed: `proposal_spent.ts` `charge` is the one line tried above.
- The narrower case (100 finish, two added for each, 895 wait): the hour is accepted, `echo` is dropped once with `created_jobs`, 998 waiting jobs
  become 961, and time goes on to 2900.
- `raid`: 32 pass. With `charge` of `1db44c78e` the late-step test and the new two-rule world fail; with that of `f68168eb6` the late-step test
  fails. The expected 66, 64, 64 and [64, 64] follow by hand from the setup.
- The three shortened tests keep every expectation; the copied delayed rules only lose a `when` that is true whenever they run.
- The new sentences in `protocol.md` and the decision are true.

**Verdict at `52f52d945`: APPROVE.** No open finding.

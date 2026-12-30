# loka-tf2yw.21: one copy of the jobs and moves per proposal, the save, the host and the new event, independent review (kernel, host, protocol)

- PR #1002, branch `builder/time-goes-on`, reviewed at `6378d1c7f161383ef962e08716b110c24f43aa4b`: commit `6bb2d9971`, and of the whole PR
  the save, `mobile/authority/local-story/`, `evaluation.delivery_dropped` and the protocol. The budgets and what is dropped have
  their own review (`2026-12-30-due-job-budgets-review.md`), which asks for changes; what replaces them is not reviewed here.
- Governing: [Budgets](../system/protocol.md#budgets), [saves](../system/save.md) and the
  [decision](../decisions/pm-decision-each-due-job-its-own-budget-2026-12-29.md).
- CI at this head: `ci`, `book-e2e` and `graph-diff` succeeded.
- "Real host" is the phone's own game host on Node; times are from a busy M1 Mac.

## Findings

- **S1 (should-fix)** `docs/decisions/pm-decision-each-due-job-its-own-budget-2026-12-29.md:30`: "no world is known to reach either" is false.
  A delayed rule is a job, so what it does itself is the job's own work. An hourly rule with `after: 700` and 4,097 writes gives
  `budget_exceeded` at clock 700 on every tick, on this head and on the main branch: time stops for good. It takes an extreme
  author mistake. Either let the new budget per rule cover a delayed rule's own run, or correct the sentence and the PR title's claim.
- **N1 (nit)** `mobile/authority/local-story/delivery.ts:123`, `invocation.ts:174`: when the answer to a COMMIT is lost and the commit later turns out
  to have worked, the drop is never recorded. The save itself is right. Only the diagnostic is missing.
- **N2 (nit)** `mobile/authority/local-story/many_due.test.ts:67`: the row `[1, true, 1, 65]` uses delayed rules that send an event, which the
  compiler refuses. An hour later that world faults with `unowned_event` for good (on main too), so the row does not show that time goes on.

## Checked

- **The live state is not written.** By reading, no path writes the starting jobs or containers. Random play through the real host with the
  adopted state deeply frozen: 113 public worlds, two ways of keeping time, two seeds; 22,540 presses, 26,907 commits, 16,590 jobs. No write
  hit a frozen value. 225 of 226 runs gave the same SQL, parameters and replies as the main branch; `fen_sampler` ran out of time on both.
- None of those worlds drops a rule, so three made worlds did: rules that move, spawn and write, then fault. No write hit a frozen value.
  552 dropped deliveries left the same facts, places, jobs and table sizes as a world where those rules are empty. A dropped rule still
  spends ids, so jobs due in the same second can run in another order than without it; the order is the same on every run.
- **Decided twice.** 190 saved commands of three worlds, 28 dropped deliveries among them, each decided twice on one frozen state: the same
  decision, drops and state both times, equal to the receipt, and the first answer unchanged by the second.
- **Rows.** The save read back equals memory after every commit of every run above.
- **Saves from main.** Two saves stuck on main at `budget_exceeded` open here, go on at opening and for three more ticks, reopen equal, and their receipts replay.
- **The event.** Schema, registry, generated types and docs agree. It goes to the `observation` table, which keeps the newest 1,000 rows, not
  to the trace. Nothing in the Book reads it.
- **Tests.** Starting `own` as the live sections (`runtime/proposal.ts:105`) turns `schedule`, `dropped` and `many_due` red. Keeping the shared copy
  over a try (`runtime/proposal_spared.ts:21`) turns `raid` red.
- **Speed**, main branch, then this head:

  | Case | Main | Head |
  |---|---|---|
  | 1,023 restocks of 7, one pulse | 9.3 s, then `budget_exceeded` | 2.3 s, time goes on |
  | 300 hourly restocks, ten game hours | 12.2 s | 2.0 s |
  | A press in `toolbox_showcase`, median of 162, seven runs each | 4.59 to 4.87 ms | 4.63 to 4.82 ms |

## Not checked

A phone; the Elixir replay by own run (CI is green, and the other review replayed the budget and dropped cases without a difference); previews
by a probe of their own; the budgets that replace these.

## Verdict

**APPROVE WITH NOTES** for this half at this head: S1, N1 and N2 are open.

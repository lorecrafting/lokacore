# loka-tf2yw.21: each due job has its own budget, and a rule that faults is dropped, independent review (engine)

- PR #1002, branch `builder/time-goes-on`, reviewed at `6378d1c7f161383ef962e08716b110c24f43aa4b`, commits `54fda884a` and `30c9e8df3`.
  The shared copy (`6bb2d9971`), the save, the host and the protocol have their own review.
- Governing: [Budgets](../system/protocol.md#budgets) and the
  [decision](../decisions/pm-decision-each-due-job-its-own-budget-2026-12-29.md), which is accepted and not reopened here.
- CI at this head: `ci`, `book-e2e` and `graph-diff` succeeded.
- "Real host" below is the phone's own game host on Node with a small world; times are from an M1 Mac.

## Findings

- **B1 (blocker)** `kernel/ts/src/runtime/proposal_spared.ts:24`: no test pins that any other fault of a rule still refuses the advance.
  With the line changed to `if (code === undefined)`, 26 kernel test files and the mobile `dropped` and `many_due` tests stay green, and a
  rule that returns `precondition_failed` is then dropped and time goes on (head: `fault`, nothing committed). The `raid` case for
  an engine bug throws a `TypeError`, which takes another path. One case with a returned fault closes it.
- **S1 (should-fix)** `proposal_spared.ts:47` `attempted`: every thrown `KernelError` becomes `evaluator_error`, so damaged state and engine
  bugs can pass for a dropped rule, and the real code is lost. Planted in one rule's sequence, all of these are dropped and recorded only
  as `evaluator_error`: a thrown `precondition_failed` or `invalid_canonical`, a value that is `NaN`, 1.5 or undefined, an unknown
  op, an op on a missing pool or item. The main branch faults on each. The decision says `precondition_failed` must not be hidden.
  Smallest fix: catch only `integer_overflow` and `division_by_zero`, the two an author's arithmetic can throw. Tried: three tests
  go red, one in `elements` and two in `dropped`, because their broken rule throws `precondition_failed` (`mechanics/reaction.ts:331`);
  they need an overflow instead. Or the decision and protocol.md say that a thrown one is dropped.
- **S2 (should-fix)** `runtime/proposal.ts:296`: a plain author mistake can freeze the app. Two rules that each answer a change of a fact and
  change it (a tax and a gift on `coin`) take 6.7 s an hour, and 34.5 s with ten writes each; the main branch faults after 1.2 s. The
  same two on a rule that sets itself again with `after: 60` (1.2 s of real time) took 36.4 s in one pulse for 13 jobs: 2.8 s of work for each
  1.2 s of clock, so it never catches up. A second case, one rule that answers `x`
  with two more `x` beside one that makes 4,097 writes on `x`, was stopped after 400 s: a dropped try gives its delivery back, so
  `deliveries` never fills. Two guards, both the PM's choice since they add to the ruling:
  - once a rule is dropped in a job, do not try it again in that job (one line in the loop at `:296`). The second case then took 1.5 s; of
    the tests above only the `raid` row `['big', 1600, 'deliveries']` changes.
  - for the first case, a limit on what one job writes with all its deliveries; today that is 8,192 times 4,096. Not tried.
- **S3 (should-fix)** `proposal_spared.ts:40` and `:57`-`:59`: parts of "taken back whole" are pinned by no test, though the PR body says the
  mutants left "change nothing". Shown through the real host:
  - without `queue: [...p.queue]`, an event sent by a dropped rule is still answered;
  - without the job and due time in `full`, a second job at the same instant gets no answers once the first has passed `deliveries`.

  By reading, `narration` (its lines are still told) and `holders` are the same kind. One case whose dropped rule also narrates and emits, and
  one with two jobs, cover them.
- **N1 (nit)** `runtime/proposal.ts:391`: with the press's own steps and deliveries not given back after the jobs, the tests stay
  green too. By reading, a press could then be judged on the last job's steps.

## What a partial chain can leave (admitted in the decision, for the PM to know)

- Money made: two rules on one event, each paying and sending it again, took 100 coins to 24,671 in one hour, saved for good. The main
  branch commits nothing.
- Taken, not given: a rule takes 5 coins, the rule that gives the bread is dropped: 100 coins to 90 over two hours, no bread, two records.

## Checked

- Dropping: the job's own work, its other rules and its next run stay, through the real host.
- Still refused at this head: a wrong expected value, a conflicting write, a value out of range, an unknown fact, a returned
  `precondition_failed` or `internal_error`, a `TypeError`. Damaged pool, fact and container rows act as on the main branch, none dropped.
- A fact at its maximum stays there and time goes on.
- The new answers in `raid`, `reactions`, `levelling`, `elements` and `schedule` follow protocol.md and are worked out by hand.
- Elixir: 202 modules made, the three proposal files among them. The replays of `budget_record` and of the "dropped" cases (35 steps)
  show no difference.
- 21 mutants by hand on the two files: 12 red; six are B1, S3 and N1; one only copies more; `levelAt` and `wokeAt` (`:60`, `:61`) stay green
  and were not followed up.
- The changed tests pass here.

## Not checked

A phone; a death that passes hours and a wait through a fight, by own probe (by reading, each press's limits are kept and restored); a missing
health row of a person in the world; `proposal.ts:340`; the full Elixir replay (CI runs it).

## Verdict

**CHANGES REQUIRED**: B1 and S1 to S3.

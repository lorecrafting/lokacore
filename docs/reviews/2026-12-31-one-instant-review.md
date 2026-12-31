# loka-6tddw: what falls due at one instant runs in a fixed order, independent review (engine, protocol)

- PR #1030, branch `builder/one-instant`, read and run at `de46ed0c3ef1d87a710bc71199f442ed9e23f9d3` (base `5158bfa33`).
- Governing: [order of one instant](../system/protocol.md#order-of-one-instant),
  [slot written](../system/mechanics.md#slot-written), [decision](../decisions/pm-decision-one-instant-order-2026-12-31.md).
- CI at that head: `ci`, `book-e2e`, `graph-diff` green.

The engine does what the decision says, and no world it leaves was found unsound. No blocker. S1 to S3 are small and should go in before the merge.

## Open

- **S1 (should-fix, reproduced)** `kernel/ts/test/one_instant.test.ts:291`: the hire and wage test reads back its own seed. It keys
  the fact by `scope: {kind: 'pair', npc_id}`; the engine keys it `scope: {kind: 'player'}` with `subject_id`. So Hal is never hired,
  his wage ends nothing, and the last check finds the row the test wrote. With `wage` after the clock in `RUN_ORDER` the test stays
  green. With the right key (own script, 16 contexts): here hired in 16, `main` faults in 16, that mutant not hired in 16. The code is right.
- **S2 (should-fix, reproduced; the fault itself is older)** `docs/system/protocol.md:137`, the decision record `:21`,
  `kernel/ts/src/runtime/proposal_hours.ts:25`: "one long wait equals the same wait in steps" does not hold when the wait ends past the
  hour. The clock job sorts at the hour but its rules write at the end of the advance, so a job after it writes the same pool at an
  earlier time. Case: `scene_sampler`, a `clock_hour` rule takes 1 `ma`, a second does so with `after: 3600`; coil the rope (3,600 s)
  begun half past an hour. Here the press faults `precondition_failed` (resource) in 16 of 16 contexts, on `main` in 7 of 16.
  Steps of the elapsed clock end at the delayed job and pass, so time does not stop; a timed action is refused. Say the limit in these
  places and give the fault its own issue.
- **S3 (should-fix, read)** `docs/system/mechanics.md:2459` still says an expiry and the calendar job of one time run "in job-id order", so either
  result may come; now the expiry is always first. `:3092` still gives the `(due_time, job_id)` order and "either order".
- **N1 (nit)** The same old order in `docs/spec/conformance/first-encounter.md:15`, `kernel/ts/test/schedule.test.ts:144` and `:244` (it passes
  because the two keys sort as the ids do), `kernel/ts/test/exposure.test.ts:156`.
- **N2 (nit, reproduced)** No test has a delayed rule meet another job of its instant: `reaction` swapped with `quest` or with `calendar` is
  green in the 16 files run. By script a delayed rule has the last word over a schedule in 16 of 16 contexts.
- **N3 (nit, reproduced)** `kernel/ts/src/runtime/proposal.ts:382`: `joinTail` starts at `mark`, before the run's own ops, so this `joinEarlier`
  joins nothing more. Without it 10,800 paired advances differ only in 7 cases, in group numbers, and 24 test files stay green.

## Fix disposition (the developer's, source head `edf0b91b2`)

- **S1** fixed: the fact is keyed as the engine keys it; with `wage` after the clock the test fails.
- **S2** fixed, not only stated: `runClock` takes the hour the drain sorts it at, so its rules read and write at that hour. The rope case
  is a test and fails without it. The two `exposure` tests that pinned the end of the wait now give the hour.
- **S3** fixed in both places; `docs/system/save.md` had the same order for a flight and a population.
- **N1** fixed; the `schedule` test also swaps the two ids and fails without the key in the order.
- **N2** fixed: a delayed rule meets the clock job (a new test) and a deadline (a second case); each fails when the two kinds are swapped.
- **N3** fixed: the call is deleted. All kernel tests pass and no transcript changes.

## Checked

- **Sight checks removed.** They judged only whether a later sight might reuse its fight's older group, not whether the world was sound. What
  guards the world stays: encounter, slot, creation and pack checks. Random deer, crow, raid and pen play: no unsound world.
  `compose_sight_rebind.ts` is unreachable from the job loop, by reading, as the PR says.
- **Joining.** Each job reads the state recomposed after the one before it. Random play on 116 public worlds with extra rules, 134,852 advances,
  36,156 with jobs of one instant: no `conflicting_write`; `main` faults on many of the same worlds. The other faults seen are the same on `main`.
- **Long wait and steps.** Waits of 1 to 11 hours ending on an hour, about 13,000 compared, about 2,500 over midnight, with rules on the last
  hour: no difference here, many on `main`. A `clock_hour` rule still fires once an advance.
- **Steps as the phone takes them** (stop at each job, not at the hour): no fault on ten worlds.
- **`loka-kgd.228`** faults as on `main`. Elapsed play does not reach it. A timed action crosses several instants in one advance, so it could,
  on `main` as here; read, not run.
- **Insertion.** A job may not be scheduled at or before the last one run (`nonfuture_job`), and one left undone faults, so none runs twice or never.
- **Saves of `main`.** 102 worlds stuck by this fault, passed through JSON, go on here for 200 more steps, sound. Not on SQLite.
- **Tests edited.** None weakened beyond what the decision removes; `refill_same_due` and `deer_bleed_recovery` are stricter.
- **Mutants.** Red: round and sight, round and crow, calendar and quest, `npc` and calendar swapped; no key; no `told`; no `joinTail`.
  Green: S1, N2, N3, and neighbours `decay`/`replenish`, `npc`/`population`, `bleed`/`status`, `wage`/`population`, `water`/`status`.

Verdict at `de46ed0c3`: APPROVE WITH NOTES

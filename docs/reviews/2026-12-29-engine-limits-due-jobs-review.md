# loka-tf2yw.15: time never stops for good, the due jobs half, independent review

- PR #999, branch `builder/engine-limits`, reviewed at `9eb52c46cab9e05d5ebbddb7e0389bb388721825`. This half: `832346a20` and
  `9eb52c46c` (the count, `TIMERS_CROWDED`, protocol, spec, decision). The rest is in the
  [saves half](2026-12-29-engine-limits-saves-review.md).
- Governing: [schedule@1](../system/mechanics.md#schedule1-calendar1-mechanicsschedulerulets-kerneltssrcmechanicsscheduledailyts),
  and, new in this PR, `docs/system/cartridge.md` Timers and `docs/decisions/pm-decision-due-jobs-always-run-2026-12-29.md`.
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true (written before judging the diff)

1. Up to 1,024 jobs due at one instant all run, once each, and the save reopens. Holds while the instant writes 4,096 rows or fewer (S1).
2. One command that newly adds more than 64 jobs still faults whole. Holds.
3. A save stuck under the old count goes on, nothing skipped or done twice. Holds.
4. The compiler's count is the kernel's; no sound world is refused; the author can act on the message. Holds.
5. The Elixir translation agrees. Holds.
6. The limit left open is written where an author or developer looks. Does not hold (S1).

## Findings

No blocker.

- **S1 (should-fix, docs)** `docs/system/mechanics.md:784`, `docs/system/cartridge.md` Timers, the decision's "200 and 500 meet no limit".
  Time can still stop for good in far smaller worlds than "about 1,000 jobs", with no compiler warning:
  - `operations` counts every row written at the instant. 500 restocks of 7 items fault for good, and so do 100 of 45.
  - One due job that newly adds more than 64: 64 `clock_hour` rules with `after` run, 65 fault for good. Only the PR text says this.

  Such worlds stopped before this change too. Fix: state both as they are (a total of 4,096 rows at one instant; 64 new jobs net) in
  schedule@1 and the decision, and add a line to Timers, which today names neither.
- **N1 (nit, tests)** `kernel/ts/src/foundation/compose.ts:96`: with the old count put back, `compose`, `schedule` and `showcase_fire` tests stay
  green; only the host's `many_due.test.ts` fails (3 of 4). Subtracting `job.cancel` as well fails none of the three kernel files (`many_due` not run on it).
- **N2 (note, speed)** 300 hourly restocks and ten real hours away took 56 s to catch up on a Mac (65 took 2.5 s). Such a world
  simply stopped before. Cause not examined; completed job rows stay in the state.

## What was run

1. **Through the real host**: `many_due.test.ts` 4 of 4 (65, 1,023, 1,024, 1,025); by probe also 64, and the sizes in S1.
2. **A stuck save**: 79 hourly restocks and a routine, saved while faulting under the old count (clock unmoved, no receipt), reopened with the
   new one: every restock moved exactly one item for each hour crossed, as in a world never stuck, and again over a later catch-up of
   10,000 game seconds.
3. **Time**: ten real hours away with 65 and with 300 restocks, and one live hour in a single pulse with 65: ready, all timers pending.
4. **Long jumps by the player**: `wait` is refused in the real-time world tried, and the compiler refuses an action's `duration` with a `time_policy`
   (by reading), so neither reaches `due_jobs_per_advance` there.
5. **The count, by reading**: a job completed or cancelled twice, or scheduled over an existing row, is refused by `compose_job.ts`, so no
   duplicate can lower it. Many one-shot jobs completing in a tick do let that tick add more than 64, bounded by `pending_jobs`.
6. **Compiler against kernel**: the starting timers agree in all 113 public cartridges. Showcase copies: 513 warns and
   compiles, 1,025 is refused. Build's `checks()` keeps the compiler's words, under "cartridge".
7. **Elixir against TypeScript** on the `schedule`, `compose` and `showcase_fire` tests: 200 modules, 0 different.
8. **Fault planted**: no `created_jobs` limit at all: `compose` and `showcase_fire` red.

## Not checked

A phone or a browser; 1,024 timers over a long absence (no result within 280 s); `bin/mutate_diff.sh` again; any full suite.

Verdict: **APPROVE WITH NOTES**

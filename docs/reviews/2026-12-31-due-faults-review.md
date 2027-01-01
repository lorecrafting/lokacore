# loka-biqt2, loka-urh0g, loka-nvfrv: no fault of a rule stops time, independent review (engine, save)

- PR #1034, branch `builder/due-faults`, read and run at `d3ec6e3e31786e249de53aab29c2f3e044ac6891` (base `faed619d8`).
- Governing: [Budgets](../system/protocol.md#budgets), [when a rule cannot do its step](../system/cartridge.md#when-a-rule-cannot-do-its-step),
  [decision](../decisions/pm-decision-no-rule-stops-time-2026-12-31.md).
- CI at that head: `ci`, `book-e2e`, `graph-diff` green.

The engine does what the decision says. No world was built that stops time for good, and no dropped answer left a part of itself. No blocker.
S1 is a gap in the new Check, not in the engine.

## Open

- **S1 (should-fix, reproduced)** `lib/loka/content/lint_clock.ex:14`: the Check looks only at rules on `clock_hour`. Case: in a copy of
  `toolbox_showcase`, a rule on `status_expired` resolves `carry_letter` without `quest_ready`. It compiles, and `mix loka.lint` says nothing. If the
  status runs out before the goal is met, the answer is dropped; that end never comes again by itself, so the quest stays open and nobody is told.
  The same silence for a `clock_hour` rule that emits an event whose rule resolves the quest. The hourly case, which is told, mends itself the
  next hour; this one does not. The approved design says "timed and delayed rules". The PR body tells of the limit, `cartridge.md:285`
  and the decision record name hourly rules only. Add the status events, or have the PM accept the limit and write it in `cartridge.md`.
  Delayed rules need nothing: the compiler refuses `quest.resolve` there.
- **N1 (nit, reproduced)** `mobile/authority/local-story/__tests__/elapsed-host.test.ts`: this helper does not look for drops, as `harness.ts` and the
  simulator do. With every spared answer forced to drop, 9 of the 23 `mobile/authority` files that reach `spared` stay green (`away_cap`, `c4_pack`,
  `faults`, `hounds`, `corpse_decay`, `d9`, `ending`, `waking`, `walked_off`). An engine error met only there would pass. None drops anything today.
- **N2 (nit, read)** `lib/loka/content/lint_clock.ex:30`: `asks?` accepts a `quest_ready` anywhere in `when`, so one under `not`, or in one branch of
  an `any`, silences the Check though the goal can be unmet.

## Fix disposition (the developer's, source head `a5d28976d`)

- **S1** fixed for `status_ticked` and `status_expired`, the list in one place in `lint_clock.ex`; the same for a pack's bell, which a
  kernel run showed does nothing when either rings it. A chain through an emitted event is not followed, by the PM's choice;
  `cartridge.md` says so. Found while fixing: the Check warned on even with `quest_ready`, for a quest with a goal that must hold now, as the
  linter reads that condition already written out. The old test called the Check on source the linter never sees; the new one goes
  by a folder, and fails on the old code. No public cartridge draws the Check.
- **N1** fixed in the helper: a file that leaves a dropped answer fails at its end. With every spared answer forced to drop, `away_cap`,
  `corpse_decay`, `d9`, `ending`, `waking` and `walked_off` now fail. `c4_pack`, `faults` and `hounds` stay green: they open the
  game on a database of their own, not by this helper.
- **N2** left: an author-side edge case. Whoever writes `quest_ready` under `not` or in one branch of `any` has thought of the goal.

**Second opinion** (head `61e71c709`): merge, no engine finding. Corrected since: a fight's rounds are time too, so Checks also tells of a
quest finished on a death, and of a pack's bell rung by any rule; the decision record names the cost of a lost one-time answer.

## Checked

- **Time standing still.** Random rules (1 to 5 a world, about 25 kinds of step on 20 events, some with `after`) on 113 public worlds: about 600,000
  waits, none stuck. `main` on a part of the same seeds: 72 of 1,525 worlds stuck. Left out: a rule that writes `position` (the compiler refuses it)
  and a clock near 2^53. A single wait of a day can pass a budget where steps pass, as on `main`. Also a player killed by a lasting drain
  with an hourly rule on hp: no stop. What the decision record lists as still able to stop time was read, not reached.
- **A whole drop.** Several thousand drops compared with the same rule answering nothing: equal but for new ids, and for what a rule wrote earlier at
  that instant, as documented. On the SQLite host the state is equal after a reopen and the integrity check passes.
- **Hidden errors.** With every spared answer forced to drop, the simulator and the three kernel test files that use the raw `step` and reach
  `spared` (`showcase_fire`, `kitchen`, `service`) fail; the shared helper fails on any drop. The one gap is N1.
- **Changed numbers, by hand from "Catch-up".** A month: 10 moving ticks, 1 folded to the clock's last hour and 1 there, for two needs, 24. Already ran:
  hungry at 3600, 72000, 75600, 97200, thirsty at 72000, 5. One second before: hungry at 3600 and 10800, next 14400, 2. All agree.
- **Replay.** 1,546 steps with drops gave the same result twice; 1,133 passed the simulator's whole-world checks.
- **Saves of `main`.** SQLite saves stuck there by a clock quest, a poisoned person without hp and a deer out of its area open here, every wait
  is accepted, and the quest's drop is recorded.
- **Cost.** 30 days on six worlds, in waits of 1 and 12 hours: the same number of operations as `main`, and no slower beyond noise.
- **Mutants, 14, all red but one.** Both flight guards, prey outside its area, the person without hp, each copied field of `spared`, its step count,
  its `own`, and the share of a delayed rule. Green: a drop that forgets a `levelAt` set before it, which only moves a level line.
- **Simplicity.** The private composer of delayed rules, `joined` and the list of droppable codes are gone. Nothing more to delete was found.
- **Not checked.** The deer's second flight and the wage on a SQLite save, the phone, the Checks page on screen, the full suites locally.

Verdict at `d3ec6e3e3`: APPROVE WITH NOTES

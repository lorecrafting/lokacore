# loka-325f8: a rule closes the story for good in that save, slice 1, independent review (kernel, host, compiler)

- PR #996, branch `builder/close-the-book`. Reviewed in full at `4779c08155859138f1f1739364df350b636333c5` (merge base `ea9abaca3`),
  then its one later commit, `3078c008c62e87f2960d3038f13a8cd28caa047f`, which came during the review.
- Governing: [The story's end](../system/mechanics.md), [Ending declarations](../system/cartridge.md#ending-declarations),
  [save](../system/save.md), [decision](../decisions/pm-decision-story-ends-2026-12-29.md).
- CI: at `4779c0815` `ci` **failed** (run 52636969406: `kernel (1)`, `mobile (2)`), `graph-diff` succeeded, `book-e2e` was running.
  At `3078c008c` `graph-diff` succeeded; `ci` (run 52639195185) and `book-e2e` (run 52639195179) were running when read.

## Must be true (written before reading the code)

1. After the close only the running scene's Continue is taken; a retried closing press has one receipt. Holds.
2. No time passes after the close, in the kernel or the host; the save reopens ready and equal. Holds.
3. Only the player's own act closes, in a rule, once, with the block; no file can name `story_ended`. Holds.
4. Worlds without the block change only in `kernel_api`. Holds for the seven pinned saves and the compiled hashes; receipts not compared.
5. Other steps and rules on the same act all take effect, in key order. Holds.
6. The Chronicle lists the closing press. Holds.

## Findings

- **F1 (blocker, fixed in `3078c008c`)** at `4779c0815` the change turned required CI red: `kernel/ts/test/say.test.ts:50` and `:87`
  (`end_story` had no sentence and no place in the picker) and `mobile/app/author/captions.test.ts:46` (`world.ending` and its
  `afterword` had no plain name). Both files are green at `3078c008c`, run here.
- **N1 (nit)** PR text, "the sentence picker does not list the step": false since `3078c008c` (`kernel/ts/play/say_words.ts:254`). An
  author can now pick `end the story for good` in Build, whose settings do not offer the ending; the compiler then refuses the rule
  (`end_story_no_ending`), so no broken world results. The text should say so.

## Looked at hardest

1. **Stuck or reopened.** Probes on the real host, since deleted, each closed, read to the end, reopened much later (`ready`, equal
   view, no buttons) and replayed cold: an escort following, a patrol under way, hp driven to nought by the closing act, a press of 600
   seconds, a rule with `after` on the same act. A wake and an hour owed: the first press is `stale_view`, time runs through the waking,
   the next press closes. A lost and a failed commit answer: `pending`, then `ready` at the scene's first line, one receipt. A second
   closing press is rejected. Open talk, fight, bleeding, breath and a meal are in the PR's own tests.
2. **Dropped minutes.** The clock does not move and the press's lines are in the Chronicle. A rule with `after` on the closing act leaves
   its job in the save; it never runs and no later open trips over it.
3. **Refused.** `end_story` in an action's own steps, with `after`, after a `wait`, twice, without the block, and on `custom_event`,
   `fact_changed`, `entity_died`, `clock_hour`, `choice_opened` and `story_point_reached`. `story_ended` put in each of the 54 kinds of
   place where the samplers name a fact: all refused.
4. **Order.** `end_story` before, between or after other steps, and in three rules on one act: every line is told, nothing is cut off.
5. **The surviving mutant**, `[p.at, p.applied] = [p.world, 0]` in `jobs()`: harmless. It survives the PR's tests and all the probes above;
   after `jobs()` only the farewells read the composed world, and they do not read the clock. Keep it or delete it.

Faults planted, one at a time: seven. Six turned an ending test red (the `time.advance` filter; the guards in `met`, `refusalReason`,
`resolved`, `stepElapsed` and `capture`). The seventh is the mutant above.

`target()` in `elapsed.ts` has no `closed` guard, though the design named one. No state was found that needs it: a wake cannot be
owed at the close.

## Not checked

A trade and a sleep under way at the close; a receipt-by-receipt comparison of worlds without the block; the author's compiler mutants;
a browser or a phone; any full suite. The accepted limit (a paid bed's dream) was not run.

Verdict: **APPROVE WITH NOTES** (merge once `ci` and `book-e2e` are green on the head)

# Second opinion

- By a second reviewer who wrote none of it, at `3078c008c62e87f2960d3038f13a8cd28caa047f`. My own list and probes came before I read the review above.
- CI at that commit: `ci` (run 52639195185), `book-e2e` (run 52639195179) and `graph-diff` succeeded.

## Findings

- **S1 (should-fix)** `kernel/ts/src/view/view.ts:258`, `kernel/ts/src/mechanics/commerce/shared.ts:119` (`shelf`): a closed story still offers
  its shop. `shelf` asks only `exchange`, never `closed`. Case, run through the host on the property sampler with the block: close the
  story beside the shopkeeper and read the scene out. `closed.afterword` is there and `actions` is empty, yet the shop row says
  `available: true`, the Book's own button builder draws "Buy item.lamp.short, 5p", and the press saves a receipt rejected with
  `unsupported_capability`. The spec and the PR text both say no action is offered. No test pins it. Leaving the shop out of a closed
  view, with one assertion, closes it. Services and transports are clean: they ask `refusal`. The PR says the
  block is not ready for authors before slice 2, so it may land there, but not later.
- **N2 (nit)** `docs/system/mechanics.md:2274`: "every command is `invalid_state`". Through the host a press whose action is no longer in
  the view is `unsupported_capability` (`commands/invocation.ts:119`); `invalid_state` is the kernel's own answer.

The missing guard in `target()` (above) is no finding here either: `end_story` is admitted only on four events, and only commands emit them.

## What was run

1. **Random play through the real host**, the recap sampler with the ending and a three-hour wait: 169 seeds, 57 deaths, 1,508 cold
   reopens, 616 ended stories, 227 of them reopened under another kernel version; absences of hours and of three days, the wall clock set
   back. The view was equal across every reopen and the save always `ready`. The showcase with both features: 15 seeds, 10 ends, no
   death; equal.
2. **A failed and a lost commit at the closing press**, with and without a pulse in between, then five hours away: closed once, the
   clock where it stood.
3. **A trade, a sleep, a rest, a fight, an open choice at the close**: the closed fact put into 2,400 played showcase states (206
   asleep, 420 resting, 16 fighting, 152 with an open choice) and eight more samplers. Only shop rows are still offered (S1), and the
   crafting sampler's ancestry choice when none was made yet. For sleep this is the injected fact, not a real closing press.
4. **Worlds without the block**: the showcase, 12 seeds of 60 presses with clock steps, 689 accepted. Receipts, state and views have the
   same hash at this commit and at `ea9abaca3`.
5. **Start over from a closed save**, in the scene, after it and nine days later: a fresh game whose hours pass and which can end again.
6. **Twelve faults planted**, one at a time: each turned an ending test red.

## Not checked

The ending in a browser or on a phone; the compiler's mutants; any full suite; `end_story` on a rest dream (the accepted limit).

Verdict: **APPROVE WITH NOTES** (S1 in this PR, or in slice 2 before authors can use the block)

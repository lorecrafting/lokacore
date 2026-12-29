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

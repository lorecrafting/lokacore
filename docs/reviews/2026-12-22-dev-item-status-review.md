# loka-hcnlh.184.8 part 1: dev cheats hold item and apply status, independent review

- PR #933, branch `kernel/dev-item-status`, reviewed at `d56f02c25b2046010bfb8350306c3c1815846cd0`.
- Governing: [cartridge.md, Author preview](../system/cartridge.md#author-preview), [mechanics.md dev@1](../system/mechanics.md), [build-open-page.md, Why not](../design/build-open-page.md).
- CI at the head: graph-diff, book-e2e and ci success.
- Verdict: **CHANGES REQUIRED** (one blocker, one should-fix).

## Must be true

1. A host without `dev` refuses both, and no authored action can name a `dev_*` command.
2. Hold item leaves the item in one valid place, and the save reopens.
3. Apply status does what a rule's `status.apply` does, less the line.
4. A reopen and keep-my-place re-decide both.
5. `cheat.ts` is the moved code plus two operations, and its refusal words match the rule.

## Findings

- **B1 (blocker)** `kernel/ts/src/mechanics/dev/rule.ts:114-134`: holding an item that a shop offers without `stock` is accepted and saved, and the save then never opens again, also on a dev host. `custodyEvidence` (`mobile/authority/local-story/commerce-save.ts:218`) follows every such offered item through the receipts and has no case for `dev_hold_item`, so the open throws "inconsistent shop payment". Reproduced on a fresh `toolbox_showcase` game: hold `bread`, reopen. The same for `beeswax_candle`, `hall_bread`, `merchant_purse`, `yard_purse`, for `property_sampler` `lamp`, `standing_sampler` `bread`, and `theft_sampler` `purse` and `ring`. It breaks requirement 4 and the PR body's "tried with every item and status in the hash-fixture samplers". Set fact already refuses facts with this problem (`provenFacts`, `rule.ts:49`). Accept the transfer in the load proof or refuse such items; a trial case in `custodyEvidence` (destination is the body) made all 118 accepted toolbox items reopen. Add an item sweep beside the fact sweep in `dev-cheats.test.ts`.
- **S1 (should-fix)** `lib/loka/content/resolve.ex:445`: the compiler's `dev_` refusal has no test that I could find. With the prefix check deleted, `content_ferry_test` and `content_test` stay green (44 passed) and no file in `test/` names a `dev_` command, so an authored action naming `dev_hold_item` could start compiling unnoticed. The refusal does work at the head. The `run_job` test at `test/loka/content_ferry_test.exs:137` is the pattern.
- **N1 (nit)** `kernel/ts/src/mechanics/dev/rule.ts:121`: deleting the `kind !== 'item'` check leaves `dev`, `dev-cheats` and `place` tests green, so a payload whose `item` is an NPC's ref could put the NPC in the inventory.
- **N2 (nit)** `mobile/authority/local-story/invocation.ts:175`: an authored action whose key (not command) starts with `dev_` compiles and works on a release, but the preview answers `unsupported_capability`. Reproduced by renaming ferry's `coil_rope` to `dev_ice`. An author error; no shipped key does this.
- **N3 (nit)** PR body, "Refused when nothing would change": applying `poisoned` twice at the same clock is accepted twice.
- **N4 (nit)** `mobile/app/author/cheat.ts:66-70`: the apply status refusal does not name a dead body or a permanent status already on.
- **N5 (nit)** The PR shows no `/code-review` result.
- **Q1 (question)** `mobile/authority/local-story/deadline-save.ts:121` (`unbound`) looks able to refuse a held item in the same way, for a quest whose deadline has a `fact` before it is offered. By reading only: no cartridge or fixture has one. The fix for B1 should consider it.

## Checks run

- 1 holds. Both refused `unsupported_capability` without `dev`; the compiler answers `UNKNOWN_COMMAND` for an action naming either. The prefix change lets nothing new through; it newly refuses only N2's case.
- 2 and 4 fail on B1. Otherwise, each item and status alone from a fresh game, then reopened: toolbox 113 items and all 32 statuses reopen, 17 items too heavy, 4 `not_found` (corpses and body parts not yet in the world). Holding 18 items up to the carry limit, then all 32 statuses at once, also reopens. The other samplers that accept a cheat reopen, except those in B1.
- 3 holds. Both go through `statusStep` (`kernel/ts/src/mechanics/status/shared.ts:268`), which also settles the resource maxima.
- 4, keep-my-place: two items and a status recorded on toolbox replay into a new game with the same inventory and conditions.
- 5 holds except N4. The moved code differs only in a nested ternary that became `input()`.
- `dev`, `dev-cheats`, `place` and `tools` test files: 78 pass.

## Tests of the tests

Red as wanted: dropping the held, consumed or carry-limit check, the status event, or the `host.dev` gate; restoring the three-name list. Survived: N1 and S1.

## Not checked

The PR's 11 planted breaks and its five samplers that do not reopen; `craft_sampler`, `durability_sampler` and `derived_sampler` refuse every cheat from a fresh game and `escort_sampler` gave no result, so they prove nothing. Not run: a cheat during a fight, scene, escrow or on a dead body, an item in a corpse after a death, any screen, the full suites.

## Re-check at `f73090fd0942d1e0456ceb4583a6f0b87a6e1ffc`

Fix commit `864a400525b9a07d678f853c55a14b18641ca6d8`, and what it touches. CI at the head: graph-diff, book-e2e and ci success.

- **B1 fixed.** `custodyEvidence` accepts a `dev_hold_item` transfer only into the player's body and only of the named item. Each toolbox item and status, and each of `property_sampler`, `standing_sampler` and `theft_sampler`, was applied alone from a fresh game: every accepted one (130 items, 33 statuses) reopens, including the nine first found. Each of those items dropped and held again also reopens. A held `beeswax_candle` sold to its shop and bought back reopens after each trade.
- **`handled()`** keeps the old conditions in the old order; the final `return false` is the old fall-through for those six types (by reading).
- **A release still refuses first.** `receiptRecovery` tests `hasDevReceipt` as its first line (`mobile/authority/local-story/receipt-save.ts:35`), before `commerceSave`, whose only caller it is. All 163 saves above fail `save_corrupt` without `dev`.
- **S1, N1, N4 fixed; N3 corrected in the PR body.**
- **N2, Q1** stand as known limits in the PR body; agreed. No shipped key or world has either.
- **N5** open (nit): the PR shows no `/code-review` result.
- Tests of the tests: removing the new proof case, the `kind` check, the `dev_` prefix check or the release gate each turns a test red. `dev`, `dev-cheats`, `place` and `tools` test files and `content_ferry_test` pass.
- Not checked: the author's sweep of all 111 worlds and the 648 authority tests (not rerun); selling to the other three toolbox shops, which refuse the ware; any screen; a cheat during a fight or scene.
- No new finding. Verdict: **APPROVE WITH NOTES**.

## Second opinion, the save side

A second fresh reviewer, at `f73090fd0`: approved. No damaged save, and none without a cheat, passes that was refused
before. Two conditions of the new branch had no test (the item, the place); the damaged-hold test holds both, and each
turned it red. It found two ways a normal player's save is lost on `main`, neither from this PR: `loka-kgd.224`.

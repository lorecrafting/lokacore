# Review: a Buy or Sell narrates the shop's own bought/sold line (PR #847, loka-hcnlh.116)

- PR #847, branch `fix/116-shop-bought-line`. Reviewed at `b402799c5c73ddcf032ce1b5606b2dd621274592`.
- Governing: the PM ruling of 2026-11-28 in `br show loka-hcnlh.116` (replace; an unwritten `~` key falls back to the generic line, which stays quiet and compacted; old saves reopen); [book-ui.md](../system/book-ui.md) Line placement (book-ui.md:341-346); [save.md](../system/save.md#shop-recovery); [cartridge.md](../system/cartridge.md) Still to write (cartridge.md:1091-1099).
- Why a record: the receipt narration that `mobile/authority/local-story/commerce-save.ts` replays on reopen changes.
- CI at the head (`gh run list --commit b402799c5…`): ci succeeded, book-e2e succeeded. The branch is 16 commits behind main; `git merge-tree` against origin/main is clean.
- `/code-review`: not reported in the PR body.
- Verdict: **CHANGES REQUIRED** (one blocker).

## Must be true (written before the diff)

1. A Buy narrates the shop's `bought` key and a Sell its `sold` key, never the other one, when the key is written.
2. The authored line shows in place on the buy and sell pages and lands in the room log once.
3. A shop key whose text is `~` falls back to the generic `commerce.bought`/`sold` line, quiet and compacted as before.
4. Saves holding the generic line, and saves holding the bare shop key, reopen. A forged verb or actor is still `save_corrupt`.
5. There is no Elixir commerce rule, so there is no parity to check.

## Checks run

- `bin/mutate_diff.sh origin/main`: 1 row, SURVIVED, `rule.ts:40` `=== -> !==`. The script looks one import hop away, and `prices.test.ts` reaches `rule.ts` through more hops. The same swap as a hand mutant turns `kernel/ts/test/prices.test.ts` red.
- Hand mutants, all red:
  - `commerce-save.ts` `said`: the generic branch made never to match turns `two_shops.test.ts` red, and so does dropping the shop-key branch.
  - `heard.ts` without `s.merged` turns `live_region.test.ts` and `quiet_log.test.ts` red, so the quiet-merge read keeps its coverage.
- Requirements 1, 2, 4 and 5 hold. Requirement 3 does not (finding 1).
- PR claims rerun:
  - Backed: "Old saves holding the generic line still reopen" (the `two_shops.test.ts` generic-line case passes, and turns red when the branch is mutated).
  - Not backed: "an unwritten (`~`) key falls back to the generic line" (probe below).

## Findings

1. **Blocker:** `kernel/ts/src/mechanics/commerce/rule.ts:40` always emits `{ key: shop.bought|sold }`, so nothing falls back for an unwritten key.
   - Probe: the showcase with `"shop.bought": "~"`, compiled with `--allow-placeholders` (the author preview always passes it). A Buy at the chandler drew `~` on the buy page and `~` in the room log, instead of a quiet "You buy a tallow candle."
   - Scenario: a shop added in Build seeds `{prose: '~'}` for every TextKey (`kernel/ts/play/seed.ts:15`), so every Buy in a new shop shows a bare `~`.
   - The header of `mobile/app/book/live_region.test.ts:74-76` calls the fallback a follow-up, but no bead exists for it.
   - Fix: implement the ruling's fallback. The existing `said` generic branch (`commerce-save.ts:134-139`) already accepts the generic key with its actor, so a fallback that emits that form needs no save change.
2. **Nit:** the PR body does not report the developer's `/code-review` result.
3. **Nit:** the designer's amendment of the quiet rule (book-ui.md:341-346, cited as 342-346) has no bead.
4. **Question:** the shop line carries no `participants`, so a bystander's view words it as authored ("You buy it."). This is the same shape as receipts from before 2026-10-24, so it is not new to this PR.

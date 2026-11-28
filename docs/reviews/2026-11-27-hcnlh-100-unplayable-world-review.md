# Review: clock-0 shop worlds and Add dialogue's file (PR #833, loka-hcnlh.100 slice 1)

- PR #833, branch `builder/100-unplayable-world`. Reviewed at `04c96c3eee49ad4663798186fdc256b455db441a`.
- Governing: [mechanics.md, Fresh row](../system/mechanics.md) (a clock-0 world births the player's row of a currency that `transfer` moves); [save.md, Opening a story](../system/save.md) (a kernel contract change bumps `kernel_api`; `save_corrupt` is only a damaged save); [pre-production](../decisions/owner-decision-forward-development-2026-10-05.md).
- Why a record: the change alters fresh-world genesis, which save pins and the reopen audit depend on.
- CI at the head (`gh run list --commit 04c96c3e…`): ci, book-e2e and graph-diff succeeded.
- `/code-review medium`: reported in the PR body.
- Verdict: **APPROVE WITH NOTES**.

## Must be true (written before the diff)

1. A world starting at clock 0 births the player's row for a shop's currency, so Buy can pay and `commerceSave`'s balance audit agrees on reopen.
2. The Fresh row in mechanics.md says so.
3. No other cartridge's genesis or frozen hash moves: only clock-0 worlds whose shop currency was not already spent.
4. `kernel_api` follows save.md's rule. No save that opened before now fails, and nothing is silently deleted.
5. Add dialogue writes npc and roles into the dialogue's own file, and the caller opens that file.
6. Each fix has a test that goes red without it.

## Checks run

- F1 repro: a scratch authority test (gift.test.ts harness: compile, `newWorld`, `openStory` on real SQLite, then cold reopen) on a copy of walk_blank.
  - At the head: open succeeds, reopen succeeds, and a reopen after a Buy succeeds.
  - With the `npc.shop` line deleted from `spent`: the first open already returns `{"kind":"save_corrupt"}`. This matches the walker's report.
  - Requirement 1 holds for the save. For Buy, see finding 1.
- The `npc.shop` line deleted, prices.test.ts: the new test fails with `{"kind":"rejected","error":{"code":"insufficient_resource"}}`. This is the PR's red control, rerun.
- mapedit.ts:199 reverted to `told.files?.[0]`: the new author_mapedit test fails. This is the PR's red control, rerun.
- `bin/mutate_diff.sh origin/main` (detached worktree): 1 mutant, red-narrow at fresh.ts:173 `===`→`!==`. This matches the handback's table.
- Shop cartridges: prices, property, standing and toolbox_showcase start at 25200, theft at 64800. None is at clock 0, so requirement 3 holds; the green CI hash fixtures back it.
- Caller: `thing.tsx:107` opens `def:${await ed.talk(...)}`. Requirement 5 holds.
- Cites rerun: `authority.ts:105` maps a failed load to `save_corrupt`, and `store.ts:132` swallows `unreadable`. Both match.

## Findings

1. **Should-fix (PR text and bead), not code.** At the head walk_blank still refuses Buy, with `insufficient_resource`. The cause is a second one:
   - `npc_1` starts at 10 with `resource_1` maximum 10.
   - `transfer` refuses because the seller would go over its maximum (`resource.ts:235`).
   - commerce reports this as the buyer unable to pay (`commerce/shared.ts:99`).
   - With the maximum raised to 100, Buy is accepted.
   - Scenario: the PM tells the owner "walk_blank plays", the owner presses Buy, and is told they cannot afford a 1-penny candle while holding 10.
   - Disposition: correct the PR's F1 claim, and file a bead for the misleading refusal (engine, pre-existing). The cap itself is author data, so it is a nit.
2. **Nit.** The PR cites 70aedd284 as the no-bump precedent. That commit shipped inside batch m14, which itself bumped `kernel_api` (1.105/1.106), so it does not back the claim.
   - No bump still does no harm. An affected world never wrote an openable save before the fix (its first open was `save_corrupt`), and every other world's genesis is unchanged. So no save that opened before now changes.
   - Whether a genesis change counts as a "kernel contract change" under save.md:19 is a PM question.
3. **Nit.** `mechanics.md:35` (A fresh world) still names only the wage row. The Fresh row at :3119 now lists shop, service, transport and dialogue currencies, so the two clauses disagree.

# loka-kgd.224: shop custody recovery, second independent review

- PR #935, branch `kernel/shop-custody`, reviewed at `36e9c62c7c52da2d0f3a11c658f9a875e1f5431d`.
- Governing: [save.md, Shop recovery](../system/save.md), [mechanics.md, Replenish on an event](../system/mechanics.md#replenish-on-an-event-homestead-hs-1), [Narration variety](../system/mechanics.md#narration-variety-and-visit-tiers-toolbox-row-w7).
- CI at the head: green (19 success, 2 skipped).
- Verdict: **CHANGES REQUIRED** (two blockers). Both refuse honest saves, both already do so on `origin/main`, and no committed cartridge reaches either yet. They are the fault this change sets out to remove.

## Must be true

1. Every accepted receipt the kernel can write passes, in any legal cartridge.
2. Ware and coin run unbroken from the authored start to the saved rows.
3. A price is paid exactly, once, by the command that owes it.
4. A Buy or Sell itself moves only its own ware and coin.
5. What is loosened is named in the PR or `save.md`.

## Findings

- **B1 (blocker)** `mobile/authority/local-story/commerce-save.ts:132` (`said`, refused at `:172`): a sale whose line has `alternates` loses the save. `vary` (`kernel/ts/src/mechanics/alternates.ts:9`) commits an alternate's key in place of the shop's, and `said` takes only the shop's own key or the generic one. Reproduced on `toolbox_showcase` with alternates on `shop.bought`: buy and sell bread three times at Nell, reopen, `save_corrupt`; the same with `shop.sold`. Without the alternates the same play opens. The cartridge compiles without a diagnostic. Accept the key or any of its declared alternates, with that play as the test.
- **B2 (blocker)** `mobile/authority/local-story/commerce-save.ts:92-97` (`startingBalances`, refused at `:73`): a spawned NPC with a purse loses the save of any world with a shop in that coin. The purse is counted for every NPC in the final world, but a birth writes no coin row (only `kernel/ts/src/runtime/fresh.ts:206` reads `resource_starts`), so the end comparison meets no row. Reproduced by giving the toolbox `hen` template `resource_starts: {pennies: 2}`: buy bread, wait 60 seconds, reopen, `save_corrupt`. Without the purse it opens. It compiles without a diagnostic. The comment in `settle` says a spawned purse "is not followed", which is not so here. Take the starts from the fresh world's entities, as `offerCustody` does.

## Ways a receipt holds a move of a ware or coin

| Source | Group, order, `at` | Honest one accepted |
|---|---|---|
| Buy, Sell | ware, payer, payee; group 0; no `at` | yes, but B1 |
| Service, bank, barter, stock debit, meal | fee and bank pairs in order, then lone moves; group 0; no `at` | yes |
| Crossing | fare pair, then body and followers; group 0; none when waived | yes |
| Take, Drop, Put, Give, Wear, Remove, corpse recovery, dev hold | the named item first; group 0 | yes |
| Harvest, craft, arrest, crow, expedition, scripted action, spell | group 0; no `at` | yes |
| Talk answer | ware and paid pair, group 0; a failed test pays none | yes |
| Rule: item move, restock | the item's last writer's group, so it can be 0 | yes |
| Rule: coin | the purse's last writer's group; always `at` | yes |
| Jobs: combat, death, decay, wages, bleed, status, water, schedule, patrol | later groups, or relabelled to the lowest; some with `at` | yes |
| Birth | moved in from nowhere; no coin row | no with a purse, B2 |

## Evidence

- All 53 committed transcripts replayed through `commerceSave`: 53 accepted here and on main.
- Random play from shop rooms: 63 of 63 accepted by both. With rules paying and taking coin: 20 of 20 accepted here, 14 of 20 on main. Random play never bought or sold; those paths rest on the driven plays above and the PR's tests.
- Nine planted breaks of `commerce-save.ts` (coin and ware continuity, leftover price, a sale's other coin and ware, first move, `at`, waived fare, failed test) each turned at least one of the six shop test files red.
- Damaged saves main refused that now open: extra lines after a sale's first, a ware moved by any other command, rule-stamped coin on any receipt, a paid answer rewritten as failed, a paid crossing as waived. All fall under the PR body's "What is looser". No finding. By reading, not by play.
- Saves written on main: the kernel is unchanged, so receipts have the same shape. No case found that main opens and this head refuses.
- Not run: the whole authority suite, a phone save.

## Re-check of the fixes

- Reviewed: fix commit `0d614a781`, at tip `c14ce8346` (not pushed then, so no CI for it). Scope: the fix and its direct callers.
- **B1 closed.** `said` varies the shop's line and the generic one with the command's id, by the same `vary` the engine commits with. Played again on `toolbox_showcase`, three rounds of buy and sell each, all reopen: alternates on `shop.bought`; on `shop.sold`; on `commerce.bought` and `commerce.sold` with the shop's own text unwritten; each line an alternate of the other; a rule's status line after a varied one. Alternates were told in each.
- **B2 closed.** Purses come from the rows of the fresh world, and only a new game writes a purse row (births write `hp` only). Played again, all reopen: the hen with a purse, over a later birth too; a spawned purse holder killed; a fixed purse holder killed while a rule pays coin; a spawned template with a shop, with and without a purse (it refuses to buy, `insufficient_resource`). No structure adds an NPC.
- **Tests bite.** Over `shop_custody.test.ts` and `transport.test.ts` (22 pass clean), each planted break turns exactly its own new test red: the old balances, no `vary`, any line accepted, the crossing's fare check removed.
- **N1 (nit)** `mobile/authority/local-story/commerce-save.ts:139`: a shop's own line is now compared by key and participants only, so a damaged receipt whose line has an extra field, such as `short`, opens; main refused it. No ware or coin is affected.
- Not run by me: the whole authority suite (the author reports 668 pass), a phone save.
- Final verdict: **APPROVE WITH NOTES** (one nit, no change needed to merge).

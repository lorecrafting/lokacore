# loka-kgd.224: shop recovery follows any cause, independent review

- PR #935, branch `kernel/shop-custody`, reviewed at `36e9c62c7c52da2d0f3a11c658f9a875e1f5431d`.
- Governing: [save.md, Shop recovery](../system/save.md), [mechanics.md](../system/mechanics.md) (commerce B3, W7, W11, row 25, hs-1, transport waivers).
- CI at the head: graph-diff, book-e2e and ci success.
- Verdict: **APPROVE** after the [re-check](#re-check-of-0d614a781-branch-tip-c14ce8346); at first CHANGES REQUIRED (one blocker, a missing test; two should-fix, both older than this PR).

## Must be true

1. Every save the game itself wrote reopens, whatever moved the ware or coin.
2. Each ware and each purse is followed without a gap from its start to the saved rows.
3. A price that is due is paid exactly, once, by the command that owes it.
4. The item a command names moves first, as the command says.
5. A receipt edited so that 2, 3 or 4 fails is refused.

## Findings

- **B1 (blocker, test only)** `mobile/authority/local-story/commerce-save.ts:188`: no test holds the exact fare. With `!money.some(own)` replaced by `true` (no crossing ever owes a fare), `shop_custody`, `service`, `transport`, `gift` and `dream` stay green, and no other test under `mobile/authority` names a transport. The code is right: in a scratch world where a shop trades in the fare's coin, a paid crossing with its stored `quoted_fare` changed from 3 to 2 is refused at the head and on main, and opens with the mutant. The new transport test covers only the waived crossing. That scratch case is the missing test. It also makes the PR's "each new line has a planted break that turns a test red" untrue for this line.
- **S1 (should-fix, also on main)** `commerce-save.ts:92-98`: a population's NPC template with a purse in a shop's coin makes every save unopenable. `resource_starts: {pennies: 2}` on the showcase's `goblin` compiles; one `look`, then reopen, gives `save_corrupt`. A spawned NPC keeps the template's `resource_starts` but gets no purse row (`kernel/ts/src/runtime/created.ts:102`), so 2 is expected and nothing is found. The goblins born with the new game are enough. The comment at `:324`, "a spawned one's purse is not followed", is wrong for these. Following only the NPCs that have a purse row fixed it in a scratch run; reading the fresh world's rows would do the same without trusting the save.
- **S2 (should-fix, also on main)** `commerce-save.ts:132,170`: a shop line with [alternates](../system/mechanics.md#narration-variety-and-visit-tiers-toolbox-row-w7) loses the save. `alternates: {"shop.bought": [...]}` compiles, one Buy commits an alternate's key, and `said` accepts only the shop's own key, so the reopen gives `save_corrupt`. Reproduced; with the key put back it opens. W7 lets every committed line vary, so `said` should accept the key or one of its alternates.

## Checks run

- Reopened after real play, all pass: bank deposit and withdraw, alone and around a Buy and a Sell; a craft that uses up a ware; an action that pays and takes coin; a shopkeeper killed holding its ware; the player killed by a rule on a Buy or a Drop, with one or two shops in the same coin; hireling wages over elapsed time, then a Sell; births with no purse.
- By reading only, no defect found: quest rewards, patrol, status effects on coin, crow, scene choices, trade jobs. Death takes no coin.
- Mutants of `commerce-save.ts` against the five test files: exact pay skipped, unpaid price let pass, pair advance dropped, purse chain skipped, and later moves refused each turn a test red. The fare mutant does not (B1).
- The five test files pass unmodified. The whole authority suite was not rerun.
- `at`: every coin move a rule makes goes through `pooled` and is stamped; a command's own payment (`transfer`, `pay`) never is. Hireling wages (`kernel/ts/src/mechanics/escort/job.ts:40-75`) are not stamped, but they are a job's, in receipts that owe no price, so nothing misreads them.

## Looser than main, judged acceptable

A receipt can now give a false cause for a move that still follows on: a paid crossing rewritten as waived, a priced service or answer with both coin moves removed, a priced answer marked `check_failed`, a ware moved by a command that names no item. Each needs the later receipts and the saved rows edited to agree. It gains a player nothing over editing the rows of their own local save, and accidental damage still breaks the chain.

## Re-check of `0d614a781` (branch tip `c14ce8346`)

Verdict: **APPROVE**. The fix commit and its direct callers only; the branch is not pushed, so there is no CI result for this tip.

- **B1 closed.** `transport.test.ts` "a crossing recorded at another fare is save_corrupt where a shop trades in it" turns red with the original mutant (`!money.some(own)` to `true`).
- **S1 closed.** `startingBalances` follows only the purse rows of the fresh world, which come from authored starts and not from the save. Following the template's start again turns "a world whose spawned creatures carry coin" red.
- **S2 closed.** `said` runs both line forms through the same `vary`, with the same command id, that `runtime/proposal.ts:113` commits with, so it accepts only the wording that command picks. Dropping `vary`, or accepting any line, turns "a sale told in other words, and no others" red.
- `shop_custody` and `transport` pass (22 tests), and five mutants of the new lines each turn a test red. The author's 668-test run was not repeated.
- **Q1 (question, on main, outside this PR)** `mobile/authority/local-story/narration.ts:251-252`: a committed Bandage must have exactly one line with the item's own key. By reading only, `alternates` on that key, or a rule that says more, would throw here as S2 did. Worth its own issue; not played.

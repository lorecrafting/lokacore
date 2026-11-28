# Review: dev Start over for a save that does not restore; purse_full refusal cause (PR #840, loka-hcnlh.110, loka-hcnlh.107)

- PR #840, branch `builder/110-107-dev-recovery`. Reviewed at `05f37a9c37153632431163a972a3c3be2be318d2`.
- Governing: [save.md](../system/save.md) refusals table (`cartridge_error` row, save.md:38) and its kernel_api rule (save.md:19); [protocol.md](../system/protocol.md) RefusalCause carriers (protocol.md:723-729); `protocol/error.schema.json` RefusalCause.
- Why a record: the slice widens a closed protocol enum (RefusalCause gains `purse_full`; ShopAction gains `cause`).
- CI at the head (`gh run list --commit 05f37a9c…`): graph-diff, book-e2e and ci all succeeded.
- `/code-review medium`: reported in the PR body.
- Verdict: **CHANGES REQUIRED** (one should-fix: the kernel_api bump).

## Must be true (written before the diff)

1. In dev, a save whose rows parse but do not restore is `cartridge_error` with Start over; Start over writes a fresh save of the same world only after confirmation and never touches world files.
2. A cartridge that does not load, build or draw still offers no Start over.
3. The message drops the `malformed JSON: ` tag and names the cause.
4. Release builds and real `save_corrupt` are unchanged.
5. No silent loop back into the error.
6. A payee at its maximum refuses with cause `purse_full`; a short payer stays plain `insufficient_resource`; the shelf projection and the rule agree.
7. The new player-visible word is a `~` placeholder, listed for the owner.
8. The enum change has regenerated contracts, a kernel_api bump (save.md:19), and this record.

## Checks run

- Focused files green: kernel `test/prices.test.ts`; mobile `cartridge-error.test.ts`, `save_error.test.ts`, `book/reasons.test.ts`.
- Hand mutants, each red on a named assertion: shared.ts:48 `>` to `>=`; shared.ts:47 payer check dropped ("a full purse refuses with cause purse_full..."); store.ts:155 `.replace` dropped ("in dev a receipt newer than the head is cartridge_error"); authority.ts:110 bare object instead of `refuse()`.
- PR claims rerun, both red as claimed: authority.ts at origin/main ("...starts over in place"); words.ts at origin/main ("...a pending Start over says it was not confirmed").
- Confirmation: App.tsx SaveError Start over goes through `shell.confirm`; the panel `jumpTo` path needs a game, which a cartridge_error has not. Requirements 1, 2, 4 and 5 hold.
- Warden Combat/Schedule flake: not run (focused files only), not seen.

## Findings

1. **Should-fix:** `kernel/ts/src/runtime/world.ts:110` stays `'1.159'`. save.md:19: "A kernel contract change bumps kernel_api". The same-shape precedent f288a823a (sanctuary cause) bumped kernel_api and re-pinned the `mobile/app/stories/live/*.sql` stories (7 carry 1.159 now). Scenario: a client or save pinned to 1.159 (authority.ts:101 compares pins) receives `purse_full`, outside the 1.159 RefusalCause enum, and nothing in the pin says the contract changed. Fix: bump, and re-pin the live stories.
2. **Should-fix (file, not build):** `mobile/app/book/Shelf.tsx:47` with `words.ts:155`. The greyed buy line ignores `cause`, so a buyer with the coins facing a full purse still reads "can't afford", the blame .107 names. book-ui.md:586 is unchanged, so this is follow-up work, but no bead exists for it: file one.
3. **Owner word owed:** `mobile/app/book/words.ts:129` `purse_full: '~'`.
4. **Nit (author-side):** `mobile/authority/local-story/session.ts:307`. If a fresh world also fails to restore, Start over keeps the `cartridge_error` kind with the message "save corrupt".
5. **Nit (author-side):** `kernel/ts/src/mechanics/commerce/shared.ts:42-49`. `unpaid` labels any other transfer failure (a source with gain or regen, an invalid override) as `purse_full` when the payee is also at its maximum.

## Re-check: fix round `05f37a9c3..302e1882b`

- Reviewed at `302e1882bc9ee0306c327044643e4069f705e9de`, fix commit 302e1882b only (merge 1e359ac99 from origin/main excluded): shared.ts, resource.ts, world.ts, save.ts, prices.test.ts, cartridge-error.test.ts, seven live stories.
- CI at the head (`gh run list --commit 302e1882b…`): graph-diff, book-e2e and ci all succeeded.
- Breaks, each red on its named test: shared.ts `unpaid` calling `transfer(..., true)` ("a full purse refuses with cause purse_full..."); shared.ts and resource.ts at 05f37a9c3, the old `unpaid` (the same test, on the new gain-with-full-purse row); save.ts `why ?? 'save corrupt'` to `'save corrupt'` ("a mid-play reload ... is save_corrupt naming the cause").

Dispositions:

1. Should-fix (kernel_api): **fixed.** world.ts:110 is `'1.160'`, main + 1 (main and the merge are at 1.159). All seven `mobile/app/stories/live/*.sql` re-pinned; no 1.159 pin left there (the two in book-ui.md and protocol.md date earlier features).
2. Should-fix (Shelf "can't afford"): **filed** as loka-hcnlh.115.
3. Owner word `purse_full: '~'`: open, for the owner.
4. Nit (session.ts:307 "save corrupt"): **fixed.** save.ts `adopt` keeps the CartridgeError's text. Release never throws CartridgeError, so its message is unchanged.
5. Nit (`unpaid` mislabels): **fixed.** `unpaid` reruns `transfer` with the payee's cap off (resource.ts `capped`), so `purse_full` means the cap alone refused. Same argument order and `levels` as the failed call.

New nit, author-side: save.ts:125 now puts the cause text into the error that session.ts `startOver` tests with store.ts:219 `corrupt()` (`/malformed(?! JSON)/`). A check message containing "malformed" (other than the stripped tag) would route a failed dev Start over to `remove()` plus `reopen()`. Only the fresh save just written is lost; the user had already confirmed replacing the old one.

Re-check verdict: **APPROVE WITH NOTES**

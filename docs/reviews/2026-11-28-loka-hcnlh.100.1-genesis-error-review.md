# Review: dev cartridge_error instead of "save is damaged" (PR #836, loka-hcnlh.100.1)

- PR #836, branch `builder/100b-genesis-error`. Reviewed at `f09ff22972e9fe2b75148ce40a05c6d27bdaa8a0`.
- Governing: [save.md refusals table](../system/save.md) (new `cartridge_error` row, save.md:38; quest paragraph, save.md:28), [book-ui.md save-error screen and author mode](../system/book-ui.md).
- Why a record: the slice changes the save contract (a new refusal kind).
- CI at the head (`gh run list --commit f09ff229…`): graph-diff and book-e2e succeeded; ci was in progress.
- `/code-review medium`: reported in the PR body.
- Verdict: **CHANGES REQUIRED**.

## Must be true (written before the diff)

1. In dev, a cartridge or genesis failure gets its own reply carrying the real error text.
2. That path writes nothing: no save is created, replaced or deleted.
3. It offers no new game (no Start over).
4. Build (strip, Worlds, sheets, Recent) is reachable on that screen.
5. A really unreadable save still shows "The save is damaged".
6. Release builds keep their screens and words.
7. The save.md row describes what the code does.
8. A test fails if a genesis failure shows the save-damaged screen.
9. kernel_api follows the contract rules (a client-side kind: no bump).
10. Cherry-pick: New counts only the kind's own file as made (mapedit.ts:190).

## Checks run

- Narrow mutants (`bin/mutate.sh`, cartridge-error.test.ts plus save_error.test.ts), all red-narrow: session.ts:90 `if (!dev) throw e` to `throw e`; store.ts:213 cartridge_error guard to `true`; words.ts:52 kind renamed; authority.ts:109 `instanceof CartridgeError` to `false`.
- PR body claims rerun, both red-narrow as claimed: store.ts:146 dev throw dropped; save.ts:121 to `throw e`.
- Browser, author stack on private ports, doors_sampler artifact with its sha256 zeroed: the dev page shows the new headline and the real CONTENT_HASH_MISMATCH text; the Build strip is above it; Build opens Notebook, Map, Checks; Notebook lists Contents, World, Recent and every sheet. Requirement 4 holds.
- mapedit.ts:190 `!==` to `===`: red-narrow on author_mapedit.test.ts, as claimed. Requirement 10 holds.
- walk_blank class, throwaway test (removed): prices_sampler with `calendar.start = 0` and #833's fresh.ts shop clause disabled, opened then reopened in dev through `openGame`: the reopen refuses `{"kind":"save_corrupt"}`. With #833's fix in place the reopen succeeds.
- Release paths (`built` rethrows raw, `restored` throws SyntaxError, `adopt`) read as before. Requirements 5, 6 and 9 hold.

## Findings

1. **Blocker:** `mobile/authority/local-story/store.ts:149` and `:135`. The PM ruling names store.ts:132 (main), the `unreadable` catch that swallowed walk_blank's commerce audit; it is unchanged. `receiptRecovery` throws `SyntaxError('malformed JSON: inconsistent shop payment')` (commerce-save.ts:24), `load` returns undefined, and authority.ts answers `save_corrupt`. Demonstrated above: the #833 genesis bug, reopened in dev, still shows "The save is damaged" although every row parses. The new tests cover a hash mismatch and a stranger id, not this motivating path, so the owner's "a test fails if a genesis failure shows save-damaged" is unmet for it. The PR body lists the narrowing as "Fixed", not disputed. Either type the receipt failure in dev (with a test on this path), or get a PM ruling that it stays `save_corrupt` and narrow save.md:38.
2. **Should-fix:** `mobile/authority/local-story/session.ts:107-109`. A dev first-screen throw is found by `checked()` only after `openStory` has written. On an empty db, the first save is written. On a cartridge edit, the old save is pinned to another hash, so App.tsx:245 auto-renews (`startOver`, which replaces the rows) before `checked` throws. In both cases SaveError.tsx:22 says "The save and the files are untouched" and save.md:38 sits under "Refusals, nothing written": both are false. Fix: in dev, run `built(host.dev, () => gameView(fresh))` before `openStory`.
3. **Nit:** store.ts:146. A same-hash save that parses but does not restore (hand-edited, or after a kernel change) offers no Start over; the only way out is editing a file.
4. **Nit:** session.ts:91. `new Error(String(e))` drops the stack, so a genesis TypeError loses its file:line, which the owner asked for ("file when known").
5. **Nit:** book-ui.md is not amended. Its save-error rule (one plain sentence, no raw code) conflicts with the raw JSON diagnostic shown, and author words belong in mobile/app/author/, not book/words.ts:52. The words are placeholders and go to the designer.
6. **Nit:** save.md:38 says "does not compile". A compile failure never reaches the app: author.ts keeps the last good artifact.

# loka-mgcff.20: no Build in a tab whose save another tab has open, independent review (Build)

- PR #979, branch `builder/final-13-tabs`, reviewed at `e5c6919d26e8e84f84b7a091f402b34905500cbb`, base `e0ca287ac`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only); the final review's finding F14.
- CI at that commit: `ci` **failed** (`mobile (1)`, and so `ci-green`); `book-e2e` and `graph-diff` succeeded.

## Must be true

1. Of two tabs at one address, at most one has Build. Holds in every state tried.
2. The tab that has the save has Build, and Try again brings it back once the other has gone. Holds; see S3 and N1 for which tab that is.
3. Two tabs never write over each other's words (title and PR body). **Does not hold** at two addresses: S2.
4. Build stays over every other save that does not open. Holds by reading; no test found: S1.
5. Nothing changes for a player or without `?dev=1`. Holds, by reading: `Building` is undefined there, so `book` is returned as before.
6. The rule of hooks. Holds, by reading: no hook was added, and the early returns come after all of them.

## Findings

- **B1 (blocker)** `mobile/app/App.tsx:35`: the new import breaks a unit test, and CI is red for it.
  `node --test chapter.test.ts` in `mobile/app`: 5 pass, 1 fails, `the app opens and replaces only its showcase save, ...`
  (`mobile/app/chapter.test.ts:45`), with `AssertionError: ./book/words.ts`. The CI job fails in the same test with the same error.
  That test hands `App.tsx` its modules from a table, which has no `./book/words.ts`. With the base's `App.tsx` all 6 pass;
  so they do at this head with `'./book/words.ts': { locked: () => false }` added beside each `./book/labels.ts` entry.
- **S1 (should-fix)** `mobile/app/App.tsx:284`: no test I ran holds "every other save that does not open keeps Build over it" (PR body).
  With `const elsewhere = !game`, Build is gone over a broken cartridge too, where the author needs it to mend the file. The new
  browser case and the 1057 unit tests of the files naming `locked`, `SaveError` or `App.tsx` stay green.
- **S2 (should-fix)** the title and PR body say "never"; it is so only at one address. The save's lock belongs to an origin, so
  `localhost` and `127.0.0.1` each open their own save and both have Build. Both on the oilskin's Name, tab two's cursor in the box:
  tab one saves `an oilskin coat ONE`; tab two still shows `an oilskin coat`; type ` TWO` there and leave it. The file reads
  `an oilskin coat TWO`, with no refusal. With the cursor elsewhere, tab two follows and nothing is lost.
  `docs/guides/writing-the-game.md:42` and `:57` give the computer and the paired phone two such addresses (that pair was not run).
  Not caused by this change: narrow the claim to one address and keep an issue for the rest.
- **S3 (should-fix, or an accepted limit written down)** `mobile/app/App.tsx:284`: an edit that reloads the page can hand Build to the other tab.
  Both tabs reload, and the first to take the save has Build. Two tabs open, ten such changes to a file: at the fifth the
  tab that had Build got the lock sentence, and the other got Build. Never both, never neither. By reading, drafts not yet
  written stay in the first tab's session storage, so they are out of reach there until the other tab closes and Try again is pressed.
- **N1 (nit)** `docs/system/book-ui.md:758`: "the one that is open edits" is not so when that one is a Book without `?dev=1` at the
  same address: it holds the save and has no Build, so neither tab has it. Before this change the second had it. Closing the first is the way back.
- **N2 (nit)** `mobile/app/tests/build.ts:182`: the count of `/edit$/` buttons cannot fail. With the guard taken out, it is 0 as well.
- **N3 (nit)** `mobile/app/tests/build.ts:168`: the case says the first tab "keeps its words", and reads and writes none.
- **N4 (nit)** the PR body gives no `/code-review` result.
- **Q1 (question)** `mobile/app/book/words.ts:42`: does Firefox's message for a held save match `locked`? The comment names Chrome's and
  Safari's only. If not, the second tab there keeps Build, as before this change.

## Faults planted

| Fault | Caught by |
|---|---|
| `!elsewhere` dropped at `App.tsx:297` | the new browser case, "Build edits there too" |
| `elsewhere = !game` | nothing run (S1) |
| `locked` no longer knows Chrome's message | the unit test of Try again on the other-tab lock; the new case too, only by its 300 s limit |

## Also run

- Chrome: eight quick reloads and a Back from another page kept Build; a Back after a second tab took the save showed the lock without Build, and Try again brought it back once that tab closed.
- Playwright's WebKit with a kept profile: the second tab showed the lock sentence and no Build; Try again brought Build back after the first went.
- The new case passed both times at this head (about 63 s with a cold bundle, 12 s warm).

Not checked: Firefox, Safari itself, a real phone, a real crash, a page that holds the save longer than the open's retries (about 1.8 s), a
tab copied with the browser's Duplicate, New world and switching worlds with two tabs, S3's drafts, and the whole suites.

Verdict: **CHANGES REQUIRED**

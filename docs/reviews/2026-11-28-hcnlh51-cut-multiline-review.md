# Review: each line of a many-line .cut page opens and saves its own line (PR #844, loka-hcnlh.51)

- PR #844, branch `builder/51-cut-multiline`. Reviewed at `13664ef9dab211f2d2913817f5bda29fd45f192b`.
- Governing: [book-ui.md](../system/book-ui.md) ScenePage (book-ui.md:1521-1522) and walk keys (book-ui.md:937-940); [cartridge.md](../system/cartridge.md) `/edit` (cartridge.md:1046-1047).
- Why a record: the author protocol's `/edit` gains an optional `shown` (cartridge.md:1047, consumed at `kernel/ts/play/editing.ts:84`). It is a dev-only, optional request field, so no kernel_api bump is asked for.
- CI at the head (`gh run list --commit 13664ef9…`): graph-diff succeeded; ci and book-e2e were in progress.
- `/code-review medium`: reported in the PR body.
- Verdict: **CHANGES REQUIRED** (one blocker, one should-fix).

## Must be true (written before the diff)

1. Pressing line i of a many-line page asks `/line` for line i only, and the save writes only that `file:line`.
2. The page keeps its real key `scene.X.steps.N.text`. No per-line key reaches the optimistic save, the unconfirmed mark, Undo, `/open` or Checks `go()`.
3. Room text never resolves to a page key, so a room line with identical words never writes the `.cut`.
4. Every line is a screen-reader and keyboard target, the walk keys included.
5. Single-line pages and a room's many-line words stay one press.

## Checks run

- Focused files green: mobile `author/cutpage.test.ts`, `field.test.ts`, `page.test.ts`, `talk.test.ts`; kernel `test/told.test.ts`. No full `mutate_diff` was run (per the brief).
- Hand mutants:
  - Red: `pagelines.tsx` withLine `n === i` changed to `n === 0`; lineOf `[i]` changed to `[0]`; `field.tsx:286` Undo stores `at.words` instead of the whole page; `field.tsx:133` without `PAGE.test(key) &&` (room words split).
  - **SURVIVED:** `page.ts:53` `length - 1` changed to `length`; `field.tsx:133` without `&& shown.includes('\n')`.
- PR claims rerun:
  - Backed: `field.tsx:226` `edit(h, key)` turns `cutpage.test.ts:93` red; reverting `editing.ts:84` turns `told.test.ts:221` red.
  - Not backed: the comment on `cutpage.test.ts:93` says the test breaks on `page.ts` `lineAt`. The test calls `opens(WORDS, 2)` directly, so it never runs `lineAt`.
- Requirements 1, 2, 3 and 5 hold:
  - `prose.ts` `own()` keeps only hits from the key's own file.
  - The unconfirmed mark is keyed by the page and shown on every row.
  - Undo stores the whole old page.
- Requirement 4 holds for Tab (each row renders as `<button>`) but not for the walk keys (finding 2).
- RN-web render (`renderToStaticMarkup`): the many-line outer Text is a plain `<div dir="auto">`, with no tabindex and no role.

## Findings

1. **Blocker:** `mobile/app/author/build/page.ts:45-53` `lineAt` is untested.
   - Scenario: `lineAt` returns 0, or is off by one. The suite stays green, and a double-click on line 3 outside Build opens line 1, which is the original bug on that path.
   - Fix: a stubbed `getSelection`/`createRange` in page.test.ts's stand-in document, or a pure text-before-selection helper with a test.
2. **Should-fix:** the walk keys stall on a many-line page.
   - Cites: `mobile/app/author/build/field.tsx:159`, `field.tsx:182-186` and `page.ts:34-36`, against book-ui.md:938-940 ("takes focus, and Enter or Space opens its field").
   - Cause: a many-line page's `box` is the outer Text, which has no role or tabindex. `walkable()` returns that element, and `next.focus()` does nothing on it.
   - Scenario: `}` reaches the page, focus stays where it was, and every further `}` picks the same target, so the walk never passes the page. Enter does not open anything there.
   - The surviving `field.tsx:133` mutant shows the same gap for single-line pages: no test asserts that a `walkable()` element is focusable or pressable.
   - Fix: one test that does assert this.
3. **Nit (author-side):** `mobile/app/author/panel.tsx:226`.
   - Cause: a Build click on a row now reads one line's `textContent`.
   - Scenario: a room is bound to identical words, so the panel selects the room key, and Alt-click opens the room's file. Nothing is written.
- Accepted as the PR's own open items: duplicate line words get a 400; "Keep mine" does not re-find the line; a line field takes the default height; drawn and said lines are split separately.

## Re-check: fix round `13664ef9..4bf824d96`

- Reviewed at `4bf824d96665473168f5bd0a1889834ddb297884`, commits 445c76fc9, 6259b6b89, 4bf824d96 only. Excluded: the designer's doc commit 4e62b32b2 and the merge 090465923.
- CI at the head (`gh run list --commit 4bf824d96…`): graph-diff, ci and book-e2e all succeeded.
- Focused files green: `cutpage`, `field`, `page`, `talk`, `build` and `wide` tests.

### Dispositions

1. **Blocker 1 fixed.**
   - `mobile/app/author/page.test.ts:155` drives `lineAt` through a stubbed `getSelection`/`createRange`.
   - Red with `page.ts:53` changed to `length`, and red with `return 0`.
   - The comment on `cutpage.test.ts:91` no longer claims to cover `lineAt`.
2. **Should-fix 2 fixed.**
   - Each row registers its own walk box (`field.tsx:145`, `pagelines.tsx:52`). The page's outer box is now flagged out of `walkable()` (`field.tsx:148`, `label || many`).
   - `cutpage.test.ts:105` checks that each walked element is a button whose Enter asks `/line` for its own line. It also checks that a one-line page keeps its single press.
   - Each of these breaks turns the test red:
     - the outer box walked again;
     - a row's `ref` dropped;
     - `many` without the newline check (the earlier surviving mutant).
   - Non-page lines are unchanged: their call is still `box(key, blank, label)`. Flagging every box as a label turns `build`/`wide` red.
3. **Designer height should-fix fixed.**
   - `field.tsx:199` measures line i's own box.
   - `cutpage.test.ts` asserts the opened field keeps line i's height. Red with `boxes.get(key)`.
4. **Nit 3** (`panel.tsx:226`): left open, as agreed.

Verdict: **APPROVE WITH NOTES** (nit 3 open).

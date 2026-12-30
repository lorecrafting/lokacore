# loka-mgcff.32: words typed in Build are saved, or their box says they are not, independent review (Build)

- PR #997, branch `builder/words-unsaved`, reviewed at `58832e362`, `b8d886ce8` and `b0f282f8ee221559b99c4f8d75ca04cf2bd39cbe`.
- Governing: [book-ui.md](../system/book-ui.md), "Author mode". No save, protocol or kernel contract changes; the PM asked for a record.
- CI at `b0f282f8e`: `ci`, `book-e2e` and `graph-diff` succeeded; `builder (unsaved)` took 8 min 14 s.

## Findings of the first two rounds

- **B1 (blocker), settled.** `form.tsx` `typed`: `Not saved.` coming or going made the box anew, and the cursor was lost. With the fix
  undone, `build_typing.ts:359` is red.
- **B2 (blocker), settled.** `ahead.ts` `land` took the cursor from the box the author was in.
- **B3 (blocker), settled.** `build_unsaved.ts`: `ending` and `behaviour` failed at 390 after 1280. Green on CI.
- **S1 (should-fix), settled.** `Not saved.` was drawn as a press went down and moved the row under it.
- **S2 (should-fix), settled.** `pressing() ||` in `land` was pinned by no test.
- **B4 (red CI at `b8d886ce8`), settled.** A redraw put the caret of a box not yet typed in at 0, so ` and dented` was saved before `dull`.
  `hold.ts` `redrawn` puts it back: at 7x slower and 390 wide, 3 of 3 (8 of 8 failed before).

## Open at `b0f282f8e`

- **S3 (should-fix)** `mobile/app/author/build/ahead.ts:171`, `:192`: `land` still moves the caret of the box the author is in to the end of
  the words. New item, name, Enter, `dull grey fast`, click after `dull `: when the words land (under a second on a server not slowed) the
  caret goes from 5 to 14, and `ZZ` is saved as `dull grey fastZZ`. A double-clicked word loses its selection, so what is typed is added
  at the end and does not replace it. Seen at 1280 and 390. No letter is lost. Main is wrong here too (caret at 0). The PR body says a
  click in the middle stays. Tried: read the selection before `over` when `on === at`, set it again after `at.focus()`; the click
  then kept its place once the words had landed.
- **N1 (nit)** `mobile/app/tests/build_unsaved.ts:89`, `:302`: two comments name a break the test does not catch or the wrong source. With
  `form.tsx` `typed` as it was, all four `gone into` cases stay green (`build_typing.ts:359` catches it); the Search case is about
  `!finding()` in `formwrite.ts` `focusing`, not `redrawn`.

## Checked at `b0f282f8e`, by real keys

- An empty box with the cursor whose words come from outside: the caret is after them, and what is typed then is asked about.
- A number: all of it is still selected after a save is answered, and the next digits replace it.
- Undo in the box takes back one letter a press.
- `before` is red 8 of 8 (four runs, both widths) with the source of `b8d886ce8`, and green with the fix. It compares the box's whole
  text, so it checks the order.
- The two questions (a Book line's field while words land; an outside change while in Search): answered in the PR body, each run once
  by the developer. Not run again here.

## Not checked

Safari (does `setSelectionRange` in a box without the cursor take the focus?), dead keys, `redrawn` in the Book's line by real keys,
and most of the developer's mutants.

## Verdict

**APPROVE WITH NOTES**: S3 to be fixed or filed in Beads.

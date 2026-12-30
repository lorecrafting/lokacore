# loka-mgcff.34, .33: the cursor stays in the box pressed, with what is selected, independent review (Build)

- PR #1000, branch `builder/caret-stays`, reviewed at `fa71749161136279faef5d0e158159ae0fa34d89`.
- Governing: [book-ui.md](../system/book-ui.md), "Author mode". No save, protocol or kernel contract changes; the PM asked for a record.
- CI at the head: `ci`, `book-e2e` and `graph-diff` succeeded.

## Findings

None blocks this PR. F1 and F2 were there before it (F1's state and all of F2 were also seen on the base, `72de141c0`).

- **F1 (should-fix, follow-up item)** `mobile/app/author/build/formwrite.ts:246` `keep`, with `still` at `:239`. Another change to the same
  words is on disk, and the author leaves the box while the page is still reading it. The write is refused; a redraw in between counts
  the box as made of the other's words, and then the author's words come back as a draft. The box says `Not saved. Save / Discard`, not
  `Changed on disk … Keep mine / Take theirs`, and `Save` writes over the other change without showing it. All the author sees of it is
  the page's `a file changed since the map read it`. By chance of timing, on a page kept busy 0.6 s: 1 of 14 and 1 of 9 on the head, 3 of 12
  on the base. `Save` was pressed on the head only.
- **F2 (nit, follow-up item)** `mobile/app/author/build/ahead.ts:117`, with `form.tsx:341`. The author puts the caret after the `1` in `Weight
  (grams)` while words typed ahead are landing elsewhere: `box.focus()` selects the whole number a moment after the range is put
  back, and `7` gives `7`, not `17`. The author sees it.
- **F3 (nit)** `builder (unsaved)` took 9 min 4 s at the head, over the 9 minutes asked for (6 min 59 s on this branch before, 8 min 14 s on
  #997). The job is stopped at 15.

## Checked, by real keys at 1280 and 390 unless said

- `moving`: every blur ends in the timer that clears it. 2000 blurs of the window, 3 ms apart: the box still got its new words, with no
  loop. Leaving a box for nothing: the same. Without a global `blur` (native) it stays false.
- A box held back (the clearing timer made late), then an outside change: an ordinary box asked every time, wrote nothing before the
  answer, and both answers were right. At 1280 only: a fact's value wrote only after the answer; a cutscene page is
  never held, since an outside change gives it a new key, and what is typed goes after the other's words.
- `backTo`: a click mid-text, a double-clicked word, the last word, select all, the start, the end, and a button. All right. The base
  loses the caret (.33).
- Undo in the box, and Build's, after these.
- Each fix undone, three runs at both widths: `moving` always false, 6 of 6 red; no `setSelectionRange`, 6 of 6; no `now`, 6 of 6. The head
  was green 12 of 12 and 4 of 4. The unit test is red without the redraw, and without `!held`.

## Not checked

Safari, Firefox, a touch keyboard, an empty box and a checkbox by hand, a fact held back at 390 (the page reloaded first), and an outside change to the
Book's own line, which does not use `still`. `bin/mutate_diff.sh` was not run.

## Verdict

**APPROVE WITH NOTES**: file F1 and F2 in Beads.

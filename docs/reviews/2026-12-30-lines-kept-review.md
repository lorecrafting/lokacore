# loka-mgcff.36, .37, loka-tf2yw.25: words typed after an Add, outside changes, `unsaved` split, independent review (Build, CI)

- PR #1003, branch `builder/lines-kept`, first read at `06a023517`, judged at `39d0856946804dda2e9b5d5f0513e24691efa904`.
- Governing: [book-ui.md](../system/book-ui.md), "Author mode". No save, protocol or kernel contract changes; the PM asked for a record.
- CI at `39d085694`: `ci` and `book-e2e` succeeded; `unsaved` 6 min 16 s, `unsaved-390` 4 min 55 s.

## Settled at `39d085694`

- **F1.** `conversation.tsx:99`: at `06a023517` a line added soon after `Add answer` was not drawn, and its words ended as `Not saved.` in a
  box out of sight. Not seen again in the walks at 1280 and 390; the new unit test is red without the fix.

## Open at `39d085694`

- **S1 (should-fix)** `mobile/app/author/build/formwrite.ts:251` (`keep`) with `form.tsx:337`: a file changes about 250 ms before the author
  leaves the box, or before an early `Save`. The box then shows the other words, while the question is `Keep mine` or `Take theirs`; the
  author's words are nowhere in sight. One letter typed there makes the draft the other words and that letter, `Keep mine` writes it, and
  the author's words are lost (7 of 8, item description, 1280 and 390). The same view in an afterword line (4 of 4), a cutscene page (1 of 3)
  and an item's name (1 of 2). `Keep mine` with nothing typed writes them whole. Cause, by reading: `still` gave the box a new key for the
  file's words while no draft waited, and `keep` puts the draft back without a new box. `theirs.test.ts` checks `defaultValue`, which a
  drawn box ignores. Main hides the words too.
- **S2 (should-fix)** `mobile/app/author/build/roomedit.tsx:206`: `Add answer`, type, `Add answer` again while the first still saves (0.5 to
  2.5 s), type. The second press counts as a double-tap: no answer, no note, and its words go into the first answer. Typed slower, their
  end is lost (`A1 words` + `B1 words` gave `A1 wordsB1`). Seen in 4 of 4 and 4 of 6 runs. By reading, every Add pressed twice. Right once
  the first has saved. Main loses more (most or all of both), so this is not new, but `.36` promises these words are kept.
- **N1 (nit)** `formwrite.ts:254-255`: `landed` never ends. Save B over A, Undo, type X, and another field of the file changes: the box asks
  `Changed on disk since you opened it.` though nobody changed those words. New here; nothing is lost.
- **N2 (nit)** the same lines: save B over A, another puts A back, type X, another writes B again: `Not saved.` with `Save`, which would write
  over their B unasked. Very rare.

## Checked, with real keys on a scratch copy of the showcase

- Outside changes before, while and after the send, `Keep mine`, `Take theirs` and the next own save, files compared: description, name,
  cutscene page, a fact's value (1280); two tabs, twice in a row and after a reload for a description (1280). As promised but for S1.
- Adds typed into at once, 1280 and 390, with an unwritten box above: rule text, quest ending, cutscene page, answer, afterword line, and
  `The ending`. The cursor was in the new box and in sight. Two presses of Undo left the files byte for byte.
- A quick author's lines, answers and conditions, each Add straight after the last, both widths: all on the page and on disk but for S2.
- The split: 37 cases are 21 and 16, none in both, none missing; a planted case without a width runs in `unsaved`. `ci-green` needs
  `builder`, whose two parts are legs of one matrix (by reading).
- Mutants, on 15 unit files (92 cases, green): no `landed` 3 red, `setNew` always `set` 18, `made` always true 1, no speaker 1; own: a fact's
  `keep` without the old words 1, `keep` without `over` 5, `newStep` without `reveal` none (not run against the browser cases).

## Not checked

Safari, Firefox, a touch screen; most of the 43 Adds by hand (the `adds_*` tests hold them); a fact's value at 390; a failing CI leg.

## Verdict

**CHANGES REQUIRED**: S1 and S2.

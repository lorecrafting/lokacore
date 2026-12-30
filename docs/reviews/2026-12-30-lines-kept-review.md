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

## Verdict at `39d085694`

**CHANGES REQUIRED**: S1 and S2.

# Second review, by a fresh reviewer, at `e2dccdcd7b58c8d434a53c79438df2876b57a984`

`graph-diff`, `ci` and `book-e2e` succeeded at this head. What follows was pressed with real keys on a scratch copy of the showcase, at 1280,
unless marked by reading.

## Settled

- **S1**: a file changed while a box is typed in, or just before its write is refused: the box shows the author's words, with `Keep mine` and
  `Take theirs`, and the disk keeps the other's (a person's description and sleeping name, an item's description). The browser case is red
  without `remake`; a cutscene page's unit case is red when `keep` is not given the old words.
- **S2**: as ruled; its cases pass in CI at both widths. The case of another answer's Add is red with `place` ignored, the reload on a
  person's page with `draftOf` returning the box's own key.
- **N1, N2**: left, as ruled.

## Open

- **S3 (should-fix, the same on main)** `formwrite.ts:253` (`keep`), `:244` (`still`), `theirs.tsx:21`: a field drawn both on a thing's own page
  in the Book and on its Build page has one draft, but what it was typed over is kept for each copy. `Hob`'s sleeping name, changed outside:
  in 4 of 8 orders the other copy says `Not saved.` with `Save`, and `Save` wrote over the outside words unasked. One needs no race: type in
  the Book, the file changes, then open the Build page for the first time. The other three follow a late refusal. After one on the Build page
  the Book's copy also shows the outside words; a letter typed there was saved, and the author's own words were gone with no message. The
  copy typed in asked each time. Main writes over them in the same four; the head was worse in none. `book-ui.md:1317` says "never `Save`".
- **N3 (nit)** `ahead.ts:208`: `Add answer`, words, then another page opened just as the save is answered: the words are neither saved nor
  spoken of until that conversation is opened again; then they go in their box and are saved (1 s and 11 s later).
- **N4 (nit)** `ahead.ts:183`: `Add step`, words, the page left before the box is drawn, the step undone, the same Add again: the undone words
  stand in the new step's box, with the cursor in it.
- **N5 (nit, the same on main)** `conversation.tsx:93` (`making`): `A new line` in a conversation just made: the page does not draw the line,
  and what is typed is not saved. It is kept, as `Not saved.`, behind `Show that line`; the page itself does not say so.
- **Question, by reading** `roomedit.tsx:209`: places match when one begins with the other, so a step added inside `later, after` straight after
  one added in the list around it would pass for the same Add pressed again. Not reached by hand.

## The developer's open points

- **a.** Yes: S3. Main does the same, and words are lost without a question.
- **b.** The author is told and keeps their words, whether the change came 3 s before leaving or just before. An item's description asks in its
  box; a room's is a line of the Book, and asks under it, `Changed on disk since you opened it.` with both choices.

## Tests

CI ran 26 and 19 cases: 45 names, none twice. None of the 37 at `39d085694` was dropped.

## Not checked

390 by hand; Safari, Firefox, a touch screen; S3 in a number, a fact or a cutscene page; the developer's mutation run, still going.

## Verdict

**APPROVE WITH NOTES**: S3 to be filed, and until it is fixed `book-ui.md:1317` to say this of the box typed in only.

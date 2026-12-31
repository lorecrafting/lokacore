# loka-ajh8r: a field open on two pages has one draft, independent review (Build)

- PR #1010, branch `builder/two-copies`, reviewed at `1c7d9aad6922de7b34638d44bef894f181a57fdb`, base `c880d179c`.
- Governing: [book-ui.md](../system/book-ui.md), "Author mode". No save, protocol or kernel contract changes; the PM asked for a record.
- CI at `1c7d9aad6`, seen once: `book-e2e` and `graph-diff` succeeded; `ci` was running, with `builder (rows)` failed (below),
  `builder (unsaved)` not finished and the other `builder` parts green.

## Open

- **F1 (should-fix, new here)** `mobile/app/author/build/formwrite.ts:248` (`discardField`; pressed at `theirs.tsx:35`, `checks.tsx:250`):
  it forgets the drafts of every box and makes every box anew, not only its own field's. State: an unsaved weight; the author types `mine` as
  the name, then presses `Discard` (or `Take theirs`) on the weight, which leaves the name and sends it. While it saves, the name's box is
  made anew with the old words; ` z` typed there is saved over `mine`, with no question. On the base the name's box is left alone and still
  shows `mine`. It needs typing within the time of the save. Tried and enough: only the field's own two boxes lose `base` and `has` and
  are remade; the case is then right and the unit files stay green.
- **F2 (should-fix, new here)** `mobile/app/author/build/lasting.tsx:67`: a length typed on one page and taken back there stays in the other
  page's box, as `cdf151868` fixed for words, numbers and facts. An "Other name" `when` with `time_since` is drawn on both pages (the
  PR body's "A length has one place it is drawn" is wrong). `1 hour` to `12 hours` and back to `1 hour` in the Book: the Build page's box
  still holds `12 hours`; ` 5 minutes` typed after it saves 43500. Tried and enough: `takenBack(box, key)` when the length is the
  file's. It needs a length in the "taken back" case, and the PR body corrected.
- **N1 (nit)** `formwrite.ts:141`: a draft kept by the older version and typed in the Book has its old words under the Book box's name, which
  nothing reads now. After the first load it says `Not saved.` with `Save`, and `Save` writes over an outside change unasked. Once only,
  at the upgrade; one typed on the Build page still asks.
- **N2 (nit, as on the base)** `formwrite.ts:294`: `landed` is by box. Save in the Book, type on in the Build page's box, and have that write
  refused: it says `Changed on disk` about the author's own save, which book-ui.md says is not asked about. Nothing is lost.

## `builder (rows)`: `build_rows.ts:55`, "World settings, Enter goes back to the value"

By reading, nothing in this PR makes the value or its box anew after Enter there. Nothing is typed, so there is no draft: `takenBack` has no
other box, `still` returns the same key and asks for no redraw, and `discardField` is not called. `focus.ts`, `page.ts` and the row's own
code are not in the diff. The green `1f626e75c` and the red head differ in two comments and a test file this job does not run, so the
same app code gave both results: a matter of timing. The likely place is `focus.ts:48` (`whenLeft`), which looks once, two timers
after Enter, and does not try again if the box still has the focus or the value was redrawn meanwhile. That is not proven, nor whether this
PR makes it likelier; runs on the base answer that.

## Checked, in the unit harness unless marked

- The same field drawn on both pages: an outside change, `Keep mine` and `Take theirs` pressed in the Book, a save from one and typing in the
  other, words put back after a save (as Undo does). Right in both boxes and on disk but for the above.
- Hand breaks on `theirs`, `formkeep` and `press` tests (29, green): the other box not remade 8 red; `from` ignored, only the box's own
  words moved on a save, and `stale` ignored 1 red each, each the case that names it.
- By reading: the other boxes that keep a plain draft; `runNew`'s two named keys; the CI split (`build_kept.ts` runs once, whole, in
  `unsaved`; no case dropped).

## Not checked

Any real browser (F1 and F2 too are from the unit harness), 390, a touch screen; a cutscene page's two copies beyond reading; the developer's
mutation run; `builder (unsaved)`'s result.

## Verdict

**CHANGES REQUIRED**: F1 and F2.

# Re-check at `a551d040eb9a8576dacdc0fd79b23664e903c559` (the one fix commit)

CI, seen once: `graph-diff` succeeded; `ci` and `book-e2e` were running, `builder (unsaved)` and `(rows)` among them.

## Settled

- **F1**: `discardField` now makes only that field's boxes anew. The new browser case is green here, and red when every box is made anew.
- **F2**: `takenBack` is called for a length; the new unit case is red without it.
- **N1, N2**: accepted, and said in the PR body. `build_rows.ts:55` is loka-22yjc; no cause seen in this commit.

## The narrower remake: no box found still showing discarded words

- Pressed in the unit harness, with a model of what a drawn box holds: words, a number, a fact's value and a length, each typed in the Book
  and on the Build page, then `Take theirs`, `Discard`, and `discardField` as Checks calls it. 24 of 24: both boxes have the file's
  words, and the next typing in the other box is saved with no question.
- By reading: every box whose React key comes from `still` has its name in `base` once drawn, and that name starts with its field's key, so
  `others('', key)` finds it, however many there are. A fact's value has the React key `value …` but its box is named by its field; a
  text key's words, an Add's box, a moved row and a `.cut` page likewise. No key found is the start of another field's.
- The boxes with a plain draft never were made anew by a discard. Checks lists one of them, a schedule's hour (`schedule.tsx:76`): a box drawn
  while Checks discards it would keep its words. The same on the base; not pressed.

## Open

- **T1 (should-fix, a test only; need not hold the merge)** `formwrite.ts:249`: nothing pins that a discard reaches the other page's box. With
  only the Build page's box made anew (`[key]` for `others('', key)`), `theirs`, `formkeep`, `press` and `cutscene_pages` tests stay green
  (63), and no browser case presses `Discard` with both drawn. If that broke, the Book's box would keep the discarded words, and a letter typed there
  would save them. A case on `wordTwice`: type in the Book's box, leave it, `Discard`; the Book's box has a new key and `odd`.

## Not checked

The whole browser files, 390, a touch screen, Safari, Firefox; the developer's mutation run; the end of CI.

## Verdict at `a551d040e`

**APPROVE WITH NOTES**: T1; merge once `builder (unsaved)` and the rest of CI are green.

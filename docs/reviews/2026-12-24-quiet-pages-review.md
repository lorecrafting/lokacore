# loka-99hwt: every page in the middle, one press does what it says, independent review

- PR #967, branch `builder/quiet-7c`, reviewed at `3b4cafea2a7c54508b8930c691c99af0ba8e7609`, base `a8db66eee5fbc5f4f691144a17238592ad1cc4ae`.
- Governing: `docs/system/book-ui.md`, author mode ("One press", "Names lead somewhere", leaving the field saves); `docs/design/builder-words.md`.
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.
- Paths below are under `mobile/app/author/` unless they start with `docs/` or `mobile/`.

## Must be true

1. A press that leaves a box saves its words once and does its own act; refused words are not lost from sight. **Does not hold: B1, S2.**
2. On a wide window a page stands in the Book's place and the list stays beside it. Holds.
3. The way back names the page under it; the Book under a page is inert and its arrow keys walk no one. Holds.
4. The page of the room the player is in is the Book's own. Holds.
5. Closing or going back returns the focus. **Does not hold with a tool beside the page: S1.**
6. A quest's stop has one pencil; words from the quest it extends are read only. Holds.
7. Every way to a conversation reaches `Talking to <person>`. Holds (by reading, each caller).

## Findings

- **B1 (blocker, a lost save; new in this change)** `build/field.tsx:392` with `build/Build.tsx:130` and `:304`: a press that leaves a changed box and opens a sheet never saves the words. Steps: Build on, press a line's pencil, type, then press `Map`. The press goes down, the box loses the focus and its save is put off (`afterPress`). The press comes up, its click runs `open('map')`, `show()` calls `shut()`, and that clears `field`. The timer then runs `save(h, f)`, which returns at once because `field !== f`. Nothing is sent and the box is gone; the words stay only as a draft, "not saved" in Checks. The base sends them. It breaks "leaving the field saves" and the new "One press" text (`docs/system/book-ui.md:1176`).

  | The press, box open with typed words | Base | Head |
  |---|---|---|
  | opens a place (`Map`) | saved | **not sent** |
  | opens a page (an item) | saved | **not sent** |
  | swaps the sheet (`stack.swap`) | saved | **not sent** |
  | `room:<here>`, narrow window | saved | **not sent** |
  | Build's own toggle | saved | **not sent** |
  | `room:<here>`, wide window | saved | saved |
  | a sheet's Back or Close | saved | saved |
  | lands on nothing that opens | saved | saved |

  The first three and the toggle fail the same if the sheet opens while the press is still held. So the cause is `shut()`, not the box being unmounted or covered: those alone still save. A refused save fares worse too: the base sends it and is told no, the head never asks. Tried in a throwaway copy: `shut` running `settled()` before it closes sends the words, and the focused tests pass. A refused save then still shuts its box, as at the base, so either the opening waits for the save or `docs/system/book-ui.md:1176` says so. `press.test.ts` needs a case where the press opens a sheet.
- **S1 (should-fix)** `build/Build.tsx:135` and `:150`: wide, with `Playtest` or `Add` beside, open a page over the Book and press its way back: the focus goes nowhere. `bare()` counts only places, and the tool's title, already mounted, does not take the focus again (`build/sheet.tsx:117`). With `Project` beside, it returns to the row. Counting any sheet that is not a page returned it in all three, tests still green. By reading, `:119` has the same fault: `room:<here>` unmounts the pressed link and gives the focus to nothing.
- **S2 (should-fix)** `build/press.ts:18`: a `mousedown` whose `mouseup` never comes leaves `down` true. Then change a box and Tab out: nothing is sent and the box stays open until the next press; the base sends. The likely real case is a right-click whose native menu takes the `mouseup` (the events were run, the menu was not seen in a browser). Count only the main button.
- **S3 (should-fix, test only)** `build/press.ts:23`: with the guard for a control's own `blur` deleted, `press.test.ts` stays green. In a browser the box's own blur would then end the press early and bring the old fault back. Send a control's `blur` in the test's press.
- **N1 (nit)** `build/leads.ts:14`: names lead by their words alone, so of two people both called "a guard" in one quest's sentences, the first's name opens the second's page (run).
- **N2 (nit)** `build/trigger.tsx:127`: an answer with no words yet is quoted as if said: `When the player says “unwritten answer”`; `cutscene.test.ts:371` pins it.
- **N3 (nit)** `mobile/app/tests/build.ts:55`: a newly accepted accessibility violation (`label-content-name-mismatch`) names no ticket.
- **N4 (nit)** the PR body has no `/code-review` result, and its "waits for the press to end" and "a refused save keeps its box" are not so for a press that opens a sheet (B1).

## Evidence

- Focused tests at the head pass: press 2, wide 8, questsaid 5, quest 25, here 21.
- B1's table: the real `install`, `open` and `Strip` with the window's events stubbed, each way in its own process at the head. At the base the ways that open a sheet, the toggle and the plain press were run; Back and Close there are by reading.
- Ten breaks planted one at a time: nine caught (save at once, an edit that does not wait, the Book not inert, `uncovered` off by one, the `room:<here>` check gone, a pencil on inherited words, names of any kind leading, no names leading, `saidFor` off). The tenth is S3.

Not checked: a real browser or a touch screen; the count "6, not 11" on the showcase's quest; a reload between press and release (by reading, the words stay as a draft but are not sent, where the base had sent them).

Verdict: **CHANGES REQUIRED**, for B1.

## Re-check at `6a49a0fdf4d53d97feb891b1d0470e0ecd9acae9`

Only `3b4cafea2..6a49a0fdf`. CI at that commit when read: `graph-diff` succeeded, `ci` and `book-e2e` still running.

- **B1 closed.** `shut` runs `settled()` before it closes. Each way in the table that lost the words now sends them once and leaves no draft, whether the sheet opens on the click or while the press is held. With the save refused, the words are sent and stay as a draft; the box shuts where a sheet opens, as `docs/system/book-ui.md` "One press" now says.
- **S1 closed** for a page opened from the Book: the focus returns by the way back and by `room:<here>`. What is left is N5.
- **S2, S3, N1, N2 closed.** The main button alone counts and `contextmenu` ends a press; the test sends a control's own `blur`; a name two things share leads nowhere; an unwritten answer falls back to the point's name.
- **N3 closed** by `loka-pk5u6`. **N4 closed**: the PR body is corrected and says `/code-review` was not run.
- **N5 (nit, new)** `mobile/app/author/build/Build.tsx:140` with `build/focus.ts:14`: `Add` opened from the strip, a page opened from a link inside `Add`, Back, then `Close`: the focus goes nowhere, where `3b4cafea2` gave it back to the strip. `bare()` now counts a tool, so `show` remembers the link inside it, which goes with the tool, and a tool has no tab to fall back on. The playtest and `room:<here>` from such a page are alike. `refocus` also asks whether the opener is still there before the redraw can have removed it, so a row of `Project` may fail the same way (older than this change; run with stubs, not seen in a browser). Asking inside its timer, with a fallback for a tool, would mend all of these. No words are at risk; a ticket is enough.

Nine breaks planted one at a time, each caught by the focused tests: no `settled()`, `settled()` after the close, `bare()` as before, no focus from `room:<here>`, any button counted, no `contextmenu`, the `blur` guard gone, a shared name leading to the last, an unwritten answer quoted. Focused tests pass: press 3, wide 8, questsaid 5, quest 25, here 21, cutscene 16, sheets 2, field 15, build 13.

Not checked: a real browser or a touch screen.

Verdict: **APPROVE WITH NOTES**, the merge waiting for green CI.

# loka-mgcff.27: refusals beside their button, Close everywhere, search words, independent review (Build)

- PR #989, branch `builder/left-words`, reviewed at `b718ef711c20a60416ad3d378bca0deac1430ae3`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (Edits on a room's page); [author preview](../system/cartridge.md#author-preview); [builder words](../design/builder-words.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

1. A refusal is seen where the author looks, says what is so, and goes with the next press elsewhere, Escape, a page left or a search typed. **Does not hold** in three cases: S2, S3, N1.
2. A reload keeps it, on the page and under the button it was of. Holds; what is kept can be false: S2, N3.
3. `x-loka-folder` names only a folder inside the repo, in characters safe to paste, to no page of another origin. Holds; its test does not cover the characters: S4.
4. A search row leads to its place, opened and in sight. **Does not hold** for a kind of many things: S1.
5. No typed word is lost, and no box being typed in loses the focus. Holds in every case tried.
6. A fact turned from the player's to the world's is refused when, and only when, the world would stop by it. Holds: four turns in `toolbox_showcase`, both ways, were accepted and a planted miss was caught.

## Findings

Run on a copy of `toolbox_showcase` in headless Chrome, 390 and 1280 px wide.

- **S1 (should-fix)** `mobile/app/author/build/focus.ts:77`, from `contents.tsx:178`: a kind found by the search opens out of sight when it holds many things.
  Cmd-K, `people`, Enter. The row `People 43` opens and takes the focus, but stands 672 px above the top of the window at 390 (443 at 1280); `Rooms 64` 1134 (779), `Rules 142` 2944 (2831). The author sees the middle of a long list, no heading. `Quests 3` is in sight.
  `arrives` centres the row with its open list in it, then focuses the heading with `preventScroll`. Its comment promises "in sight". Bringing the heading into view instead of the whole row is enough.
  No unit test sees any of it: with the scroll, the focus or the key check of `arrives` taken out, `focus`, `kindfound`, `settings` and `project` tests all stay green.
- **S2 (should-fix)** `mobile/app/author/build/roomedit.tsx`, the `catch` in `run()`: a reload during a write is told as a refusal, `Failed to fetch`, though the write went through.
  Nell, `Add to it`, `Schedule`, answer slowed, F5: the server answered 200 and `nell.json` has the schedule; the page comes back with the alert `Failed to fetch`. A refused Delete cut the same way says it under `Delete`, in place of the reason.
  The line is new here: before, no refusal outlived a reload. `lost(e)` (`:66`) already tells a cut call from a refusal; such a call must not be kept. Rare in use, as it takes a reload within the write.
- **S3 (should-fix)** `mobile/app/author/build/Build.tsx:233`, `roomedit.tsx:137`: on a phone, a Delete's refusal that comes after `Close` is never seen.
  At 390: an apple, `Delete an apple`, then `Close` before the answer. No sheet is open, so nothing shows it, and opening Project clears it unread. The author may take the apple for deleted. The run had the answer slowed to 1.5 s; unslowed it takes about 0.8 s.
  At 1280 Project stands beside and shows it. The code before reads the same way, but the PR text says this case is closed ("None open").
- **S4 (should-fix, one test line)** `kernel/ts/test/world_picker.test.ts:167`: the check that keeps the pasted command safe can go unnoticed.
  With the pattern at `editing.ts:55` loosened to any characters after the first, the file stays green. A folder `cartridges/a;b` would then be shown in a command to paste. The code is right today: a space, `$(id)`, `;`, a letter with an accent and a line break each name no folder. One such name in the test is enough.
- **N1 (nit)** `quiet.tsx:87`, `room.tsx:89`, `refused.tsx` `goes`: Enter or Space on a pencil sends no `click`, so a refusal stays after that press elsewhere.
- **N2 (nit, not new)** `contents.tsx:287`: at 1280 a refusal that is not a Delete's is drawn, and announced, twice: on the sheet and on Project.
- **N3 (nit)** a refusal kept over the reload a file saved elsewhere brings can be false. Delete an apple is refused for the reaction that takes it; change that reaction's file to bread; the page reloads and says "Still used by When someone takes a cob of bread. Change that first." The spec asks for the keeping, so this is the PM's call. The next press elsewhere clears it.
- **N4 (nit)** `roomedit.tsx:260`: the comment at `dropIn` still names the palette.

## Tried and found right

- Refused Deletes of an item, a person, a quest and a room: one alert, under its button, in sight; its names are links that lead there by click and by Enter; kept over a reload. Two refusals close together leave one line, on the right page.
- `Close` with typed unsaved words saves them; when the save is refused, `Checks` keeps the words. The focus goes to `Build` at 390 and to Project's search at 1280.
- Words typed into a new answer at typing speed, through the reload its own write brings, are all kept, and the cursor comes back to the box.
- The header: another host gets 403 without it; another origin gets no right to read it; a world outside the repo names none, straight or through the preview.
- Planted faults caught: a refusal drawn in any place, not cleared on another page, cleared by the press that brought it, not kept over a reload; the wrong line focused (`field.tsx:187`); any folder named; `scopes` not tried on a copy. The known survivor at `field.tsx:187` is as the PR says.
- `editor_roundtrip` leaves out three fields it can no longer write a made-up value to; `spared` tests their refusal. No fault hidden that I could find.

## Not checked

A real phone, Safari, Firefox and a real screen reader; `--lan` (its pairing guard was read, not run); a refusal's link to a thing with no page; a held part at `Close`; Story with none and some of its parts; a thing called `worlds`; the refusal of a full room in a quest's ending.

Verdict: **CHANGES REQUIRED** (S1 to S3; S4 with them).

## Re-check at 9196c263b8bef22fc9a920a0d8d4f69ff7a0cfa5

Read: the diff since b718ef711 apart from what came from main; merge 97bc719eb by its combined diff. Run in Chrome on a copy of the showcase, 390 and 1280. `ci`, `book-e2e` and `graph-diff` succeeded at this head.

**Dispositions, each step repeated.**

- S1 fixed: `people`, `rooms`, `rules`, `skills`, `areas` open with the heading just under the fixed title (y 141 at 390, 84 at 1280), seen and focused; the small kinds are in sight.
- S2 fixed: a cut `Schedule` and a cut Delete say nothing after the reload.
- S3 fixed for its steps: `Close`, or Project, before the answer puts the words on the news line, in sight, gone with the next press. R2 below is another way to the same loss.
- S4 fixed: the loosened pattern now turns the file red.
- N1 and N4 fixed. N2 fixed for its step; R4 is what is left. N3 as decided: kept over a reload after 3 s, not after 11.5 s.

**Findings.**

- **R1 (should-fix, new with N2's fix)** `Build.tsx:275`, `refused.tsx:56`: at 1280 a refused press in Project can be told nowhere the author sees. The pane is silent when a page is open beside it, even when that page does not show the words.
  1. Search `carry_letter`, open the quest The Reeve's letter, scroll it down, `＋ Add something`, `New behaviour` with no name. The one alert ("Type the behaviour name first, then press New behaviour.") is at the top of the scrolled quest, behind its fixed title.
  2. `Behind this page`, `Add a person or item`, then `signpost`, then Project, `＋ Add something`, `New behaviour`. No alert is drawn at all: `openIn(room)` still counts, though the room's page is not the one shown.

  With `paged` made always false, as before the fix, the pane tells both in sight. `book-ui.md:1111` says a refusal "is always seen once".
  Same root: `inSight` (`arrive.ts`) scrolls down only, so a refusal at the top of a long page read further down stays above the window (`Add ending` on that quest, both widths). At 390 that is as it was before this PR's fix.
- **R2 (should-fix, S3 by another way out; not new)** `roomedit.tsx` `left`: Delete on the page of a person met in play (Hob, `Everything else`), then `Leave` before the refusal comes. It is told nowhere, and is not there when Hob is opened again. Both widths, answer slowed to 1.8 s. `left` hears a change of sheet or of what is open in the room, not a turned Book page. `book-ui.md` promises the news line to any page shut before the answer.
- **R3 (should-fix, two short tests)** two logic mutants stay green in all 67 author test files that reach these modules: `unread() ||` taken out of `left` (`roomedit.tsx:137`), and `running() ||` out of `opens` (`one.ts:10`). Each is caught by a test of a few lines in `refused.test.ts`, tried: `pointerdown`, `refuse`, `left()`, then `refusal(NEWS)` stands; and a gesture that is not a Delete still running, `opens('')`, then refused, and `refusal(NEWS)` stands.
- **R4 (nit)** what is left of N2: at 1280 on the page of a person met in play, a refusal from Project is still two alerts. `paged` does not count that page.
- **R5 (nit)** `book-ui.md:945`: a comma is missing after "`Previewing: …`".

**Tried and found right.** A refused `Person` or `Item` in the room, left by Escape or the pencil before the answer. A refused Delete under `Everything else` opened without a pencil: in the room, on a sheet and on a person met in play, under its button and in sight. Project over that person before the answer. A true refusal beside a cut call. The merge keeps both sides in `builder-words.md`, `book-ui.md` and `page.ts`. Planted faults caught: the 10 s limit, the cut-call flag, the news line in `left` and `opens`, `unread` in `goes` and `run`, both `at` calls in `keptOpen`, the key check, the folder pattern, the open box's rule (`build_tab.ts`), one alert beside Project (`build_rows.ts`).

**Not checked.** A real phone and its keyboard, Safari, Firefox, a real screen reader. The scroll in `arrives` was run in the browser, not mutated.

Final verdict: **CHANGES REQUIRED** (R1; R2 and R3 with it).

## Re-check at 1b753a7dc5bf65c8d300d6cb737f142710739ff2

Read: `git diff 9196c263b 1b753a7dc`, the code it touches and that code's callers. Run in Chrome on a copy of the showcase, 390 and 1280. `ci`, `book-e2e` and `graph-diff` succeeded at this head.

**Dispositions, each step repeated.** R1 (both cases), R2, R4 and S3 fixed: one alert, wholly in sight, at each width the step applies to; so is `Add ending` with no name and refused by the server. R3 fixed: `left` without `unread() ||` turns two tests red; the `running() ||` in `one.ts` is gone with its code. R5 fixed.

**The rule (`settle`).** One alert, in sight as the answer comes, in every case tried: a refused room placement on the map (`Move…`, then a tap; there is no drag that writes), a press inside a sheet, a second refusal straight after a first, scrolling, `Escape`, keyboard only, a reload within 10 s, a long refusal. The accessibility tree held one alert each time; hidden lines are not in it. Focus stayed on `Add ending` and on Delete after one press.

**`remeasure`.** After a reload the alert stands on the news line for 0.45 to 1.6 s, then beside its button. After that it moved only together with its page, on a window resize before the author had touched the sheet; never after the author's own scroll.

**Tests.**

- `build_rows.ts`, 13 cases, green unmutated. Without the last line of `settle`, 5 red: both Delete cases at both widths, and the reload at 1280. With `settle` doing nothing, 9 red: the other 8, and the reload at 1280 again. The developer's claim holds.
- `build.ts:263` can still fail: red with the hour's bound taken out of `rehour` (99 let through), and red with no line shown.
- `mapedits.test.ts:315` can still fail: with the Undo's note set to the field's refusal, that test alone turns red.
- `refused.test.ts` and `mapedits.test.ts` also catch `left` doing nothing, the news line taken out of `refusal`, and `unread` taken out of `goes`.

**Must be fixed before the merge.** None.

**Follow-ups (none holds the merge).**

- **F1 (older)** `quest.tsx:114`: a new ending the server refuses loses the name typed for it. The box is emptied when the write is sent, not when it is taken. Seen with a forced 409 at both widths; the line is the same on `main`. It is a word of the author's, so the first to do.
- **F2** `refused.tsx:79`: the place is measured once. A window made lower after the answer can leave the alert below its edge (at 1280 by 500 it stands at y 510), and it does not go to the news line.
- **F3 (older)** `contents.tsx:70`: `New behaviour` with no name moves the rows below it down by 48 px, so the second click of a double click at 390 presses `New quest` and makes one. Undo takes it back. Same on `main`, run.
- **F4** `sheet.tsx:69`: the move from the news line to the button after a reload may be read out twice.
- **F5 (older, known)** `roomedit.tsx:163`: a refusal told during a write that is refused too is lost. Agreed that it need not hold the merge: no words are lost, and the press can be made again.

**Not checked.** A real phone and its keyboard over the alert, Safari, Firefox, a real screen reader (announcements were judged from the accessibility tree). Focus was on the page's body after a double click on `Add ending` at 1280, after a Delete in one flow and after Enter in the ending's box; not compared with `main`.

Final verdict: **APPROVE WITH NOTES** (F1 to F5 to be filed).

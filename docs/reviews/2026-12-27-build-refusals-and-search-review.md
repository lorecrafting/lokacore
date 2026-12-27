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

# loka-mgcff.21, first part: a new world and a new room by the name typed, and a fight's next round, independent review (Build)

- PR #981, branch `builder/final-13-small`, reviewed at `e124dc5a4821fcbf80389f7e0219c537549aa212`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (The ways out, Worlds, Playtest); [author preview](../system/cartridge.md#author-preview); [builder words](../design/builder-words.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

Written down before the diff was read.

1. A typed name gives a key the compiler takes, also with its suffix, and free of everything that stands. Form and length hold; **free of everything does not**: S2.
2. A room by name and its Undo are one gesture. Holds: with quotes, markup, `~`, no Latin letter and 60 letters, one Undo gave the tree back byte for byte.
3. The title goes to the new world's `cartridge.json` only, and no half-made folder is left. The first holds; the second not when the title cannot be written (N2).
4. A part of a minute gives a whole, replayable step. Holds: 12 presses were 12 rounds, three quick ones three, `Undo step` took back one each, and a checkpoint saved after rounds passes `bin/loka check`.
5. `Next round` stands only in a live fight, and the page's words are true with no clock. The first holds (it goes when the foe or the player dies, and fits at 390 and 1440); **the second does not**: S1.
6. The cursor is taken once a press. Holds; the field it goes to can be the wrong one (N1).

## Findings

- **S1 (should-fix)** `mobile/app/author/build/play.tsx:141` (`round`), `:184` (`timeRows`): a world with no clock (`time_policy`) is told that time can be moved on, and it cannot.
  Every blank world that `New world` makes has no `time_policy`, and a fight needs none.
  Copy `cartridges/standing_sampler`, open it in Build, go east, press `Attack the guard`: `Next round` stands on the strip; four presses changed nothing and, with no page open, said nothing.
  That is F27 itself, a fight that stands still. The playtest's page says "Time stands still here until you move it on." and offers `Advance an hour`, which answers "This world has no clock (no time_policy); there is no time to advance."
  The button and `Advance an hour`'s answer come from `mobile/app/author/panel.tsx:151`. `Advance an hour` is older than this change; the line and `Next round` are new.
  `mobile/app/author/build/day.tsx:111` already asks for `time_policy` before it offers to advance.
- **S2 (should-fix)** `mobile/app/author/build/ways.tsx:125` (`grow`): the key is kept free of `known.rooms` only, the concrete rooms of the last good compile. Nothing is ever written over, but the name is refused where `_2` is promised.
  (a) With a room template `rooms/road.json` (`"abstract": true`), type `Road` on an empty side and press `New room “Road”`: always `rooms/road exists in rooms/road.json`, with no way on but another name.
  (b) While the last compile is broken or has not landed, a second room of one name gives `rooms/loft exists in …/rooms/loft.json`; after the compile the same press makes `loft_2`.
  `freeKey` beside it takes the templates and the keys made a moment ago.
- **S3 (should-fix, small)** `mobile/app/author/build/ways.tsx:114` (`offered`): the room one stands in is left out before the name is compared.
  In room Square, type `Square` on an empty side: "No room by that name." and `New room “Square”`. The section offers it "while a name no room has stands in the field".
- **S4 (should-fix)** Three planted faults leave the tests of the changed files green:
  - `play.tsx:80` without `' fight'`: `play.test.ts` stays green, though its header (`:457`) says it breaks on "the strip not drawn again when a fight begins". The strip is drawn afresh by the test itself.
  - `worlds.tsx:97` without `untaken`: `worlds`, `palette` and `notebook` tests stay green, and `build_world.ts` makes one name once, so a second world of one title being refused is not seen.
  - `kernel/ts/play/worlds.ts:54` without `...doc`: `world_picker.test.ts` stays green, since its copied `cartridge.json` holds a title only. Such a world does not compile (`id` is required).

  Killed: the focus taken at every draw; the room's `untaken`; a round in whole minutes; a 32-letter key.
- **N1 (nit)** `mobile/app/author/build/worlds.tsx:91`, `:108`: one `name` and one `wanted` serve both fields. At 1440, with World settings' Worlds page and Project's `＋ Add something` both open, type Alpha in Project's and then Beta in the page's: `New world` beside Alpha makes Beta. With no name, Project's `New world` puts the cursor in the page's field.
- **N2 (nit)** `kernel/ts/play/worlds.ts:72`: when the title cannot be written, the answer is a bare 500 with the system's words, the new folder stays, and a second press is a 409.
- **N3 (nit)** `kernel/ts/play/worlds.ts:45`: a folder that is no world, and `lantern_proof`, are not in `GET /world`, so `Lantern Proof` is refused (`lantern_proof exists`) and never becomes `lantern_proof_2`. The name typed is kept.
- **N4 (nit)** `kernel/ts/play/mapedit.ts:165` (`grow`): a name with `[` and `]` (`Boat [shed]`) makes a room that stops the world compiling, and the page opened is headed `boat_shed` without saying why; Checks does. The same as a rename by hand.
- **N5 (nit)** Two worlds of one title have the same switch and the same `New copy of <title>` on the Worlds page; the folder is not shown.

Noted, not a finding: with the server gone between the room and its name, the unnamed room stands and the typed name is lost; its Undo is offered and takes all of it back (loka-hcnlh.140, by design).

## Verdict

CHANGES REQUIRED: S1 to S4. No blocker; nothing seen loses or overwrites a file.

## Re-check, fix round 1

- Commit `d55ab308a14234ad7aa099c1278e82fb07052744`, the delta from `e124dc5a4` only. Then one wording commit of the reviewer's own, `d9bd14958219f909097407c87d97020b4e20878d` (R1), as a [small should-fix](../WORKFLOW.md#small-should-fix).
- CI at `d55ab308a`: `ci`, `book-e2e` and `graph-diff` succeeded, `ci` on its second attempt. The first failed at one case of `tests/build_phone.ts`, "a reload brings the sheet back where it was scrolled": the intermittent fault loka-pi0di, which also failed on `main` and on other branches.

| Finding | Disposition | Proof |
| --- | --- | --- |
| S1 | Fixed | In a browser at 1440 and 390, a fight in a world with no `time_policy` shows `No clock`; a press opens the page with the reason, and `Advance an hour` and `Advance` are greyed. Its link opens World settings, where `＋ Add to it` offers `How time passes`. |
| S2 | Fixed | `Road` beside a room template `road` made `road_2`. `Loft` typed twice while the world did not compile made `loft` and `loft_2`; two Undos gave the tree back byte for byte. |
| S3 | Fixed | The present room's name, in either case, says `That is this room.`; another room's is offered to join. Neither is offered as new. |
| S4 | Fixed | The three planted faults now fail in `play.test.ts`, `notebook.test.ts` and `world_picker.test.ts`. So do two new ones: `No clock` never shown, and no second try after `exists`. |
| N1 | Fixed | With both fields open at 1440, each kept its own words (`Alpha`, `Beta`) and took its own cursor. |
| N2, N3, N4 | Not changed | Reasons accepted: a full disk or a lost right; a clean refusal; an author error that Checks names. |
| N5 | Moved | To loka-mgcff.19. |

New in the delta:

- **R1 (should-fix, fixed in place)** `mobile/app/author/build/play.tsx:39`: "time never passes" was untrue where an action has a `duration`. In a copy of `check_sampler`, `Ring the bell` moved the clock to `0h 01m`, shown under that sentence. It now says "time does not pass by itself", also in `book-ui.md` and `builder-words.md`; no logic changed.
- **R2 (nit)** `mobile/app/author/build/ways.tsx:125`: `held()` lists only `npcs` and `items` (`kernel/ts/play/write.ts`, `templates`), so the filter for `rooms` is always empty and the cast hides it. Without `...rooms` on the next line `ways.test.ts` stays green; the second try does the work. The line can go.
- **R3 (nit)** `mobile/app/author/build/worlds.tsx:106`: with `wanted === on` made `wanted`, `notebook.test.ts` stays green, so nothing holds that the cursor goes to the field that was asked for.

### Verdict of the re-check

APPROVE WITH NOTES: R2 and R3 are open and hold nothing up. CI at `d9bd14958` had not finished when this was written.

## Re-check, second delta

- Commit `b4d9e88a250874257ec8370e627375e4d0bb4f07`, the delta from `d9bd14958` only (the fix of loka-pi0di, and R3). CI there: `graph-diff` succeeded, `ci` and `book-e2e` not finished when this was written.
- **loka-pi0di**, `mobile/app/author/build/sheet.tsx:79`: sound. In Chrome at 390, after a reload with `/story` and `/source` held back, the page stood at 150 whole, with `overflow-anchor: none`. A wheel to 210 left that style on until the next redraw, less than 3 s later; then 40 px put in over the view moved the page to 250, so the browser keeps the line again.
  Nothing else in a sheet needs the browser's keeping before the author's first scroll: while a place is wanted, each growth heard sets the page back to it, and `arrive.ts`, `fieldstyle.ts`, `onward.tsx`, `page.ts` and `world.tsx` scroll by themselves.
- **R3** fixed: `notebook.test.ts` fails with `wanted` for `wanted === on` (`project`, expected `worlds`).
- **R2** open, to be looked at once #980 is in.

APPROVE WITH NOTES: no new finding.

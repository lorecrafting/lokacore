# loka-mgcff.19: World settings and every Everything else read as rows, independent review (Build)

- PR #983, branch `builder/final-13-settings`, reviewed at `d906dac940b842fb159fb812cccc31a6bfc59960`, base `8ebc076e4`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (World settings, Everything else, Worlds, search); [builder words](../design/builder-words.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.
- **Verdict: CHANGES REQUIRED.** No blocker; two should-fixes, four nits.

## Must be true

From the cited sections and the brief, written before the diff was read.

1. Each row says what is so, once: `Also set` only what no other row says. **Does not hold**: S1.
2. A pressed value opens one card under its row, and the cursor goes into it. One card: holds. The cursor: **does not hold**, S2.
3. Every option reachable before still is. Holds where looked at (see Evidence).
4. No press writes what the compiler refuses, and no typed word is lost. Holds; the row does not show that one waits (N2).
5. A mechanic left out is named in plain words, the needed first, never `dev` nor one the kernel has no rules for. Holds; N1 is what the kept row says.
6. Worlds: a folder is told only where two share a title; a new one or a copy overwrites nothing. Holds.
7. A Checks row opens its field though the row is shut. Holds.
8. A key or a file only in the `For a programmer` row. Holds on World settings.

## Findings

- **S1 (should-fix)** `mobile/app/author/build/settings.tsx:203-208` (`more`). `Also set: room the player starts in` is drawn in every sample world and in a blank one, though the
  Beginning sentence at the top already says that room. Open World settings, Everything else, press `room the player starts in`: the card has no field for the room, only the Adds, as the
  card leaves out what a sentence said and the row does not. `more` should leave out the same fields. No test compares the two.
- **S2 (should-fix)** `mobile/app/author/build/settingsrows.tsx` (`ROW`, all four rows) and `fieldrow.tsx:44`. A press on a row does not move the cursor into its card. At 1440, by keyboard, an item's page,
  Everything else, `Weight (grams): 500`, Enter: the card opens and focus stays on the row, so what is typed next goes nowhere; after Enter in the box, focus falls to the page. The same
  weight in the page's own sentence takes the cursor into the box, and Escape gives it back. A restock's row and World settings do as the item's row. Cause: `focus.ts:41` and
  `page.ts:56` act only inside `testID="loka-line"`, which `quiet.tsx:24` sets and the rows do not. No test fails for it.
- **N1 (nit)** `mobile/app/author/build/worldtab.tsx:83`, `:124`. `It keeps 2 pools` stands right above `It leaves out ... pools` in `cellar_sampler`, `lantern_proof` and `resource_sampler`: the file is there, the
  capability is not in `requires`. Both are true of the files; together they read as a contradiction.
- **N2 (nit)** `mobile/app/author/build/fieldrow.tsx:44`. A refused draft under a shut row leaves no sign. A restock's `Until there are`, type `0`, shut the row: it says `1`. Opened again, the draft and its refusal are there.
- **N3 (nit)** `mobile/app/author/build/settings.tsx:55` (`SEEKABLE`). Search does not find `Balance`, which is not in `PARTS`, nor `riding` (in Movement): a part is found by its name and its fields' schema keys, not by their
  captions. The spec says "by name or by what they set".
- **N4 (nit)** `mobile/app/author/captions.test.ts:102` (`RAW`). It lacks `module`, `capability` and `custody`, which the word rules forbid: `Death module` planted as a caption passes. None is shown today.

## Evidence

| Fault planted | Result |
| --- | --- |
| `settingsrows.tsx` `openCard` does not shut the others | 3 or more tests of `settings` fail |
| `worlds.tsx` `called`: folder never told; always told | `worlds` fails, both |
| `fits.ts` `funded` skipped | `fits` fails |
| `worldtab.tsx` `leaves`: needed ones last; `lacking` without its two checks | `world` fails, both |
| `fieldrow.tsx`: the fields that stand open are shut | `settings` and `world` fail |
| a caption missing; a caption with `entity` | `captions` fails, both |
| a caption with `module` | **`captions` passes** (N4) |

- Drawn through the page's own code: World settings of every sample world and a blank one, and the plain page of every file of every sample world. No crash; every mechanic that can be left out has its words.
- In a browser, on copies: World settings at 390 and 1440; a restock's number changed, its row shut, Undo; the title's Undo; Checks rows into shut rows (an item's weight, a restock's room, both of `world.death`);
  a blank world and a copy, made as `_2` and `_3`; search for six parts and mechanics.
- Tests' honesty: the changed expectations follow the new words and shape, each new test names its break, the deleted ones went with what they drew. No fault found.
- The author's "none is lost": an item's `Weight and tags` was seen to offer tags, immunities and behaviours.

## Not checked

- By hand, the other controls the author's script did not reach: all of `world.movement`, `Copy` of a carry term, `Words for how full it is`, `What they say when asked`, `What people there can notice`, a one-file area's.
- A write the server refuses after its card is shut; facts, pools and attributes inside an area's one file, in the counts of `It keeps`.
- A held part under a shut row, in the browser; the pages at 390 by keyboard; the full suites and the author's own runs.

## Re-check at `e60571b4a2e47a982700e463a7f7c9208438ed39`

The delta is the fix commits `16459524b`, `fddaca8a6`, `19534d344`, `507397d61`, `66d7b577a`, `249a132a8` and
`e60571b4a`, and the merge of main with #982 (`0a38f1f17`), resolved with both sides' meaning kept. `ci`, `book-e2e` and
`graph-diff` succeeded at this head.

| Finding | Disposition |
|---|---|
| S1 | Fixed: `Also set: lines told in other words and building.` |
| S2 | Fixed, by keyboard at 1440 and 390, on an item, a restock, World settings, and #982's door and service rows: Enter puts the cursor in the box, Enter and Escape give the focus back to the value. |
| N1 | Fixed in all three worlds: `… and has not turned on the pools it keeps`. |
| N2 | Fixed for a field of the thing's own file: the shut row and Checks both say what is not saved, also when the write is refused after the card is shut. One gap is R1. |
| N3 | Fixed: `riding` and `Balance` each find their part of World settings. |
| N4 | Fixed: a planted `Death module` fails `captions.test.ts`. |
| The PM's two wording points | Fixed: every row has a value; `Fields` is `All settings`. |

Asked for besides: a part held under a shut row is said there (`Not in the game yet.`) and is still there when the row is
reopened. The `It keeps` counts of restocks and ambient lines stay the same when they move into an area's one file;
facts, pools and attributes cannot stand in one (`lib/loka/content/areas.ex`). Topic and behaviour pages have no row of
rest, as their sentences say everything.

New, none holds the merge:

- **R1 (nit)** `mobile/app/author/build/settings.tsx:207`: `left` looks at `cartridge.json` only, so words kept in
  `text.json` are not said on the shut row. World settings, `Combat and death`, `Death`, `Words`, `As they wake`: type, press
  Enter, have the write refused (a forced 409), shut the row. It says nothing. Nothing is lost and Checks lists
  the words. `fieldrow.tsx` already handles `text.json`.
- **R2 (nit)** `mobile/app/author/build/checksaid.ts:94`: Checks names those words `woke:  not saved.`, with no field, as the
  key has none. `byThing` in the same file falls back to `words`.
- **R3 (nit)** `mobile/app/author/build/linedraft.ts:47`: with `!cursor()?.startsWith(key)` removed, so that a box still being
  typed in counts as not saved, the nine unit files run stay green. The other planted faults were caught, but for one: a
  row left out of `lineOf` passes the unit tests run, and `tests/build_rows.ts` is what covers it (read, not run).

Not checked: the browser suites under planted faults; a refusal of `text.json` by the real server, which took every text
tried; the controls listed as not reached in the first round.

Verdict at `e60571b4a2e47a982700e463a7f7c9208438ed39`: **APPROVE WITH NOTES**.

# loka-mgcff.24: typed letters, Undo over a reload, a playtest one can walk, independent review (Build)

- Branch `builder/final-13-last` (no PR yet; stacked on #984), reviewed at `3acf8a06d0c4ee5b81f80de428cd513818d4d6aa`, base `244342acb`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (Undo; Writing words in place; ways out; a quest's own page; Playtest, Last step); [the why report](../system/cartridge.md).
- CI at that commit: `ci` and `book-e2e` succeeded.

**Verdict: CHANGES REQUIRED**, for S1 to S3. No blocker: nothing seen writes wrong words or overwrites a file.

## Must be true

1. What is typed after Tab from a name reaches the description, or the author is told. **Does not hold**: S1.
2. Undo of a new thing closes its page and only its page, with the server down too. **Does not hold** for a fact: S2; the stopped server holds in the code but no test sees it: S3.
3. A chip kept over a reload takes back only what it names. Holds with a second browser writing in between: no chip after a reload while the other's write is newest, back once that is undone, and pressed without a reload it took back the rule alone.
4. `Walk there` is the player's own move. Holds at 390 and 1440: an open way walks, a locked one says it is locked and stays, `Undo step` goes back; in a conversation the ways are not drawn.
5. The framed box has the cursor on each line Checks walks to. Holds for the first 60 of 117 lines planted over most kinds of file, at 390 and 1440.
6. A new ending comes with its words to write, counted once, and one Undo takes back all of it. Holds.
7. A player with no Build has what they had. Holds by reading and `keyboard.test.ts`.

## Findings

- **S1 (should-fix)** `mobile/app/author/build/press.ts:36-37,49,61-65`: letters held while the name saves are dropped, with nothing said, whenever the description does not open or the focus has moved. Run in Chrome on a copy of `toolbox_showcase`, from the loaf's `short`:
  - Tab, Tab, `warm bread` at 90 ms a key and no added delay: only `bread` arrives. The second Tab starts the hold anew (line 49), its save returns at once as one is under way, and `typeOut` ends the hold. With a save of 1.2 s, Tab, `warm`, Tab, `bun`: neither arrives.
  - The save held to 1.2 s: Tab, `warm`, then Enter, Shift+Tab, or Cmd+K: `warm` is gone, and after Enter the description does not open.
  - The name saved but `/line` refused (404): no box opens and `warm` is gone.
  - Pasted text and composed letters are not held (line 36 takes single keys only): `caf`, `é`, `s` gives `cafs`.
  - The case in `build_rows.ts` covers plain letters, Backspace and a refused name only.
- **S2 (should-fix)** `mobile/app/author/build/newborn.ts:25-29,41`: New fact, then Undo: the file goes, its page stays and reads "No facts yet". It is known as `fact:fact_1`, but its page is `facts:fact_1` (`things.ts:84`). Fourteen other kinds closed theirs.
- **S3 (should-fix, test)** `mobile/app/author/build/newborn.ts:48`: with `e instanceof TypeError ||` taken out, an Undo with the author server stopped closes the pages of things that still stand, and `newborn.test.ts` stays green.
- **N1 (nit)** `newborn.ts:43-45`: a new thing moved to another area and back, then its New undone: the file goes, the page stays. With line 43 (`moved.delete`) taken out the tests stay green.
- **N2 (nit)** `newborn.ts:47-48`, `roomedit.tsx:85-89`: any answer from `/source` but 200 and 502 counts as gone, so one 500 after an Undo closes the page of a thing that stands (simulated).
- **Q1 (question)** `ways.tsx:109`: `Go there passes a locked door.` is drawn for every way with a door, one that stands open too. The spec's words ask for exactly that; is it meant?

## Tests tried

Eight narrow mutants over `newborn.ts`, `focus.ts`, `ways.tsx`, `Footer.tsx` and `why.ts`: six failed a test, two did not (S3, N1).

Not checked: a real dead key or input method (composition was sent by the browser's debugger); walking in a fight, at rest or in a cutscene; a hidden, one-way or merely shut way; a new ending's gap as read in play; two quests in one step and a repeatable one (read only); Undo of a new transport, conversation, quest, behaviour, service, spell, status and the kinds of World settings; the last 57 planted lines.

**Verdict: CHANGES REQUIRED**

## Re-check: fix round 1, PR #986 at `229f0247174d489c44ebf432815fa8c863c63161`

Reviewed: the diff since `3acf8a06d`, without what came in from `main`. `ci` and `book-e2e` succeeded at that commit.

**Verdict: CHANGES REQUIRED**, for S1 alone: one way to lose typed letters is left (R1).

| Finding | Now |
|---|---|
| S1 | The cases of round 1 are fixed: 60 and more letters land once and in order with the save held to 0, 1.5 and 4 s; with a refused name, `/line` at 404, or the server gone, they are kept as the description's draft. Open: R1. |
| S2, N1 | Fixed. Seen live for 14 kinds; `newborn.test.ts` takes every kind New makes, and a thing moved and moved back. |
| S3, N2 | Fixed: only a 404, or a fact's key missing, closes a page. Tests cover a 500 and a stopped server. |
| Q1 | Decided and done; `book-ui.md` says the same. |

- **R1 (should-fix)** `mobile/app/author/build/ahead.ts:22-36`, with `field.tsx` (`close`, `onBlur`): the name's blur releases the Hold and the box off sight takes none, so a compile that waited behind the name goes out and the page reloads under the typing. Seen 3 of 3 with no save delayed: open the loaf, `Edit what it is`, set the weight to 250, press the name, type `a loaf of rye`, Tab, type ` Warm from the oven, and dark, with a hard crust.` The page reloads about 0.3 s after Tab. After it no field is open, nothing is said, the description on disk is unchanged and its draft has 1 of the 48 letters. The same with a structural edit made on disk while the name is open. Against `ahead.ts`'s own comment (a reload in between "loses nothing") and [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) ("tabbing to the next field keeps it"). Words-only changes waiting do not reload the page and lose nothing.

Older than this diff, not counted: a sheet's form fields take no Hold (`formwrite.ts`, `focusing`; the same at `244342acb`). New item, name `Rye store`, Tab, then a sentence at 60 ms a key: the page reloads about 1.7 s later, letters typed meanwhile are lost and later ones land in front (`th rye sacks along the wall.iA dusty store, dark an`). 2 of 2, item and person.

Last step's `Not run: …`: read against `why.ts`, and held by `reading.test.ts`. Six narrow mutants over `newborn.ts` and `reading.tsx` each failed a test.

Not checked: a screen reader, a real phone, a real clipboard, dead key or input method; live Undo of New for action, spell, skill, emote, status, bleed, fact, topic, attribute, pool, text, spawn and behaviour (unit test only); `Not run` in a live game; a rule tried several times in one step whose conditions held at different times; mutants of `ahead.ts` (browser-only tests); whether R1 also stood at `3acf8a06d`.

**Verdict: CHANGES REQUIRED**

## Re-check: fix round 2, PR #986 at `4cf25b9dd7d31b54ffce99fac766b68dfdaa6967`

Reviewed: the diff since `229f02471`. `ci`, `book-e2e` and `graph-diff` succeeded at that commit. Run on a copy of the showcase, at 1440 and 390.

**Verdict: APPROVE WITH NOTES.** No typed word was lost in any case below; what is left is small.

| Point | Now |
|---|---|
| R1 | Fixed: 12 of 12, at 60 and 30 ms a key. |
| New item, new person | Fixed: every run whole, at 60 and 25 ms (1440) and 60 ms (390). |
| A Hold that sticks | None after Tab, Escape, Close, Back, a refused save, no answer, a closed tab, a second browser, a box the page takes away, an untouched name box. A search is N3. |
| After a reload while typing | A cutscene's page, a weight, World settings and a line of the Book: same words, same box, same caret, nothing doubled. |
| The case that failed now and then | The cause is gone: with `secureTextEntry: null` react-native-web stores no caret at mount and puts none back. The test types a letter at that moment. |

- **N3 (nit)** `mobile/app/author/build/hold.ts:32`: a letter typed in a search box takes the Hold (`isBox`, not `saves`), and Escape clears the words but leaves the cursor there (`palette.tsx:74`). Cmd+K, `loaf`, Escape: compiles wait and the strip says `Saving paused while you type` over an empty box, until a click elsewhere. Against [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (a search box saves nothing). `saves(e.target)` there keeps `hold.test.ts` green; not tried in the browser.
- **N4 (nit)** `hold.ts:18`: a dev server stopped and started while a box is typed in does not know of the Hold, and the page does not ask again on the next letter. One compile then reloads under the typing. Seen once: words, box and caret came back and the Hold was retaken. Letters typed while the page is away (about a second) would be lost; none were typed then.
- **N5 (nit)** Words typed in an open description, then Cmd+K straight from it: the box closes and nothing is saved. The words are kept as unsaved, Checks counts them, and they are back when the box is opened. The save path is not in this diff.

Seen once and not again in 4 further runs: in World settings a second reload followed the first by 1.4 s and the caret came back at the end, not where it was; the words were whole.

Tests tried: four mutants of `hold.ts` (taken on focus, no handing over, a search handed the Hold, a watch that never lets go) each failed `hold.test.ts`. No test types in a search box.

Not checked: a real phone, Safari, a screen reader, an input method; a tab hidden for real (its blur was sent by script); the save on disk after the server's restart (the page showed the value and compiled); whether N5 is older, by running it.

**Verdict: APPROVE WITH NOTES**

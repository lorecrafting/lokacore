# loka-mgcff.16, loka-mgcff.17: one small-type scale, and Project as a contents page, independent review (Build)

- PR #977, branch `builder/final-13-type`, reviewed at `9d4d5949457ef07be05c97773f86fd35c6088028`, base `2f24ec5c0d06b6310eefe816cfd9e98a7ef7f662`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only); [builder words](../design/builder-words.md); the final review's findings F19 and L4 and its tastes 1, 4 and 5.
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

Written down after the diff was read, so not free of its framing.

1. No Build word is under 15 px, and a page's lines start on one edge, with a path's second. Holds on the pages looked at, but for N1.
2. Everything Project reached is still reached, with true counts, and by keyboard. Holds.
3. Shut, Project fits one screen at 390 and 1440, its foot in sight. Holds.
4. What has the focus is never hidden by a piece that stays. **Does not hold**: S1.
5. Tab from a room's name loses no typed word. **Does not hold**: B1.
6. The player's page is the same with Build off and in a release. Holds, by reading: `mobile/app/book/` gains only the `buildType` token.
7. Each new check fails on its fault. Holds for the faults they name; the gaps are S2.

## Findings

- **B1 (blocker)** `mobile/app/author/build/field.tsx:433` (`onto`), with `edit` at `:216`: Tab from a room's name works only when the name was not changed.
  Showcase, Crossroads Inn, 390 and 1440: open the name, change it, press Tab, type. The name is saved, the description does not
  open, the focus is on the page's body, and what is typed goes nowhere. That is F19 itself, in its usual case, and against
  `docs/system/book-ui.md:1185` ("writes it and opens the description") and the PR body. With no mouse press down the blur saves at once and sets `busy`, and
  `edit` returns on `busy`. A click on the description after the same change does open it.
  Same cause, other branch: empty the name and press Tab. The blur's question ("Nothing is written here now.", `Leave it unwritten`,
  `Put the words back`) is set before `edit` reads the note, so `edit` goes on over it: the question is never seen and the old name comes back. A click asks it.
  `mobile/app/tests/build_phone.ts` ("Tab goes from a room's name to its description") presses Tab on an unchanged name only.
- **S1 (should-fix)** `mobile/app/author/build/contents.tsx:273` (`FOOT`), `:154` (`along`): the arrow keys take the focus behind the foot.
  Project, open Items, focus its first name, press Down: at 390x800 the sixth press, at 1440x800 the eleventh, puts the focus on a name wholly under
  `＋ Add something`; only a piece of the ring shows around the foot, and the name cannot be read. Of 80 presses, 12 at 390x800, 34 at
  390x460 and 11 at 1440x800 had the name covered, in whole or part. Tab does the same among Add's makers at 390x460. The foot and the arrow keys are both new here.
  The rule's title does it from above at 390x460: Shift+Tab stops on the pencils of `Only if` and `Then` while they are under it
  (`rulepage.tsx:103`). Fields already have `scrollMarginTop` for this (`fieldstyle.ts:27`); names, makers and pencils have none.
- **S2 (should-fix)** `mobile/app/tests/build_phone.ts` (the 15 px and edge check): it never looks at Project, the page this change lays out anew. Names at 13 px,
  or 8 px in, pass every test run (table below). It opens neither fold, so it misses N1 too.
- **N1 (nit, older than this change)** `mobile/app/author/build/recent.tsx:79`: `No change yet.` stands 8 px left of the page's edge, at every width.
- **N2 (nit)** `docs/design/builder-words.md:98-99`: still lists `Nothing found.`, `Recently opened` and `and N more`, which are gone, and not `Lately:`, `N more kinds`,
  `In no area` or `Nothing is called “…”.`
- **N3 (nit)** `mobile/app/author/build/contents.tsx:142`: the list's one stop of Tab is always its first name. After Down, Shift+Tab goes to the first name, not out of the list, and Tab back in starts at the top.

## Evidence

Faults planted one at a time and taken out again. Unit: `project`, `notebook`, `play` and `wide.test.ts`. Browser: the matching checks of `build_phone.ts`.

| Fault | Result |
|---|---|
| none (a comment) | all pass |
| rule title not sticky | caught: "a rule's title stays over its page" |
| foot not sticky | caught: "Project fits a screen", 390 and 1440 |
| `onto` not called | caught: "Tab goes from a room's name" |
| Down goes two names | caught: "Project fits a screen" |
| every name a stop of Tab | caught: `project.test.ts` and "Project fits a screen" |
| the rarer kinds' count one too many | caught: `project.test.ts` |
| the rarer kinds not under one row | caught: `project.test.ts` and "Project fits a screen" |
| two kinds open at once | caught: `project.test.ts` |
| Add stays open once something is made | caught: `project.test.ts` and `notebook.test.ts` |
| Project's names at 13 px | **not caught** (S2) |
| Project's names 8 px in | **not caught** (S2) |
| Up goes down | **not caught** |
| spells left out of `Actions and spells` | **not caught** by these files; the line is older than this change |
| a fold's press over a search shuts an open fold | **not caught** by the unit files; browser not run |

Run by hand in a browser on the showcase: 390, 768, 1088 and 1440 by day, 390 and 1440 by night, nothing cut off or overlapping. All 21 kinds' counts
equal the names drawn. The open row stands after a reload; the arrow keys cross areas and stop at the last name; New room from a search that finds nothing;
the three named kinds ask for their name; `More…` from Add opens the list at 390 and 1440. Tab from an unchanged name, a refused one (the refusal is said, the words
stay), an unwritten description, and a room whose words another holds. `dim` and `warning` on both papers in all four palettes: 4.75:1 or more.

Not checked: an empty world (read only), a release build (read only), a screen reader, a real phone, dawn and dusk pictures.

Verdict: **CHANGES REQUIRED**

## Re-check at `a498144c5ce3bbe5fc658b315b083900cce6f460`

One commit on the reviewed head. CI there: `ci`, `book-e2e` and `graph-diff` succeeded. Used in a browser on the showcase, not only read.

- **B1: fixed.** At 390 and 1440, Tab from a changed name saves it and opens the description with the focus in it; an unchanged name does so too. An emptied
  name asks its question and a refused one says so, both keeping the field. Enter saves and Escape cancels, as before. The description opens about half a second
  after Tab from a changed name (a click: 0.6 to 0.9 s); of 20 letters typed at 100 ms each from the Tab on, the first 1 to 3 are lost (a click: 4 to 6).
- **S1: fixed.** 80 Downs then 80 Ups in Items at 390x800, 390x460 and 1440x800: no name covered by the foot. Add's makers by Tab at 390x800 and 390x460: none covered.
- **S2: fixed.** The check opens Project with Items open. Names at 13 px alone fail it at 390 and 1440; names 8 px in alone fail it at 390.
- **N1, N2: fixed**, by reading. **N3: fixed**: Shift+Tab from a name five down goes out of the list to `Items`.
- Not broken by the fix: Items' scroll and its one stop of Tab stand after a reload at both widths; Checks opens an unwritten line (390, 1440) and a refused
  weight (390) in full view, mid-page.

New, all nits; none need hold the merge:

- **N4** `mobile/app/author/build/field.tsx:439`: `onto` opens the description after the save without looking whether the author has gone elsewhere. At 1440, change a name, press
  Tab, then Cmd+K at once and type `warden`: the search box gets `wa`, then the description opens, takes the focus and gets `rden`, which is saved on leaving it. Not seen at 390.
- **N5** same line: Tab, then Escape before the save is over: the description opens all the same.
- **N6** `mobile/app/author/build/field.tsx:437`: while the name's question or refusal stands, Tab stays in the name. The two presses under it are no stops of Tab (older than this change), so only
  Shift+Tab, Escape or the mouse gets out.
- **N7** `mobile/app/author/build/sheet.tsx:106`: a rule title of two lines is about 115 px, more than the 66 px kept clear, so at 390x460 Shift+Tab still stops on a pencil under it
  ("When anyone dies in any room"). Not at 390x800.
- **N8** `mobile/app/tests/build_phone.ts`: two parts of the fix have no check that fails without them (table: the top padding, the moved stop of Tab).

| Fault, `build_phone.ts` | Result |
|---|---|
| none (a comment) | all pass |
| `save` not awaited in `onto` | caught: "Tab goes from a room's name" |
| the description opened even when the name is kept | caught: same |
| the old blur put back | caught: same |
| no bottom scroll padding | caught: "Project fits a screen", 390 and 1440 (behind the foot at name 6 and 11) |
| the padding not used at all | caught: same |
| no top scroll padding | **not caught** (N8) |
| the stop of Tab not moved | **not caught** (N8) |
| Up goes down | caught: "Project fits a screen", 390 and 1440 |
| Project's names at 13 px, alone | caught: the 15 px and edge check, 390 and 1440 |
| Project's names 8 px in, alone | caught: the same check, 390 only |

The two faults left uncaught (spells left out of `Actions and spells`; a fold's press over a search shutting an open fold) are nits and need no test here.

Not checked: every rule page by keyboard (a sweep was stopped before it finished), coming Back to a list after Enter on a name, Checks' refused weight at 1440, N1 in a picture, a screen reader, a real phone.

Verdict: **APPROVE WITH NOTES**

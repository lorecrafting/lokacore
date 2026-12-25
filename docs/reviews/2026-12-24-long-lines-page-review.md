# loka-a3juf: each person's and thing's own line, the page and Build, independent review

- PR #959, branch `builder/long-lines`, reviewed at `2e9b3f8c3a1423e392fcc3716718722e39532363`. This half: the player's page and Build (`mobile/`). The engine, protocol and content have their own review.
- Governing: [the owner's decision](../decisions/owner-decision-room-lines-2026-12-24.md); [book UI](../system/book-ui.md), Room page anatomy and Author mode, "Room lines".
- CI at that commit: `ci` and `graph-diff` green, `book-e2e` red (B2).

## Must be true

1. Everyone and everything in a room can be reached by a press: on an own line, gathered, counted, sharing a line, arriving. A leaver takes no press.
2. In Build each drawn line that can be changed has one pencil, and it writes that line's own key.
3. A write made from a person's page comes back to that page, and nothing Build offered for a person is lost.
4. Checks leaves out blank room lines and no other unwritten words.
5. Outside Build a person's page is as it was.
6. The tests hold these rules, and the walks pass.

1, 3, 4 and 5 hold (1 but for N1). 2 fails (B1, S1). 6 fails (B2, S2).

## Findings

- **B1 (blocker)** `mobile/app/author/build/linekey.ts:50`, with `mobile/app/author/panel.tsx:146`: a line loses its pencil once a line that reads the same has been drawn in another room. The page binds the words with their brackets, so the line as drawn is not found among this page's words, and `keysOf` searches `said`, which holds every page since the load and is never cleared. Two keys then claim the line, and `keyOf` gives none. Chrome at 1440 px on a `toolbox_showcase` copy: Fell Gate has pencils on the wool cloak, straw hat, oilskin coat and thick scarf; go to The Fold and those four have none; go back to Fell Gate and they have none there either. A dozen groups of lines in that cartridge read the same in more than one room. No sentence is left to open instead, so the line can be written only as `Line in the room` among the file's fields. On `main` the sentence's pencil opened it by its key (by reading). Look the drawn line up in this page's words first, or hand the line its key; add a case with two rooms.
- **B2 (blocker)** `mobile/app/walkthrough/toolbox_showcase.walk.ts:148`, `:215`: `book-e2e` fails at this commit, in `walk (rest)`. The walks press `market clerk, open` and `loft bucket, open`; the new lines name them `clerk` and `bucket`, and those are the buttons in the failure's own list. Both walks stop there, so nothing after those steps is checked. Change the two names, then see the rest pass.
- **S1 (should-fix)** `mobile/app/author/build/linekey.ts:19`: only a key ending in `.room` gets a pencil. The drawn lines `npc.sage.line` (`voices_sampler`), `item.ring.room_known` (`identify_sampler`) and `item.lantern.room_oil` (`items_sampler`) do not match, so they get none (`EDITS` run on the sage's and the lantern's; the page by reading). Handing the line its key closes this with B1.
- **S2 (should-fix, test only)** three rules survive their break. A person's page not remembered for the reload (`mobile/app/author/build/here.tsx:280`; `here.test.ts` draws `e1` but never asks to go back to it); a leaver's name still a link (`mobile/app/book/people.tsx:86`); a line already on the page opened again under its sentence (`mobile/app/author/build/field.tsx:271`). The head is right in the first (run) and the other two (by reading).
- **N1 (nit, by reading)** `mobile/app/book/people.tsx:80`: a line whose only bracket names a detail that is here (Hob polishing a bell, the bell the link) leaves no way to open Hob. The compiler warns (`TOUCH_LINK_MISSING`) and no shipped line does it.
- **N2 (nit, by reading)** `docs/system/book-ui.md:110`: "another thing here has the same line" is true only within one group; a person and an item with the same line both draw it.

The accessibility baseline's rise (loka-mgcff.12) should not block: it is the pattern Build already had, a link inside a pressed line, on more lines; it is only in Build, and it is filed.

## Evidence

- Passed at the head: `own_lines`, `given`, `here` and `seeas` tests (34), then the test files found to import the changed modules.
- Chrome on a `toolbox_showcase` copy, at 1440 px: B1; Hob's page with his parts and `Add…`; his description written in place; `Add shop` from his page, which reloads and comes back to it with the new part; his page with Build off, which has none of this. At 390 px: the Crossroads Inn, people and things as two blocks with one gap.
- Fourteen breaks planted one at a time and restored. Caught (11): a line that something else shares, by kind or by words; a detail's link; a line with no link; a blank line drawn; `.room` taken from `EDITS`; the drawn form not matched; Checks dropping every key, or keeping a blank variant; a spawned creature not found; a person's parts not drawn. Not caught (3): S2.
- Build logs `Unexpected text node` in the console; the page and Build files of `main` do too.

Not checked: a phone or a screen reader; an arrival or a leaver in the browser; a blank line, a variant and a spawned creature in the browser (tests and reading only); a room line's own save in the browser; Storybook, lint, type check and the whole suites here (CI's run).

Verdict: **CHANGES REQUIRED**. B1 is a small fix in one place and B2 two names; S1 goes with B1.

## Re-check at `65ff3be9`

Read: the fix commit `b1b2b8fc3`, this half, with the code it touched and its direct callers. CI at that commit, looked at once: `book-e2e` and `graph-diff` green; `ci` red, on `lint` alone (R2).

- **B1 closed.** The Book hands the line its key, and this page's words are looked at before other rooms'. Undoing either turns a test red. `Text.tsx` takes `lineKey` out before it draws, so it never reaches the element (by reading; no test holds it).
- **B2 closed.** Both walks pass in `book-e2e`.
- **S1 closed.** A handed key of any shape gets its pencil; `npc.mira.doing` is tested.
- **S2 closed.** The three breaks are now red.
- **N1 declined, accepted.** The compile warns `TOUCH_LINK_MISSING`.
- **N2 closed.**
- A release holds nothing of Build: `seam.test.ts` exports one and looks.

New:

- **R1 (should-fix)** `mobile/app/author/build/field.tsx:267`, `:273`: `go` can answer true and open nothing. `Here` reads every room line, drawn or not, so a gathered line's key is always among the page's words; once the line has been drawn this session its key is also in `owned`, `onPage` is true, and `reveal` is skipped.
  - Run, in a scratch test: two people with a blank line; open the sentence and Bram's line, type "He waits.", put it away unsaved and shut the sentence. `go` with that kept line's key returns true, with no field and nothing opened. Its row in Checks closes the sheet on that answer (`checks.tsx:94`, by reading), so the author presses it and lands on an unchanged page.
  - No words are lost: the sentence's own pencil still leads to the line. At the base `ce6f43028` the same presses opened it. Ask whether the line is drawn, not only whether its words were read, and test `go` after the sentence is shut again.
- **R2 (must be green to merge; the other half's fix)** `kernel/ts/test/variants.test.ts`: `bin/check_as_never.sh` fails with 7 `as never`, baseline 6.

Run: the nine focused test files of `app/author` and `app/book` (98 pass); ten breaks planted one at a time and restored, eight caught. The two that stay green: the key not used with Build off, which the look at this page's words covers, and `lineKey` left on the element. Not run: a browser at this commit, and the whole suites.

Verdict: **CHANGES REQUIRED**. R1 and R2 are both small.

## Re-check at `b557dc98b`

Read: `65ff3be9a..b557dc98b`, and the callers of `onPage` and `go`. No CI at this commit yet: it was not on the remote when looked at.

- **R1 closed.** `onPage` counts a room line only where its box is drawn. The scratch test that showed the fault now opens the sentence and the field, with the unsaved words in it, twice running. With the fix undone, the new case in `seeas.test.ts` fails at "their sentence opens for it" (three later cases then fail after it); with the box never counted, the same test fails at "nothing else opened for it".
- **R2 closed.** `bin/check_as_never.sh` passes, and so do `variants.test.ts` and the kernel's type check with the new cast.
- Checks also asks `onPage` which unwritten lines to list. A half-written room line that is shut now stays under its file's row, as it did before it was first opened (by reading).

Nothing new found.

Run: twelve focused test files of `app/author` and `app/book` (103 pass), `variants.test.ts` (5 pass). Not run: a browser, the whole suites, lint beyond the check above.

Verdict: **APPROVE**, the merge waiting for green CI at the pushed head.

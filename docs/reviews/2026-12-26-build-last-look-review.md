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

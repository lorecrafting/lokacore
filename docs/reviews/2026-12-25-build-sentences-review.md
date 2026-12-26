# loka-mgcff.18: sentences without keys, repeats or machine units, independent review (Build)

- PR #978, branch `builder/final-13-sentences`, reviewed at `518a761079d47ea4824b5196b17539dfc28942a0` against `origin/main`. Its commits `3f7268c24` and `ca8cca43d` (records of #977) were not reviewed.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only); [builder words](../design/builder-words.md); the final review's change 3, L6, L7, L9 and the first half of F11.
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.
- **Verdict: CHANGES REQUIRED** (B1, B2).

## Must be true

1. Each sentence is what the engine does. Holds for what was compared (fuel, a quest taken again, bleeding), but for S1.
2. A value pressed in a sentence opens the box that changes it, and the two agree. **Does not hold**: B1, S1.
3. Two things of one name are told apart, with the same number everywhere. Holds in the sample world's lists, pickers and pages, but for N1 and N2.
4. What could be changed before still can be. Holds for a light's unit and rate, a supply's amount and `Can be taken again`; by reading for a transport's action and shared ending words.
5. `N things` opens and shuts by mouse and keyboard, and is all named while its pencil is open. Holds.
6. Each new check fails on its fault, and new arithmetic has an expected value. **Does not hold**: B2.

## Findings

- **B1 (blocker)** `mobile/app/author/build/questpage.tsx:76` (`once`): the box says the opposite of the sentence, and cannot be changed.
  Sample world, The raider's bounty: open the pencil, press `once` in "It can be taken once." The box says `Can be taken again`, `yes`, as plain text; pressing it writes nothing.
  So on all three quests there, and on any quest whose file has no `repeatable`. `first.tsx` draws the fixed value of a field the file does not have.
  On an exchange quest it can still be changed by `+ Add to it`; on any other the compiler takes no `repeatable` (`kernel/ts/play/allowed.ts:100`), so `once` should not be a press.
  `mobile/app/author/quest.test.ts:611` expects `Can be taken againyes`: it pins the fault.
- **B2 (blocker, by the rule for a suite that stays green)** `mobile/app/author/build/itemsaid.ts:75`: nothing tests how long a light burns.
  With `f[k] / f.rate` made `f[k]`, a light at any rate but 1 says a wrong time and every test run stays green; so with the world's hour fixed at 3600.
  `mobile/app/author/item.test.ts:264` leaves a light's fuel out of its check, and `voice.test.ts` reads form, not truth. One written-out sentence for a light with a rate other than 1 is enough.
  The code itself is right: 1000 and 333 at rate 7 read 2.4 and 0.8 minutes.
- **S1 (should-fix)** `kernel/ts/play/say.ts:27` (`span`), by `mobile/app/author/build/abilitysaid.ts:164`: a day is always 86400 s in a sentence, but the world's own day in its box.
  World with `hours_per_day` 30, a status of 86400 s: the sentence says `After 1 day`, its box `24 hours`. Type `1 day` in the box: 108000 is written, and the sentence says `30 hours`.
  Right in any world of 24-hour days.
- **N1 (nit)** `mobile/app/author/build/refs.ts:73` with `:103`: a picker that offers some of the things of one name numbers them among those (1 and 2 of 2) while their pages and Project say 2 and 3 of 3. Seen in a unit probe, not in the sample world.
- **N2 (nit)** `mobile/app/author/build/roompage.tsx:60`: a room's `Here at the start` still names twins alike (The Woodpile: `a wooden spoon and a wooden spoon`, each a press to another thing), against the new "Anywhere else two things of one name are told apart".
- **N3 (nit)** `mobile/app/author/build/field.tsx:439` (`onto`): while a changed name saves after Tab, its box is gone within about 75 ms, so Escape reaches the page, not the box, and the description still opens; the new `f.choices` guard only covers those 75 ms.
  A pencil pressed then opens nothing, and does not say so (`edit` returns on `busy`). The wait was about 0.25 s here. What the last commit is for, words typed elsewhere not taken by the description, holds.
- **N4 (nit)** `docs/system/book-ui.md:1739` still says ``It is day 2, 19:00, dusk.``; the page says `It is 19:00 on day 2, dusk.`
- **N5 (nit)** `mobile/app/author/build/facts.tsx` (`told`): to a screen reader `6 things` is a link of that name only: neither open or shut, nor whether set or read.

## Faults planted

One at a time, restored after; the test files that import the module were run.

| Fault | Caught by |
| --- | --- |
| Range of one number not made one (`quiet.tsx`) | voice |
| No capital at a sentence's start (`quiet.tsx`, `begun`) | voice |
| 1000 g said in g (`weighs`) | voice |
| A length never said in days (`span`) | voice |
| A key put in a supply's sentence | voice |
| Names grouped by case in a picker (`refs.ts`, `ordered`) | world |
| Twins of any kind counted together (`oneName`) | refs |
| A typed key taken before a name (`keyed`) | world |
| Twin number off by one; order turned round (`things.ts`) | facts, project |
| `N things` from four names, not three | facts |
| `once` opens nothing (`questpage.tsx`) | quest |
| **Burn time not divided by the rate** | nothing (B2) |
| **Burn time by an hour of 3600 s** | nothing (B2) |
| One ending's shared words said over all (`isShared`, `> 0`) | nothing |
| Twins not sorted before numbering (`apart`) | nothing |
| `onto`: no look at where the focus is; no look at `f.choices` | no unit test; `tests/build_phone.ts` has a case for the first, not run with the fault |

`voice.test.ts` takes 11.7 s. It reads titles and shut sentences only: not lists, pickers, open pencils (so not B1), or whether a value is true. Its lint exception names that one file: narrow enough.

## Looked at

Browser, sample world with a long name on eight twins: 390 day and night, 1440 day, Facts at 1440 night. Names wrap, nothing is wider than the page.

Not checked: a transport's page and two endings with shared words in the browser (neither is in the sample world); a real screen reader; `tests/build_phone.ts`; the raw words, feet and two tabs left to later slices.

## Re-check at `811c05b1925486219d53cc0d75143a19e31d6a43`

The fixes are in `cc0dbf4f8`; only they and their direct callers were checked, not the merge of #979. CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

| Finding | Now |
| --- | --- |
| B1 | Fixed. Browser: in The raider's bounty `It can be taken once.` is plain, with its pencil open too. By code and unit test, `yes` or `no` in the file is still a press, and an exchange quest still offers `+ Add to it`. |
| B2 | Fixed. `item.test.ts` has written-out times for a light at rate 2 and for an hour of 9000; both faults are caught. |
| S1 | Fixed. Browser, a world with a 30-hour day: 86400 s says `After 24 hours`, as its box does; `1 day` typed writes 108000 and says `After 1 day`. |
| N1 | Fixed, by unit test and fault. |
| N2 | Fixed. Browser, The Woodpile: `a wooden spoon (1 of 2) and a wooden spoon (2 of 2)`, the numbers Project gives. |
| N3 | Partly; what is left is a nit, below. |
| N4 | Fixed. |
| N5 | Fixed. Browser, Facts: a link named `Set by 6 things`, with whether it is open. |

- **N3 (nit, may be left)** `mobile/app/author/build/field.tsx:220` and `onto`: wider than the 0.2 s after the save. The name's box is gone about 70 ms after Tab, while the save still runs, so from then until the description opens (about 250 ms) Escape reaches the page and the description still opens.
  Pressed at 10, 40, 100 and 160 ms, it opened each time. A pencil pressed in that time still opens nothing and does not say so; a second press works.
  Not more than a nit: the name is saved, no words are lost or go to the wrong place, and a second Escape closes the description.

Faults planted, one at a time, restored after:

| Fault | Caught by |
| --- | --- |
| B1: `once` always a press; never a press | quest |
| B2: not divided by the rate; an hour of 3600 s | item |
| S1: hour fixed; `sayBy` not called | rulepage |
| S1: another default day in `say.ts` | nothing; the app always sets it from the calendar, so harmless |
| N1: numbered among those offered; a lone one labelled | refs |
| N2: the room's name kept, form `, room)` | homes |
| N2: the room's name kept, form ` (room)` | nothing |
| N5: open or shut stuck; label dropped | facts |
| `isShared`, `> 0` | quest |
| Twins not sorted, in `refs.ts` and in `things.ts` | facts, project |
| N3, `onto`: the description opened whatever the save did or the focus is; `save` not true for an unchanged name; not true for a saved one | `tests/build_phone.ts`, "Tab goes from a room's name to its description" (no unit test) |
| N3, `onto`: `shut` not looked at | nothing; `!field` and the focus cover every case that test has, and `shut` adds only a field closed by Escape or a sheet while it saves |

Not checked: an exchange quest in the browser (none in the sample world); a real screen reader.

**Final verdict: APPROVE WITH NOTES** (N3).

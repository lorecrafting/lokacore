# loka-hcnlh.184.17: Checks one after another, independent review

- PR #949, branch `builder/checks-17`, reviewed at `034f8b7f5ed83f2f691eb87b05ac8d103938da8d`, its own part only (`e5357093f...HEAD`; #948 below it has its own review).
- Governing: [build-open-page.md](../design/build-open-page.md) (Checks, row 17), [book-ui.md](../system/book-ui.md) (Checks), [builder-words.md](../design/builder-words.md).
- CI at this head: `graph-diff` green, `ci` and `book-e2e` still running at the one look; the session's status line later showed every check green.

## Must be true

1. Words typed go to the file and field of the line shown, or stay in its box; no press loses them.
2. A line opens with the cursor in its own box, on every kind of file that has one.
3. `Next` reaches each line still missing, once, and ends in Checks.
4. The walk outlives the reload each write causes, and never stands in another world or under another sheet.
5. Checks' own list, the other typed fields and the refusal rows act as before.

1, 2, 4 and 5 hold as far as checked below. 3 holds but for a quick second press (N1). No blocker, no should-fix.

## Findings

- **N1 (nit)** `mobile/app/author/build/onward.tsx:91`: "a second quick press goes no further" is true only while a write is being saved. With nothing typed there is nothing to wait for, so two quick presses move two lines: from `1 of 3` to `3 of 3`, and line 2 is not shown again in this walk. It stays listed in Checks. Run, not only read.
- **N2 (nit)** `mobile/app/author/build/onward.tsx:93-100`: when the write's reload comes before its answer, the walk is still on the line just written (`1 of 2` after the reload), and `Next` has to be pressed again. No words are lost. Run with a write that never answers; how often the real server does this was not measured.
- **N3 (nit)** `mobile/app/author/build/onward.tsx:56`: no test needs this line. Without it `onward.test.ts`, `build.test.ts` and `cutscene.test.ts` stay green, as `land()` puts the cursor there anyway. Delete it, or test what it adds.
- **N4 (nit)** `mobile/app/author/build/formwrite.ts:153` with `mobile/app/author/build/cutscene.tsx:141`: a line in a cutscene's own `steps` also opens that sheet's `Advanced`, which draws the same field again. Two boxes then have one name and one draft (`cellar_sampler` `scenes/lantern_kept.json`, `steps.0.text`). `land()` takes the first, the page's own, so the words go to the right place. `Advanced` opened there before this PR too.
- **N5 (nit, by reading only)** `mobile/app/author/build/onward.tsx:62-68`: a `.cut`'s lines are counted from its end. With three missing, leave the first empty, write the third by hand on the same sheet, then press `Next`: `2 of 3` puts the cursor in the first line's box again, and `3 of 3` in the second's. Every box is still reached, and words go where they are typed.

## Evidence

- The box is there: in every public cartridge each text was made unwritten, then for each kind of line the sheet was drawn as the walk opens it and its box looked for, also with the thing moved into an area's one file. Of 439 kinds of line, 436 have exactly one box. One has two (N4). The other two are the same line, a text handed to a template (`with.line`), which was made unwritten only by this probe: there it is a text key, whose words are listed under `text.json`.
- By reading: `/todo` paths stop at the field, as the boxes do; an hour of `daily_schedule` is a key, a place in a list a number; only `schedule.tsx` uses the `#` fold that `aimAt` now opens; a failed ask lists nothing in Checks, as before.
- Typed, then emptied: nothing is written and `Next` goes on. A refused write, and words left unsaved by an earlier one, keep the line open.
- Ten planted breaks, each reverted. Nine caught: the open line opened again, unsaved words not holding, a refusal not holding, a second press during a save going on, a cutscene's box counted from the top, a page found by its start alone, a failed ask read as all written, an hour left folded, the cursor taken again after it landed. The tenth is N3.
- Clean head: 1336 author tests pass, types pass.
- Not checked: any browser, a phone's keyboard, a screen reader, native, the real server's order of reload and answer.

Verdict: **APPROVE WITH NOTES**

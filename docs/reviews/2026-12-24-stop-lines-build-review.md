# loka-a3juf: a line for each room a person stops in, Build part, independent review

- Branch `builder/stop-lines`, stacked on #959; reviewed `b557dc98b..8ff1b0ee89cf0ef7609907d6fbe8b27a3abe7eda`. No pull request yet, and no CI run for this head.
- Scope: Build and the docs. The protocol, compiler and engine have their own review.
- Governing: [room lines decision](../decisions/owner-decision-room-lines-2026-12-24.md), [book UI](../system/book-ui.md#author-mode-dev-only) Room lines, [builder words](../design/builder-words.md).

## Must be true

1. The line a pencil opens is the one the player reads here, when several could apply.
2. Every person away from where they start with no line for this room, whose own file Build can write, is offered one; nobody else is.
3. The Add keeps every line the person has, and writes only `~`.
4. Where they start, the main line opens as before.
5. A blank line for a room is not a Checks row; a half-written one is.

2 fails for two people together (B1). 3 fails for a child of a template (S2). 1 holds in the code, but no test holds it (B2). 4 and 5 hold.

## Findings

- **B1 (blocker)** `mobile/app/author/build/here.tsx:227,233`: of two people away from their starts in one room, neither with a line there, only the first is offered `Add a line for this room`. Both have no key, so `lines.indexOf(lines[i]) === i` takes the second for a repeat of the first. Shown: a hen and a second person, both starting in `loft`, both in `hall`, gave one Add, not two. By reading: when the first of them is from an area bundle, which has no Add, nobody gets one. Two scheduled people meeting is the case this feature is for. Skip a repeat only when there is a key, and test two people.
- **B2 (blocker, test only)** `mobile/app/author/build/given.ts:59-60`: no test holds that the line shown is the line opened. With `e?.room_line ??` deleted, the 22 author test files that use these modules stay green (986). A person with a night line and a plain line, both for this room, would then have the plain one opened at night. `!v.when` (line 59) and the spawned-creature exclusion (line 53) can each be deleted with the same result. Add a case with a line shown beside another for the same room, one whose only line here has a `when` that does not hold, and a spawned creature.
- **S1 (should-fix, or the PM's to settle)** `mobile/app/author/build/here.tsx:166`: the Add does not open the box. It writes and the page reloads with the person still open; the new blank line must then be pressed before typing. By reading: nothing on this path asks for the field, as `openNamed` in `roomedit.tsx` does for a new name. The task says pressing it opens the box; `docs/system/book-ui.md:1631` says only that it adds a blank one. Make one of them true.
- **S2 (should-fix)** `kernel/ts/play/mapedit.ts:207-213`: for a person made from a template, the Add drops the template's lines. `extends` replaces a list whole (`lib/loka/content/extends.ex:167`), and `lineIn` starts from the child's own file. Shown with `Loka.Content.Extends.flatten`: template `guard` has a line for `hall`, child `tom` has none of his own and has the hall line; once his file holds one for `yard`, the hall line is gone, with nothing said. No tracked cartridge has such a template today. Start from the lines he has now, or do not offer the Add there.
- **N1 (nit)** `kernel/ts/play/mapedit.ts:207`: a press after the write and before the reload adds a second blank entry for the room (shown). The first wins, so the second is dead. Two presses at once write one.
- **N2 (nit)** `kernel/ts/play/mapedit.ts:309`: the comment over `line:` was deleted, though this change does not touch that gesture.
- **Q1 (question, by reading)** `mobile/app/author/build/given.ts:60`: a person in a mood or a fight shows no line. If a line with no `room` already covers this stop, they are offered the Add, and the new line, placed after it, never shows. Is that worth a condition?

## Evidence

- `here.test.ts` green at the head, 20 of 20.
- Breaks planted from green and restored. Caught by the new test: `away` ignored; the line for this room not looked up; the lines the person has dropped by `lineIn`; the new line put before them. Not caught: `e?.room_line ??` deleted; `!v.when` deleted; the spawned-creature exclusion deleted (each: 22 author test files, 986 green).
- By reading: items and people of an area bundle are not offered; the label is plain words; See as and the pencil take the same room; a line whose condition does not hold now stays before the added one, so it is still tried first.
- A person whose main line is unwritten still opens it where they start; `room_line` is required in the compiled entity, so none is without one.

Not checked: a browser or phone, so the reload after the Add, Undo, Escape, drafts, scroll position and phone width are unseen; the full suites and type checks; the protocol, compiler and engine.

Verdict: **CHANGES REQUIRED**.

## Re-check at `4aa074462`

Fix commit `e8b6e7fa1` (`git diff 8ff1b0ee8..e8b6e7fa1`), Build and the gesture only. No CI run for this head.

- **B1 closed.** Two people away from their starts get two Adds; a line several things share is still drawn once. Both conditions broken in turn, each fails `here.test.ts`.
- **B2 closed.** Each of the three breaks that survived now fails a test in `here.test.ts`.
- **S1 closed, no code change.** The PM settled it: the specification is right, the author presses the new blank line.
- **S2 closed in the code.** A person whose lines come from a template is refused with the reason, and nothing is written. What Build passes for this is not tested: B3.
- **N1, N2 closed.** A second press writes nothing and adds no undo step; the comment is back.
- **Q1 closed.** The blank goes before a line for every room that has no condition, and after those with one.
- **B3 (blocker, test only, new with the fix)** `mobile/app/author/build/here.tsx:166`: no test holds the `hasLines(id)` that Build passes to `lineIn`. With `true` in its place every person who has no such line yet, the common case, would be refused with "their other lines are in another file, a template"; with `false` a template's lines would be dropped as in S2. All of `mobile/app/author/*.test.ts` stays green both ways (1388). `roomline_edit.test.ts` passes the value by hand, and the hen in `here.test.ts` has lines in her file but none in the compiled world, so neither value matters to her. The head is right. Press the Add for a person with none in either (it writes), and for one with lines only in the compiled world (it does not).

Evidence: `here.test.ts` and `roomline_edit.test.ts` green, 22. Ten breaks planted there and restored: nine caught (those above, the refusal, the second press, the order, the capability), one not (B3). Through the real write routes, on a new cartridge without `description_variant`: the Add declares it, writes the blank, and the world compiles; one undo restores both files byte for byte; a refused Add leaves both as they were.

Not checked: a browser or phone; the full suites and type checks; the engine review's other fixes.

Verdict: **CHANGES REQUIRED**, for B3 only: no wrong behaviour is left in Build's part. Once both breaks fail a test, this part needs no further review.

## Last check at `826a39817`

Code commit `e5f62a488` only. No CI run for this head. `here.test.ts` green, 22.

- **B3 closed.** `true` and `false` in place of `hasLines(id)` each fail the new test; the new refusal line taken out fails another.
- **S3 (should-fix, new with this fix)** `mobile/app/author/build/here.tsx:230`: the same refusal can stand twice, as the check looks only at this sentence's own things. Two people's sentence open and an Add refused there, then drawn again beside: the items' sentence, also open; an item open under its own sentence; the room's Add (`:195`); an open way out (`ways.tsx:186`); the room's sheet (`room.tsx:133`). Each pair gave two alerts in a throwaway test. It also works the other way: a refused way out is said under the people too, where it does not belong. No test holds the check: without it `here.test.ts` stays green. Say it only at the sentence whose Add was refused, and nowhere else at once.

Not checked: a browser or phone; other suites and type checks.

Verdict: **APPROVE WITH NOTES** (S3: nothing is lost or written wrongly, only said twice).

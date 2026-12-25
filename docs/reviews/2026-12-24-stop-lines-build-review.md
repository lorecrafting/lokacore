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

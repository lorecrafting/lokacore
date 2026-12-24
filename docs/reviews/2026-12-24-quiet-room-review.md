# loka-mgcff.4: a room in Build reads as the game does, independent review

- PR #958, branch `builder/quiet-room`, reviewed at `612b13996f007c3a6543d74d25303a27eea72380`.
- Governing: [book UI](../system/book-ui.md), Author mode: "The quiet page", "Page and pane", "Title", "People and things in place", "An item reads as what it is", "Room lines"; mock-up `docs/design/build-quiet.html`.
- CI at that commit, looked at once: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. With Build off, and in a release, the Book draws exactly what it drew.
2. Every line that can be changed has one margin pencil that works, and nothing reachable before is lost.
3. A press writes the exact thing's own key.
4. A pane stands only when asked for; from 1440 px it moves nothing, and crossing the wide limit is safe.
5. What is open survives the reload a save brings.
6. Focus and accessible names are right.
7. The tests hold these rules.

1, 3, 4 and 5 hold. 2 fails (B1). 6 holds but for N2. 7 fails in part (B2, S1).

## Findings

- **B1 (blocker)** `mobile/app/author/build/here.tsx:224`: a room line shared by several things here is drawn once for each, and none of the copies can be written. All copies answer to the one open key (`field.tsx`, `editable`), so a press draws a text box in each, each with `autoFocus`; one takes the focus from another, whose blur with unchanged words closes the field. Run in Chrome on the shipped `escrow_sampler`, untouched: in the forge, `Edit the items here`, then the first `A lump of [ore] lies here.`: four equal copies with four pencils, and no text box at 50, 450 and 1650 ms. Many shipped rooms are like this by their files (`toolbox_showcase` woodpile: eight logs, two spoons). A Checks row of such a line opens the same copies (by reading). The words can still be written under `Line in the room` on the thing's own page. On `main` two things of different names had the same fault, but things of one name had no such line, so the common case is new here. Draw a shared line once in its sentence, and add a case with two things of one key.
- **B2 (blocker, test only)** `mobile/app/author/build/homes.tsx:270`: nothing holds what `Behind this page` counts of a room's rules, actions, details and spawns. With `counted` returning nothing, or every number wrong, or `3 rule`, the test files that reach it stay green; `seeas.test.ts:195` checks only the not shown part, and the browser suites only the first three words. The head is right. Assert the line once for a room with two rules and one detail.
- **S1 (should-fix, test only)** `mobile/app/author/build/here.tsx:81`, `here.tsx:158`: two more rules survive their break. Shutting the items' sentence may also shut the person open under the other one (`opens('')` always); and two things of one name may lose the key that tells their buttons apart (`called` always the bare name). The head is right in both.
- **N1 (nit)** `mobile/app/author/build/here.tsx:1`: the header still says each name has a pencil, and lists under the page what `behind.tsx` now holds.
- **N2 (nit, by reading)** `mobile/app/author/build/here.tsx:225`: several things spawned from one definition get buttons with the same words and key, all read as open together, and only the first shows the whole.
- **N3 (nit, by reading)** `mobile/app/author/build/here.tsx:209`: a Checks row opens one of several without recording that the sentence is open, so a press on that thing's name shuts the whole sentence, where after the pencil it shuts only the thing.
- **N4 (nit)** `mobile/app/author/seeas.test.ts`: the case of a partly written room line (`[Bram] waits by ~ the rope.`) went with the rewrite and has no successor.

## Evidence

- The twelve touched author test files at the head: 109 pass.
- B1: a throwaway node test (two text boxes, none after the first one's blur) and Chrome at 1440 px on `escrow_sampler`, and on a `toolbox_showcase` copy with one line key changed, at the head and at the merge base. All deleted.
- Sixteen breaks planted one at a time and restored. Caught (10): a name shared by two keys; a waiting talk; the whole drawn twice; an open list not kept; a reveal with the room's page not drawn; both Build off guards; the focus after Close; the title on a thing's page; folds shut on an open one. Not caught (6): three in B2, two in S1, and the title of a thing no file here defines.
- The five faults of the author's own review: fixes read, no fault found; two were broken again (the reveal, the focus after Close) and both are caught.
- By reading: with no seam set `besideList` and `underList` draw nothing; a stored open list comes back after a reload; a person's own game page has no other pencil than its name, as specified. `given.test.ts` and `wide.test.ts` lost only cases of removed code.

Not checked: a phone or a screen reader; the browser between 1088 and 1439 px with a pane open (the side by side test now runs only at 1440); Storybook, lint, type check and the whole suites here (CI's run); the mock-up beyond a glance at the page's looks.

Verdict: **CHANGES REQUIRED**. B1 is a small fix in one place; B2 and S1 are test cases.

## Re-check at `87e9214eca6c70db7591636e32ef0f6a8c1839f4`

Read: the one fix commit, and what it touches. CI at that commit, looked at once: `ci`, `book-e2e` and `graph-diff` green.

- **B1 closed.** A shared line is drawn once, under the first thing that has it. Chrome at 1440 px on the shipped `escrow_sampler`, as before: the forge's four lumps have one `A lump of [ore] lies here.`; pressed, its one text box has the focus at 50, 450 and 1650 ms and takes typing. Drawn for each again, the new case in `here.test.ts` fails.
- **B2 closed.** `homes.test.ts` asserts all four counts against the numbers its fixture holds. It fails with nothing counted, with wrong numbers and with `3 rule`.
- **S1 closed.** The same new case fails when one sentence's pencil shuts the other's thing, and when two of one name lose their keys.
- **N1 closed.** The header says what the file now holds.
- **N2 closed.** One entry for each definition; the new case fails without it. The entry kept is always the one the whole is drawn for: a second of one definition is known only while the view lists it, so one that is leaving cannot take its place.
- **N3 closed.** The sentence stays open as its thing shuts; the new case fails without it.
- **N4 closed.** The partly written line is back in `seeas.test.ts`, and fails when the gap draws its `~`.

Nothing new found. The tests moved to `parts.test.ts` are unchanged.

Run: `here`, `homes`, `seeas`, `parts`, `linedraft` and `wide` tests, 58 pass; nine breaks planted one at a time and restored, all caught. Not run: Storybook, lint, type check and the browser suites here (CI's run); a phone or a screen reader; the browser between 1088 and 1439 px with a pane open.

Verdict: **APPROVE**

# loka-mgcff.1 and .2: an item in Build reads as what it is, independent review

- PR #956, branch `builder/quiet-1`, reviewed at `3f5e4566a9b038c26f448167f39960f436ad61ec`.
- Governing: [book UI](../system/book-ui.md), Author mode: "People and things in place", "An item reads as what it is", "An item's parts", "A person's or item's own page"; mock-up `docs/design/build-quiet.html`.
- CI at that commit, looked at once: `ci` and `graph-diff` green, `book-e2e` **red** in its Storybook job (1 failed, 272 passed), caused by this change (B1).

## Must be true

1. Every field, line and action of an item stays reachable, for every kind and state of its file.
2. A marked value opens an editor on the right path of its own file; what a parent gives is never marked.
3. The sentences are true and show no raw key.
4. One value open at a time, folds shut, the same page in all three places.
5. One reopen per load, and only when the game restores nothing itself; Leave, start over, a jump and the pinned start open on the room; nothing changes with Build off or in a release.
6. Pencils and values have a role, a name, an expanded state and the keyboard.
7. The lint rule fires on its planted violation.

1, 3, 4 and 5 hold in the code. 6 fails (B1), 2 fails for one value (S2), and the tests do not hold parts of 2, 3 and 5 (B2, B3, S1). 7 was not run here.

## Findings

- **B1 (blocker)** `mobile/app/author/build/quiet.tsx:38`, `mobile/app/author/build/room.tsx:85`: the web is never told that a value or a pencil is open. Both set only `accessibilityState`, which react-native-web drops; `act.tsx:69` and `book/actions.tsx:92` set `aria-expanded` for that reason. With the picker of `60` open, the button has no `aria-expanded`, so a screen reader hears no change. `Build/Quiet parts` asserts it (`QuietParts.stories.tsx:43`) and fails in CI. `room.tsx` predates this change, but the new margin pencils pass their state through it and the story does not check them. Add `aria-expanded={expanded}` in both, and assert the pencil in the story too.
- **B2 (blocker, test only)** `mobile/app/author/build/itemsaid.ts:35`: no test holds that a value edits its own field. With the most damage given the path of the least (`damage_min`), all of `item.test.ts` stays green: a press on `2` would then rewrite the `1`. The head is right. Check each piece's path against the value at that path, for instance in the test that already says every sample item.
- **B3 (blocker, test only)** `mobile/app/book/updates.ts:73`, `mobile/app/book/inside.test.ts:174`: the test's "Breaks" line claims "over a page the game itself restores", and no case does it. With `pages.length ||` removed `inside.test.ts` stays green: a write while the game restores a page of its own would replace that page by the item's. The head is right. Add a case with a restored page and `reopen` both set.
- **S1 (should-fix, test only)** `mobile/app/author/build/thing.tsx:198`: no test holds that a spawned item is given no starting place. With the `!spawned(says)` guard removed, the eight Build test files that reach this page stay green, and such an item would read `It is not placed anywhere yet.`, though its spawns place it.
- **S2 (should-fix)** `mobile/app/author/build/itempage.tsx:76`: a parent's place is offered as the item's own. For an item that `extends` another and writes no `location`, the sentences' pencil marks `hall` in `It starts in hall.`, and a press opens the Room, Person, Item choice (run). The specification says what a parent gives is said and not marked. The press is also the only way left to move such an item, so do not just unmark it: say the exception in the specification.
- **N1 (nit)** `mobile/app/author/build/itempage.tsx:79`: the sentences' pencil can mark nothing. For a spawned item with no part said, or a spawned child whose only sentence is its parent's (`It weighs 40 g.`), a press changes nothing on the page (run). The words' pencil already has no press in the like case.
- **N2 (nit, by reading)** `mobile/app/author/build/thing.tsx:120`: this line looks dead. No caller opens an item's own page at a part: `here.tsx:113` returns earlier for an item with a file, and draws no part lines for a bundled one; the other callers pass `npc:`. Removing its effect leaves the eight files green. Delete it, or name the caller it serves.

## Evidence

- `item`, `here` and `inside` tests green at the head, and with `ability`, `add`, `build`, `labels`, `project`, `roomedit`: 90 pass in the eight Build files.
- Breaks planted one at a time and restored. Caught: a parent's value offered, the placement not marked, two values open at once, the item reopened more than once per load. Not caught: B2, B3, S1, N2.
- A server render of `Text` and `Pressable` with `accessibilityState={{ expanded: true }}` has no `aria-expanded`; `Text` with `aria-expanded` has it.
- Drawn in throwaway tests, since deleted: a child placed by its parent, a child with no words, spawned items with and without a parent, a lamp, food without effects, an item of no weight. No false sentence.
- By reading: all part lines, `Fields` and Delete stay under `Everything else`; an item whose fields cannot be read gets the old page; a child never had an Add; the game handed over during render only stores it, and `build.start()` still runs in the effect; with Build off nothing sets `reopen`, and `firstPages` answers as before.
- The changed tests state their expected values themselves; no frozen fixture is touched.

Not checked: a browser, a phone or a screen reader; Storybook here (the failure is read from CI); type check, lint and the red control of the new rule (the author's run and CI); the whole suites.

Verdict: **CHANGES REQUIRED**. B1 is one attribute in two places; the other two blockers are test cases.

## Re-check at `bcdc05589a8a68059ec0cae05e05845d047c1fb2`

Read: the fix commits `58a13ba91` and `bcdc05589`, and what they touch. This commit was not yet on the remote when looked at, so it has no CI run; the pull request still stood at the first reviewed commit.

- **B1 closed.** `quiet.tsx` and `room.tsx` set `aria-expanded`, and so do `scene.tsx` and `seeas.tsx`; the story asserts value and pencil. Read here, not run: the Storybook job must be green before the merge.
- **B2 closed.** The path swap that survived now fails `item.test.ts`. The fuel's `rate` is left out, rightly: the page says it as minutes.
- **B3 closed.** `inside.test.ts` fails without `pages.length ||`.
- **S1 closed.** The new spawned item test fails without the guard.
- **S2 closed.** The specification states the exception.
- **N1 closed.** No pencil where nothing can be pressed; the test fails when it is always drawn. An item that is not spawned always keeps it, for its place.
- **N2 closed.** The line is gone, and no caller needed it.

New, both nits:

- **N3** `mobile/app/author/build/itempage.tsx:23`: the comment still says `ownPage` opens the fold, which the deleted line did.
- **N4** `mobile/app/author/build/sentence.tsx:118`, `mobile/app/author/build/ways.tsx:59`: the fault of B1 remains in these two, older than this change and outside its page. A ticket is enough.

Run: 136 tests of the Build files that reach the changed modules and `inside.test.ts`, all pass; the type check of `mobile/app` is clean; four breaks planted and restored, all caught. Not run: Storybook, lint, the browser suites.

Verdict: **APPROVE WITH NOTES**, on a green `ci` and `book-e2e` at the pushed commit.

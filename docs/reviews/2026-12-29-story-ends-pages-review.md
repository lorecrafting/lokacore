# loka-325f8: the ending's second half, the Book's pages and Build, independent review

- PR #998, branch `builder/close-the-book-pages`, reviewed at `7b711e7d69fdede37d9912bc84ec5f4414c801ca` (merge base `4b77c847f`).
  The engine half (`kernel/`, the shop rows, `mend.ts`) is another reviewer's.
- Governing: [Book UI](../system/book-ui.md) ("The closed book", Author mode), [Builders' Guide](../BUILDERS-GUIDE.md) ("The ending"),
  [decision](../decisions/pm-decision-story-ends-2026-12-29.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true (written before reading the code)

1. Nothing leads from a closed book back into the world, and every closed page has a way on. Holds.
2. Start over asks; cancelling keeps the save; the new game is day 1, with sound. Holds.
3. Only `https` opens, outside the Book, and the page stays. Holds.
4. The closing Chronicle works with no story points, one day and many days. Holds.
5. An ending can be made and unmade in Build in Build's own words, and Undo gives the files back. **Fails in part: F1, F2.** Undo holds.
6. A closed book is silent; an ordinary room is not. Holds.

## Findings

- **F1 (should-fix)** `lib/loka/content/explain.ex:149`, `docs/BUILDERS-GUIDE.md:364-365`. Follow the guide: add the ending, go to a room, `Add rule`
  (it starts as "When the player enters ..."), pick `end the story for good`. Checks refuses it: React to "action completed", "check passed",
  "check failed" or "choice resolved". Build's list of moments has none of these words (it says "the player does anything", "passes any
  check", "fails any check", "picks any answer"), and a search there for "action" says "No match". The author is stuck on the main path.
  The message came with #996, but this PR is the first to offer the ending in Build. Smallest fix: name the four moments, in Build's words, in the guide's sentence;
  better, in the message too.
- **F2 (should-fix)** `lib/loka/content/explain.ex:150`. `Remove the ending` while a rule keeps the step: Checks says to add
  `"ending": {"afterword": ["your.text.key"]}` under "world" in cartridge. That is raw JSON, in a tool that has no files. Smallest fix: "Add the ending in World settings, or remove the step."
- **N1 (nit)** `docs/BUILDERS-GUIDE.md:364`. A second afterword line can be added only under World settings, `Everything else`, `the ending`,
  `Afterword, a line each`, `Add afterword`; neither the guide nor the Ending section says so. One sentence in the guide is enough.
- **N2 (nit)** `mobile/app/author/build/checksaid.ts:91`. The number is the key's, not the line's place. Remove line 1 of 3 and Checks says "line 3" for the
  box called "Afterword 2"; add a line after that and it says "afterword: line 3, line 3." Each press still opens the right box. Fix: number by the key's index in
  `world.ending.afterword`, and give none where it is not there.
- **N3 (nit)** The compiler refuses an `https` address with round brackets in it (`/wiki/Fen_(place)`) and does not say that the brackets are the cause.

F1 and F2 can go in this PR's fix round (words only) or in one follow-up. The other three can wait.

## The two reported limits

- An unwritten afterword line pressed in Checks opens the Text page, with the right box open and focused. It does not mislead; leave it. Smallest fix, if wanted:
  aim at `cartridge.json`, `world.ending.afterword.<i>`.
- The number that differs from the place: N2. It can confuse for a moment and cannot lead to the wrong line; not worth holding the merge.

## Looked at hardest

1. **Ways back**, at 390 and 1440: Back, forward, reload, cold open, typed addresses, Settings to Credits and back, the keyboard, closing from an open talk page with a
   chapter title showing, and a reload during that title. All lead to the Chronicle.
2. **Links.** An `https` link opens a new tab with no opener. `http:`, `javascript:`, `mailto:`, `HTTPS:`, no host, no address and an unclosed bracket are each refused when
   compiled, with a sentence.
3. **Build.** Each written line has exactly one pencil. "Nothing ends the story" goes once a rule can end it. An older step undone first is refused
   and changes nothing. Undoing all of it gives files identical byte for byte.
4. **58b0f5108.** `saidFor` in `trigger.tsx` is the only place in `mobile/app` that reads a story point's dialogue, so the cause is fixed for every kind of trigger.
   Opened in Build: the story point, the cutscene that brings it, and a second cutscene set off by it.
5. **`ClosedPages.stories.tsx` does run**: the `storybook` job of `book-e2e` ran its two tests in headless Chrome on this head, and both passed. The PR body's "not checked" is out of date.
6. **Sound**, measured at the output: signal in an ordinary room, exactly zero on the closed pages, signal again after Start over.

## Run

- The eight test files the changed Book and Build lines rest on: 81 pass.
- Ten mutants by hand, all red: the closed route, `pagesAfter`, `firstPages`, `lastDays`, the silence, the running head, the way back from Settings, `saidFor`, `keyOf`, the
  Ending heading.

## Not checked

iOS and Android (links, screen reader, sound); Safari and Firefox; the story file on this machine; Build's "start in a room" over a closed save; several days of story points in a
browser (by test only); any full suite.

Verdict: **APPROVE WITH NOTES** (this half only; the engine half's finding still stands)

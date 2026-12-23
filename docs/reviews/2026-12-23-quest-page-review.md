# loka-hcnlh.184.9: a quest's own page, independent review

- PR #938, branch `builder/quest-9`, reviewed at `274e52f94be506ebfb82cc81da05a9716d2dd5d6`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Quest; What opens where; A large world), [builder-words.md](../design/builder-words.md), [book-ui.md](../system/book-ui.md) (quest and Contents bullets).
- CI at the head: `ci` red (`kernel (3)`, B1); `book-e2e` and `graph-diff` green.
- Verdict: **CHANGES REQUIRED** (three blockers, one should-fix).

## Must be true

1. An Add keeps the author's words and writes a file that compiles.
2. A rule the page makes never has a step the engine refuses along with the player's move.
3. Start, Endings and Failure list every way once, and each line opens something.
4. Other kinds' sheets are unchanged.
5. No Add writes a word a player reads but `~`; labels are plain tool words.

## Findings

- **B1 (blocker)** `kernel/ts/test/story_card.test.ts:142`, against `kernel/ts/play/allowed.ts:95-98`: CI is red. The test still expects a swap quest to take `offer` and `deadline`; the page now rightly refuses both, as `valid_quest?` in `lib/loka/content/exchanges.ex` does. Correct the expected list to `['exchange', 'repeatable']`.
- **B2 (blocker)** `mobile/app/author/build/quest.tsx:69-75`, used at `:141`, `:180`, `:188`: two Adds on one page can shut a room for good. Every new rule defaults to the same room, and rules on one event run in one proposal. `Add rule that starts it`, then `Add way to fail` with the defaults kept: walking into the room starts and fails the quest together, faults `conflicting_write`, and the move is refused every time. `Add ending` does the same when the goal is already met on entry. Both compile without a diagnostic. Reproduced on compiled cartridges holding what the page writes. It contradicts the `book-ui.md` line that such a rule fires only when the engine will take it with the player's move.
- **B3 (blocker)** `mobile/app/author/quest.test.ts`: core writes are untested. All 13 tests stay green when `quest.tsx:141` writes `quest.resolve` for `quest.activate` (`Add rule that starts it` is never pressed), and when `:172` drops the parent's goal (no test presses `Add ending` on a quest that `extends`), which writes an ending with no goal condition. Also green without the `inherits` check at `:154` or without `exchange` at `:173`.
- **S1 (should-fix)** `mobile/app/author/build/quest.tsx:172`: a quest that `extends` another and overrides only part of `objective` loses the rest of the goal here, since `f.doc.objective` wins whole over the merged one. Its new ending waits only for the quest to be running; entering the room before the goal is met faults `precondition_failed` and refuses the move. Reproduced. Prefer the merged quest's goal.
- **N1 (nit)** `mobile/app/author/build/quest.tsx:92`: an ending typed as `2nd try` or `Hob's end` does nothing when added, and says nothing.
- **N2 (nit)** `mobile/app/author/build/quest.tsx:114-118`: with no person the file may name, `Add offer` writes `{label: ~}` with no target, which by the function's own comment does not compile. The PR body and `book-ui.md` say Adds compile.
- **N3 (nit)** `mobile/app/author/build/order.ts` (`QUEST`): no captions for the fields inside `expedition` and `exchange`, so those show schema names.
- **N4 (nit)** `kernel/ts/play/questpath.ts`: an expedition begun at a detail (`night_walk`) shows an empty Start, with nothing to say how it begins.
- **Question** `mobile/app/author/build/quest.tsx:141`: a start rule never restarts a repeatable quest that has ended. Intended?

## Evidence

- `questPath` compared with a separate walk of every reference, for each quest in the committed cartridges (the private one not read): none missing, doubled or opening nothing. `errand_sampler/lantern` and `journal_sampler/oar` truly have no ending.
- Four planted breaks caught (a way to fail only while running, a room of any area, failures read as endings, `quest_failed` dropped); four survived (B3).
- `quest.test.ts` 13 of 13, `questpath.test.ts` 4 of 4, `allowed.test.ts` 9 of 9; `story_card.test.ts` fails as in CI.
- Other kinds' sheets: read, not drawn. The `first.tsx` split is a move, and the new captions, `typing` and `sheetFor` act on quests only.
- Every Add's seed read: only `~` reaches a player. The new labels use no engine word.
- Not run: browser suites, the live page, a patrol or expedition way to fail (read only).

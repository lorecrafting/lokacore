# loka-hcnlh.184.9: a quest's own page, independent review

- PR #938, branch `builder/quest-9`, reviewed at `274e52f94be506ebfb82cc81da05a9716d2dd5d6`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Quest; What opens where; A large world), [builder-words.md](../design/builder-words.md), [book-ui.md](../system/book-ui.md) (quest and Contents bullets).
- CI at the head: `ci` red (`kernel (3)`, B1); `book-e2e` and `graph-diff` green.
- First verdict: **CHANGES REQUIRED** (three blockers, one should-fix).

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

## Re-check at `164f37d27a403c8dac886b90eff5bfb1b61c0f0e`

Fix commits `0e9de77ff` and `339c83dde` only. CI when read: `graph-diff` green, `ci` and `book-e2e` still running.

| Finding | Disposition |
|---|---|
| B1 | Fixed; `story_card.test.ts` passes. |
| B2 | Fixed. On the page, no start rule shares a room with an ending or failure, whether the other rule is compiled or just made. In the engine, a start in one room with two endings and two failures in the other, in either order and with a goal of either kind, never refused a move. |
| B3 | Three of the four breaks now fail a test. The fourth (`quest.tsx:174`, no `inherits` check) still passes, but only drops the line saying the goal is the parent's: no Add appears and nothing is lost, so a nit. |
| S1 | Fixed for a compiled child; R3 is what is left. Compiled goals written by key equal their source for all 20 quests in the committed cartridges. |
| N1 to N4 | Fixed. All 60 fields inside `exchange` and `expedition` have captions. |
| Question | Agreed: leave it. |

New findings, all in the fixes:

- **R1 (blocker, test only)** `mobile/app/author/quest.test.ts`, for `mobile/app/author/build/quest.tsx:81`: all 16 tests stay green with `...(p?.failures ?? [])` removed. That is B2's own pair, made in the other order: a compiled way to fail in the hall, then `Add rule that starts it`, would shut the hall again. The code is right today (it picks the loft); one case in `no one move both starts and ends it` would hold it.
- **R2 (should-fix)** `mobile/app/author/build/quest.tsx:74`, `:89`: `mine` never lets go of a room. Add the start rule, change it to wait for an item (the page opens it for that), let it compile, then `Add ending`: where that was the only room, the page refuses with "Each room here already has a rule for this quest that would clash. Add a room first.", which is untrue, until a reload. Undoing the start rule leaves the same entry. Drop an entry once the game holds its rule, or once it is undone.
- **R3 (should-fix)** `mobile/app/author/build/quest.tsx:193`: for a child quest not in the game yet, the parent's goal is unknown, and `Add ending` still writes a rule that waits only for the quest to be running. Once it compiles, entering that room before the goal is met is refused, as in S1. Offer no `Add ending` while a quest that `extends` is not compiled.
- **N5 (nit)** `mobile/app/author/build/quest.tsx:112`: the typed name is dropped before `ruleThat` can refuse for want of a room, so it must be typed again.
- **N6 (nit)** `mobile/app/author/build/quest.tsx:149`: with no person the file may name, an expedition's page says "To offer it, add a person first.", though an expedition takes no offer.

Evidence: `quest.test.ts` 16 of 16; `questpath`, `story_card` and `allowed` tests 24 of 24. Of 14 planted breaks, 9 were caught. Of the five that passed, two are above (R1, B3's fourth), two only make the page avoid more rooms than it must, and one changes nothing. Browser suites and the live page not run.

Verdict of the first re-check: **CHANGES REQUIRED** (R1; one test case closes it).

## Second re-check at `3563c729d589f75d0814f6e6b49009703eae6e6b`

That one commit only. CI when read: `graph-diff` green, `book-e2e` running, `ci` queued.

| Finding | Disposition |
|---|---|
| R1 | Fixed: the same break now fails `no one move both starts and ends it`. |
| R2 | Fixed: a room is held only until the game holds the page's rule. `inGame` looks for the key as the compiler writes it (`toolbox_showcase@0.0.1:reaction/attic_drench`, areas included). An undone rule holds its room until the page reloads: accepted. |
| R3 | Fixed: neither `Add ending` nor `Add way to fail` shows for a quest that `extends` until the game holds it. |
| N5, N6, `inherits` line | Fixed; putting each back fails a test. |

- **N7 (nit)** `mobile/app/author/build/quest.tsx:190`: no test covers a new quest that extends nothing. With the `extends` half of `unread` removed all 16 tests pass, and such a quest would show no `Add ending` until it compiles. The code is right.

Evidence: `quest.test.ts` 16 of 16. Of 11 planted breaks, 9 were caught; the other two are N7 and keeping the typed name after a successful Add, which writes nothing wrong. Browser suites and the live page not run.

Final verdict: **APPROVED**

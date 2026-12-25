# loka-mgcff.6: a quest's own page reads as the path a player takes, independent review

- PR #963, branch `builder/quiet-6`, reviewed at `bf9b29d431ef3304c89534c0c19c9237e1a3fbe0`.
- Governing: [book UI](../system/book-ui.md), "A quest's own page"; [builder words](../design/builder-words.md); mock-up `docs/design/build-quiet.html` (`quest`); [mechanics](../system/mechanics.md), quests; `schemas/source/defs.schema.json`, Quest.
- CI at that commit, looked at once: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. Each stop shows the words the player's journal really shows for that state or ending.
2. Every way a quest starts, is met, ends or fails is said, and "Nothing starts it" or "Nothing ends it" only when that is so.
3. What a parent writes is read as the parent's, with no pencil, and is never lost or written over.
4. The time limit's sentence is true, with the right ending.
5. Every field the old page reached can still be reached and removed.
6. A new, uncompiled or half made quest shows no wrong box and no whole form.
7. Conversations behave as before, and pencils can be pressed at 390 px.

1, 5, 6 and 7 hold (5 but for N2). 2 fails (S1, S3). 3 and 4 fail for a child quest (S1, S2). The tests do not hold 1 and 2 (B1).

## Findings

- **B1 (blocker, test only)** `mobile/app/author/build/questpage.tsx:83`, `mobile/app/author/build/questsaid.ts:57`: two central rules can be broken with the quest and conversation tests still green. The head is right in both.
  - A failure with no words of its own may show the shared `resolved` words in place of `failed`. With `resolved` "WELL DONE" and `failed` "YOU FAILED", the broken page shows "WELL DONE" under the time limit's ending. No test gives the two different words there.
  - "Nothing starts it yet." may also be said of a quest that a rule or an answer starts (`offer || ways.length` cut to `offer`). `questsaid.test.ts:27` tries only the empty case.
- **S1 (should-fix)** `mobile/app/author/build/questsaid.ts:57`: a child the game does not hold yet, `{"extends":"base","name":"…"}` over a parent with an offer, reads "Nothing starts it yet.", which is false. The goal beside it does say it is written in the quest it extends; `beginSaid` is not given `unread`. Its endings are not mentioned at all.
- **S2 (should-fix)** `mobile/app/author/build/quest.tsx:160`: `wholeOf` merges only `journal` deeply, while the compiler merges every map. With the real compiler, a child `{"extends":"find_key","deadline":{"outcome":"dawn"}}` over `{"after":120000,"outcome":"late"}` becomes `{"after":120000,"outcome":"dawn"}`, but the page says "Time runs out." with no time. In the test harness, a child that changes only an offer's label loses "with Hob", and one that changes only a patrol's interval loses who leads it.
- **S3 (should-fix)** `mobile/app/author/build/questsaid.ts:64`: the goal of a swap quest is said wrongly. `kernel/ts/src/mechanics/quest/lifecycle.ts:183` meets it when the swap is ready and does not read the policy. A swap with `"objective":{"evidence":"current_state"}` and no policy compiles, and the page says "The goal is not set yet. It is a swap of items."; with a policy it says "When …" of a condition the game ignores. No sampler has such a quest.
- **S4 (should-fix, test only)**: four more breaks stay green in the same tests.
  - `mobile/app/author/build/questpage.tsx:145`: an uncompiled quest's time limit loses its stop.
  - `mobile/app/author/build/questpage.tsx:152`: "Nothing ends it yet" is said of a quest the game does not hold.
  - `mobile/app/author/build/talkpage.tsx:146`: a pressed answer no longer stays in sight. The PR names this as a change.
  - `mobile/app/author/build/saidline.tsx:38`: a second press on a value no longer shuts its field.
- **N1 (nit)** `mobile/app/author/build/questsaid.ts:69`: "When a patrol led by Hob is over." A failed patrol is over too, and does not meet the goal. The schema says "completes".
- **N2 (nit)** `mobile/app/author/build/questsaid.ts:68`: a `patrol` or `expedition` block left behind after the goal's kind is changed is not shown, while the compiler refuses it (`lib/loka/content/patrol.ex:18`). The old page showed it; now only `Fields` reaches it.
- **N3 (nit)** `mobile/app/author/build/questsaid.ts:91`: a limit written with `at` reads "Time runs out." with no time.
- **N4 (nit, test only)** Three small breaks stay green: "Then it ends one of n ways" for one ending, or missing for two (`mobile/app/author/build/questpage.tsx:153`); a pencil on blank words (`mobile/app/author/build/saidline.tsx:84`); every ending listed again under `Everything else` (`mobile/app/author/build/questjournal.tsx:55`).
- **N5 (nit)** The PR body gives no `/code-review` result.

## Evidence

- `quest.test.ts` and `questsaid.test.ts` at the head: 24 pass.
- 12 constructed quests and 11 compiled sampler worlds drawn with the page and read against the kernel. The samplers, patrol and expedition among them, read right but for N1. S2's time limit and S3's missing policy were run through the real compiler. All throwaway code deleted.
- 22 breaks planted one at a time and restored, run against the quest, questsaid, talkpage and talksaid tests: 12 caught, 10 not (two in B1, four in S4, four in N4). The browser suites were not run against them; `build_world` may catch some of S4.
- Old page against new: every value opened its field, with its Remove. A new quest, `{}`, and empty `objective`, `offer` and `deadline` maps gave no whole form and no wrong box.
- `saidline.tsx` read against the old `talkpage.tsx`: no change of behaviour found beyond the one the PR names.
- `QuietParts` story in Chromium at 390 x 844: the pencil under a value is hit on 77% of its 44 x 44 box, with a free strip 24 px wide at full height; the value "2h" on all of its own. Both can be pressed.

Not checked: a real phone, Safari, a screen reader; the whole suites (CI's run); the page in the running Book.

Verdict: **CHANGES REQUIRED**. B1 and S4 are test cases; S1 to S3 are small fixes in the sentences and in `wholeOf`.

## Re-check at `1e3b7d48a2d2a86f23030a506e370b4fbe487c11`

One commit over `bf9b29d43`; that diff and what it touches. CI looked at once: `graph-diff` green, `ci` and `book-e2e` still running.

### Dispositions

- **B1, S4, N4:** closed. All ten breaks planted again; each is now caught.
- **S1:** the code is right: a child and a new quest read "What starts it shows once the game has it.", and one the game holds with nothing to start or end it still reads "Nothing …". Its use on the page is not tested (R2).
- **S2:** closed. `wholeOf` merges as `lib/loka/content/extends.ex` `merge` does. A partial deadline, offer and hints over compiled text keys and full refs read right, with a pencil only on the child's own.
- **S3:** closed. The compiler allows a swap only `current_state` evidence, `repeatable`, no offer and no deadline (`lib/loka/content/exchanges.ex`, `valid_quest?`), so no compiled swap makes the sentence false.
- **N1, N3:** closed. **N2:** closed for a quest whose goal is known (R1 for the rest).
- **N5:** declined, accepted.

### New findings

- **R1 (should-fix)** `mobile/app/author/build/questsaid.ts:83`: a false sentence, new in this commit. A child the game does not hold yet, `{"extends":"base","patrol":{"interval":3}}` over a patrol quest, reads "Its goal is written in the quest it extends. It also has a patrol, which this goal does not use." The parent's goal is that patrol. `unused` compares with the child's own `evidence`, which is undefined, and is not given `unread`. The same with `expedition`. It is right once compiled.
- **R2 (should-fix, test only)** `mobile/app/author/build/questpage.tsx:130` and `:151`: S1's fix can be undone on the page with the quest, questsaid, talkpage and talksaid tests green.
  - `!!pathOf(q.ref)` replaced by `true` brings S1 back: an uncompiled child reads "Nothing starts it yet." The page test's `doesNotMatch(/Nothing (starts|ends) it/)` cannot see it, since its quest has an offer.
  - Replaced by `false`, or the Ends stop always `WORDS.unknown`: a quest the game holds with nothing to start or end it reads "… shows once the game has it." No page test draws such a quest.
- **R3 (nit)** `mobile/app/author/build/quest.tsx:160`: while the world does not compile, a key the child's file no longer has is still read from the old compiled quest. A child whose goal was changed from getting the ring to a condition reads "When the player gets ring after it starts." until the next good compile; before this commit its own goal won. No change is asked for.

### Evidence

- The four test files at this head: 40 pass.
- 19 breaks planted one at a time and restored: 16 caught, three not (R2).
- About 25 constructed quests drawn with the page's test harness. Each new value (a swap, a condition beside it, a leftover patrol or expedition, "a set time") opened its field, compiled and not.
- Throwaway code deleted.

Not checked: the real compiler was not run again (its merge and swap rules were read); a browser.

Verdict: **CHANGES REQUIRED**, narrowly: one condition in `unused` with its case (R1), and page cases for S1 (R2).

## Second re-check at `de752defbb967ae795de6e15a67c571f3e3a9480`

One commit over `1e3b7d48a`, three files; that diff and `goalSaid`'s one caller. CI looked at once: `graph-diff` green, `ci` and `book-e2e` queued.

- **R1:** closed. `unused` (`mobile/app/author/build/questsaid.ts:83`) says nothing while the child is not compiled and writes no evidence of its own. Drawn: a patrol, an expedition, and a swap, each over an unread parent, say nothing false; a child with evidence of its own, and a compiled quest, still name the leftover walk.
- **R2:** closed. The new page test draws both an uncompiled child with no offer and a held quest with nothing to start or end it.
- **R3 (nit):** stands, no change asked for.
- **R4 (nit, no change asked for)** `mobile/app/author/build/questsaid.ts:83`: the early return also covers the swap's sentence. An uncompiled child `{"extends":"base","exchange":{},"objective":{"policy":"p"}}` no longer says that its condition is not waited for. Nothing false is said, `Fields` still opens the condition, and the sentence is there once compiled.

Evidence: the quest, questsaid, talkpage and talksaid tests: 41 pass. Seven breaks planted one at a time and restored. Six caught: `held` always true, `held` always false, the Ends stop always unknown, always none, R1's condition off, and R1's condition for every quest. One not: silence for every uncompiled child, even one with evidence of its own, which only leaves a sentence out until it compiles.

Not checked: the real compiler and a browser were not run again.

Verdict: **APPROVE WITH NOTES** (R3 and R4, nits).

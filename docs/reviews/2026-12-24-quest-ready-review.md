# loka-k3z4h: a rule that ends a quest reads its goal, independent review

- PR #965, branch `builder/quest-ready`, reviewed at `62bc49594ce584bd888081bc2ca20d81cbfd892b`.
- Governing: `docs/system/cartridge.md`, "Named conditions"; `docs/system/book-ui.md`, "A quest's own page"; `resolution` and `holdsNow` in `kernel/ts/src/mechanics/quest/lifecycle.ts`; `terminal` in `kernel/ts/src/mechanics/reaction.ts`.
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

1. What `quest_ready` becomes holds only when `quest.resolve` would be accepted, for each kind of goal; a kind it cannot say is refused.
2. It is read after `extends`, bundles, behaviours and params, and never reaches the artifact.
3. Each fault is told once, where the author can mend it; a cycle through goals and conditions ends in a fault.
4. After a goal changes, the rule waits for the new one and the player's move is not refused.
5. Build can say it and pick it, and offers a hint only where the compiler takes one.

2, 4 and 5 hold. 1 holds but for S1; 3 but for N1 and N2.

## Findings

- **S1 (should-fix, one sentence and a ticket)** `docs/system/cartridge.md:329`: the text says the leaf is what the engine asks before `quest.resolve`, but the two are read at different times. A rule's `when` is read at the event's time (`reaction.ts`, `then` in `sequence`), the goal at the world's clock (`terminal` gets `world`). A timed action's events carry its start, so a goal that reads the clock can hold for the rule and not for the step. Run: goal `time_window` 0 to 1, hours of 100 units, a rule on the fact an action sets, that action with `duration` 250, done at clock 0: `precondition_failed`, the whole action refused. With `duration` 50 it resolves. The copied goal fails the same way, so the engine's gap is older than this change and is no reason to hold it. Name the limit in the text and file the engine's part. A goal with a leaf about the event's subject (`"subject": "subject"`) has the same gap: `terminal` passes no subject (by reading).
- **S2 (should-fix, tests only)** `test/loka/content_quest_ready_test.exs:78`: three branches can break with the focused tests green. Each was planted alone: the `exchange` guard gone (`lib/loka/content/conditions.ex:93`; a rule waiting for an exchange quest then loses its `OUTCOME_MISMATCH`); a full reference read to a wrong key (`conditions.ex:220`; a sound rule is then refused); a bundled quest's place lost (`conditions.ex:87`; a goal that waits for itself is then told at the wrong place). The head is right in all three (probes). Add an exchange quest to the refused cases, a full reference to the first test, and a bundled quest whose goal waits for itself.
- **N1 (nit)** `lib/loka/content/conditions.ex:133`: a goal that names an unknown item is told at the quest and again at `reactions/ends.when.items[1].item`, a path the author's file does not have; an undeclared capability likewise. The comment there says a goal's faults are its own file's to say. `named` does the same today.
- **N2 (nit)** `lib/loka/content/conditions.ex:99`: a quest whose own file is refused (no objective, unknown evidence, a missing parent) gives each rule that reads it a second fault, `OUTCOME_MISMATCH` or `UNRESOLVED_REFERENCE`.
- **N3 (nit)** `lib/loka/content/conditions.ex:220`: a full reference is read by its key alone, so one with `"kind": "item"` or another `cartridge_id` compiles as this cartridge's quest.
- **N4 (nit)** `lib/loka/content/explain.ex:53`: with the `quest_ready` row's key misspelt, every test file that names `explain` stays green, so nothing holds its wording.
- **N5 (nit)** the PR body has no `/code-review` result, and "13 planted mistakes, each caught" does not say which.

## Evidence

- Focused tests at the head: 12 Elixir and 41 Build tests pass.
- Compile and play, a throwaway copy of `quest_sampler`: with the old copied goal, a changed goal refuses the move into the room (`precondition_failed`). With `quest_ready` the move is accepted, the quest stays active, and the next entry after the new goal is met resolves it. The reported fault is gone.
- About 20 compiles: short and full references, under `not`, another quest's goal, a bundled quest, a behaviour's `param`, deep nesting, the quest's own journal: none leaves the leaf in the artifact. An abstract, unknown or wrong-type quest, a patrol, an expedition and an exchange are refused at the rule; cycles through a condition, through two quests and in a bundle end in `CONDITION_CYCLE`.
- A `clock_hour` rule with a clock-reading goal over a long wait: accepted, no fault.
- 17 breaks planted one at a time and restored: 13 caught, among them the wrong state, the active check dropped, a goal not set read as met, no cycle edges, the sentence and the picker entry gone, `Add ending` and the new way to fail reverted, the hint guard and `told` in the cutscene. The four that survive are S2 and N4.

By reading only: Build's pickers, sentences, story map and "why not" (none misses the new op); order with waits and zones; whose quest it is where several characters hold one.

Not checked: Build in a browser; the whole suites; the private cartridge.

Verdict: **APPROVE WITH NOTES**.

## Re-check at `dfc8320932f24a1d5856298699ae71796992c677`

Read: the one commit over `62bc49594`, a sentence in `docs/system/cartridge.md` and tests; no code changed. CI: no runs yet, the push was under way.

- **S1 closed.** The limit is named under "Named conditions", and it says what the run showed. The engine's part is `loka-gv3do`.
- **S2, N4 closed.** The same four breaks, planted one at a time and restored, now each fail `content_quest_ready_test.exs`: the `exchange` guard, the full reference, the bundled quest's place, the explain row. The two focused files pass at the head (14).
- **N1, N2, N3 unchanged, accepted**: slips of the author's own, and `named` does the same as N1. **N5 declined, accepted.**

Not checked: as above.

Verdict: **APPROVE**, the merge waiting for green CI.

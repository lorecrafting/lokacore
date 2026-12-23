# loka-kgd.225: told lines in other words, first independent review

- PR #937, branch `kernel/varied-receipts`, reviewed at `77043b33c67d2e75906ca6d547693f47cab81cbb`.
- Governing: [Narration variety](../system/mechanics.md#narration-variety-and-visit-tiers-toolbox-row-w7), [save.md, receipts](../system/save.md#receipts).
- CI at the head: green (`ci`, `book-e2e`, `graph-diff`).
- Verdict: **CHANGES REQUIRED** (one blocker, a missing test). The code is right in every play tried; no code change is asked for.

## Must be true

1. Every meal, bandage and answer the kernel can commit is read back, in any wording and with any later line it can have.
2. The wording accepted is the one the command picks, no other.
3. A receipt held to one line can never honestly have two.
4. No other save check compares a told line with an authored key and refuses it.
5. What is loosened is named in the PR.

## Findings

- **B1 (blocker, test only)** `mobile/authority/local-story/varied_line.test.ts:121` (`answered`), for `dialogue-receipt.ts:83-86`: nothing tests a varied `narration_variants` line. With `wording` applied to `option.narration` only, all 11 related test files stay green. The play that break loses: the sphinx's right answer has a variant that holds, and the variant's line has `alternates`; answer `tide`, and the told line throws `malformed JSON: invalid committed dialogue answer`. Driven here: passes at the head, red under the break. Add that one case.
- **N1 (nit)** `mobile/authority/local-story/food-receipt.ts:47`: the bandage's "exactly one line", which the PR body says stays, has no test. With the count loosened to "at least one", the same 11 files stay green, so a damaged receipt with a second line would be read. The rule is moved from `narration.ts`, not new.
- **N2 (nit)** `mobile/authority/local-story/varied_line.test.ts:1-2`: the header says what reads the line back "takes each" wording. It takes only the one the command picks, as the PR body says.
- **N3 (nit)** The PR body gives no `/code-review` result.

## The questions asked

- **Honest receipts still refused:** none found. The other key comparisons are `commerce-save.ts` `said`, which already varies the line, and `combatLines` and `arrival`, which only route it (loka-kgd.226). A failed choice check tells a line `dialogueDetail` does not know, but the compiler refuses a check beside anything that makes an answer checked (`check_kinds.ex`, `@plain`).
- **One line for a bandage and a wrong answer:** true. Neither emits an event, writes a fact or a level, or advances time, so no rule, job, level, death or ambient line can follow. The closing sweeps add operations, not lines.
- **Loosened:** nothing unnamed. A right answer may still tell any variant's line, not only the one that held; main does the same.

## Evidence

- `varied_line.test.ts`: 4 pass at the head; all 4 fail with the three source files from the merge base.
- Driven here, each told, read back live and reopened, with the bare key refused: a varied `narration_variants` line; a wrong answer with no limit; the last wrong answer, which closes the talk; a right answer with a `narrate` step and a rule that both speaks and writes a fact.
- Planted breaks caught: the right answer's key check skipped, the bandage's key check skipped, a meal held to one line. Not caught: B1 and N1.
- Files run: `varied_line`, `riddle`, `branching_reload`, `hidden_skill`, `escort_repeat`, `c5_bleed`, `infirmary`, `scoped_facts`, `d10_knowledge`, `dialogue_cookbook`, `dialogue_end_talk_save`.
- By reading only: the one-line proof, the compiler rule, and the search for other comparisons.
- Not run: the whole authority suite (the author reports 672 pass), browser suites, a phone save.

## Re-check of `1200a4e3d`

Only tests and records changed since `77043b33c`. `varied_line.test.ts`: 5 pass. Each break was planted again.

- **B1 closed:** with `wording` on `option.narration` only, "answered with a reply of its own" is red.
- **N1 closed:** with any number of lines accepted, "bandaged" is red; the same for a riddle with a try limit (`riddle-receipt.ts:24`), "answered wrong" is red.
- **N2 closed.** **N3 open** until the PR body gives the `/code-review` result.
- The second reviewer's note: with any listed wording accepted for an answer, all three "answered" tests are red.
- **N4 (nit, code this PR does not touch)** `mobile/authority/local-story/dialogue-receipt.ts:106`: the one line of a wrong answer to a riddle with no try limit has no test. With the count loosened, `varied_line` and seven riddle and dialogue files stay green, so a damaged receipt with a second line would be read.
- CI had not run at this head (not pushed yet). Not run: the whole authority suite, browser suites, a phone save.

Final verdict: **APPROVE**

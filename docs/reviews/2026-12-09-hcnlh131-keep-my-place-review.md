# Review: keep-my-place offers Drop the rest and names steps in words; a delete closes the sheets of what it took (PR #879, loka-hcnlh.131 PR B)

- PR #879, branch `builder/131b-place`. Reviewed at `88fd675afdc24ca831bf8e48f1a879ec47ff3ca6` (an empty re-run commit; the last code change is `275783181`).
- Governing: [book-ui.md](../system/book-ui.md) Keep my place (`:1031-1038`) and the room sheet's Delete (`:~1130`); [builder-ux-audit-2026-12-02.md](../design/builder-ux-audit-2026-12-02.md) F12.3 (`:279-282`). F5.1 is out of scope (an open owner question).
- Merge: main `bb446e4f0` (with #876 and #878) is not in the branch, but `git merge-tree --write-tree origin/main origin/builder/131b-place` is clean and GitHub reports MERGEABLE/CLEAN. No merge is needed.
- CI at the head (`gh run list --commit 88fd675a…`): ci success, book-e2e success, graph-diff success.
- `/code-review`: reported in the PR body; its one issue (go-to-room never named its room) is fixed in `275783181`.
- Verdict: **APPROVE WITH NOTES**. Two should-fix test gaps (they may become a follow-up) and three nits. The behavior matches the spec.

## Must be true (written before the diff)

1. Drop the rest keeps exactly the steps before the refused one, and replays them.
2. The notice names the refused step in words, never a ref: `go to <room>`, `talk to <name>`, else the action's words and target names; a step with no words reads `step N was refused.`
3. A confirmed delete closes the deleted file's sheets and the sheets of each file `Delete all` also took; a Cancel or a refusal closes nothing.
4. No conflict with main.

## Checks run

- 1 holds. `place.ts:208` `dropRest = steps.slice(0, index)`; `panel.tsx:216` replays it through `jumpTo` only when `refused` is set.
- 2 holds. `build.ts:77-95` `said`; `strip.tsx:47-49,56` wires `nameOf` (written name, else room title, else key; never a ref) and `talks` (a `/story` node of kind `dialogue` whose ref ends `:dialogue/<key>`, which is what `kernel/ts/play/reach.ts:58-96` emits; a dialogue's talk action key is the dialogue key, `kernel/ts/src/mechanics/dialogue/selection.ts:205-240`).
- 3 holds. `roomedit.tsx:244-262`: the 409's `set` is kept in `also`; the close runs only after a confirmed, successful delete. Every file in `set` comes from `find.ts` `taken` and is a true deletion. The audit's screenshot symptom (a `def:` sheet left open) was already closed before this PR.
- 4 holds (above).
- PR-body cites (`place.ts:208`, `panel.tsx:216`, `build.ts:77`, `strip.tsx:48,56`, `roomedit.tsx:244-260`, the three test lines) all match. "No engine files are touched, so there is no mutation run" is right per developer.md Done.

## Tests of the tests

`bin/mutate_diff.sh origin/main`: 14 mutants, 6 red, 6 survived, 2 no tests.

| Result | Mutant |
|---|---|
| red | `place.ts:208` `0`→`1`; `build.ts:87` `===`→`!==`; `build.ts:88` and `:89` drop return; `build.ts:89` `&&`→`\|\|`; `roomedit.tsx:257` `2`→`3` |
| survived | `build.ts:82` `&&`→`\|\|`; `build.ts:83` `\|\|`→`&&` and guard dropped; `build.ts:87` `&&`→`\|\|`; `strip.tsx:49` `===`→`!==` and `&&`→`\|\|` |
| no tests | `panel.tsx:216` `!==`→`===`, `&&`→`\|\|` |

## Findings

- **S1 should-fix**, `mobile/app/author/build/strip.tsx:47-49`. The real `talks` and `ref` wiring is unpinned: `build.test.ts:483` passes stand-ins, and the only Notice test (`field.test.ts:477-483`) refuses `go north`, which has no targets and no dialogue. Scenario: `n.kind !== 'dialogue'` (or `||`) makes a refused `take` read `talk to Old Bram`, or every dialogue step read `talk to`, and every test stays green. `talk to <name>` is F12.3's headline example. Should-fix, not blocker: the slice's core logic (`dropRest`, each `said` branch, the close set) is pinned by red mutants; only this one-line wiring predicate is not, it matches `reach.ts`'s real node shape by reading, and a break would change the wording of an author-only notice, not the replay.
- **S2 should-fix**, `mobile/app/author/build/build.ts:83`. `said`'s fallback to `named` is unpinned (the refusal tests at `build.test.ts:477-478` use the default `named`). Advance steps and malformed steps really are refused (`place.ts:275,281,286`). Scenario: drop or invert the guard, and a refused `{advance}` step destructures `undefined` and throws in the strip's Notice, with every test green. One `said({advance: 600}, …)` assertion closes it.
- **N1 nit**, `mobile/app/author/build/build.ts:87`. `&&`→`||` survives: a refused non-cheat step whose input carries `room` would read `go to …`. Only cheats carry `room` today.
- **N2 nit**, `mobile/app/author/panel.tsx:216`. No test reaches `drop` through the panel; `field.test.ts` checks only that the strip button calls `drop`.
- **N3 nit**, `docs/rnd/in-game-builder-mode-2026-11-19.md:377` still says `Drop it and go on` and `dropStep` (an rnd note; history).

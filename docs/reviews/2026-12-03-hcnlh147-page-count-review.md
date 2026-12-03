# Review: Build's Checks badge page count `· M here` (PR #862, loka-hcnlh.147)

- PR #862, branch `builder/147-page-count`. Reviewed at `17f727dc8935e4e5275c0a37fdc2073d421f499f`.
- Governing: [book-ui.md Checks, Page count](../system/book-ui.md#author-mode-dev-only) (:997-1010); [Review stance](../WORKFLOW.md#review-stance).
- Lane note: this is a builder-UI slice, for which the workflow calls for a PR comment and no record. The brief asked for a record on `review-862`.
- CI at the head: ci, book-e2e and graph-diff all completed with success.
- `/code-review medium` is reported in the PR body.
- Verdict: **APPROVE WITH NOTES** (one small should-fix, two nits, one question). Revised after the first draft: B1 became Q-B1.

## Must be true (written before the diff)

1. ` · M here` follows ` · N unwritten` and shows only when M > 0 and N > 0. M ≤ N always.
2. A refused compile (N = 0) shows only its refusal.
3. M counts the drawn page's unwritten text keys by key, including a choice's label and a line whose field is open. Opening a field or pressing Cancel does not change M.
4. M is recounted on a compile and when the drawn lines change, never on a walk step or a focus move.
5. The badge's own text is its accessible name. There is no live region and no new press.

## Checks run

- 1, 2: `badge` filters N's own keys (build.ts:142), so M ⊆ N, and N = 0 gives M = 0. A refused compile pushes `placeholders: {}` (kernel/ts/play/author.ts:167). Both hold by construction.
- 3: The open field keeps its box (field.tsx:133). Labels are boxed on Build (field.tsx:144). Titles and link names are boxed (field.tsx:112-119). This holds.
- 4: page.ts:27-29 redraws only when the set changes. The page.test.ts:308 redraw count backs this. It holds.
- `bin/mutate_diff.sh origin/main`, run after `bin/worktree_setup.sh`, gave a clean baseline and red-narrow 10/10.
- Narrow `bin/mutate.sh` against page.test.ts and build.test.ts: page.ts:71 with the stop's clear removed went red-full. build.ts:142 with `Math.min(drawn.size, N)` went red-full. **field.tsx:112 with `=== 1` changed to `> 0` SURVIVED.**
- Rerun cites: build.ts:142 and page.ts:71-72 match.
- Overlap with loka-hcnlh.132: that work is uncommitted (hcnlh132 worktree). Its Build.tsx hunks are at about :43, :74, :137, :159 and :268, and its build.test.ts hunks at :30 and :67. None touches Build.tsx:232 or build.test.ts:350-375, so the textual risk is low.

## Findings

- **Q-B1 question**, field.tsx:112 (`drawn.length === 1`). The mutant `> 0` survives: in page.test.ts:308 every bound word set names one key. It appears equivalent for M. A `~` line carries its key's own zero-width marks (prose_rules.ts:48-55), so `drawnWords` binds it to one key. The `said` fallback matches only written words, which are not in N, or a refused compile's file words (N = 0, so `here` is hidden). Can the fallback name an unwritten key while N > 0? If it can, add one case to page.test.ts:308.
- **S1 should-fix**, PR body "Mutants" table. Rows 3, 4 and 6 name code that is not at the head (`drawn ? ({ ref: box(...) })`, `box(drawn, blank, true)`, `unwritten.filter(drawn.has)`). Either they ran on an earlier commit, or the table is stale. Replace the table with the mutate_diff table above.
- **N1 nit**, field.tsx:171 (dev Q1). Two lines that draw one key share one box, so an unmount drops the key. A sibling line that re-renders re-adds it in the same commit (a new ref closure), so the count is wrong only next to a memoized line. `walkable` and `edit` have the same limit from before this slice. A per-key ref count is not warranted; file it in Beads.
- **N2 nit**, PR has no screenshot of the badge (step 8). The wording matches book-ui.md:1001.

- Tests (step 5): expected values are hand literals (`'Checks · 7 unwritten · 5 here'`). No frozen fixtures were touched. The redraw count is behavior the spec requires, not a change detector.
- Over-engineering (step 6): none found.
- S1 is a PR-body edit, a small should-fix with no fix round.

## Developer questions

- Q1: see N1.
- Q2 (Build turned on, first frame low): accepted. Turning Build on rewrites the lines (hints, icons). The observer fires and the next frame recounts, so the count is at most one frame stale.
- Q3 (performance of the set compare): no risk. `reapply` runs at most once a frame and only on DOM mutations, over tens of keys. It sits next to `paletteNear`, which costs more.

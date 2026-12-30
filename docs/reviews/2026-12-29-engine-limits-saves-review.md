# loka-tf2yw.15: time never stops for good, the saves half, independent review

- PR #999, branch `builder/engine-limits`, reviewed at `9eb52c46cab9e05d5ebbddb7e0389bb388721825`. This half: `bb80689ad` (trace size),
  `72e90545b` (one view a pulse), `2a9395c5a` (helpers move), `f68793000` (quest row), `88c6ee0b3` (waking test). The limits, the
  compiler and the contract (`832346a20`, `9eb52c46c`) are another reviewer's.
- Governing: ADR-072 in `AGENTS.md`, [storage lessons](../lessons/storage.md), [Book UI, Page life](../system/book-ui.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true (written before reading the code)

1. After any commit the reopened save equals the live state, with its revision, clock and random numbers. Holds.
2. A row gone in memory is gone on disk, and no other row is deleted. Holds.
3. The view shown belongs to the world whose token goes with it; a new world has a new view. Holds.
4. A pulse still announces each step. Holds.
5. The trace's size is newest minus oldest plus one, 0 when empty. Holds, as before the change.
6. The helpers move unchanged and the Elixir translation agrees. Holds.
7. A press held in the old game never writes into a new one, and a test sees it. Holds.

## Findings

No blocker, no should-fix.

- **N1 (nit)** `mobile/app/book/Riddle.tsx:45`: "a redraw ... shows nothing" is no longer so. A right riddle answer was taken away by the
  next redraw, because each one had a new view; the view is now kept, so the word stays until the world changes. Seen by running it:
  shown on 1 draw of 4 before, on 4 of 4 now, and still there after an idle pulse. The spec asks for a held moment, so the player
  loses nothing; the comment should say what happens.
- **N2 (nit, by reading; the kept view was run)** `mobile/app/book/actions.tsx:139`, `useFocus` (Pick rows, Shelf, Hotbar): a refused press leaves the view
  as it was, so the pressed row stays remembered. If the world later takes that row away, keyboard or screen reader focus jumps to the
  page title though nothing was just pressed. Before, the next redraw forgot it.

**The re-export** (`kernel/ts/src/mechanics/description_variant/rule.ts`) cannot go by itself. On `main` with #998, `kernel/ts/play/text.ts:9`,
`kernel/ts/src/view/knowledge.ts:15`, `view/quest_journal.ts:9`, `view/view.ts:38` and 14 files in `kernel/ts/test/` still import
the two names there. It can go in the change that moves those imports.

## What was run

1. **Reopened save against live state**: after each of 11,652 saves in the local-story tests the file was loaded again and its state and revision
   compared with memory: all equal. With one section left unwritten on purpose the same check fails.
2. **Raw rows against memory** in 10,529 commits, 509 of which write a row more than once (bleeds, choices, containers, encounters, facts,
   jobs, population, quests, resources, statuses) and 11 retire a quest: no difference.
3. **Quests by hand**: write then retire, retire then write, two and three writes, all in one delta, twice over: rows and head equal
   memory. The old code throws on three of the seven. Retiring and retaking the same instance, and retiring one never there, are refused
   before the save. These made-up sequences do not load again with the old or the new code (cause not pinned), so only
   their rows were compared.
4. **The view**: 6,823 projections compared with one built fresh, over the elapsed, waking, start-over, long-absence, fault and rollback
   tests: none old. The Book's tests with the shared view frozen: none writes to it.
5. **Trace size**, old and new query side by side: empty, one row, pruned, with gaps, emptied: equal. Both ends are looked up.
6. **Merged with `main`**: no conflict, kernel and app type checks clean, Elixir against TypeScript on `showcase_combat`, `voices` and
   `showcase_body`: 200 modules, 0 different.
7. **Faults planted**: a view never renewed, a view always rebuilt, a missing quest row never deleted, every quest row deleted: each red.
8. **The waking test's "new save is untouched"** (`waking.test.ts:264`) does go red on its own: with the held press's receipt planted in the new
   save, and with the new save's time target moved.

## Not checked

A browser or a phone; screen reader focus (N2) in use; two real processes on one save file; any full suite; the timing figures in the PR text.

Verdict: **APPROVE WITH NOTES**

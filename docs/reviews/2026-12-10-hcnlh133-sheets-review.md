# Review: Build sheets list fields by use, name them Name, say Saved, select a number on focus; Room/Person/Item sheets open on Name and description (PR #882, loka-hcnlh.133 part A)

- PR #882, branch `builder/133-sheets`, reviewed at `be886fc60870c4f8f110c74abaff21479615bb47`. A Build behavior change (field order, Saved after a write, number focus), so this record.
- Governing: [book-ui.md, Room sheet, Person and Item sheets, the generic sheet](../system/book-ui.md) (lines 1124-1127, 1165-1166, 1329-1338, 1366-1368); [builder-words.md](../design/builder-words.md) (lines 211-214); [builder UX audit](../design/builder-ux-audit-2026-12-02.md) F4.1, F4.4, F4.5, F4.6.
- CI at the head (`gh run list --commit be886fc6…`): graph-diff, ci and book-e2e success (book-e2e after one rerun, per the brief: `phone.ts:257`, loka-hcnlh.151).
- Merge: `origin/main` is an ancestor of the head (0 commits behind); `git merge-tree` clean.
- `/code-review`: run by the developer at medium (1 fixed, 1 disputed; dispute upheld below).
- Verdict: **CHANGES REQUIRED** (B1, B2) at be886fc60; **APPROVE WITH NOTES** at the re-check of `6e46f651a` (below).

## Must be true (written before the diff)

1. The Room, Person and Item sheets show the file's name and description first, as the generic sheet's blocks (same write path, same keys, so drafts, folds and Saved carry over); none for an area-bundle room; an `extends` file shows only the ones it writes.
2. Object fields are ordered name/title, description, other words (incl. `*_variants`), placement, rest, mechanics; stable within each group (file order); deterministic.
3. Reordering drops nothing: every present field, required ones included, stays drawn; absent ones stay in `Add…`.
4. Only a root `name`/`title` is captioned `Name`; the accessibility label stays the schema name; the `~` hint follows the caption.
5. `Saved` shows for 2 s after a write that went through, and disappears on its own after 2 s; never on a refusal; kept across the reload the write causes.
6. A number field selects its value on focus, but not when it holds a draft brought back by a reload.
7. book-ui.md and builder-words.md say what ships; no player-facing words change.

## Checks run

- Focused tests at the head: `node --test author/sheetuse.test.ts author/formkeep.test.ts author/about.test.ts`, 14 pass.
- Spec: book-ui.md 1124-1127, 1165-1166 (sheets open on Name and description; none for an area bundle; an `extends` file only what it writes), 1329-1338 (by-use groups), 1366-1368 (Saved, number focus); builder-words.md 211-214. The code meets all seven requirements; B1 and B2 below are gaps in the tests, not bugs in the behavior.
- Order: `byUse` (`order.ts:22`) is a stable sort over a numeric rank, over keys in file order, so it is deterministic and only reorders: no key is dropped, present required fields stay drawn and absent ones stay in `Add…`.
- `about.test.ts:143` now expects `Unwritten: Name`: right; builder-words.md gives that hint, and the placeholder uses `caption` (`form.tsx:282`). The page's in-place field keeps `Unwritten: <name>` (`field.tsx:318`), as book-ui 1121-1123 says.
- Disputed /code-review finding (Saved missing the reload): **dispute upheld.** After `/change` resolves, the path to `wrote` (`form.tsx:273`) is all promise continuations. The only reload is `App.tsx:79` `location.reload()`, which waits on a new chapter sha256, so a compile and a Metro bundle first. The live `push` that `/change` sends before its 200 reaches `hear` → `compiled()` (`roomedit.tsx:55`), which clears a flag and does not reload.

## Tests of the tests

`bin/mutate_diff.sh origin/main`: 30 mutants, 7 red, 23 SURVIVED. Most of the survivors are one-hop artifacts: `sheetuse.test.ts` and `formkeep.test.ts` load the sheets dynamically, so the script never pairs them with `order.ts`, `formwrite.ts` or `form.tsx`. The diff run's `form.tsx:282` `9 -> 10` mutates the `ruling 9` number in a comment, so it is equivalent. Its `generic.tsx:241` `|| -> &&` differs only for a definition with no `properties`, since an undefined `g` also leaves `props` undefined; I did not examine it further. So I reran hand-written mutants (`bin/mutate.sh`) against `sheetuse`, `formkeep` and `about`:

| Mutant | Result |
|---|---|
| `order.ts:9` name not rank 0 | red |
| `order.ts:9` title not rank 0 | **SURVIVED** |
| `order.ts:12` description ranked with words | red |
| `order.ts:13` `\|\|` → `&&` (words) | red |
| `order.ts:16` place ranked with the rest | red |
| `order.ts:19` the rest after mechanics (`4` → `6`) | **SURVIVED** |
| `order.ts:25` sort reversed | red |
| `order.ts:30` caption on depth 2 | red |
| `order.ts:30` root `title` not captioned Name | **SURVIVED** |
| `form.tsx:282` placeholder uses the schema name, not `caption` | red (`about.test.ts:143`) |
| `form.tsx:282` `shown === '~'` → `!==` | red |
| `formwrite.ts:67` `fade(key)` dropped from `wrote` | **SURVIVED** |
| `formwrite.ts:63` `[...saved.keys()].forEach(fade)` dropped | **SURVIVED** |
| `formwrite.ts:66` 2000 → 20000 | red |
| `formwrite.ts:50` `>` → `>=` | SURVIVED (equivalent at 1 ms) |
| `form.tsx:285` `&&` → `\|\|` | red |
| `generic.tsx:244` `need.includes(k)` → `false` | **SURVIVED** |

## Findings

- **B1 (blocker; by the rule that a green suite on narrow core mutants blocks): Saved never fading is untested.** `formwrite.ts:67` and `:63`: dropping either `fade` call keeps every test green. `sheetuse.test.ts:151` moves `Date.now` and re-renders the body itself, so it checks `isSaved`, not that the caption goes away. Failure: drop `fade(key)` from `wrote`. A write whose compile is refused, or held (no reload), then shows `Saved` until some unrelated redraw. Drop the `forEach(fade)` line, and after every reload `Saved` sticks. The PR body's "Break: ... Saved that never fades" claim for `:151` is not backed. Fix: with fake timers (or by counting `known.redraw` calls), assert that a redraw is scheduled at about 2 s after `wrote` and after a re-import that carries `saved`.
- **B2 (blocker, same rule): half of F4.4's order and caption is unpinned.** First, "the rest, then the fields `Add mechanic…` offers" (book-ui 1338): ranking the rest after the mechanics (`order.ts:19`, `: 4` → `: 6`) stays green, because `sheetuse.test.ts:98`'s WREN has no field in the rest group. Failure: a person file that `extends` another and has `capacity` lists `capacity` before `extends`, and CI passes. Second, the root `title`: it is untested both as rank 0 (`order.ts:9`) and as the `Name` caption (`order.ts:30`), and both mutants stay green. `source.cartridge` has a root `title`. Failure: the cartridge sheet captions its title `title` and lists it after its other fields, and CI passes. Fix: add one rest-group field to WREN's expected order, and assert order and caption on one fixture with a root `title`.
- **N1 (nit; an author-side edge case):** `generic.tsx:244` `need.includes(k)`: a non-`extends` file missing its required `description` would show no Description block on its Room or Person sheet. This is unpinned.
- **N2 (nit):** `generic.tsx:25` declares a local `type Obj`; `formwrite.ts` already exports `Obj`, and `generic.tsx:14` already imports from it.
- **Q1 (question):** `byUse` reorders every object, nested ones and maps (`form.tsx` `object()`) included. An NPC `ask` map with a topic keyed `room` or `name` would list that topic first. Is it meant to apply to maps, or only to schema-defined objects?

## Disposition

Awaiting the fix round: B1 and B2, plus the PR-body claim for `:151`. A `bin/mutate_diff.sh` table is not required of this slice: `mobile/app` is not an engine path under developer.md's Done list.

## Re-check: fix round 1

- **Reviewed:** `6e46f651a` (fix commit, parent the main merge `b04cee248`); scope is the fix diff only, per the re-check rule. /code-review was not rerun this round; I read the fix diff per hunk in its place.
- **CI:** `gh run list --commit 6e46f651a…`: ci, book-e2e and graph-diff all success.
- **Merge:** origin/main has no commits outside the head; `git merge-tree` is clean.

| Disposition | Fix | Mutant (narrow run: sheetuse, formkeep, about) | Result |
|---|---|---|---|
| B1 | `sheetuse.test.ts:182`, `formkeep.test.ts:38` on mock timers, counting `known.redraw` | drop `fade(key),` (`formwrite.ts:68`) | red |
| B1 | same | drop `[...saved.keys()].forEach(fade)` (`formwrite.ts:64`) | red |
| B2 | `sheetuse.test.ts:126`; `Mechanics.fields` (`generic.tsx:70`), `byUse` own-field check (`order.ts:25`) | `order.ts:20` `: 4` → `: 6` | red |
| B2 | same | `title` out of rank 0 (`order.ts:10`) | red |
| B2 | same | `title` out of the caption (`order.ts:31`) | red |
| B2 | same | `fields: addable(…)` → the old unwritten-only list | red |
| B2 | same | `form.tsx:170` `m?.fields ?? []` → `[]` | red |
| Q1 | `order.ts:25` own fields only; book-ui Objects line amended | `Object.hasOwn(own, k)` check removed | red |
| N1 | the hut fixture has no name; `sheetuse.test.ts:146` | `generic.tsx:244` `need.includes(k)` → `false` | red |

All nine are red; the worktree was clean afterwards. N2: `generic.tsx:14` imports `Obj` from `formwrite.ts`, and the local type is gone.

- **B2's spec change** (book-ui.md 1337-1342: the `Add mechanic…` fields, written or not, go last; author-keyed maps keep the file's order) matches `order.ts:22-27` and `generic.tsx:70`. The fix also corrects a real ordering bug in be886fc60: a written mechanic used to rank with the rest, because the old list held only unwritten menu fields.
- **PR-body claims** for `:126`, `:146`, `:182` and `formkeep.test.ts:38` are backed by the mutants above.
- **Test honesty:** the expected orders are written by hand, not computed by `byUse`; the mocked timers are reset in `t.after`.

### Findings

- **N3 (nit, no action needed):** `generic.tsx:70` `fields` does not depend on the cartridge, but `mechanics()` returns `undefined` when `cartridge.json` is unread or half-written (`generic.tsx:61`). In that state a sheet ranks its written mechanics with the rest. The order is still deterministic, and nothing becomes unreachable. be886fc60 behaved the same way.

### Verdict

**APPROVE WITH NOTES.** B1 and B2 are resolved and N1, N2 and Q1 are dispositioned. N3 needs no fix round.

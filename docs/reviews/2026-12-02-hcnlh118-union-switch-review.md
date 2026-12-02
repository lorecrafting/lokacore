# Review: a union branch switch seeds the new branch's required reference (PR #846, loka-hcnlh.118)

- PR #846, branch `builder/118-union-switch`. Reviewed at `4d1d7de2818a89fb1bd7ff16392e8491ec45d2dd`.
- Governing: [book-ui.md](../system/book-ui.md) Build: the generic sheet, Picks and Objects (book-ui.md:1260-1277); walk 2 N5.
- CI at the head (`gh run list --commit 4d1d7de28…`): graph-diff, ci and book-e2e all succeeded.
- `/code-review medium`: reported in the PR body.
- Verdict: **APPROVE WITH NOTES** (one nit).

## Must be true (written before the diff)

1. A switch is still one write that sets the new tag and keeps the fields the two branches share.
2. A required field the new branch lacks is filled with a value the compiler takes: its least value, else a key of the field's own kind that the file may name, and never the item being edited.
3. A required field nothing can fill is drawn open, not listed as `<name> (required)` under `Add…`.
4. The fix is generic (every union), with no ItemLocation special case. A switch with nothing missing writes what it wrote before.
5. The tests go red without the fix.

## Checks run

- Requirements 1-5 hold:
  - `generic.ts:159-160` only adds missing required fields, and leaves out a field it cannot fill.
  - `rules.tsx:51-57` uses the same `pickable`/`reachable` pair as `world.tsx:89-95`.
  - `PICKS` is keyed by field name and has no per-mechanic code.
- Probed every union branch in `defs.schema.json` whose required field is a `PICKS` name. All are `DefinitionRef` except Policy `not.item` (a Policy). `least` fills that one (`{op: all, items: []}`), so `key` is never asked for it.
- `bin/mutate_diff.sh origin/main` (detached worktree at the head, exit 1) gave the same table as the handback:
  - `generic.ts:160`: 2 red-narrow.
  - `rules.tsx:42` and `rules.tsx:56`: SURVIVED. `union.test.ts` is two hops from `rules.tsx`.
- Hand mutants against `union.test.ts` and `generic.test.ts`, all red:
  - `rules.tsx:56` `!==`→`===`: tests 1 and 2.
  - `rules.tsx:42` `[0]`→`[1]`: test 3.
  - The reveal loop removed: test 3.
  - `generic.ts` `?? key?.(f)` dropped: union 1, union 2 and generic 15.
  - The undefined filter dropped: union 3 and generic 15.
- So the PR's red-control claims hold. Its expected values are literal keys from fixed nodes, not computed by the code under test.

## Findings

1. **Nit (author-side):** `mobile/app/author/build/rules.tsx:51`. `self` is the file's basename, so in an area bundle it is the area's name, not the item's key.
   - Scenario: `areas/forest.json` bundles items `lantern` and `rope`. On `lantern`, press location `item`, and it seeds `{in: item, item: lantern}`, which puts the item inside itself. The compiler refuses it.
   - Fix if wanted: for a bundle, take the key from the path (`path[1]`).
- Accepted as the PR's own open items:
  - A refused write leaves its reveal set.
  - The panel's `Rules.tsx:54` calls `start` and gets no seeding.

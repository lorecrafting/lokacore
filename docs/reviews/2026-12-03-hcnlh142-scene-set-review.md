# Review: Build picks a .scene line's npc:/with:/then: value via /set (PR #858, loka-hcnlh.142)

- PR #858, branch `builder/142-scene-set`. Reviewed at `2f8b7c20031a713d0f1e6aa3e179cdd073a476d8`.
- Governing: [cartridge.md](../system/cartridge.md) Editor write path, `/set` (:1047-1052); [book-ui.md](../system/book-ui.md) Build: scene rows (:1515-1530) and the long-list pick (:1120-1127, :1340-1371); [WORKFLOW.md](../WORKFLOW.md) :124 (amend Book UI in the same slice).
- CI at the head (`gh run list --commit 2f8b7c200…`): graph-diff, ci and book-e2e all succeeded.
- `/code-review medium`: reported in the PR body, with dispositions.
- Verdict: **CHANGES REQUIRED** (one blocker: a test gap; one should-fix; three nits).

## Must be true (written before the diff)

1. Each pick sends `/set {file, line, was, value}` where `was` is the line's exact text, including its indent.
2. `npc:` and `with:` offer NPC keys. `then:` offers `end` and the dialogues a then can enter, and never an unlinkable one.
3. The picks are only keys this file's area may name (`reachable`, the panel's list), so a pick that `/set` would refuse is never offered.
4. The pick follows the long-list rules: the current value is lit, an unknown typed key is refused at the field, and one write is one Undo.
5. The pick appears in book-ui.md's scene-row acts (WORKFLOW.md:124).

## Checks run

- `bin/mutate_diff.sh origin/main` in a worktree after `bin/worktree_setup.sh`: 5 red-narrow, which matches the handback's table. A first run without deps gave 5 BASELINE-RED.
- Hand mutants in `value.tsx`, each run against `scene.test.ts` (baseline: 15 pass):
  - `picks("npc", …)` in place of `picks(verb, …)`: **green**.
  - `known.unlinkable` dropped: **green**.
  - `kind` always `'npc'`: **green**.
  - `was: value`: red. `line: n + 1`: red, which backs the PR's claim.
- PR claim rerun: with the panel's `post('set')` renamed, `editor_routes.test.ts` gives 2 pass and 0 fail at the head, as stated.
- `rows()` (`scene_choice.ts:55`) keeps each line's full text, so an indented `then:` sends the right `was`.
- Parity: the panel's `Value` (`Scene.tsx:130-170`) uses the same `picks`, with `reachable` nodes (`right.tsx:37`) and `unlinkable`. That is the panel's only `/set` caller. The Book matches it for `npc:` and `with:`. The `then:` case is unproven until finding 1 is fixed.
- `with:` offers NPCs: cartridge.md:1050 ("an NPC's for `npc:` and `with:`") confirms this. The deviation is accepted.

## Findings

1. **Blocker (test gap).** `mobile/app/author/build/value.tsx:23`. The `then:` branch has no test.
   - If `then:` offered NPC keys, every `then:` row would offer people, and `/set` would refuse every pick with 400 (`scene_card.ts:60`). The suite stays green.
   - Dropping `known.unlinkable` also stays green. A keyword dialogue would then be offered and refused by `/set`.
   - The fact that `picks` is tested in the kernel doesn't cover how the Book wires the verb and `unlinkable` into it.
   - Fix: add one `then:` case, on an indented `then:` under a `- ` choice. It should assert:
     - the offered keys include a reachable dialogue and `end`;
     - they include no NPC and no unlinkable dialogue;
     - the exact `/set` body is right.
   - With the dialogue given a name, the same case would also catch the green `kind` mutant.
2. **Should-fix (spec).** `docs/system/book-ui.md:1521-1524`. The scene-row Acts list doesn't mention the value pick. Slice 6.8's parity check against book-ui.md would find no Book home for `/set`. Land the PR body's "Behaviour for the designer" text there (designer-approved words).
3. **Nit (author-side).** `value.tsx:25`. The draft key `set:<file>:<n>` is a line number. A refused typed draft stays at line n after an Add above shifts the lines. This matches the other line-keyed Build drafts. Accepted.
4. **Nit (pre-existing, file in Beads).** `kernel/ts/play/scene_lines.ts:14`. `k in unlinkable` matches prototype names. A dialogue keyed `constructor` is never offered for `then:`, and `/set` refuses it too (the same `picks`). Use `Object.hasOwn`.
5. **Question.** The PR has no screenshot of an opened value row.

## Re-check at fcaf7b105

Commit `fcaf7b1059…`. I reviewed the fix commits `3304c79d5`, `e0018e8c3`, `79a8bf389` and `fcaf7b105` only: `value.tsx`, `scene.test.ts:481-499` and the screenshot. CI at the head: graph-diff, ci and book-e2e all succeeded. `scene.test.ts` baseline: 16 pass.

- **Finding 1: fixed.** There is now an indented `then:` test (`scene.test.ts:483`). Hand mutants, each red (fail 1):
  - `then:` offers NPCs;
  - `unlinkable` dropped;
  - `kind` always `'npc'`;
  - `end` never pushed;
  - `end` sorted in with the dialogues;
  - caption `Next scene`.

  `bin/mutate_diff.sh origin/main`: 8 of 8 red-narrow, including the new `value.tsx:27` and `:33` rows.
- **Finding 2: resolved by #859.** That PR is merged. book-ui.md:1526-1535 on main now specifies the value pick. The code matches it: the `Then, line N` caption, and for `then:` the dialogues in name order with `end` last (`value.tsx:24-33`).
- **Finding 5: answered.** The screenshot is `docs/design/hcnlh142-value-pick/npc-row-open.png`. The picks are named, the present one is lit, and the pick sits under the row's acts.
- **Dispute: the comment is correct.** `/set` refuses another area's key at `kernel/ts/play/scene_card.ts:61-62` (`crossed(file, home(…))` → 400 `… is area <a>’s, not this file’s`). `scene_card.test.ts:143-146` pins it with `guard` → `area east’s`. The comments at `value.tsx:21` and `scene.test.ts:452` are accurate. The #859 reviewer's claim does not hold.
- **New should-fix (from the screenshot), `mobile/app/author/build/world.tsx:279`.** book-ui.md:1531 says the pick is "Captioned `Person, line N`". The label reaches only `accessibilityLabel`, so the screenshot shows a bare `stranger` input under the acts with no visible caption. A sighted author can't tell which line's value the box edits when several value rows are open. The fix is one visible caption `Text` in `value.tsx`, or a designer ruling that "captioned" means the accessible name. It's small and has no logic change: fix it, or file it in Beads and merge.
- Nits 3 and 4 stay as dispositioned: accepted, and to be filed in Beads.

Verdict: **APPROVE WITH NOTES** (the caption should-fix to fix or file).

# Review: Build finishes a shop: typed resources, Add shop seeds an offer and its start (PR #852, loka-hcnlh.127)

- PR #852, branch `builder/127-shop-completable`. Reviewed at `4d8c677e23eb59a9eb0db753a39161f904ffce6e`.
- Governing:
  - [protocol.md](../system/protocol.md) "Shop composition";
  - [book-ui.md](../system/book-ui.md) "Author mode (dev only)";
  - builder UX audit (`docs/design/builder-ux-audit-2026-12-02.md` on main) F8.2 and F8.4, and its "Proposed checks".
- CI at the head (`gh run list --commit 4d8c677e2…`): graph-diff, ci and book-e2e all succeeded.
- `/code-review medium`: reported in the PR body, with its fixes.
- Verdict: **APPROVE WITH NOTES** (one should-fix, one nit).

## Must be true (written before the diff)

1. The source of truth and the generator are edited (`source_schema.ex`, `protocol/*.schema.json`). Generated files are regenerated, not hand-edited.
2. Resource entries are typed: ResourceInt bounds and start, gain at least 0, the optional fields optional. No committed cartridge is refused.
3. The source schema refuses nothing the Elixir compiler accepts.
4. Add shop's one write compiles alone:
   - an offer of an item the NPC holds;
   - a resource that never recovers;
   - that resource's `resource_starts`.
5. A player buys from the seeded shop.
6. Each audit check fails on its planted violation.
7. Existing and owner cartridges compile.
8. No agent-written player prose.

## Checks run

- 1 and 2 hold. The `pools` helper is in `source_schema.ex`. The protocol hunks change only descriptions. No `protocol/fixtures` file changed.
- 3 holds:
  - The `required` dropped on resource entries (`source_schema.ex`, the PR's known limit) is not a divergence.
  - `Loka.Content.Resources.load` checks the merged spec against the full ResourceSpec, `required` included, so a new pool missing fields is still refused by the compiler.
  - hp, ma and mv overrides are partial by design.
  - The schema is looser only where the compiler refuses later. It is never stricter.
- 7 holds at the head, rerun after the mutant sweep with a clean tree: `mix loka.compile` exits 0 on `toolbox_showcase` and on the owner's untracked prologue (a scratch copy). CI's source-schema test covers every tracked cartridge.
- `bin/mutate_diff.sh origin/main`, run in a detached worktree at the head, exited 3:
  - 11 red-narrow and 27 TIMEBOX (shop_build compiles once per mutant, and the build lock was shared). The PR reports 31 red-narrow.
  - Hand mutants on the logic left unrun, all red-narrow:
    - the gate's drop;
    - `pair`'s `shop` set to false;
    - `ownShop` ignoring the parent's shop;
    - `funded` overwriting an authored start;
    - the `offers` spread dropped;
    - `stock`'s edge path changed to `.location.item`.
- Reran two of the PR's red-control claims; both hold:
  - `source_schema.test.ts:146`: planting `additionalProperties: {}` back on `resources` turns it red, naming the path.
  - `shop_build.test.ts:38`: the seed without offers turns it red ("`offers` is required").
- A probe of every `SEEDS` entry through `added` validates against its source definition.
- Dropped: bundled NPCs have no own file (`story.ts` `ownFiles`), so `npcSeed`'s `ref` is one per file.

## Findings

1. **Should-fix (missing requirement):** `kernel/ts/play/seed.ts:69` (`SEEDS`). The issue and the audit ask for a check that every starter's or mechanic seed's write validates on its own. Only the shop seed is checked (`allowed.test.ts:140`, `shop_build.test.ts`); the other seeds are pinned by literals.
   - Scenario: this is how F8.2 shipped. A literal test pinned the old shop seed without `offers`, and CI stayed green. A new seed that the schema refuses would pass the same way.
   - Fix: loop over `SEEDS` and validate each `added` write against its definition, with one red control. Or record the deferral on the issue.
2. **Nit (claim):** `shop_build.test.ts` starts from prices_sampler with the shop stripped, not from a blank resource. The blank path is covered in pieces: `world.test.ts` checks the typed entry, `shop.test.ts` the seed.
- Accepted: the PR's own known limits and the panel follow-up (Entity.tsx has no shop gate; this predates the slice).

# Review: Build-only gate, a world authored from blank in Build, played and reloaded (PR #855, loka-hcnlh.129)

- PR #855, branch `builder/129-build-only-gate`. Reviewed at `ea2b4a7a172fa327f7d1780c7fa6bf9deece6fcf`.
- Governing: loka-hcnlh.129 brief (owner ruling on loka-hcnlh.34: this gate replaces the 6.7 walk); [architecture.md](../system/architecture.md) (Build is the authoring surface).
- CI at the head (`gh run list --commit ea2b4a7a1…`): graph-diff, ci and book-e2e all succeeded. `world` ran for 2m45s in parallel; `walk` (6m35s) stays the critical path.
- `/code-review medium`: reported in the PR body.
- Verdict: **APPROVE WITH NOTES** (no blockers; one should-fix, three nits).

## Must be true (written before the diff)

1. The gate authors only through the Build UI: no panel and no file writes. Reading the disk to assert is allowed.
2. It covers each brief item: a room and an exit; words written in place; an item in a room, then on a person; a person with a dialogue choice, talked to in play; a resource with numbers; a shop with an offer, bought from in play; a .cut cutscene; a reaction; Undo once; leaving Build, playing, reloading, with everything persisted.
3. Removing one Build home turns it red, and the failure names that step.
4. It runs in hosted CI as part of the merge verdict (`book-e2e-green`), bounded in time.

## Checks run

- 1 holds. `build_world.ts` writes no file (only `readFileSync`/`existsSync`). Every write goes through a Build control. `find()` uses the Build palette.
- 2 holds. The reaction case asserts only `on.event` (the developer's open nit).
- 3 holds.
  - The red-control cite `author/build/generic.tsx:133` (`const shop = …`) is at the head.
  - Every control is a `getByRole` click with a 15 s default, so a missing home fails in its own case.
  - Planted mutant: the reaction seed names a missing item (`templates.ex:182`, `"item" => "no_such_item"`). Result: exit 1, red at `build_world.ts:271` (room_2 never drawn after the refused compile); see N3.
- 4 holds. `book-e2e.yml` `world` job: in `book-e2e-green` needs, `timeout-minutes: 20`. `ci.yml` has no net change.

## Tests of the tests

- `bin/mutate_diff.sh origin/main`: 16 rows, all NO-TESTS (each line is in the test file), matching the handback.
- Survivors at :99 and :210 are acceptable.
  - `wrote()` syncs on `quiet()`; the disk predicate is a named early failure.
  - :99 is backed by :102 and, after the reload, :297.
  - :210 is backed by the offers check at :228 and the sold-out check at :292.
- Survivor at :274 (`&&`→`||`) is acceptable, but the handback's reason is wrong (N2).

## Findings

- **S1 should-fix, `build_world.ts:129`, `:206` (`find()`, `:41-53`).** Reaching npc_1 and item_1 through the palette inherits the stale-graph flake: 1 of 17 local runs failed at `:50`. On a merge gate that is roughly one unrelated PR in 17 turning red.
  - Fix: open both through Contents with `opened('npcs/npc_1.json')` and `opened('items/item_1.json')`, as `:218` already does, then delete `find()`. Check first that the sheet opened from Contents has ＋ Add dialogue and the Person pick.
  - File the stale palette graph as a Bead; none exists.
- **N1 nit, `build_world.ts:151-155`.** `getByRole('button', { name: 'when' })` matches by substring. It also matches the `when it is offered` header button (`talk.tsx:21`, `:100`), so `nth(choices-1)` is already drawn and the wait proves nothing; this is why `.nth(choices)` survives. The comment at `:150` is false.
  - Fix: add `exact: true`, or delete the wait.
  - A wrong target still fails red at `:159`, so this is a flake risk, not a false green.
- **N2 nit (handback accuracy), `:274`.** Before Undo, `room_2.json` exists and start has `south`, so `!has || !south` starts false, not "already true". The mutant survives because the real Undo removes both together. The `&&` form still catches a partial Undo.
- **N3 nit, `:244-257`, `:281`.** The gate never asserts a clean compile. With the refused reaction seed, the reload case (`:281`) passed on the last good build. The run went red only because the next case's room_2 could not be drawn. If the invalid write were the last one, the gate would stay green.
  - Fix: at the end, assert that the watcher printed no `error:` line since the last good compile, or that Checks is empty.

## Re-check at `7ef8e2a1f` (delta `ea2b4a7a1..7ef8e2a1f`, tests and workflows)

- CI at `7ef8e2a1f`: graph-diff, ci and book-e2e were all in progress when I looked; I did not wait for them.
- Verdict: **APPROVE**. All findings are dispositioned.
- **N1 fixed.** `build_world.ts:150` now matches `{ name: 'when', exact: true }`. The `when it is offered` header button (`talk.tsx:21`) no longer counts, so `nth(choices-1)` waits on the last choice's own `when` pen (`room.tsx:156` `pen(label…)`).
- **N3 fixed.** `:255` and `:297` assert there is no `Playing the last good build` strip (`strip.tsx:17`, shown while a refusal stands). Both come after `wrote()`'s quiet watcher, so the reply has landed. The developer reports my `templates.ex:182` mutant now goes red at `:255`, the case that wrote it. I did not rerun it.
- **S1 resolved at the root.**
  - The flake was a lost `/change` reply after a reload, which made Undo delete the new file. #857 fixed it (MERGED, loka-hcnlh.140).
  - The Contents route is not possible: the sheet Contents opens lacks ＋ Add dialogue and the Person pick (recorded on loka-hcnlh.137), so keeping `find()` is justified.
- **N2** needed no code change.
- The `SHORT`/`CASE` merge and the header comment change no behaviour.

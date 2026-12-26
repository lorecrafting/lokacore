# loka-yljkh: one engine, in TypeScript, independent review (engine, protocol)

- PR #974, branch `engine/one-kernel`, reviewed at `f49706f0947676dcc34f3a37e5e5c9c85f631d83`, base `3833e454d84ca4e241f18a2a29cd9f4c900df546`.
- Governing: [one-kernel decision](../decisions/owner-decision-one-kernel-2026-12-25.md); `docs/system/architecture.md`, "One kernel, one semantic contract"; `docs/system/protocol.md`; [ADR-071](../archive/decisions/adr-071-072-proposal.md); [ADR-074](../archive/decisions/adr-074-ts-first-proposal.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

1. Nothing outside tests called a deleted module.
2. The compiler, its three kept modules and what it reads give the same bytes and the same refusals.
3. What a deleted test asserted about a rule the engine still has, a TypeScript test asserts.
4. No existing expected value changed; new cases can be worked out by hand; the removed enum value has no reader.
5. Each registry row names where its check runs, and the test of that can fail.
6. The ADR-074 check on an Elixir host adapter still fires.
7. The decision record claims no more than the owner said; no current text still promises a second engine.

All seven hold, the third by sample.

## Findings

No blocker, no should-fix.

- **N1 (nit)** `kernel/ts/test/compose.test.ts:23`: `OBSERVED` is now a hand list, where the ids came from the registry. Add an observation check to `kernel/ts/src/runtime/invariants.ts` with a `typescript` row and no fixture case: `invariant_registry.test.ts` and this test both stay green, so a check that always holds passes. Today the list has all ten observation checks. By reading.
- **N2 (nit)** `mobile/authority/local-story/authority.ts:202`: the comment still says "neither kernel exports a profile version yet". There is one kernel.

Not this PR's: two single faults pass the TypeScript tests run here, and the same faults in the old Elixir copy passed the deleted tests run at the base.

- `kernel/ts/src/foundation/compose_status.ts:27`: with `next.next_tick_at >= now` dropped, a status whose next tick is already past composes.
- `kernel/ts/src/foundation/compose.ts`, `transfer`: with `x !== e` dropped from the capacity count, an item moved within the full container it is already in is refused.

Whether they are among the 49 gaps the PR names was not checked.

## Evidence

- Callers: no name of a deleted module or file in `lib`, `bin`, `.github`, `mobile` or `kernel`. `mix compile --warnings-as-errors` is clean at both commits, 160 files and 122. The one dynamic dispatch in the kept modules (`lib/loka/core/contracts.ex:48`) goes to contract tags.
- Bytes: eight cartridges have the same SHA-256 at both commits: `lantern_proof`, `bleed_sampler`, `expedition_sampler`, `raid_sampler`, `levelling_sampler`, `toolbox_showcase`, `build_sampler`, `reactions_sampler`. `water_sampler` is refused with the same log at both (placeholder words).
- Deleted tests: each named assertion of the escort, patrol, fuel, liquid, water, population, calendar, quest, compose, spawned bundle and corpse tests was matched to a TypeScript test. A resource row without `at` has no TypeScript case of its own; by reading, two separate checks in `resource.ts` refuse it.
- 28 single faults of my own in the TypeScript foundation and invariants: 25 fail one of eleven test files (`compose`, `composition`, `contracts`, `calendar`, `spawned_bundle`, `corpse_creation`, `corpse_decay`, `escort_contracts`, `patrol_contracts`, `invariant_registry`, `portable_abi`), one fails `quest_hints.test.ts`, and two are the gaps above. The capacity fault ran against the eleven files only.
- At the head those eleven files pass (120 tests), and so do `fixture_contracts_test`, `registries_test` and `portable_abi_test` (61).
- Fixtures: `invalid.json` changes three inputs and no error. "advance takes shelter too" and the forged success over "stale expected row" follow from the expected row by hand. `elixir_and_typescript` is nowhere in the tree.
- Registry: `invariant_registry.test.ts` makes the comparison `registries_test.exs` made, without the Elixir side, and three planted wrong rows are caught.
- ADR-074: a planted registry with an Elixir host adapter and no differential, and one naming an absent differential, exits 1 with both messages; the real one exits 0.

Not checked: the whole suites, simulator and browser tests locally (hosted CI ran); the other 104 cartridges; the PR's table of 174 faults, only sampled; `bin/mutate_diff.sh`; the private cartridge.

Verdict: **APPROVE WITH NOTES**

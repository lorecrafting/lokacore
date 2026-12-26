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

## Second opinion

Another reviewer, same commit `f49706f0947676dcc34f3a37e5e5c9c85f631d83`, own requirements written before reading the review above.

### Must be true

1. Every foundation fixture has a literal answer that TypeScript is checked against. Holds.
2. The compiler and the loader are still compared to the fixtures and to each other in CI. Holds.
3. CI loses only the deleted checks. Holds.
4. No save, checkpoint, migration or authority code reads a removed name. Holds, by reading.
5. What only the deleted comparison caught was added to the fixtures first
   ([decision](../decisions/owner-decision-one-kernel-2026-12-25.md), Effect 3). **Does not hold**: S1.
6. The current documents are true. Holds except S1 and the nits.

### Findings

- **S1 (should-fix)** `docs/decisions/owner-decision-one-kernel-2026-12-25.md:17-18`: "what only an Elixir test caught was
  first added to them" is not so. Four single faults in the TypeScript foundation make the deleted
  `test/loka/core/compose_test.exs` fail at the base, and no TypeScript test run here fails on them at the head:
  - `kernel/ts/src/foundation/compose.ts:192`, `op.at === ctx.state.clock` made `>=`: at clock 6 a `cooldown.start` with
    `at` 7 composes, where `precondition_failed` is right. The only fixture has `at` 5.
  - `compose.ts:264-265`, the two checks swapped: a transfer with a stale source into the item itself answers
    `containment_cycle`, not `precondition_failed`.
  - `kernel/ts/src/foundation/compose_job.ts:23-24`, swapped: scheduling an id that exists, at a time already past, answers
    `nonfuture_job`, not `precondition_failed`.
  - `compose.ts:60`, the last advance made the furthest: `6 to 50`, a job due at 19 completed, `50 to 8` faults on the clock,
    not on the job.

  No player meets this today: the code is right, and only a later edit could break it. The first wrongly accepts a
  delta; the others change which refusal is given. Fix: four literal rows in `protocol/fixtures/composition.json`. They were
  tried in a scratch copy: all four pass at the head, and each fails under its own fault. The comparison that finds such
  faults is gone after the merge, so add them before it. The PR body's "this change does not lose them" is about its 49
  listed gaps; it should not be read as "nothing is lost".
- **N3 (nit)** `docs/system/protocol.md:123-124`: the PR corrected `compose.ts:55` in this sentence and left two wrong cites
  beside it. The target is `compose_target.ts:11`, not `compose.ts:50`; `conflicting_write` is `compose.ts:73`, not `:104`.
- **N4 (nit)** `docs/system/cartridge.md:501` still says "the kernels".

### What nothing generates any more

Random deltas that are invalid in several ops at once, put straight into `compose`. The simulator makes only
deltas the rules emit, and those are valid. S1 closes the four holes found, not the class.

### Evidence

- 39 faults in composition and resources, at the head against `compose`, `composition` and `portable_abi` (the last 20 also against five
  more files). Each that stayed green ran against the seeded comparison at the base: four caught (S1), the other eleven
  passed there too, so this PR does not lose those. The first, second and fourth of S1 also stayed green against 15 more files,
  the simulator among them; the third did not get that wider run.
- Compiler and loader: `cartridge_cross_kernel_test`, `portable_abi_test` and `contracts_test` pass (21). With the Elixir
  encoder's key order reversed, five tests fail, the byte comparison of compiled cartridges among them. `ci.yml` runs them in
  the Elixir job, with Node.
- Registry: one row set to a wrong place turns `invariant_registry.test.ts` red.
- CI definitions: `ci.yml` and `bin/ci_changes.sh` change in comments only. No job is left with nothing to do; the
  ADR-074 check had no host adapter to look at before this PR either, and its red control is kept (read, not run).
- RNG, ids, number edges and canonical text: `portable_abi.test.ts` compares with literals in the fixtures, not with
  engine output (by reading). 18 faults there: 14 fail it, two more fail `combat` and `levelling`, and two stay green (`rng.ts:63`,
  `<` made `<=`; `int.ts:15`, negative zero kept). No deleted test that runs TypeScript caught either at the base, so they
  are not lost here.

Not checked: full suites; `bin/mutate_diff.sh`; whether S1 is among the PR's 174 faults (the list is not in the PR); the SHA-256
and contract validator code by fault; the app; the private cartridge.

Verdict: **APPROVE WITH NOTES**; S1 before the merge.

### Re-check of the fix, `3d268109bcd1567314006fcd505dfb8877d565f5`

Only that commit (parent `f49706f09`). It changes no engine code.

- **S1: fixed.** The four rows are in `protocol/fixtures/composition.json`. `compose` and `composition` pass at the commit (48
  tests); under each of the four faults only "composition known answers" fails, and it names the row written for that fault.
  - Expected answers, against the table in `docs/system/protocol.md`, "Composition": the cooldown row follows from
    "`at` is the clock" alone. The transfer and the job schedule rows each break two preconditions, and the answer is the
    one the table lists first. In the last row ops apply in order, and a job due at 19 is not due by 8.
  - The page does not say in words that the listed order decides which refusal is given, nor that "the target" is the last of two
    advances. Those three answers rest also on the deleted Elixir copy, which gave the same ones at the base. They are not
    engine output.
- **Decision record, item 3: the count is right.** Six in `7ae3dceba`, one in `f49706f09`, four here: eleven. Counted from
  the commit messages; the first seven were not planted again.
  - **N5 (nit)** `docs/decisions/owner-decision-one-kernel-2026-12-25.md`, item 3: it says the faults were planted in the
    TypeScript foundation. The seventh was found by planting in the Elixir copy, as `f49706f09` says itself.
- **N3, N4: fixed.** `compose_target.ts:11` is `target`; `compose.ts:73` is the `conflicting_write` fault.
- **First review's N2: fixed**, a comment only. Its N1 is filed as `loka-ks8m4`.
- CI, seen once: `graph-diff` succeeded; `ci` and `book-e2e` were still running.

Verdict: **APPROVE**

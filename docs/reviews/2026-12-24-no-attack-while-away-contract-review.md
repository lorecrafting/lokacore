# loka-hcnlh.184.43: no attack on arrival while away, contract and kernel, second independent review

- PR #953, branch `kernel/away-attack`, reviewed at `4299d56636882cc5a9461597b08a7f9fe3f6eda1`.
- Governing: [decision](../decisions/pm-decision-no-attack-while-away-2026-12-24.md), [mechanics.md](../system/mechanics.md#standing-and-disposition-toolbox-rows-15-and-g11) (On arrival), [save.md](../system/save.md) (away cap), [contract lessons](../lessons/contracts.md), [WORKFLOW.md](../WORKFLOW.md) (schema mutant sweep).
- Scope: the command contract, the kernel guard, the version bump, generated files, author tools. The host clock driver and its recovery are another reviewer's.
- CI at that head: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. `away` is optional, only `true`, only on `elapsed`, in both validators.
2. It stops the attack on arrival and nothing else.
3. No player command carries it.
4. It is in the stored command, so replay and reopen decide the same.
5. The version moved everywhere it is held, and no cartridge hash moved.

All five hold at the head. No test holds 1 (S1).

## Findings

- **S1 (should-fix, fixtures only)** `protocol/command.schema.json:917`: `protocol/fixtures/invalid.json` has no row for `away`, so the schema sweep leaves survivors. Dropping `"enum": [true]`, dropping `"type"`, and widening the enum to `[true, false]` each pass `validate.test.ts`, `contracts_test.exs` and `combat_schedule.test.ts`. Failure: a later edit loses the enum, every one of these stays green, and `away: false` becomes a second spelling of absent; the receipt digest hashes the whole command, so the same interval sent both ways is a `conflict`. Add two `elapsed` rows: `away: false` gives `/away` `not_in_enum`, `away: 1` gives `/away` `invalid_type`. Tried: both kernels pass with them, and each of the three mutants, and deleting `away`, then fails both contract suites.
- **N1 (nit)** `docs/system/save.md:322`: "a step of session time carries none" is not true of a merged receipt. `coalesced` (`mobile/authority/local-story/delivery.ts:84`) keeps the later tick's payload. Run: 10 s active then 10 s resume is stored as one 20 s command with `away: true`; the other order stores 20 s without it. Only ticks that moved nothing but the clock merge, so the decision is the same, and both saves reopen. Say so in that paragraph.
- **N2 (nit)** `kernel/ts/src/runtime/proposal.ts:121`: no kernel test sends `away`. With the guard removed `standing.test.ts` stays green; only the authority's `combat_schedule.test.ts` fails. Someone who runs only the kernel tests after a change to `met` sees nothing. One `stepElapsed` case beside the arrival test would hold it.
- **N3 (nit)** `protocol/entity.schema.json:604` (and its source and reference): "while the player has the app closed" leaves out hidden and suspended, which the rule covers. An author testing with a hidden tab would read the missing attack as a bug. "Is away from the app" covers all three.

## Evidence

- Validators, run in both languages with the same results: absent and `true` accepted; `false` gives `not_in_enum`; `1`, `0`, `"true"`, null, `[]` and `{}` give `invalid_type`; `away: true` on the 27 other command types that have an example gives `unknown_property`. The other 30 types by structure: every branch is closed and only `elapsed` declares `away`.
- Schema sweep, contracts regenerated for each: the three survivors of S1; `away` made required fails all three suites; `away` deleted fails only `combat_schedule.test.ts`.
- Kernel and delivery mutants, against `standing.test.ts` and `combat_schedule.test.ts`: guard removed (caught by the second only), always suppressed (both), inverted (both), `away` dropped in `delivery.ts` (second only).
- The guard wraps only `attackers`. Run: a fight already open still fights its round, with damage both ways, in an `away: true` step. By reading: due jobs, farewell, parting, ambience and arrests do not read `away`, nor does any other source of `encounter.open`.
- A player command, by reading: `step` refuses `elapsed`, and the invocation path validates each command first (`kernel/ts/src/commands/invocation.ts:101`, `:135`), so `away` on one is refused as an unknown property. `step` itself does not validate. The wider `Actor` type is only a view of the payload.
- Version: `INSTALLED`, `mechanics.md` and the seven saves under `mobile/app/stories/live`, where each differs only in 1.163 to 1.164. The `1.163` in `test/loka/content_standing_test.exs:72` is the least version for a spawn's disposition, rightly unmoved. The PR changes no cartridge or protocol fixture, so no hash moved.
- Generated files: the contracts, source reference and features checks pass, and regenerating the source schema changes nothing. The help sentence holds for a world with no real clock: no time passes there while the app is closed.
- Author tools, by reading: `day.ts`, `flows.ts`, `fight.ts` and `record.ts` each stand for a player who is there and waits, so unmarked is right.
- Not checked: the clock driver and its recovery; the full suites (left to CI); the seven story saves opened in the Book; a browser or phone.

Verdict: **CHANGES REQUIRED** (S1, two fixture rows; no blocker, and the code is right as it stands).

# loka-hcnlh.184.39: a spawn's creatures can have an Attitude, independent review

- PR #946, branch `kernel/spawn-attitude`, reviewed at `cb99e46a1501542699dfbe31b41b18b3546f8ae4`; re-checked at `0a3c9db6c4b9029f97fcf7c16cbe96768ae43fd2`.
- Governing: [mechanics.md, disposition](../system/mechanics.md#standing-and-disposition-toolbox-rows-15-and-g11) (A spawn's copies), [C4 packs](../system/mechanics.md#c4-hound-response-pack-assistance-and-flight-selected-contract), [protocol.md](../system/protocol.md#pack-encounter-and-flight-composition) (pack encounter), [cartridge.md](../system/cartridge.md) (NPC fields).
- CI at the head, read once: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

Written before the diff was read.

1. A hostile copy attacks on the player's entry and, with the flag, when it walks in. The fight lists the pack that Attack would admit.
2. A save from such a fight reopens, also after rounds, flights and closes.
3. No decision becomes a fault or a refusal because of it.
4. TypeScript and Elixir compose alike. The independent checks stay independent and still catch a bad roster.
5. A cartridge without such a disposition behaves and hashes as before.
6. The compiler accepts the field on a template, and refuses one that can never play.
7. Build offers what the compiler accepts.

All seven held in what was run or read. Requirement 6, and part of 1, hold without a test: B1 and B2.

## Findings

- **B1 (blocker: no test for the compiler change)** `lib/loka/content/standing.ex:79`: put the old refusal back (`n["spawn_template"] ||`) and all 827 tests in `test/loka/content*_test.exs` pass. The PR removed the two rows that expected the refusal and added none that expects acceptance. No cartridge in the tree has a disposition on a template, and the kernel tests edit compiled JSON, so they never meet the compiler. If the refusal returned, Build would offer Add attitude and the compile would then fail. Add one accepting compile. Also `test/loka/content_standing_test.exs:13` still names "a disposition on a spawn template" as a break the test catches.
- **B2 (blocker: a core line no test pins)** `kernel/ts/src/mechanics/disposition.ts:221` (`next_opponent_id: npc`): with `roster[0]` in its place, 643 kernel tests (the 69 files that mention a cast, an encounter, a disposition or a population) and `mobile/authority/local-story/c4_pack.test.ts` pass. The composer refuses an opening whose two ids differ, so a spell on any member but the first would fault, the very bug this PR fixes. `kernel/ts/test/spawn_attitude.test.ts:144` casts at `h2`, which sorts first. Cast at `h1`: tried, the test passes on the PR's code and fails on the break.
- **S1 (should-fix, docs)** `docs/system/cartridge.md:1540`: still says the compiler "refuses it on a spawn template". Line 1542, `mechanics.md:2613` and the compiler say the opposite. An author or agent reading the field's contract is told the feature does not exist. Delete the clause.
- **N1 (nit)** `kernel/ts/src/mechanics/disposition.ts:194`: the first line of `opened`'s comment was not rewrapped.

The code itself needs no change.

**Older than this PR, for the PM:** a damage spell that kills a copy and lasts at least as long as its plan's `replacement_delay` (tried: 4000 s against 3600 s) faults with `conflicting_write` on `population_slot`: the death and the replacement write one slot in one decision. The same happens with no Attitude. No cartridge in the tree does this.

## Evidence

- **Real source, end to end:** a goblin template in `targets_sampler`, given `hostile`, `engage` and `attacks_on_arrival`, compiles without a warning. In the kernel, walking into the den opens a fight with both goblins listed, and `encountersValid` holds. The compiler refuses the malformed forms on a template: `hostile` with an `attack` and no `engage`, `engage` alone, `engage` beside `arrest`, `refuse` alone.
- **Random play, time cut at each due job as the host does:** six worlds (crow, pack, shoo, showcase, expedition hounds, bleeding hounds), seeds 1 to 39, 50 steps each, with the Attitude and without. No fault, and `encountersValid` after every step.
- **Pack under stress:** waits, flights, sleep, attacks, and instant and 3000-second damage spells, with hourly replacements; seeds 1 to 99, 50 steps each. Also two pack plans in one room, two damage steps in a spell, and gaps over several due jobs. No fault and no bad save; 172 to 200 fights in each run had more than one member.
- **A fact scoped to one NPC,** read with `subject: "target"`, resolves at each copy: a fight when it matches, none when it does not.
- **Composition:** both languages read side by side; every listed member must stand in the fight's room after the earlier moves. The independent checks are not in the diff, do not call the composer, and already replayed the moves.
- **Without the field:** the seven live story files differ only in `kernel_api`, 1.162 to 1.163. The only protocol fixture changed is `c4_pack_composition.json`: two cases added, one reformatted, no old answer changed.
- **Planted breaks,** one at a time, each restored:

| Break | Failed |
|---|---|
| TypeScript composer: no room check; members read before the moves | `c4_pack_composition.json: every case` (each) |
| Elixir composer: the same two | `fixture_composition_test.exs` (each) |
| no roster; roster is the one attacked alone; `helper_joined` lines dropped | `spawn_attitude.test.ts` (each) |
| members born in the decision not left out; one born in the room attacks | `spawn_attitude.test.ts` (each) |
| a pack kept off still a candidate; arrest ignored; flag not read | `spawn_attitude.test.ts` (each) |
| spell: roster short of the one hurt; pack lines dropped | `spawn_attitude.test.ts` (each) |
| Build refuses it on a template | `allowed.test.ts` |
| compiler refuses it on a template | **none: B1** |
| first to be struck is the roster's first | **none: B2** |

- **Unbroken:** the files above, the other pack, hound, crow, sneak and standing tests, `person.test.ts`, and `bin/check_as_never.sh`.
- **Not checked:** full suites and browser suites on this machine; the Build page and a fight in the Book by eye; a phone.

First verdict, at `cb99e46a1`: changes required, for B1 and B2.

## Re-check at `0a3c9db6c4b9029f97fcf7c16cbe96768ae43fd2`

Only the fix commit. Its one change to code is N1's comment.

| Finding | Disposition |
|---|---|
| B1 | **Fixed.** `test/loka/content_standing_test.exs:61` compiles a hostile spawn template that attacks on arrival. With the old refusal put back, it fails. The stale break is gone from the older test's comment. |
| B2 | **Fixed.** The spell in `kernel/ts/test/spawn_attitude.test.ts:144` is cast at `h1`. With `roster[0]` as the first to be struck, it fails with the fault B2 names. |
| S1 | **Fixed.** The clause is gone from `cartridge.md`, and the sentence still reads. |
| N1 | **Fixed.** |

Both test files pass at this head, before the breaks and after they were restored. No new finding.

The older fault, reproduced on the pack fixture with no Attitude and a `replacement_delay` of 3600: a killing spell of 3600 or 4000 seconds faults; one of 3599 seconds, or one of 4000 that does not kill, is accepted.

CI at this head: not run when read; the commit was not yet pushed.

## Verdict

**APPROVE** at `0a3c9db6c4b9029f97fcf7c16cbe96768ae43fd2`, once `ci-green` is green. Nothing of this PR is open.

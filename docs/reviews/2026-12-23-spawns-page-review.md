# loka-hcnlh.184.15: a spawn's page, independent review

- PR #941, branch `builder/spawns-15`, first reviewed at `fc9bb2c6352dc8e6cbe7a4019324c6375616ac53`, re-checked at `4b0da710cae3d7767845047ab38da7cb42aa041a`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Spawns), [book-ui.md](../system/book-ui.md) (spawn bullet), `lib/loka/content/population.ex`, `lib/loka/content/death.ex` (`template`).
- CI at the first head: `book-e2e` and `graph-diff` green; `ci` red (`lint`, and `ci-green` with it): B1.

## Must be true

1. Every person offered compiles once picked, with the rooms that come along.
2. Every room pair offered compiles, no pair that compiles is refused, and each other neighbour says why not.
3. The numbers refused are exactly those the compiler refuses.
4. A pick that writes two files writes both or neither, each with its own sha; one Undo puts both back; a person or item others use is not broken for them.
5. Other kinds draw, gate and write as before.
6. No write holds a word a player reads but `~`.

2, 3, 5 and 6 hold, and 1 for people. Items do not (S1, N1). 4 holds in the code but for N1's items, and its sha is untested (S2).

## Findings

- **B1 (blocker, test only)** `kernel/ts/test/spawns.test.ts:70`: `p as never`. `bin/check_as_never.sh` allows none in this file (`1 as never, baseline 0`), so the hosted `lint` job fails and the PR cannot merge. Reproduced locally. Type `lacks`'s argument as the plan type `fleeing` takes. The job's later lint steps have not run at this head.
- **S1 (should-fix)** `kernel/ts/play/spawns.ts:33-36`, offered at `mobile/app/author/build/spawn.tsx:156-175`: the item picks offer items the compiler refuses as templates.
  - `carried` misses `vessel` and `fuel` (`lib/loka/content/liquids.ex`, `fuel.ex`). In the showcase, goblins offered `tilt_cask`, `bitters_skin`, `cellar_skin` or `watering_can`: "`vessel` is not valid here". Fuel put on `ear`: "`fuel` is not valid here".
  - `remains` misses `barrier` and `slot` (`death.ex` `template`). The hens' `Leave behind` offers `sack`: "`barrier` is not valid here". A slot put on `npc_corpse`: "`slot` is not valid here".
  - Each was compiled. The world does not compile until Undo, against book-ui.md's "Each pick offers only what compiles". One list of forbidden fields for both functions, and a test row for each field.
- **S2 (should-fix, test only)** `mobile/app/author/build/spawn.tsx:82-83`, `mobile/app/author/spawn.test.ts:45,52`: nothing tests the sha sent for the second file. With `[file, sha256, ops]` broken to `[file, at.was, ops]`, every unit test that draws the page stays green; so broken, every pick that moves a person or takes a standing item is refused as stale. The fake server gives every file the sha `S` and drops the one sent. Give each file its own and assert it. The code is right today.
- **N1 (nit)** `mobile/app/author/build/spawn.tsx:156-175`: a standing item that other content names where it stands is offered too: as a corpse `croft_plot`, `nest`, `plot`, `trough` (a replenish's `to` or `from`), as carried `knife_01`, `stew_plain_01` (a service's `output`). Picking one breaks that content's compile. The page says only that it "is taken from there". Compiled; Undo puts it back.
- **N2 (nit)** no unit test fails when: a respawn time equal to the time between moves is refused (`spawns.ts:71`, `>` to `>=`; the compiler allows it); the two-file pick skips the gate (`spawn.tsx:83`); a standing item in no file of its own is offered, or `Only this spawn uses` forgets the world's death items or other spawns' corpses (`spawn.tsx`, `item`); an abstract plan gets the spawn page (`generic.tsx:114`); the numbers are not side by side (`form.tsx:202`). The code is right in each.

## Evidence

- Page against compiler, on scratch copies of `toolbox_showcase`: who, 26 picks over five plans, no disagreement; room pairs, 360 over goblins, hens and cellar goblins (276 offered all compile, 84 refused all fail); 320 random number sets on two plans, no disagreement. Items and corpses: S1 and N1. The one item refused that compiles is `seed_01`, which lies in a container: harmless.
- Two files in one pick, in a throwaway test with a sha for each file: each write carries its own file's; a 409 on the second undoes the first and shows the refusal. A person two spawns bring in has no room pick.
- 34 breaks planted from green: 25 caught by the tests concerned, one more by the other builder tests. Seven pass every builder unit test that draws the page: S2's and six of N2's. N2's boundary was planted against `spawns.test.ts` only.
- Other kinds: only a population has a root `scavenge`; the gate returns as before for the rest; `Add…` now tests what is sent. `generic`, `person`, `shop`, `order` and `formkeep` tests 820 of 820; `spawns` 5 of 5; `spawn` 8 of 8.
- `Fights as a pack` and `Picks things up` pressed and their writes read: only `~` reaches a player.
- Switching items leaves the old one unused and the world refused until it is placed or deleted: said on the page and in the PR body, not a finding.
- Not checked: a browser or phone; whether `Spawns only if` and `Moves only if` offer only conditions the compiler allows; the lint steps after B1.

First verdict: changes required (B1; S1 and S2 in the same round).

## Re-check at `4b0da710c` (the one fix commit)

- **B1 fixed.** `lacks` takes a plain record, with no cast. `bin/check_as_never.sh` passes here and in the hosted `lint` job, and the steps after it pass as far as read (below).
- **S1 fixed.** `plain` (`kernel/ts/play/spawns.ts:31-38`) refuses all five fields for both picks. Compiled again on scratch copies with the real story graph, all five plans: each of the 14 carried items and 10 corpse picks offered compiles. `tilt_cask`, `bitters_skin`, `cellar_skin`, `watering_can` and `sack` are no longer offered.
- **S2 fixed.** The test server refuses a write whose sha is not that file's. `[file, at.was, ops]` now fails `spawn.test.ts`.
- **N1 fixed.** `movable` (`mobile/app/author/build/spawn.tsx`, `item`) drops all six items that broke a compile. It also drops standing items that something names but that would compile: 43 for the hens, `letter` for the goblin plans. Chosen, and stated in book-ui.md; not a finding.
- **N2 mostly fixed.** The respawn boundary, the world's death items, a standing item with no file, an abstract plan and the numbers side by side each fail a test when broken.
- **Still untested (nit, code right in each)**, `mobile/app/author/build/spawn.tsx`: the gate on a two-file pick (`at.gate`); and in `item`, other spawns' corpses counting as used (`p.corpse`), the plan's own mention not counting against an item (`known.files[e.from] !== at.file`), and a template that something names staying on offer (`!standing(key) ||`).

Evidence: 19 breaks planted from green, 15 caught, the other four are the nit above. `spawns` 5 of 5, `spawn` 8 of 8.

CI at this head when read: `graph-diff` green; `ci` and `book-e2e` still running, nothing failed. In `lint`, every step through `mutate_diff_red_controls.sh` was green; `merge_resolve_red_controls.sh` and `beads_sync_red_controls.sh` had not finished.

Not checked: a browser or phone; whether `Spawns only if` and `Moves only if` offer only conditions the compiler allows.

Verdict: **APPROVE WITH NOTES** (one nit, no change needed before merge; the merge still waits for green `ci` and `book-e2e`).

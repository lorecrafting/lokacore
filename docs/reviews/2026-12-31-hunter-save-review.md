# loka-t8yic: a save opens wherever the rules took a creature, independent review (save loading)

- PR #1032, branch `builder/hunter-save`, read and run at `36cf3bd9dd44395efecf9a5d0bd47462b489851a` (base `166638a40`).
- Governing: [what reopen proves](../system/save.md#what-reopen-proves), [storage lessons](../lessons/storage.md).
- CI at that head: `ci`, `book-e2e`, `graph-diff` green.

The fault is fixed, and no sound save was found that the open still refuses. No blocker. S1 is small and should go in before the merge;
S2 is older than this PR and wants its own issue.

## Answered after this review

- **S1** fixed: every member born with the world must stand in a room; `walked_off.test.ts` damages a hunter and a deer, red without it.
- **S2** filed as loka-nvfrv, to be fixed with loka-biqt2 and loka-urh0g.
- **N1** fixed: the rules in the tests name their room, and the prey test, which no compiled world could fail, is gone.

## Findings

- **S1 (should-fix, reproduced; new here)** `kernel/ts/src/runtime/created.ts:43`: a member born with the world is checked at the open
  only when its role is `hunter`. For prey, the room check this PR removes from `originValid` (`population/saved.ts`) was the only one.
  Case: `shoo_sampler`, the orchard deer's `containers` row set to the player's body. `main` refuses the save; here it opens, the page
  lists the deer in the player's inventory with no action, and it is still there days later. The crow in the same place is refused.
  `save.md` says a member must stand in a room. `role !== 'loot'` refuses the deer too; with it 74 related tests and six
  200-press walks stay green. No test pins this line: with the whole check off, 1,196 tests in 125 files, `walked_off` and `settle`
  stay green, since `settle.test.ts` damages a member born later. One test with a hunter and a deer born with the world covers it.
- **S2 (should-fix, reproduced; the same on `main`, so an issue of its own)** `kernel/ts/src/mechanics/population/behavior.ts:138` `runSight`
  and `:198` `refuge`: prey a rule put outside its area flees back into it by a direction its `sight.narration` need not name, the line's key is
  undefined, and the job faults. Case: `shoo_sampler` plus one rule the compiler accepts, entering `reed_bank` moves plan `oak_deer`
  there. Walk south twice, north, south, wait 310 s: `evaluator_error` at every wait and press from then on, also after a reopen. On
  `main` the same, with and without a reopen. Hound flight (`combat/behavior.ts:71`) already stops when it stands outside the area.
- **N1 (nit)** `walked_off.test.ts`, the prey and crow tests: their rule is `npc.move` with `plan` and no `room`, which the compiler
  refuses. With a room named, `main` opens these saves. So the PR's "fixed" for prey and a crow at the open is for worlds nobody can
  compile; the crow's stopped clock, and the hunter, are real.

## Checked, sound

- **Damaged rows on real SQLite:** members of five worlds inside a person, an item, nothing, themselves; crows in every phase, in every
  place, dead, coin moved (416 cases); patrols at 3 stages, 6 statuses, either or both at every room. Refused, or played on, but for S1.
  A crow row whose phase, member or generation is also damaged opens and faults, on `main` too; `save.md` says so.
- **Crow, phase `leg`, index -1:** steps onto the corridor's first room, or drops the coin and ends its errand. 160 walks of 25 presses
  begun in mid-errand and 60 of 150 begun at rest, rules throwing the crow about, reopened at every press (108 opens in `leg` off the
  route): no fault, time always passed.
- **Other walks on the head:** `shoo`, `tracks`, `settle`, `raid`, `patrol` and the showcase with hunting hens, with random `npc.move`
  rules added, reopened every one to four presses: only S2 broke. (A few early runs stopped on my own looping rules.)
- **A member in a built room later razed:** razing moves the living out and refuses over a corpse; a delayed roomless `npc.move` resolves
  the room when it runs, not the razed one. Fights, escort, expedition, water: no further refusal the rules can reach (read only).
- **Tests:** `roam_worlds` is one fixed seed, about 33 s in the shortest `kernel` shard; with `main`'s two kernel files it is red on
  `tracks_sampler`, and five of the seven `walked_off` tests are red; the two patrol tests are red with `main`'s `patrol-save.ts`, and the
  two crow tests with `main`'s `crow/job.ts`.
- **Elixir:** the kernel shards replay their recorded calls in the translated rules; green.
- **With #1029, now on `main`:** merges clean; its new tests and this PR's pass together.

Not checked: a phone, the private game, the author's full sweeps, a patrol with an arrest by play.

Verdict: APPROVE WITH NOTES

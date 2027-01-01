# loka-kgd.201: practice by wins and the helpless foe, independent review (engine, save)

- PR #1043, branch `engine/practice-by-wins`, reviewed at `019bdbfe2ee74cf3947f19e9600b1a0f4682346a`.
- Governing: [A win](../system/mechanics.md#a-win-loka-kgd201), [the encounter row](../system/protocol.md#encounter-and-round-supplements-m6-a),
  owner decisions of [2026-12-31](../decisions/owner-decision-fighting-skills-2026-12-31.md) and [2027-01-01, item 5](../decisions/owner-decision-skill-trees-2027-01-01.md).
- CI at that head, seen once: `graph-diff` and `book-e2e` passed, `ci` running (its lint job had refused three casts in `win.test.ts`).

The save field and the credit for a win hold. The helpless rule has one hole: a foe held after the fight opens but before its
first turn never strikes back, and still teaches and pays.

## Open

1. **Blocker. Attack first, then hold, and a foe that never had a turn pays in full.** `kernel/ts/src/mechanics/combat/win.ts:37`,
   `successor.ts:36`. The list is filled only when the fight opens and can only shrink, so a foe held between the opening and
   round 1 is never on it. Run in the cartridge of `win_world.ts` (wolf, blade), practice and experience after the win:
   | Order | `initiative` | Result |
   |---|---|---|
   | cast `hold`, Attack | off | 0 and 0 |
   | Attack, cast `hold` at once | off | 1 and 10 |
   | hostile wolf opens the fight, cast `hold` at once | on | 1 and 10 |
   | a spell's damage opens the fight, cast `hold` at once | on | 1 and 10 |

   In the last three the wolf is barred at every turn it gets. That is against the owner's item 5 (a foe that never had a chance
   to hit back teaches nothing), and swapping two presses avoids the rule. The amended text ("held it when the fight opened")
   describes the code, not the decision. No showcase status blocks `attack` yet, so nothing shipped reaches it; the coming
   holds and trips will. It changes what composition accepts, so it is cheaper now than after a save exists.
   Smallest fix: judge round 1 by the status alone, and let round 1's own end write the list. `helpless`:
   `(row.round === 1 || listed) && barred`; `successor`, `advanced` in `compose_encounter.ts` and `changeEncounter` in
   `invariants_encounter.ts`: at round 1 the list is drawn from the fight's own foes, later from the row's. Tried in a scratch copy: all
   four rows give 0 and 0; of the 58 tests named below, every test in `win.test.ts` and `win_save.test.ts` still passes, and only the fixture case
   `advance-cannot-add-helpless-foe` fails; it must then advance from round 2. The list on `encounter.open` is then unneeded and can go.
   Add the second and third rows as tests, and amend "Helpless" and "The list".
2. **Should-fix. No test pins the list losing a pack member that leaves.** `kernel/ts/src/mechanics/combat/successor.ts:36`. With
   the filter replaced by `row.helpless_ids`, 163 kernel tests (packs, combat, encounters, composition, win) still pass. In play
   that break faults: a goblin held from `attack` but not from `flee`, in a pack with `flight_below_percent` 90, runs in the
   Attack's own round, and the Attack answers `precondition_failed`. The code as written is right (the round advances with one
   member and no list). Add that case to `win.test.ts`.

Question (not blocking): a fight left and begun again is judged afresh. A wolf held and worn to 2 health, then fled from, pays 1
and 10 for one stroke after the hold ends; one fought fairly to 2 health, fled from, then held, pays nothing. If that is meant, add
it to Known limits.

### After the review

- **1** fixed in `27152c803` as proposed: round 1 is judged by the status alone, its end writes the list, and `encounter.open` carries none.
  The save check also refuses a list on an open row in round 1.
- **2** fixed in `27152c803`: a held goblin that flees in round 1, and one in round 3, in `win.test.ts`. `95c3c04cb` adds a fled member listed
  (`c4_pack_composition.json`) and a foe tripped for one round's end.
- **Question** accepted by the PM; both examples are in Known limits.

## Checked

- **Save.** On an open row an empty list, null, a string, an object, a repeated id, a foe not in the fight and a bad id are each
  refused by `encountersValid`, which makes the load report a damaged save. One form for none: no field. A closed row refuses wrong
  types and keeps its last list unread, as documented. A reopen in mid-fight and after the win, and the same press again, are in
  `win_save.test.ts`. By reading, a row without the field loads and reads as no helpless foe.
- **Credit.** One use per win in one window of 1500 seconds and in strides of 50 and 70, for holds of 100, 150, 200, 300 and 450
  seconds: same use and experience each way. The weapon cannot be changed in a fight (`invalid_state`). In a pack with one
  member held, the free one pays and the held one does not, whichever is attacked. No command both practises a skill and runs a
  round, so the count has one writer: only `cast` is offered in a fight, and one with a duration is refused there.
- **Mutants of my own, all red:** the helpless test in `learn`, in `unmet`, the "still held" half, `asStruck`, the list keeping a
  freed foe, and the list check in composition, in the invariant replay and at load. The `mutate-skip` at `view/skills.ts:56` is
  right (unread without growth). The mutant left at `successor.ts:41` is moved code; I found no result it changes either.
- **Composition.** Only the showcase's transcripts and hash changed; the other samplers' are untouched. `invariants_job.ts` is the
  moved code, unchanged. The loader trusts a skill reference, as it does every reference (the compiler checks it).
- **Performance.** No clock, no unordered list. The statuses are copied once per kill.
- **Run:** 58 tests (`win`, `composition`, `combat_credit`, `diku`, `win_save`), 52 (`settings`, `item`, `training`), 6 compiler tests: all pass.

Not checked: the Build rows and the skills page in a browser or on a phone; a save written by an older build; 64 foes; the full suite.

Verdict: CHANGES REQUIRED

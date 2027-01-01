# The fight design, broken and mended (2027-01-01)

A fresh agent broke the fight design of the [depth study](depth-study-2027-01-01.md) in four places, and the PM ruled
on each. Here: what broke, the numbers, the mend, and the number after. The mends are in the designs themselves:
[combat round](../design/combat-round-2026-12-31.md), [skill trees](../design/skill-trees-2026-12-31.md),
[audit](../design/skill-trees-audit-2027-01-01.md), [branches](../design/skill-trees-branches-2027-01-01.md).

**How to read the numbers.** Fights won in 100, in a model of step 3 that solves every state exactly. It is not the
engine and not the fight tool. "Double" is a foe with double health: within about 7 points of the same foe one danger
band up. **Swings** makes no move, **one answer** has one line for every warning, the **reader** one line for each kind
of warning. A number is measured unless marked [read] (from the code or a document) or [argued].

## 1. What broke, and the number after

| Break | Before | Mend | After |
|--|--|--|--|
| **Leave on every warning,** no box. Lane; health x1, x2, x3 | Boar 99.8, 88.9, 47.0. Raider 99.9, 92.9, 58.9 | Ruled: leaving stays free, and the foe left is whole again | **Fails.** The best player, who leaves and comes back whenever it helps: boar 99.1 and 41.3 at x1 and x2 (swings 63.1, 11.5); raider 62.3 at x2 (24.0) |
| **Every box in one hand,** double | 100 against each foe | A move asks for its line's weapon | The table in section 2 |
| **Guard, Break, Brace in turn,** boar | 100 double, 99.1 at four times | Brace deals the hand's own swings; braced a second time running, he circles and swings | Staff, lane: 97.8 with the harm alone, 86.9 with both. Open ground 95.5, ledge 99.9: **fails** against one kind |
| **The ledge.** Sword, Step aside, Shove, boar, double | Lane 11.5, ledge 94.0 | Ruled: a fall takes his round and the opening stays | **Worse:** 99.9. Six other fall rules: 97 or more |
| **Dead boxes** | Named by the audit, not measured | Measured under weapon types: the best play with the box, less the best without | Strong blow 18, Brace 62 (boar, lane); Break 73, Throw 81 (raider, lane): alive. Trip 0 to 3 and Bash 0 to 5, both only at a ledge: **dead** |

Two mends beyond the rulings came of these. **The boar has two kinds,** a charge and a heavy blow: an answer to a
single kind stops the foe whole, so no fall rule and no harm for Brace could hold the bar. **Trip stops a heavy
blow** and is refused in a narrow place; Bash moved to step 5.

## 2. The table after the mend

Double health: swings / one answer / reader. The shield man was not run at the ledge.

| Hand | Foe | Lane | Ledge | Open ground |
|--|--|--|--|--|
| Sword | Boar | 11.5 / 22.9 / 31.0 | 11.5 / 88.8 / 94.2 | 11.5 / 63.8 / 73.5 |
| Sword | Raider | 24.0 / 55.9 / 76.2 | 24.0 / 55.9 / 96.7 | 24.0 / 55.9 / 96.7 |
| Sword | Shield man | 14.4 / 52.7 / 68.2 | | 14.4 / 47.0 / 94.9 |
| Staff | Boar | 11.5 / 20.5 / 30.4 | 11.5 / 88.4 / 99.9 | 11.5 / 61.4 / 92.5 |
| Staff | Raider | 24.0 / 25.4 / 41.0 | 24.0 / 67.6 / 98.3 | 24.0 / 39.0 / 84.7 |
| Staff | Shield man | 14.4 / 21.4 / 47.9 | | 14.4 / 27.7 / 82.2 |
| Bare hands | Boar | 0 / 4.2 / 18.1 | 0 / 63.5 / 98.3 | 0 / 10.0 / 88.2 |
| Bare hands | Raider | 0 / 46.1 / 75.3 | 0 / 46.1 / 91.5 | 0 / 46.1 / 91.5 |
| Bare hands | Shield man | 0 / 14.2 / 58.3 | | 0 / 14.2 / 91.9 |

With one kind the boar's rows were, for one answer and the reader alike: sword 43.4, 99.9 and 87.5; staff 86.9, 99.9
and 95.5; bare hands 0, 98.6 and 0.1. Against the foes that ship the reader wins 78 to 100 (bare hands against the
boar in the lane: 5.5 before, 77.9 now).

**Against the tests** ([written once](../design/combinations-2027-01-01.md#7-the-depth-bar)):

- **The ladder, two rungs.** Each holds in 20 cells of 24. A third rung was measured and dropped: the best possible
  player gains 0 to 6 over the reader. Against the foes that ship wins no longer tell players apart, so health left
  does: with a sword the reader keeps 45 parts in 100 against the one-kind boar and 59 against the raider, swings 25
  and 35.
- **No one answer over 90:** holds, 88.8 at most. It failed in 4 cells of 24 while the boar had one kind.
- **No hand best everywhere:** holds on open ground and at the ledge. In the lane the sword leads against all three
  foes, by 0.6 against the boar.
- **The player who flees** fails, and **the player with every box** holds only for a reader (section 3).

## 3. What still breaks

1. **Leaving.** Today Flee takes no blow [read], and the ruling keeps that. Then the whole foe does not mend it: the
   best player leaves whenever a big attack is warned, comes back, and keeps only the lucky starts. Lane, double:

   | What leaving costs | Sword, boar | Sword, raider | Staff, raider | No box, boar that ships |
   |--|--|--|--|--|
   | No leaving: the reader | 45.7 | 77.2 | 41.5 | 63.1 |
   | Nothing (ruled) | 77.5 | 96.3 | 77.5 | 99.1 |
   | Nothing, and only when warned | 62.3 | 89.1 | 57.9 | 88.7 |
   | Nothing the first time, his swings after | 55.7 | 86.0 | 53.2 | 82.2 |
   | His swings, each time | 51.8 | 82.3 | 46.6 | 78.8 |

   Only the last row is inside the ten points. It changes what leaving is, so it is asked of the owner: flight
   would still always succeed. A foe that waits wound up was tried too: 59.7, 96.8, 65.7.
2. **Words ask for no weapon.** Shock on a Wet foe stuns, and a stun is an opening. With two words a fight the reader
   stays within 3 points of the best reader of one tree. The best possible player does not: with a sword in the lane
   97.9 against the raider, where the best of one tree is 81.0; without a limit on words 94.5 against the boar, where
   the sword alone wins 45.7. A stun that delays a wind-up instead of ending it takes the boar's 81.8 (two words) to
   65.5 and the raider's only to 95.5. Not mended. The showcase's pool is 5 and its built words cost 1 or 2 [read].
3. **The lane.** Against the two-kind boar at double health the best reader wins 31, and the first rung fails for the
   staff against all three foes, since Trip is refused there. **The ready limit of eight** decides nothing in step 3
   [argued]: a hand has two boxes of its own.

## 4. What was moved and changed

- **Moved later, none dropped:** Bash to step 5, with Overhead; Set your feet, the shallows, Throw a thing and Push
  over to step 6. **Guard is an open action,** and the Guardian's Stand line is a pair. Steps 1 to 3 now hold 32
  boxes, 7 open actions and 2 kinds of place, where the owner approved 35, 8 and 3: for their record.
- **Trip** took the staff against the raider from 75.3 to 84.7 on open ground. **Step aside** hands over the opening
  only at a ledge (the designer's, beyond the rulings).
- **New in the engine** (combat slices 16 and 17, which undo nothing of slice 1): a move asks for its weapon; any
  change of what the hand holds in a fight uses the round; the ready list; a foe left alive by a fight's end is
  whole; a foe's file names its kind; two scripted players for the fight tool.
- **Ranks:** a paying move is a share of the rank's round. At two to four swings a round, the foe's health grown to
  match, fixed sums let what moves add over swings fall from 26 points to 19 against the boar; shares keep it at 26.

## 5. One more try at breaking it

**Leaving.** The table in section 3 is this try: the first job charged the leaver a blow that the engine does not.

- **Leave, rest, come back** [argued]. Every fight can be tried again at the price of time, and a player with a way
  out is never killed by a slow foe. That is the owner's rule; the tests count wins in one try.
- **A pack, one death at a time** [argued]. The dead stay dead, so a pack is thinned by killing one, leaving and
  resting. Not mended: for step 4's fight tool, the first with packs.
- **Falling instead of leaving** [argued] would have left him wounded: a foe is now whole whenever a fight ends with
  him alive, unless he fled or yielded. **A hurt foe that flees again and again** [argued] would have paid a win each
  time: now one win a foe until he is whole.
- **A shot or a blow from hiding, then flight,** leaves nothing. A snare's hold ends with the fight. Harm done with no
  fight open stays and is the safe-kill rule's. A whole foe is no practice post: practice counts wins [read].

**Every box.**

- **Two weapons.** Today a weapon is changed between rounds for nothing [read]. With every box and a free change the
  best player wins 99.5 to 100 at double health, with or without words. Mended in slice 16: a change uses the round,
  and dropping the weapon to throw bare-handed is the same change. The model cannot run a change that costs a round.
- **Words** are the hole that is left (section 3, item 2).

## 6. Not mended, not measured

- The audit's findings on a narrow place's second effect and on the dark wait in the trees' "What waits".
- Leaving, words, health left and ranks were run against the boar with one kind; the shield man in lane and open
  ground only. The model has no misses of the player's own moves, no packs, no allies and no second room.

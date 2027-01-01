# What would make a fight a choice (2027-01-01)

After the [depth study](depth-study-2027-01-01.md): reading a foe is a lookup. What is the
smallest rule set under which a player who looks ahead beats the best table-reader by 10 points or more against a
dangerous foe?

**Short answer: no rule I tried does it for all three characters.** A plan of two rounds that an answer interrupts
was then built and solved: it makes her stronger and the choice hardly larger
([below](#the-plan-of-two-rounds-tried)). **The matter is closed: the round stays a lookup, and depth sits
outside it.**

## How it was measured

- **Exact, not sampled.** Section 3's rules were solved over every state, so a win chance is computed, not rolled.
  It agrees with the kernel runs: waiting wins 63.1 against the boar (kernel 63.0) and 81.8 against the raider
  (82.3).
- **The dangerous foe:** the raider with double health, at the ford, against a player at 14 of 20 health; forced
  openings leave him Steadied. Swings alone win 8 in 100. The boar and the shield man lose to the table 97 to 100
  times, so they show nothing.
- **The table-reader** has the best table a search found. A line reads the warning and the foe's chips (open, Wet,
  Steadied, guard up) and says "do this, or else that". **The larger table** also reads what the rule adds: her
  breath, what he has seen, the wounds, her own health low.
- **The best player** is the exact best play: no look-ahead can beat it. **One round ahead** looks one round on,
  then trusts the table.
- **The look-ahead was proven first** on a toy: the best table wins 5.7, one round ahead 52.2, the best play 56.7.
- **Where a table stops being a table:** twelve lines, each reading at most two things on the screen.

## Results

Fights won in 100 against the dangerous raider: best table → best player. Last column: how far the larger table
stays behind the best player (Fighter, Staff, Storm-reader).

| Rule | Fighter | Staff and hand | Storm-reader | Larger table behind by |
|---|---|---|---|---|
| Today's rules | 84 → 86 | 55 → 55 | 56 → 62 | |
| 1 Breath: 4; a move costs 1, Finishing blow and Shock 2; a round of swings returns 1 | 58 → 67 | 54 → 55 | 38 → 57 | 5, 1, **14** (11 to 17 lines) |
| 2 A foe that learns: the same answer twice running half fails | 76 → 79 | 31 → 51 | 42 → 59 | 3, 1, **17** (11 to 16 lines) |
| 3 A pack: a second, weak foe strikes each round; Guard covers one of them | 54 → 63 | 31 → 32 | not run | 3, 1 (16 lines) |
| 4 Safe and risky: right answers win nothing; a risky one opens him or fails, evenly | 72 → 76 | 54 → 55 | 48 → 62 | 4, 1, 6 (4 to 25 lines) |
| 5 Wounds: his great blow takes her Step aside or her aim; she may maim his leg or arm | 84 → 93 | 64 → 74 | 86 → 90 | 1, 3, 0 (8 to 18 lines) |
| 6 Dark room and a second foe | 25 → 28 | 8 → 9 | 6 → 9 | 3, 1, 2 |

- **Today's rules are a lookup:** the best possible player gains 0 to 6 over a table of 4 to 11 lines.
- **Ten points over the larger table is reached twice, both times by the Storm-reader.** The Fighter gains about
  half as much, the Staff 1 to 3.
- **The learning foe** is a lookup for the Staff; the Storm-reader's 17 I cannot explain. **Wounds** are a lookup
  with two more chips. **Dark with a second foe** is only deadly.

What held: reading stays the great rung (swings alone win 3 to 8, the table 31 to 86). Under Breath the level 1
reader still beats the level 3 swinger (99 to 100 against 95 and 86) and an easy fight stays easy; under the
other rules neither was run.

## The three left open

- **The shield man's third kind works.** In the lane, with two kinds, Guard for every warning does as well as
  reading him (Fighter 89, Storm-reader 96). With the heavy blow added, one answer wins 58 and 74, the reader 74
  and 88.
- **Spending an opening away from a ledge** (a sure blow of 5 to 7 for the Staff on an open foe; Shock sure and 3
  harder on one): in the lane against the raider the Staff goes from 78 to 97, the Storm-reader from 64 to 80.
- **The ledge's fall, weakened** from 6 to 8 down to 2 to 4: Staff and Storm-reader win 91 and 95 against the
  raider, not over 99 (89 and 90 at the ford). The ledge stays best without being sure.

## The plan of two rounds, tried

**The plans,** two boxes each, in the moves. Fighter: Mark the gap, then Drive in. Staff and hand: Hook the leg,
then Throw. Storm-reader: Gather the charge, then Loose it.

- The set-up takes a round and strikes no blow. The payoff, a sure blow of 8 to 10, is there the next round only.
  Under Breath the set-up costs 1 and the payoff 2.
- **Ready:** a chip on the foe for one round ("Gap marked"), the payoff's button lit. **Lost:** by any other move
  that round, an answer too: the chip goes, with a line.
- Douse then Shock is no such plan: Wet stays through an answer.
- **A second kind, with no new box:** a foe Off balance may still wind up, so Bash then Finishing blow, or Trip
  then a sure blow, can be interrupted.

**Results** against the dangerous raider: best table → best player, and the gap. The table is the strict one: at
most 12 lines, each reading the warning and one chip (or her breath).

| | Fighter | Staff and hand | Storm-reader |
|---|---|---|---|
| Ford, today's rules | 81 → 86 (6) | 55 → 55 (0) | 50 → 62 (12.5) |
| Ford, plans | 85 → 90 (5) | 79 → 84 (5) | 66 → 85 (19) |
| Ford, plans and Breath | 58 → 68 (9.5) | 63 → 70 (7) | 38 → 63 (25) |
| Lane, today's rules | 53 → 62 (9) | 41 → 43 (2) | 21 → 45 (23) |
| Lane, plans | 65 → 73 (8) | 71 → 77 (6) | 57 → 76 (19) |
| Lane, plans and Breath | 39 → 47 (8) | 55 → 62 (7) | 37 → 49 (12) |
| Ford, an opening that can be lost | 66 → 68 (2) | 65 → 73 (8.5) | 57 → 68 (11) |
| The same with Breath | 51 → 54 (3) | 52 → 59 (7) | 42 → 51 (9) |
| Shield man, three kinds, lane, plans | 90 → 95 (5) | 98 → 99.5 (1) | not run |

- **The aim is missed.** Ten points in two fights is reached by the Storm-reader alone, who is as far ahead in the
  lane without a plan (her short tables make that soft). The Fighter is no further from her table with
  a plan (5 and 8) than without (6 and 9). The Staff goes from 0 and 2 to 5 and 6, and to 7 with Breath.
- **One round ahead** finds most of each gap without Breath; under Breath, a quarter or less of the Storm-reader's.
- **The plan is strength, not choice.** The Staff's best play goes from 55 to 84 at the ford and from 43 to 77 in
  the lane. The table's line is short: set up, pay off, and if he winds up in between, answer. The best player cashes
  in through the blow when it will fell him and she can stand his; while he has over 10 health she answers nine
  times in ten (every pair of healths counted once).
- **An opening that can be lost** only weakens the Fighter (86 to 68); the others gain only the sure blow on an
  open foe.

**What held, what breaks.**

- Reading stays the great rung: with the plan and no reading the Fighter wins 42 and the Staff 39; reading, 85 and
  79. But the plan alone lifts swings from 8 to about 40: a second line to play by rote.
- The level 1 reader over the level 3 swinger, and the easy fight, hold by construction, not a run: a plan only
  adds to what she may do.
- With plans the Fighter is best at the ford and the Staff in the lane. **With Breath added the Staff is best in
  both**, by 2 and by 13.

**As a designer.** A person can see it: one chip, one lit button, two rounds of four to six. "He winds up while I
hold the gap" is a good moment. But the right reply is nearly always to answer, and the gamble left (drive in, he
is nearly down) the Finishing blow already gives. More a solver's gain than a player's, and six boxes would set
one beat for every fight and character.

**The Storm-reader in the lane, searched again from eight starts.** Against the raider the search had missed a
table: it wins 72, not 64 (best play 81). Against the boar 40 stands; a table that also reads her last move wins
57, in 17 lines (best play 68). Part was my search, part is real: no move may be used twice running, so she must
count rounds.

## Recommendation

1. **Do not look for the choice in the round.** Six warning rules and two kinds of plan left the Fighter and the
   Staff on a lookup. Keep the three warnings: they are the great rung and what a phone reads well.
2. **Build section 3 as it stands, and do not go on looking.** No plan of two rounds and no Breath: together they
   are a number and six boxes for at most 7 more points of choice. This withdraws my earlier advice to add both.
3. **Let a fight's depth sit outside the round:** which foe, where, with what ready, and when to yield. No table
   holds that.

## Unproven

- **The best table is the best found, not the best there is.** Second searches moved tables by 4 and by 8 points.
  Read every gap as give or take 4; the Fighter's 9.5 is inside that.
- **One plan, one number:** the same plan for all three, its payoff at 8 to 10 only.
- **Not run:** the six rules away from the ford, the pack for the Storm-reader, a fall that works once, the boar
  under plans, the shield man under plans with Breath.
- **Every new number is mine,** each tried at one value (Breath also at 3 and 6, the same). The model leaves out
  slow answers and the feint, and it is not play.

# What would make a fight a choice (2027-01-01)

One bounded round after the [depth study](depth-study-2027-01-01.md): reading a foe is a lookup. What is the
smallest rule set under which a player who looks ahead beats the best table-reader by 10 points or more against a
dangerous foe?

**Short answer: no rule I tried does it for all three characters.** Breath does it for one and half for a second.
What seems to decide it is not the warning rule but whether the character has a plan of two rounds to lose.

## How it was measured

- **Exact, not sampled.** Section 3's rules were solved over every state, so a win chance is computed, not rolled.
  It agrees with the kernel runs: waiting wins 63.1 against the boar (kernel 63.0) and 81.8 against the raider
  (82.3).
- **The dangerous foe:** the raider with double health, at the ford, against a player at 14 of 20 health; forced
  openings leave him Steadied. Swings alone win 8 in 100. The boar and the shield man still lose to the table 97
  to 100 times, so they show nothing.
- **The table-reader** has the best table a search found. A line reads the warning and the foe's chips (open, Wet,
  Steadied, guard up) and says "do this, or else that". **The larger table** also reads what the rule adds: her
  breath, what he has seen, the wounds, her own health low.
- **The best player** is the exact best play: no look-ahead can beat it. **One round ahead** looks one round on,
  with wins as its goal, then trusts the table.
- **The look-ahead was proven first** on a toy: small and great charges alternate under one warning, and Step aside
  is ready for every second one. The best table wins 5.7, one round ahead 52.2, the best play 56.7.
- **Where a table stops being a table:** twelve lines, each reading at most two things on the screen. Today's best
  tables have 4 to 11.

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

- **Today's rules are a lookup, now exactly:** the best possible player gains 0 to 6 over a table of 4 to 11 lines.
- **Ten points over the larger table is reached twice, both times by the Storm-reader.** She alone has a plan of two
  rounds (Douse now, Shock later) that an answer interrupts. The Fighter has half of one (Bash, then Finishing blow)
  and gains about half as much. The Staff is paid in the round she answers: she gains 1 to 3.
- **Breath** is the only rule that moved two characters. One round ahead finds 7 of the Fighter's 8 points but 5 of
  the Storm-reader's 19.
- **The learning foe** is a lookup for the Staff. The Storm-reader's 17 I cannot explain: one round ahead takes 15
  of it.
- **Wounds are a lookup with two more chips. Dark with a second foe** is only deadly.
- **Two together** (Breath with safe and risky), Storm-reader only: 35 → 55, the larger table 17 behind: no more
  than Breath alone.

What held: reading stays the great rung (swings alone win 3 to 8, the table 31 to 86). Under Breath the level 1
reader still beats the level 3 swinger (99 to 100 against 95 and 86). Under the other rules that was not run, nor
whether a character is best everywhere.

## What each rule asks

| Rule | She must read | Kernel | Saved row | An easy fight |
|---|---|---|---|---|
| Breath | One number; a cost on each move | A store a move spends and a quiet round returns; costs in the cartridge | One number on the character | Stays easy: the table wins 99 to 100, as today |
| Learning foe | A chip: "has seen your Guard" | The last answer per kind | A small map on the fight's row | Not run |
| Pack | Two foes' lines; whom she strikes | Whom an answer covers | The second foe's row | Not run |
| Safe and risky | Two buttons, odds in words | A chance on an answer | Nothing | Not run |
| Wounds | A chip on each side | Which moves a wound bars | A status row each | Not run |

## The three left open

- **The shield man's third kind works.** In the lane, with two kinds, Guard for every warning does exactly as well
  as reading him (Fighter 89, Storm-reader 96). With the heavy blow added, one answer wins 58 and 74, the reader
  74 and 88.
- **Spending an opening away from a ledge** (the Staff gets a sure blow of 5 to 7 on an open foe; Shock is sure and
  3 harder on one). In the lane against the raider the Staff goes from 78 to 97 and the Storm-reader from 64 to 80.
  Against the boar there it does nothing: no opening comes.
- **The ledge's fall, weakened.** Against the raider, Staff and Storm-reader win over 99 with today's fall of 6 to
  8; 91 and 95 at 2 to 4; 84 and 91 at 1 to 3; at the ford 89 and 90. A fall of 2 to 4 keeps the ledge the best
  place without making it certain. The Fighter wins 99 with any fall: she never uses it.

## Recommendation

1. **Do not look for the choice in the warning.** Six rules left two characters of three on a lookup. Keep the
   three warnings: they are the great rung and what a phone reads well.
2. **Give every character a plan of two rounds that an answer interrupts:** set up now, be paid later, so a warning
   asks "answer and lose the set-up, or take the blow and cash in?" The Staff needs it most. It lives in the moves,
   not in a meter.
3. **Add Breath only together with it.** It sharpened the choice where a plan exists, it is one number, an easy
   fight stays easy, and moves still never cost health. Alone it only makes fights harder.
4. **Let the rest of a fight's depth sit outside the round:** which foe, where, with what ready, and when to
   yield. No table holds that, and it is the world.

## What I would leave out

The learning foe (a chip and a saved map for a lookup); safe and risky answers (they take the prize from the right
answer, the rung that held); wounds as a source of choice; dark with a second foe against anything dangerous.

## Unproven

- **The best table is the best found, not the best there is.** A second search moved one table by 4 points (safe
  and risky, Storm-reader: 10 behind became 6). Read every gap as give or take 4.
- **The Storm-reader in the lane, under today's rules:** best table 40 against the boar and 64 against the raider,
  best play 68 and 81. Either her lane fights are a choice already or my search misses a table. I could not tell.
- **Recommendation 2 is an inference from three characters.** No new plan of two rounds was built or run.
- **One foe, one place:** the raider at the ford. Not run: the pack for the Storm-reader, three rules together, a
  fall that works once.
- **Every new number is mine,** each tried at one value (Breath also at 3 and 6, the same). The model leaves out
  slow answers and the feint, and it is not play.

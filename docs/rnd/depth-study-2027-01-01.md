# Depth study: the answer, and the design it leaves us

Written 2027-01-01 by the lead designer. It weighs part [A](depth-study-a-reacting-worlds-2027-01-01.md) (worlds that
react), part [B](depth-study-b-muds-and-online-worlds-2027-01-01.md) (MUDs and online worlds) and part
[C](depth-study-c-people-choice-theory-2027-01-01.md) (people, choice, theory), and rules between them. "B 22.5" means
part B, section 22.5. The studies mark a claim [read], [snippet] or [known] (from memory, no source). Where a ruling
leans on [known], it says so.

The owner answered section 8 with yes to all six ([record](../decisions/owner-decision-depth-study-2027-01-01.md)), and the
[skill trees](../design/skill-trees-2026-12-31.md#10-build-order-nine-steps-each-worth-playing) and the
[combinations](../design/combinations-2027-01-01.md) now follow it. Section 3's fights were worked by hand, then run in a
model over the kernel's real rounds: section 6 says what it showed and what it left out.

Words used. A **box** is one skill in a tree. A **state** is a word on a body, a thing or a place that rules read
(Wet, Stunned). An **open action** is something anybody may do without a skill (Pour, Shove). A **warning** is the
line that says a foe's big attack is coming. An **opening** is a state on a foe that a stronger move needs.

## 1. The answer

**What makes the deepest games deep.** Not size. Four things, found by all three studies:

1. **Few states, read by many rules.** A new skill meets every old one with no new rule (A "Across the games" A1,
   B 21.1, C 6.1).
2. **The foe shows its next act, and you can change it.** Your act changes its target, its place or its time
   (A 5.2, Into the Breach, [read]).
3. **An opening is made, then spent.** Often the foe's own act makes it (A "Across" A8, B 21.1).
4. **The questions differ.** Foes and places ask different things, so no answer is right everywhere, and the player
   who knows beats the player who is only strong (C 7.2).

Around these, one more: the deep games were small. A LegendMUD maker called it "SMALL ... DEEP" (B 20.2, [read]).
Into the Breach cut about 60 percent of its first design (A 5.2, [read]). RuneScape added a bar of many skills and
players left (B 12.3, [read] and [snippet], from articles, not the maker).

**Where we stand.** All three say our base is right (A part E, B 22.2, C 8.1). We have the first of the four. We are
thin on the other three, and we build too much before any of it is played.

**The five changes that matter most.**

1. **Build less first.** By the end of step 3: 35 boxes, 8 open actions, 3 new kinds of place. Everything else is
   kept in a list with the thing that must be played before it (section 4).
2. **The fight asks three questions, not one.** Three kinds of warning. Each has a best answer, a second answer and a
   wrong answer.
3. **Openings come from reading.** Guard opens a foe only when it turns a lunge. Break opens a foe only when it stops
   a heavy blow. Bash and Trip open by the clock, so an opening you force leaves the foe Steadied (section 3).
4. **The place enters the first fights.** Narrow, ledge and shallows move from step 9 to step 3. The owner's own
   example (make a foe fly, take it over water, end the spell) moves from step 9 to step 5.
5. **The clever way must pay, and be measured.** Practice goes to the line that did the work. The depth bar becomes
   four tests, run in step 3 before more is built.

## 2. What the three agree on, and my rulings

**All three agree** (C 8.1): the base is right; it is too much too soon; start from about 36 boxes; "knowing beats
numbers" is the best test and should run first; the player must be able to say why a thing happened; growth by
repeating an act has failed wherever it was tried. I take all six, and three more that nobody opposes: no state
takes the player's whole turn (B 22.8); fixed sentences say how much of a blow got through (B 22.3 L8); a badly hurt
foe may flee or yield (C 7.5).

**Where they disagree.**

| Matter | My ruling | Why | What would change my mind |
|---|---|---|---|
| Practice from a foe that never could strike back. A keeps the rule (A part H). C calls it the most damaging rule (C 7.4). B: first three times (B 22.3 L10) | Weapons still learn nothing from it. The line that beat it learns: a snare, a fire, a word. First three times for each kind of foe. Step 4. Question 1 | The owner's own example kills such a foe. Today it would pay nothing and a plain fight would pay. Three per kind closes the farm | Step 4's tool shows a repeated helpless kill is the fastest practice: then first time only |
| Foes that learn. A: a trick works less each time (A part F8). B and C: only as something seen | No hidden change. In a fight, Steadied. Between fights, a named foe that got away comes back with one remembered thing, and a line says it (C 7.6) | Asheron's Call took hidden decay out (B 22.4). A's case rests on Monster Hunter, [known] | A source that was read, where unseen change was kept and liked |
| Offer an action where it works, or where it can be tried | Where it can be tried, by kind of thing: a vessel offers Pour. A try that gives nothing is free outside a fight, and one shared line says what was missing (A H6, C 7.6) | Offered only where it works, the page solves the puzzle (A G5). Step 1 already refuses with a reason | `friction.ts` shows over one try in three refused in the owner's play: then narrow the kinds |
| How big attacks are warned, and why a second answer | Three kinds in step 3: charge, heavy blow, lunge (section 3). Each has a second answer, safe and with no opening: the best may be unlearned, not ready, or taken away by the place (B 21.2). A fourth kind, a call or a word, in step 6 | Sekiro's marked blows (A 6.3, [read]); one guard for one style (B 12, [read]); more than one good answer (B 20.3, [read]). Monster Hunter's tells are [known] | The reader beats the player who always gives one answer by under 10 points, or the owner cannot tell the kinds from the lines |
| Guard and Break as openers | Each opens only as the best answer to its own kind. Break on a foe that is not winding up spoils his blows that round and no more (B 22.5 row 3) | B feared Break then Finishing blow by the calendar (B 22.4), and that Guard might become best (B 22.9). One kind each closes both | Any fixed answer comes within 10 points of the reader against a foe with two kinds |
| Places in step 3 | Yes: narrow, ledge, shallows, read by moves in the room of the fight. No foe follows yet | Only 25 of the 120 listed combinations can exist by step 3; 29 wait for step 9 (B 22.1, A H10) | Nothing found against it |
| A friend's arts on foes | A rule from step 2: what may be laid on a friend may be laid on a foe, and a removal takes its kind of state off anybody (B 22.3 L6) | It is the rule under the owner's example. It costs no lines | One box wins fights alone this way: limit the box, keep the rule |
| How many boxes, and which | 35: step 1's 23, 3 of the elements, 9 of the fight | The skill trees' own smallest whole names trees step 1 does not build. I keep step 1 and count from it | Step 3 plays thin: add from the list, one line at a time |
| Six or eight ready | Switched on in step 4, at six; the tool tries six and eight. Never counted: Guard, a plain swing, flee, stand up, one bandage or drink, every open action, every box that takes no time in a fight (B 22.6) | Step 3 has nine fight boxes: a limit there chooses nothing. Eight was often five or six after the must-haves (B 21.4), so we take those out | The same six are best against every foe (mend the foes), or the fire feels like a chore (then eight) |
| Steadied. A: a gate (A G1). B: keep (B 22.2) | Keep through step 3. Try A's softer rule in step 5, when a second control exists | A leans on Divinity 2, mostly [known] and [snippet] | Step 5's tool shows that one control a fight makes every other control dead |
| Hearing and morale by step 3 (C 8.3) | Fleeing and yielding in step 3. "Somebody hears and comes" in step 4 | Fleeing is built. Hearing needs two medium pieces first, and step 3 is already the largest | Step 3 proves small in the building |

## 3. The smallest whole: steps 1 to 3

**Boxes: 35.**

- Step 1, 23 boxes, as it is being built: Scout 5, Healer 4, Herbalist 6, Homesteader 3, Singer 3, Listener 2.
  **Nothing in step 1 must change.**
- Step 2, 3 boxes: Kindle, Douse, Shock.
- Step 3, 9 boxes:

| Box (line) | Why it earns its place |
|---|---|
| Strong blow (Blade) | Plain harm when nothing is open |
| Finishing blow (Blade) | Spends any opening, whoever made it |
| Bash (Heavy arms) | The only way through a guard |
| Trip (Spear and staff) | An opening without strength; a fall at a ledge |
| Brace (Spear and staff) | The spear's own answer to a charge |
| Guard (Stand, free) | Best against a lunge; safe against a charge |
| Set your feet (Stand) | Ends your own Off balance |
| Break (Strike) | Best against a heavy blow |
| Throw (Grip) | Lets the place act on the foe |

Out of the designed step 3: Shield bash and Flurry do a job another box does, and Sealing touch has nothing to hush
yet (B 22.4).

**Open actions: 8.** Hide and Show (step 1, being built). Pour and Cover (step 2). Step aside, Shove, Throw a thing
and Push over (step 3).

**States.** Step 3 adds four: Winding up, Guarded, Stunned, Off balance. With Steadied, Wet, Asleep and Unseen from
step 1, and Burning and Oiled from step 2, a fight reads ten. No more before step 5.

**Kinds of place: three new, one used again.**

- **Narrow**: no room to step aside; one foe reaches you at a time.
- **Ledge**: a foe Off balance at the edge that is tripped, thrown or shoved falls.
- **Shallows**: whoever goes down or goes past into it is Wet.
- **Dark** (step 1): a warning is heard without its kind (A H8), unless you carry a light or drank the night-eye
  draught. A step 1 draught gets a use in a fight.

**The three warnings.**

| The foe | Best: makes an opening | Second: safe | Wrong |
|---|---|---|---|
| Charges | Step aside: it goes past, into what is behind you | Guard: a quarter of the harm | Break: nothing to stop |
| Lifts high for a heavy blow | Break: Stunned, then Off balance | Step aside: no harm | Guard: it breaks, you are Off balance |
| Draws back for a lunge | Guard: turned, he is Off balance | Break: stopped, no stun | Step aside: too quick |

Each answer is best once, second once and wrong once. Other boxes add answers: Brace against a charge, Shock against
a Wet foe that is winding up.

**Foes: three.** A boar: it charges. A raider: heavy blow and lunge. A shield man: he guards, as the player does,
rushes with the shield (a charge), lunges and, since the measuring, strikes overhead (a heavy blow): against two
kinds one answer is never wrong, and Guard alone nearly matched the reader in four of his nine fights. A foe never
gives the same kind three times running (A H1). A badly hurt foe alone flees or yields.

**The chains.**

| Kept together | The chain |
|---|---|
| Break, Finishing blow | Heavy blow warned, Break, Stunned, Off balance, Finishing blow, then he is Steadied |
| Guard, Finishing blow | Lunge warned, Guard, Off balance, Finishing blow |
| Step aside, shallows, Shock | Charge, Step aside, he is in the water and Wet, Shock, Stunned |
| Trip or Throw, ledge | Off balance at the edge, then a fall |
| Bash, Finishing blow | Guarded, Bash, guard gone and Off balance, Finishing blow, then he is Steadied |
| Douse, Shock | Wet, Shock, Stunned: two rounds, and no warning needed |
| Pour, Kindle | Oil on a floor or a foe, then Burning |
| Brace | Charge warned, he runs onto the point, and no Steadied after |

**Forced openings.** As first written, a Fighter who answered no warning and only repeated Bash, then Finishing blow,
won 92 to 98 fights in 100. So an opening you force (Bash, Trip) now leaves the foe Steadied, and Steadied refuses the
next forced one; an opening he hands you is never refused. Against a dangerous foe that player falls from 43 to 76
down to 29 to 54; the reader loses under a point.

**Lookup or choice.** Six further rules were tried to make the answer to a warning a choice, not a lookup: see
[what would make a fight a choice](fight-choice-2027-01-01.md).

**Three foes, three characters, measured.** Fighter: Strong blow, Finishing blow, Bash. Staff and hand: Trip, Brace,
Break. Storm-reader: Douse, Shock. All have Guard and the open actions. At equal level the approved foes are too easy
to tell anything: the best scripted player wins 98 to 100 everywhere but the boar's lane (95, 100, 85). So the table
gives the foes double health. Fights won in 100 by the best scripted player:

| | Fighter | Staff and hand | Storm-reader |
|---|---|---|---|
| Boar, narrow lane | 61 | 99 | 31 |
| Boar, ledge | 99 | 100 | 100 |
| Boar, ford | 99 | 100 | 94 |
| Raider, lane | 88 | 75 | 61 |
| Raider, ledge | 98 | 100 | 100 |
| Raider, ford | 98 | 83 | 91 |
| Shield man, lane | 97 | 96 | 95 |
| Shield man, ledge | 100 | 100 | 100 |
| Shield man, ford | 100 | 96 | 100 |

My hand table was right that the Staff owns the boar (Brace) and that no character is best against all three foes. It
was wrong elsewhere:

- **The place decides more than the foe.** The lane is hard, hardest for the Storm-reader, who has only Guard there.
  The ledge makes everybody win: the fall is too strong. The shallows helped nobody: only Shock reads Wet.
- **Only the Fighter can spend an opening away from a ledge.** Finishing blow lifts her 12 points. The others need a
  way to spend one (not measured).

## 4. The nine steps, as I would now order them

Still nine steps, each played before the next, [by agents](../decisions/owner-decision-trees-tested-by-agents-2027-01-01.md).

| Step | Holds | What moved, and what was added |
|---|---|---|
| 1. A village and a ruin, no fight | As being built | Nothing |
| 2. Elements in the world | Kindle, Douse, Shock; Pour, Cover | Added: the friend and foe rule; actions offered where they can be tried; one shared line for each element on each kind of holder; a floor holds one element at a time (A part H). Put off: Heat or chill, Flash a lamp |
| 3. Set up, then finish, in a place | Section 3, in three played parts: (a) three moves, three warnings; (b) openings and Steadied; (c) places, fleeing, yielding | From 9: narrow, ledge, shallows, Throw. From 5: Step aside, Brace. Out: Shield bash, Flurry, Sealing touch |
| 4. Trees that grow | Practice, as built. Hunter's Tracking | Added: the ready limit; practice for the line that did the work (question 1); Read the quarry tells a foe's warnings before the fight; Make a noise, and somebody comes |
| 5. Time | Long moves and arts in the round, as designed | From 9: the word Lift, which makes a body fly. Unsaying word is already here, so **the owner's example can be played here**. Added: one long fight with a named foe that changes habit once (use the boss phases already built); one word whose harm comes later (B 22.5 row 22) |
| 6. States in the hand, foes that use them | As designed | Added: the fourth warning; foes that mend (B 22.3 L3); a wound that takes one big attack from a foe (A part F7); a stunned or held player always has one act. Actions: Block, Tie, Cut |
| 7. Friends | As designed | Added: helpers are counted, never immune (B 22.5 row 12); one remembered outcome for each named person |
| 8. Gear | As designed | Wear only on a blade's edge and a bow's string (B 22.5 row 20) |
| 9. The world as a weapon | Snares, Rig, Ring of fire, Hold the gap, Carry word, foes that follow, people against people | Added: land changes only at marked places with two or three states (C 7.4). The chosen first hour is built last (A part H) |

**Where each tree went.**

| Trees | First boxes | More | Last |
|---|---|---|---|
| Scout, Healer, Herbalist, Homesteader, Singer, Listener | Step 1 | 5: Hush, Unsaying word, a bandage in a fight. 6: powders, oils, Veil. 7: songs, Care, Beasts | 9: Rig, Carry word, Fields |
| Elementalist | Step 2 | 5: Frost, Mist, Stone skin, Quake | 9: Ring of fire |
| Fighter, Guardian, Open hand | Step 3 | 5: Overhead. 6: Shield, Lock, Disarm, Sealing touch. 7: Rally | 9: Hold the gap |
| Hunter | Step 4 | 5: Bow | 9: Snares |
| Smith, Woodworker, Weaver | Step 8 | 6: the Weaver's net and cord | 8 |
| The fourteen masters | After step 9, as the owner said | | |

**Kept, not dropped.** Each waits for something to be played.

- The other 26 open actions: not before the twelve of steps 1 to 6 are played. A's merges apply then (A part H).
- The third box of any line: not before its first two are played.
- Shield bash, Flurry, Quick cuts: not before step 3 shows a job for them that no kept box does.
- Poisoned and Chilled in a fight: not before a box of step 6 reads them.
- The 120 listed combinations: kept as a book of examples, no longer a count to reach.
- One oath for each tree (B 22.5 row 14): not before step 4 shows that all characters feel alike.
- A price for time outside a fight (A part F3): not before step 4.
- The master Turned blow: its effect is now everybody's Guard against a lunge; it needs a new effect.

## 5. The behaviours of people and foes

The order follows C 7.3: what the player feels soonest comes first. Slice numbers are the
[plan](npc-behaviours-2026-11-06.md)'s. None of its seventeen slices is built.

| Order | Behaviour | Size | Step |
|---|---|---|---|
| 1 | A badly hurt foe flees: built for packs, use it. A foe yields: new | Small | 3 |
| 2 | The plan runner and the arbiter, which picks what a person does next (slices 1, 2) | Medium, medium | 4 |
| 3 | Waking on an event: somebody hears and comes to look (8) | Small | 4 |
| 4 | Hurt, so flee or yield, for people who have plans (13, its narrow part) | Medium | 6 |
| 5 | Take, drop, put, give (3) | Medium | 6 |
| 6 | Walk in and join a fight (6); doors and lights (11); posture (10); the day's plan readable (12) | Small to medium | 7 |
| 7 | Harvest, stock behaviours, the gatherer and the sweeper (4, 5, 9); replenish, leads (7, 16) | Small to medium | 9 |
| 8 | People against people (17): decide the outcome in one step and write what is left; no rounds | Large | 9 |
| none | Perform; sell and buy (14, 15) | Medium, large | Not before a story asks |

This changes the owner's order of 2026-11-06 in two places (question 5).

## 6. The depth bar, rewritten

Four tests that decide. Three need the fight tool, `kernel/ts/play/fight.ts`: it runs real rounds, but its player only
waits until combat slice 5. The margins are first targets, corrected once by the model run below.

| Test | What runs | Passes when | Step |
|---|---|---|---|
| **The ladder** (C 7.2) | Five scripted players, 300 fights a foe, against a dangerous foe (swings alone win under a third): swings only; always Guard on a warning; reads the kind; spends the opening; uses the place | Each character has three rungs that each win 10 points more than the rung below | 3, then every step |
| **Knowing beats numbers** | A level 1 player who reads, against a level 3 player who only swings | Level 1 wins more often against each foe, in two places of three | 3 |
| **No best line** | The nine fights of section 3, against dangerous foes. At step 4 again with six ready, and with eight | No character best against all three foes; against a foe with two kinds or more, no single answer within 10 points of the reader; a player who answers no warning wins under 10 points more than swings alone; random choice among moves whose need is met does no worse than waiting. From step 4: no line best in more than four of nine | 3, 4 |
| **Say why** (A part H, C 7.2) | A blind agent plays ten fights or events and says after each, from the page alone, why it ended so; a second agent marks it ([how](../SHOWCASE.md#say-why-the-scored-part)). From step 4: three late results must name their cause (`play/consequences.ts`) | Eight of ten | Every step |

Steps 1 and 2 have no fight. They take Say why, and the rule already in the bar: a fresh reader finds three ways
through one problem.

**Stop rule.** If step 3 fails "No best line" after one mending, step 4 is not built on it.

**Dropped from the bar:** the full table with no blank (A G3); the count of 120; chains counted by a tool (none
exists); "foes learn", now the remembered outcome of step 7.

**What the model showed (2027-01-01).** Nine fights, three characters, 300 fights a cell, fixed seeds, the kernel's
real rounds and approved numbers, section 3 as first written. Waiting gives the approved model's own result (boar
63.0). Fights won in 100, mean of 27 cells:

| Player | Equal level | Foe with double health |
|---|---|---|
| Waits; swings only | 73; 79 | not run; 24 |
| One answer always: Guard; Step aside | 86; 85 | 40; 43 |
| Reads the kind | 98 | 82 |
| Also spends the opening; forces openings; uses the place | 98; 99; 99 | 86; 89; 91 |
| Random: any ready move; only moves whose need is met | 41; 77 | not run |

- **Ladder: fails.** Reading is one great rung; those above it top out. Against double health the Fighter has three
  rungs (26, 44, 75, 87, 93), the others two.
- **One answer.** Within 10 points of the reader in 22 of 27 cells at equal level; in 10 against double health (six
  the boar, four the shield man).
- **Knowing beats numbers: holds** in 24 of 27 cells; three in the lane tie.
- **No line best in more than four: fails.** With four boxes a character has one line; the test moves to step 4.
- **Looking ahead wins nothing** over reading the table (double health, ford): 94 against 94. With one rule added:
  slow answers, 1 to 2 points; a feint, 2; a second foe, 5; a dark room, 7 to 9.

**What the model left out.** All characters swing the practice sword's numbers; a move replaces the round's swings;
set-up moves never fail; Off balance lasts one round. The shield man is the raider's body with two kinds, guarding
every third round. Finishing blow and the fall (each sure, 6 to 8), Brace and Shock carry my numbers: the ledge, the
Staff and the Storm-reader hang on them. The shallows only make Wet. Throw, Kindle, oil, Set your feet, fleeing and
yielding are out. The second foe is one body with double health and doubled plain blows. The feint shows a blow a
round early; an early answer turns its kind.

## 7. What this costs

**Engine.** Use what is built: states on bodies, things and rooms; reactions between two states (the showcase's shock
on wet); resistances; fear and pack flight; boss phases; delayed reactions; the Chronicle; facts on a person; fire
spread. New:

| Step | Piece | Size |
|---|---|---|
| 2 | Nothing new | |
| 3a | Moves and the queue, the big attack and its warning, two players in the fight tool (combat slices 3 to 5) | Three medium |
| 3a | A big attack as a list of kinds, each with its answers | Small |
| 3b | States that last rounds, and Steadied; moves that read, set and clear states | Two medium |
| 3c | Narrow, ledge and shallows read by a move; Step aside and Shove as moves | Medium, small |
| 3c | Yielding as an end to a fight (put off today as Beads loka-kgd.80); the fixed sentences | Small to medium, small |
| 3 | Scripted players for the fight tool | Small |
| 5 or 9 | A foe that follows one room: nothing of it is built | Medium |

Step 3 is about six medium pieces and five small: the largest step, so it is played in three parts. The large
pieces (fights that travel, people against people) stay in step 9.

**Writing.** The trees are built in the showcase, whose words are not the owner's, and skill lines are drafted for
them to mend. So steps 1 to 3 ask them to write nothing and to read about 135 drafted lines, by the combat round
design's own counts (a move 4 to 6 lines, a state 3, each kind of big attack 3): step 2 about 25, step 3 about 110.

In their own story, later, a dangerous foe costs 5 to 11 lines: 3 for each kind of big attack, 2 for fleeing or
yielding. The dear part is teaching: each box needs a teacher or a quest in their words, 35 for 35 boxes (question 4).
Words for each thing can be afforded; words for each pair cannot (C 6.3), so no line here hangs on a pair.

## 8. Questions only the owner can answer

1. **May the line that beat a helpless foe be practised?** Weapons still learn nothing from it. Recommended: yes,
   three times for each kind of foe. If no: the rule stays as built, the first time writes a journal line (A part
   H), and the owner's own example pays less than a plain fight.
2. **May steps 1 to 3 hold 35 boxes, 8 actions and the three places, with the rest kept in section 4's list?**
   This reorders what they approved. Recommended: yes. If no: step 3 is built as designed and places wait for step 9.
3. **May one marked foe follow one room from step 5, not step 9?** They agreed to the rule; only the step moves.
   Recommended: yes. If no: in step 5 their example is played in one room beside water, with Shove in place of leading.
4. **May a box also open a third way: a foe used it on you, and you beat him** (B 22.5 row 17)? Today only a teacher
   or a quest opens one. Recommended: yes, from step 6. If no: every box needs a teaching written by them.
5. **May people hear and yield before they gather and sweep, and may people against people come last, decided in one
   step?** Recommended: yes. If no: their order of 2026-11-06 stands, and "somebody comes" arrives later.
6. **May the four tests of section 6 replace the seven layers of the depth bar?** None of the four needs the owner. Recommended: yes. If no: the seven
   stay and the ladder is added as the lead test.

## 9. Where I may be wrong

- **The three warnings are a lookup, not a choice.** Measured: once the kinds are known, looking ahead wins nothing,
  and no small rule I tried adds 10 points. Step 3's depth is learning the table and making the opening. Choice each
  round must come from what is ready (step 4), a second foe or the dark: none proven.
- **The model is not play.** Its players are scripts and several numbers are mine. The shield man's third kind and a
  way to spend an opening for each character are not measured.
- **Step 3 may be too large** even in three parts. If so, yielding moves to step 4 first, then the ledge.
- **The evidence fits us badly in places.** B's fights are mostly between people (B 22.9). A's best have pictures
  and timing, and much there is [known] (A part J).
- **Yielding may become the one best ending** if sparing pays more than the kill. It must pay differently, not more.
- **The owner's example was not found in writing** as something players did; each rule it needs was (B 23).
- **I read each part's crossing sections**, single games only for section 2's rulings, and the plan for people's
  behaviours by its slices, not in full.

## 10. What was added after the study

After the answers the owner asked what else would make it better. The PM brought nine ideas; each is ruled on here, and
two are added from the playtest of step 1 ([report](../playtests/2027-01-01-withy-end/report.md)). "Mend" is work on what
is built; S and M are small and medium. Nothing here changes a decision of the owner.

| # | Idea | Ruling | Where and when | Size |
|---|---|---|---|---|
| 1 | People notice a state on you, or a thing you did | **Take, as content.** A person's greeting or card may already read the player's state and a quest's end. A person whose trade reads a state has one line for it: the healer for Bleeding and Poisoned, the watch for wanted, the village for a cure. At most one such line on arrival. One shared rule for whoever is present was not found; decide it with the arbiter | Step 1 mend; the shared rule at step 4 | S; unknown |
| 2 | Every refusal names who or what stopped you; every lesson is felt | **Take both.** The first is Beads loka-3vv5d.14, an engine change. The second is an authoring rule: a lesson is given beside something that failed or cost before and now works or costs less, and the blind agent's report marks each lesson felt or not | Step 1 mend; every step | S; none |
| 3 | No way needs a long wait | **Take, for the showcase.** A way bound to an hour comes round within a few real minutes, or the place has something to do meanwhile that serves the same problem. The blind report gives the longest idle wait. No time skip and no wait button, as decided | Step 1 mend; every step | S |
| 4 | The end of a fight says why; the journal keeps a combination once done | **Take the first:** the fixed sentences of section 7, which "Say why" needs. **Change the second:** the journal keeps the two lines already printed when one state met another, after the first time and never before; no line is written for a pair (C 6.3) | Step 3c; step 4 | S; unknown, not checked against the Chronicle |
| 5 | Fights that differ by situation, and by aim | **Take.** Every fight is placed with one situation: a place, the dark or a second foe. One only until step 5: in the model two together were only deadlier. Other aims are already in the [combat design](../design/combat-round-2026-12-31.md#3-the-ten-items): take alive is yielding, hold until help comes, protect, end it by words. **Get past is refused:** Flee is one action without a direction, by the [specification](../system/mechanics.md) | The situation: step 3c. Yielding 3c; holding out 4; protecting 7 | S |
| 6 | Every character can spend an opening | **Already taken** into the combat design: Throw for the Staff, Shock on a foe Off balance for the Storm-reader. Throw's number is the first that step 3's "No best line" tunes: the Staff won 97 in 100 in the lane | Step 3b | None |
| 7 | The ledge is too strong, the shallows too weak | **Ledge: taken.** The fall is 2 to 4 and spends the opening; it stays best without being sure. If step 3's tool still finds it best for all three, the fall is for both sides: a player Off balance there who takes a charge falls. **Shallows: changed, with no new rule.** Wet has one reader in step 3's fights, Shock, so the ford serves one character of three. Its second reader exists: fire does not catch on the Wet. So step 3c's dry places hold fire that everybody can use (Push over a brazier, Throw a lamp, Pour oil), and each place must change the best line of two characters of three, or it is scenery. Not measured: the model had no fire | Step 3c | S |
| 8 | Each of the 35 skills has a use outside a fight | **Take the table below as a check at every step; refuse to invent eight uses now.** A box that has none says so in its step's design | Step 3 | None |
| 9 | A fixed set of small problems, played blind at the end of every step | **Take,** as the standing form of "three ways through one problem": a guarded door, a river, a sick person, a locked chest, a pack on the road, a quarrel. Each enters at the step whose content first holds it and is not changed after; Withy End has the door, the sickbed and the chest. Reported, not a fifth deciding test. The report gives the ways found and the way taken first: if most take the same way first and it is also the cheapest, that is a fault (at Withy End stealing awake always paid, and the bare-hand climb was the cheapest and the easiest) | From step 2 | S |
| 10 | Mine: states are counted as built | At each step's end list who sets and who reads each state in the showcase. A state that nobody reads is given a reader or removed: "wanted" was read by nobody, and a rain-soaked player was not Wet | Step 1 mend; every step | S |
| 11 | Mine: a hint waits for its problem | A person gives a way only after the player has met what it answers. At Withy End one person gave three before the problem was known | Step 1 mend | S |

**The 35 outside a fight.** Step 1's 23 were built and played without a fight. Of the other twelve:

| Has a use | Box | The use |
|---|---|---|
| Yes | Kindle | A lamp, a campfire; its warmth ends Wet |
| Yes | Douse | Puts out a fire, a lamp or a burning friend; fills a skin |
| Yes | Trip | With a staff it tests the ground for traps |
| Thin | Set your feet | Ends Afraid and Off balance on oneself |
| None | Shock, Strong blow, Finishing blow, Bash, Brace, Guard, Break, Throw | |

Eight of 35 are blank, all of them fighting boxes, so the design's first principle is not yet true of step 3. What
there is works by tree, not by box: the Fighter and the Open hand do Push over and Shove better. The Guardian has nothing
outside a fight until Drag, Carry and Block come.

**For the owner.** The words: every line above is drafted in the showcase for them to mend, and is theirs to write in
their own story. Two questions: whether a way bound to an hour in their own story should be checked as in row 3, and
what to call the word Lift, since the Scout's theft is also called Lift.

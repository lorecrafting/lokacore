# Combat design: one round, moves, a queue (loka-yv6fu.1)

Design only: no engine code, no spec edit. Head read: `9144f6e7d`. Lines the player would read are `~`.
Every number below is a cartridge's; "showcase" marks a proposed value, never an engine default.

Brought in line on 2027-01-01 with [section 3 of the depth study](../rnd/depth-study-2027-01-01.md#3-the-smallest-whole-steps-1-to-3)
and its two measured rounds ([what would make a fight a choice](../rnd/fight-choice-2027-01-01.md)); mended the same
day after a fresh agent [broke it](../rnd/fight-break-2027-01-01.md).

## 1. In short

- A **move** is a scripted action with a new kind of target, `move`. Pressing one lines it up; the round uses one. A box's move asks for its kind of weapon in the hand.
- The **queue** is a short list of move keys on the saved encounter row, without targets: a move goes to the foe being fought.
- A foe's **big attacks** are a list on its `attack`. Each has a **kind** (showcase: charge, heavy blow, lunge), is warned of at a round's end and lands in the next.
- A move has **cases**: what it does against a kind, or in a kind of place, in place of what it does otherwise. Against each kind one answer is best, one safe, one wrong.
- An **opening** is a status: Off balance or Stunned on the foe, or his own Guarded to be broken. One a move forces leaves him **Steadied**; one he hands over by attacking is never refused.
- A **place** is a room tag (narrow, ledge) that a case reads; a room with neither is open ground. The engine knows no kind, opening or move by name.
- Measured: waiting beats the boar 63 times in 100, reading the warnings 93; raider 86 and 98. Reading is a lookup and [stays one](../rnd/fight-choice-2027-01-01.md#recommendation).

New, all optional: the `move` target; `cases`; `queue`, `winding` and `warned` on the encounter row; `attack.big`; `refuses` and a length in rounds on a status; `wind_up` among what a status blocks; two room tags; `running` on a case; `wields` in a policy; `ready` on the player; `foe_kind` on a person; settings `queue`, `kinds`, `repeat`, `flee_choices`, `pack_strikes`, `skirmishes`; the step `end_fight`; `goes_for` and `may_die` on a person.

From the approved [skill trees](skill-trees-2026-12-31.md#1-urgent-what-the-combat-round-must-leave-room-for), unchanged:
a status that lasts rounds counts its holder's turns, never seconds of a separate job; `winding` is a list of
`{who, what, lands_in}`; a policy reads the foe as `target` and the player as `self`; `status.cure` is a move's step.

## 2. The round, in order

One round is one due job and one commit, as now (`kernel/ts/src/mechanics/combat/round.ts`).

1. **Check.** Roster, room, a living player; a fight with nobody left closes. As today.
2. **The move.** Take the first queued key. Admit it as the offer does (skill, policy, costs, cooldown). Admitted: pay, start the cooldown, pick its case (section 4), run the steps. Not admitted: drop it, say its reason `~`, and the player swings as usual. One key a round, never two.
3. **Turns.** Initiative as today: one draw, or odd and even rounds. Player's side, foes, then the ally last.
   - *Player's turn:* flees by itself if below the chosen health; else strikes with the move's or the case's `strike`; else, if a move without a strike was used, does nothing; else swings the weapon as today.
   - *Foe's turn:* a status may bar it (a stun); a pack member may flee, as today; a foe that is winding up lands its big attack in place of its swings, unless the case stops it; else it swings.
   - *Between turns* the world is read again (`prefix`), so a foe killed first does not strike.
4. **The warning.** If nobody is winding up, the first foe in roster order with a big attack, and no status that blocks `wind_up`, may begin one: a single draw says whether and which. Its warning is the round's last line.
5. **Write.** `encounter.advance` with the shorter queue, `winding` and `warned`; the next job.

The move's steps come before initiative, so a guard protects even when the foe goes first. Statuses in seconds, bleeding and cooldowns tick on their own jobs, as now. A fight's opening round (inside Attack) has no queue yet.

**What a move replaces:** the player's swings of that round, whether or not it strikes. Flee, Stand and Bandage stay immediate presses, with at most one quick thing (Bandage, a drink) a round. A spell cast in a fight is lined up and uses the round ([owner](../decisions/owner-decision-skill-trees-2027-01-01.md), 2027-01-01).

**Draws.** Budget today: 8, plus 4 for each extra swing. New: plus 4 for each extra pack striker, plus 1 when a foe present has a big attack. Moves add none: the compiler refuses a `luck` check on a move. A cartridge using none of it keeps 8 and its exact draws.

## 3. The ten items

The owner's ten: reads clearly (section 6); four to six rounds (built, #1039); moves and aimed skills (section 4: a move goes to the foe fought, so to aim elsewhere turn on that foe first); growing skills (built, #1043); the queue (section 4); and 6 to 9 below.

**6, flee by itself.** At the player's turn, below the chosen percent, she flees as the Flee press does; with no way out, or barred by a status, the turn goes on. `world.combat.flee_choices`, a command `set_flee_below`, a reserved player fact.

**7, the whole pack.** `pack_strikes: all`: every member present takes a turn, primary first, then roster order. A miss by any but the primary is not told.

**8, in the player's own fight.** `goes_for: <person>` on a foe: while that person is present and alive the foe strikes them. Without `may_die: true` on the person, their health stops at 1 and the foe turns on the player.

**8, without the player.** `skirmishes: [{a, b, chance, loser_to, lines}]`. At the hour, if both live, share a room and are in no fight, one draw decides; the loser walks to `loser_to`. No rounds, jobs or saved rows. Death needs `lethal: true` on the skirmish and `may_die` on both. A long absence is one skirmish.

**9, each goal:**
- *Protect someone:* `goes_for`, plus the Protect objective that exists.
- *Hold until help comes:* content today, by two rules (`attack_result` with `after` sets a fact; the fact moves the foe away with `npc.move`). Not tried in play.
- *End it by words:* a move with an opposed check; success runs `end_fight` and sets the fact that ends his hostility.
- *A badly hurt foe alone flees or yields.* Both are new (slice 13): today only a pack member flees. Yielding (loka-kgd.80) is `end_fight` in a rule on his health. Either is a win for practice, credited to the skill of the player's last blow that struck. A foe credits one win: after flight or yielding he credits no other until he has been whole again, or a hurt foe followed from room to room would pay each time he ran.

**Leaving a fight** (slice 17). Flee is sure where a way is open. New: when a fight closes with a foe alive who has not fled or yielded (the player fled, left by another way, or fell), that foe is whole again in the same commit: full health, and its passing statuses ended. The dead stay dead. A foe that flees keeps its wounds, so its trail can be followed. So a shot or a blow from hiding that is followed by flight leaves nothing behind. Harm done with no fight open (a snare, a fire lit and left) stays, and the [safe-kill rule](skill-trees-2026-12-31.md#25-four-general-limits-instead-of-patches) judges it.

**The whole foe alone does not hold** (measured). Today Flee takes no blow, so the best player leaves whenever a big attack is warned, comes back, and keeps only the lucky starts. In the lane at double health a sword then beats the raider 96 times in 100 where the reader wins 77, and a staff 78 where the reader wins 42; with no box at all the boar that ships is beaten 99 times in 100. **Decided by the owner** (section 11): the foe's own swings land as the player turns to go, and flight stays sure. Then leaving adds 1 to 6 points to a hand's best play, inside the [bar of ten](combinations-2027-01-01.md#7-the-depth-bar). Free the first time and his swings after: 5 to 12. Slice 17 builds both.

**Not in, by measurement.** None made the answer to a warning a choice for all three characters.
- *Breath* (a number every move spends): 5, 1 and 14 points of choice, and all three grow weaker ([results](../rnd/fight-choice-2027-01-01.md#results), rule 1).
- *A plan of two rounds that an answer interrupts:* strength, not choice ([tried](../rnd/fight-choice-2027-01-01.md#the-plan-of-two-rounds-tried)).
- *A foe that learns* (the same answer twice running half fails): a lookup for the Staff ([results](../rnd/fight-choice-2027-01-01.md#results), rule 2).
- *Wounds as a source of choice:* a lookup with two more chips ([results](../rnd/fight-choice-2027-01-01.md#results), rule 5).

**Not built:** full people-against-people rounds; Bandage in the queue; dragging to reorder; repeating the last move by itself.

## 4. Moves, warnings, openings, places, queue

```
<action>.target:     { kind: "move", at?: "foe", strike?: { attacks, chance, damage } }
<action>.cases:      [{ kind?, policy?, stops?, running?, strike?, steps? }]
<person>.attack.big: [{ kind, warn, attack?, steps?, narration: { warned, hit, missed } }]
<status>.refuses:    [<status>]
world.combat:        { queue: 3, kinds: [charge, heavy_blow, lunge, guard_up], repeat: 2 }
```

`strike` works on whatever the hand holds: `attacks` replaces the number of swings, `chance` and `damage` are added. `at: foe` sends `status.apply` to the foe; without it the player gets it. A move is offered only in a fight.

### What the engine knows, what the cartridge sets

**The engine knows** seven things, and no name among them:

1. **A kind** is a name from `world.combat.kinds`.
2. **A big attack** begins at a round's end and is saved in `winding`; in the foe's next turn it lands in place of his swings. An entry without `attack` lands nothing: its `steps` run as it begins and it uses up that turn (the shield man's guard). Not a status that blocks `attack`: #1043 would count him helpless.
3. **One draw** over 100 says whether and which: the entries' `warn` chances lie end to end.
4. **The limit.** `warned` on the row keeps each foe's last kind and how many times running. An entry at `repeat` is left out of the draw.
5. **A case.** The first case that fits replaces the action's own `strike` and steps. `kind` fits when the foe fought is winding up that kind; `policy` is any policy. `stops: true`: his big attack does not land.
6. **Refusal.** A status with `refuses` keeps the statuses it lists from landing on its holder. The steps of a case with a `kind` are not refused: he handed that opening over.
7. **Running.** A case with `running: n` stops the same foe at most n times running; `warned` keeps the key. The time after, it does not fit: he has seen it, drops the attack and swings.

**The cartridge sets** the kinds and the limit; each foe's entries, chances, numbers and lines; each move's cases, strikes, costs and cooldown; each status's length and what it refuses; each room's tags. "Best, safe, wrong" is the author's reading of the cases, shown by Simulate fights.

### The kinds and their answers (showcase)

| Kind | Best: makes an opening | Safe | Wrong |
|--|--|--|--|
| `charge` | At a ledge, Step aside: `stops`, Off balance on the foe at the edge. With a spear or staff, Brace: `stops`, and the hand's swings land | Step aside elsewhere: `stops`. Guard: no case, its own status: a quarter of the harm | Break: a case with no steps |
| `heavy_blow` | Break: `stops`, Stunned. With a spear or staff where there is room, Trip: `stops`, Off balance on the foe | Step aside: `stops` | Guard: a case without the guard, Off balance on `self` |
| `lunge` | Guard: `stops`, Off balance on the foe | Break: `stops` | Step aside: no case, it lands |

**Foes:** the boar has the charge and a heavy blow (a toss of the head), since a foe with one kind is beaten by one line (section 5); the raider has the heavy blow and the lunge; the shield man has all three and `guard_up`, since against two kinds one answer is never wrong ([measured](../rnd/fight-choice-2027-01-01.md#the-three-left-open)). `warn` is 35 a foe, shared among his kinds: a fixed beat could be queued by heart. `winding` and `warned` are saved, so the warning stays true if the player turns on another foe or closes the app.

### Moves (showcase)

Step 3's six boxes ([their trees](skill-trees-2026-12-31.md)) and three actions open to everyone. Cooldown two rounds (600) unless said: no move twice running, as measured. Cases beyond the table above are in italics.

**A box's move asks for its weapon** (slice 16): the policy `wields` names a weapon skill, or `none` for bare hands, and reads the `wield` slot alone. Today nothing does: slice 1's three moves ask for no box and no weapon, and the equipment rule never reads the fight, so a weapon is changed between rounds for nothing. So any change of what the hand holds in a fight (draw, put away, drop, hand over) uses the round, like a move, and the weapon drawn makes no move until the next round: an opening is gone before a second weapon can spend it. Measured at double health: every box in one hand won 100 in 100 against each foe; one hand's boxes are a reader's, in section 5.

| Move | Hand | What it does |
|--|--|--|
| Strong blow | Blade | `strike {attacks 1, chance +5, damage +3}` |
| Finishing blow | Blade | Policy: the foe is Off balance or Stunned. A sure strike, damage +5; cures Off balance |
| Trip | Spear, staff | Policy: the room is not narrow. `at: foe`: Off balance, then Steadied. *`heavy_blow`: `stops`, Off balance on the foe, no Steadied. Ledge, the foe Off balance: he falls* |
| Brace | Spear, staff | Nothing by itself. *`charge`: `stops`, and the hand's swings land with nothing added; `running: 1`; no Steadied after* |
| Guard (open) | Any | Status with `resistances {physical 75}` |
| Break | Bare hands | `at: foe`: he loses this turn. Cooldown three rounds |
| Throw | Bare hands | Policy: the foe is Off balance. **The sure blow:** 5 to 7, never missing; cures Off balance |
| Step aside (open) | Any | Nothing by itself. Policy: the room is not narrow. *Ledge, `charge`: Off balance on the foe* |
| Shove (open) | Any | Nothing by itself. Policy: the foe is Off balance, the room not narrow. *Ledge: he falls* |

### Openings

| Status | What it does | Who makes it | How long | What spends it |
|--|--|--|--|--|
| Off balance, foe | Begins no wind-up (`blocks: [wind_up]`) | Handed: Step aside from a charge at a ledge; Guard against a lunge; Trip against a heavy blow; after Stunned. Forced: Trip | The round it lands and the next | Finishing blow, Throw, Shock. A fall does not spend it |
| Stunned | Loses his turn and his wind-up (exists: `allows: [look]`) | Break against a heavy blow; Shock on a Wet foe | One round; then Off balance, then Steadied | Nothing |
| Guarded, foe | A quarter of the harm; he does not strike | His own `guard_up`, about one round in three | His next turn | Shock passes it. Bash ends it, from step 5 |
| Off balance, player | The foe hits 30 points more often; she makes no move (`modifies`, `blocks`) | Guard against a heavy blow | One round | Time |
| Steadied | `refuses` Stunned and Off balance | Every forced opening and stun | Three rounds after the opening | Time |

- **Forced and handed.** Trip puts Off balance, then Steadied, in one step list, so the next forced opening is refused until Steadied ends; rule 6 lets a handed one land all the same. This replaces the skill trees' "Off balance cannot land in the round after one ended". Measured: Bash then Finishing blow by rote won 43 to 76 against a dangerous foe without it, 29 to 54 with it; the reader loses under a point.
- **Counted in rounds.** A status counted in turns may last a round or longer. It ends with the round that held its holder's last counted turn, so it covers both sides' turns whoever goes first. Showcase: Stunned 1, Off balance 2, Steadied 5 (the opening's two rounds and three more). Step 1's showcase Steadied lasts two rounds in seconds; slice 7 gives it this length.
- **Spending one.** The blade has Finishing blow, bare hands Throw, and Shock a case for a foe Off balance: it cannot miss and does 3 more (5 to 7). The staff has none: an opening keeps him from winding up, no more.

### Places

Two new tags on the fixed list, read by a policy (`has_tag`, subject `room`). A room with neither is open ground.

- **`narrow`**: Step aside, Shove and Trip are not admitted. The one tag the round reads: with `pack_strikes: all`, only the primary strikes (slice 12).
- **`ledge`**: Step aside from a charge leaves him Off balance at the edge. Trip or Shove on a foe Off balance is a fall: a strike of 2 to 4 that cannot miss. He loses that round's turn getting up and the opening stays; one fall an opening. Measured at double health: one answer wins 46 to 68 there against the raider and 64 to 89 against the boar; the reader 92 to 100.
- **Shallows** wait for step 6, which builds states that pass by water: Wet had one reader in step 3, so the place served one character of three.

Dark is not a tag. A warning told without its kind when the player cannot see the foe (`visible`) waits for a fight in the dark.

### The queue

Saved on the encounter row: the round runs on the clock without the page, so a list of the page's own would race every commit. Saved, it survives a closed app, gives each round of a catch-up one key, and gives the fight tool and the online server the same answer.

| Question | Rule |
|--|--|
| Length | `world.combat.queue`, 1 to 5; showcase 3. Required when any move exists |
| Add | Press the move (`perform` during a fight). Full: refused, `~` |
| Change, reorder, clear | Command `clear_queue`, then press again |
| Target died | The move goes to the next foe fought; the row stores no target |
| Cost gone or still cooling | Dropped with its reason, ordinary swing that round. A cooling move may be lined up |
| Fight ends | The closed row keeps its last queue, unread, as it keeps `helpless_ids` |

## 5. Measurements

**In the kernel** (`tmp/combat/model/real.ts`: real rounds, moves emulated between them; level 1, training sword, seeds 1 to 300, good to about 6 points). Foes as they will be: boar health 12, 2 × 45%, 1 to 2, big attack 1 × 95%, 8 to 10; raider health 11, 2 × 45%, 1 to 2, big attack 1 × 95%, 6 to 8; `warn` 35; one kind each, three moves.

| Player | Boar: won % | rounds (median) | Raider: won % | rounds |
|--|--|--|--|--|
| Only waits | 63.0 | 5 | 86.0 | 5 |
| Reads every warning | 93.0 | 6 | 98.0 | 6 |
| Answers half the warnings | 74.0 | 5 | 90.3 | 5 |
| Always guard | 40.3 | 8 | 74.0 | 9 |

No single move comes near the reader (the strong blow alone: 67.7 and 85.7); moves at random and always guarding are worse than waiting. Filling the queue and clearing on a warning equals reading.

**Solved exactly** (every state of section 4's rules: a chance is computed, not rolled; waiting wins 63.1 and 81.8 there). Fights won in 100 by the best table-reader; the raider has double health. The last four rows are of the mended design, every foe at double health ([all the numbers](../rnd/fight-break-2027-01-01.md)).

| What was set | Found |
|--|--|
| Three kinds for the shield man | Lane: with two, Guard for every warning does as well as reading (Fighter 89, Storm-reader 96). With three, one answer wins 58 and 74, the reader 74 and 88 |
| A move asks for its line's weapon | Every box in one hand won 100 against each foe. One hand, in the lane against boar, raider and shield man: sword 31, 76, 68; staff 30, 41, 48; bare hands 18, 75, 58. On open ground the staff is best against the boar (93) and the sword against the other two; in the lane the sword leads against all three, by under a point against the boar |
| Brace deals the hand's swings, and never twice running | Staff against the boar in the lane: 99.9 before; 97.8 with the smaller harm alone; 86.9 when a second Brace running meets swings instead. Open ground 95.5: Brace and Step aside in turn |
| The fall takes his turn and keeps the opening | Ledge, one answer against a boar that only charges: 94.0 before and 99.9 after; six other fall rules left a sword or a staff at 97 or more. The fall does not decide it: the single kind does |
| The boar has two kinds | One answer at double health: 4 to 23 in the lane, 10 to 64 on open ground, 64 to 89 at a ledge; no line passes 90 against any foe. Bare hands against the boar that ships, lane: 5.5 before, 78 after. The reader one band up: 28 to 39 in the lane, 75 to 92 on open ground |

Not modelled: `guard_up` as a chance (it rose every third round); a foe Off balance that takes more or hits less; a change of weapon in a fight.

**Whole packs** (a small model, a player who waits). Two goblins at 45% to hit, one striking: 93 won. Both striking: 65, or 93 at 30%. Three at 30%: 29. So `pack_strikes: all` needs weaker members, and the showcase keeps packs of two.

## 6. The page at 390 wide

The rule: **the log is the only thing that grows, and it grows inside its own scroll.** Everything pressable sits below it in a fixed dock, measured up from the four round buttons.

```
   0 ┌──────────────────────────────┐
     │ title and log, own scroll    │  newest line at the bottom
 465 ├──────────────────────────────┤
 473 │ ~ the foe's warning          │  two lines kept, empty or not; not pressable
 521 │ [ Attack the other goblin ]  │  48, only in a pack
 575 │ Guard, then Strong blow      │  44, the queue: one button
 627 │ [ Flee ]                     │  48
 683 │   (o)   (o)   (o)   (...)    │  44 each, 24 apart
 747 ├──────────────────────────────┤
     │ status line, chips (fixed)   │
 844 └──────────────────────────────┘
```

Heights are a sketch. **[The fight page](fight-page-2027-01-01.md) is the design to build from**, and wins where this section differs: fixed round buttons, and the queue row between Flee and them.

**The points of the design round** (every press keeps its own 44 by 44):
1. *Cards moving.* Flee, the queue and the attack card leave the scroll for the dock. A second foe's card appears above the queue and stays until the fight ends, barred when no other foe is left.
2. *The four slots.* Three moves, then the opener. **While a warning stands the answers own the three:** the moves with a case for a kind that the hand can make, in the author's order, and any slot left over holds the first attack. **Otherwise attacks:** the first three ready moves that strike or are aimed at the foe and that the hand's weapon allows, in the order the player gave the ready list. A move that is cooling or waits for an opening keeps its slot, barred. The queue never fills a slot. No captions, as the owner chose: names come from the queue row and the opener's list.
3. *Two foes of one name.* "The other goblin" is right for exactly two. For three or more alike: one card, "Attack another goblin", which turns to the next in roster order.

The three slots for a player with eight ready (Strong blow, Finishing blow, Trip, Brace, Break, Throw, Douse, Shock, in that order):

| In the hand | A warning stands | No warning |
|--|--|--|
| A sword | Guard, Step aside, Strong blow | Strong blow, Finishing blow, Douse |
| A staff | Guard, Step aside, Brace | Trip, Douse, Shock |
| Nothing | Guard, Step aside, Break | Break, Throw, Douse |
| A sword, in a narrow room | Guard, Strong blow, Finishing blow | Strong blow, Finishing blow, Douse |

**The queue row is one button.** It reads as the list, and pressing it clears the list: a button per queued move would shift under the thumb. Answering a warning takes two presses: the row, which clears, then the answer in its slot. A move from the opener's list takes three. Empty, it keeps its height and is not pressable.

**The warning's two lines** are the foe's own line for the kind: the words tell it, no icon. His states (Off balance, Stunned, Guarded, Steadied, Wet) stand there as chips, none pressable. The opener's list holds the rest: at most five ready boxes, barred if the hand cannot make them, then the open actions, Bandage and drinks. Both are the designer's to set.

**The rest.** Stand takes Flee's place while the player is down. Bandage, spells and further moves are in the opener's list, which opens over the log and moves nothing. When the fight closes, Back to World or Let go appears in the warning's place, which was never pressable, so a tap meant for a move cannot leave the page.

**Pace.** Rounds come every six seconds and never wait for a press ([owner](../decisions/owner-decision-experience-and-fights-2027-01-01.md)). A round of 20 to 40 words takes 6 to 12 seconds to read, so a round shows about 20: the blows, the harm and a warning; the rest folds. The queue is the time to think. A fight stands still while the app is closed, and that time is not credited afterwards. Played tests by agents hold the clock with Build's Playtest.

**Screen reader.** Order: log, warning, attack card, queue, Flee, slots. One polite announcement a round, the warning last. The queue row: "Lined up: Guard, then Strong blow. Clear." Speech cannot keep up with six seconds, and fights do not wait for a screen reader either ([owner](../decisions/owner-decision-experience-and-fights-2027-01-01.md)). So the announcement is the shortest true one: harm taken, then the warning; the rest stays in the log, and lining moves up ahead matters most here.

## 7. Build

Existing words are kept (`docs/design/builder-words.md`).

| Where | Label | Field |
|--|--|--|
| Action, Target | A move in a fight; Aimed at the foe | `target.kind: move`, `at` |
| | Strikes; Attacks; Hit chance added; Damage added | `strike` |
| Action, In a fight | Against a kind of big attack; In a place; Stops the big attack | `cases` |
| Person, Combat | Big attacks; Kind; Chance of a warning each round (%); Warning; Words when it hits, when it misses | `attack.big` |
| | Attacks this person first; Can die in a fight with others | `goes_for`, `may_die` |
| Status | Keeps these from landing; Lasts (rounds) | `refuses`, the length in turns |
| World settings, Fights | Moves the player can line up | `queue` |
| | Kinds of big attack; The same kind at most this often running | `kinds`, `repeat` |
| | Every pack member attacks each round; Flee by itself: choices (%); Fights between others | `pack_strikes`, `flee_choices`, `skirmishes` |
| Step | End the fight | `end_fight` |

**The compiler refuses:** a move without `queue`; a move that neither strikes nor has a step or a case; `at: foe` with nothing to send; a move with a `duration`, a `luck` check or a step outside its list; a status in seconds that a move applies and that lasts a round or longer; `big` in a cartridge without moves; a kind not in `kinds`; one foe's `warn` chances over 100; an entry with neither `attack` nor `steps`; missing warning words; a `refuses` naming no status; `goes_for` a person without health or oneself; a skirmish between people without health, or `lethal` without both `may_die`; `flee_choices` outside 0 to 99 or without 0; `end_fight` outside a move or a rule; `pack_strikes` with a pack over eight, until measured.

**Simulate fights** shows a player who waits beside one who reads, and for each of a foe's kinds which move is best, safe and wrong.

## 8. Slices

In the order the player can play them. Each is one PR with its schema, compiler, kernel, save check, spec section and showcase sample. S: under a day of an agent's work; M: one ordinary PR; L: a PR with a contract review. Built: the showcase numbers (#1039) and practice by wins (#1043, which `docs/system/mechanics.md` cites as row 7 of the earlier table).

| # | Slice | Needs | Size | Named test breaks |
|--|--|--|--|--|
| 1 | Moves and the queue in the engine (loka-yv6fu.2): Strong blow, Guard, Break against today's foes | none | L | Section 9 |
| 2 | The dock, "the other goblin", the closing foot | designer | M | Flee moves after a round; a tap as the fight closes leaves the page |
| 3 | Moves and queue on the page; their Build labels | 1, 2 | M | A press during the round's commit is lost; clear leaves a move |
| 4 | Spells line up (owner, 2027-01-01) | 1 | M | A cast in a fight acts at once and the round swings too; a cartridge without `queue` casts differently |
| 5 | A big attack: the list, the warning, `winding`, `warned`, landing; the boar and the raider have two kinds each | 1 | L | No warning after turning on another foe or reopening; a stunned foe still lands it; one kind three times running |
| 6 | Answers: `cases` by kind, `stops`; Step aside; the dock's answers while a warning stands; the fight tool's two players | 5 | M | A stopped attack still harms; a second fitting case runs too; the move's own steps run beside the case's |
| 7 | Openings: statuses counted in turns, `refuses`, `wind_up`; Finishing blow, Throw, Shock's case | 4, 6 | L | A status ends before the other side's turn; a handed opening is refused; a foe Off balance winds up; a reload restarts the count |
| 8 | Forced openings and the shield man: Trip, Brace and `running`; an entry without `attack` | 7 | M | A second Trip lands while he is Steadied; Brace stops him twice running; a guarding foe killed in round 2 counts as helpless; he strikes while guarding |
| 9 | Places: two tags, `cases` by policy, the fall and its lost turn, Shove | 7 | S | A fall of a foe not Off balance; two falls in one opening; Step aside admitted in a narrow room |
| 10 | A fight stands still while the app is closed | 2 | S | Closed time is credited to the fight afterwards; the fight is over on reopening |
| 11 | Flee by itself (loka-kgd.199) | none | M | It flees where Flee is barred; the player both flees and strikes |
| 12 | Whole pack (loka-kgd.198) | 5 | M | Two big attacks at once; the round faults on draws; a dead player is struck |
| 13 | `end_fight`, a talking move, a foe that yields or flees alone; either is a credited win | 1 | M | The fight ends and the foe attacks again at once; a yield teaches nothing |
| 14 | A foe goes for someone; `may_die` | none | M | A protected person dies without `may_die` |
| 15 | Skirmishes (loka-ni2zd.17, smaller) | 14 | M | A long absence runs many; a death without both permissions |
| 16 | Who may make a move: `wields` in a policy; any change of what the hand holds in a fight uses the round; the ready list (`ready`, showcase eight), set at a fire or a bed; the fight tool's player with every box | 3, 6 | L | A sword makes a staff's move; a weapon is dropped and Throw made in one round; a ninth box is ready; a box not ready is offered |
| 17 | Leaving: a foe left alive by a fight's end is whole and he swings as the player turns; `foe_kind` on a person, read by the practice caps (N6); the fight tool's player who flees when it helps | 13 | M | A fled fight leaves him wounded; a foe that fled comes back whole; the dead of a pack stand up; a foe that runs twice pays two wins |

Slice 7 is the largest: if it will not fit one review, the turn count and `refuses` go first, with Finishing blow alone.

Slices 16 and 17 undo nothing of slice 1 (PR #1049): its three showcase moves ask for no box and no weapon, so Guard is already open to everyone. Slice 16 adds one policy line each to Strong blow (a blade) and Break (empty hands).

## 9. Slice 1: brief

**Goal.** In a showcase fight the player lines up Strong blow, Guard or Break, and each round uses the first. Today's foes, no warning.

**Contracts touched.**
- *Cartridge* (`protocol/cartridge.schema.json`, the compiler): target kind `move` with `at` and `strike`; `world.combat.queue`; section 7's refusals for those.
- *Delta* (`protocol/delta.schema.json`): a new op `encounter.queue {encounter_id, queue}` on the encounter's mutation target; `queue?` on `encounter.advance` and on the row. Composition (`kernel/ts/src/foundation/compose_encounter.ts`) refuses the op on a row that is not open, and an `advance` whose queue is neither the row's nor the row's without its first key: the pattern of `helpless_ids`.
- *Command* (`protocol/command.schema.json`): `perform` of a move key in a fight lines it up; new `clear_queue {actor_id}`.
- *View* (`protocol/gameview.schema.json`): `queue?` on `CombatView`, the keys in order; moves advertised with the fight, unavailable with a new reason when the queue is full.
- *Save.* Only the row's `queue?`, absent when empty. `kernel/ts/src/mechanics/combat/saved.ts` refuses on an open row a queue longer than `world.combat.queue` or naming an action that is no move; `mobile/authority/local-story/shape-save.ts` and `kernel/ts/src/runtime/invariants_encounter.ts` as for `helpless_ids`.
- Generated files, one `kernel_api` step, `docs/system/protocol.md`, `mechanics.md` (with a composition record) and `cartridge.md`.

**Saved about a queued move:** its key and its place in the list. Not the foe, the cost or the cooldown: each is read when the round takes the key.

**What drops a key:** its round (used, or not admitted and told why), and `clear_queue`. Nothing else: a closed fight leaves the list unread on the closed row.

**Kills and reloads.**
- Killed after a press: the press was one commit with its receipt, so the row holds the key.
- Killed during the round: the cost, the cooldown, the move's steps, the swings and the shorter queue are one commit, and the job runs once.
- Reopened with several rounds due: one key each, in order.
- A move the cartridge no longer has: load refuses, by the save check.

**Kept byte for byte** by a cartridge with no `queue`: no field on any row or op, the budget of 8, every draw in order, every log line, and the two composition fixtures' existing cases. The showcase gains the three moves, so its views change; its pinned walks press none and keep their lines and draws.

**Do**, in `kernel/ts/src/mechanics/combat/`:
1. `roundSequence` (`round.ts`): before `ordinaryRound` or `packRound`, take the first key; admit as `perform` does (`admission`, `kernel/ts/src/commands/actions.ts`, and the policy); pay, start the cooldown, run the steps; read the world again (`prefix`) so the turns see the guard. `openingRound` takes no key.
2. The player's turn (`round_attack.ts`, `attackProfile`): `strike` replaces the number of swings and adds to chance and damage; a move without one leaves the turn empty.
3. `successor` (`successor.ts`): `queue` on the advance, beside `held`.
4. `perform` of a move outside a fight is refused; in one it emits `encounter.queue` only: no log line, no `action_completed`, no cost. Using it emits `action_completed`.
5. A move's writes and the round's are one proposal, one writer group a target.

**Tests, by the break each catches;** expected values by hand or from the fixtures.
- Two keys used in one round.
- A move and the weapon's swings both land in one round.
- A dropped move charges its cost or starts its cooldown.
- Lining up completes an action, so a quest counts a move never used.
- The guard is missing when the foe goes first.
- `advance` accepts a queue that is not the row's tail (composition fixture).
- Load accepts a queue over the limit, or an unknown key.
- The queue is gone after a reopen (`mobile/authority/local-story`, a real save).
- The round's job replayed uses a second key.
- A cartridge without moves changes a byte.
- A move lined up for a foe that died is lost, not sent to the next.

Red control for each, and `bin/mutate_diff.sh origin/main`.

**Not in it.** Big attacks, `winding`, `cases`, statuses in rounds, spells in the queue, the page, Build's labels, the fight tool's second player.

## 10. Risks

- **The round's end is a busy moment.** The page commits a round just as the player presses. A stale press must be sent again, not lost: slice 3's first test.
- **The dock takes height:** with large text it may pass half the screen.
- **A lookup.** Once the kinds are known the answer is read off the warning: the best possible player gains 0 to 6 over a table of 4 to 11 lines. Accepted: what a fight asks is which foe, where, with what ready, and when to yield.
- **Leaving is free today,** and the whole foe does not mend it alone (section 3): the owner's question.
- **A foe with one kind is beaten by one line** wherever an answer stops it whole, so every foe meant as a fight has two kinds. The compiler does not check it.
- **The lane is hard:** against the boar at double health the best reader wins 31 there, and the sword leads all three foes. Numbers for the fight tool to tune.
- **Balance is measured on three foes at level 1.** Better weapons shorten fights again.
- **Words ask for no weapon.** Shock on a Wet foe stuns, and a stun ends any wind-up. With a sword and no limit on words the best player wins 94 in the lane against the boar, where the sword alone wins 46; with two words a fight 82, and as a reader 46. So a fight's pool must pay for about two words: the showcase's pool is 5 and its built words cost 1 or 2 [read].
- **The dock changes as a warning comes,** so a thumb already moving may land on an answer. The designer tests this first.
- **Skirmish draws** use the world's random numbers: adding one changes later fights in the same save.

## 11. Questions for the owner

**Answered 2026-12-31, yes to all four** ([record](../decisions/owner-decision-fighting-skills-2026-12-31.md)): six seconds a round; a fight may stand still while the reader asks and while the app is closed; bare hands hurt, weakly; nobody in the prologue dies in a fight with others until the owner names them.

**Answered 2027-01-01, yes to all six** of the depth study's
([record](../decisions/owner-decision-depth-study-2027-01-01.md)): steps 1 to 3 hold the smaller set, and people yield early (slice 13).

**For their record.** The [mend](../rnd/fight-break-2027-01-01.md) moved Bash to step 5 and Set your feet, the shallows, Throw a thing and Push over to step 6, and made Guard an open action. Steps 1 to 3 now hold 32 boxes, 7 open actions and 2 kinds of place; they approved 35, 8 and 3. Nothing is dropped. Agreed the same day, and fights do not wait ([record](../decisions/owner-decision-experience-and-fights-2027-01-01.md)).

**Answered 2027-01-01, yes** ([record](../decisions/owner-decision-experience-and-fights-2027-01-01.md)). A foe may swing at a player who turns to run. Running still always works. Without it a player who leaves and comes back beats foes far above them, though the foe is whole again (section 3).

## 12. Lines to write

In the showcase Claude writes them; in the prologue the owner does.

- Each move: name, reason it cannot be used, help, words when used: 4. Its strike: hit and miss, 2 more; a sure one, 1.
- Each case: words when the move is used that way, 1; 1 more if its strike can miss.
- Each status: name, begins, ends: 3.
- Each big attack of a foe: warning, hit, miss: 3; `guard_up` 1.
- Flee by itself: 2. A talking move: 2 more. Each skirmish: 2.

Slice 1's three moves: 20 lines, as before. Step 3's fights come to about 85: nine moves 36, their strikes 4, fourteen cases 15, three new statuses and the chip "Winding up" 10, the three foes' seven entries 19, and one line for an answer he has seen twice. Steadied, Wet and Shock's own lines are step 1's. Labels of the page and of Build are not story lines.

## 13. Not checked

- No browser, phone or screen reader: section 6 is reasoning, today's code and the mock pictures.
- How often a real reader answers in time: the model's reader never misses.
- The draw gives the share of a kind left out by the limit to nobody, so a warning is rarer that round; the model gave it to the kinds left.
- The model refused Stunned on a Steadied foe even when he handed it over; rule 6 does not, which can only help the reader.
- Any case of slices 6 to 9 in the kernel.
- Whether a policy on a case, and a move's steps inside a round's proposal, fit the step runner as it is: read, not tried.
- Whether the equipment rule can use up a round, and a policy read the `wield` slot alone: the existing tool rule also counts a carried thing.
- A fight that the player's fall closes: whether the foe should be whole then too.
- Levels above 1, allies in fights with moves, a pack with kinds, a pack of eight on Hermes.

## 14. The fighting skill tree

Model: [owner decision](../decisions/owner-decision-fighting-skills-2026-12-31.md). Showcase content, `loka-yv6fu.5`.
A [full set of trees](skill-trees-2026-12-31.md) is proposed around it.

**What exists.** A skill with `growth` counts uses; `prerequisite` reads other skills' levels; a dialogue choice teaches
(`skill.acquire`); `profession` groups the boxes on the Skills page. A credited win counts one use of the skill that
struck, and the view carries the count and the next threshold (#1043). So a tree needs no new engine part.

**The tree** (profession: Fighting). "Level" is the line's own skill; numbers are first guesses for the fight tool.

| Line | Practice | First box | Second box |
|--|--|--|--|
| Blade (taught with the training sword) | a win with a blade; levels at 3, 8 and 15 | Strong blow: Blade 2 | Quick cuts, more swings for less damage: Blade 3 and Strong blow |
| Bare hands | a win without a weapon, or work at the drill post up to level 2 | Break, which stops a big attack: Bare hands 2 or Blade 2 | none until Break has been played |
| Stand | none of its own | Hold firm, a longer guard: Blade 3 or Bare hands 3 | none yet |

- **Guard is open to everyone,** with no box and any weapon: a new player must have one answer to a big attack before any practice, and without it there was none in a narrow place.
- **A box without `growth` is a move:** the move's policy asks for its box and for its line's weapon in the hand (slice 16): Strong blow a blade, Break empty hands.
- **The post stops teaching at level 2** by its policy.
- **Section 4's six boxes** sit in the approved trees.

**Prologue.** The owner's. Its roster already has the Guarding basic with Staff and Stand
([abilities design, section 11](../game-design/abilities-design-2026-10-23.md#11-the-prologue-aboard-the-forest-ark-added-2026-10-23)).
`loka-yv6fu.4` puts in the boxes with empty lines at one press.

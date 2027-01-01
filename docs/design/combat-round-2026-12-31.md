# Combat design: one round, moves, a queue (loka-yv6fu.1)

Design only: no engine code, no spec edit. Head read: `faed619d8`. Lines the player would read are `~`.
Every number below is a cartridge's; "showcase" marks a proposed value, never an engine default.

## 1. In short

- A **move** is a scripted action with a new kind of target, `move`. Pressing one lines it up; the round uses one.
- The **queue** is a short list of move keys on the saved encounter row. It holds no targets: a move always goes to the foe being fought.
- A foe's **big attack** is a second attack on its own `attack`, warned of at a round's end and landing in the next round.
- **Guard** and **break** need no engine idea of their own: they are two statuses the engine already reads (`resistances`, and `allows: [look]`, a stun).
- With the showcase numbers, on 300 seeds a foe: against the boar a player who only waits wins 63%, one who reads the warnings 93%. Raider 86% and 98%.
- The numbers slice (loka-yv6fu.3) works today with no engine change: checked by compiling an edited copy of the showcase.

New concepts, all optional: the `move` target; `queue` and `winding` on the encounter row; `attack.big`; four settings (`queue`, `flee_choices`, `pack_strikes`, a skill on the unarmed attack); a skill as a derived-stat term; the step `end_fight`; `goes_for` and `may_die` on a person; `skirmishes`.

**Changed on 2027-01-01** by the approved [skill trees](skill-trees-2026-12-31.md#1-urgent-what-the-combat-round-must-leave-room-for);
where the text below differs, this holds. Slice 3 builds the spell in the queue and leaves room for the rest:

1. A status that lasts rounds is refused by one compiler check, and by nothing in the round or the save. When it comes it
   counts the holder's next turns inside the round, never seconds of a separate job.
2. `winding` is a short list of `{who, what, lands_in}`, and `who` may be the player. One key is taken a round when the
   player is not winding up.
3. In a fight a move's policy reads the foe as `target` and the player as `self`; `status.cure` is on a move's step list;
   `attack.big` may carry steps.

## 2. The round, in order

One round is one due job and one commit, as now (`kernel/ts/src/mechanics/combat/round.ts`).

1. **Check.** Roster, room, a living player; a fight with nobody left closes. As today.
2. **The move.** Take the first queued key. Admit it with the same function the offer uses (skill, policy, costs, cooldown). Admitted: pay, start the cooldown, run its steps. Not admitted: drop it, say its reason `~`, and the player swings as usual. One key is taken a round, never two.
3. **Turns.** Initiative as today: one draw, or odd and even rounds. Player's side, foes, then the ally last.
   - *Player's turn:* flees by itself if below the chosen health; else strikes with the move's `strike`; else, if a move without a strike was used, does nothing; else swings the weapon as today.
   - *Foe's turn:* a status may bar it (a stun); a pack member may flee, as today; a foe that is winding up lands its big attack in place of its swings; else it swings.
   - *Each swing:* hit, dodge, block, damage, critical, resistances. Unchanged.
   - *Between turns* the world is read again (`prefix`), so a foe killed first does not strike, and the pack's primary passes on as today.
4. **The warning.** If nobody is winding up, the first foe in roster order with a big attack may begin (one draw). Its warning is the round's last line.
5. **Write.** `encounter.advance` with the shorter queue and `winding`; the next job.

The move's steps come before initiative, so a guard protects even when the foe goes first. Statuses, bleeding and cooldowns tick on their own jobs, after the round at one instant, as now. A fight's opening round (inside Attack) has no queue yet.

**What a move replaces:** the player's swings of that round, whether or not it strikes. Not Flee, Stand or Bandage: those stay immediate presses, with at most one quick thing (Bandage, a drink) a round. A spell cast in a fight is lined up and uses the round ([owner](../decisions/owner-decision-skill-trees-2027-01-01.md), 2027-01-01).

**Draws.** Budget today: 8, plus 4 for each extra swing. New: plus 4 for each extra pack striker, plus 1 when a foe present has a big attack. Moves add none: a `luck` check on a move is refused by the compiler, and the other checks draw nothing. A cartridge using none of it keeps 8 and its exact draws. Eight strikers with two swings: at most about 100 draws, no concern; what costs is reading the world again before each turn, so the pack slice measures that on the phone.

## 3. The ten items

Sizes: S under a day of an agent's work, M one ordinary PR, L a PR with a contract review. "api" = one `kernel_api` step.

| # | Item | Rule | Carried by | New fields | Save / protocol / api | Size |
|--|--|--|--|--|--|--|
| 1 | Reads clearly | Fixed dock; 6-second round; like foes told apart; fights may wait (section 6) | Combat page, hotbar, elapsed driver | none in the engine | device setting only | M + M |
| 2 | 4 to 6 rounds | Numbers, section 5 | `world.combat`, items, people | none | none | S |
| 3 | Moves | Sections 2 and 4 | Scripted action, status, cooldown | `target {kind: move, at?: foe, strike?}`, `attack.big` | row: `queue`, `winding`; api ×2 | L + M |
| 4 | Aimed skills | A move aims at the foe being fought. To aim elsewhere, turn on that foe first (Target choice exists) | `encounter.target` | `at: foe` | none more | in 3 |
| 5 | Growing skills | A credited kill of a foe on the experience list adds one use to the skill that struck. A level improves those blows a little and makes the next box of the [tree](#14-the-fighting-skill-tree) ready to learn | `death_credit`, `uses_<skill>`, `growth`, `skill_compare`, `world.derived` | `player_attack.skill`; `skill` in a derived term | facts exist; api | M |
| 6 | Flee by itself | At the player's turn, below the chosen percent: flee as the Flee press does. No way out, or a status bars it: the turn goes on | `flee.ts`, a reserved player fact | `world.combat.flee_choices`; command `set_flee_below` | a fact; command; api | M |
| 7 | Whole pack | Every member present takes a turn, primary first, then roster order. A miss by any but the primary is not told | `packRound` | `world.combat.pack_strikes: all` | none; api | M |
| 8 | Others fight | Below | `clock_hour` delivery | `world.combat.skirmishes`, `may_die` | none saved; api | M |
| 9 | Another goal | Below | Reactions, `npc.move`, Protect objective | step `end_fight`; `goes_for` on a person | api ×2 | S + M |
| 10 | Queue | Section 4 | Encounter row | `world.combat.queue` | op, command, view field; api | in 3 |

**5, detail.** "A win" is a credited kill, not every blow: long fights would teach more than good ones. The list of foes that give experience is reused, so a foe worth nothing teaches nothing. Farming weak foes is possible exactly as it is for experience; add a limit only if play shows it.

**8, in the player's own fight.** `goes_for: <person>` on a foe: while that person is present and alive the foe strikes them, not the player. Without `may_die: true` on the person, their health stops at 1 and the foe turns on the player.

**8, without the player.** `skirmishes: [{a, b, chance, loser_to, lines}]`. At the hour, if both live, stand in one room and are in no fight, one draw decides; the loser walks to `loser_to`. No rounds, jobs or saved rows. The player reads a line only if present. Death needs `lethal: true` on the skirmish and `may_die` on both, so nobody the story needs dies unless the author says so twice. Cost: one room comparison a declared pair an hour. A long absence is one settlement, so one skirmish.

**9, each goal:**
- *Protect someone:* `goes_for`, plus the Protect objective that exists.
- *Hold until help comes:* content today. A rule on `attack_result` with `after` sets a fact; a second rule on that fact moves the foe away with `npc.move`, and the fight closes. (`npc.move` is refused in a rule with `after`, hence two rules.) Not tried in play.
- *End it by words:* a move with an opposed check (row 14's kind). Success runs `end_fight` and sets the fact that ends the foe's hostility.
- *Surrender* (loka-kgd.80) becomes the same step in a rule; its fear half stays deferred.

**Not built, or smaller:**
- *Full people-against-people rounds* (npc-behaviours slice 17). It needs slices 1, 2 and 6, none built, and a job per pair per round. The skirmish gives what the player can notice.
- *Aim lists for moves.* Turning on a foe already chooses.
- *Bandage in the queue.* It is an immediate press today and stays one. (A spell goes in the queue since 2027-01-01.)
- *Drag to reorder, or taking out one move.* Clear and press again: at most three presses.
- *Repeating the last move by itself.* That is the fight playing itself again.
- *A mark on `attack_result` for a big hit.* Add it when a story rule needs it.
- *Stamina costs in the first numbers.* `costs` works already; I did not measure any.

## 4. Moves, warning, queue

```
target: { kind: "move", at?: "foe", strike?: { attacks, chance, damage } }
attack.big: { warn, attack: <the ordinary attack fields>, narration: { warned, hit, missed } }
```

`strike` works on whatever the hand holds: `attacks` replaces the number of swings, `chance` and `damage` are added. `at: foe` sends `status.apply` to the foe; without it the player gets it. A move is offered only in a fight.

| Move | Showcase values | Made of |
|--|--|--|
| Strong blow | `strike {attacks 1, chance +5, damage +3}`, cooldown 600 | `strike` |
| Guard | status with `resistances {physical 75}`, duration 120; cooldown 600 | existing status |
| Break | `at: foe`, the stun status, duration 120; cooldown 900 | existing status |

Status durations must be shorter than a round. A stunned foe loses its turn, so a big attack it was winding up is lost. A stun by a spell does the same. `immune` on a person already refuses it.

**The warning** uses a chance (`warn`, 35% a round), not "every third round": a fixed beat can be learned once and queued by heart, and reading would stop mattering. `winding` must be saved because the warning must stay true if the player turns on another foe or closes the app.

**Missing it** (showcase boar): 95% to be hit for 8 to 10 of 20 health. Hurt badly, not dead from full health; two unanswered can kill.

### The queue: two ways compared

| | A. Saved on the encounter row | B. The page's own list |
|--|--|--|
| Who feeds the round | The rule takes the first key | The page must send the next move between two commits |
| Engine cost | List on the row, one op, one clear command | Still needs one saved "next move", since the round runs on the clock without the page |
| App closed or slow | Goes on, or reopens as it was | Lost, or a late press misses its round |
| Several rounds in one catch-up | One key each | Only the first round has a move |
| Replay, fight tool, online server | Same answer everywhere | The tool cannot test it; the server needs a second copy |
| Save cost | Up to three short keys, in a row already written every round | None |

**Recommendation: A.** B saves one list and pays for it with a race in every round.

| Question | Rule |
|--|--|
| Length | `world.combat.queue`, 1 to 5; showcase 3. Required when any move exists |
| Add | Press the move (`perform` during a fight). Full: refused, `~` |
| Change, reorder, clear | Command `clear_queue`, then press again |
| Target died | The move goes to the next foe fought; the row stores no target |
| Cost gone or still cooling | Dropped with its reason, ordinary swing that round. A cooling move may be lined up, as it may be ready by its turn |
| Fight ends, flee, fall | The queue goes with the closed encounter |
| App closed | Saved. Rounds that pass while away use it (question 2) |
| Empty | Ordinary swings, as today |

**Comfort, not advantage.** One move a round however it was entered. In the runs, a reader who fills three places and clears on a warning does exactly as well as one who presses each round. That follows from the rule rather than from luck: both get one move a round, and the model assumes every press arrives in time. A queue filled without reading does no better than waiting.

## 5. Measurements

Method: `tmp/combat/model/real.ts` runs the kernel's real rounds. Moves are emulated by swapping attack profiles, or adding the guard status, between rounds. Allies removed. Level 1 with the training sword unless said. Seeds 1 to N. The player's choices and the warnings use a second seeded generator. Rounds include the opening one. With 300 seeds, a percentage is good to about 6 points either way.

**A fault in the fight tool.** With `initiative`, round 1 runs inside Attack. `kernel/ts/play/one_fight.ts` never looks at that decision: a kill there is reported as a timeout, and every fight as one round too short. My driver gives the tool's own win count for the boar (53 of 60).

### Today, a player who waits, seeds 1 to 600

| fight | won % | foe fled % | died % | rounds p10/median/p90 | HP left median (p25) |
|--|--|--|--|--|--|
| boar | 78.0 | 0.0 | 22.0 | 2/3/4 | 4 (3) |
| boar L2 str1 | 93.7 | 0.0 | 6.3 | 2/2/3 | 6 (4) |
| boar L3 str2 | 97.0 | 0.0 | 3.0 | 1/2/3 | 7 (5) |
| boar bare | 0.0 | 0.0 | 100.0 | 3/4/7 | - (-) |
| tilt_boar | 78.0 | 0.0 | 22.0 | 2/3/4 | 4 (3) |
| raider | 100.0 | 0.0 | 0.0 | 1/1/2 | 9 (8) |
| raider bare | 0.0 | 0.0 | 100.0 | 8/10/13 | - (-) |
| goblin alone | 73.0 | 27.0 | 0.0 | 2/2/3 | 8 (8) |
| goblins two | 80.8 | 19.2 | 0.0 | 4/5/6 | 6 (5) |
| tilt goblins two | 80.8 | 19.2 | 0.0 | 4/5/6 | 6 (5) |

### Ready numbers for loka-yv6fu.3 (content only)

| What | Today | Proposed |
|--|--|--|
| `world.combat.interval` | 150 (3 s) | 300 (6 s) |
| Player health | 10 | 20 |
| Unarmed | 2 × 0%, 1 | 2 × 40%, 1, physical (question 3) |
| Training sword | 3 × 60%, 1 to 2 | 2 × 60%, 1 to 3 |
| `world.derived.damage.divisor` | 1 | 2 (each second point of strength counts) |
| Boar, tilt boar | health 8; 2 × 60%, 1 to 3, no damage type | health 13; 2 × 60%, 1 to 3, physical |
| Goblin, tilt goblin | health 6; 2 × 50%, 1 | health 10; 2 × 45%, 1 to 2, physical |
| Pack `flight_below_percent` | 25 | 15 |
| Raider | health 3; 2 × 50%, 1 | health 11; 2 × 55%, 1 to 2, physical |

Checked on an edited copy, compiled and loaded; a player who waits, seeds 1 to 400:

| fight | won % | foe fled % | died % | rounds p10/median/p90 | HP left median (p25) |
|--|--|--|--|--|--|
| boar | 82.3 | 0.0 | 17.8 | 4/5/7 | 8 (5) |
| boar L3 str2 | 97.0 | 0.0 | 3.0 | 3/4/6 | 12 (8) |
| boar bare | 0.5 | 0.0 | 99.5 | 6/8/10 | 3 (1) |
| raider | 99.5 | 0.0 | 0.5 | 3/5/7 | 13 (11) |
| raider bare | 36.3 | 0.0 | 63.8 | 9/12/14 | 3 (2) |
| goblin alone | 71.3 | 28.8 | 0.0 | 3/4/6 | 15 (13) |
| goblins two | 77.3 | 20.5 | 2.3 | 6/9/12 | 10 (7) |

Two goblins take a median of nine rounds: longer than the aim, and it is two foes. The den and cellar goblins were left alone, except that my copy lowered their flight percent too.

### With moves and big attacks, seeds 1 to 300

When this lands the foes change again: boar health 12, 2 × 45%, 1 to 2, big attack 1 × 95%, 8 to 10; raider health 11, 2 × 45%, 1 to 2, big attack 1 × 95%, 6 to 8; `warn` 35 for both.

| Player | Boar: won % | rounds (median) | health left | Raider: won % | rounds | health left |
|--|--|--|--|--|--|--|
| Only waits | 63.0 | 5 | 9 | 86.0 | 5 | 11 |
| Moves at random | 59.0 | 7 | 8 | 77.0 | 7 | 10 |
| Reads every warning | 93.0 | 6 | 12 | 98.0 | 6 | 14 |
| Answers half the warnings | 74.0 | 5 | 11 | 90.3 | 5 | 12 |
| Always the strong blow | 67.7 | 4 | 9 | 85.7 | 4 | 11 |
| Always guard | 40.3 | 8 | 7 | 74.0 | 9 | 9 |
| Always break | 56.7 | 7 | 7 | 81.3 | 7 | 9 |
| Fills the queue, never reads | 63.3 | 8 | 9 | 85.7 | 8 | 11 |
| Fills the queue, clears on a warning | 93.0 | 6 | 12 | 98.0 | 6 | 14 |

"Always" means whenever it is ready. No single move comes near the reader; always guarding is worse than waiting. The strong blow alone is about as good as waiting: its worth is a faster fight.

### Whole packs (a small model, 4000 fights a row, no flight)

| Goblins | Strike | Hit chance | Player | Won % | Rounds | Health left |
|--|--|--|--|--|--|--|
| 2 | one | 45 | waits | 93 | 9 | 9 |
| 2 | all | 45 | waits | 65 | 8 | 6 |
| 2 | all | 30 | waits | 93 | 9 | 9 |
| 3 | all | 45 | waits | 2 | 6 | 2 |
| 3 | all | 30 | waits | 29 | 10 | 4 |
| 3 | all | 30 | strong | 43 | 10 | 5 |
| 3 | all | 30 | guard | 28 | 18 | 4 |
| 5 | all | 30 | waits | 0 | 5 | 3 |

So `pack_strikes: all` needs weaker members: two at 30% match today's danger of two at 45%. Three are beyond a level 1 player alone. The showcase should keep packs of two.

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

Heights are a sketch from the mock of a one-line status row; the designer sets the tokens.

**The four points of today's design round:**
1. *Cards moving.* Flee, the queue and the attack card leave the scroll for the dock. When a second foe joins mid-fight, its card appears above the queue, so only the warning's place and the log give way. The card then stays until the fight ends, barred when no other foe is left.
2. *The four slots.* **The moves fill them:** the first three in the author's order, then the opener. The queue never does. No captions, as the owner chose. Names come from the queue row, which writes out each move as it is pressed, and from the opener's list. An empty ring appears only when the story has fewer than three moves.
3. *Two foes of one name.* "The other goblin" is right for exactly two. For three or more alike: one card, "Attack another goblin", which turns to the next in roster order. No numbers, and no card per foe. The log lines still say "a goblin" for both; that part belongs to loka-v1wne.
4. *44 by 44.* Every press above has its own box: slots 44 with 24 between, cards 48, queue row 44 by the full width.

**The queue row is one button.** It reads as the list, and pressing it clears the list. A button per queued move would shift left as each is used, under the thumb. Answering a warning takes two presses at most: the row, then the move. Empty, it keeps its height and is not pressable.

**The rest:**
- Stand takes Flee's place while the player is down, since Flee needs standing.
- Bandage, spells and further moves are in the opener's list. It opens over the log and moves nothing.
- When the fight closes, Back to World or Let go appears in the warning's place, which was never pressable, so a tap meant for a move cannot leave the page.
- On a 667-high screen the log keeps about 290. At the largest text sizes the dock may pass half the screen: a designer's question.

**Pace.** Six seconds. A round is three to five short lines, about 20 to 40 words; at 200 words a minute, 6 to 12 seconds. So six seconds suits a quick reader only, which is why **"Fights wait for me"** belongs in Settings: after each round the elapsed driver holds the world clock until the player presses "Next round", a fixed row in the dock for that whole fight. The rules see the same rounds. Held time must not be credited afterwards.

**Screen reader.** Order: log, warning, attack card, queue, Flee, slots. One polite announcement a round, the warning last. Buttons keep their identity between rounds, so focus is not lost. A slot is named "Guard", with rounds left while cooling, as now. The queue row: "Lined up: Guard, then Strong blow. Clear." Speech cannot keep up with six seconds, so waiting should be on by default with a screen reader.

## 7. Build

Existing words are kept (`docs/design/builder-words.md`): Hit chance (%), Least damage, Most damage, Attacks per round, Damage type.

| Where | Label | Field |
|--|--|--|
| Action, Target | A move in a fight | `target.kind: move` |
| | Aimed at the foe | `at` |
| | Strikes; Attacks; Hit chance added; Damage added | `strike` |
| Person, Combat | Big attack; Chance of a warning each round (%); Warning; Words when it hits; Words when it misses | `attack.big` |
| | Attacks this person first | `goes_for` |
| | Can die in a fight with others | `may_die` |
| World settings, Fights | Moves the player can line up | `queue` |
| | Every pack member attacks each round | `pack_strikes` |
| | Flee by itself: choices (%) | `flee_choices` |
| | Skill for bare hands | `player_attack.skill` |
| | Fights between others | `skirmishes` |
| Stats, Damage and Hit chance | Per level of a skill | derived term `skill` |
| Step | End the fight | `end_fight` |

**The compiler refuses:** a move without `queue`; a move that neither strikes nor has a step; `at: foe` with neither; a move with a `duration`, a `luck` check or a step outside its list; a status a move applies that lasts a round or longer (it would cover two rounds; a longer ward stays a spell); `big` in a cartridge without moves; missing warning words; `goes_for` a person without health or oneself; a skirmish between people without health, or `lethal` without both `may_die`; `flee_choices` outside 0 to 99 or without 0; `end_fight` outside a move or a rule; `pack_strikes` with a pack over eight, until measured.

**Simulate fights** should show two players side by side, one who waits and one who reads.

## 8. Slices

Each is one PR and carries its schema, compiler, kernel, save check, Build words, spec section and showcase sample.

| # | Slice | Needs | Size | Named test breaks |
|--|--|--|--|--|
| 1 | Showcase numbers; fight tool counts the opening round (loka-yv6fu.3) | none | S | A kill in the opening round is reported as a timeout |
| 2 | The dock, "the other goblin", the closing foot | designer | M | Flee's place changes after a round; a tap as the fight closes leaves the page |
| 3 | Moves and queue in the engine (loka-yv6fu.2, loka-kgd.199, loka-x6t.109.6) | 1 | L | Two moves used in one round; a move and a swing both used; a dropped move charges its cost; the queue lost on reopen; a guard missing when the foe goes first; a cartridge without moves changes bytes |
| 4 | Moves and queue on the page | 2, 3 | M | A press during the round's commit is lost; clear leaves a move |
| 5 | Big attack and break; two players in the fight tool | 3 | M | A big attack without a warning after turning on another foe or reopening; a stunned foe still lands it |
| 6 | Fights wait for me | 2 | M | Held time is credited afterwards; the clock moves while held |
| 7 | Skills that grow by wins (loka-kgd.201) | none | M | A kill by a spell trains the sword; a sword level improves fists |
| 8 | Flee by itself | none | M | It flees where Flee is barred; the player both flees and strikes |
| 9 | Whole pack (loka-kgd.198) | 5 | M | Two big attacks at once; the round faults on draws; a dead player is struck again |
| 10 | `end_fight` and a talking move | 3 | S | The fight ends and the foe attacks again at once |
| 11 | A foe goes for someone; `may_die` | none | M | A protected person dies without `may_die` |
| 12 | Skirmishes (loka-ni2zd.17, smaller) | 11 | M | A long absence runs many; a death without both permissions; time stops when the losing room is gone |

The save-protection work comes before slice 3, as the PM ordered. Slices 1 and 2 touch no save.

## 9. Slice 1: brief

**Goal.** Showcase fights last about four to six rounds, by numbers alone, and the fight tool tells the truth about them.

**Do.**
1. `kernel/ts/play/one_fight.ts`: read the Attack's own decision before the first elapsed round. A death of the foe or the player there is a win or a death at round 1. Count that round when the cartridge has `initiative`; without it, counts stay as they are.
2. `cartridges/toolbox_showcase`: the table in section 5 (`cartridge.json`, `resources.json`, the `training_sword`, `boar`, `tilt_boar`, `raider`, `goblin` and `tilt_goblin` files, and the two pit plans).
3. A round is now twice as long, so statuses last half as many rounds. Look at `warded` (600), `afraid` (600), `stunned` and `hushed` (120), and `bleeding` (a tick every 900). My advice: `warded` 1200, the rest as they are.
4. If the owner agrees that fists can hurt: change the sign (`readable.sign_combat`), `docs/showcase/combat-district.md` and what they say of blows landing nothing. The showcase's words are Claude's.
5. Update the pinned walks: `kernel/ts/test/showcase_combat.test.ts` and whichever other showcase tests and transcripts move.

**Test.** One new: a fixture whose foe always dies in the opening round is a win at round 1, not a timeout. Take the expected value by hand. Red control: remove the new read. No test pins the balance numbers.

**Accept.** `fight.ts --wield training_sword --seeds 300`: boar and raider with a median of four to six rounds; boar won 75 to 90%.

**Not in it.** Moves, the big attack, the den and cellar foes, any schema change.

### Before slice 3 starts, settle in its brief

- `queue` and `winding` are absent when empty, so other cartridges' bytes and fixtures do not change.
- Load refuses a queue over the limit or naming an unknown move, and a `winding` that is not on the roster or has no big attack (`combat/saved.ts`, `shape-save.ts`).
- Lining up returns no log line and emits no `action_completed`; using the move does.
- A move's writes and the round's must fit one proposal, one writer group a target.

## 10. Risks

- **The round's end is a busy moment.** The page commits a round just as the player presses. A stale press must be sent again, not lost: slice 4's first test.
- **The dock takes height.** With large text the log may be too short to read.
- **Balance is measured on two foes, one weapon, level 1.** Better weapons shorten fights again; each needs a run of the tool.
- **Emulated moves.** The real rule may differ slightly in draws, not in kind. Repeat the table in slice 5.
- **More statuses in a fight:** each guard and break adds a status row and an expiry job, two small commits a use.
- **Skirmish draws** use the world's random numbers, so adding one changes later fights in the same save. Fair, but walks with seeds move.

## 11. Questions for the owner

**Answered 2026-12-31: yes to all four** ([record](../decisions/owner-decision-fighting-skills-2026-12-31.md)).

1. **Six seconds a round?** It is three today. The LegendMUD page we hold gives 4.5 (2019). *Recommend six*, with "Fights wait for me" for slower readers.
2. **May a fight stand still?** Both while the reader has asked it to wait, and while the app is closed. Today a fight goes on while the app is closed, up to the away limit, and the player can die unseen. *Recommend yes to both.* It is an exception to the real clock, so it is yours.
3. **Can bare hands hurt?** They were set to never land, as the sign says. *Recommend yes, weakly* (40%, 1 damage): the player still loses to the boar but lasts eight rounds, enough to flee.
4. **May anyone in the prologue die in a fight with others?** *Recommend nobody* until you name them; the default is no.

## 12. Lines to write

In the showcase Claude writes them; in the prologue the owner does.

| Purpose | Lines |
|--|--|
| Each move: name, reason it cannot be used, help, words when used | 4 |
| A move that strikes: hit, miss | 2 more |
| Guard's and break's status: name, begins, ends | 3 each |
| Each foe with a big attack: warning, hit, miss | 3 |
| Flee by itself: fled, found no way | 2 |
| A talking move: words that fail, foe gives in | 2 more |
| Each skirmish: first wins, second wins | 2 |

The three moves come to 20 lines, plus 3 a dangerous foe. Labels of the page and of Build are not story lines.

## 13. Not checked

- No browser, phone or screen reader: the page section is reasoning, today's code and the mock pictures.
- How often a real reader answers in time. The model's reader never misses; the "answers half" row shows what missing costs.
- LegendMUD's own command lag, automatic fleeing and any queue: **unknown**. One public search found only other games. None is claimed here.
- The showcase's own tests were not run against the new numbers; some will need new values.
- The "hold until help comes" rules were read in the spec, not played.
- Movement costs for moves, levels above 1 with moves, and allies in fights with moves.
- The pack table is a model and was not compared with the kernel row by row.
- No time on Hermes for a pack of eight.

## 14. The fighting skill tree

Model: [owner decision](../decisions/owner-decision-fighting-skills-2026-12-31.md). Showcase content, `loka-yv6fu.5`.
A [full set of trees](skill-trees-2026-12-31.md) is proposed around it.

**What exists.** A skill with `growth` counts uses; `prerequisite` reads other skills' levels; a dialogue choice teaches
(`skill.acquire`); `profession` groups the boxes on the Skills page; Build edits all of it. So a tree needs no new engine
part. Two things are missing, both in slice 7:

1. A credited win counts one use of the skill that struck. Bare hands read `player_attack.skill`.
2. The Skills page shows a level but not the way to the next one. The view gains the count and the next threshold, drawn
   as figures like the xp line (`3 / 5`), so no new word is needed.

**The tree** (profession: Fighting). "Level" is the line's own skill; numbers are first guesses for the fight tool.

| Line | Practice | First box | Second box |
|--|--|--|--|
| Blade (taught with the training sword) | a win with a blade; levels at 3, 8 and 15 | Strong blow: Blade 2 | Quick cuts, more swings for less damage: Blade 3 and Strong blow |
| Bare hands | a win without a weapon, or work at the drill post up to level 2 | Break, which stops a big attack: Bare hands 2 or Blade 2 | none until Break has been played |
| Stand | none of its own | Guard: free with the first lesson in either line | Hold firm, a longer guard: Guard, and Blade 3 or Bare hands 3 |

- **Guard is free** because a new player must have one answer to a big attack before any practice.
- **A box without `growth` is a move:** the move's policy asks for its box, nothing else.
- **The post stops teaching at level 2** by its policy, so nobody trains to the top on a post. It exists because bare
  hands lose to the boar.
- **Not built:** a limit on skills, giving a box back, hidden masters, a window of foe strength. Add each when play asks.

**Prologue.** The owner's. Its roster already has the Guarding basic with Staff and Stand
([abilities design, section 11](../game-design/abilities-design-2026-10-23.md#11-the-prologue-aboard-the-forest-ark-added-2026-10-23)).
`loka-yv6fu.4` puts in the boxes with empty lines at one press.

# Skill trees for Loka: the full set, with depth (design, 2026-12-31)

Status: **approved by the owner on 2027-01-01, all nine steps** ([record](../decisions/owner-decision-skill-trees-2027-01-01.md), which answers section 11).
[Combinations and actions](combinations-2027-01-01.md) adds the actions each step also brings. Nothing here is story text. Every tree, box, state, herb and item name is a working name, and every sample line a working
example: Claude [drafts the skill lines, the owner edits them](../decisions/owner-decision-skill-line-drafts-2027-01-01.md). Every number
is a first guess for a cartridge, never an engine constant. Where the lore is silent the text says "lore open".

It replaces the first proposal of the same day (this file's first version, in git), and builds on the
[combat round](../design/combat-round-2026-12-31.md), the two binding records on
[fighting skills](../decisions/owner-decision-fighting-skills-2026-12-31.md) and
[Legend-style combat](../decisions/owner-decision-combat-legend-2026-12-31.md), and the
[abilities design](../game-design/abilities-design-2026-10-23.md).

## 0. Overview (one page)

**The idea in one sentence.** Fourteen trees of things to do, and one small shared vocabulary of twenty states (stunned,
wet, unseen, held ...) and nine properties of places, which almost every box sets, needs, uses up or removes. The trees
give breadth. The vocabulary gives depth: a new box combines with old ones without anybody writing the pair.

**Shape.**

- No classes. Four families, the prologue's four basics grown up: Guarding, Words, Tending, Making.
- Fourteen trees: the thirteen of the first proposal and one new one, the **Scout** (quiet step, ways, doors).
- A tree is a free first lesson, three lines of two or three boxes, and a master. 120 line boxes, 14 first lessons,
  14 masters: 148 in all. The first proposal had 143 in thirteen trees; number-only boxes were cut to make room.
- A line has one practice skill that grows by wins or real use. A box opens when the line is practised enough **and** a
  teacher or quest gives it. Every box is a new thing to do.

| Family | Trees | Lines |
|--|--|--|
| Guarding | Fighter | Blade; Heavy arms; Spear and staff |
| | Guardian | Stand; Shield; Rally |
| | Open hand | Strike; Grip; Breath |
| | Hunter | Bow; Tracking; Snares |
| | Scout (new) | Quiet step; Ways; Doors and devices |
| Words | Elementalist (mage) | Fire; Water; Earth and storm |
| | Singer (voice) | Song; Voice; Tales |
| | Listener (mind) | Sense; Calm; Veil |
| Tending | Healer | Wounds; Cures; Care |
| | Herbalist | Gathering; Draughts; Powders and oils |
| | Provider | Fields; Kitchen; Beasts |
| Making | Smith | Weapons; Armour; Upkeep |
| | Woodworker | Timber; Bows and shafts; Fine work |
| | Weaver | Cloth and cord; Leather; Stitching |

**Depth, as the owner asked.**

- **States.** A fight, a theft, a hunt and a talk all run on the same states. Shock stuns a wet foe. Rain makes a foe
  wet. So does a ford, a thrown bucket, and the Douse word. Nobody planned "rain plus Shock".
- **Time.** A move takes one, two or three rounds. A long move lands hard but can be broken. A stun costs the foe its
  turn and leaves it off balance for one more round: exactly enough to start a two-round move safely, never a
  three-round one without a second helper.
- **The world as a weapon.** Water, dark, height, narrow places, doors, weather, fire, animals and other people's
  quarrels take part. A fight can be prepared for, led somewhere, or avoided.
- **Foes do it too,** and every combination has an answer. Four general limits replace patches (section 2.5).
- **Fourteen combinations are worked through** round by round in section 5. Seven of them were not planned: they fell
  out of the matrix in section 4. That is the test that the vocabulary works.

**Honesty.**

- The engine already has most of the state machinery (statuses on players, foes, things and rooms; reactions between
  two statuses; resistances; blocks; concealment). It lacks eight general mechanics, listed in section 9. The two
  smallest, with the first combat slices, give real emergence.
- **The urgent part is section 1:** the combat design about to be built forbids three things that depth needs. They are
  cheap to leave room for now and dear to change later.
- A normal playthrough would open about 30 to 45 of the 148 boxes. Nobody has played any of this. Section 8 says what
  to cut first; section 10 builds it in nine small steps, each played before the next.
- LegendMUD's "2c" and "3c" spells, flight, the bubbly potion and dispel are **not** in the repository's reference
  notes ([legendmud-system](../reference/legendmud-system.md) records only rounds, "spell lag" and reuse
  timers, with exact rules unknown). I took the PM's reading as the aim and did not treat it as fact.

**Five questions for the owner** are in section 11. The first: may a fight follow the player into the next room?

## 1. Urgent: what the combat round must leave room for

The moves and queue (loka-yv6fu.2, slice 3 of the combat design) are about to be built. Four of its rules block depth.
None needs building now. Each needs only that slice 3 does not close the door.

| # | The design says today | Why depth needs otherwise | Leave room how |
|--|--|--|--|
| 1 | "A status a move applies that lasts a round or longer" is refused by the compiler | A combination is a state set in one round and used in the next. With this rule Break can stop a blow but can never set up a Finishing blow | Keep it as a compiler check that one line removes, not as an assumption in the round or the save. Decide now how a status counts rounds: "active for the foe's next N turns", decided inside the round, not by seconds on a separate job |
| 2 | A move with a `duration` is refused; `winding` holds one foe | Two- and three-round moves for the player are the same thing as a foe's big attack: something begun now that lands later and can be broken | Shape `winding` as a short list of `{who, what, lands_in}` where `who` may be the player. Shape "one key is taken a round" as "one key is taken when the player is not winding up" |
| 3 | A spell word stays an immediate press in a fight, outside the one move a round | Then a caster acts as often as mana allows and time is not a resource. A stun would buy nothing, because a spell never needed the time | Before the page slice (4), let a spell be lined up like a move. Simplest: in a fight, `cast` of a fighting spell enters the queue. Drink, Bandage and Stand stay presses, but at most one such quick thing a round |
| 4 | A move's policy is admitted "by the same function the offer uses"; its steps come from a fixed list | A move must be able to ask about the foe ("is it off balance?"), the player ("am I unseen?") and the room ("is this a ledge?"), and to end a state as well as start one | In a fight, bind the policy's `target` to the foe being fought and `self` to the player, so `status_active` and `has_tag {subject: room}` work unchanged. Put `status.cure` on the move's step list beside `status.apply` |

Three things in the design are **right for depth and should stay exactly so**:

- A queued move that is not admitted is dropped with its reason and the player swings as usual. So a follow-up whose
  state is missing costs nothing but the plan. That is what makes lining up a combination safe to try.
- The move's steps run before initiative. So a two-round move lands before the foe's turn of its second round, and the
  foe gets exactly one turn to break it. The timing in section 2.2 rests on this.
- The warning is a chance, not a beat. A fixed beat could be queued by heart.

One more, smaller: let `attack.big` carry steps (a status on the player), so that a foe's big attack can stun, hold,
wet or frighten. That is "foes can do it too" at no extra mechanism.

## 2. What makes it fun

Seven principles, each with boxes that show it. Sections 3 to 5 carry the detail.

| # | Principle | Shown by |
|--|--|--|
| 1 | **A box is a verb with a second life.** Every fighting box also does something outside a fight, and most peaceful boxes matter in one | Douse puts out a burning friend, a lamp (darkness) and a campfire; it fills a waterskin. Staff's Trip is also "test the ground" for traps. Bandage cord is also a snare |
| 2 | **States, not pairs.** A box never names another box. It names a state | Shock asks for "wet", not for "Douse". So rain, a ford, a bucket and a sweating fever all arm it |
| 3 | **Read, then answer.** The foe warns; the player chooses among answers with different prices | Against a wound-up charge: Guard (safe, no gain), Break (stops it, then off balance), Brace with a spear (hurts it, spear only), step behind a door, or take it and finish a long move |
| 4 | **Time is spent, not only mana.** Long moves are strong and fragile | Aimed shot (2), Frost (2), Lullaby (3), Quake (3), picking a lock while the guard walks back (2) |
| 5 | **The place takes part.** The same fight is different at a ford, on a ledge, in the dark, in a doorway, in rain | Hold the gap in a doorway; Throw on a ledge; Mist in still air but not in wind; Kindle in dry grass |
| 6 | **Learning is from a person, and partly by being hit.** The teacher shows the move on the player in a practice bout. Foes show combinations by using them | The eel-thing that shocks the player in the ford teaches wet-and-shock better than a page. The spear teacher trips the player, then asks what could have answered it |
| 7 | **Small daily uses make the world alive.** Skills change what rooms and people say, every day | A Herbalist sees the herb in the room's own text. A Provider knows tomorrow's weather. A Singer eats free at an inn once a day. A Healer sees how hurt anyone is. A Listener gets one more line in a talk |

What is deliberately **not** here: a box that only raises a number; a recipe nobody uses; a skill that needs another
player; a state only one box touches (section 4.3 lists the ones I found and fixed).

### 2.1 The vocabulary of states

Twenty states of a body. Each can sit on the player, a foe, a companion or a bystander alike. A state is a status in
the engine's sense: it has a length, it is visible on the Conditions line, and one body holds it at most once (a second
application refreshes it, never stacks it).

| Group | State | What it does to its holder | Ends by |
|--|--|--|--|
| Control | **Stunned** | Loses its turn; a wind-up is lost | One round; leaves Off balance, then Steadied |
| | **Off balance** | Takes more from blows; its own blows hit less; cannot begin a wind-up; its blows do not break another's wind-up | One round |
| | **Held** | Cannot move, flee, follow or dodge; stays in whatever the place does (fire, water) | Two or three rounds, or breaking free; leaves Steadied |
| | **Asleep** | Helpless; sees and hears nothing | Any harm, a loud sound, a Shout; leaves Steadied |
| | **Afraid** | A pack member flees; a lone foe hits less and may break off; a player cannot attack | Time, Heartened, Battle cry, Still mind |
| | **Calm** | Not hostile; will not start or go on with a fight; talks more freely | Being harmed, a War song, a Shout |
| | **Hushed** | Cannot speak, cast, sing, shout or call its pack | Time; leaving deep water; Clear a mind |
| Senses | **Unseen** | Foes do not engage it; its first blow is heavier; it may pass, steal or leave | Acting, light, a sharp sense, loud gear, Shout |
| | **Blinded** | Hits less; cannot read a warning; cannot aim a long move; cannot find the Unseen | Time, water on the eyes, light in the dark |
| Posture | **Guarded** | Takes much less | One round (a move) or longer (a ward); ended by Bash, Sunder, Unsaying word |
| | **Winding up** | Busy with a long move; makes no swings | Lands after 2 or 3 rounds, or is broken (section 2.2) |
| | **Aloft** | Out of reach of hand weapons; crosses gaps and water; not touched by ground states | Pinning shot, net, Stunned or Wet (falls: harm and Off balance), Unsaying word |
| | **Steadied** | Cannot be Stunned, Held, put Asleep or made Afraid | Three rounds (first guess). The general brake on control (section 2.5) |
| Body | **Wet** | Lightning hurts more and stuns; fire hurts less and does not catch; cold bites harder; leaves clear tracks | Time, warmth, fire |
| | **Burning** | Harm each round; beasts near it become Afraid; lights the dark; spreads to burnable things | Wet, deep water, rolling (a round), time |
| | **Chilled** | Acts last; long moves take a round more | Warmth, a fire, warm clothes, Break a fever |
| | **Bleeding** | Harm each round; leaves a trail any tracker can follow; the smell draws beasts | Bandage, Stitch, time |
| | **Poisoned** | Harm each round; rest does not heal; cannot be Heartened | Antidote, Draw poison, time |
| | **Oiled** | Fire catches at once and burns harder; on a floor, whoever enters is Off balance | Washing (Wet), burning off |
| Spirit | **Heartened** | Hits better; throws off Afraid; people warm to it in talk | Time, Poisoned, a Hush on the singer |

Nine properties of a place, and six of a thing. These are tags and room states, set by the author or by a box.

| Place | What it does | Who sets it besides the author |
|--|--|--|
| **Deep water** | Needs Swim or a draught; whoever is in it is Wet and Hushed; ends Burning; metal armour drags | Nobody |
| **Shallows** (ford, marsh, rain pool) | Whoever enters is Wet | Douse on the ground; rain |
| **Dark** | Without a light or night-eyes everyone is Blinded; Unseen is easy | Douse on the lamps; night; Mist is a weaker form |
| **Height** (ledge, stair, bridge) | Whoever is thrown, tripped or stunned here falls: harm and Off balance, and is in the room below | Nobody |
| **Narrow** (doorway, tunnel, bridge) | Only one foe can strike; no Sweep; nobody passes the one who holds it | A barricade (Woodworker); Hold the gap |
| **Cold** | Chilled without warm clothes; Wet becomes Held (ice) sooner | Season, weather, night |
| **Open sky** | The weather reaches in: rain wets, wind clears Mist and smoke and carries sound, storm doubles lightning, fog is free Mist | The sky |
| **Dry growth** (grass, thatch, timber) | Burning spreads across the room | Drought; a woodpile |
| **A door** | Splits a pack, stops a follower, muffles sound; can be barred, burnt, picked or broken | Scout's Rig; Sunder; fire |

| Thing | What it does |
|--|--|
| Metal | Carries lightning to the wearer; drags in water; loud |
| Loud | Ends Unseen for its wearer |
| Burnable | Can hold Burning and pass it on |
| Sharp | Its cuts can leave Bleeding |
| Warm, waterproof, windproof | Keep off Chilled, Wet, and the wind's part of cold |
| Holds liquid | Can be thrown, poured or drunk: the carrier of water, oil and draughts |

### 2.2 Time as a resource

One round is six seconds and gives the player **one move**, which replaces the swings, as the combat design says. On top:

| Length | Mark | What it is | Examples |
|--|--|--|--|
| Quick | q | A press that does not cost the round. **At most one quick thing a round** | Drink, throw a flask or powder, Bandage, Taunt, Feel a mood |
| One round | 1 | An ordinary move | Strong blow, Break, Douse, Shock, Hush |
| Two rounds | 2 | Begun this round, lands at the start of the next, before the foe's turn. The foe gets **one** turn to break it | Aimed shot, Frost, Overhead, Stitch, Unsaying word |
| Three rounds | 3 | Lands at the start of the round after next. The foe gets **two** turns to break it | Quake, Lullaby, Ring of fire, Quiet the room |
| Sustained | S | Goes on each round until stopped; the player makes no swings | Songs, Lock, Hold the gap |

**What breaks a long move** (one rule for the player and for a foe's big attack):

1. The mover becomes Stunned, Asleep, Afraid or Off balance. For a spoken art, Hushed as well.
2. The mover loses more than a set share of health in one round (first guess: a fifth). A cartridge number per world.
3. The mover leaves the room.

Ordinary swings from one foe do not reach that share, so a long move against one ordinary foe is safe unless it lands
its warned attack. A whole pack striking does reach it. So against a pack a long move needs a doorway, a ward, a friend
who covers, or a thinner pack first. A warned big attack landing always breaks it: the attack applies Off balance.

**What a stun buys.** Break stuns for the round it is used in. The foe then spends one round Off balance, whose blows
cannot break a wind-up, and after that it is Steadied for three rounds.

| Round | Player | Foe |
|--|--|--|
| 1 | Break | Stunned: no turn; its wound-up charge is lost |
| 2 | Begins a two-round move, or uses a move that needs Off balance | Off balance: strikes, hits less, cannot break the wind-up |
| 3 | The two-round move lands before the foe acts | Steadied: acts normally; cannot be stunned until round 6 |

So a stun buys exactly one of two things: a Finishing blow now, or a safe two-round move. A three-round move does not
fit: its second wind-up round meets a recovered foe. It needs a second helper, such as a Held foe that cannot reach,
a hound that holds, a doorway, or a foe asleep before the fight began.

**The queue** holds up to three keys (showcase). It is how a combination is lined up: Break, Overhead, Strong blow.
The foe's warning arrives as a round's last line, so the player reads it and may clear the queue and answer. A pack
breaks plans in two ways: the primary dies and the next move goes to a foe without the needed state (it is dropped and
becomes a swing), or the summed blows break a wind-up. Both are readable on the page, and neither needs a new rule.

### 2.3 The world as a weapon

| What | How it takes part | Needs |
|--|--|--|
| Water | Shallows wet a foe for Shock and Frost; deep water ends Burning, hushes casters, drags mail | Rooms tagged today; a foe entering them needs "fights that move" |
| Dark | Dousing the lamps blinds everyone without night-eyes; the player with the draught, the Sense line or a hound is not | Today for the player; a blinded foe is new |
| Height | Trip, Throw or a stun on a ledge is a fall | A room property read by a move |
| Narrow | One striker at a time; long moves become safe; nobody follows past | Pack rule reads a room tag |
| Doors | Close one to split a pack, bar one to end a chase, burn or break one to get in | Doors, locks, fire on doors: today |
| Weather and hour | Rain arms lightning and kills fire; wind kills Mist; fog hides; frost chills; night hides | The sky is derived today |
| Fire | Spreads through dry growth; frightens beasts; lights the dark; burns the player's own goods | Fire spread: today |
| Animals | A hound holds and smells out the Unseen; a frightened herd runs; bait pulls one beast from a pack | Companions today; the rest new |
| Other people | A foe led to the guards, a rumour carried to a rival, a quarrel started between two camps | Skirmishes (slice 12) and "fights that move" |
| Carried things | A bucket, a lamp, a flask of oil, a net, a rope, a plank, a pot of smoke, a bag of sneezing dust | Use one thing on another: today |

**Prepared for, led, or avoided.** Prepared: whetted blade, a ward cast at the door, a snare in the next room, lamps
doused, the right draught in the belt. Led: the player retreats one room and the foe follows (new; question 1).
Avoided: Sneak past, Soothe, Lullaby, a bribe of food, a talk, a locked door between.

### 2.4 Foes do it too, and have answers

A foe's means are the same states. A foe has three tools, all authored per person: **what its blows and big attack set**
(a spider: Held, then Poisoned; an eel-thing in a ford: Shock on a Wet player; a shrieker: Hushed; a boar: Off balance),
**what it is immune to**, and **what it does when a state lands** (a bear shakes off Wet; a hound-thing tracks the
Bleeding; a raider leader cries out and ends Afraid in his pack).

| Player's combination | What resists it | What cleanses it | What punishes it |
|--|--|--|--|
| Stun, then finish | Steadied foes; large beasts immune to Stunned | Nothing needed: it is short | A pack: the others strike while the move is spent |
| Wet, then Shock | Water creatures; stone things | A fire-bodied foe dries at once | Standing in the same water: the player is Wet too |
| Oil, then fire | Wet foes; stone; rain | Rolling; water nearby | Dry growth: the room burns, with the player's goods and the herbs |
| Unseen, then strike | Scent (beasts), sharp senses, a lit room | A Shout from a foe ends it | Loud mail; a second foe that was not fooled |
| Sleep, then pass or steal | The hurt, the angry, the Steadied | Noise: another guard, a dropped thing | Being found: standing falls, a "wanted" state |
| Held, then a long move | Spirits and things with no body; the very strong break free in one round | An ally that cuts it loose | Held does not stop its blows in reach |
| Fear on a pack | A leader present; the mindless | The leader's cry | The fled return later, rested |
| Dark | Night creatures; scent | A foe that carries light | The player without night-eyes is as blind |
| Calm, to end a fight | Anything harmed this fight; the starving; the commanded | Harm | The calm ends if the player steals or strikes |
| A long spell behind a friend | A foe that goes for the caster; a Hush | | The friend can die if the author allows it |

### 2.5 Four general limits, instead of patches

| Danger | General limit |
|--|--|
| **Endless control** (stun after stun, sleep after sleep) | **Steadied.** When Stunned, Held, Asleep or Afraid ends, its holder is Steadied and none of the four can land. One rule covers every present and future control box, foes' included |
| **One-round kills** by stacking "takes more" | **One sum, one cap.** Every "takes more" is a weakness on a status, and weaknesses add up to at most double harm. The engine already clamps the sum at that point. A strike's own bonus adds once, not per state |
| **Safe kills** (a foe that cannot reach, burnt behind a door, drowned) | **Nothing is learned from a foe that could not strike back.** The owner's rule already says practice comes from something that fights back. So: no practice and no experience from a fight in which the foe never had a turn that could reach the player. Harm over time already gives no credit in the engine today. Terrain stays a way to survive or pass, not a way to grow |
| **One combination beats everything** | **Every state has foes immune to it, a place that undoes it, and a price.** Section 4 checks that each state has at least two sources and two readers, and names the four that fall short. Each has a natural remover in the world. Cooldowns are per move; a cartridge tunes them with the fight tool before a box ships |

**Found in the PM's review, not yet solved by the four.** Off balance is not under Steadied, and Bash, Trip, Shield bash and
Throw all set it. Taken in turn they could keep a foe off balance for a whole fight: it would never wind up, would hit
less, and would be open to a Finishing blow every second round. So one more limit: **Off balance cannot land in the
round after one ended.** The fight tool must look for this loop in step 3.

Two smaller ones. **No state stacks with itself** (the engine's rule today). **A quick thing is one a round,** so a
belt of draughts is not a second turn.

### 2.6 Discovery

There is no page of combinations. The world gives the hints:

- **The teacher's bout.** A lesson ends with a short practice bout in which the teacher uses the new move on the player,
  together with one state. The spear teacher trips the player on wet stone. The words are the owner's.
- **Foes demonstrate.** The first eel-thing, spider and shrieker are placed where losing is cheap.
- **The state is on the page.** The Conditions line and the foe's observed line name states in plain words. A move
  that is refused says why ("it is not off balance"), which names the missing state.
- **Skills change what the page says.** A Hunter's room text mentions that the boar's hide is wet from the ford.
  A Herbalist's notes on an oil say what it catches. Description variants do this today.
- **Read the quarry** (Hunter) and **Feel a mood** (Listener) are boxes whose whole use is to show a foe's states,
  immunities and habits. They are the in-world manual.
- **The player's own book.** After the player has made something happen once, a line may appear in the journal in
  the owner's words. Never before.
- **Books and talk.** An old hunter's remark, a smith's warning about mail in a storm, a song about a drowned fire.

**A player who never combines anything finishes the story.** Swings, Guard, Break, levels, a draught and a companion
carry the main line: the combat design's own runs use only those. Combinations are for optional fights, for fighting
above one's level, and for avoiding fights. No story gate needs one.

## 3. Every tree in full

**How to read the tables.**

- **R** is the length: q quick, 1, 2 or 3 rounds, S sustained, and "none" for a thing done outside fights or that
  happens by itself.
- **States:** `+` sets, `?` needs, `~` is better with, `x` uses up, `-` removes. A state on the player is marked (self).
- **Eng:** T works today as content; T? I believe so but could not confirm it in the specification; S3, S5, S7, S9, S10, S11, S12 come with that combat slice; N1 to N8 are the new
  general mechanics of section 9. Section 9 cites the proof for each T.
- A teacher's first lesson is free. Later boxes cost a gift or a task, as the owner decided. A paid teacher reaches the
  first box of a line only; the second and third come from a teacher elsewhere or a quest.
- Where each teacher lives is **lore open** unless said. The lore files for crafts, arts, warfare, health and ecology
  are stubs.

### 3.1 Guarding

#### Fighter

For the player who wants to read a fight and hit at the right moment. Three weapons with three tempers: the blade is
quick and bleeds, heavy arms are slow and break things, spear and staff control. Learned in a drill yard, each weapon
from its own teacher. Practice: a credited win with that weapon; the post teaches to level 2 only. First lesson: the
three grips, and Guard for free.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Blade | Strong blow | 1 | One heavier swing in place of the usual ones | ~Off balance | The plain answer when nothing else is ready. Cooldown | S3 |
| | Quick cuts | 1 | Several light cuts | +Bleeding (with a Sharp blade) | Against the unarmoured, and to mark prey that will run. Weak on mail and stone | S3, N4 |
| | Finishing blow | 1 | A blow that only opens on a foe that cannot answer | ?Off balance, Stunned, Held or Asleep; xOff balance | The pay-off of any set-up, from any tree. Without the state it is dropped and becomes a swing | N1, N4 |
| Heavy arms | Bash | 1 | A shove with the haft or head; little harm | +Off balance; -Guarded | To open a guarding foe, or to set up a friend. Slow weapon: the player acts last that round | N1, N4 |
| | Overhead | 2 | Raises the weapon, brings it down next round | ~Held, Stunned (cannot miss) | When the foe is busy or cannot break it. The heaviest single blow in the trees | N2 |
| | Sunder | 1 | Breaks a thing: a shield, a barred door, ice, a barricade, a snare | -Guarded (a shield is gone for the fight); -Held by ice | Outside fights it opens stuck doors and crates, loudly. Wears the weapon fast | N4, N7 |
| Spear and staff | Trip | 1 | Sweeps the legs | +Off balance; on Height: a fall | Cheap set-up that needs no strength. Outside fights the staff tests the ground for traps. Not on the Aloft or four-legged giants | N1, N5 |
| | Brace | 1 | Sets the point against a foe that is winding up | ?foe Winding up; x its wind-up | Answers a charge with harm instead of a stun, and leaves no Steadied. Spear only; useless if nothing is wound up | N4 |
| | Sweep | 1 | A wide swing at every foe in reach, each lightly | none | Against packs of the weak. Refused in a Narrow place | S9 |

Master, **Weapon master:** changing weapon becomes a quick thing, so one fight can use two tempers.

#### Guardian

For the player with companions, or someone to keep alive. It feels like being the wall. Learned from those who keep a
gate or a wall. Practice: a win in which a friend or a protected person stood beside the player and lived, or a win
with a shield on the arm.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Stand | Guard (free) | 1 | Braces; the round's blows glance | +Guarded (self) | The first answer to any warning. Deals nothing | S3 |
| | Hold the gap | S | Stands in a doorway or on a bridge | ?Narrow; while held: one striker, nobody passes or follows | Against packs, and to keep foes off a friend who winds up. Useless in the open | N5 |
| | Set your feet | 1 | Plants and breathes out | -Afraid, -Off balance; +Steadied (self) | Just before a foe that stuns, trips or roars. The player's own answer to control | N1 |
| Shield | Shield bash | 1 | Drives the shield in | +Off balance | A second source of Off balance that keeps a weapon in the other hand. Needs a shield | N1, N4 |
| | Cover | 1 | Steps in front of one friend; takes what was meant for them | ~ a friend Winding up stays unbroken | When a friend casts, sings, stitches or is nearly down. The player takes the harm | N8 |
| Rally | Taunt | q | Calls a foe out | none; the foe goes for the player | To pull a foe off a caster or a hurt friend. Not on the mindless | S11, N8 |
| | Battle cry | 1 | A shout to one's own side | -Afraid, +Heartened (friends); -Asleep (all who hear); -Unseen (self) | After a roar or a Shout from a foe. It is loud: two rooms hear it | T, N3 |
| | Last stand | none | Once between rests, a blow that would fell the player leaves one health | +Steadied (self) | It happens by itself. The box is the knowledge that it is there | N4 |

Master, **Warden of the gate:** Hold the gap works for two rounds in open ground, around one friend.

#### Open hand

For the player who wants no gear, many answers and the inner road. Quick, close, controls well, kills slowly. The draft
lore names mountain fasting and breath refinement as one way of return; whether a mountain house teaches this is
**lore open**. Practice: a win with bare hands; the post teaches to level 2.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Strike | Break | 1 | A short blow to the breath | +Stunned; x foe Winding up | Stops a warned attack cold and opens the two rounds of section 2.2. The foe is Steadied after | S5, N1 |
| | Flurry | 1 | Many light blows | ~Off balance (all land) | The open hand's Finishing blow: weaker, but needs no weapon | S3 |
| | Sealing touch | 1 | Two fingers to the throat | ?Off balance or Held; +Hushed | Against casters, shriekers and pack callers. No harm at all | N4 |
| Grip | Throw | 1 | Uses the foe's weight | +Off balance; the place adds its own: Height a fall, Shallows Wet, fire Burning, an Oiled floor Oiled | Wherever the room has something to throw a foe into. Not on the far heavier | N4, N5 |
| | Lock | S | Holds the foe fast | +Held (foe and self); the foe cannot wind up | When a friend or a hound can strike. Alone it only buys time | N1, N8 |
| | Disarm | 1 | Twists the weapon away | ?Held or Off balance | Against armed people. The foe fights on bare-handed; the weapon lies in the room | N4 |
| Breath | Steady breath | 1 | Three slow breaths | -Afraid (self); stamina back | Between bursts. Outside fights: one room of Deep water crossed on a held breath, without Swim | T, N5 |
| | Light step | none | Walks where others fall | ignores Oiled floors; no fall from Height | Opens thin bridges, ice and ledges as paths. Refused in mail | T? |
| | Still mind | 1 | Goes quiet inside | -Afraid, -Asleep (self); this round harm does not break the player's wind-up | The caster's and singer's friend, learned from the other family | N1, N2 |

Master, **Turned blow:** a warned attack taken while Guarded leaves the attacker Off balance.

#### Hunter

For the patient player: prepare, read, end it from afar. Learned from hunters at the forest's edge. What taking a life
weighs in this world is **lore open** (the themes file speaks of weight). Practice: a win with a bow; a trail followed
to its end; a snare that caught.

A bow today shoots only in the first round. With moves, a bow move is admitted when the foe is Held, Stunned, Aloft or
Asleep, or the player is Unseen. Otherwise the hunter draws a hand weapon.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Bow | Aimed shot | 2 | Draws, holds, looses | ~Held, Asleep, or self Unseen (cannot miss) | The long move of the tree. Refused while Blinded | N2 |
| | Pinning shot | 1 | An arrow through cloak, wing or foot | +Held; -Aloft (it falls) | To stop a runner, ground a bird, or hold a foe for a friend | N1, N4 |
| | Dipped arrows | q | Dips the next arrow | Carries what it was dipped in: fire oil and flame give +Oiled and +Burning, blade oil +Poisoned | One quick thing, then any bow move carries it. A line shaft puts a cord across a gap | N4 |
| Tracking | Read tracks | none | Follows a trail to a lair, a camp or a person | ~Bleeding (a blood trail holds all day), ~Wet ground; rain ends trails | To find a fled foe, a lost animal, a hidden place | T |
| | Read the quarry | q | Watches a foe for a breath | Shows its states, what it is immune to, what its big attack sets | Before committing to a plan. The in-world manual | T, N4 |
| | Strike from hiding | 1 | The first blow, from cover | ?Unseen (self); xUnseen; +Bleeding | Only as the opening, or after Slip away or Mist gives Unseen back | T, N4 |
| Snares | Set a snare | none | Lays a loop in this room or the next | Whoever enters first: +Held | Before a fight that will be led there. It catches friends too. Needs cord or wire | N5 |
| | Lure | none | Bait, or a call | Brings one beast; bait with sleeping powder: +Asleep | To take one from a pack, or bring prey to the snare. Bait comes from the Kitchen | N5 |

Master, **One arrow:** Aimed shot takes one round against the Held or Asleep.

#### Scout (new)

For the explorer who would rather not fight and wants the whole map. Every box opens a place or a way out. Teachers
are **lore open**. Practice: every honest attempt, pass or fail, which the engine counts today.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Quiet step | Sneak | none | Enters a room unnoticed | +Unseen (self); ended by Loud gear, light, scent | To pass, to look first, to open with Strike from hiding | T |
| | Slip away | 1 | Is gone between two blows | ?Dark, Mist, or the foe Blinded, Afraid or Asleep; +Unseen (self) | Ends the fight unless a foe finds the player. The honest way out of a lost fight | N4, S10 |
| | Lift | none | Takes one thing from a person | ?Asleep, Calm, or looking elsewhere | For a key, a letter, a remedy. Caught: standing falls and the player is wanted. Its weight is lore open | T? |
| Ways | Climb | none | Rope and rock | falls harm less | Opens faces and shafts | T |
| | Swim and dive | 1 | Deep water, and under it | +Wet, -Burning (self); Hushed while under | In a fight a dive ends a chase by land. Refused in mail | T, N5 |
| | Find the way | none | Hidden paths, short cuts | none | Daily use: shorter roads, a way round a guard | T |
| Doors and devices | Find and disarm | none | Spots a trap and makes it safe | none | Ruins, cellars, a hunter's old snare | T |
| | Pick a lock | 2 | Works the lock; outside a fight it takes as long, in turns of a guard's walk | a long move: broken by being seen or struck | The noise carries. A guard Asleep or led away makes it safe | T, N2 |
| | Rig | none | Bars or wedges a door; turns a found trap to face the other way | The door stops followers and splits a pack; the trap takes the next to enter | Before a chase or a fight that will come through that door | N5 |

Master, **Ghost:** opening a door or taking a thing no longer ends Unseen.

### 3.2 Words

The draft lore names three tiers of speech: divided mortal speech, a tonal voice older than words, and a conceptless
resonance ([sacred and secret languages](../worldbuilding/08-languages/sacred-and-secret-languages.md)). As a
**proposal only**, the three trees lean on them: the Elementalist commands with words, the Singer moves with tone, the
Listener is quiet. The owner may drop that framing and the boxes stand.

#### Elementalist (the mage)

For the player who thinks two rounds ahead and looks at the room first. Strong, slow and double-edged: fire burns the
caster's own goods, water wets the caster too. The draft lore says the coarse arts can be learned by effort and rote
and leave "heat" or weight behind; the cost beyond mana is the owner's. Practice: a word that lands on a foe that
fights back, or real use.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Fire | Kindle | 1 | Lights a lamp, a campfire, a forge | -Dark; -Chilled (at the fire); +Burning only on the Oiled or dry | Daily use. In a fight it is the spark for oil | T |
| | Fire bolt | 1 | A thrown flame | +Burning ?Oiled or Dry growth; on the Wet it only dries (-Wet) | Straight harm. Poor in rain, dangerous in thatch | T, N3 |
| | Ring of fire | 3 | Draws a burning line across the room | Whoever crosses: +Burning; beasts will not cross (Afraid) | Splits a pack, stops followers, covers a retreat. Needs fuel: Dry growth or poured oil. Rain ends it | N2, N5 |
| Water | Douse | 1 | Throws water from the air or a vessel | +Wet; -Burning; puts out lamps (Dark) | Set-up for Shock and Frost; rescue for the burning. Daily: fills a skin, waters a bed | T, N3 |
| | Frost | 2 | Draws the warmth out | +Chilled; ?Wet or already Chilled gives +Held (ice) instead, xWet | To slow a strong foe, or to fix a wet one for a long move. In Cold places the ice bridges Shallows | N1, N2 |
| | Mist | 2 | Fills the room with fog | The room is Dark-like: all are Blinded a little, Unseen is possible | To break a pack's aim, to leave, to reopen Strike from hiding. Wind and fire clear it | T, N2 |
| Earth and storm | Stone skin | 2 | Hardens the skin | +Guarded (self), for minutes | Cast at the door, before the fight. Heavy: no Sneak, no Swim, Loud | T |
| | Shock | 1 | A crack of lightning | ?Wet gives +Stunned, xWet; more through Metal | The quick stun of the Words family. In water it strikes every Wet body, the caster too | T, N3 |
| | Quake | 3 | Strikes the ground | Every foe on the ground: +Off balance; their wind-ups break | Against packs and big attackers. Not on the Aloft. On Height or under a roof, stones fall on everyone | N2, N4 |

Master, **Two words:** once a fight, a one-round word is a quick thing.

#### Singer (the voice)

For the player who travels with friends and wins in towns. Weak alone in a fight, strong beside others and in talk.
Songs need an instrument, which the Woodworker makes. Teachers are **lore open** (the arts file is a stub). Practice:
a song before listeners; a checked talk.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Song | Heartening song | S | Plays; friends lift their heads | +Heartened, -Afraid (friends) | At an inn: a meal and a bed once a day, and looser tongues. The singer makes no swings | T |
| | Lullaby | 3 | A slow tune | +Asleep (people, unhurt and unwary); +Calm (beasts) | Guards, watchdogs, a frightened child. Never on anything harmed in this fight | N2, T |
| | War song | S | A hard beat | Friends hit harder; foes -Calm; -Unseen (self) | With two or more friends. Worth nothing alone | T, N8 |
| Voice | Hush | 1 | One cutting note | +Hushed (one foe) | Against casters, shriekers, a leader about to call | T, N4 |
| | Shout | 1 | A cry from the chest | +Afraid (beasts and the weak-willed; pack members flee); -Asleep (all near); -Unseen (self) | To break a pack. Two rooms hear it and some come | T? |
| | Unsaying word | 2 | Names a made thing and unmakes it | Ends one art-made state: a ward or Stone skin (-Guarded), Aloft, Mist, Ring of fire, ice (-Held), a curse's hold; breaks a spoken wind-up | The general answer to arts, the foe's and one's own | N2, N4 |
| Tales | Win over | none | A checked line in a talk | ~ the listener Calm, Heartened or fed | For doors that open by goodwill | T |
| | Draw out a secret | none | A line that only a state opens | ? the listener Calm, Afraid, or Asleep and murmuring | Information that saves a fight or opens a place | T |
| | Carry word | none | Tells a guard, a rival or a camp what was seen | none; starts or ends other people's quarrels | To set two dangers on each other, or to clear one's name | T, S12 |

Master, **A name before you:** strangers meet the player Calm or Afraid, by what the player has done.

#### Listener (the mind)

For the quiet player: know, calm, stay unseen. **It does not control minds.** That is an assumption; the owner has not
answered. It is isolated: if control is allowed later, a fourth line (Sway: turn a foe on its pack, command a beast)
is added and nothing else moves. If even Blur counts as control, it is replaced by a second hiding box. Practice:
every honest attempt.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Sense | Feel a mood | q | Attends to one person | Shows their states and intent; the warning is read even while Blinded or in Mist | Daily: one more line in many talks. In a fight: keeps the read when sight is gone | T, N4 |
| | Sense the unseen | 1 | Listens for what hides | -Unseen (one foe); the player is not Blinded by Dark for three rounds | Against ambushers; to fight in doused rooms | T? |
| | Know a lie | none | A false line is marked as false | none | Talks and trades | T |
| Calm | Soothe a beast | 2 | Low voice, open hands | +Calm ?not harmed by the player this fight | Ends the fight. A Calm beast that is then fed may follow | N2, S10 |
| | Quiet the room | 3 | Speaks until the shouting stops | +Calm (people) ?nobody Burning, Afraid or badly hurt | Ends a quarrel or a fight by words | N2, S10 |
| | Clear a mind | 1 | A hand on the brow | -Afraid, -Hushed, -Asleep (self or a friend) | The Words family's cleanse. With a Healer's herb it lifts a curse | T, N3 |
| Veil | Pass unnoticed | none | Walks through people as one of them | +Unseen (self), without cover | Crowds and lit rooms, where Sneak fails. Ends on speaking or acting | T |
| | Blur | 1 | The foe's eye slides off | +Blinded (one foe, towards the player only) | Against one strong striker. Scent is not fooled | N4 |
| | Be forgotten | none | Leaves no memory of a small wrong | -wanted | After a Lift gone wrong. Never after harm | T? |

Master, **Still water:** while the player makes no move in a round, nothing can make them Afraid, Asleep or Hushed.

### 3.3 Tending

#### Healer

For the player who keeps everyone standing. Calm hands under pressure. Learned in an infirmary. Practice: real harm
mended. First lesson, and a daily use: the player sees how hurt anyone is, friend or foe.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Wounds | Bandage | q | Binds a wound | -Bleeding | Always carried. Uses a bandage (Weaver) | T |
| | Stitch | 2 | Closes a wound | The next rest heals much more | After the fight, or during it behind a friend's Cover | N2 |
| | Field care | 1 | Tends a friend in the fight | Heals a friend now | When a companion is the plan. Uses cloth and a draught | N8 |
| Cures | Draw poison | 1 | Cuts and draws | -Poisoned; +Bleeding (a little) | When there is no antidote. Needs a knife | T |
| | Break a fever | none | Warmth and a bitter tea | -Chilled; ends sickness | After cold water or a night outside | T |
| | Lift a curse | none | A rare herb and a quiet hour | Ends a curse's hold | With Clear a mind it is sure; alone it is a checked attempt | T |
| Care | Watch over | none | Keeps watch at camp | Rest heals more; nobody starts Asleep in a night attack | On the road with friends | T, N8 |
| | Pull from the brink | 1 | Reaches a friend who has just fallen | The friend stands at one health, Steadied | Once between rests. Never the dead | N8 |

Master, **Physician:** Stitch takes one round.

#### Herbalist

For the gatherer, and the fighter's quiet partner: the Herbalist carries states in bottles. Learned from a gardener;
the rare herbs from someone who lives apart. Every herb, its place and its hour are **lore open** (the ecology files
are stubs). Practice: a real harvest, a real brew.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Gathering | Know herbs | none | Herbs appear in a room's own text | none | Daily. The plant gives a set number until it regrows | T |
| | Careful harvest | none | Takes more and leaves the plant alive | none | For plants that would otherwise be used up | T |
| | Rare herbs | none | Finds what shows only by season, hour, moon or weather | none | The reason to be out at night, in rain, in winter | T |
| Draughts | Restoring draughts | q | Drinks | Health or stamina back over a short time | The belt's staple. The same draught never stacks | T |
| | Changing draughts | q | Drinks | Night-eye (not Blinded by Dark); diver's (breathes and speaks in Deep water); clear-mind (-Afraid, no Asleep); warming (-Chilled) | Before a place or a plan. Each lasts minutes, not a fight's length twice | T |
| | Blended draught | q | Two effects in one bottle | Two of the above, and a price: Poisoned or Chilled for a time | When one quick thing a round is the limit | T, N7 |
| Powders and oils | Salves and antidote | q | Rubs in, or swallows | -Poisoned; -Burning; a warm salve -Chilled | The cleanses that need no Healer | T |
| | Powders | q | Throws a pinch or a pot | Sleeping (+Asleep ?Calm or unwary); blinding (+Blinded); sneezing (-Unseen, whole room); smoke pot (Mist) | Each is a state in the hand. Wind scatters them; the player breathes them too in a Narrow place | N4 |
| | Oils | q | Throws a flask, or coats a blade | Fire oil: +Oiled (a foe or a floor). Blade oil: the weapon's next hits +Poisoned. Slick oil: a floor that trips | Set-up for Kindle, Fire bolt, Dipped arrows, Trip | N4 |

Master, **Field still:** brews at a campfire, in small batches.

#### Provider

For the homesteader, the Pioneer of the [player fantasy](../worldbuilding/00-foundations/player-fantasy.md).
Slow and seasonal; everything made is used by another tree. Learned on a farm. Practice: real work.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Fields | Sow and tend | none | Sows in season, waters, reaps | none | Food and fibre. The plot's size is the limit | T |
| | Herb bed | none | Grows common herbs at home | none | A steady, small supply. Rare herbs never grow in a bed | T |
| | Read the sky | none | Knows tomorrow's weather and tide | none | Daily. Plans the storm fight, the fog, the frost harvest | T? |
| Kitchen | Cook | none | A meal | Fed: rest heals more | Daily | T |
| | Preserve | none | Food that keeps; bait | none | For the road, and for Lure and Soothe | T |
| | Feast | none | A table for companions or guests | Companions +Heartened for a day; guests are Calm | Before a hard day; before a hard talk. Spends much food | T |
| Beasts | Fish | none | Line or net | none | Food and bait; some fish only bite in rain | T |
| | Keep animals | none | Hens, goats, sheep | none | Eggs, milk, wool, and hides at the end | T |
| | A beast that follows | none | A hound walks with the player | On "hold": +Held (one foe). It smells out the Unseen and follows blood | The solo player's second body. It can be hurt and must be fed | T, N8 |

Master, **The full table:** a feast's Calm and Heartened last through the next day.

### 3.4 Making

Section 7 lays out materials, recipes, quality and upkeep. The boxes here are what the maker can newly do.

#### Smith

For the fighter's other half. Fire, patience, and a named thing at the end. A paid forge master teaches the first box
of each line; the rest comes from commissions and a master found elsewhere. Practice: a real piece made.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Weapons | Knives and tools | none | Knife, sickle, needles, awl, picks, snare wire, arrowheads | Things are Sharp | The tools seven other trees need | T |
| | War gear | none | Sword, axe, maul, spearhead | Sharp or heavy | The three Fighter lines | T |
| | A named blade | none | One piece with one property, chosen at the quench | Keen: its cuts bleed surer. Heavy: its Off balance lasts. Quiet: not Loud | One per long while; needs fine metal and a good band | N7 |
| Armour | Plates and caps | none | Buckler, helmet, plates | Metal, Loud | Cheap protection with known prices | T, N7 |
| | Mail | none | A mail coat | Much less harm. Metal: lightning carries, Deep water drags. Loud | A real trade, not a plain upgrade | N7, N4 |
| Upkeep | Whet | none | Whets an edge before a fight | For one fight the blade is Sharp (its cuts can bleed) | Daily habit. Needs a whetstone, which wears | N7 |
| | Mend | none | Mends one's own gear at a forge, or roughly with a field kit | none | So that a long road does not end at a broken sword | N7 |
| | Salvage and reforge | none | Breaks worn gear into metal; works a piece up one band | none | The sink and the source of metal | N7 |

Master, **Maker's mark:** named pieces for companions and for commissions.

#### Woodworker

For the builder, who changes the map. Learned from a carpenter. Practice: real work, as the showcase does today.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Timber | Fell and split | none | Logs and boards | Burnable | The start of everything wooden | T |
| | Joinery | none | Handles, crates, a plank, a ladder | none | A carried plank crosses one gap; a ladder one wall | T |
| | Build | none | A hut, a mended bridge, a barricade | A barricade makes a doorway Narrow, or bars it | Before a fight at home; to open a road for good | T, N5 |
| Bows and shafts | Staff and arrows | none | A staff, plain arrows | none | The Hunter's and the staff fighter's supply | T |
| | Bow | none | A bow | none | The Hunter's tool | T |
| | Special shafts | none | Whistling, line and fire shafts | Whistling: a sound two rooms off. Line: a cord across a gap. Fire: holds oil and flame | Distraction, crossing, burning | T, N4 |
| Fine work | Carve | none | Gifts and tokens | none | A gift moves a person's standing | T |
| | Instruments | none | Flute, drum, lute | none | Each carries one kind of song | T |

Master, **Raised by one hand:** a second room on the hut, and furniture that gives a better rest.

#### Weaver

For the one who dresses everybody for the weather, the dark and the town. Practice: real work.

| Line | Box | R | The player does and sees | States | Choose it when; cost or limit | Eng |
|--|--|--|--|--|--|--|
| Cloth and cord | Cord, rope, bandage | none | Spins and twists | none | Rope for Climb, cord for snares and line shafts, bandage for the Healer | T |
| | Weather clothes | none | Warm, waterproof and windproof clothes | Keep off Chilled and Wet | Winter, rain, the high road | T |
| | Net | q | A weighted net, thrown | +Held; -Aloft | The Held that needs no skill at arms. One throw, then it must be gathered | N4 |
| Leather | Cure a hide | none | Hide to leather | none | Needs bark and time | T |
| | Leather armour | none | Jerkin, bracers, boots | Less harm; not Metal, not Loud | The Scout's, Hunter's and caster's armour | N7 |
| | Packs and skins | none | Pack, quiver, waterskin, flask belt | none | Carry more; the skin is the Douse of those without words | T |
| Stitching | Mend | none | Mends clothes, straps and leather | none | Upkeep on the road | N7 |
| | Dye and dress | none | A grey hooded cloak; a house's colours; festival dress | The cloak: Unseen holds in poor light. Colours: taken for one of them. Festival dress: people warm to the wearer | Three ways of being seen differently | T |

Master, **The whole cloth:** clothes that are warm, dry and quiet at once.

## 4. The matrix

### 4.1 States against boxes

Built from the tables of section 3 after they were written. Masters are in brackets.

| State | Set by boxes | Set by the world or a thing | Needed or read by | Removed or used up by |
|--|--|--|--|--|
| Stunned | Break; Shock on the Wet | A foe's big attack; a fall | Finishing blow, Overhead, every bow move; breaks any wind-up | Time only; then Off balance, then Steadied |
| Off balance | Bash, Trip, Shield bash, Throw, Quake, [Turned blow] | After Stunned; a slick floor; a fall; a warned attack landing | Strong blow, Finishing blow, Flurry, Sealing touch, Disarm | Set your feet; Finishing blow uses it up |
| Held | Pinning shot, Lock, Frost on the Wet, Net, Set a snare, the hound | Mail in Deep water; a spider's web | Finishing blow, Overhead, Aimed shot, Sealing touch, Disarm, every bow move, [One arrow] | Sunder and Unsaying word (ice); fire (net, web); strength |
| Asleep | Lullaby, sleeping powder, baited Lure | Night, by a person's own hours | Finishing blow, Aimed shot, Lift, Draw out a secret, Pick a lock, Slip away | Battle cry, Shout, Clear a mind, Still mind, any harm, noise |
| Afraid | Shout, Ring of fire (beasts), [A name before you] | Fire near beasts; a foe's roar | Slip away, Draw out a secret; pack members flee; blocks Quiet the room | Battle cry, Heartening song, Set your feet, Steady breath, Still mind, Clear a mind, clear-mind draught |
| Calm | Soothe a beast, Quiet the room, Lullaby (beasts), Feast, [A name before you] | Food offered; a safe hearth | Win over, Draw out a secret, Lift, sleeping powder, A beast that follows | War song, Shout, any harm |
| Hushed | Hush, Sealing touch | Deep water; a shrieker | Stops every spoken art and a pack's call; breaks a spoken wind-up | Clear a mind, diver's draught (in water), time |
| Unseen | Sneak, Slip away, Pass unnoticed | Dark, Mist, the grey cloak (help it hold) | Strike from hiding, Aimed shot, every bow move, Lift, Pick a lock | Battle cry, Shout, War song, Sense the unseen, sneezing dust, Kindle, Loud gear, a hound |
| Blinded | Blur, blinding dust, Mist, Douse on the lamps | Dark; smoke | Slip away; blocks Aimed shot and the reading of a warning | Night-eye draught, Sense the unseen, Feel a mood (the warning only), Kindle, wind |
| Guarded | Guard, Stone skin | A foe's own guard; a ward | [Turned blow]; keeps a wind-up whole under blows | Bash, Sunder, Unsaying word |
| Winding up | Every move of two or three rounds | A foe's big attack | Brace | Break, Quake, Hush and Unsaying word (spoken), Lock (prevents); protected by Cover, Hold the gap, Still mind |
| Aloft | **no box** | Birds and some foes | Blocks Trip, Quake, Sweep and hand weapons; admits bow moves | Pinning shot, Net, Unsaying word, Stunned, Wet |
| Steadied | Set your feet, Last stand, Pull from the brink | The end of Stunned, Held, Asleep, Afraid | Refuses those four | Time only |
| Wet | Douse, Swim and dive, Throw (in Shallows) | Rain, Shallows, a bucket or skin | Shock, Frost; Fire bolt only dries it | Fire bolt, a fire's warmth, time |
| Burning | Fire bolt, Kindle (on the Oiled), Ring of fire, Dipped arrows, Throw (into fire), fire shafts | A torch, a hearth, Dry growth | Makes beasts Afraid; lights the Dark; blocks Quiet the room | Douse, Swim and dive, burn salve, rain, Deep water |
| Chilled | Frost, Blended draught (its price) | Cold places, cold water, a night outside | Frost (a second one holds as ice) | Kindle, warming draught, warm salve, Break a fever; weather clothes prevent it |
| Bleeding | Quick cuts, Strike from hiding, Draw poison, a whetted or keen blade | Bites and claws | Read tracks, the hound, beasts that smell it | Bandage, Stitch, time |
| Poisoned | Blade oil, Dipped arrows, Blended draught (its price) | Spiders, snakes, bad water | **no box** (it stops rest and Heartened) | Antidote, Draw poison, time |
| Oiled | Fire oil, slick oil, Dipped arrows | A spilt lamp | Kindle, Fire bolt, Ring of fire (as fuel), Trip and Throw (a slick floor); Light step ignores it | Douse, burning off |
| Heartened | Heartening song, War song, Battle cry, Feast | A good rest | Win over; throws off Afraid | Poisoned; time |

### 4.2 Places against boxes

| Place | Boxes that use it | Boxes that make or unmake it |
|--|--|--|
| Deep water | Swim and dive, Steady breath, diver's draught; drags Mail; ends Burning; Hushes | none |
| Shallows | Throw, Shock, Frost (ice bridge) | Douse; rain |
| Dark | Sneak, Slip away, Sense the unseen, night-eye draught | Douse (lamps out), Kindle (lit again), Mist (a weaker form) |
| Height | Trip, Throw, Quake, Climb, Light step | none |
| Narrow | Hold the gap; refuses Sweep; thickens powders | Build (barricade), [Warden of the gate] |
| Cold | Frost, weather clothes, warming draught, Break a fever | Season, hour |
| Open sky | Read the sky, Rare herbs, Shock (storm), Mist and powders (wind), Fire bolt (rain), Read tracks (rain) | none |
| Dry growth | Kindle, Fire bolt, Ring of fire | Fell and split (a woodpile); drought |
| A door | Hold the gap, Pick a lock, Rig, Sunder | Rig (bars), Sunder and fire (open), Build (bars) |

### 4.3 Dead depth: found, then fixed or cut

The rule: a state that only one box sets, or that only one box reads, adds a name and no depth.

| Found | What I did |
|--|--|
| **Aloft** has no player source. Four boxes remove it; none sets it | Kept as a state of foes, because grounding a flier is a good fight. The owner's example of making a foe fly needs a source: question 3 |
| **Poisoned** is read by no box | Kept, because players expect spiders and antidotes, and because it is the one harm that rest does not cure. It is the first state to cut if the list must shrink |
| **Chilled** was read by nothing | Frost now reads it (a second Frost holds as ice). Still the thinnest of the body states |
| **Guarded** is read by one master | Left: its real reader is the rule that heavy harm breaks a wind-up |
| "Opened" armour (Sunder set it, only blows read it) | Cut. Sunder removes Guarded instead, and breaks things in the world |
| "Confused" (the first proposal's Confuse; one setter, no reader) | Cut. Blur sets Blinded, which four other sources share |
| "Pinned", "Frozen", "Snared", "Gripped" | One state: Held. Six sources |
| "Inspired", "Hearty", "Rallied" | One state: Heartened. Four sources |
| "Taunted" | Not a state: it is the foe's choice of whom to strike |
| **Height** and **Deep water** cannot be made by the player | Left. A place the player cannot conjure is a reason to lead a fight somewhere |

## 5. Fourteen combinations, round by round

"Planned" means I designed the boxes with it in mind. "Fell out" means I found it by reading the matrix rows
afterwards. The second kind is the test. It is a weak test, since one author did both; play is the real one.

**1. Stun, then the finishing blow** (the owner's "stun, then backstab"). Open hand and Fighter. Planned.

| Round | Player | Foe |
|--|--|--|
| 1 | Break | Stunned: no turn; its warned charge is lost |
| 2 | Finishing blow: admitted, because the foe is Off balance | Strikes, hits less |
| 3 | Swings | Steadied until round 6 |

Answer: a pack, whose other members strike through rounds 1 and 2. With Sneak first, Strike from hiding replaces
round 1 and the foe starts Bleeding: that is the backstab in this game's terms.

**2. Rain and the word.** Elementalist and Fighter. Uses the place. Fell out.
The day before, Read the sky said storm. The boar is Wet from the rain; so is the player.

| Round | Player | Foe |
|--|--|--|
| 1 | Shock: the Wet boar is Stunned; its Wet is used up | No turn |
| 2 | Overhead begins | Off balance; its blow cannot break the wind-up. The rain wets it again |
| 3 | Overhead lands | Steadied: a second Shock would hurt but not stun |

Answer: the player is Wet too. A foe with lightning does this to the player, and mail makes it worse.

**3. Ice and the arrow.** Elementalist and Hunter. Fell out.

| Round | Player | Foe |
|--|--|--|
| 1 | Douse: Wet | Strikes |
| 2 | Frost begins | Strikes; one turn to break it |
| 3 | Frost lands: Wet becomes Held (ice). Aimed shot begins | Strikes if the player is in reach |
| 4 | Aimed shot lands and cannot miss | Breaks free at the round's end; Steadied |

Four rounds for one sure heavy shot: fair against one strong foe, poor against a pack. Answer: the very strong break
ice in one round; a fire-bodied foe never freezes.

**4. Oil, spark, door.** Herbalist, Elementalist and Scout. Uses the place. Planned.
Three rat-things in a storeroom; the player stands in the doorway.

| Round | Player | Foes |
|--|--|--|
| 1 | Quick: fire oil on the floor. Move: Kindle. The floor burns | The first across is Burning; the others, beasts, are Afraid and will not cross |
| 2 | Steps out; Rig bars the door | Burn, or flee by another way |

Price: everything in the storeroom burns. No practice and no experience, by the third limit: they never could strike.
In Dry growth the fire comes through the door after the player.

**5. The doused hall.** Elementalist and Herbalist. Uses the place. Fell out.
Before entering: a night-eye draught.

| Round | Player | Foes |
|--|--|--|
| 1 | Douse on the lamps: the hall is Dark | Blinded: hit less, cannot aim a long move |
| 2 onward | Fights seeing; or, with the Scout's box, Slip away is now admitted | One fetches a torch if the author gave them one |

Answer: night creatures and anything that hunts by scent. Without the draught the player is as blind.

**6. The sleeping gate** (a theft and a lock, no fight). Singer and Scout. Planned.

| Turn | Player | The guard |
|--|--|--|
| 1 to 3 | Unseen by Sneak; Lullaby from the shadow | Unhurt and unwary: Asleep when it lands |
| 4, 5 | Pick a lock; the noise carries | Hears nothing |
| 6 | Through; or Lift the key and leave the lock whole | Wakes Steadied: a second Lullaby will not take |

Answer: the second guard's round, which is on his own hours; mail, which is Loud; a dog, which smells.

**7. The fed witness** (a talk). Provider, Singer and Listener. Fell out.
The player shares a meal with a frightened carter. Fed and at a hearth, the carter is Calm. Feel a mood shows the
fear under it. Win over is easier on the Calm; Draw out a secret opens because the carter was Afraid and is now
Calm. What he tells saves a fight at the ford. Nothing here is new engine work: a state that shifts a person's
attribute already shifts a checked talk.

**8. The blood trail** (a hunt). Smith, Fighter and Hunter. Fell out.
The blade was whetted that morning. Quick cuts leave the raider Bleeding. He flees. Read tracks follows blood all
day, even at a low level, to a camp the player had not found. Answer: rain washes the trail. The same rule cuts both
ways: a Bleeding player is followed by beasts until Bandaged.

**9. The bird and the net.** Weaver and Fighter. Fell out.

| Round | Player | Foe |
|--|--|--|
| 1 | Quick: the Net. Move: Strong blow | Was Aloft and out of reach; now Held, fallen, Off balance |
| 2 | Finishing blow | Tears the net if strong |

The same fall comes from Pinning shot, from Douse (wet wings) and from Unsaying word on a thing held up by an art.

**10. The owner's example: unseen, make the foe fly, lead it over water, dispel it, drink to breathe.**
What this design has: Unseen (three boxes), Deep water, Unsaying word to end Aloft, the diver's draught.
What it lacks: **a way to put Aloft on a foe** (no box; lore open), and **a foe that follows** (N5).
The nearest version with the boxes above, once fights can move:

| Round | Player | Foe (a raider in mail) |
|--|--|--|
| before | Drinks the diver's draught; starts the fight on the bank | |
| 1 | Retreats into the ford | Follows: Wet; in the deep part his mail drags him: Held |
| 2 | Shock | Stunned. The player, Wet too, is hurt by the same crack but does not drown or go Hushed, by the draught |
| 3 | Finishing blow | Off balance, Held, in water |

Answer: an unarmoured foe swims; a wise one does not follow; and the third limit watches: he must have been able to
strike, or nothing is learned.

**11. The doorway.** Guardian (or a hireling) and Elementalist. Uses the place. Planned.
Five goblin-things. The hireling is told to guard; the player steps back through the door.

| Round | Player | Hireling | Pack |
|--|--|--|--|
| 1 | Quake begins | Holds the gap | One strikes the hireling; none reaches the player |
| 2 | Winding up | Holds | One strikes |
| 3 | Winding up | Holds, hurt | One strikes |
| 4 | Quake lands | | All Off balance; their leader's wound-up blow is lost |
| 5 | Fire bolt on the leader | Strikes a tripped foe | Hit less |

Without the doorway all five strike, the summed harm passes the share, and Quake breaks in round 1.

**12. The quenched blade** (a craft). Smith, Elementalist and Provider. Planned.
Read the sky promises a frost night. The smith forges that evening, holds the heat with Kindle instead of a second
load of charcoal, and quenches in the trough at the coldest hour: the property is Keen. The same blade quenched in
the Herbalist's oil comes out Quiet. Needs "gear that matters" (N7).

**13. Fear at the fire.** Healer, Elementalist and Singer. Uses the place. Fell out.
A night camp; Watch over means nobody starts Asleep. Wolf-things circle: the burning campfire already makes them
uneasy. The player Kindles a second brand (light, fire near beasts), then Shouts: pack members flee, the leader stays
and fights alone. Answer: they come back later, rested and Steadied; rain puts the fire out.

**14. Two camps** (other people's quarrel; no fight). Scout and Singer. Planned.
Sneak into the raiders' camp at the hour they sleep; Lift the stolen seal. Carry word to the toll-keepers, with the
seal as proof. The two sides fight each other (slice 12); the pass stands empty for a day. Answer: a liar's name
travels too; whoever loses remembers who carried the word.

**Count.** Thirteen of fourteen cross two families. Seven use the place. Five are outside fights (6, 7, 8, 12, 14).
Six were planned (1, 4, 6, 11, 12, 14), seven fell out (2, 3, 5, 7, 8, 9, 13), and one is the owner's (10).

## 6. How the trees work together

### 6.1 From raw material to worn-out gear

Every chain ends in something eaten, drunk, thrown, burnt, torn or worn out. Nothing piles up for ever.

| Raw | Gathered by | Made by | Into | Used by | Ends as |
|--|--|--|--|--|--|
| Metal (source lore open) | see 7.1 | Smith | Blades, mail, tools, arrowheads, wire | Fighter, Guardian, Hunter, Scout, every maker | Worn by blows; whetted, mended, at last salvaged for about half the metal |
| Timber | Woodworker | Woodworker | Hafts, bows, arrows, planks, ladders, huts, barricades, instruments, charcoal | Fighter, Hunter, Singer, Smith, Scout | Arrows spent, planks left behind, barricades burnt, charcoal burnt |
| Flax-like fibre, wool | Provider | Weaver | Cord, rope, nets, bandages, clothes | Healer, Hunter, Scout, everyone in winter | Bandages spent, nets torn, clothes worn |
| Hides | Hunter, Provider | Weaver | Leather armour, packs, skins, quivers | Scout, Hunter, casters | Worn, mended, cut up for straps |
| Herbs | Herbalist | Herbalist | Draughts, salves, powders, oils | Everyone; Healer most | Drunk, thrown, burnt. The vessel comes back |
| Grain, fish, meat, eggs | Provider, Hunter | Provider | Meals, rations, bait, feasts | Everyone; Hunter and Listener for bait | Eaten, or spoilt if kept too long |

A player with no maker's tree buys all of it from people, within their shelves' limits. A maker who does not fight
sells to them and takes their orders, within the limits of 7.7.

### 6.2 Foes and situations that reward each tree

| Tree | Rewarded by | Punished when relied on alone |
|--|--|--|
| Fighter | One strong foe with a readable big attack | Packs (Blade), the Aloft, the heavily armoured (Blade) |
| Guardian | Packs at a doorway; anyone worth protecting | Open ground alone: it kills nothing |
| Open hand | Casters, armed people, ledges and fords | Large beasts: immune to Throw and Lock |
| Hunter | Runners, fliers, beasts with dens, prepared ground | A foe met suddenly at arm's length |
| Scout | Ruins, locked places, watched places, lost fights | Anything that must be killed |
| Elementalist | Packs, the armoured, fights the player chose the place for | A Hush; rain (Fire) or drought (Water); a fight that starts at once |
| Singer | Friends; towns; beasts; foes' arts | Alone against one strong foe |
| Listener | Ambushers, liars, frightened people, beasts | The mindless and the commanded |
| Healer | Long roads, companions, poison and cold | It ends no fight |
| Herbalist | Every plan that needs a state the player cannot speak or strike into being | Wind; an empty belt |
| Provider | Long journeys, winter, talks at a table | It does nothing inside a fight but feed the hound |
| Smith | Long roads with no forge; armoured foes (the right tool) | A story with few fights |
| Woodworker | Gaps, rivers, a home under threat | Fire |
| Weaver | Cold, rain, dark, towns | Little to do once everyone is dressed |

### 6.3 Four characters a player might become

Boxes in a line open in order. The first ten, in the order a player would likely take them.

**The Gatekeeper** (Guardian, Fighter, Healer). Stands in front. Signature: Shield bash, then Finishing blow, in a
doorway, with a hireling behind.
1 Guard. 2 Strong blow. 3 Bandage. 4 Shield bash. 5 Quick cuts. 6 Finishing blow. 7 Taunt. 8 Hold the gap.
9 Cover. 10 Set your feet.

**The Storm-reader** (Elementalist, Herbalist, a little Open hand). Chooses the place and the weather. Signature:
Douse, Frost, then a long word on a frozen foe.
1 Kindle. 2 Douse. 3 Know herbs. 4 Shock. 5 Restoring draughts. 6 Frost. 7 Fire bolt. 8 Steady breath.
9 Changing draughts. 10 Stone skin.

**The Quiet Road** (Scout, Singer, Listener). Finishes most quests without a fight. Signature: the sleeping gate.
1 Sneak. 2 Feel a mood. 3 Heartening song. 4 Climb. 5 Win over. 6 Find and disarm. 7 Lullaby. 8 Pick a lock.
9 Slip away. 10 Draw out a secret.

**The Homesteader** (Provider, Hunter, Weaver). Lives off the land with a hound. Signature: bait, snare, one arrow.
1 Sow and tend. 2 Cook. 3 Fish. 4 Read tracks. 5 Cord, rope, bandage. 6 Aimed shot. 7 Keep animals. 8 Set a snare.
9 Preserve. 10 A beast that follows.

## 7. Crafting in full

Every material, herb and recipe name below is a working example. The lore files for ecology, crafts and the economy
are stubs, so **what grows where, and where metal comes from, is lore open.**

### 7.1 Materials and where they come from

| Material | Source | Limit |
|--|--|--|
| Metal | **Lore open:** ore from the ground, or metal from the wreck of the ark. The design works with either | A finite stock per place. If it is the wreck, it never refills, and Salvage is the only lasting source |
| Charcoal | Timber, burnt in a pit (Woodworker) | Timber |
| Timber | Standing trees | A stock per stand, regrown by season. What felling living wood weighs in this world is lore open |
| Fibre | A field crop (Provider) | Plot size, one season a crop |
| Wool, eggs, milk | Kept animals | The herd's size; animals must be fed |
| Hides, sinew, bone | Hunted beasts; a herd animal at its end | What the hunt gives; beasts return slowly |
| Bark for tanning | Felled trees | Timber |
| Oil | Pressed seed (Fields) or rendered fat (Kitchen) | The harvest |
| Salt | Tide pools at low tide | The tide, which the engine derives today |
| Vessels, whetstones, needles of bone | Bought from people | Coin, and the seller's shelf |
| Ash | A spent fire | The showcase gathers it today as a spell's second cost |
| Herbs | The wild; a herb bed for the common ones | Below |

### 7.2 Herbs by place, season and hour

Eight working examples, one for each way the world can gate a plant. Each is used by a recipe in 7.4.

| Herb (working name) | Place | Season | Hour or sky | Needs | Used for |
|--|--|--|--|--|--|
| Wound-leaf | Meadow edges | Spring to autumn | Any | Know herbs | Restoring draughts, salves |
| Ford-reed | Shallows | Summer | Any; strongest after rain | Know herbs | Diver's draught |
| Night-flower | Forest shade | Summer | Open only at night | Rare herbs | Night-eye draught |
| Frost-berry | Hedges | After the first frost | Dawn | Rare herbs | Warming draught, warm salve |
| Sleep-root | Dark, damp ground | Autumn | Dug under a dark moon | Rare herbs, a sickle | Sleeping powder |
| Cliff-thyme | Ledges | Summer | Any | Climb | Clear-mind draught |
| Deep-weed | Under Deep water | All year | Any | Swim and dive | Antidote |
| Ash-moss | Ground that burnt a season ago | The season after | Any | Know herbs | Blinding and sneezing dust |

Ash-moss is the example of the world feeding itself: a fire, even the player's own, leaves a harvest later.
Common herbs (the first two) grow in a herb bed. The rest never do.

### 7.3 Quality and failure

- **Today** the engine has two bands that differ in name only. **Proposed: three** (rough, sound, fine), decided
  without luck by three things: the line's level against the recipe's, the tool's own band, and one circumstance the
  recipe names (an hour, a weather, a quench, a rested maker).
- **What a band does.** Rough wears out fast. Sound is normal. Fine can carry **one property**, and a property is
  always a word from the vocabulary (Keen: Sharp that lasts; Quiet: not Loud; Warm; Waterproof). There is no ladder
  of plus-one swords: a better sword does a new thing.
- **Failure** loses what was used, as the owner decided. It still counts as practice. A commission pays more than
  its materials cost, so practising a craft is never a sure loss (a lesson from Koster's notes).

### 7.4 Recipes by tier

A tier is the box that teaches it. Inputs are spent on every attempt.

| Craft | Tier 1 | Tier 2 | Tier 3 |
|--|--|--|--|
| Draughts | Restoring: wound-leaf, water, a vessel. Stamina: the same with honey-like sweetening (open) | Night-eye: night-flower. Diver's: ford-reed. Clear-mind: cliff-thyme. Warming: frost-berry | Blended: any two of the above in one vessel, plus a bitter that sets the price |
| Salves, powders, oils | Salve: wound-leaf, fat. Antidote: deep-weed. Warm salve: frost-berry, fat | Sleeping powder: sleep-root, dried. Blinding dust, sneezing dust: ash-moss. Smoke pot: green wood, ash-moss, a clay pot | Fire oil: oil, a flask. Blade oil: oil and a poison herb (open). Slick oil: oil and fat |
| Weapons | Knife, sickle, awl, needles, picks, wire, arrowheads: metal, charcoal | Sword, axe, maul, spearhead: more metal, a haft from the Woodworker | A named blade: fine metal, a fine haft, a chosen quench |
| Armour | Buckler, helmet, plates: metal, leather straps | Mail: much metal, much time (a timed job) | none |
| Wood | Boards, charcoal, staff, arrows (feathers from the hens) | Handles, crates, plank, ladder, bow (sinew or cord) | Hut, bridge, barricade; whistling, line and fire shafts; flute, drum, lute |
| Cloth and leather | Cord, rope, bandage; cured hide | Weather clothes; leather armour; pack, quiver, skin, flask belt | Net; grey cloak, house colours, festival dress (dye herbs: open) |
| Kitchen | A meal | Rations, bait, salted fish | A feast: three kinds of food |

No item is without a use: every row above is named by a box in section 3 or wears out in 7.5.

### 7.5 Upkeep

| Thing | Wears by | Kept up by | At the end |
|--|--|--|--|
| Weapon | Hits (today); Sunder wears it fastest | Whet before a fight; Mend at a forge or with a field kit | Broken: it strikes as a bare hand (today). Salvage |
| Armour, shield | Blows taken (new) | Mend; straps by the Weaver | Salvage |
| Tools (sickle, picks, whetstone) | Uses (new) | Replaced | Gone |
| Clothes, leather | Days worn in weather (new) | Mend (Weaver) | Cut for bandage or straps |
| Bow | Shots; damp | A dry case; a new string (cord) | Firewood |
| Instrument | Damp, a fall | The Woodworker | Firewood |
| Food | Time (today) | Preserve | Spoilt |

Wear must be slow enough that a fight is never lost to it unannounced: a worn thing says so in its own line a good
while before it breaks.

### 7.6 Weapons, armour, instruments: what each is for

| Thing | Opens which moves | Property | Price |
|--|--|--|--|
| Sword, knife | Blade line | Sharp | Weak on mail and stone |
| Axe, maul | Heavy arms | Breaks things | The player acts last |
| Spear, staff | Spear and staff | Reach; the staff is wood, not Metal | Two hands: no shield |
| Bow | Bow line | Distance | Needs arrows; refused while Blinded |
| Shield | Shield line | Blocks | One hand |
| Leather | none | Quiet; not Metal | Less protection |
| Plates, mail | none | Much protection | Metal, Loud, drags in Deep water, no Light step |
| Flute | Lullaby | Carries softly | Two hands |
| Drum | War song | Two rooms hear it | Ends Unseen |
| Lute | Heartening song, inn songs | none | Damp harms it |

### 7.7 No source without a limit

| Source of coin or goods | Limit |
|--|--|
| Crafting | A craft hands out from a stock the author filled and the world refills on a schedule. Nothing is made from nothing (the engine's rule today) |
| Selling to people | Each buyer takes a set number of a thing a day and has a purse that refills slowly |
| Commissions | One open order a person; ready after real game time; they ask for what the area lacks |
| Harvest | A stock per plant or stand; regrowth by season; Careful harvest stretches it, never doubles it |
| Farming, herd | Plot and herd size; feed; season |
| Inn songs | One meal and bed a day a place |
| Loot | Authored tables; harm over time gives no credit today |
| Salvage | About half the metal back, never more |

Sinks, to match: gifts to teachers and teaching houses, vessels, whetstones, arrows, bait, feasts, wear, gifts that
move standing, a house and its furniture. The pillar "sacrifice over hoarding" fits a world where the best use of a
full store is a feast or a gift.

## 8. Balance and honesty

**Nobody has played any of this.** The combat design measured two foes, one weapon and level 1. Everything below is
reasoning, not measurement.

### 8.1 What could be far too strong

| Build or trick | Why | What holds it | Still at risk? |
|--|--|--|--|
| Control chain with helpers: hound holds, Lock, Net, then long moves | Held from four sources | Steadied after each; bosses immune or break free in a round | Yes, on a lone foe that is not a boss. Tune Held's length first |
| Caster behind a hireling in a doorway (combination 11) | All harm goes to the wall | The hireling must be able to be hurt. **Today a group member takes no harm**, so this must not ship before "friends in harm's way" | Yes, until N8 |
| Strike from hiding, Slip away, repeat | A heavy opener every few rounds | Slip away needs a state; a foe that lost the player should be wary for an hour, so Sneak does not take on it again | Yes: "wary" is one more use of Steadied's mechanism; not yet designed in full |
| A belt of draughts | Different draughts add up in the engine today | One quick thing a round; each lasts minutes | Yes: suggest one changing draught at a time |
| Shock in rain | A stun with no set-up | Steadied; the player is Wet too | Low |
| Fear on packs | Shout empties a pack fight | Leaders; the fled return | Medium: the pack slice should measure it |
| Terrain and fire kills | Safe | Teach nothing (limit 3) | Low, if the owner accepts the limit (question 4) |
| Talk solves everything | Fights skipped | By design. But see 8.3 | none |

### 8.2 What could be useless

- **Singer alone.** Two Song boxes need friends. It keeps Hush, Shout, Tales and the inn.
- **Guardian alone.** Cover and the Rally line idle without companions. The Stand line carries it.
- **Bow line,** if bow moves are admitted too rarely. Watch this first in play.
- **Weaver as a tree to play.** Useful to everyone, exciting to few. It is the first tree I would merge (8.5).
- **Content-dependent boxes:** Know a lie, Draw out a secret, Find the way, Pick a lock, Lift a curse, Carry word.
  They are worth exactly what the author places. Koster's notes call a content-dependent profession a terrible idea.
  Rule for cartridges: an area teaches such a box only if it holds at least three uses of it.
- **Smith,** if wear is slow or fights are few.

### 8.3 What a story with few fights leaves idle

Practice by wins starves: Fighter, Open hand's Strike and Grip, the Bow line, Guardian, and the Elementalist's
fighting words. Still fully alive: Scout, Singer, Listener, Herbalist, Provider, Woodworker, Weaver, the Healer's
Cures. The owner's rule allows practice bouts with a teacher or companion as an ordinary action; let those carry a
line to its second box, so a quiet story still opens Break and Guard.

### 8.4 How many boxes in a normal playthrough

A guess, because the story's length after the landing is not known: if it is 20 to 30 hours and a box opens every
40 to 60 minutes of play, a player opens **30 to 45 boxes**. That is two trees to their masters and the first boxes
of three or four others, or a wide spread with no master. So a player sees about a quarter of the boxes, and the
other three quarters are the reason to play again. There is no cap yet, so a patient player could open all of them.

### 8.5 What to cut first

1. **All fourteen masters,** until the tree under each has been played. 14 boxes.
2. **The ten boxes that need fights to move** (N5), until pursuit exists.
3. **Weaver,** merged away: cord, bandage and net to the Provider; leather and cloaks to a Woodworker renamed for
   both. 8 boxes and a tree.
4. **Poisoned and Chilled,** the two thinnest states, and Blended draught with them.
5. **Listener's Veil line,** folded into the Scout's Quiet step.
6. The smallest whole that still shows the idea: Fighter, Open hand, Elementalist, Herbalist, Scout and Healer,
   first two boxes of each line: about 36 boxes and the full vocabulary.

## 9. The engine: today, the combat slices, new work

Read from the specification and the showcase cartridge. **Nothing was run.**

### 9.1 Count

Of the 120 line boxes: **42 work today as content; 6 more I believe do but could not confirm (T?); 5 need only the
designed combat slices; 67 need at least one of the new mechanics below.** With the two smallest new mechanics
(N1 and N4) and slices 3 and 5, 72 boxes work. Each box's mark is in its row in section 3.

### 9.2 What a system of states needs, and what is already there

The engine already has most of it. The specification even says it in these words: a status is a node, a reaction on
its landing with a condition on another status is an edge
([status readers](../system/mechanics.md#status-readers-toolbox-rows-sr1-sr2-and-sr3)).

| Need | Today | Where |
|--|--|--|
| A state on the player, a foe, a thing or a room | Yes | Statuses on NPCs and things (row G3); a room as a status holder (reader 9) |
| State A landing on a body with state B makes state C | Yes, as one authored rule | Status readers 1 to 3; showcase `areas/magic/reactions/shock_on_wet.json` (shocked on wet gives stunned, both cured) |
| A state bars commands or turns | Yes | Command blocks (SR4); a barred body takes no blow that turn (`loka-kgd.98`); showcase `areas/magic/statuses/hushed.json` |
| A state makes its holder take more or less | Yes, summed and clamped at double | Resistances on a status (SR5); showcase `statuses/warded.json` |
| A state changes an attribute, and so a checked talk | Yes | Status modifiers (row 2c) |
| Unseen, blind, night-eyes | Yes for the player; a foe's own blindness is not read | Perception and concealment (SR6, SR8); sneak and hide (row 16); showcase `areas/economy_law/statuses/hidden.json` |
| A state lets its holder cross air, a gap or water | Yes for the player; people's movement ignores terrain | Movement on a status (SR7) |
| One effect on every living person in a room, or every tagged thing | Yes | `co_present` (rows W21, W22); showcase `areas/traps/reactions/begone.json` |
| A body or thing refuses a state | Yes, a fixed list per person | `immune` (row G3) |
| A room acts on whoever enters | Yes | Showcase `areas/magic/reactions/hush.json` |
| Places with properties | Yes: room tags, read by `has_tag {subject: room}` | Exposure; terrain costs (row 43a); showcase `areas/fell_road/reactions/chilled_hour.json` |
| Weather, season, hour, tide, moon as conditions | Yes | Derived sky (row 31); time windows (row 10); showcase `areas/tidewater/actions/search_cleft.json`, `areas/homestead/reactions/salmon.json` |
| Fire that spreads and opens doors | Yes | Fire (row W22) |
| One thing used on another | Yes | Use X on Y (row G4) |
| A state that lasts rounds, set by a move | **No: refused by the designed compiler** | Section 1 |
| A long move for the player | **No** | Section 1 |
| A state that refuses other states for a time (Steadied) | **No** (`immune` is fixed per person) | N1 |
| A state that changes its holder's hit chance or harm directly | **No** ("not built", row 2c) | N4 |
| A foe's blow that sets a state | Bleeding only, I believe; not checked | N4 |
| A fight that moves | **No**: the specification says there is no pursuit | N5 |

So the first proposal's item A (one effect on a whole pack) is **already there** as `co_present`. Note that it lands
on every living person in the room, friends and bystanders too: for Quake and Shout that is the right honesty.

### 9.3 Eight general mechanics

| # | Mechanic | Smallest version | Waits on it |
|--|--|--|--|
| N1 | **States that last rounds; Steadied** | A status from a move may last one to three rounds, counted in the round. A status may list statuses it refuses while active (`wards`), and a status to apply when it ends (possible today by a `status_expired` rule) | 10 boxes; every combination |
| N2 | **Long moves, both sides** | `rounds: 2 or 3` on a move; the `winding` list of section 1; what breaks it: named statuses, and a share of health lost in a round | 13 boxes |
| N3 | **Arts and quick things inside the round** | A fighting spell is lined up like a move; one quick press a round; a sustained move repeats until cleared | 5 boxes by mark, and every fighting word in practice |
| N4 | **Moves and blows that read, set and clear states** | In a fight the policy's `target` is the foe and `self` the player; `status.cure` on a move; a blow or big attack may apply a status; a status may change its holder's hit chance and harm; a thrown thing is a quick use on a foe; a weapon may carry a state to its next hits | 25 boxes |
| N5 | **Fights that move, rooms that act on foes** | A marked foe follows a retreat one room and the fight goes on there; a person entering a room takes its reactions and terrain; a `narrow` tag limits strikers; a fall on a `height` tag; a laid snare | 10 boxes; combinations 10 and 14 |
| N6 | **Practice by real use** | A use without an opposed person still counts: a craft, a harvest, a word, a song, a wound mended. One counter rule, with the owner's condition that it be real use | No box by mark; the growth of nine trees |
| N7 | **Gear that matters** | Three bands; a fine piece carries one tag; worn things lessen harm; wear on armour, tools and clothes; the player mends; salvage; a craft yields more than one; things spent by a spell (`loka-kgd.83`) | 10 boxes |
| N8 | **Friends in harm's way** | A companion can be hurt, healed and covered (today a group member takes no harm); a foe's target can be changed by a move; with slice 11's `may_die` | 8 boxes |

**The smallest version that gives real emergence: N1 and N4, with slices 3 and 5.** Then a move can set a state that
lasts into the next round, another move can ask for it and use it up, the existing rules between statuses do the
rest, and Steadied keeps it honest. Combinations 1, 2 and 9 work, and so does any pair an author never thought of.
N2 and N3 add time. N5 adds the world. They can come in that order.

### 9.4 Proof for "works today"

Each is a section of [mechanics.md](../system/mechanics.md) and, where I opened one, a showcase file under
`cartridges/toolbox_showcase`. Samplers named only by folder were listed, not opened.

| Claim | Specification section | A cartridge that does it |
|--|--|--|
| A teacher opens a box; a free first lesson | Skill trees (hs-11) | `areas/homestead/dialogues/carpenter_lessons.json`; `areas/homestead/skills/carpentry.json` |
| A line grows by use, pass or fail | Skill growth and opposed checks (rows 5, G5) | `areas/homestead/actions/chop.json` |
| A craft spends things and hands out one | Craft (hs-10) | `areas/homestead/actions/cook_feast.json` |
| A commission ready after a time | Escrow; timed jobs | `areas/economy_law/services/forge_commission.json` |
| Herbs from a finite stock; careful harvest | D12 practical skills; replenish | `harvest_sampler` (listed) |
| Herbs and fish by hour, weather, season | Time windows; derived sky | `areas/tidewater/actions/search_cleft.json`; `areas/homestead/reactions/salmon.json`, `sow.json` |
| A draught gives a state | Potions and songs (row 18) | `reactions/potion.json`, `liquids/draught.json` |
| A meal gives a state; a salve cures one | Consume; status effects | `areas/homestead/items/stew_hearty_02.json`; `areas/combat/items/poultice.json` |
| A song heartens the singer and a named listener | Potions and songs (row 42) | `areas/fell_road/actions/play_song.json`, `reactions/song.json`, `song_orla.json` |
| Words: light, fire harm, a ward, a small heal, a second cost | Spell cast admission (29a); spell effects (29b) | `actions/lux.json`, `areas/magic/actions/flamma.json`, `statuses/warded.json`, `actions/mend.json` |
| Wet and shock make a stun; warmth dries | Status readers | `areas/magic/reactions/shock_on_wet.json`; `elements_sampler` (listed) |
| A shout frightens a whole room; pack members flee | Fear (row W21) | `areas/traps/reactions/begone.json`, `statuses/afraid.json` |
| Hiding; attacking reveals | Sneak and hide (row 16) | `areas/economy_law/actions/hide.json`, `statuses/hidden.json` |
| Picking a lock; finding and disarming a trap | Access locks (G7); traps (row 12) | `areas/low_wardle/actions/pick_strongbox.json`; `areas/traps/actions/` (listed) |
| Climbing with a rope; a fall that harms | Rope and climb (row 30) | `climb_sampler` (listed) |
| A checked talk | Dialogue skill checks (row 14) | `areas/low_wardle/dialogues/` (four with a check; not opened) |
| Cold without warm clothes | Exposure | `areas/fell_road/reactions/chilled_hour.json` |
| Tracks; bleeding and bandage; weapon wear and paid repair | Rows W13, C5, 21 | `tracks_sampler`, `bleed_sampler`, `durability_sampler` (listed) |
| Farming, fishing, animals, cooking, spoiling | Their own sections | `areas/homestead/` (listed) |
| A companion who strikes in its turn; hirelings with orders and wages | Group (G8); hireling rows 22a, 22b | `group_sampler`, `hireling_sampler` (listed) |

### 9.5 Uncertain

1. **The six T? boxes:** Lift (can a thing be taken from a person's body?), Read the sky (can a rule read tomorrow's
   sky?), Light step, Sense the unseen (ending a foe's concealment from an action), Be forgotten, Shout as a press
   inside a fight.
2. **Armour.** The specification has no worn thing that lessens harm: only a shield's block, statuses, and worn
   attribute bonuses. I moved mail and leather to N7. The first proposal listed armour as content that works.
3. **Whether a plain scripted action may be pressed during a fight today.** Spells may. If others may not, several
   "T" boxes are T only outside fights.
4. **A foe's blow setting a state.** I believe only bleeding does. Not checked.
5. **How rounds and status clocks meet.** Statuses tick on their own jobs by seconds. "Fights wait for me" and
   catch-up rounds could make a round-counted state and a second-counted one disagree. This is the core of N1.
6. **The share-of-health rule** for breaking a long move has not been modelled. A pack may break every long move, or
   none, until the fight tool says.
7. **Draw count.** Moves draw nothing today by design. A state that changes hit chance changes no draw count, but a
   thrown powder that can miss would. I assumed no move uses luck.
8. **LegendMUD's own rules** for timed spells, flight and water: not in the reference file; not confirmed.
9. **Lore.** Whether anyone flies, what killing and felling weigh, who teaches what, where metal comes from, every
   herb: open.

## 10. Build order: nine steps, each worth playing

Each step ends with play, [by agents, not the owner](../decisions/owner-decision-trees-tested-by-agents-2027-01-01.md), and the next is
cut or changed by what play shows. Masters come last of all.

| # | Step | New engine work | What can be played |
|--|--|--|--|
| 1 | **A village and a ruin without a fight** | None | Herbalist's Gathering and Draughts, Healer's Cures, Kitchen, the Scout's Sneak, Climb, traps and locks, the Singer's Tales, the Listener's Sense. Herbs by hour and season; a night-eye draught in a dark cellar; combinations 6 (without Lullaby's timing) and 7 |
| 2 | **Elements in the world** | None | Kindle, Douse, Shock, oil and fire on things and doors, rain and fords, against the showcase's golem. Words are presses, as today |
| 3 | **Set up, then finish** | Slices 1 to 5; N1; N4's policy and cure | Strong blow, Guard, Break, Finishing blow, Bash, Trip, Shield bash, Flurry, Sealing touch, Steadied. Combination 1. The fight tool hunts for stun chains |
| 4 | **Trees that grow** | Slice 7; N6 | Practice by wins and by real use; teachers' bouts; the Skills page shows the way to the next box |
| 5 | **Time** | N2; N3 | Overhead, Aimed shot, Frost, Quake, Lullaby; words inside the round. Combinations 2 and 3 |
| 6 | **States in the hand, and foes that use them** | The rest of N4 | Powders, oils, the net, dipped arrows; a spider, an eel-thing, a shrieker. Combinations 4, 5, 9, 13 |
| 7 | **Friends** | N8; slice 11 | Cover, Taunt, Field care, the hound, a hireling at a door. Combination 11 |
| 8 | **Gear that matters** | N7 | Smith, upkeep, the named blade, mail's trade-offs. Combinations 8 and 12 |
| 9 | **The world as a weapon** | N5; slice 12 | Fights that follow, snares, Rig, Ring of fire, Hold the gap, Carry word. Combinations 10 and 14 |

Steps 1 and 2 wait for nothing: not for the save work, not for the moves. They also test the vocabulary cheaply,
because states in talks, thefts and herb-gathering use today's engine.

## 11. Questions for the owner

**All answered yes on 2027-01-01** ([record](../decisions/owner-decision-skill-trees-2027-01-01.md)); 3 as the PM recommended.

1. **May a fight follow the player into the next room?** Today a foe never pursues. Leading a fight to water, a
   doorway, a snare or the guards is most of "the world as a weapon", and your example needs it.
   *Recommended: yes, one room, only for foes the author marks; built last (step 9).*
2. **Should a word of power cost the round, like a move?** Today a spell is an extra press in a fight. If it stays
   so, time is not a resource for casters and "two-round" words mean little.
   *Recommended: yes. It must be decided before the moves page is built; see section 1.*
3. **May the player make anyone fly?** The lore is silent. Without it, Aloft belongs to birds and the like, and your
   flight-over-water example has no first step. *Recommended: not yet. Keep it for foes; decide with the lore of the
   arts.*
   *PM: yes instead. The owner asked for this combination by name. One word in the Elementalist's Earth and storm line,
   two rounds long, refused on the heavy and the Steadied; it needs question 1 as well, and the lore of it is the owner's.*
4. **Should a kill that the foe could not answer teach nothing?** Burning a pack behind a door, or drowning a foe,
   would give no practice and no experience. It stops safe farming, but players of LegendMUD enjoyed such kills.
   *Recommended: yes for practice; keep the loot.*
5. **The mind art: sense, calm, hide, and one box (Blur) that fools the eye, but no command of minds?**
   *Recommended: yes. A commanding line, Sway, can be a later path that leaves weight; nothing depends on it.*

## 12. What changed from the first proposal, and why

| Change | Why |
|--|--|
| **A shared vocabulary of 20 states and 9 places under every tree**, with a matrix and four general limits | The owner asked for depth and emergent combinations. The first proposal's boxes named effects one by one ("may stun", "a slower foe"), so nothing combined |
| **Moves of one, two and three rounds, quick things, sustained ones** | Time as a resource; a stun now buys a defined window |
| **Scout added** (quiet step, ways, doors) | Skills that open places; LegendMUD's thief family was missing; nine of its boxes already work today. Find and disarm moved here from the Hunter, Quiet step from Tracking |
| **Every tree rewired to states**; e.g. Finishing blow needs a foe that cannot answer; Frost holds the wet; Brace answers a wind-up | So a box combines with boxes its designer never saw |
| **Cut as number-only or unexciting:** Hold firm, Unshaken, Shield up, Hard skin, Double shot, War bow, Richer harvest, Save seed, Strength draught, Furniture, Reforge as a plain upgrade, Sword-axe-spearhead as a tier | The brief's rule: a box that only gives a bigger number goes |
| **Replaced:** Confuse by Blur; Ringing word by Unsaying word (the general dispel); Legend by Carry word, with Legend as the master; Pressure point by Sealing touch; Sunder now breaks things | Each new one shares a state with other boxes or opens the world |
| **New boxes for the world:** Hold the gap, Throw into the place, Rig, Ring of fire, Set a snare and Lure, Read the quarry, Read the sky, Net, Special shafts, Changing draughts, Powders | Rooms, doors, weather and carried things take part |
| **Armour is a trade, not a ladder:** mail is Metal and Loud and drags in water | So a Scout, a caster and a swimmer have reasons not to wear it |
| **Quality gives a property, not a bonus** | Same rule as the boxes |
| **Mixed callings dropped** (Spellblade, War singer, Physician) | With shared states, any two trees already make a mixed calling. The hidden warden road stays the owner's |
| **Engine table corrected:** one effect on a whole room exists already; armour does not | Checked against the specification |
| **Build order now starts with two steps that need no engine work,** and ends with pursuit | Something playable at once; the dearest mechanic last |
| 143 boxes became 148 in fourteen trees | One tree more; lines of two where a third box would have been padding |

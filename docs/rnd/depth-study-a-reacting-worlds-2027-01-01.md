# Depth study, part A: worlds that react, and fights with depth

Written 2027-01-01. Part B (MUDs and online worlds) and part C (people, consequence, choice, theory of depth) are
separate files. This is research, not a decision.

**How sure each claim is.** [read] = I read the page or the game's own source text. [snippet] = only a search result
said it. [known] = common knowledge of the game, no source found in this study. Quotes are short and come from pages
marked [read]. The source links are at the end, by game.

**Each game answers the same six questions.** (1) Where the depth comes from, as rules. (2) Situations, told as
rule + rule -> outcome. (3) What the makers said. (4) What failed. (5) How a new player learns. (6) What carries over
to text, on a phone, with one author, and what does not.

---

# Group 1. Roguelikes

## 1.1 NetHack

**1. Where the depth comes from.** One small set of verbs (wield, throw, eat, dip, zap, engrave, read, apply) works on
almost every object, and objects keep their nature when the verb changes. A cockatrice corpse is a corpse, so it can be
eaten, thrown, wielded, sacrificed, tinned or dropped; and its one fact, "touching it turns flesh to stone", is checked
in every one of those verbs. The same facts apply to monsters. [read]

The rules of that one corpse, from the wiki [read]:

| Verb or event | Result |
|---|---|
| Pick up or wield without gloves | You turn to stone at once |
| Hit a monster with it | The monster turns to stone at once |
| Fall into a pit while you wield it | You turn to stone, even with gloves |
| Walk blind and without gloves onto its square | You turn to stone |
| A thief without gloves steals it | The thief turns to stone, and the corpse is inside the statue |
| Wait about 200 to 250 turns | It rots away, so the power has an end |

**2. Situations.**
1. Corpse + gloves + wield -> the strongest weapon in the game, for a short time. [read]
2. Wielded corpse + hidden pit -> your own weapon kills you. [read]
3. Wielded corpse + thieving monster -> the thief is a statue. [read]
4. Wand of lightning + wall behind the enemy -> the bolt comes back and hits you too. [read]
5. Ring of conflict + crowd of orcs -> they fight each other; + your own dog -> the dog turns on you. [read]
6. Wand of polymorph + ring of polymorph control -> you become the cockatrice. [read]
7. Shop prices come from a fixed base price + you can offer to sell -> the shop tells you what an unknown item may be. [read]
8. The word Elbereth scares monsters + they will not step on it -> you rest on a written word. It works about 73% of the
   time per try, because each letter can be scratched wrong. [read]

**3. What the makers said.** Jean-Christophe Collet, of the DevTeam, was drawn by "the sheer complexity of the
situations you could get into", and by there being no "right way" out of them. Dean Luick fixed lamps that went out when
dropped because it was stupid, not because a player needed it. [read] The team speaks rarely; I found no design talk.

**4. What failed.**
- **Pudding farming.** Iron splits a black pudding + every death may drop an item -> unlimited items for boredom. Version
  3.6.0 ended it: puddings stopped dropping items. [read] The game's own change file says "weaken 'farming' strategies". [read]
- **Elbereth.** It was so safe that 3.6.0 made it rub out when it scares something, and when you attack from it. [read]
- **The fixed end kit.** Reflection and magic resistance are "considered essential" for the late game. Freedom narrows to
  a shopping list. [read]
- **Opacity.** The game explains little. Much of the play is reading a wiki. [snippet]

**5. How a new player learns.** By death, rumours and spoilers. A few facts are told by the corpse itself; most are not. [known]

**6. For us.** Carries: one strong fact about a thing, checked in every verb. Text is the best medium for it: the
message is the whole effect. Carries: a strong weapon whose danger is your own next mistake, and which rots. Does not
carry: hundreds of objects with private exceptions, and learning by losing the character.

## 1.2 Dungeon Crawl Stone Soup

**1. Where the depth comes from.** Few verbs, but position, noise, and a limited stock of escapes. Gods, species and
backgrounds change which rules apply. Its manual names four major goals: skill matters in random play; "meaningful
decisions (no no-brainers)"; no grinding; an easy interface. [read] It is the only game here that writes its design law
into the manual.

**2. Situations.** Mostly tactical.
1. Monsters follow one by one + a corridor -> a crowd becomes a queue. [known]
2. Noise wakes sleepers + a loud spell -> a won fight brings a second one. [known]
3. Hydra + blade: each head you cut grows more; + fire: the stump closes. A weapon choice becomes a puzzle. [known]
4. Clouds stay in a square + a door or corridor -> you close a path with fire or poison. [known]
5. A monster far too strong for the level ("out of depth") + stairs + a few escape scrolls -> the story of the run. The
   manual says such monsters "are not bugs". [read]
6. Levels stay as you left them -> "come back later" is a real answer. The manual ties this to the choice between going
   down and fighting. [read]

**3. What the makers said.** [read, the manual's Philosophy part]
- A no-brainer is effort spent on "a 'choice' that's really not an interesting choice at all".
- Grinding "encourages players to bore themselves. Even worse, it may be optimal to do so." So shops do not buy.
- Torches were refused: mood, but no gameplay.
- Secrets: the joy of finding something spoily is nice "once"; the joy of changing situations "that arise out of
  transparent rules" is nice "again and again".
- Options must be "genuinely different"; many weapons with other names that play the same are no good.
- Player and monster rules should match, but consistency is "always secondary to gameplay".

**4. What failed, by what they took out.** Their change log is a list of depth that was not depth. [read]

| Removed | Version | My reading of why |
|---|---|---|
| Food and hunger | 0.26 | A clock that rarely changed a decision. The official reason was not found; a forum post says "tedium" [snippet] |
| Weight limits; item destruction | 0.15 | Chores. Corrosion became worse but temporary |
| Disarming traps | 0.16 | A roll with no choice |
| Potion of water, slowing potions, amnesia traps, map forgetting | several | Filler, or a punishment the player repairs by hand |
| Haste as a player spell | 0.19 | One best button before every hard fight |

The cost: some players say it has been cut too thin. [known] Removal is a tool, not a virtue.

**5. How a new player learns.** Tutorials, hints in play, species marked simple, intermediate or advanced, and automatic
travel and exploring. "All tedious, but necessary, chores should be automated." [read]

**6. For us.** Carries: the no-brainer test, permanent places, the rule "state a rule or make the naive way good enough",
auto-doing of chores. Does not carry: depth from squares and lines of sight.

## 1.3 Brogue

**1. Where the depth comes from.** A very small table of material flags. I read the source. About 208 kinds of ground,
wall, surface and gas are built from **22 flags**: blocks walking, blocks sight, blocks gas, can burn, is fire, entangles, is deep
water, poisons, damages, sickens, paralyses, confuses, heals, explodes, drops you a level, and so on. [read] A new
kind of ground costs one table row, and every old rule already knows what to do with it.

Facts from that table [read]:

| Thing | Rule |
|---|---|
| Fire | Lights any burnable neighbour |
| Grass | 15% chance to catch; dead grass 40%; spider web 100% |
| Caustic, confusion, paralysis and rot gas | **All burn.** Any gas attack can be answered with a flame |
| Swamp gas (methane) | Explodes when lit. Bogs give off small puffs of it |
| Explosion | The higher of 15 to 20, or 50% damage |
| Deep water | Puts out fire, and takes an item from you 50% of the time |
| Fire on deep water | Scalding steam |
| Door | Blocks gas and sight, and burns |
| Healing spores, steam, caustic gas | Act on whoever stands in them, friend or foe |

**Bad potions are weapons.** Every harmful potion may be drunk or thrown, and its text says so: caustic, confusion,
paralysis, fire, darkness, descent, lichen. [read] The bad half of the random draw is never waste.

**Experience was removed.** Nothing is gained by killing. [snippet] Power comes from items found and from scrolls of
enchanting, spent on any one item. Allies are freed captives. [read, the change log and tables]

**2. Situations.**
1. Bog gas + your fire bolt -> the room explodes with you in it. [read]
2. Paralysis potion thrown + you wait outside the cloud -> free kills; step in early -> you are the free kill. [read]
3. Fire potion + deep lake -> steam through the cavern. The item's own text suggests it. [read]
4. Grass + fire + wind from a door -> the goblin pack burns; you too if you stood in the grass. [read]
5. Pit bloat (a floating bladder that makes a hole) + you under it -> you fall one level: a harm, or an escape from a lost
   fight. [read]
6. Monkey steals and runs + you throw a dart -> you get it back; or you free a captive monkey and it steals for you. [read for the theft; known for the ally]
7. Jelly splits when hit + wand that doubles a monster + you free a jelly as an ally -> an army. The game has a feat for
   90 jellies at once. [read]
8. Negative or "bad" wands + friends: haste, protect and double are bad on an enemy and good on an ally. [read]
9. Allies learn skills from what they absorb -> "Teach an allied kraken to fly" is a listed feat. [read]

**3. What the makers said.** Brian Walker spoke on podcasts (2011, 2019); I could not read transcripts. A post that cites
them says he chose no classes and removed experience on purpose. [read, second hand]

**4. What failed.** Allies were too strong, then weakened too far in 1.7.5; the community edition's first release was
mainly about "the balancing of allies". [read] Searching for secret doors had to be rebuilt, because waiting five turns
at every wall was the best play. [read] A player could clone allies with a weapon, which was closed as an exploit. [read]
Putting all enchants in one item is the accepted way to win. [known]

**5. How a new player learns.** Descriptions state the use. Dangerous ground is marked and coloured; the game asks
before you walk into known harm. Items name themselves when only one answer is left. [read, change log]

**6. For us.** This is the best model for us: few flags, short text, both sides obey. Carries fully: material flags on
things and rooms, harmful items as throwables, "every cloud can burn", allies as the reason to keep odd items. Does not
carry: spread from square to square. Our unit is the room, so spread must be exit to exit, and slow.

## 1.4 Caves of Qud

**1. Where the depth comes from.** Any object is "a set of properties that are composed together", not a place in a
family tree. Bucklew's example is one thing that is both a liquid volume and armour. [read] So a door can be given a mind, then
talked to and traded with. [read] Liquids are a second system: they pool, coat, mix, and change slip, stick, heat and
conduction. [read]

Liquid facts [read]: slippery liquids force a save that grows with amount (a usual puddle is difficulty 10, never above 24);
sticky ones hold a creature up to 12 turns; lava is 1000 degrees; pure water conducts badly and dirty water well; acid eats
through a waterskin; mixed liquids are named by what is in them ("inky sugary bloody water").

**2. Situations.**
1. Mind-giving device + door or chair -> a new person. It gets arms and a faction, but it does not follow you; you must
   still win it over. [read]
2. Cloning liquid must be pure + it is poured on a merchant -> two merchants, each with its own stock. [read]
3. Warm static + any container -> the liquid becomes another, at random; + a creature -> another creature. [read]
4. Dirty water conducts + electric attack -> the pool is the weapon. [read for the rule]
5. Player's tree companion + a wish to reach a far place -> the player gives the tree wings, and "the game allowed it". [read]
6. Crab-shaped player + a quest written for people with hands -> the quest breaks. The makers had to rethink it. [snippet]

**3. What the makers said.** Each module should have "a personality". Hand-written text is a "trellis" for generated
parts; generated things need something stable to be read against. Creature text avoids clothes and places, since they
change. [read] The systems are authored to give certain stories; they "aren't random". [read]

**4. What failed.** A hard, opaque start: one review says it needs large research to begin. [snippet] The tutorial came only with
1.0, after about 17 years. [read] Some generated ground is "a little samey", in Bucklew's own words. [read]

**5. How a new player learns.** Long descriptions, a wiki, and lately a tutorial and a modern screen. [read]

**6. For us.** Carries: composition of properties; short mixed names; writing that does not state what may change (this
is a **writing rule** for our author). Does not carry: thousands of objects. Our author must write each answer, so a
property earns its place only if one written line covers many things.

## 1.5 Cogmind

**1. Where the depth comes from.** You are your parts. Four kinds of slot: power, propulsion, utility, weapon. No
experience and no classes; the body grows only with depth. Any part can be shot off, and you take new ones from those you
beat. [read] So the build is always being broken and repaired.

**2. Situations.**
1. Parts shield the core + they are also your skills -> taking damage changes what you can do, not a number. [read]
2. Each robot type has a fixed set of parts + you need a part -> you hunt one robot for one part. [read]
3. No reward for kills + most of the world is optional -> passing unseen is as good as winning. [read]
4. Alarm grows with what you disturb + a loud fight -> the clock is your own noise, not hunger. [read]
5. Near explosive machines + high alert -> think before you shoot. [snippet]
6. Early hacking could turn enemies into friends + no limit -> a summoner build that played the game alone. He cut it back. [read]

**3. What the makers said.** Josh Ge: a clock is better than a cap, because a cap removes options and a clock leaves the
player free to choose. [read] He does not want one action so rewarded that players see it as "the proper way". [snippet]
Put much into a small space, and situations meet by themselves. [snippet]

**4. What failed.** The friend-making hack above. Biological parts were cut to keep the theme. [read] A corruption effect
that hid information annoyed some players; it can be turned off. [read]

**5. How a new player learns.** Four small rooms, one idea each, skipped after the third run. Advice: no empty slot, full pack, swap in
the middle of a fight. [read]

**6. For us.** Carries: **wounds and losses that change your verbs**, and alarm as the clock. A hero who loses a shield arm
is a better text event than minus 12. Does not carry: swapping hundreds of parts on a small screen.

## 1.6 Ancient Domains of Mystery (ADOM)

**1. Where the depth comes from.** A hand-made world with fixed story points inside a random one; and corruption, which
makes you stronger and ruins you. Biskup: tiny constant bits of static story in a hugely random world "leave for the best
emergent experiences". [read]

**2. Situations.**
1. Corruption gives power + too much ends you -> greed is a clock. "I love tempting people I guess." [read]
2. Wand of door creation + monsters that cannot open doors -> walls in a fight. He "never thought about that". [read]
3. A quest asks for a creature or item + the random dungeon may hide it -> a small story of its own (the lost puppy). [known]
4. Cursed item sticks + you wore it untested -> you live with it. [read for the rule]
5. Herbs grow by neighbour rules like a life simulation -> a player can farm them. [known]

**3 and 4. What the maker said, and what failed.** The best regrets in this study. [read]
- **The skill system**: "I dislike it with a passion these days." Too fine-grained; automatic and hand-used skills mixed;
  very unequal skills (bridge building beside alertness); every skill ends at 100, so "the road to that score doesn't
  matter too much". His cure: five or six levels for each skill, each adding "something very meaningful".
- **Identifying and curses** became a chore. His cure: no identify step; curses that set a choice, such as "will cause
  4d8 damage if you unequip it".
- **Create Item** was cast 150,000 times by one person to map it. If a loop is safe, somebody will do it.
- On clever play he takes the side of the player unless it breaks the basic experience.

**5. How a new player learns.** Poorly; newcomers "wonder about all the numbers". [read]

**6. For us.** Carries: corruption, curses with a price to remove, and **few skill levels, each a new thing you can do**.
Biskup's list of regrets is a check list for our trees.

## 1.7 Tales of Maj'Eyal (ToME)

**1. Where the depth comes from.** Talents with cooldowns and a resource; 25 classes [read]; potions and scrolls replaced by
**inscriptions**: 3 slots at the start, 5 at most, unlimited use, each with its own cooldown, at most 2 of one kind. [read]

**2. Situations.**
1. Infusion used + used again while saturated -> each next one is slower. Healing cannot be chained, by you or by a
   monster. [read]
2. Stun + cooldowns -> a stunned fighter's escapes are also delayed. [read]
3. All slots full + a better one found -> you must destroy one. [read]
4. Shield rune + known big blow next turn -> the blow is spent on the shield. [known]
5. Knock back + a corridor of ranged friends -> range, then a charge to close. [known]

**3. What the makers said.** Inscriptions exist to end farming of potions in weak zones, and to make the question *when*,
not *how many*. Saturation means a healer "eventually becomes killable". [read]

**4. What failed.** Long hotbars: late classes carry dozens of talents. [known] Many talents differ only by number. [known] Long
fights against enemies with many rows of effects are hard to read. [known]

**5. How a new player learns.** Locked classes open by achievement, so the first list is short; extra lives soften
death. [read]

**6. For us.** Carries: **saturation** in place of a bag of potions, and the swap that destroys. Does not carry: twenty
buttons.

---

# Group 2. Simulated worlds

## 2.1 Dwarf Fortress (fortress and adventure)

**1. Where the depth comes from.** Parts of bodies, materials, liquids, minds and history are all kept as facts, and the
same rules read them. There are no hit points: a wound is to a part, so it lasts. [read] Land comes from layered
fields of height, heat, rain and drainage: the biomes "are not the basics, they arise". [read] Dwarves obey you only inside their
work; outside it they act for themselves. That split is where stories come from. [read]

**2. Situations.**
1. Dwarves spill drink in taverns + creatures carry any liquid on their feet (written years before, for blood) + cats
   clean themselves + licking is swallowing + body size sets the effect -> drunk, dying cats. [read for the first
   three steps; snippet for the rest] The dose was a mistake in a number; the chain was right.
2. One unhappy dwarf breaks things + breaking harms a friend's work or the friend + grief -> more unhappy dwarves: the
   tantrum spiral. [snippet]
3. Water + magma -> black stone: a wall, a plug, or a mould. [known]
4. Cats breed without limit + pathfinding costs -> the computer itself slows: "catsplosion". [snippet]
5. Training spikes that do not hurt + armoured dwarves + a lever -> soldiers become legends by standing in a room. [read]
6. Adventure: every loose thing can be thrown + force depends on speed and weight -> a fight with whatever is at hand. [known]
7. Hit the hand that holds the sword -> he drops it. [known]

**3. What the makers said.** Be "as anti-numeric as possible" where stories matter. Judge a mechanic by what it adds to
possible stories. History made by simulation needs a later pass to find the good parts, or "the output can be boring".
Build from motives: "Create actors with motivations, and let them go." [read]

**4. What failed.** [read unless marked]
- The quartermaster, a dwarf who handed out gear, was cut: "too slow and fiddly and prone to confusion and bugginess".
- The body model is overdone "in some ways"; many material values are used by nothing.
- Motives "lag far behind" what a written story has.
- The training room broke soldier training until damage changed.
- Stress was rebalanced into two slow tracks that take years to rise or fall. The spiral is rarer, and so is the story. [read for the tracks; the judgement is mine]
- An early turn-based ancestor "dragged" once many workers moved.

**5. How a new player learns.** Long by a wiki; a tutorial and mouse came with the 2022 release. [known] "Losing is fun!"
was written to make failure part of the play. [read]

**6. For us.** Carries: one old fact read by a new system (liquid on feet) is the cheapest surprise there is; wounds with
a place; people who keep their own wishes. Does not carry: a deep simulation that nobody sees. In text, **a fact the
page does not show does not exist**.

## 2.2 Noita

**1. Where the depth comes from.** Every pixel is a material with a few properties; reactions are a table of "A + B -> C
at this rate", and most rows are written on **tags** such as water, burnable or corrodible, not on single materials. [snippet]
Wands are little programs: the order of spells changes what they do. [known]

**2. Situations.**
1. Enemy falls + lantern breaks + oil pours on you + flame -> you burn. This happened to the maker. [read]
2. Frozen ceiling + shot -> ice falls on enemies. [read]
3. Foe soaked with oil + spark -> torch. [read]
4. Acid-spitting enemy + wall in your way -> it opens the wall for you. [read]
5. Blood puts out fire (it is a liquid) -> a wounded fighter stands in his own blood and stops burning. [known]
6. Water flask + toxic sludge on you -> washed off; the same flask on electricity -> you are in the circuit. [known]

**3. What the makers said.** "The simulation can, in fact, be in the way of more interesting gameplay." Physical limbs
made enemies clumsy and weak; falling buildings just left rubble at the bottom. They tried, then kept only what played
well. Technical questions are easier: they have a pass or a fail. [read]

**4. What failed.** Deaths that feel unfair have their own word among players, "Noita'd": one hit, from off the screen. [snippet]
Wand building is so open that a few strong patterns end the danger. [known]

**5. How a new player learns.** Random worlds and death, so that rules are learned and not maps. [read] Many never find most of it. [known]

**6. For us.** Carries: reactions written on tags; keep what plays well. Warning: in text a far-away cause of death is
worse than in pixels. **Every chain that can hurt you must have been on the page before it did.**

---

# Group 3. Open worlds and party role-playing with reactions

## 3.1 Breath of the Wild and Tears of the Kingdom

**1. Where the depth comes from.** A "chemistry engine" with two kinds of thing and three rules. [read]

| | |
|---|---|
| **Elements** | Things without a fixed state: fire, water, ice, wind, electricity |
| **Materials** | Solid things: trees, rocks, food, weapons, the player |
| Rule 1 | An element can change the state of a material (fire burns the leaves off a tree) |
| Rule 2 | An element can change an element (water puts out fire) |
| Rule 3 | A material cannot change the state of a material |

Rule 3 is the quiet genius: it cuts away the largest square of the table. Five elements and any number of materials stay
a table a child can hold in mind. The makers call the older way additive (each object made for one puzzle) and the new
way multiplicative (objects react to you, and to each other). [read]

**2. Situations.**
1. Apple + torch -> baked apple, a better food. [read]
2. Monster jelly + an elemental rod -> jelly of that element. [read]
3. Tree + axe + river -> a bridge. It was the first test in their flat prototype. [read]
4. Leaf fan + raft with a sail -> a boat. [read]
5. Fan of air + bomb -> the bomb goes further. [read]
6. Metal sword in hand + thunderstorm -> lightning comes for you; + throw it at the foe -> it comes for him. [known]
7. Dry grass + fire -> rising air; + glider -> you are above the camp. [known]
8. (Tears) A joint was added to a cooking pot so that it would stand on uneven ground + everything can be glued ->
   players used the pot as a wheel suspension, a robot arm, and a laser mount. [read]

**3. What the makers said.** They made a small flat prototype first, with a goal and one question: "can you reach it?"
[read] The physics is tuned for play and not for truth; the speaker joked about "liars physics". [read] In Tears they
removed every fixed special object: if it could move, it obeyed the physics. Early months were "chaos", and the work is
at the front end. [read]

**4. What failed.** Breaking weapons push players out of a habit, and annoyed many. [read] Rain stops climbing with no
good answer. [known] Early towers pulled players along a line and were moved. [read] In Tears, two fans and a steering
stick make a cheap flying bike; players call it the default and sometimes "cheating". [snippet] **The widest toolbox
still fell to one cheap answer, because the question (cross the land) never changed.**

**5. How a new player learns.** A closed plateau that holds one of each rule, a clear goal, and no stated method. Things
behave as at home: fire burns, ice melts. [known] So most rules need no teaching.

**6. For us.** Carries: elements and materials, and the ban on material to material. Carries: rules a player already
knows from life. Does not carry: aiming, wind and time as pleasure. In text the combination must be reachable from a
word on the page.

## 3.2 Divinity: Original Sin 1 and 2

**1. Where the depth comes from.** The floor is a piece of the game. Water, oil, poison, blood, fire, ice and cloud lie
on the ground; skills make, change or light them; characters carry states such as wet, warm, chilled, burning. Two weak
steps on two turns make one strong one. [known]

**2. Situations.** [known unless marked]
1. Rain or water + lightning -> everyone standing in it is stunned, you as well.
2. Oil barrel + fire -> burning ground; + rain -> steam that hides everyone.
3. Poison cloud + any spark -> explosion.
4. Blood on the floor + cold -> red ice, and people slip on it.
5. Undead + poison -> it heals them; + healing -> it harms them. So a poison puddle is a bed for one and a grave for
   another.
6. Moving things by mind + a barrel, or a heavy chest -> your furniture is a weapon.
7. Teleport + the enemy captain -> he lands alone among your party.

**3. What the makers said.** The head of design says elemental play is the thing that returns in the next game; water is
now tagged, so that anything from a puddle to a sea can carry a shock; every piece of scenery is looked at for what it
is made of. [read] For the first game they designed for "N+1": one more way than the designer thought of. [snippet]

**4. What failed.**
- **Two armour bars.** States work only once the matching bar is gone. So parties became all physical or all magical,
  and saved the fun skills until the bar was empty. The studio says it will not return. [snippet] **A gate in front of
  the interesting verbs removes them from the first half of each fight, and removes mixed parties from the game.**
- Ground everywhere is ground nowhere: when every fight ends on fire, fire stops being news. [known]
- The makers felt the first game's fights leaned too far towards chaos. [snippet]

**5. How a new player learns.** Barrels stand beside the first enemies; enemies use surfaces on you. [known]

**6. For us.** Carries: two-step reactions, with the state of the floor told in words; healing that harms. Does not
carry: areas with shapes. Our area is the whole room, so **one floor state at a time**, and it touches everyone in it.

## 3.3 Baldur's Gate 3, its systems only

The older file [baldurs-gate-3-lessons-2026-11-04.md](baldurs-gate-3-lessons-2026-11-04.md) has the wider lessons.

**1. Where the depth comes from.** Tabletop rules (action, bonus action, one reaction, one held spell) over a world with
height, barrels, doors and throwable things. **Holding** is the strong rule: one lasting spell at a time, and a hit may
break it. [known]

**2. Situations.**
1. Shove + cliff -> any enemy, however strong, is one push from the end. [snippet]
2. Water + lightning or cold -> double harm. [known]
3. Animal shape + height -> a heavy beast dropped from above is a bomb. [snippet]
4. Barrels + carrying + patience -> a boss dies before the fight starts; a player used more than 100. [snippet]
5. Hide + shoot + run + hide -> the camp dies one by one without a fight. [read, as criticism]
6. Silence + a caster -> he must walk out of the room to speak. [known]

**3. What the makers said.** The systems side "kinda" took a back seat to class fantasy and the tabletop rules. [read]

**4. What failed.** The same article holds that barrels and hit-and-hide beat the fights as designed, and that wet plus
shock became a build rather than an idea. [read] Free rests give back every limited skill, so limits do not limit.
[known]

**5. How a new player learns.** A ship on fire teaches each thing once; hover text explains the rest. [known]

**6. For us.** Carries: one held effect at a time, broken by a hit; the shove through a way out. Warning: preparing
outside the fight must have a price, or the fight is decided by who has more patience.

---

# Group 4. Immersive sims

These games share one idea: give things properties, give the player tools, and give a goal without a method.

## 4.1 Ultima Underworld

**1. Where the depth comes from.** One continuous dungeon run by a few general systems: light, hunger, wear, sound,
throwing, and talk. Runes are combined into more than 40 spells, some of them written down nowhere. Many objects have no
purpose. [read]

**2. Situations.**
1. Corn + torch -> popcorn. [read]
2. Two or three known runes + a guess -> an unlisted spell. [read]
3. Thrown thing + wall -> it bounces, so you can throw round a corner. [read]
4. Torch burns down + deep level -> the trip has a length. [read]
5. Two goblin tribes that hate each other + you may talk to either -> which half of the level is safe is your choice.
   [read]
6. A people without a shared tongue + learn their words -> a conversation opens that force would not. [read]

**3. What the makers said.** Doug Church: they were "improvising almost the whole time". They built four movement
systems and three fight systems before the shipped ones. Warren Spector cut a fight system that was too complex, and
harm from walking into walls. [read]

**4. What failed.** Clumsy control; fighting is the thinnest part; many objects that do nothing teach you to stop
trying. [known]

**5. How a new player learns.** A map that draws itself and lets you write on it. [read] A new kind of thing per level.
[known]

**6. For us.** Carries: **notes on the map**, words as keys, recipes the game never lists but hints at. Does not carry:
clutter with no answer.

## 4.2 Thief

**1. Where the depth comes from.** You are weak, so knowledge is the weapon. Light and sound are two numbers that both
sides read. Each floor has a loudness; each place has a light. Guards have degrees of suspicion, not on and off. [read]

**2. Situations.**
1. Water arrow + torch -> a dark place that you made. [snippet]
2. Moss arrow + metal floor -> a quiet path. [snippet]
3. Rope arrow + wood, and only wood -> a beam in the ceiling is a way in. The level's material is its map. [known]
4. Guard + blood, a body or an open door -> he searches. You must clean up. [snippet]
5. Water arrow + blood on the floor -> no blood, so no search. [known]
6. Noise thrown one way + guard walks to it -> the other way is open. [known]
7. Guards talk to themselves + you listen -> you know his state and where he is without seeing him. [read]

**3. What the makers said.** About a year and a half in, hiding still did not work, because the player could not read
his own state. They had "to feed back to the player their stealth state in terms of visibility", and made the light gem.
Harder levels asked for more goals, and did not change the walls. Designers built things from data in a family tree,
"one of the best things in the project". [read]

**4. What failed.** Levels with monsters were liked less: a beast cannot tell you its state as a talking man can. Most
of the first AI code was thrown away. [read] Waiting in the dark for a guard to pass is the safe play, and is dull.
[known]

**5. How a new player learns.** A training mission; then the guards' own speech. [known]

**6. For us.** **The strongest carrier in this study.** Light, sound and speech are already words. A mind with steps
(calm, uneasy, searching, sure), each heard in a line, needs no graphics. Carries too: harder means more goals, not more
health.

## 4.3 System Shock 2

**1. Where the depth comes from.** Too little of everything: bullets, wear on guns, points to learn with. Three ways to
grow (weapons, technical, mind) that open different doors. Objects carry tags, so powers act on tags. [read]

**2. Situations.**
1. Mind-pull + barrel tagged movable and explosive + turret -> the barrel is your grenade. [read]
2. Camera sees you -> every monster near comes -> so cameras are avoided, shot or shut down. Cheap to build. [read]
3. Hacked turret + led monsters -> the guard of the door is yours. [known]
4. Gun breaks in a fight + few repair tools -> the wrench. [known]
5. A room you emptied + monsters that return -> no place is safe for long. [known]

**3. What the makers said.** They could not make people well enough, so the story is told by logs of the dead: "work
with your technology, not against it". [read]

**4. What failed.** One scripted ride was "the source of innumerable bugs". The load of object data was guessed too low.
[read] Guns wore out so fast that the next game in the line dropped it. [snippet] Points can be spent badly, and you
learn so hours later. [known]

**5. How a new player learns.** A training deck; choosing a service before the start. [known]

**6. For us.** Carries: an alarm that changes the whole place, built from one flag; voices of the absent. Warning:
irreversible points before understanding.

## 4.4 Deus Ex

**1. Where the depth comes from.** Each place has several ways in (people, locks, machines, force, water, vents), and
things answer to the properties of what hits them. A bullet does not know the door; it carries kinds of harm, and the
door knows what it does with them. [read]

**2. Situations.**
1. Mine sticks to a wall + mine is solid + another above -> a ladder out of the level. [read]
2. Enemy bursts when he dies + he follows you + locked box -> the box is open, with no lockpick. [read]
3. Diving gear + flooded tunnel -> past a guarded stretch. [read]
4. Gas + guards who rub their eyes -> walk through. [known]
5. Your own reputation + a room you were told not to enter -> people say so to your face. [known]

**3. What the makers said.** Spector's rules: show the goal before the way; "Problems not puzzles"; no forced failure;
players act and others watch. [read] Harvey Smith: rules on classes of thing and not on pairs; the world must act as
people expect; give clear feedback. [read] The 500-page design was cut to 270. Small test missions showed skills and
powers were weak. [read]

**4. What failed.** Unavoidable scripted alarms: players felt "completely robbed". Dead telephones made a whole office
"fake": his cure is to take away what cannot behave. Three planned paths (hide, fight, hack) became three corridors.
Guards heard things in ways players could not predict. [read]

**5. How a new player learns.** A training mission; the first map shows many ways at once. [known]

**6. For us.** Carries: harm with properties; the goal first; **remove the thing that cannot answer**. In text this is a
law: each noun on the page is a promise.

## 4.5 Arx Fatalis

Small, buggy and uneven [snippet]; here for three ideas. **1. Depth:** runes drawn by hand and joined into spells;
things act on things; goblins, trolls and people with their own business underground. [known]

**2. Situations.** [known]
1. Flour + water -> dough; + fire -> bread.
2. Fish or meat + any fire, even your own spell -> food.
3. Spell drawn beforehand + kept (three slots) -> a spell for the moment you have no hands.
4. Fire spell + torches far away -> light, and with the reverse spell -> dark, and then theft.
5. Your own bone pile -> tools.

**3. The makers.** About nine people; they later said that building their own engine was an error. [snippet] **4.
Failed:** gestures misread in a fight; bugs; points wasted. [snippet, known] **5. Learning:** a cell, a goblin, a bone.
[known] **6. For us:** carries: a spell **made ready before** the fight, with few slots; cooking by plain acts. Does not
carry: gestures.

## 4.6 Dishonored 1 and 2

**1. Where the depth comes from.** Few powers, each a strong verb (blink, stop time, possess, link), which act on people
and things that were made without them in mind. [read, in part]

**2. Situations.**
1. Link several men + make a false you + link him as well + kill the false one -> all die. "We had no idea this was
   possible". [snippet]
2. Stop time + possess the man who fired + walk him in front of his bullet -> he shoots himself. [known]
3. Trap + rat + possess the rat -> a trap that walks. [known]
4. Blink + falling + a drop onto a guard -> a fall that kills him and saves you. [known]
5. Many bodies + the plague -> more rats and more weepers; the city answers the sum of your acts. [known]

**3. What the makers said.** Testers used the powers in ways nobody planned. The team changed the levels to hold this,
and did not forbid it. They had to ask rule questions such as: should a trap fire at the false you? [snippet]

**4. What failed.** The good ending asked for few deaths, and most of the toys kill. Many players felt told off for
using the game. The second game looks at whom you kill as well. [snippet and known] Blink is so good that other powers
wait. [known]

**5. How a new player learns.** A safe level, one power at a time. [known]

**6. For us.** Carries: a few strong verbs; link two lives. **Do not reward players for leaving your best toys in the
box.**

## 4.7 Prey (2017)

**1. Where the depth comes from.** Tools with several uses from the first design. The glue gun stops a foe and builds a
stair. [read] You may become any small object. [known]

**2. Situations.**
1. Glue + wall -> steps to a window. [read]
2. Glue + foe -> held; + heavy blow -> broken; strong foes break out. [read]
3. Glue + burning pipe, or + live wires -> safe passage. [known]
4. Become a cup + gap in the glass -> you are in the locked room. [read]
5. Monsters that look like cups + a room with two cups -> you hit the furniture first. [known]
6. Grenade that breaks matter into raw stuff + heavy boxes -> a path and building material; + you too near -> you as
   well. [known]
7. Foam dart gun that hurts nobody + a touch screen seen through a gap -> it presses the button. [known]

**3. What the makers said.** The gun was planned from the first stage and made many times over. Glue does not stick to
glue, for speed on consoles. [read] The designer says they do not fill a table of every pair; they play it. [snippet]

**4. What failed.** Foes with much health made the early fights a chore, so many walked past them. [known] Making goods
from waste let careful players run out of wants. [known]

**5. How a new player learns.** The start is a lie that teaches you to doubt a room. [known]

**6. For us.** Carries: **every tool has a use in a fight and a use outside it**. This halves what must be written.

---

# Group 5. Small rules that multiply

## 5.1 Spelunky

**1. Where the depth comes from.** Each piece has one plain nature (frogs leap, piranhas swim, monkeys cling) and all
pieces obey the same physics. Depth is in the overlap. The maker: small pieces with "a very very simple and easy to
understand personality". [read]

**2. Situations.** [known]
1. Arrow trap fires at **anything that moves** + throw a stone -> the trap is spent.
2. Arrow trap + a monster that walks by -> it kills for you.
3. Shopkeeper is angry at any harm in the shop + a stray monster or arrow -> you are wanted for what you did not do.
4. Person you carry + throw -> the one you save is also a weapon and a trap tester.
5. Bomb + shop wall -> all the goods, and every shopkeeper after that hunts you.
6. Waiting about three minutes + a ghost that cannot be killed -> time has a price; + gems it crosses -> worth more, so
   some wait on purpose.
7. Foe stunned + on spikes, or + carried + stairs -> a dead foe, or a shield.

**3. What the makers said.** Derek Yu wanted death "as a teaching tool rather than a punishment". [read]

**4. What failed.** The ghost, made against waiting, became a way to farm gems. [known] Long expert routes are slow and
careful. [known]

**5. How a new player learns.** Three short rooms, then death, quickly and for a clear reason. [known]

**6. For us.** Carries whole: **triggers that do not ask who**. A trap, an alarm, a guard's anger that answer to anyone
are free surprises.

## 5.2 Into the Breach

**1. Where the depth comes from.** The board is 8 by 8 with three machines of yours. [known] Foes show where they will
hit, and then you move. Weapons push more than they hurt. There is no dice roll to hit. Any one fact you change turns a
foe's blow on someone else. [read]

**2. Situations.** [known unless marked]
1. Foe will strike a house + push him one square -> he strikes his friend.
2. Push + another unit in the way -> both are harmed.
3. Push + water, or a hole -> dead at once, at any health.
4. Foe about to rise from the ground + you stand on it -> it does not rise, and you pay one health.
5. Artillery + its side push -> the push matters more than the harm. [read]
6. Two blows aimed in an order + kill the first -> the second now hits nobody.
7. No good move + a house or a machine -> you choose what to lose.

**3. What the makers said.** "Clear rulesets". Each loss should feel "like your own fault". One foe more can turn fun to
"completely impossible". [read] They would "sacrifice cool ideas for the sake of clarity every time": a weapon that
three sentences could not explain was cut. [read] The first design had cities, a tech tree and squads; about 60 percent
was dropped. [read]

**4. What failed.** The plan gave up on far strategy, so runs feel alike after a time. [known] Full knowledge can make
each turn slow. [known]

**5. How a new player learns.** Nothing is hidden, so the first loss explains itself. [read]

**6. For us.** **The model for a fight in text.** The next act of each foe is a line; the player's act changes its
target, its place or its time. Does not carry: geometry. Warning: three sentences were too many for a weapon, in a game
with pictures.

## 5.3 Slay the Spire

**1. Where the depth comes from.** Each turn: a few cards, three energy, and the foe's intent in plain sight (attack and
how much, guard, strengthen, weaken, unknown). [read for intents; known for the rest] Each card is small; the deck you
thin and bend is the character.

**2. Situations.** [known unless marked]
1. Copy any card + copy card + cheap card -> a loop without end. The makers narrowed it to one kind. [read]
2. Boss grows with each Power you play + a Power deck -> your own engine feeds him. [read]
3. Weak cards removed + few left -> the same strong hand each turn.
4. Poison + double the poison -> growth, not sum.
5. Cards burnt away + reward for each burnt -> loss is the plan.
6. An item that hides all intents + one more energy each turn -> you sell knowledge for strength. [read]
7. Foe that changes its plan when hit -> each blow is a new question. [read]

**3. What the makers said.** They logged how often each card was taken and how often it won. One well-reasoned post
counts for more than many complaints. Foes test different plans, so that there is no "single dominant strategy". Make
very many ideas and "cut out the chaff". [read] The intent display came after foes whose next act was hidden; about ten
versions were tried, and one with full sentences was cut. [snippet]

**4. What failed.** At the top, a few block-and-draw plans rule. [known] Some combinations end the game's questions;
they kept those rare rather than impossible. [read]

**5. How a new player learns.** Ten simple cards, and one choice of three after each fight. [known]

**6. For us.** Carries: **intent with a number**; a choice of three; foes written to break one plan each. Does not
carry: many small numbers and piles.

## 5.4 Magic: The Gathering

**1. Where the depth comes from.** A short turn, and cards that break it. Two rules make the depth: you may answer
before a thing happens, and nearly each thing can be a target. Colours each have things they cannot do. [known]

**2. Situations.** [known unless marked]
1. Small body that hurts something when it dies + fight a stronger one -> both die. New players see a weak card with a
   bonus. [read]
2. Answer held + the other's big move -> his whole turn is lost.
3. Exile and return + a body that does something when it comes -> done again.
4. Give up your own thing + a thing that pays for each loss -> ruin as fuel.
5. Life as payment + cards that win late -> health is money until the last point.
6. Take control for one turn + give it up -> his best thing pays for yours.

**3. What the makers said.** Mark Rosewater parts complexity in three: **understanding** (can I read it), **board** (how
many things touch each other now), and **strategy** (when is it good). New players see the first two and not the third.
So common cards may hold strategy but little of the others; a complex common must earn its place; and "If your theme is
not at common, it's not your theme." [read] He calls a card that looks simple and is deep **lenticular**. It needs a
plain value on its face. A bad case is a card whose bonus needs a target: beginners hold it for ever. [read]

**4. What failed.** Growing complexity lowered the number of new players; that is why the rule was made. [read] Later
sets raised it again. [snippet] Fast loops and cards too strong had to be banned. [known]

**5. How a new player learns.** From commons, then from friends. [known]

**6. For us.** Carries: **strategy is free, board complexity is dear**, above all on a small page. Carries: lenticular
skills, whose first use is plain.

---

# Group 6. Telegraph, opening, answer

## 6.1 Monster Hunter

**1. Where the depth comes from.** Each of your blows is a promise you cannot take back, and each monster is a language.
Its body has parts: hit one enough and it breaks, and the monster loses a habit. It tires, rages, limps, sleeps. [known]

**2. Situations.** [known unless marked]
1. Cut tail + tail sweep -> the sweep is shorter. And the tail is a prize.
2. Limp + its nest -> it shows you where it will sleep; + bombs -> the first blow on a sleeper is far larger.
3. Flash + a flying one -> it falls; + too many times -> it no longer works. **Each use raises the bar.**
4. Charge + a wall, or a tree -> stuck horns, an opening it made for you.
5. Two great beasts + one valley -> they fight, and you wait.
6. Dung, trap, bait + place -> you choose where the fight is.
7. Strong foes + traps to "get it ready to be attacked" -> tools become needed and not extra. [read]

**3. What the makers said.** Early beasts have "relatively simple attacks, easy tells". The set of monsters is a plan
for what each stage of the game must teach, made before any one beast. Tools other than weapons come later; the last
ones let you choose your way. Testing in the West asked for damage numbers, so they were added, without health bars.
[read] The play idea comes first and the look second. [snippet]

**4. What failed.** Hunting the same beast for one rare piece. [known] Old versions hid nearly all rules. [known] The
new ones are so kind that preparing matters less. [known]

**5. How a new player learns.** One beast at a time. Each repeats its lesson. [read]

**6. For us.** Carries: a foe with **three or four tells, each with its own answer**; parts that change what it can do;
**resistance that grows with use**; beasts as a syllabus. Does not carry: timing of the hand. Six seconds and a line
must do that work.

## 6.2 Dark Souls

**1. Where the depth comes from.** One bar pays for blow, guard, roll and run. So greed has a price at once. Blows
cannot be stopped once begun. Death drops what you earned at the place you died. [known] The places fold back on
themselves, so a door opened is a road for good. [known]

**2. Situations.** [known]
1. Guard + bar empty -> guard broken, and you stand open.
2. Long wind-up + roll too early -> he waits and hits the roll. The tell has a lie in it.
3. Foe's swing + a wall in a narrow hall -> his blade stops; so does yours.
4. Foe near a drop + he lunges -> you step aside.
5. Your dropped gain + the thing that killed you -> you return with a reason and a fear.
6. Bell, lift, short way -> the map is the reward.
7. Parry + the exact moment -> a great blow; a miss -> his whole one.

**3. What the makers said.** Miyazaki: hard, but not "unjustly or unfairly so". When you see why you died, it works. It
is not "simply cranking up the difficulty". Each loss must give something for the next try. [read] The first level was
made last, because only then did he know what it must teach. Traps in the fortress were meant to be obvious. He regrets how the last boss
turned out, and calls another, the Bed of Chaos, his greatest regret. [read]

**4. What failed.** One dodge answers nearly all. [known] Poise made heavy armour ignore the rules. [known] The last
boss could be beaten by the parry alone. [known] Much is told nowhere. [known]

**5. How a new player learns.** A prison with one of each question; messages on the floor; then death. [read for the
intent]

**6. For us.** Carries: **one breath pays for both attack and defence**. Make the first area last. Does not carry: the
joy of reflex. Careful with walking back in text: the second reading of a room is the dullest.

## 6.3 Sekiro

**1. Where the depth comes from.** A second bar. Guard, parry and pressure fill the foe's **posture**; it drains when
left alone, and drains slowly when he is hurt; full, it kills at any health. Some blows are marked: one must be jumped,
one stepped on, one fled. [read]

**2. Situations.**
1. Hurt him first + posture drains more slowly -> health harm is a means. One player puts the steps at about three
   quarters and half health, by eye. [read]
2. Step back to rest + his posture drains -> caution undoes your work. [read]
3. Thrust + the right step -> his big blow is your opening. [read]
4. Sweep + jump + on his head -> the same. [read for the answer; known for the head]
5. Firecracker + man or beast -> he flinches, and the pressure stays. [read]
6. Your own bar full + his next blow -> you are open. [read]
7. Die + rise again -> your own death gives you an advantage. [read]

**3. What the makers said.** One fixed hero let them tune each fight exactly, where earlier games had to serve every
build. Bosses change their beat. Players of less skill can "think about it and play it smart". [read]

**4. What failed.** One plan is best: stay close, parry, press. Large beasts do not fit the rule, and are the weakest
fights. Tools cost a rare token, so players saved them or ran out; the writer asks for a few uses per rest. [read]

**5. How a new player learns.** A man who cannot die, to practise on. [known] Yet the early rise is steeper than in
their older games. [read]

**6. For us.** Carries: **an opening as the thing you build, and health as what makes it stay**. Marked blows with one
right answer each. Warning: one rule for all fights makes all fights one fight.

## 6.4 Shin Megami Tensei and Persona

**1. Where the depth comes from.** Actions are money. Each side has as many **press turns** as fighters. Strike a
weakness or a critical blow: the act costs half. Miss: it costs two. Pass: half. [read] Blocked costs two, and turned
back or drunk in costs the whole side's turn. [known] The foe plays by the same rule. [snippet] You build your party to
have no hole.

**2. Situations.**
1. Foe weak to ice + all strike with ice -> nearly double the acts. [read]
2. Foe whose blow you can **absorb** + he uses it -> his side loses its turn. Your defence is your offence. [known]
3. Your one weak friend + a crowd -> they act twice as often, through him. [snippet]
4. Pass + the right one acts next -> order is a tool. [read]
5. Dodge up + foe misses -> he pays two. [read, from the cost of a miss]
6. Persona: each foe knocked down once only + all down -> a blow by everyone. [read]
7. Persona: one caster with the right element -> he wins alone. [read, as criticism]

**3. What the makers said.** The system was made so that fights would feel less slow than pure turns. [snippet] I found
no talk by its designers on the reasons.

**4. What failed.** Heavy at the door: many edge cases at once, and little room left for other depth. [read] When a
weakness is known, a small fight is a lookup. [known] The simple form loses the shared plan of the team. [read]

**5. How a new player learns.** The marks on the screen shrink as you act, so the cost is seen at once. [read]

**6. For us.** Carries: **the cost of a wrong answer is a turn, not a little health**. Carries: both sides under one
rule. Does not carry: four fighters to command. Warning: weakness tables alone turn to homework.

---

# Group 7. Games I added, and why

## 7.1 Hadean Lands (why: text, one author, strict rules, many recipes)

**1. Depth:** rituals of alchemy from things, words and places. The ship does not hold enough for all rituals at once;
you do some, learn, and set the world back. What you **know** stays. Most puzzles have several answers, and later you
need the other one, since the first uses up what the next ritual wants. [read]

**2. Situations.**
1. Ritual done once + the game remembers -> one command does dozens of steps again. [read]
2. Two rituals + one rare thing -> you must find the second way for one. [read]
3. World set back + you know the word -> the door opens at once. [read]
4. Waste or break anything + reset -> no fear of trying. [read]
5. Early detail that looked useless + a late lack -> the answer. [read]

**3. Maker:** no talk by the author read. **4. Failed:** the web grows too big for notes; a reviewer drew graphs, and a
reader found such graphs unreadable. Almost nobody to talk to. [read] **5. Learning:** one ritual by the book, then with
one thing changed. [known] **6. For us:** carries whole: **do once by hand, then by one word**. Knowledge as the thing
that grows. Does not carry: the size of the web.

## 7.2 Counterfeit Monkey (why: one tool over about 2,000 written things)

**1. Depth:** a tool removes a letter from a thing's name, and the thing changes. One rule, all nouns. [read]

**2. Situations.**
1. Letter off + a noun -> another thing. Wrong guess -> a plain and consistent refusal. [read]
2. Two halves of a tool set apart early (no living things, no ideas) + limits lifted late -> the same rule feels new.
   [read]
3. An odd gun shown early as history + given late -> surprise, prepared. [read]
4. Know what you need but not from what / know the thing but not into what / know the kind only -> three fair sorts of
   puzzle. [read]
5. Any useless product + a line that amuses or reveals -> still a reward. [read]

**3. Maker:** Emily Short: a mechanic should have many forms that can come in slowly, run on general rules, and fail in
ways easy to explain. "Every single thing the player makes should feel like a reward." [read] **4. Failed:** cut: tools
with one use, and a language wand that was fair "but not fun". Four years and more, about 250,000 words of source. Some
things took days and few will see them. Once fluent, she forgot how hard the rule was for others. [read] **5.
Learning:** limits first, lifted later. [read] **6. For us:** the **price list** of a systemic text game by one author.
Carries: limits that lift. Does not carry: 2,000 things.

## 7.3 Kerkerkruip (why: a roguelike fight in prose)

**1. Depth:** each turn: attack, parry, dodge or concentrate, and the other side reacts. Kill a thing and take its
power; kill a greater one and lose the lesser ones. So the **order** of kills is the plan. [read]

**2. Situations.**
1. Small foe first -> a power for the great one; great one first -> the small power is worthless. [read]
2. Concentrate + not being hit -> a stronger next blow; + a hit -> lost. [known]
3. Four foes + you grow tentacles + their own weapons turn on them -> a win the player told as a tale. [read]
4. Item now + worse foe later -> the whole dungeon is one budget. [read]
5. A weapon that rusts + acid or damp things -> choose the tool by the foe. [known]

**3. Maker:** success must come from "smart and daring tactical decisions, not just a matter of luck". [read] **4.
Failed:** too random at first; he changed a die of ten to two smaller ones with a middle. Numbers and prose in one
stream: the reviewer could not attend to either. Side panels helped. [read] **5. Learning:** an easy mode that rises as
you win. [read] **6. For us:** carries: the ordered kill; **numbers out of the prose**, and narrow luck.

## 7.4 Darkest Dungeon (why: fights in a line, no map, and a mind that breaks)

**1. Depth:** four places in a row on each side. Each skill works from some places and on some places. [known] Strain is
a second health, for the mind. At the limit a hero breaks, or rarely rises. [known]

**2. Situations.** [known unless marked]
1. Pull the back one to the front -> its skills do not work there.
2. Push one of yours back -> he cannot do what he is for.
3. Broken hero + others near -> he speaks, and they strain as well.
4. Dead body keeps its place + back rank out of reach -> you must clear it, push, or reach over. [read for the block]
5. Light low + greed -> more loot, more strain.
6. Bleed, then guard -> harm on a clock while you only live.

**3. Maker:** "Heroes are human" was the core; the model was a soldier in a war drama who breaks. That part hardly
changed in a year of public testing. [read] **4. Failed:** corpses and heart attacks came in July 2015 and split the
players in half; in August a switch let them turn both off. The makers said they had not been tuned enough. [read] The
late game repeats. [known] **5. Learning:** two heroes, one road, then loss. [known] **6. For us:** carries: **two
ranks** (at hand, behind) are as much place as text needs; strain shown by speech. Warning: a rule added late that takes
away a loved plan is felt as theft.

---

# Across the games

(This part was written before I read our own design. The judgements are mine unless a tag says otherwise; the facts
behind them are in the game sections above.)

## A. Patterns that several games share

| # | Pattern | Seen in | Why it works |
|---|---|---|---|
| A1 | **Things answer to properties, never to named things.** | Brogue's 22 flags, Noita's tags, Deus Ex's bullet, the Zelda elements, Qud's parts | A new thing joins every old rule on the day it is made |
| A2 | **The table is cut on purpose.** | Zelda bans material to material; Prey bans glue on glue | Depth needs few kinds of meeting, each sure, and not all meetings |
| A3 | **Rules do not ask who.** | NetHack's corpse, Spelunky's arrow trap, press turns, Qud's minds | Each rule is used twice: for you and against you |
| A4 | **You can see the state before it matters.** | Thief's light gem, intents, Into the Breach, the marked blows of Sekiro | A surprise you could have seen is a lesson. One you could not have seen is a cheat |
| A5 | **One strong fact in every verb.** | Cockatrice corpse, Underworld's runes, the letter remover | Cheaper than many weak facts, and it is retold |
| A6 | **Bad things are useful.** | Brogue's harmful potions, NetHack's curses, Slay's burnt cards | Doubles the worth of each item without a new one |
| A7 | **The foe has a next act, and you change it.** | Into the Breach, Slay the Spire, Monster Hunter, press turns | Defence becomes a verb with an aim |
| A8 | **An opening is built, then spent.** | Posture, sleeping beast + bomb, broken guard, press turns | Gives a fight a shape: build, spend, recover |
| A9 | **One store pays for two wants.** | Souls' breath, Cogmind's matter, Slay's energy, Brogue's enchant scrolls | Each act is also a thing not done |
| A10 | **Each tool has a use outside the fight.** | Glue gun, rope arrow, fire everywhere, Qud's liquids | Half the writing, and the world feels like one place |
| A11 | **Lasting loss of a verb, not of a number.** | Dwarf Fortress wounds, Cogmind's parts, broken monster parts | A lost hand is a story. Minus four health is not |
| A12 | **Foes are questions; the set of foes is a syllabus.** | Monster Hunter, Slay the Spire, DCSS | Stops one plan from answering all |
| A13 | **A clock, soft or hard, outside the fight.** | Cogmind, Spelunky's ghost, Brogue's food, rotting corpse | Without it, patience beats every rule |
| A14 | **Old facts read by new systems.** | Dwarf Fortress' wet feet, blood in Thief and Divinity | The best surprises were never planned as pairs |

## B. Patterns that conflict

| Pull one way | Pull the other | Who chose what | My ruling for text and one author |
|---|---|---|---|
| **Tell all** (Into the Breach, DCSS) | **Let them find out** (NetHack, Qud, Underworld) | DCSS: a secret is nice once, a clear rule again and again | Tell the **rule** and the **state**. Hide only **which things meet where**. Record each find |
| **No luck** | **Surprise** | Into the Breach has sure results but chance in the set-up | Put luck in what comes at you, not in whether your plan works: foes' plans, place, weather and hour, all seen before the act |
| **Simulate** | **Play well** | Noita and Dwarf Fortress both say the model may get in the way | Model only what a line will show |
| **Leave exploits in** (Dishonored, ADOM) | **Close them** (NetHack, Slay, DCSS) | The split is clean: joys done **once** were left in; safe loops were closed | Keep the clever act. Close the act that is better the more often it is done |
| **Loss that lasts** | **Trying things freely** | Hadean Lands resets; roguelikes do not | Let the **trying** be cheap in quiet rooms, and the **choice** dear in danger |
| **Many builds** (Souls, ToME) | **One tuned hero** (Sekiro) | Miyazaki's team says the fixed hero let them tune | With many trees, tune foes to **kinds of answer** and not to trees |
| **Weakness tables** | **Discovery** | Press turns: after the first time it is a lookup | A weakness should come from a **state you can make**, not from a list for each foe |
| **Foes as players do** | **Foes that are fair** | DCSS: rules match, but "secondary to gameplay" | Same actions; but a foe's strong act is announced a round before, and yours need not be |

## C. The cheapest rules per surprise

"Cost" is code, then written lines. "Yield" is my judgement from the situations above.

| Rank | Rule | Code | Words | Yield | From |
|---|---|---|---|---|---|
| 1 | **Triggers do not ask who** (traps, alarms, fire, floor states) | tiny | none | very high | Spelunky, NetHack |
| 2 | **The foe's next act is a line, and its target can change** | small | one tell for each act | very high | Into the Breach, Slay |
| 3 | **Fire, water, cold, shock on a few materials**, with Zelda's ban | small | one line for each **state**, not each pair | very high | Zelda, Brogue |
| 4 | **Noise goes through exits** and somebody comes | small | one line per loudness and per mood | high | Thief, DCSS |
| 5 | **Any harmful thing can be thrown, poured or given** | small | one line for each way | high | Brogue, NetHack |
| 6 | **A store that is health for one and harm for another** | tiny | few | high | Divinity's undead |
| 7 | **Each use makes the next one weaker** on that foe | tiny | one line: "it is ready for that" | high, as it forces a second idea | Monster Hunter |
| 8 | **Wounds that take away a verb** | medium | one per verb lost | high | Dwarf Fortress, Cogmind |
| 9 | **Done once by hand, then by one word** | medium | none | high over time | Hadean Lands |
| 10 | **A false or second self, a linked pair** | medium | few | high but rare | Dishonored |
| 11 | Full liquids, heat and materials | very large | very many | low in text | Dwarf Fortress, Noita |

**What makes rows 1 to 7 cheap:** the words hang on the state or on the way, and never on the pair.

## D. The known ways depth dies

| # | Death | Case | Cure seen |
|---|---|---|---|
| D1 | **One best opener** before each fight | Haste in DCSS (removed); barrels in BG3; hide and shoot | Remove it, or make preparing cost time, noise or goods |
| D2 | **One best answer** in each fight | Roll in Souls; parry in Sekiro; firecracker | Foes that punish it; growing resistance |
| D3 | **The safe loop** | Pudding farm, training room, ghost gems, item-making 150,000 times in ADOM | Growth from a **new** thing and never from a repeated one |
| D4 | **The locked gate** | Divinity 2's two armours | States always land, in a weaker form if need be |
| D5 | **Hoarding** | Sekiro's tokens, potions everywhere | Few uses that come back with rest; rot; limit on carrying |
| D6 | **Unseen state** | Thief before the light gem; Slay's hidden acts; Nocturne's edge cases | Show it where the eye already is |
| D7 | **The chore** | Identify, weight, food, disarm in DCSS | If there is no choice, do it for the player or cut it |
| D8 | **The required kit** | NetHack's two shields against all | Never make a threat with one answer that must be owned |
| D9 | **Noise** | Burning floors in each fight; numbers mixed into prose in Kerkerkruip | One floor state; one line per act; numbers apart |
| D10 | **The fixed question** | Tears' flying bike | Change the question: rescue, hold, carry, escape, be seen, be unseen |
| D11 | **Punished fun** | Dishonored's good ending | Do not judge the tool; judge the deed |
| D12 | **Dead nouns** | Deus Ex's telephones | Each noun answers, or it goes |
| D13 | **Points spent blind** | System Shock 2, Arx | Try before you buy; allow unlearning at a price |
| D14 | **Too many buttons** | ToME | Few ready at once; the page offers what fits now |
| D15 | **Helpers that win or are in the way** | Brogue and Cogmind allies | Helpers with one job each |


---

# Against our own design

Read after the research: [combinations and actions](../design/combinations-2027-01-01.md) (called C below) and [skill
trees](../design/skill-trees-2026-12-31.md) (called T). Where they lean on it I also read parts of the [combat
round](../design/combat-round-2026-12-31.md) (called R). Nothing of this has been played. All judgements are mine. D1 to
D15 are the ways depth dies, above. "I found none" means: not in those files.

## E. The short verdict

The base is right, and righter than most of these games began: states and not pairs, the same rules for both sides,
places that take part, a refused move that costs nothing, no page of combinations. Keep all of it.

Five things are wrong or thin, in this order:

1. **The fight asks one question.** A foe has one big attack, so one tell and one right answer.
2. **Steadied is a gate like the two armours of Divinity 2.** Fourteen sources of control compete for one slot in a
   six-round fight.
3. **Patience costs nothing.** I found no price for waiting, and much of C is won by waiting.
4. **Growth by repeated use and repeated wins** is the best-proven failure in this study.
5. **Too much, too soon:** 22 states, 38 actions, 148 boxes and a table "with no blank". Depth came from cutting the
   table.

## F. What our design lacks

| # | Lack | Evidence | What to add | Cost |
|---|---|---|---|---|
| F1 | **More than one tell for a foe.** R gives a person one `attack.big`, warned in 35% of rounds. A median fight is six rounds: one or two questions, always the same | Monster Hunter: a set of tells, each with its answer. Sekiro: jump, step, flee. Slay: a plan for each turn | Make `attack.big` a **short list**. A foe worth meeting twice has two or three big acts with **different** right answers: one to guard, one to break, one to step away from, one that is a grab. Decide the shape before the moves are built | small now, dear later |
| F2 | **Turning a blow onto someone else**, early. C has it (rows 7, 9, 14) but at steps 5 to 7 | Into the Breach's whole depth; NetHack's conflict; Spelunky's arrow trap | One general rule at step 3: a wound-up blow lands on whoever **stands there when it lands**. Step aside, Shove and Hold then all work with no more rules | small |
| F3 | **A price for time.** "Wait for the frost", "starve them", a cellar "made in a week" | Cogmind, Brogue, Spelunky's ghost; Hadean Lands shows the other way: free time, scarce things | The place must move on while you wait: foes change the watch, get help, leave, finish what they came for. One line per place, written as "if you take until morning" | small code, some words |
| F4 | **A mind with steps that anybody can hear.** Unseen is on or off; mood is a Listener's box (Feel a mood) | Thief: hiding did not work in test until state was shown; guards speak it | Calm, uneasy, searching, sure: four steps, each **heard by all** in a line. The Listener hears why, or one step sooner | small code, 4 shared lines |
| F5 | **Near and behind.** Archers "behind" and friends who "cover" are named, but reach is only a matter of Aloft | Darkest Dungeon: a row is as much place as a fight needs | Do not add a state. Widen Aloft to **Out of reach**: in the air, on a ledge, behind a friend. One rule, three sources, and the thin state is thin no more | small |
| F6 | **Harm for one that is health for another** | Divinity's undead; press turns' absorb | A foe may be **fed** by a state: a fire thing mends while Burning, a marsh thing while Wet. It turns a player's habit against him | tiny |
| F7 | **Loss of a verb.** All our states end. Nothing stays | Dwarf Fortress wounds, Cogmind's parts, the cut tail | For foes first: a wound takes away **one of its big acts** for good. It joins F1. For the player: one lasting hurt after a fall, mended by a Healer, is for play to decide | medium |
| F8 | **Resistance that grows with use.** C puts "foes learn" in the depth bar with "nothing" built | Monster Hunter's flash; the one best trick in Sekiro and Souls | The third time a trick is used on a kind of foe it gives less, and a line says so. It is the cheapest cure for a best trick. Give it a step | tiny |
| F9 | **A different question per fight.** In the parts of R I read, a fight ends by a death or a flight; C adds a few dares and truces | Tears' flying bike; BG3's first boss (see the [BG3 note, section 7](baldurs-gate-3-lessons-2026-11-04.md#7-handcrafted-encounters-and-the-environment-as-a-tool)) | A rule for authors: one fight in three has another end (hold, carry out, stop the bell, do not wake) | words only |
| F10 | **Do it once by hand, then by one word** | Hadean Lands; DCSS on chores | A recipe, a walk or a mending done once is one press after. The journal line in T already marks the first time | medium |

## G. What our design has that failed elsewhere

| # | Ours | Failed where | How bad |
|---|---|---|---|
| G1 | **Steadied refuses all four controls for three rounds.** Break in round 1, Off balance in 2, Steadied in 3 to 5: in a six-round fight that is one control, perhaps two. By T's matrix, Stunned has two box sources, Held six, Asleep three, Afraid three: 14 kinds of cleverness for one slot. After the first, "Steadied" is a wall that says no | Divinity 2's armour: the fun skills wait, and mixed parties die out. Its makers are dropping it | High. The danger it stops (endless stun) is real, so it needs another shape, not removal |
| G2 | **Practice grows by wins and by use** | ADOM's item-making; Dwarf Fortress' training room; NetHack's pudding; DCSS forbids it by law | High. "A foe worth experience" does not stop it: the same worthy foe may be met again and again. "Real use" of a craft is still a loop |
| G3 | **"The full table has no blank"** (C, depth bar 1): 22 states on person, beast, thing, room and door is 110 squares | Zelda forbids the largest square. Prey forbids glue on glue. Noita and Dwarf Fortress both warn that the model can get in the way | High in words. An author's year would go into squares such as "a Hushed door" |
| G4 | **Combinations written as puzzles.** I read at least twelve rows of C (46, 54, 64, 65, 72, 76, 77, 78, 79, 89, 94, 100) as one-off scripts and not as rules meeting: a captain's whistle, a crate by carter, rats that bring a snake | Deus Ex: special cases were where players felt robbed. Counterfeit Monkey cut tools with one use | Middle. They are good **stories**. Counting them as depth hides how few rules carry the rest |
| G5 | **An action is offered only where it can work** (C, section 2) | Press turns: once the answer is shown, the fight is a lookup. Counterfeit Monkey and Zelda let you try and fail | Middle. If "Pour" appears only where pouring matters, the page solves the puzzle |
| G6 | **Immunities and habits are read by a skill** (Read the quarry, Feel a mood) | Into the Breach shows all; Thief failed until it showed state; Nocturne is heavy at the door | Middle |
| G7 | **The Blinded cannot read a warning.** Foes may douse your lamp (C 113) | Noita's deaths from off the page. Slay sells this blindness for a prize; it does not inflict it | Middle. A blow nobody announced, in text, is a cheat |
| G8 | **Helpers in a doorway.** T says so itself: a friend who takes no harm is a wall | Brogue and Cogmind allies | T already blocks it. Hold that line |
| G9 | **Hide, strike, slip away, repeat** | BG3: hide and shoot beats the game as designed; Thief: waiting in the dark | T marks it "not yet designed in full". F3 and F4 are the cure: a camp that has lost a man is **searching**, and does not go back to calm the same night |
| G10 | **A belt of draughts**, marked as at risk in T | ToME replaced its potions by a limit of the body; NetHack's kit | Middle. Decide before step 1 teaches players to stock up |
| G11 | **Eight ready, changed at a fire or bed** | BG3's free rests: a limit that is free to reset is no limit | Low alone, high with free waiting. Changing must cost the night, in a world where the night matters (F3) |
| G12 | **Hit chance and short fights.** In R a player who only waits still wins 63% against the boar, and the reader wins 93%. Good. But a plan can fail at the last swing by luck | Kerkerkruip's first version; Into the Breach removed it | Low. Cure below (H5) |

**What the numbers in R already prove.** No single move comes near the reader; always guarding is worse than waiting.
That is rare this early, and it is the test these makers wish they had run. But "fill the queue and clear it on a
warning" does exactly as well as reading each round. So the only decision in the fight is the warning. This is why F1 is
first.

## H. Rules to change, add and cut

### Change

| # | Rule now | Change to | Evidence |
|---|---|---|---|
| H1 | One `attack.big` for a person | A list of one to three, each with its warning, its steps and its chance; the foe never repeats the last one more than once | F1 |
| H2 | Steadied refuses Stunned, Held, Asleep and Afraid alike | Steadied refuses **the same one again**. A different control still lands, **shorter** (it breaks a wind-up, or slows one round). Each control in one fight is weaker than the last; after the third, nothing until the fight ends. Let the fight tool hunt for a chain before it ships | G1 |
| H3 | Practice by wins and by real use | Practice by **new** things: the first wins against each kind of foe, each new way of winning, each new recipe, place or season. The same again gives nothing, and the page says so. The teacher's bout gives once per lesson | G2. This touches the [owner's decision on fighting skills](../decisions/owner-decision-fighting-skills-2026-12-31.md), so it is the owner's to rule |
| H4 | Every square of the table filled | Three short tables. **Elements** (Wet, Burning, Chilled, Oiled, shock, smoke, scent) act on all holders. **Body and mind** states act on the living only. **Things never change things**: only an element does. One shared line for each element on each kind of holder | G3 |
| H5 | Swings and moves share a hit chance | **A blow whose state was set up does not miss.** T has this for Aimed shot on the Held; make it the general rule. The plan then buys certainty | G12 |
| H6 | Actions offered only where they work | Offered by **kind of thing**, never by use: anything that holds liquid can be poured on anything here. If nothing comes of it, one plain shared line | G5 |
| H7 | Read the quarry shows immunities | Each refusal tells its reason once, free, to all, and is kept in notes. The skill tells it **before** | G6 |
| H8 | The Blinded cannot read a warning | They get the warning by ear, without its kind: "something draws back to strike". Danger is known, the answer is a guess | G7 |
| H9 | Foes have at most two tricks | Two **states** is right; but count big acts apart (H1) | F1 |
| H10 | The order: turned blows at 5 to 7, moving fights and falls at 9 | Turned blows and one ledge at step 3. Water, fire and who-stands-there are the cheapest surprises in the study and should be met in the first good fight | ranks 1 to 3 of the cheap list |

### Add

1. F1, F2, F3, F4, F6 and F8. They cost little code and few words. F7 and F10 after step 3 is played. F5 as a wider
   Aloft.
2. **A floor holds one element at a time.** Oil and water do not both lie there; the later one wins or they react.
   Divinity and the page both ask for it.
3. **A limit on what one page must hold.** Magic's "board complexity" is what drives new players off. First guess: in a
   fight, no more than one place property, one state for each body shown, and one warning. The rest is a press away. It
   is a limit for authors and a check for the compiler.
4. **Two more tests for the depth bar.** *Say why:* after each loss the player names the cause from the page alone
   (Miyazaki, Into the Breach). *Clever beats patient:* for each step's problem, the clever way is faster or cheaper
   than waiting or repeating.
5. **A chosen first hour.** A closed place with one of each element rule, a goal and no method, built **last** (Zelda's
   plateau, Souls' first level). C says no combination is ever needed for the story. Keep that. But then most players
   will never make one unless the first hour makes the clever way also the **easy** way.

### Cut or hold back

| What | Why |
|---|---|
| **The list of 120 as a measure.** Keep it as tests and as ideas for authors. The twelve script rows go to an authors' list | G4. A count of pairs (140, 120) is what Slay's makers would call chaff until play shows which are used |
| **Actions: start with twelve**, not 38: Pour, Throw, Push over, Block, Tie, Cut, Cover, Hide, Shove, Step aside, Make a noise, Show | ToME's buttons; Magic's rule that complexity must earn its place. Twelve verbs on many nouns is how NetHack's depth is built |
| **Merge:** Drag with Carry; Mimic with Make a noise; Plant with Hide; Leave a smell with Lay a trail; Lie low with Step aside | One verb with a second life (T, principle 1) beats two thin verbs |
| **Hold back:** Play dead, Hold your breath, Trade places, Dare, Dig, Turn the water, Bring it down, Lay a word, until a played step asks for them | Each needs its own rule on both sides |
| **Poisoned, if nothing reads it by step 6;** and Chilled the same | T's own test for dead depth (4.3) |
| **Masters and the third box of each line** until the first two are played | DCSS's change log: what was added early was taken out late, with complaint. Darkest Dungeon: a late loss feels like theft, so add late and not take away |
| **"No practice from a foe that could not strike back": keep**, but let the first time still write its line in the journal | Without it, a safe loop (D3). With only a refusal, a clever act is punished (D11) |

## I. What each step should be made to prove

| Step | The one thing to learn from play | Stop if |
|---|---|---|
| 1 | Do players try things on things when nobody tells them to? | They only press what is new on the page |
| 2 | Do four elements on plain things give chains that nobody listed? | All chains seen are rows of C |
| 3 | Do two or three tells with different answers keep the sixth boar interesting? | One answer wins more than half of the fights |
| 5 | Is a long move ever worth it while a pack is there? | Players line up only one-round moves |
| 6 | Are foes' tricks read as lessons, or as cheats? | A tester cannot say why he lost |
| 7 | Does a friend make more decisions, or fewer? | The best play is to stand behind him |
| 9 | Does the moving fight make the map matter? | All fights are led to one best room |

## J. Where this study is weak

- Much on Souls, Monster Hunter, BG3, Arx, Magic and Persona is [known], and not read at a source. Treat those rows as
  informed opinion.
- "Cheapest" and "yield" are my ranking, from the situations listed. Nobody has measured them.
- Most of these games have pictures. The text games here (Hadean Lands, Counterfeit Monkey, Kerkerkruip) are few and
  small. Text fights with real depth are mostly MUDs: part B.
- Makers' own accounts are told after success. Only the change logs (DCSS, NetHack, Brogue) show what was wrong as it
  happened, so I weigh them most.

**Pages that could not be read,** and what I used in their place: GameSpot, GamesBeat, ModDB, MegaTen wiki, Game8, Giant
Bomb, Siliconera and RPG Codex refused; the Brogue fan wiki, one Noita page and one RPG Site interview were missing or
closed; three Dwarf Fortress wiki pages were over their limit; two Cogmind design posts timed out; the Darkest Dungeon
corpse post failed on its certificate; several PC Gamer pages came back cut short. The GDC talks (Zelda, Noita, Into the
Breach, Slay the Spire, Darkest Dungeon, Divinity) are video with no text I could read: I used reports of them. No
designer's account of Press Turn was found.

---

# Sources

Each was read unless marked (snippet), which means only a search result was seen.

**NetHack.** [Cockatrice corpse](https://nethackwiki.com/wiki/Cockatrice_corpse), [Elbereth](https://nethackwiki.com/wiki/Elbereth),
[Pudding farming](https://nethackwiki.com/wiki/Pudding_farming), [Price identification](https://nethackwiki.com/wiki/Price_identification),
[Ascension kit](https://nethackwiki.com/wiki/Ascension_kit), [Salon, 2000](https://www.salon.com/2000/01/27/nethack/),
[change file 3.6.0](https://raw.githubusercontent.com/NetHack/NetHack/NetHack-3.7/doc/fixes3-6-0.txt).

**Dungeon Crawl Stone Soup.** [Manual](https://raw.githubusercontent.com/crawl/crawl/master/crawl-ref/docs/crawl_manual.rst),
[change log](https://raw.githubusercontent.com/crawl/crawl/master/crawl-ref/docs/changelog.txt).

**Brogue.** Source: [Globals.c](https://raw.githubusercontent.com/tmewett/BrogueCE/master/src/brogue/Globals.c),
[Rogue.h](https://raw.githubusercontent.com/tmewett/BrogueCE/master/src/brogue/Rogue.h),
[GlobalsBrogue.c](https://raw.githubusercontent.com/tmewett/BrogueCE/master/src/variants/GlobalsBrogue.c),
[change log](https://raw.githubusercontent.com/tmewett/BrogueCE/master/CHANGELOG.md);
[Steam thread](https://steamcommunity.com/app/506870/discussions/0/350543738457605069/),
[Roguelike Radio](http://www.roguelikeradio.com/2011/10/interview-brian-walker-aka-pender.html), [Wikipedia](https://en.wikipedia.org/wiki/Brogue_(video_game)).

**Caves of Qud.** [Unity: systems-driven design](https://unity.com/resources/systems-driven-design-in-caves-of-qud),
[Game Developer](https://www.gamedeveloper.com/design/encouraging-player-creativity-in-caves-of-qud),
[podcast transcript](https://softwareengineeringdaily.com/wp-content/uploads/2025/01/SED1801-Caves-of-Qud.txt), wiki:
[Liquid](https://wiki.cavesofqud.com/wiki/Liquid), [Nano-neuro animator](https://wiki.cavesofqud.com/wiki/Nano-neuro_animator),
[Cloning draught](https://wiki.cavesofqud.com/wiki/Cloning_draught), [Warm static](https://wiki.cavesofqud.com/wiki/Warm_static);
[RPGFan](https://www.rpgfan.com/review/caves-of-qud/) (snippet).

**Cogmind.** [Interview](https://www.gamedeveloper.com/design/-play-87-interview-with-josh-ge-creator-of-cogmind),
[food clocks](https://www.gridsagegames.com/blog/2014/12/importance-roguelike-food-clocks/).
**ADOM.** [Interview with Thomas Biskup](https://www.gamedeveloper.com/design/-play-86-interview-with-adom-creator-dr-thomas-biskup).
**Tales of Maj'Eyal.** [Inscriptions](https://te4.org/wikiold/inscriptions), [Wikipedia](https://en.wikipedia.org/wiki/Tales_of_Maj%27Eyal).

**Dwarf Fortress.** [Making of](https://www.gamedeveloper.com/design/interview-the-making-of-dwarf-fortress),
[Q&A with Tarn Adams](https://www.gamedeveloper.com/design/q-a-dissecting-the-development-of-i-dwarf-fortress-i-with-creator-tarn-adams),
[Stress](https://dwarffortresswiki.org/index.php/Stress), [Danger room](https://dwarffortresswiki.org/index.php/Danger_room),
[Catsplosion](https://dwarffortresswiki.org/index.php/Catsplosion) (snippet).
**Noita.** [Road to the IGF](https://www.gamedeveloper.com/game-platforms/road-to-the-igf-nolla-games-i-noita-i-),
[reactions](https://noita.wiki.gg/wiki/Documentation:_Reaction) (snippet), [Wikipedia](https://en.wikipedia.org/wiki/Noita_(video_game)) (snippet).

**Zelda.** [Thumbsticks on the chemistry engine](https://www.thumbsticks.com/gdc-17-breath-of-the-wild-science-lies),
[Thumbsticks on breaking conventions](https://www.thumbsticks.com/gdc-17-breaking-conventions-breath-of-the-wild),
[Engadget](https://www.engadget.com/2017/03/12/breath-of-the-wild-gdc-talk/),
[five lessons](https://www.gamedeveloper.com/design/5-design-lessons-learned-from-i-the-legend-of-zelda-breath-of-the-wild-i-),
[Tears' physics](https://www.gamedeveloper.com/programming/how-nintendo-did-the-impossible-with-tears-of-the-kingdom-s-physics-system),
[the air bike](https://automaton-media.com/en/?p=19474) (snippet),
[Ultrahand debate](https://www.zeldadungeon.net/daily-debate-did-nintendo-maximize-ultrahands-potential/) (snippet).

**Divinity and Baldur's Gate 3.** [PC Gamer: elemental interactions](https://www.pcgamer.com/games/rpg/larian-design-lead-on-divinity-combat-the-big-thing-that-is-coming-back-is-the-elemental-interactions/),
[PC Gamer: armour goes](https://www.pcgamer.com/games/rpg/divinity-will-officially-wave-goodbye-to-original-sin-2s-broken-armour-system/) (snippet),
[barrels](https://www.pcgamer.com/baldurs-gate-3-player-uses-barrelmancy-to-explosively-murder-an-act-3-boss-and-avenge-karlach) (snippet).

**Immersive sims.** [Ultima Underworld, The Digital Antiquarian](https://www.filfre.net/2019/01/life-off-the-grid-part-1-making-ultima-underworld/),
[Wikipedia](https://en.wikipedia.org/wiki/Ultima_Underworld:_The_Stygian_Abyss);
[Thief: stealth](https://www.gamedeveloper.com/design/building-the-original-i-thief-s-i-revolutionary-stealth-system),
[Thief postmortem](https://www.gamedeveloper.com/design/postmortem-i-thief-the-dark-project-i-);
[System Shock 2 postmortem](https://www.gamedeveloper.com/design/postmortem-irrational-games-i-system-shock-2-i-);
[Deus Ex postmortem](https://www.gamedeveloper.com/design/postmortem-ion-storm-s-i-deus-ex-i-), [Harvey Smith's lecture](http://www.witchboy.net/?p=22);
[Prey's glue gun](https://www.pcgamer.com/the-making-of-preys-gloo-cannon) (came back cut short).

**Small rules.** [Spelunky](https://www.gamedeveloper.com/design/how-i-spelunky-i-s-designer-set-out-to-create-complexity-with-simplicity);
Into the Breach: [Road to the IGF](https://www.gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-),
[clarity](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-),
[what was cut](https://www.pcgamer.com/into-the-breach-originally-had-city-building-and-tech-trees-creators-reveal);
Slay the Spire: [data and balance](https://www.gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder),
[Road to the IGF](https://www.gamedeveloper.com/disciplines/road-to-the-igf-mega-crit-games-i-slay-the-spire-i-),
[Intent](https://slaythespire.wiki.gg/wiki/Intent), [perfect information](https://ignarts.dev/blog/slay-the-spire-enemy-intents),
[Runic Dome](https://slaythespire.wiki.gg/wiki/Runic_Dome) (snippet), [GDC talk summary](https://podwise.ai/episodes/1459444) (snippet);
Magic: [New World Order](https://magic.wizards.com/en/news/making-magic/new-world-order-2011-12-05),
[Lenticular Design](https://magic.wizards.com/en/news/making-magic/lenticular-design-2014-03-31).

**Telegraph and answer.** [Monster Hunter, Vice](https://vice.com/en/article/the-developers-of-monster-hunter-explain-what-its-like-to-build-monsters),
[Game Informer](https://www.gameinformer.com/b/features/archive/2015/02/26/looking-back-at-10-years-of-monster-hunter-with-its-producer-capcom-game-informer.aspx) (snippet);
[Miyazaki on difficulty](https://gameinformer.com/interview/2024/06/24/from-softwares-hidetaka-miyazaki-discusses-his-approach-to-difficulty),
[Dark Souls Design Works](https://darksouls.wiki.fextralife.com/Dark+Souls+1+-+Design+Works+Interview);
Sekiro: [PlayStation blog](https://blog.playstation.com/2018/07/13/interview-miyazaki-on-the-limbs-and-lore-of-sekiro-shadows-die-twice/),
[Game Informer](https://www.gameinformer.com/index.php/2019/01/14/sekiro-shadows-die-twices-new-combat-options-means-bosses-are-a-little-different),
[How I broke Sekiro](https://www.gamedeveloper.com/design/how-i-broke-sekiro-shadows-die-twice);
Press turns: [evolution of a mechanic](https://gamedeveloper.com/design/the-evolution-of-a-mechanic),
[battle system guide](https://samurai-gamers.com/shin-megami-tensei-iii-nocturne-hd-remaster/battle-system-4/),
[Wikipedia](https://en.wikipedia.org/wiki/Shin_Megami_Tensei_III:_Nocturne) (snippet).

**Added games.** [Hadean Lands](https://emshort.blog/2014/10/30/hadean-lands-andrew-plotkin/);
[Counterfeit Monkey: puzzles and toys](https://emshort.blog/2013/01/24/making-of-counterfeit-monkey-puzzles-and-toys/);
Kerkerkruip: [2011](https://emshort.blog/2011/10/09/if-comp-2011-kerkerkruip/), [2014](https://emshort.blog/2014/02/13/kerkerkruip-revisited/),
[IFWiki](https://www.ifwiki.org/Kerkerkruip); Darkest Dungeon: [PC Gamer](https://www.pcgamer.com/au/how-darkest-dungeon-got-inspiration-from-band-of-brothers-and-aliens/),
[Kotaku](https://kotaku.com/darkest-dungeons-harrowing-journey-through-early-access-1766723866).

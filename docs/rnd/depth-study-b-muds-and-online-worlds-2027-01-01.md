# Depth study, part B: MUDs and online worlds

Date: 2027-01-01. Parts A and C cover other games. This part asks where depth came from in the worlds that ran on
text and timers, what combinations players really used, what beat them, and what can live on a phone with one player
and one author.

**How to read the marks.** [read] = the page was read for this study. [snippet] = only a search excerpt was seen.
[known] = from general knowledge, no source found. Forum posts and player wikis can be wrong; they are good evidence of
what players did and poor evidence of exact numbers. Where nobody wrote a thing down, it says *unknown*.

**What the repository already held** and this file does not repeat: the formulas in
[LegendMUD system](../reference/legendmud-system.md), and the Ultima Online, Star Wars Galaxies and "laws" notes in
[Koster design lessons](koster-design-lessons-2026-10-15.md) and its research notes.

**The six questions** asked of each game: (1) the rules the depth comes from; (2) combinations, and what beat them;
(3) what the makers said; (4) what failed; (5) how it was learned; (6) what carries over to us.

---

## 1. LegendMUD

The richest sources are the game's own [old website](https://archive.legendmud.org/) (staff lectures and about 1,600
player discussion threads, 1996 to 2002), the [official wiki](https://www.legendmud.org/index.php/Main_Page), and the
player-run [LegendHUB wiki](https://www.legendhub.org/). The help files themselves can only be read by logging in, so
they were not read.

### 1.1 The rules its depth comes from

**A. Magic is a small grammar, not a list.** [read: [Magic](https://www.legendmud.org/index.php/Magic),
[mage guide](https://www.legendhub.org/wiki/details.html?id=734)] You do not learn spells. You learn words, and a
spell is one to three words chanted at a target.

- Every mage has the verbs Know and Conceal. Then a mage must choose **one** pair for life: Create and Destroy
  ("create mage") or Cause and Remove ("cause mage").
- First-circle words are verbs. Second-circle words are ideas: Motion, Light, Wellness, Protection, Illness, Power,
  Time, Person. Third-circle words are the elements and the great things: Fire, Water, Air, Earth, Object, Life, Death,
  Energy, Greater.
- **"2c" and "3c"** mean a mage who stopped at second-circle words, or went on to the third. This is the distinction
  the owner remembers. Third circle can be learned only from one home town (Agrabah). [read]
- Cost: a first- or third-circle word costs 1 practice, a second-circle word 2. [read] Second-circle words open at
  about level 2 with Mind 45 to 50; Fire at level 15 with Mind 60; Life, Death, Energy and Greater at level 25 with
  Mind 60 and a second stat. [read]
- So about 23 words give over 150 spells. [read] Players worked out the whole space in 1997: 684 possible
  combinations for one mortal school, most of which do nothing. [read: [thread](https://archive.legendmud.org/Community/discuss/discussion_97/disc_97_113.html)]
- The spellbook records any combination you have tried, even one that failed. So experiment leaves a trace. [read]

Why this is deep and cheap: the meaning of a word carries over. "Destroy the movement of light" is *dispel illusion*.
"Create the movement of light" is a cloud of butterflies. "Create light person" is a *doppelganger*. Swap Remove for
Cause and *cure blindness* becomes *blindness*. [read] A player who knows six words can guess a seventh spell.

| Spell | Words | Circle, school | What it does to the other rules |
|---|---|---|---|
| Stun | conceal + light + illness | 2c, both | compares the caster's Mind with the target's |
| Paralyze | destroy + motion | 2c create | cannot act |
| Hide / Sneak / Vanish | conceal / + motion / + greater | 1c / 2c / 3c | unseen: first blow, and no scripted challenge at the door |
| Flight | create + person + air | 3c create | cross water, lava, gaps |
| Fly | remove + person + earth | 3c cause | the same end from the other school |
| Dispel magic | destroy + energy | 3c create | strips a magic effect, good or bad |
| Dispel illusion | destroy + motion + light | 2c create | kills doppelgangers and false weapons |
| Blind / cure | cause or remove + power + light | 2c cause | target cannot aim, re-equip, or find the way |
| Idiocy, Clumsiness, Weaken | remove + time, motion or power + person | 2c cause | lowers Mind, Dexterity, Strength |
| Bind | remove + motion + motion | 2c cause | target cannot leave the room |
| Walls of fire, fog, stone, wind | create + protection + X | 3c create | shut an exit |
| Water walk / sustained breath | know + motion or protection + water | 3c | rooms become passable |

Sources: LegendHUB [Create list](https://www.legendhub.org/wiki/details.html?id=695),
[Cause list](https://www.legendhub.org/wiki/details.html?id=694). [read] Some English glosses of the words are worked
out from the spells rather than quoted.

**B. Stats are gates, and gates can be attacked.** [read] Skills and words have minimum stats. Fall below the minimum
and the skill is gone until the stat comes back. Worn gear raises stats, so a build is a way of meeting several gates
at once. And since a spell can *lower* a stat, a spell can take away a skill. This is the single best rule in the game.

**C. Posture is a multiplier, and everyone shares it.** [read: staff notes and
[grouping lecture](https://archive.legendmud.org/Community/lectures/grouping.html)]

| State | Put there by | Effect (years differ) |
|---|---|---|
| Stunned, asleep, paralyzed | stun, headbutt, paralysing backstab, sleep | all blows hit; double damage in the 1990s, +33% later, +66% from 2017 |
| Knocked down | bash, topple, gust of wind | +25% to +33% damage; no skills, spells or flight until up |
| Dancing | entrance (a bard's song) | +2/3 damage; can flee, cannot use skills |
| Blind | blindness, blinding flash | worse armour, cannot start an attack, lost when fleeing |

Each skill has a further small rule for how it meets a state. In the staff's own lecture: a kick hits a stunned
target for double **but wakes it**; bash and shooting wake it; spells and a war cry do not. You cannot entrance
someone already stunned. You can backstab again if a stun outlasts the fight. [read] These little "does it wake
them?" answers do more for depth than any damage number.

**D. Time.** There are no shared rounds. Each fighter has a separate delay. Success at bash costs 3 rounds of delay,
failure 2; kick costs 1; war cry 1 with a 3-round wait before the next. Separate timers mean two skills can alternate.
[read: [2017 update](https://www.legendmud.org/index.php/Welcome_Board_Archive_-_Code_and_Areas_Update_8/6/2017) and LegendHUB skill pages]

**E. Exclusions.** Courage, valour and iron will cannot be learned by anyone who chants. Arcane mastery shuts out dual
wield and weapon mastery. Bash shuts out evasion. Home towns own some skills. [read] You start with four skills and
gain about one a level. [read: [skills page](https://archive.legendmud.org/Overview/skills.html)]

**F. Herbs.** One herb, many verbs. Brew, powder, poultice, oil, amulet, root and staff each turn the same plant into
something else; the 2017 plan was for nearly 100 herbs. [read:
[druid notes](https://www.legendmud.org/index.php/Welcome_Board_Archive_-_Druid_Changes_Phase_1),
[roadmap](https://www.legendmud.org/index.php/Welcome_Board_Archive_-_Roadmap_for_Game_Improvements)] The herb's text
gives true folklore and a hint of use, so reading is play. Angelica cures poison; santolina raises the *cap* on
Perception; bloodroot stops bleeding.

**G. Eras.** Towns belong to periods (ancient, medieval, industrial). Travel between eras takes a quest. The first idea
was that magic would fail in the modern era and guns in the ancient one. It was dropped after opening, because the
rest of the game did not support it. [read: [thread, 1996](https://archive.legendmud.org/Community/discuss/discussion_96/disc_96_033.html)]

### 1.2 Combinations players really used, and what beat them

| Rule + rule -> outcome | Source | What beat it |
|---|---|---|
| **Backstab (may paralyse) + headbutt (stuns) + flamestrike + immolation** -> 225 to 240 damage before the foe acts | staff lecture | foes with no spine or who cannot be stunned; a self-stun if Constitution is lower |
| **Headbutt by one, wait a round, headbutt by the next** -> the foe never acts | staff lecture | a miss; needs two people |
| **Headbutt + damage spell, repeated** -> kills 10 to 15 levels above the group in two or three rounds | staff lecture | the same |
| **Idiocy (Mind down) + stun (Mind against Mind) -> stun lands + +66% -> big spell** | [solo mage notes](https://www.legendhub.org/wiki/details.html?id=729) | fighters kept a spare 2 to 15 Mind just for this |
| **Idiocy on a fighter at the 25 Mind minimum -> his skills vanish** | [notes](https://www.legendhub.org/wiki/details.html?id=722) | train Mind to 27; an isa rune |
| **Weaken + clumsiness -> he drops his weapon**, or is over-burdened | [1997](https://archive.legendmud.org/Community/discuss/discussion_97/disc_97_183.html) and [1998](https://archive.legendmud.org/Community/discuss/discussion_98/disc_98_094.html) threads | a strength spell |
| **Strength spell holds up a weak mage + dispel magic -> sword and pack become too heavy** | 1997 thread | carry less |
| **Dispel first breaks magic sink, second strips the strength spell** -> then weaken lands | 1998 thread | recast the sink; "trail him until it fades" was a known plan |
| **Hand a weak person something heavy -> he cannot move** | 1998 thread | refuse it |
| **Bind + blind + idiocy -> flee, heal, return** | [1998 thread](https://archive.legendmud.org/Community/discuss/discussion_98/disc_98_073.html) | a dispel potion *already in the hand*, since you cannot search a bag blind |
| **Blinding flash -> he flees, lost** | [player-killing lecture](https://archive.legendmud.org/Community/lectures/pkill.html) | know the map by heart; or stand beside a strong creature that sees while blind, so the flash angers it too |
| **Steal the boat -> he is stuck on the island** (or drowns, by a bug) | the same lecture | carry two |
| **Wall the exits + take him apart** | the same lecture | a dash bug let people through |
| **Hide + wait -> ambush**, but pressing return breaks hiding | the same lecture | scan, high Perception |
| **Watch his triggers, then shout the words that set them off -> he wastes mana** | the same lecture | no triggers |
| **Headbutt and war cry share no timer -> alternate them**, with rage on top | [fighter guide](https://www.legendhub.org/wiki/details.html?id=797) | a stun ends rage |
| **Aim from the next room, shoot, flee, shoot again** | [sniper guide](https://www.legendhub.org/wiki/details.html?id=728) | close the distance |
| **Hide + sneak -> backstab bonus; fade when hurt -> the foe turns to someone else** | LegendHUB rogue pages | foes that see the hidden |
| **Lance charge + draw -> the sword is in hand as the lance is spent** | [charge](https://www.legendhub.org/wiki/details.html?id=649) | once per fight |

**The owner's own combinations.** *Stun then backstab* is well attested: staff confirm in the lecture that a stun
lasting past the fight opens a second backstab, and that an ally may backstab a stunned target. *Going unseen* is
attested. *2c and 3c spells with fighting skills* is the best attested of all: players in 1998 complained that
60-Mind third-circle mages with fighting stats had everything, and several old champions "won with headbutt", not magic.
[read] *Making an enemy fly, leading it over water and dispelling it* was **not found in writing** in any page read.
Every rule it needs is written down: flight and dispel magic are both create spells in the third circle; flight that
ends over water drowns you (a player asks in [1998](https://archive.legendmud.org/Community/discuss/discussion_98/disc_98_152.html)
for spells to be renewable so "you don't drown when you fly fades out"); and dispel takes off helpful spells as well
as harmful ones. So one mage could do it alone. It should stand as the owner's memory, supported by the rules.

That combination deserves a close look, since it is the model of what we want. It uses **three rules made for other
reasons**: a travel spell, a fact about a place, and a cure. None says "damage". It works because (a) a helpful spell
may be cast on an enemy, (b) the place asks the same question of everyone, and (c) removal does not care who benefits.

### 1.3 What the makers said

- On home towns: they are "a type of classing", kept on purpose, because "a purely classless system tends to trend not
  towards diversity but rather towards similarity". A few limits on growth act "like a condiment". [read: lead
  designer, [1996](https://archive.legendmud.org/Community/discuss/discussion_96/disc_96_033.html)]
- On drift: the plan was "jack of all trades but master of none", yet most people mastered many. Hunting became
  something everybody had to have, and he says it should not be. [read: [1996](https://archive.legendmud.org/Community/discuss/discussion_96/disc_96_049.html)]
- On requests: the ideas players back hardest are often the ones that make life easier, and easy healing and instant
  switching of skill sets remove the challenge. [read: [1996](https://archive.legendmud.org/Community/discuss/discussion_96/disc_96_002.html)]
- On adding stronger foes at the top: "an unwinnable arms race". Rebalance instead. [read: [1997](https://archive.legendmud.org/Community/discuss/discussion_97/disc_97_063.html)]
- On new fighter stances (2018): the first design, big timed trades such as 70% less harm for 50% less damage, helped
  only groups. Alone, half your damage also halves the foe's danger *and* your progress, so nothing changes. He also
  notes that fighters spend nothing but time, and that this makes their choices hard to price. [read:
  [State of the Code](https://www.legendmud.org/index.php/Welcome_Board_Archive_-_State_of_the_Code_Update)]

### 1.4 What failed

- **Luck in the opening stun.** By 2000 good players said whoever landed the first long stun won, and that six years
  before, fights were twice as long so luck evened out. [read: [lecture, 2001](https://archive.legendmud.org/Community/lectures/pk_04_01.html),
  [thread](https://archive.legendmud.org/Community/discuss/discussion_00/p971716657.html)] Staff answered by halving
  damage between players, shortening paralysis, and tying the long stun to third circle.
- **Blindness was "the be-all and end-all".** The lead designer's own words as a worry in 1996. [read] A state that
  removes *all* choices beats every build, and the whole economy bends round its cure.
- **One best build.** "Nowadays almost everyone is 100 dex." "The fighter/mage combo should be nearly impossible" and
  was not. [read: 1996 and 1997 threads]
- **Tax counters.** Fighters carried 15 points of a stat they never used, only to survive idiocy. A counter you must
  buy before the fight and never touch is a tax, not a choice. [read]
- **Spam.** Players swapped into special gear to practise, and stood in a room repeating a skill. [read] On today's
  game, wiki authors describe some fighting as "just spam kick or assail". [read: [guide](https://www.legendhub.org/wiki/details.html?id=724)]
- **A hard counter on the whole school.** One cheap spell, detect illusion, was said to cancel the create mage's
  weapons, walls and pets. Others who had played it disagreed. Both were probably right at different levels. [read]
- **Opacity.** The spell list runs to hundreds of untested word sets; a first-time mage was so frightened by a help
  file's warning that she never cast one of her best spells. [read, 1997 thread]

### 1.5 How it was learned

In-game help, ALLSKILLS, ALLSPELLS and QUERY; staff lectures in an auditorium; older players; later the wiki and sample
builds. Words are taught by people in the world for a small deed (bring three heads to Hades for Death; buy a window for
the abbot for Light). Some skills are learned by watching an animal and copying it. [read] The lecture is the real lesson:
**the chains were taught openly by the staff**, because knowing them did not remove the need to judge the moment.

### 1.6 What carries over

| Carries over | Does not, and the stand-in |
|---|---|
| Words that combine. Even 8 words in two places is 64 spells for one page of rules | 684 combinations that do nothing: every try needs a hand-written line. Use **one line per word**, and a short list of pairs |
| One posture ladder shared by all skills, and a "does it wake them?" answer on each | Double damage for 3 rounds: too strong when one player can plan alone. Cap the time |
| Stat gates that a spell can break, **for foes too** | Spare stats as insurance |
| Helpful spells allowed on enemies; removal that takes off anything | - |
| Places that ask the same question of everyone (water, height, dark, narrow) | - |
| Skills hinting where the next is taught; teachers who ask a deed | Crowds of teachers in 50 areas |
| The two-person headbutt chain | A companion, or a beast, or a trap as the second pair of hands |


---

## 2. Achaea and the Iron Realms games

Main sources: a long 1999 post on combat by Achaea's founder, Matt Mihaly
([MUD-Dev](https://mud-dev.zer7.com/1999/6/10235)) [read]; the official
[combat page](https://www.achaea.com/combat) [read]; the wiki pages
[Combat:Overview](https://wiki.achaea.com/Combat:Overview) and
[Affliction](https://wiki.achaea.com/Affliction) [read].

### 2.1 The rules its depth comes from

There are no automatic rounds. Every attack is a typed command that costs one of two clocks [read]:

- **Balance**: the body's clock. Spent by blows.
- **Equilibrium**: the mind's clock. Spent by magic and the like.

Mihaly's 1999 numbers [read]: an attack about every 2 to 5 seconds; a sword swing about 4 seconds off balance; a
herb or a salve about one per second; a healing drink about one per 5 seconds; a serpent bite about every 2 seconds.
So curing is much faster than hurting. One affliction at a time never wins.

That gap is the whole game. The attacker must find afflictions that **stop the cures**. There are about 150
afflictions, each with its own cure and its own *way in* (eaten herb, smoked pipe, salve on the skin, focus of the
mind, tree tattoo, standing up, writhing free) [read]. Some afflictions close a way in:

| Affliction | What it closes | Cured by |
|---|---|---|
| anorexia | eating | a salve, or Focus |
| slickness | salves | a smoked herb, or an eaten one |
| asthma | smoking | an eaten herb |
| impatience | Focus | an eaten herb |
| paralysis | most actions | an eaten herb |
| confusion | doubles the time to get equilibrium back | an eaten herb |
| stupidity, recklessness, blackout | the player's own knowledge (wrong commands, full-looking health, a hidden prompt for 4 s) | various |

All rows [read]. The table is a ring: each cure needs a way in that another affliction can close.

Other rules that meet these [read]: a *shield* stops blows until broken; *rebounding* and a *sileris* berry turn
weapons, but the berry takes 5 seconds to work and a serpent can flay it off; *voyria* kills in about 15 seconds
if not cured; *vivisect* kills in one blow once all four limbs are broken; some fears belong to places (open air, closed
rooms, being alone); a *tentacle* drags a flyer to the ground.

### 2.2 Combinations players used

| Rule + rule -> outcome | What beat it |
|---|---|
| slickness + asthma + anorexia -> each blocks the cure of another: a "lock" [read, Mihaly] | Focus cures anorexia; the tree tattoo cures one at random about every 30 s |
| the lock + impatience -> Focus is closed too ("hardlock") [snippet, [forum and client notes](https://github.com/haterade22/LEVI-Achaea)] | tree tattoo, class skills |
| hardlock + paralysis -> nothing left ("truelock"); only another person can free you [snippet] | do not let it start: cure the dangerous ones first |
| many afflictions all cured by *one* herb + that herb's one-second clock -> the key one stays buried in the queue (a "stack") [snippet] | change the order of cures |
| shivering + confusion -> equilibrium cannot come back [read] | cure either |
| sweep (falls) + a throw that needs a fallen target -> heavy damage [read] | stand up |
| freeze + pound -> heavy damage [read] | warm up |
| lobelia (a poison that punishes) + ginseng eaten just before -> the poison does nothing [read] | do not be predictable |
| suggestion planted by hypnosis + a word the victim will see -> a delayed effect [read] | snap out early |
| one enemy burns his shield-breaker + you shield again -> he lost his turn [read] | wait |

### 2.3 What its makers said

- The two clocks came from an older MUD, Avalon; the aim was to let a fast player do more than a slow one, but never
  without limit [read].
- More than 750 abilities were wanted so that fights stay unpredictable [read].
- Players write scripts. So attacks were made hard to script, and some afflictions show the same message, or show only
  a symptom, so a script cannot know what to cure [read].
- Mihaly called it more like a sport than a game [read]. He said panic is the main cause of death [read].

### 2.4 What failed

- **The curing race became a software race.** Third-party curing systems became close to required. The makers then
  built curing into the server [read: official page; snippet: forum]. A forum thread says this closed tricks such as
  false messages and slow-time attacks [snippet]. In plain words: a fixed rule for "what to cure next" is a job for a
  machine, not a decision.
- **Opacity.** The company's own text says the depth can make it hard to start [snippet]. The wiki tells new players to
  expect to die often [read].
- **150 afflictions are far too many** to hold in the head. Most are the same slot with a new name.

### 2.5 How players learned it

By dying, by guides, by city and house teachers, and by reading logs of fights. Hunting monsters teaches the basic loop
of clocks and drinks, but not the locks [read].

### 2.6 What carries over

| Carries over | How, for one player |
|---|---|
| **Cures have ways in; some harms close a way in.** The best rule in this section. | Three ways in are enough: *drink*, *eat or chew*, *bandage or salve*. Three harms that each close one. A lock is then a thing you can build in 3 steps and read in 3 lines. |
| Curing is faster than hurting, so single harms do not win | A foe who shakes off one harm each round makes *two different* harms a plan |
| Symptom, not name | A line that shows what you see ("he keeps scratching at his throat"). But say it the same way each time |
| Conditional kill | A finishing blow that needs 2 or 3 states, all visible |
| Does **not** carry: speed, scripts, 150 states, hidden messages | One round of six seconds already gives each side one choice |

What stands in for the other player: a foe with a **cure habit** written on it ("drinks when hurt, then bandages").
The player learns the habit and breaks it. That gives the feel of the lock without an opponent's mind.

---

## 3. DikuMUD and its families (Merc, Circle, ROM, SMAUG, and their children)

### 3.1 The rules its depth comes from

The base is thin. Blows come by themselves each round; the player adds one command on top [read:
[Dragons Domain FAQ](https://fromage-fraser.github.io/dd4/faq/dd-faq-11.html)]. Ends of life have steps: stunned at
0, dead at -10 [read, same]. The depth came from a small set of states, and from the *world* clock:

- **Posture.** Bash and trip put a target on the ground. A miss puts *you* on the ground
  [read: [MUME Bash](https://docs.mume.org/wiki/pages/Bash)]. In The Wheel of Time MUD a bash costs about one round and
  can win about two [snippet: [wiki](https://wotmud.fandom.com/wiki/Bash)].
- **Not being seen.** Backstab multiplies damage by level, needs a piercing weapon and a target that does not see you;
  sleeping and blind targets count too. If seen, it turns on you
  [read: [MUME Backstab](https://docs.mume.org/wiki/pages/Backstab)].
- **Lag.** Each skill locks you out for a number of pulses [known].
- **The tick.** Healing and spell time move on a slow world beat (about 30 s in Abandoned Realms) [read:
  [PK tactics](https://www.abandonedrealms.com/pk/pk_tactics.php)].
- **Rooms with rules.** No way out, no recall, no magic, water, air, a locked door, a monster that attacks on sight.
- **Supplies.** Flying, seeing the unseen and the big defence spell all run out, or come from bottles.

### 3.2 Combinations players used

From the Abandoned Realms tactics guide [read] unless marked.

| Rule + rule -> outcome | What beat it |
|---|---|
| hidden + target asleep -> strongest opening; a two-dagger backstab is stronger still | sleep behind a lock; detect |
| blind + he tries to flee -> he cannot find the exit | cure; fight back |
| curse + recall scroll -> no escape | remove curse first |
| disabler + a second person who deals damage -> kill; a disabler alone is only a pest | kill the damage dealer |
| locked door + *pass door* or *summon* -> you choose who is in the room | do not fight near doors |
| lure him into a no-recall room + a monster that attacks on sight -> the room does the work | do not chase |
| attack + flee before the answer, again and again -> wears down people; **does not work on monsters that heal or track** | block exits |
| flee just before the world beat + return just after it -> healed by the clock ("tick-catching") | deny rest |
| make him waste flying and defence potions + then the real fight -> he is short | leave early |
| long stun + backstab [LegendMUD, section 1] | save stun for after his |

From the same game's [player-killing help](https://abandonedrealms.com/help/playerkilling/) [read], four small rules that do a lot:

| Rule + rule -> outcome | What beat it |
|---|---|
| tracking fails in water rooms + you are hunted -> walk through water | he waits on the far side |
| fight on water -> nobody can kick dirt in your eyes | other ways to blind |
| a flight potion -> nobody can trip you | it runs out; dispel |
| in parry daggers beat maces, maces beat whips, whips beat daggers (a ring) + change weapon -> he defends worse | he changes too |

### 3.3 What its makers said

The Danish authors wanted a D&D-like game that ran itself from data files; I found no long statement by them on depth:
**unknown**. Bartle credits the family with making popular the *threat* rule, where a monster chooses whom to hit, and
from it the tank, healer and damage roles [snippet:
[Massively](https://massivelyop.com/2017/03/27/the-game-archaeologist-how-dikumud-shaped-modern-mmos/)].

### 3.4 What failed

- **Against monsters the commands did not matter much.** Best play was often: cast all defences, hit, wait, drink. The
  children copied this and added levels [known].
- **Buff first, then fight.** Preparation became a fixed list, not a choice.
- **More classes as content.** Two hundred skills, ten used [known].
- Turtling (sitting safe until the other errs) is boring; the guide itself says so [read].

### 3.5 How players learned it

Group leaders, newbie schools, and a `help` page per skill. The real tactics lived in players' web guides.

### 3.6 What carries over

The **room flags** carry over best of all. A room that is water, has no way out, or has a door that bolts is one fact,
and it changes every skill. *Blind + flee*, *bash misses -> you fall*, *locked door + an opener* cost almost nothing and
need no second person. What does not carry: three against one, and tick-catching, unless foes also rest.


---

## 4. Guild Wars 1: eight skills carried, over a thousand known

The closest public test of our own choice. The official wiki refuses automated reading. I had read two of its pages
(interface; elite skills) before I saw that, and I stopped there. The rest comes from the old player forum's public
archive, from designers' interviews, and from two player essays.

### 4.1 The rules its depth comes from

- **Eight slots, for life.** A new player and a veteran both carry eight
  [read: [Bio Break](https://biobreak.wordpress.com/2010/02/09/transplanted-ideas/)]. The whole pool is over a thousand
  [read: [Wikipedia](https://en.wikipedia.org/wiki/Guild_Wars_(video_game))].
- **One elite.** At most one of the eight may be *elite*, a stronger kind. Builds are made around it and named after it
  [read: [wiki](https://wiki.guildwars.com/wiki/Elite_skill)]. Elites are taken from a dead boss who used that skill,
  with a special signet that itself takes up a slot [read, same; snippet].
- **Change only in town.** In town, every skill and every attribute point may be changed, free. Outside, the build is
  locked [read: Wikipedia; [Shamus Young](https://www.shamusyoung.com/twentysidedtale/?p=1730)].
- **Two professions.** You have a first and a second. The second gives all its skills, but not its special attribute
  [read: Wikipedia].
- **Points that bend.** 200 points; raising one line to 12 costs 97. So 12/10/8 is common. Each step costs more than
  the last, which pushes toward two or three lines [read:
  [Sientir](https://www.sientir.com/2019/03/guild-wars-1-skill-review-project.html)].
- **Two fuels.** *Energy* comes back with time (about 30 for a caster, about 1.3 a second). *Adrenaline* comes from
  landing blows, and using one adrenaline skill takes one strike from every other one [read, Sientir]. So a caster is
  poor at the end of a fight, a fighter at the start.
- **Ten plain conditions, each one line** [read, Sientir]:

| Condition | Effect |
|---|---|
| Bleeding / Poison / Disease / Burning | 3 / 4 / 4 / 7 steps of loss, a step is 2 health a second, never more than 10 together |
| Deep Wound | largest health cut by 20% (at most 100), healing cut by 20% |
| Blind | 90% of blows miss |
| Dazed | spells take twice as long and any hit breaks them |
| Crippled | half speed |
| Weakness | a third less damage, all attributes -1 |
| Cracked armour | armour -20 |

- **Four families of lasting effect**, each removed by its own kind of skill: conditions (wounds), hexes (bad magic),
  enchantments (good magic), stances (a body posture, only one at a time) [read/known].
- **Time in the cast.** Spells take time; a hit on a dazed caster, an interrupt or a knockdown (2 seconds) ends them
  [read, Sientir]. So a strong, slow spell is an invitation.

### 4.2 Combinations players used

| Rule + rule -> outcome | What beat it |
|---|---|
| Deep Wound cuts the top 20% at once + the next two blows land before a healer acts -> a "spike" kill [read/snippet: [thread](https://guru-archive-test.guildwarslegacy.com/thread?id=10177224)] | seeing it start; a shield spell first; taking the wound off |
| knocked down for up to 4 s (hammer) + two big blows + knocked down again -> he never acts [snippet: [thread](https://guru-archive-test.guildwarslegacy.com/thread?id=2802)] | a stance that stops falls; blind the hammer man |
| a skill that interrupts *only if* the foe has a Deep Wound -> wound first, then silence [snippet] | take off the wound |
| bad hex + a cheap hex laid on top of it -> removal takes the cheap one first ("cover") [known] | removals that take two |
| dazed + any fast weapon -> no spell ever finishes [read, by rule] | cure dazed |
| *no hit may take more than 10% of your health* + health lowered on purpose to 55 -> each hit does 5; add a steady +9 health flow -> one monk stands in a crowd [read: [guide](https://guru-archive-test.guildwarslegacy.com/thread?id=3011155)] | anything that is not a hit (loss over time), or anything that strips the spell |
| one monk as above + *each foe who attacks is hurt by his own attack* -> the crowd kills itself [read, same] | foes that strip, or that do not attack |
| copy a skill + an elite -> two elites for a while [read, wiki] | - |

The 55 monk is the best story in this whole study. Lowering your own health is a *bad* move that one rule turns into the
best one. Nobody wrote it. Two plain rules met.

### 4.3 What its makers said

- Why eight? A developer on the forum confirmed a player's guess: the first idea was eight fingers with eight signet rings
  [read: [thread](https://guru-archive-test.guildwarslegacy.com/thread?id=10076091)]. So the number was a picture, then
  it was kept because it played well. A player there says a test version had nine. I found no designer who says the
  number came from a card game: **unknown**. Critics made that comparison [read: Wikipedia].
- The balance lead, Isaiah Cartwright, said later that there were "billions" of combinations and that **most of them
  did not work well**. The sequel's first weapon slots were fixed so that few builds are unusable
  [read: [Kill Ten Rats, 2010](https://www.killtenrats.com/2010/11/30/gw2-interview-on-energy-and-skills-pt-2)].
- He said adding professions later made more trouble than they had expected, and that some were hardly used
  [read: [Kill Ten Rats, 2009](https://www.killtenrats.com/2009/09/17/guild-wars-interview)].
- The studio's reason for making a new game: too many skills to balance with each release [snippet: Wikipedia, ArenaNet].

### 4.4 What failed

- **One skill that replaced the bar.** *Ursan Blessing* turned the player into a bear and swapped all eight skills for a
  few good ones. Players wrote that 1,100 other skills "go out the door", and that it made planning pointless; others
  liked that any profession was welcome in a group at last [read:
  [thread](https://guru-archive-test.guildwarslegacy.com/thread?id=10247893&page=6)]. It was cut down in 2008 [snippet].
- **Being untouchable.** *Shadow Form* (few spells or blows can touch you), when kept up without a gap, became the only way to do the
  rich areas, for one profession [read: [thread](https://archive.guildwarslegacy.com/thread?id=10421036); effect known].
- **The answer book.** One reader: at first, making builds *was* the game; then a build site worked out the best for each place
  [read, 2010 comments].
- **Dead skills.** A player who rated every skill uses a scale on which the average skill is already "rarely run",
  because a better one does the same job [read, Sientir]. Two skills for one job means one dead skill.
- **Locked for the trip** meant walking out, dying to a surprise, and walking back. Good players called that the game; others
  called it homework [read, Young's comments].

### 4.5 How players learned it

By meeting monsters that use the *same skills as you*, with the name shown as they cast. By dying, going back and changing two
slots. By taking an elite from a boss who had just used it on you: you have felt it before you own it. Later, by copying codes.

### 4.6 What the eight-slot limit does for and against depth

| For | Against |
|---|---|
| The choice is made *before* the danger, so learning about a place has worth | If you cannot know what is coming, the choice is a guess |
| New skills add width, not power. The maker can add for ever | Every new skill makes the whole harder to judge, and the tenth fire bolt is dead on arrival |
| Every slot has a price: a cure carried is a blow not carried | "Must have" skills eat slots (self-heal, raise the dead). Then eight is really five or six |
| Eight fits a hand and a screen | A skill that is useful twice a game is never carried |
| A named build gives a player a self ("I am a trapper") | Once a named build is known to be best, the limit makes it *the only one* |
| Foes can have a bar too, and can be read | - |

**What made eight work was not the eight.** It was three things around it: free change in a safe place, foes who differ enough to
make you change, and states (ten conditions) that skills from *different* schools both make and use.

### 4.7 What carries over

Carries: eight or fewer, one strong slot, free change at rest, skills taken from a foe who used them on you, a fighter's
fuel that fills by landing blows, a cap on all loss over time together. Does not: healers, spikes by three people at once, and hundreds of skills. One author can
write perhaps 60 to 100 good ones. In a party game, others cover your gaps. Alone, **every build must be able to
open a fight, survive a bad turn and get away**; so either these three are free to all (not in the slots), or eight is five.


---

## 5. DragonRealms and GemStone IV (Simutronics)

Two text games by one company, both still run. Sources: the two official wikis.

### 5.1 The rules the depth comes from

**Roundtime.** Every strong act locks you for some seconds, and *different acts lock you for different times*
[read: [DR](https://elanthipedia.play.net/Roundtime), [GS](https://gswiki.play.net/Roundtime)].

| DragonRealms act | Light weapon | Heavy | Two-handed |
|---|---|---|---|
| jab, feint | 1 s | 2 s | 2 s |
| draw | 2 s | 3 s | 3 s |
| slice, swing, thrust | 2-3 s | 4 s | 4 s |
| chop, bash, lunge, sweep | 2-3 s | 4 s | 5 s |

GemStone has two kinds: *hard* (you can only talk) and *soft*, after a spell (you may move, stand and change stance, but not
attack or cast); a cast is 3 seconds, many set-up spells are 2 [read]. An ambush adds 3 seconds [read].

**Stance** (GemStone). Six steps. Full attack uses all your weapon skill, but your guard nearly goes. Full defence uses half
your weapon skill and gives the best guard [read: [Stance](https://gswiki.play.net/Stance)]. Stance matters *because of*
roundtime: the danger is to be locked in the open stance.

**Range** (DragonRealms). Far, pole, hand. A hand weapon fails at pole range. You cannot leave the room while a foe is at pole or hand
range. Retreat goes one step and may fail [read: [Combat](https://elanthipedia.play.net/Combat)].

**Balance and position** (DragonRealms). 13 steps of balance. Each move raises it, lowers it, or leaves it. A stun throws it far down. Good
balance helps attack and guard. *Position* is your balance against his [read]. So small moves build up to a big one.

**Body parts** (GemStone). You may aim. Ambush from hiding halves dodge, block and parry, and pushes the foe's stance open
[read: [Ambush](https://gswiki.play.net/Ambush)]. Tall foes' heads are out of reach until you bring them down
[read: [rogue guide](https://gswiki.play.net/Beginner%27s_guide_to_playing_a_rogue); it says itself that it is out of date].

**Learning fills and drains.** Use puts experience in a pool; a pulse turns the pool into skill.

| | DragonRealms [read: [Experience](https://elanthipedia.play.net/Experience)] | GemStone [read: [Experience](https://gswiki.play.net/Experience)] |
|---|---|---|
| Pools | one per skill, 34 named steps from clear to "mind lock" | one for all, about 1,000 points |
| Turning into skill | every 200 s; full to empty in 40-60 min (main skills) | each pulse, faster in town |
| Easy tasks | may teach nothing | kills 10 levels below you give 0 |
| When full | more practice is worth nothing | "must rest" |
| On death | - | what is not yet absorbed is lost |
| Away | drains while logged out | a little |

### 5.2 Combinations players used

| Rule + rule -> outcome | What beat it |
|---|---|
| foe's own lock + your open stance only while he is locked -> you hit a man who cannot answer ("stance dance") [read: [combat guide](https://gswiki.play.net/Beginner%27s_guide_to_combat)] | two foes with different clocks |
| foe on the ground + *he spends his turn standing up* -> one more free turn [read, same] | many foes |
| hide + ambush (guard halved) + aimed at the head -> kill by one wound [read] | he searches; he is too tall; then your 3 extra seconds leave you in the open |
| cut the legs + he comes down + head now in reach -> the tall foe dies as the small one does [read] | - |
| several foes + step out of the room, peek back -> you meet them one at a time [read] | foes that follow together |
| ANALYZE + land the 2 to 4 named blows within 30 s -> his armour or balance falls; do it again and it falls more, up to 10 steps [read: [Combo](https://elanthipedia.play.net/Combo)] | the time limit |
| spell prepared before he acts + it stays ready about 15 s -> the slow part is paid in advance [read] | he interrupts |

### 5.3 What its makers said

I found no long design statement. Both wikis are rule books. The fan record says DragonRealms banned play by script while away in late 1997 and added a
tiredness rule at the same time [snippet: [fan FAQ](https://www.oocities.org/homer3142/faq/TBA.html)].

### 5.4 What failed

- **Training, not playing.** With a pool per skill, the best play is to keep *all* pools full. So players climb, appraise,
  juggle and cast at nothing in rotation, by script. An official page still has to say that scripts while away are never allowed
  [read/snippet: [policy](https://elanthipedia.play.net/Mech_Abuse)]; a wiki page describes a full hunting script with a form to fill in [snippet].
- **Numbers on view, 1,750 ranks.** Opaque to a new player, and the wiki itself flags its formulas as out of date [read].
- The random blow list of ANALYZE asks the player to copy, not to think. It is a memory test.

### 5.5 How players learned it

Guild leaders and mentors, and very good feedback in the text: named steps of balance, named steps of learning, named degrees of blow.

### 5.6 What carries over

- **Different lengths of act** is the one thing a six-second round lacks. It can be had without clocks: a *slow* act lands at the
  end of the round or the next one; a *quick* one lands first.
- **Stance**: three steps are enough, and they only matter if the foe's moment of weakness can be seen.
- **A pool that fills and then drains while you do something else** is the best answer in this study to grinding. It makes one skill
  worth using for a while, then another. "You have learned what this can teach you for now" is one line.
- **The foe spends his turn getting up.** Free, and clear.
- Does not carry: real seconds, and 13 named steps of balance.

---

## 6. EverQuest

Sources: a long class guide of the time
([Xymarra](https://www.oocities.org/xymarra/Strategy/EnchanterStrategy.html)) [read]; player threads; an interview with the makers
([Game Studies](https://gamestudies.org/0901/articles/interview_mcquaid_mcpherson)) [read]. Two player wikis refused or asked me not to read them.

### 6.1 The rules the depth comes from

- **A foe is stronger than one player, and brings friends.** So the first question is how many you fight, not how well.
- **Eight spells in memory** out of a large book; to swap one takes time sitting down [read: the guide's line-up of eight; time known].
- **Each control breaks in its own way.** This is the heart of it [all read, same guide]:

| Control | Holds | Broken by | Side effect |
|---|---|---|---|
| Mesmerise | 24 to 96 s by level | any damage; a dispel; **not** by snare, stun or weakening | sleeper wakes angry |
| Root | 48 to 180 s | small chance each tick; much more when hit by a direct spell or stun | he still hits who stands near |
| Stun | 4 to 8 s, area around you | time; giants and high casters immune | makes him hate you |
| Snare | long | time | he can still cast |
| Charm | unknown, random | time; your own invisibility; a dispel | when it breaks he comes for you |
| Blur | - | - | he forgets you |
| Tash (weakens resistance) | - | cure *poison*, not dispel | the foe charges you |

- **Hate is a number per person.** Each act adds to it. A foe hits the one he hates most.
- **Foes call those near them.** Hence *pulling*: getting one without the rest.

### 6.2 Combinations players used

| Rule + rule -> outcome | What beat it |
|---|---|
| snare + spells while you walk away -> he never reaches you ("kiting") [snippet/known] | foes that cast, that summon you, that stun; narrow places |
| snare + fear + slow-working harm -> he runs, slowly, and dies ("fear kiting") [snippet] | indoors he runs to his friends |
| feign death + foes walk home at *different speeds because one is snared* -> the slow one is now alone ("split") [snippet: [thread](https://www.project1999.com/forums/archive/index.php/t-131305.html)] | a later rule: he may remember you |
| mesmerise all but one + the group kills the awake one -> five fights in a row, not one fight with five [read] | a careless area spell; any slow poison wakes him on the next tick |
| stun + mesmerise resisted + stun + tash + stun + mesmerise -> the strong one goes down at last [read] | running out of power |
| charm one + send him at his friends + break the charm by going unseen when he is nearly dead -> two hurt foes, and the kill is yours [read: [bards](https://everquest.allakhazam.com/db/classes.html?class=4&mid=115001641575105855)] | charm breaking early |
| area stun, always renewed by two spells in turn + casters standing close -> 40 to 50 foes die together [read] | one resist |
| damage shield + mesmerised foe still swinging -> your own shield wakes him [read] | know it |

### 6.3 What its makers said

- The aim was to make again what text MUDs had given them [read]. They built what they wanted to play
  [read: [2011 panel](https://www.engadget.com/2011-10-14-gdc-online-2011-a-nostalgia-trip-with-the-original-everquest-te.html)].
- Players did find things the makers had not thought of; they say so, with no detail [read, panel].
- High risk, high reward was the first principle of one of them [read].
- Whether kiting was planned: I found **no** statement. Players say the makers ran "hot and cold" on group kiting
  [snippet: [ZAM](https://everquest.allakhazam.com/wiki/EQ:_Quint_Kiting)].

### 6.4 What failed

- **One answer forced.** No enchanter or no cleric: no group. Waiting for a role was a large part of the game [known].
- **Long sitting** to get power back. The makers later said that blinding the player with a book while he rested was wrong [read, panel].
- **Kiting solved everything outdoors** for those classes; the answer was a list of immune foes, which is a dull answer.

### 6.5 How players learned it

Group roles, class guides, and disaster. A woken sleeper teaches the rule in one second.

### 6.6 What carries over

**A table of controls, each with a different thing that breaks it, is the cheapest deep rule here.** Seven controls, each a line; the
interplay is free. Also: foes that call the next room; a foe that walks home; a way to draw *one*.

For one player: the other roles can be *rooms and time*. You cannot hold four while friends kill one; but you can put one to sleep, shut a door on
another, and fight the third. Hate per person matters only with a companion, and then it matters much: it is how you save him, or he you.

---

## 7. Asheron's Call: finding spells by trying

### 7.1 The rules

- A spell was a **recipe**: scarab (how strong), herb, powder, potion, talisman (to whom), and coloured candles for higher ones
  [read: [handbook](https://www.drunkenfell.com/index.php?title=Microsoft_Zone_Archive%2FAsheron%27s_Call_Handbook%2FThe_Way_of_Magic%3A_Of_Components_and_Items)]. 5 to 8 parts
  [snippet: [wiki](https://asheron.fandom.com/wiki/Spell_Research)].
- You learned a spell **by casting the right recipe once**. The order had sense: each part had a meaning
  [read: handbook; [player memoir](https://oberstkrueger.com/asheron)].
- The candles differed **by character**, so a friend's recipe did not work as it was [read, memoir].
- **Spell economy**: the more a spell was cast by all, the weaker it got [read, memoir].

### 7.2 Combinations

The combination *was* the recipe. In fights, lowering a foe's resistance to fire and then casting fire was the main pair [known]. What beat research: a
helper program, *Split Pea*, that worked out your candles [read: memoir; snippet: [encyclopedia](https://en-academic.com/dic.nsf/enwiki/65135)].

### 7.3 What its makers said

The magic economy and the allegiance tree were in the lead designer's notes from 1995
[snippet: [postmortem](https://www.gamedeveloper.com/design/classic-postmortem-i-asheron-s-call-i-); the site asks not to be read by this kind of tool]. I did not find his reason
for taking it out: **unknown**.

### 7.4 What failed

- **The secret did not last.** A program solved it. The spell economy was taken out after that [snippet].
- After that the parts stayed as a *cost only*: a memoir calls them a money sink and a burden [read].
- Trying was costly and dull between finds: many wrong recipes give nothing.
- Punishing popular spells punishes players for what *others* do.

### 7.5 How players learned it

By standing in town and trying, with friends, and by guessing from meanings. Wikipedia says this made magic hard and rare [read:
[article](https://en.wikipedia.org/wiki/Asheron's_Call)].

### 7.6 What carries over

- **Find by trying, with parts that have meaning.** The player should be able to *reason* to the next spell: same herb, other talisman.
- **A different secret per game** (chosen at the start from a seed) keeps trying alive even when guides exist. Deterministic, and fair, if
  the clues in the world match the secret.
- Every failed try must say *something*: "the smoke leans toward the stone, then falls". With eight herbs that is a handful of lines.
- Do not keep the cost after the mystery is gone.


---

## 8. Ultima Online

The repo already holds the 700-point cap, use-based growth, macroing and the economy
([notes](koster-research-notes/)). This section is about the fight, from two players' guides of a server that keeps the 1999 rules
([guide 1](https://forums.uosecondage.com/viewtopic.php?t=9459), [guide 2](https://wiki.uosecondage.com/PvP_Guide)) [read].

### 8.1 The rules the depth comes from

- Any skill goes with any other: 7 skills at 100 each. No class.
- A spell has two halves: the **words** (time, and any harm breaks them) and the **target**. Between them you may *hold* it ready.
- Spells land late and at different times: an explosion about 2.5 s after the target is picked, an energy bolt about 1 s [snippet: player guides].
- To cast, the hands must be empty. To strike, a weapon must be in hand. But a weapon just put in the hand could strike **at once**.
- Healing is a spell too, so it can be broken. The big heal: 11 mana, about 45-50 health. The small: 4 mana, 11-15.

### 8.2 Combinations

| Rule + rule -> outcome | What beat it |
|---|---|
| a spell held ready + draw and strike at once + let the spell go -> two kinds of harm in one moment ("insta-hit") [read] | keep health full; step away |
| explosion (late) + energy bolt (soon) -> both land together [read] | heal *after* they land, not before; most players die by healing too early [read] |
| wait until he starts the big heal + a tiny fast spell -> his heal is lost [read] | fake a heal; small heal first |
| he bandages (12 s) + most harm in the first 9 s + poison just before it ends -> the bandage cures only the poison [read] | count, and bandage early |
| paralysed + a *trapped pouch* of your own -> its small blast breaks the spell, for about 4 health [read] | take his pouches |
| cast at the same time as he does + pretend to aim -> he holds back ("faking") [read] | nerve |

The trapped pouch is a perfect example: a thief's nuisance + "harm breaks paralysis" -> everyone's most valued cure.

### 8.3 What its makers said

In the repo: use should teach; the world should answer; macroing and killing of new players were the price
([design lessons](koster-design-lessons-2026-10-15.md)).

### 8.4 What failed

**One best template.** One guide is written for one man only, the *tank mage*: seven fixed skills, 100/25/100 in stats. The other knows three men in all [read]. A free choice of 7 from about 50 [known] ended
at 2 or 3 answers, because harm by blade *and* spell in one moment beat all else. Growth by use ended in robots (repo notes).

### 8.5 How players learned it

Duels for fun, ghosts watching, and guides with written sequences.

### 8.6 What carries over

- **A spell held ready** (one round to shape, then loose it when you choose) makes fine rounds without speed.
- **Slow harm and quick harm that meet.** In six-second rounds: a spell that lands at the end of *next* round + a blow next round.
- **Healing can be broken, and has a right moment.** For foes as well.
- **A small harm as a cure for a large hold.** One line of rule.
- The warning: if blade and spell may both be used in the same round at full strength, the mixed build wins for ever.

---

## 9. Star Wars Galaxies (before 2005)

Repo notes cover the professions, points and crafting. Here: the fight [read: [PvP guide](https://www.swgemu.com/archive/scrapbookv51/data/20071216103635/guides_018.html),
[beginner guide](https://www.swgemu.com/archive/scrapbookv51/data/20071216103635/guides_085.html), [player tests](http://israfelsswg.blogspot.com/)].

### 9.1 Rules

- **Three bars**: health, action, mind. Any one at zero puts you down. Pistols hit health, carbines action, rifles mind.
- **The same bars pay for your skills.** So each move hurts you a little on one bar [known].
- **States**: dizzy (any change of posture may throw you down), knocked down, blind, stunned, intimidated. **Postures**: stand, kneel, lie.
- Lying down shoots better and is worse when a blade arrives [read].

### 9.2 Combinations

| Rule + rule -> outcome | What beat it |
|---|---|
| dizzy + knockdown -> each try to stand throws him down again [read, both] | high defence against *dizzy*, not against falling: players learned that the first link matters |
| after a fall + press stand once, then intimidate again and again -> the attack keeps you upright [read] | a fault in the rules that became a skill |
| blind + the doctor -> he cannot heal the group [read] | cure first |
| everyone hits one bar + he heals the others -> dead with two full bars [read/known] | - |
| mind harm + **no one can heal mind** in a fight -> judged the strongest choice against players [read] | little |
| war cry (he stands idle 10-20 s) + do not touch him -> time to run or rest [read] | any hit breaks it |

### 9.3 to 9.5 Makers, failures, learning

Koster's own verdict (combat was never tried on paper first) is in the repo. Failures seen here: **three bars made three separate games**: a team that hits
different bars helps the enemy; the one bar without a cure became the only target; a defence of 125 made states fail; food and buffs gave about 95
against knockdown for 12 minutes [read], so the state game was switched off by lunch. One defence (against *intimidate*) seemed not to work at all, and it was a player's own tests that showed it [read].
Players learned from forum guides; the game did not explain.

### 9.6 What carries over

Dizzy + fall is the cheapest two-step in this study: *one state that makes the next action risky*. Do not take: several life bars. Do not sell a potion that switches off a whole family of states.

---

## 10. EVE Online

### 10.1 Rules [read: [turrets](https://wiki.eveuniversity.org/Turret_mechanics), [holding a ship](https://wiki.eveuniversity.org/Tackling_Guide)]

- One line of arithmetic decides a hit: range, *sideways speed seen as an angle*, the gun's turning speed, and the target's size. Half the shots hit at best range plus
  falloff. The same gun that hits a cruiser 90% of the time hits a frigate 39% [read, page's example].
- So **small and close and fast beats big**, and big beats small far away. No rule says "frigate beats battleship".
- Holding: a *scrambler* (about 9 km) stops warp **and** the fast engine; a *disruptor* (about 24 km) stops warp only; a *web* slows by half or more.
- Ships have a few slots of three kinds, and a power budget. A second copy of the same module gives less [snippet].

### 10.2 Combinations

| Rule + rule -> outcome | What beat it |
|---|---|
| web + big gun -> the small ship can be hit at last [read] | stay out of web range; kill the webber |
| circle close to a large ship -> its guns cannot turn fast enough [read] | web, drones, small guns, a bomb around the ship |
| hold from 20 km + stay faster -> he never reaches you (kite) [read] | a scrambler if he ever gets close: it turns off your engine |
| web first, hold second -> **he gets away faster**, since a slow ship reaches leaving speed sooner [read] | do it in the other order |

The last is a rule you can only learn by losing one. It is pure order of acts.

### 10.3 Makers

The developers said that in each class one or two ships were flown and the rest left. They threw out the *tiers* and gave each ship a purpose
[read: [dev blog](https://www.eveonline.com/article/odyssey-ship-balancing)]. Another blog says the work of balance never ends [snippet].

### 10.4 and 10.5 Failures and learning

Opacity is famous. Most fights are decided before they begin, by numbers [known]. Skills grow with real time, so you wait [known]. Learning is by player-run
schools: the best text about the rules was written by players, not by the game.

### 10.6 What carries over

**"Tiers kill choice; purposes make it."** If our second fire spell is the first one but stronger, we have one fire spell. Also: size and nearness as facts that change
who can hit whom; order of acts that matters. Not: arithmetic the player must compute.

---

## 11. City of Heroes

### 11.1 Rules [read: [status effects](https://archive.paragonwiki.com/wiki/Status_Effects), [diversification](https://archive.paragonwiki.com/wiki/Enhancement_Diversification)]

- Each hold has a **strength number**; each foe has a **protection number**. Strengths add up while they last. Over the line: held. No dice. A boss just needs more at once.
- Each state stops different things: *hold* (all), *immobilise* (feet only), *stun* (powers, he staggers), *sleep* (all, any touch ends it), *confuse* (he hits friends), *fear*.
- Powers can be set alight by others: an oil slick burns when hit by any fire or energy [snippet: [Trick Arrow](https://wiki.homecomingservers.com/wiki/EMP_Arrow)].

### 11.2 Combinations

| Rule + rule -> outcome | What beat it |
|---|---|
| two weak holds within the time -> the boss is held [read] | he has more protection |
| oil (they slip) + any spark -> they slip and burn [snippet] | - |
| knockback + a wall or corner -> they fly nowhere, and lie down near you [known] | - |
| tank who cannot be hurt + gathers a whole map + one fire patch -> hundreds die ("herding") [read: [interview](https://www.gamebanshee.com/hdk3)] | the makers |

### 11.3 Makers, and 11.4 what failed

The systems designer said that past level 25 players cleared whole missions with one or two powers, that one area hold could lock a whole map and that a
hundred foes could not hurt a tank. So they capped the number of targets and weakened the powers [read]. Later, stacking six of the same bonus (about +200%) was cut: the
first three count, the rest give about 5% each [read]. The players were angry [known]. **Lesson: they shipped an unlimited stack, and had to take it back in public.**

### 11.5 Learning: power text, forums, free respec. 11.6 What carries over

**Holds that add up against a fixed number** is a clean, deterministic answer to "may a boss be stunned?": yes, if you bring enough in time. Cap targets
from day one. Diminishing returns on the same thing twice, from day one.


---

## 12. RuneScape (the old-school rules)

The two main wikis refuse automated reading, so this section is thin and says so.

### 12.1 Rules

- Everything happens on a beat of 0.6 s; a weapon strikes every 4 to 7 beats [read: [design article](https://gamedesignskills.com/game-design/runescape-combat-systems/)].
- A triangle: blade beats bow, bow beats magic, magic beats blade [read, same].
- **You may be guarded against one style at a time.** The guard must be up the beat *before* the blow starts; against people it takes off 40%
  [read: [a player's arena guide](https://www.osrsadvice.com/t5016-last-man-standing-guide-tips-work-in-progress)].
- A freeze holds the feet only. Moving far away from him breaks it [read, same]. After it ends he cannot be frozen for about 5 s [snippet].
- Special blows spend a bar that fills slowly [known].

### 12.2 Combinations

| Rule + rule -> outcome | What beat it |
|---|---|
| he guards against what he *sees in your hand* + you change weapon -> the blow lands unguarded ("faking": show one, go back to the first) [read] | read the man, not the weapon |
| freeze + step away -> a blade fighter can do nothing; now you need guard against two styles only [read] | bow or spell of his own |
| freeze + stand *under* him -> he cannot reach you, you step out, strike, step in [read] | strike as he comes out |
| he is already frozen + the spell that heals you -> the second spell of the pair, not the first [read] | his own freeze |
| foods of three kinds that do not share a delay -> eaten in one beat, a huge heal [read] | burst bigger than his health |

### 12.3 to 12.5 Makers, failures, learning

- Three rules (beat, guard, triangle) were enough to support years of fights. When the makers added a bar of many skills in 2012 (Evolution of Combat), many players left,
  and the older game was opened again [read/snippet; the sources are articles, not the maker]. **More buttons were not felt as more depth.**
- Turning guards on and off within one beat, to spend nothing, grew up by itself. A developer calls it "just another tool in the toolbelt" and says no late fight needs it
  [read: [post](https://devtrackers.gg/osrs/p/db7028d9-question-from-a-noob-regarding-prayer-flicking)].
- The chief failure is work without thought: skills grow by thousands of the same act, and robots did it [known]. One of its makers, designing a new game, says he
  would rather build the robot in than fight it [snippet: [interview](https://www.gamesradar.com/new-mmo-from-runescape-creator-lets-you-automate-and-afk-the-boring-stuff-instead-of-fighting-against-people-doing-this-lets-make-it-part-of-the-game/)].
- One boss teaches the whole guard rule: he shows which of two attacks comes, and a wrong guard kills [known]. The maker later added a **training man who fights like a player**: he
  switches guard and weapon, eats well and springs his special blow [snippet: [article](https://accountshark.net/blog/osrs-pete-kayer-pvp-challenges-ferox-october-7-guide)]. That is a stand-in for people, built by the people who know best.

### 12.6 What carries over

*Guard against one kind at a time, and the foe's line tells which comes.* It is turn-based already, needs one person, and is fair in text. Also the
training man: one foe who uses the player's own skills and tricks.

---

## 13. MUD1 and MUD2

Read: [fighting](https://mud.co.uk/muse/fighting.htm), [MUD2 combat](https://mud2.com/CMS/index.php/help/library/46), [magic](https://mud.co.uk/muse/magic.htm), two of Bartle's articles
([1991](https://mud.co.uk/richard/tglate91.htm), [guide](https://mud.co.uk/richard/imucg4.htm)).

### 13.1 Rules

- Blows come by themselves every few seconds. Three numbers only: dexterity hits, strength hurts, stamina is life.
- **What you carry makes you weaker**, in both numbers. So does a wound. So does not seeing him well.
- Leaving costs points; dying in a fight, whoever began it, erases the person. Killing pays more than making him run. Both may agree to *withdraw*.
- Nine or so spells of plain effect: blind, deafen, dumb (he cannot speak, so cannot cast), cripple (he cannot move), sleep, invisible, summon, where.
- The world has water that flows, heat, smell. A dropped thing falls, splashes, drifts downstream.

### 13.2 Combinations

| Rule + rule -> outcome | What beat it |
|---|---|
| drop all but the weapon + then fight -> you hit more and harder | your goods lie on the floor; thieves come |
| make him dumb -> his magic is gone; cripple -> he cannot run | strike first |
| blind + the sound of dripping water -> you still know which room this is | the writing must hold the clue |
| a mobile steals + carries it to the swamp -> *it* scores the treasure | follow it |
| let him flee + gather what he dropped -> richer than the kill | - |

### 13.3 Makers

Bartle says depth is useless unless there is a reason for it: his test for any detail is *so what?* [read, 1991]. Foes were to use the same acts as players: choose a weapon,
steal what is useful, open the right door with the right key, offer to withdraw [read]. To win you had to do nearly all of the 8 quests, so that a winner knows the whole land [read].

### 13.4 Failures

Erasing a person for a lost fight drove many off [known]. Small numbers of spells meant that the deadly one settled fights [known].

### 13.5 Learning: by dying, and from other players; help was kept vague on purpose (see Bartle, section 20).

### 13.6 What carries over

Nearly all, since half of it was never about people. **Load, light and wounds change the fight; the floor holds what you drop; foes do what you do.** This is 1980, in text, with one author's rules.

---

## 14. Discworld MUD

Read: [a warrior's page](https://www.oocities.org/timessquare/alley/2959/usefulin.htm), [overview](https://en.wikipedia.org/wiki/Discworld_MUD), [new player page](https://web.unbc.ca/~quinlane/sites/discworld/newbie.html). The best wiki refused.

### 14.1 Rules

- Hundreds of skills in 8 trees, no classes beyond the guild, no cap. Each special act costs **guild points** that come back with time; the crush blow costs 45. Different branches feed different pools.
- A special blow can fail in two ways: you never get set (you lose the round) or you botch it (a weak blow).
- With several foes, you must *concentrate* on one before you may use special blows.
- Magic on a weapon makes it hurt more **and** harder to use, and wears off in two or three weeks.
- Growth: use a skill on something that you *sometimes* fail. Too easy or too hard teaches nothing. Those who watch may learn. Or pay: a guild is cheapest, then a
  player with about twice your skill; teaching yourself is dearest.

### 14.2 Combinations

Few are written down where I could read. *Sense of direction + paper -> better maps*: skills with second uses nobody told you of [snippet]. *A spell against prying eyes + you -> wizards cannot scry you* [snippet].
*Concentrate on one foe of many + special blows -> he falls first; forget it, and you lose the act* [read].

### 14.3 Makers: statements on depth not found (**unknown**).

### 14.4 Failures

Skills are badly explained and players must test them [snippet]. Learning in the "sweet spot" became scripts [known].

### 14.5 Learning: guild, other players, home-made tables.

### 14.6 What carries over

**You learn only where you might fail** is the best growth-by-use rule I found: it points the player to *harder* places, where simple repetition points to rabbits.
Also: a spell that helps and hinders at once.

---

## 15. Aardwolf and BatMUD: two answers to "how much"

### 15.1 Aardwolf [read: [classes](https://www.aardwolf.com/wiki/index.php/Help/NewGuide-Classes)]

Seven classes with four branches each. At the top you begin again at level 1 and add a class, 7 times, then 10 tiers of that [snippet]. Depth is mostly *length*.
One command, `spellup`, casts every helpful spell you lack. **That command is a confession**: if the right answer is always "all of them", it was never a choice. 
Carries over: nothing but the warning.

### 15.2 BatMUD [read: [mage guide](https://batmudnotes.blogspot.com/2024/06/mage-guild-guide.html), [new player guide](https://batmudnotes.blogspot.com/2023/01/new-player-guide.html)]

**Rules.** Each element has a ladder of spells that take 1, 1-2, 3, 3, 4 and 7 rounds. Longer is stronger; some want a reagent. Seven elements; each foe takes each differently. Using an element deepens it.

**The reading.** The foe's answer to your spell tells how much got through, in fixed words: *screams in pain* (none stopped), *writhes in agony* (20%), *shudders from the force* (40%),
*grunts from the pain* (60%), *winces a little* (80%), *shrugs off* (all).

| Rule + rule -> outcome | What beat it |
|---|---|
| one short spell of each element + the words -> you know which long one to use | foes with more than one answer |
| a summoned beast holds him + 4-round spell -> the long spell is safe | the beast dies |
| he is nearly dead + a 1-round spell -> no waste of a long one | - |
| kill the same kind again and again -> less and less, and at times a far stronger one comes | go elsewhere (the aim) |

**Growth**: first step into a room gives experience, more per room the more rooms you know; repeated kills pay less, by you and by all. So the land is the teacher.
**Failures**: a death scars you; re-birth to try a new guild is the real game for old hands, which one short story cannot have.

**Carries over, strongly.** *Six fixed sentences for "how much got through"* is the cheapest information system in this study: text only, no numbers, learnable, true every time. And
first-visit growth rewards seeing the author's rooms, not killing in one of them.

---

## 16. Armageddon

Read: [overview](https://en.wikipedia.org/wiki/Armageddon_(MUD)). Its old site is gone; magic rules [snippet: old.armageddon.org].

1. **Rules.** No levels shown. Skills grow by use and by *failure*, and you see only a broad word for them. Death is for ever. A spell is five words in fixed order: power, reach, element, sphere, mood. Magic is feared: cities ban it or put a collar on the mage.
2. **Combinations.** *Cast where you are seen + a city that hates it -> hunted by everyone*: a skill whose price is paid in people's opinion. What beat it: secrecy, a patron. That is a reading of the rules; I found no player's account of fights.
3. **Makers.** They wanted a harsh land to live in, not to win [known].
4. **Failures.** Knowledge leaked out of the game and could not be put back; closing one city in 2015 drove people out; weekly logins fell from 267 (2010) to 171 (2020), closed October 2024 [read].
5. **Learning.** In the story, by a teacher or by risk. 6. **Carries over**: *a social price on a skill* needs only people in rooms who saw. It is the best stand-in for "other players": **witnesses**. Not: lasting death, secrets that lean on nobody telling.

---

## 17. Genesis and the LPMUD family

Read: [guilds](https://genesismud.org/occGuilds.php). The library itself: [known].

1. **Rules.** You hold one main guild, one lay guild (a shorter set of skills), one race guild and one craft guild, each with oaths, limits of race or faith, and its own special blow. Each takes a share of what you learn [snippet]. In LPMUD each room and thing is a small program, so one builder can give one object its own verb [known].
2. **Combinations.** *main guild + lay guild -> your own mix*, held in check by the oaths; *the Calian guild's team + flanking -> one band fights two groups at once* [read, one line only]. How others beat it: **unknown**.
3. **Makers.** Few words found: **unknown**.
4. **Failures.** Every builder made own rules, so nothing met anything: a hundred clever things, no shared states [known]. This is the exact opposite of LegendMUD.
5. **Learning.** Guild masters, tests that can kill.
6. **Carries over**: *one main school in full and one lesser in part* is a better limit than "anything"; an **oath** (gain this, never do that) is depth for two lines. The warning: *special cases do not combine; shared states do.*

---

## 18. God Wars II (added: the most elaborate hand-to-hand fight in text)

Read: [tutorial](https://godwars2.github.io/help/tutorial), [techniques](https://godwars2.github.io/help/techniques), [interleaving](https://godwars2.github.io/help/interleaving), [maker's interview](https://gaminghud.wordpress.com/2011/08/15/meet-the-devs-kavir-of-god-wars-ii/).

1. **Rules.** Four body parts, each with its own small queue: left hand, right hand, feet, head. You type part + act. Short strings become named blows: fist then strike is a jab; fist, strike, strike is a hook. Long ones may hold short ones inside them. Which blows exist depends on the weapon, *the other hand*, stance, load, and whether you fall, jump or are caught. Speed gives points per second; below nought you are tired. The listing claims over 12,000 techniques [snippet].
2. **Combinations.** *a short blow that is the start of a longer one -> it fires on the way*. What beat it: **unknown**; I found rules, not accounts of fights.
3. **Maker.** In his older game he was so taken with "cool" features that there was very little play; some features in the new one were dropped because they "added realism at the expense of fun" [read].
4. **Failures.** The interviewer calls it a shock even to old hands [read]. Most players ended by binding whole strings to one key [known], which turns a language back into a button.
5. **Learning.** A tutorial inside the game, and tables.
6. **Carries over.** The idea that **this round's act decides what next round's act is** (jab, then hook). For one thumb: two steps, never four parts.

---

## 19. Final Fantasy XI and Dark Age of Camelot (added: the two clearest *chain* rules)

### 19.1 Final Fantasy XI [read: [skillchains](https://www.bg-wiki.com/ffxi/Skillchains)]

- Every strong blow carries a hidden *property* (8 simple ones). A second blow 3 to 10 seconds later joins with it if the pair fits, **and order matters**: piercing then cutting makes *Distortion*; cutting then piercing makes nothing.
- Joined blows add half to all of the closing blow's harm as magic; more links, more harm. For some seconds after, the foe is weaker to that element, and a spell of it cast in the window bursts.

*rule + rule*: **first blow + right second blow -> burst; + right spell in the window -> again.** One small table gives all weapons something to say to each other and to mages. What beat it: bad timing; foes that drink the element and are healed.
Failure: it is a table. Players looked it up, and parties did the best line for hours [known]. It needs 2 or 3 people. Alone: **your own blow last round + your own blow this round.**

### 19.2 Dark Age of Camelot [snippet: official and fan pages; details [known]]

- A *style* has a key: from behind, from the side, after you dodge, after you block, or after another style has hit. At most two are queued: the one you hope for and the one you fall back on.
- *Dodge -> the style that needs a dodge -> a follow-up that stuns (about 9 s in one test [snippet]) -> walk behind him -> the style from behind.* **Defence opens attack.**
- Failure: sleep that took a whole army out of a fight. The makers stacked up answers: resistance, abilities that shorten it, one that frees you [read: [order of cuts](https://www.darkageofcamelot.com/article/friday-grab-bag-03292019)]. Five layers of cuts show a state that was too strong from the start.

**Carries over**: "after you parry, this is open" is a perfect six-second rule. The foe's act gives you the option, so no fight is the same list.

---

## 20. What Koster and Bartle wrote

### 20.1 Bartle, *Designing Virtual Worlds* [read: [the book, free from its author](https://mud.co.uk/richard/DesigningVirtualWorlds.pdf), chapters on skills, combat, meaning] and [*Hearts, Clubs, Diamonds, Spades*](https://mud.co.uk/richard/hcds.htm) [read]

- **Breadth and depth are two things.** Breadth is how many things you may do. Depth is *understanding*: what acts cause, how the physics meets, "the ability to use things in unintended ways". New players want breadth and only to know depth is there; old ones want depth.
- **Half-depth is worse than none.** If one tree can be felled and no other, players see the painted wall. Better no trees than one.
- **Plan it from the first day.** Depth eats time, but far less than depth added later.
- **Skills with two uses** are good and hard to contrive. They have "more justification for existing" than skills with one.
- **Growth.** He lists: from success, from *near failure* (his favourite), from levels, from purchase. Random gains make players complain of bad luck; a bin filled by pebbles does not. Never sell a skill that speeds up learning: all will take it first.
- **Skills that fade** (Ultima Online) sound good; players hate losing what they learned, and above all not choosing which.
- **Why MUD1's fight was simple.** You want to see at once how you are doing. More complex: no time to take it in. Simpler: no fun. And his list of ways to enrich it: recovery time, single blows, stances, where you hit, kinds of harm, wounds, states that add up, scripts. Few worlds with a very complex fight avoid being ruled by it.
- **Do not let the world scale to the player.** Foes that are clever with the clever and dull with the dull feel like mockery.
- **Explorers** (the players who want mechanics) are fed by vague help, cryptic hints, commands with deeper effects, and lower pay for mere winning.

### 20.2 Koster

The repo holds his books and talks ([lessons](koster-design-lessons-2026-10-15.md)). His site refuses readers, so nothing new was taken from it. New here: in a staff lecture at LegendMUD he (under his staff name, Ptah [known]) said that the game "is SMALL ... it's DEEP, but it's small", and that this is what
explorers like; he names large shallow ones as the opposite [read: [lecture](https://archive.legendmud.org/Community/lectures/ptypes.html)]. A player in the same hour says his joy is not foes, places or goods, but how skills work and how to "use them in unexpected ways" [read]. That is the owner's memory, in a player's words, at the time.

### 20.3 The designers' list, 2004 [read: [MUD-Dev, "Cognitively interesting combat"](http://mud-dev.zer7.com/2004/8/30536/), [reply](http://mud-dev.zer7.com/2004/8/30575/)]

Others, not Koster. Measures offered: how many different rules are used, how often, how many acts you choose among. Claims: one choice among twenty is not ten yes-or-no choices; if you know his next move the game is over;
each attack should have **more than one good answer**. The counter-claim is as useful: a fight that comes very often should think like solitaire, *most* moves easy, not like chess. So either fewer, distinct fights or lighter ones.

---

## 21. Across the games

Claims here rest on the sections named in brackets. Where a sentence is my own judgement it says so.

### 21.1 Patterns several games share

| # | Pattern | Where seen | Why it works |
|---|---|---|---|
| 1 | **Few states, read by many skills** | LegendMUD's posture ladder (1), Diku's sitting, sleeping, blind (3), Guild Wars' ten conditions (4), SWG (9) | A new skill meets all the old ones with no extra rule. Genesis is the control case: each builder made his own rule and nothing met (17) |
| 2 | **A place asks the same question of everybody** | Diku's room flags (3), LegendMUD's water (1), MUD1's floor and streams (13), EverQuest's doors and narrow ways (6) | One fact in a room changes every skill used there |
| 3 | **Each control is broken by a different thing** | EverQuest's table (6), LegendMUD's "does it wake him?" (1), the trapped pouch (8) | The player must match control and follow-up. The same two skills in the wrong order fail |
| 4 | **Helpful things can be used to harm, and the reverse** | flight and dispel (1), the 55 monk's own low health (4), the pouch (8), blur and going unseen to break a charm (6) | The maker writes one rule and gets two uses |
| 5 | **The other side's act opens yours** | "after you dodge" styles (19), the stance dance (5), breaking a heal as it starts (8), guard by what you see (12) | No fixed list can be best, since half of it belongs to the foe |
| 6 | **Two harms at two speeds that meet** | explosion and bolt (8), deep wound and two blows (4), chains within a window (19), spell made ready before the fight (5, 8) | Time becomes a thing to build with |
| 7 | **Foes play by the player's rules** | MUD1's mobiles (13), Guild Wars' monsters with the player's skills (4), RuneScape's training man (12) | The foe is the teacher; you have felt a skill before you own it |
| 8 | **What you carry is a choice** | eight slots (4), eight spells in memory (6), ship slots (10), load that weakens you (13) | Knowing what is ahead becomes worth something |
| 9 | **Gain stops where there is no risk** | Discworld's sweet spot (14), GemStone's ten levels (5), BatMUD's falling pay (15) | The only rule found that points a player *away* from the rabbits |
| 10 | **Fixed words for a hidden number** | BatMUD's six sentences (15), DragonRealms' named balance (5) | Text can carry exact information without one digit |

**One more, about failure.** In nearly every game the thing that killed depth was the same: *something that took away the other
side's choice for too long, or that made one set of skills right everywhere.* Blindness and the long stun in LegendMUD; the hammer
chain; army-wide sleep in Camelot; the tank mage; Ursan Blessing; the herding tank; a food that
gives 95 against falling. None was a shortage of content.

### 21.2 Patterns that conflict, and which side fits us

| Conflict | One side | Other side | For one player, one author (my judgement) |
|---|---|---|---|
| Change skills freely or hardly ever | Guild Wars: free in town (4) | LegendMUD's designer: instant switching removes the challenge (1) | Free, but only at a fire. And the fire must be near: "walk back and change two slots" was called homework (4) |
| Teach the chains or hide them | LegendMUD staff lectured on them (1) | Bartle: vague help, cryptic hints feed explorers (20) | Teach the *first link* openly, every time. Hide the second links and the places |
| Many answers or one hard counter | The 2004 list: more than one good answer to each attack (20) | RuneScape: only the right guard works (12) | Hard counter only with a clear sign, and always a second, dearer answer |
| A boss is immune, or needs more | EverQuest: lists of the immune (6) | City of Heroes: strengths add up to a number (11) | Needs more. An immune list deletes skills the player chose |
| Fights often and light, or rare and deep | "solitaire" (20) | LegendMUD's older, longer duels (1) | Both, and the author says which is which |
| Growth by use teaches, or turns play into work | Discworld, DragonRealms' pools (14, 5) | Macros in UO, DragonRealms, RuneScape (8, 5, 12) | Use counts only the first times, or where you may fail |
| Hide information or show it | Achaea hid it against scripts (2) | BatMUD said it in fixed words (15) | Show it. We have no scripts to fight |
| Luck or none | LegendMUD: luck evened out in long fights, decided short ones (1) | City of Heroes' holds: none (11) | No luck on any control. Luck only on small things, many times |
| Limits on growth or freedom | LegendMUD's towns: classless drifts to *sameness* (1) | Ultima Online: any seven skills, then two or three builds (8) | Both ended narrow. What kept variety was *different foes*, not the limit |

### 21.3 The cheapest rules per surprise

Ranked by my judgement: how many other rules each meets, against what the author must write. "We have it" means our design documents, not built code.

| Rank | Rule | What the author writes | What it meets | We have it? |
|---|---|---|---|---|
| 1 | A tag on a room: water, narrow, height, dark, no way out (3) | one tag, and the room's text already says it | every move, every state | Yes, but built last |
| 2 | Anything you may lay on a friend, you may lay on a foe; removal takes off anything (1) | nothing | every helpful art | **Only for Lift** |
| 3 | Each state has its own breaker (6) | one line a state | every attack, every friend, fire, noise | Mostly |
| 4 | Your small harm frees you from a large hold (8) | one line | every small harm you own | No |
| 5 | After a parry, something is open (19) | one line a weapon | every foe's big attack | One late master box |
| 6 | The foe loses his turn getting up, or putting out fire (5) | one line a state | every set-up | Partly (Off balance) |
| 7 | What he was doing is lost if he is struck at the start: a drink, a bandage, a word (8) | one line a habit | every foe that heals | Only for big attacks |
| 8 | Strengths add up to a number (11) | one number a foe | every control | No: lists of immunity |
| 9 | Fixed words for how much got through (15) | 5 or 6 lines for the whole game | every harm and every foe | No |
| 10 | The floor holds what was dropped (13) | nothing | disarm, load, theft, fire | Yes |
| 11 | Somebody saw it (16) | one line a witness | theft, arts, killing | Yes |
| 12 | Words that combine (1) | one line a *pair* that works, one a word that does not | all targets | Partly: nine fixed words |

The dear ones, for comparison: a hundred and fifty named afflictions (2), a thousand skills (4), 12,000 blows (18), classes stacked on
classes (15). Each gave length or breadth.

### 21.4 What a limit on carried skills does

**For depth**

1. It gives *knowledge of the road* a worth. This is the strongest effect, and it holds only if the player can learn what is ahead.
2. It lets the maker add skills without adding power. Width is free.
3. Each slot has a price. A cure carried is a blow not carried.
4. It keeps the page small and gives the player a self.

**Against depth**

1. **Must-haves eat it.** In Guild Wars healing yourself, raising the fallen and the elite's own needs took slots, so eight was often five or six (4).
2. **Narrow skills die.** What helps twice a game is never carried. Skills for one place only, and the quiet ones, go first.
3. **It hides combinations.** You cannot stumble on what two skills do together if they are never in the bag together. Shared states soften this, since one of your own can
   meet rain, fire, a friend's act, or a foe's.
4. **A best set appears,** and then the limit makes it the only one. Foes that differ hold this back; nothing else found did.
5. **The surprise death.** Locked choice + unknown danger = a walk back, which is not a decision.

**What the sources say made it work:** free change in safety; foes that demand different answers; states made by one school and read by another; no two skills for one
job (4, 10). **What broke it:** one skill that replaced the bar; being untouchable without a gap; a public answer book (4). EverQuest
had the same number, eight, with a slow change (6). There the limit gave less, because the role in the group was fixed.

**For one player alone** the count is harsher than in any of these games. There is no healer and no one to stand in front. The
three things he cannot be without (an answer to the big blow, a mend, a way out) must be outside the eight, or he has five.

### 21.5 Growth by use, by points, by teachers

| | By use | By points | By teachers |
|---|---|---|---|
| Seen in | UO, Discworld, DragonRealms, Armageddon, RuneScape (8, 14, 5, 16, 12) | Guild Wars (4), SWG (9); GemStone [known] | LegendMUD, Genesis (1, 17); Diku [known] |
| Gives | You become what you do. No menu | Clear trade-offs; the next point costs more, so you lean | A reason to travel; a person and a place tied to each skill |
| Breaks by | Macros and empty repetition, in every one of the five games | One best table, soon published | A list of errands; the skill is *given*, not understood |
| Deepens when | it pays only where you might fail, or only the first times | change is free, so points are a try and not a sentence | the teacher *shows* it: the deed asked, or the bout, uses the skill |
| Does for depth | Weak alone: it says what you have done, not what you understand | Strong for choice | Strong for meaning, weak for choice |

The best three-part form I can build from these (my judgement): **a teacher shows it, risk ripens it, the fire chooses it.** Use without risk should give nothing.

---

## 22. Against our own design

Read only after the research: [combinations](../design/combinations-2027-01-01.md), [skill trees](../design/skill-trees-2026-12-31.md),
[combat round](../design/combat-round-2026-12-31.md), [fighting skills](../decisions/owner-decision-fighting-skills-2026-12-31.md),
[the depth goal](../decisions/owner-decision-depth-goal-2027-01-01.md). Nothing in them has been played. What follows is my judgement, each
point tied to a section above. Counts of our own tables were made by script on 2027-01-01.

### 22.1 The verdict

**The theory is right and the plan is upside down.** The documents say depth comes from a few shared states and from places. Every strong source
agrees (21.1). Then the plan builds breadth first and the cheapest depth last. Of the 120 listed combinations, 29 wait for the ninth and last step, and only
25 can exist by step 3. The owner's own example is one of the 29. Meanwhile the first fights the owner will judge have one kind of foe act to read.

**It is also too big for its author.** 148 boxes, 38 open actions, 22 states, 120 combinations. Guild Wars' makers started a new game
because there were too many skills to balance [snippet] (4). A player who rated them all found that two skills for one job means one dead skill. We are not exempt.

### 22.2 What is right: keep it, whatever else moves

| Rule of ours | Evidence |
|---|---|
| States, never named pairs | 1, 3, 4; and 17 as the warning |
| Steadied after any control; no state stacks | LegendMUD's long stun (1), Camelot's five layers of cuts (19), RuneScape's gap after a freeze (12) |
| Double harm at most, from day one | City of Heroes took its unlimited stack back in public (11) |
| A spell costs the round like a blow | The tank mage won because blade *and* spell came in one moment (8) |
| A refused move becomes a swing and says what was missing | BatMUD and DragonRealms teach by exact words (15, 5) |
| The foe's warning is a chance, not a beat | A known next move ends the game (20) |
| Armour is a trade: metal, loud, drags | MUD1's load (13); Discworld's weapon that hurts more and handles worse (14) |
| A piece of gear gives a property, not a plus | EVE dropped tiers for purposes (10) |
| Foes use the same states and acts | 4, 12, 13 |
| "Beaten by" beside every combination | No source I read did this on paper. It is the best habit in the document (judgement) |

### 22.3 What it lacks

**L1. A reason to choose between answers.** In the measured model a player who reads every warning wins 93% against the boar; one who only waits, 63%. Good. But the reading is a single
bit: *a big blow comes, so press Guard or Break, whichever is ready.* Guard takes 75% off everything physical. That is a reaction test, and after ten fights a habit. The design's own third principle lists five answers
with different prices, but to one kind of sign, and most of them come later. RuneScape's fights rest on one more bit: *which kind* comes (12). **Add at least three signs with different best answers:**

| The line tells you | Best answer | A second, dearer answer | What goes wrong |
|---|---|---|---|
| He gathers to *charge* | step aside, brace | Guard (safe, no gain) | Break from in front: you are run down |
| He *lifts high*, slow and heavy | Break, or hit first | step aside | Guard: it breaks the guard |
| He *draws breath* to cry or to speak | Hush, or any hit | cover your ears (Set your feet) | Guard does nothing |
| He *reaches for the flask or the cloth* | any hit spoils it | let him, and use the free turn for a long move | waiting |

A big attack already has its own warning line and may carry steps. What is new is that a move asks *which* wind-up it meets. For step 3 the first three signs are enough, if Brace and Step aside are brought forward to it.

**L2. Defence that opens attack.** "After you parry, this is open" is the best-fitting rule in the study (19, 5). We have it once, as a *master* box (Turned blow), and masters come last of all.
Make it the base rule of Guard: *a warned blow, guarded, leaves him Off balance.* Then Guard is the start of a plan and not a pause. The model already shows that always guarding loses,
because Guard gives nothing back.

**L3. Foes that mend, and mending that can be spoiled.** Curing is half of the depth in Achaea and in Ultima (2, 8). No foe in the documents has a habit of mending itself. So Bleeding, Poisoned and Hushed have little to prevent.
Give each thinking foe *one cure habit*, told by a line, that a blow at the right time ruins. The same for the player: a bandage while a fast foe strikes may be lost.

**L4. Ways in.** In Achaea a cure needs a way in, and some harms close one (2). Ours is nearly there. Say it once: **Off balance: no quick thing. Hushed: no call and no word. Held: no feet. Blinded: no aim.**
Four states, four kinds of act. Then two harms together are a small lock that the player can *reason* out, and no one wrote it.

**L5. Harm that arrives later.** Two- and three-round moves delay the *actor*. Nothing of ours delays the *harm* while you act on. Explosion now, bolt next, both land at once (8). Add one or two words that land at the end of the
next round while the speaker is free. The "word laid in a thing" (A37) is this idea, at step 9. Move one such word to step 5.

**L6. Help laid on an enemy.** The owner's memory works because a helpful spell may be cast on a foe (1). We allow it for one word, Lift. Make it the rule for *all*: Stone skin on a foe who stands in the ford (our own text says heavy, loud, cannot swim);
night-eye on a man just before you light the lamp; a feast for the watch. It costs a line or two each. It is rank 2 in 21.3.

**L7. A strength number in place of "immune".** Our answer to control chains on great foes is a fixed list of immunities. In EverQuest that list was the dull part (6). In City of Heroes a boss simply needed more at once (11). Say: *a great beast is staggered by one
helper and stunned only by two within two rounds.* No luck, easily said in a line: "he shakes his head, but keeps his feet".
Keep true immunity for what has no legs, no ears or no blood.

**L8. Fixed words for how much got through.** Six sentences for the whole game (15). Without them the player cannot learn that mail turns cuts or that wet wood will not take fire except by reading numbers we do not show. Cheapest row in the study.

**L9. Foes that make eight matter.** The documents say which foes reward which tree, but not how different the troubles of one road must be. In Guild Wars this was one of three things that made the limit work (4). Rule for an area: *at least three kinds of trouble between two fires, no single eight best for all three, and two of
the three can be learned beforehand* (tracks, talk, smell, a scar on a gate).

**L10. A limit on easy practice.** The design says farming weak foes is possible, and to add a limit "only if play shows it". Play has shown it, in every game here where use taught (21.5). Do it now, in one line: *each kind of foe, each lock, each cliff teaches the first three times; after that, only
what could have beaten you teaches.* It is deterministic and needs one count a kind.

### 22.4 What it has that failed elsewhere

| Ours | Failed where | How it will fail here |
|---|---|---|
| **Breadth first**: 148 boxes, 38 actions | Diku's two hundred skills, ten used [known] (3); Guild Wars' dead skills (4); Aardwolf (15) | The author writes lines for boxes nobody readies. Quick cuts and Flurry, Bash and Shield bash and Trip, Battle cry and Heartening song: pairs that do one job |
| **Helpers put on before the fight**: Stone skin "at the door", Whet as a "daily habit", Feast for a day, draughts, oils, wards | Diku's opening list (3), Aardwolf's `spellup` (15), SWG's food (9) | If the right answer is "all of them, every time", it is a chore with six taps |
| **Draughts that switch off a state for minutes**: clear-mind (no fear, no sleep) | SWG: food gave about 95 against falling for 12 minutes and the state game was over by lunch (9) | One bottle deletes the roar and the lullaby for a whole fight |
| **Masters that only make it faster**: One arrow, Physician, Two words, Weapon master | EVE's tiers (10). "Two words" is also blade-and-spell in one moment (8) | The master is simply better, so it is always ready: seven slots |
| **Break, then Finishing blow** as a fixed opening | LegendMUD: who stuns first wins (1) | Break is ready again after 3 rounds; Steadied lasts 3; a fight lasts 5 to 7. So the pair fits once at the start and perhaps once more, needs no reading, and is right against any single foe. It will be *the* way to play by the second evening |
| **Full loss of the turn for the player** if foes stun, hold, put to sleep and hush him | Blindness in LegendMUD, sleep in Camelot, hammer chains (1, 19, 4) | Alone, with no friend to wake him, he watches a list of lines |
| **Everyone may learn everything** | LegendMUD: all mastered all, and builds became alike (1) | The owner has decided this, and eight ready slots repair half. See 22.5, row 14 |
| **No page of combinations, never a hint in advance** | LegendMUD taught chains by lecture (1); opacity hurt Achaea, EVE and Discworld (2, 10, 14) | On a phone, in short sittings, many players will never find the second skill (judgement) |
| **Foes that learn: "the same trick works less well the third time"** | Asheron's Call weakened popular spells and took the rule out again (7); Bartle on worlds that scale to you (20) | It punishes the player for having understood something |
| **Wear on weapon, armour, tools, clothes, bow, lute** | Asheron's Call's parts after the secret was gone: cost only (7) | Six things to mend and no decision in any |
| **Opening boxes by teacher or quest, each with its errand** | A list of errands (21.5) | Up to 120 gifts and tasks to write |

**Fight length is a problem of its own.** The model's fights last 5 to 7 rounds (median), one move a round. Steadied takes three. A Quake takes three. Eight readied skills cannot even be *shown* in such a fight, and a plan of three steps is half of it. LegendMUD's players said the same when their fights
were cut in half: the opening decided everything (1). We do not need longer fights everywhere. We need **two sizes**: common ones of 3 to 5 rounds, light as solitaire, and a few named ones of 10 to 15, where the foe changes his habit once.

**One number to mend.** A player who presses moves at random wins 59% against the boar, and one who presses nothing 63% (raider: 77 and 86). So the curious beginner is punished for touching the buttons. Try to bring random play level with waiting, or a little above.

### 22.5 Change, add, cut

Steps are those of the nine-step plan. "Owner" marks what touches a decision already made, so it needs the owner's word.

| # | Do | What exactly | Evidence | When |
|---|---|---|---|---|
| 1 | **Change** | Split step 9. Take out the cheap half: *narrow*, *height*, *shallow and deep water*, and "a marked foe follows one room". Put them with step 3. Leave digging, dams, rumours and snares at 9 | 1, 3, 6 | 3. Owner (he agreed that following comes last) |
| 2 | **Change** | Guarding a *warned* blow leaves the foe Off balance. Delete the master Turned blow | 19, 5 | 3 |
| 3 | **Change** | Break used on a foe who is *not* winding up only makes him lose his footing for that round: no Finishing blow after it. Used on a wind-up, it stuns and opens the finish. So reading, not the calendar, gives the combination | 1, 8 | 3 |
| 4 | **Add** | Three or four kinds of warning with different best answers (L1). At least two good answers each | 12, 20 | 3 |
| 5 | **Add** | One foe in step 3 that uses two states on the player, before the player owns them: the spider or a trained man. Step 6 is too late for the first teacher | 4, 12, 13 | 3 |
| 6 | **Add** | Any art or draught you may lay on a friend, you may lay on a foe (L6) | 1 | 2 |
| 7 | **Add** | Six sentences for how much got through (L8) | 15 | 3 |
| 8 | **Add** | No state on the *player* takes away every act. Stunned: you may still Set your feet, or spend a hurt to come to yourself ("bite your tongue"). Asleep and Held: one struggle a round, which shortens it | the pouch (8), 1, 19 | 3, before any foe stuns |
| 9 | **Add** | Foes' cure habits, and spoiling them (L3, L4) | 2, 8 | 6, one foe in 3 |
| 10 | **Change** | One preparation at a time: one ward *or* one edge *or* one changing draught. The new one ends the old | 3, 9, 15 | 2 |
| 11 | **Change** | A draught against a state turns aside *one* such blow and is then gone. Night-eye and diver's stay, since they answer a place and not a foe | 9 | 6 |
| 12 | **Change** | Great foes: a number of helpers needed, not a list of immunities (L7) | 11, 6 | 6 |
| 13 | **Add** | Practice only the first three times for a kind, and after that only where you might have lost (L10). A first visit to a room, or a first meeting with a state, also counts | 14, 15, 20 | 4 |
| 14 | **Add, perhaps** | One *oath* in each tree: take this gift, never do that (no metal; no blow from behind). It gives difference between characters without limiting learning | 1, 17 | 4. Owner |
| 15 | **Change** | "Foes learn" only as something *seen*: the one who got away comes back with a cloak of wet hide. Never a hidden lower chance | 7, 20 | 6 |
| 16 | **Change** | Teach the first link aloud. Each teacher's bout shows a two-step chain and says so. The journal may then hold a *half* line ("something wet, and then ...") | 1, 20 | 3 |
| 17 | **Add** | A third door to a box: a foe who used it on you, and whom you then beat. In Guild Wars you owned it after you had felt it | 4 | 6. Owner (now: teacher or quest) |
| 18 | **Cut** | All masters, until each tree has been played; and for good those that only save a round. Put in their place, if any, a master that *changes a rule at a price* | 10, 4 | now |
| 19 | **Cut** | One of each pair that does one job. Start with the 36 boxes of the design's own "smallest whole" and admit a new box only when it replaces one or adds a state-reader no one has | 4, 10 | 3 to 6 |
| 20 | **Cut** | Wear on everything but the edge of a blade and the string of a bow. Keep "a thing can break" as an event, not as a meter | 7 | 8 |
| 21 | **Change** | Two fight sizes, 3 to 5 rounds and 10 to 15, chosen by the author | 1, 20 | 3 |
| 22 | **Add** | One word with *late harm* | 8 | 5 |

### 22.6 "About eight ready": make it work

The number is fine. The rule is not finished. Without the lines below it will do what it did in Guild Wars at its worst: eight named skills, the same for everyone.

1. **Say what is never counted.** Guard, one bandage or drink, flee, stand, the plain swing, every open action (all 38). These are the "open, survive, get away" of a man alone (21.4). Also all boxes that take no time in a fight: 55 of our 120 line boxes are of that kind (herbs, cooking, tracks, doors). If Sow and Cook
   must fight Shock for a slot, nobody will ever sow.
2. **Then about 65 boxes compete for eight places.** Consider six. One move a round, 5 to 7 rounds: the player will use four or five. The combat page has three places in sight. Try six and eight in the fight tool before the number is fixed.
3. **At most one of the eight may be a "great" one** (Quake, Lullaby, Overhead, Ring of fire). It gave builds their name and their shape (4).
4. **The fire must be near, and the road must speak.** No area where the nearest fire is more than a few rooms from the trouble it prepares for. Before each fire, two signs of what is ahead (L9).
5. **No skill may replace the eight,** and nothing may make the player untouchable without a gap (4).
6. **Let the other half of a chain come from outside.** With eight, a player will often carry only one half. Rain, water, oil on a shelf, a hound or the foe's own blow must give the other. This is why places must come early: *the limit makes places more needed, not less.*
7. **Three saved sets,** named by the player, changed with one press at the fire. Re-picking eight of sixty by thumb is a chore.

### 22.7 The depth bar

Good: it counts chains, asks for five ways through, and fears the one best way. Three changes.

- "No way wins more than half" must be measured *per foe and across foes*: one set of eight must not be best against all foes of an area. That is the failure that really happened (4, 8).
- Add: **for each warning, at least two answers that win, from different trees** (20).
- Layer 7, "knowing beats numbers", is the best sentence in the document. Test it first, in step 3, not last: a level-1 character who knows the foe against a level-3 who does not.

### 22.8 If only five things are done before step 3

1. Guarding a warned blow opens the foe (row 2).
2. Break opens the finish only when it stops something (row 3).
3. Three kinds of warning (row 4).
4. Narrow, height and water in the first fights, and one foe that follows (row 1).
5. Nothing ever takes the player's whole choice away (row 8).

None of the five adds a skill. Together they turn step 3 from a test of reflex into the smallest whole of what the owner remembers.

### 22.9 Where I may be wrong

- Most evidence comes from fights between *people*. A foe with two habits will be learned in a few meetings; I assume that many foes with few habits can stand in for one person with many. Only RuneScape's training man and Guild Wars' monsters support it directly.
- "Guard opens the foe" may make Guard the one best answer. It must be measured with row 4 in place, never alone.
- What the sources call best was often best at the highest level of play. Most of our players will never be there. For them the plain swing must go on working, as the design already promises.
- The ranking in 21.3 is judgement, not count.

---

## 23. What could not be read, and what was not found

- **Refused automated reading, so not used beyond search excerpts:** Raph Koster's site (not tried, as told), the Guild Wars wiki, all Fandom wikis (Asheron's Call, Wheel of Time MUD), the Project 1999 forum and wiki, both RuneScape wikis, two Ultima Online sites, the Asheron's Call encyclopedia, Game Developer, the best Discworld wiki, Massively, GameFAQs, Top Mud Sites.
- **A slip, told plainly:** two Guild Wars wiki pages (skill interface; elite skills) were read by a plain download before I saw that the site refuses automated tools. I then stopped. Claims from them are marked in section 4.
- **Gone or behind a login:** Armageddon's old site; LegendMUD's help files; one LegendMUD player's private pages.
- **Not found in writing:** the owner's fly, water and dispel combination as something players did (each rule it needs was found); why Asheron's Call dropped its spell economy; any statement by the makers of Diku, Discworld or Genesis on depth; whether EverQuest's kiting was planned; accounts of real fights in Armageddon, Genesis and God Wars II.
- **Thin sections:** 12 (RuneScape), 14 (Discworld), 16 (Armageddon), 17 (Genesis), 19.2 (Camelot).
- **Numbers** from player guides were true for one server and one year. Use them as shapes, not as values.

---

## Sources

Every link used above, by section. Whether a page was read or only seen as an excerpt is marked beside the claim. A link given for a
snippet was not opened, or refused.

**1. LegendMUD**

- old website: <https://archive.legendmud.org/>
- official wiki: <https://www.legendmud.org/index.php/Main_Page>
- LegendHUB wiki: <https://www.legendhub.org/>
- Magic: <https://www.legendmud.org/index.php/Magic>
- mage guide: <https://www.legendhub.org/wiki/details.html?id=734>
- thread: <https://archive.legendmud.org/Community/discuss/discussion_97/disc_97_113.html>
- Create list: <https://www.legendhub.org/wiki/details.html?id=695>
- Cause list: <https://www.legendhub.org/wiki/details.html?id=694>
- grouping lecture: <https://archive.legendmud.org/Community/lectures/grouping.html>
- 2017 update: <https://www.legendmud.org/index.php/Welcome_Board_Archive_-_Code_and_Areas_Update_8/6/2017>
- skills page: <https://archive.legendmud.org/Overview/skills.html>
- druid notes: <https://www.legendmud.org/index.php/Welcome_Board_Archive_-_Druid_Changes_Phase_1>
- roadmap: <https://www.legendmud.org/index.php/Welcome_Board_Archive_-_Roadmap_for_Game_Improvements>
- thread, 1996: <https://archive.legendmud.org/Community/discuss/discussion_96/disc_96_033.html>
- solo mage notes: <https://www.legendhub.org/wiki/details.html?id=729>
- notes: <https://www.legendhub.org/wiki/details.html?id=722>
- 1997: <https://archive.legendmud.org/Community/discuss/discussion_97/disc_97_183.html>
- 1998: <https://archive.legendmud.org/Community/discuss/discussion_98/disc_98_094.html>
- 1998 thread: <https://archive.legendmud.org/Community/discuss/discussion_98/disc_98_073.html>
- player-killing lecture: <https://archive.legendmud.org/Community/lectures/pkill.html>
- fighter guide: <https://www.legendhub.org/wiki/details.html?id=797>
- sniper guide: <https://www.legendhub.org/wiki/details.html?id=728>
- charge: <https://www.legendhub.org/wiki/details.html?id=649>
- 1998: <https://archive.legendmud.org/Community/discuss/discussion_98/disc_98_152.html>
- 1996: <https://archive.legendmud.org/Community/discuss/discussion_96/disc_96_049.html>
- 1996: <https://archive.legendmud.org/Community/discuss/discussion_96/disc_96_002.html>
- 1997: <https://archive.legendmud.org/Community/discuss/discussion_97/disc_97_063.html>
- State of the Code: <https://www.legendmud.org/index.php/Welcome_Board_Archive_-_State_of_the_Code_Update>
- lecture, 2001: <https://archive.legendmud.org/Community/lectures/pk_04_01.html>
- thread: <https://archive.legendmud.org/Community/discuss/discussion_00/p971716657.html>
- guide: <https://www.legendhub.org/wiki/details.html?id=724>

**2. Achaea and the Iron Realms games**

- MUD-Dev: <https://mud-dev.zer7.com/1999/6/10235>
- combat page: <https://www.achaea.com/combat>
- Combat:Overview: <https://wiki.achaea.com/Combat:Overview>
- Affliction: <https://wiki.achaea.com/Affliction>
- forum and client notes: <https://github.com/haterade22/LEVI-Achaea>

**3. DikuMUD and its families (Merc, Circle, ROM, SMAUG, and their children)**

- Dragons Domain FAQ: <https://fromage-fraser.github.io/dd4/faq/dd-faq-11.html>
- MUME Bash: <https://docs.mume.org/wiki/pages/Bash>
- wiki: <https://wotmud.fandom.com/wiki/Bash>
- MUME Backstab: <https://docs.mume.org/wiki/pages/Backstab>
- PK tactics: <https://www.abandonedrealms.com/pk/pk_tactics.php>
- player-killing help: <https://abandonedrealms.com/help/playerkilling/>
- Massively: <https://massivelyop.com/2017/03/27/the-game-archaeologist-how-dikumud-shaped-modern-mmos/>

**4. Guild Wars 1: eight skills carried, over a thousand known**

- Bio Break: <https://biobreak.wordpress.com/2010/02/09/transplanted-ideas/>
- Wikipedia: <https://en.wikipedia.org/wiki/Guild_Wars_(video_game)>
- wiki: <https://wiki.guildwars.com/wiki/Elite_skill>
- Shamus Young: <https://www.shamusyoung.com/twentysidedtale/?p=1730>
- Sientir: <https://www.sientir.com/2019/03/guild-wars-1-skill-review-project.html>
- thread: <https://guru-archive-test.guildwarslegacy.com/thread?id=10177224>
- thread: <https://guru-archive-test.guildwarslegacy.com/thread?id=2802>
- guide: <https://guru-archive-test.guildwarslegacy.com/thread?id=3011155>
- thread: <https://guru-archive-test.guildwarslegacy.com/thread?id=10076091>
- Kill Ten Rats, 2010: <https://www.killtenrats.com/2010/11/30/gw2-interview-on-energy-and-skills-pt-2>
- Kill Ten Rats, 2009: <https://www.killtenrats.com/2009/09/17/guild-wars-interview>
- thread: <https://guru-archive-test.guildwarslegacy.com/thread?id=10247893&page=6>
- thread: <https://archive.guildwarslegacy.com/thread?id=10421036>

**5. DragonRealms and GemStone IV (Simutronics)**

- DR: <https://elanthipedia.play.net/Roundtime>
- GS: <https://gswiki.play.net/Roundtime>
- Stance: <https://gswiki.play.net/Stance>
- Combat: <https://elanthipedia.play.net/Combat>
- Ambush: <https://gswiki.play.net/Ambush>
- rogue guide: <https://gswiki.play.net/Beginner%27s_guide_to_playing_a_rogue>
- Experience: <https://elanthipedia.play.net/Experience>
- Experience: <https://gswiki.play.net/Experience>
- combat guide: <https://gswiki.play.net/Beginner%27s_guide_to_combat>
- Combo: <https://elanthipedia.play.net/Combo>
- fan FAQ: <https://www.oocities.org/homer3142/faq/TBA.html>
- policy: <https://elanthipedia.play.net/Mech_Abuse>

**6. EverQuest**

- Xymarra: <https://www.oocities.org/xymarra/Strategy/EnchanterStrategy.html>
- Game Studies: <https://gamestudies.org/0901/articles/interview_mcquaid_mcpherson>
- thread: <https://www.project1999.com/forums/archive/index.php/t-131305.html>
- bards: <https://everquest.allakhazam.com/db/classes.html?class=4&mid=115001641575105855>
- 2011 panel: <https://www.engadget.com/2011-10-14-gdc-online-2011-a-nostalgia-trip-with-the-original-everquest-te.html>
- ZAM: <https://everquest.allakhazam.com/wiki/EQ:_Quint_Kiting>

**7. Asheron's Call: finding spells by trying**

- handbook: <https://www.drunkenfell.com/index.php?title=Microsoft_Zone_Archive%2FAsheron%27s_Call_Handbook%2FThe_Way_of_Magic%3A_Of_Components_and_Items>
- wiki: <https://asheron.fandom.com/wiki/Spell_Research>
- player memoir: <https://oberstkrueger.com/asheron>
- encyclopedia: <https://en-academic.com/dic.nsf/enwiki/65135>
- postmortem: <https://www.gamedeveloper.com/design/classic-postmortem-i-asheron-s-call-i->
- article: <https://en.wikipedia.org/wiki/Asheron's_Call>

**8. Ultima Online**

- guide 1: <https://forums.uosecondage.com/viewtopic.php?t=9459>
- guide 2: <https://wiki.uosecondage.com/PvP_Guide>

**9. Star Wars Galaxies (before 2005)**

- PvP guide: <https://www.swgemu.com/archive/scrapbookv51/data/20071216103635/guides_018.html>
- beginner guide: <https://www.swgemu.com/archive/scrapbookv51/data/20071216103635/guides_085.html>
- player tests: <http://israfelsswg.blogspot.com/>

**10. EVE Online**

- turrets: <https://wiki.eveuniversity.org/Turret_mechanics>
- holding a ship: <https://wiki.eveuniversity.org/Tackling_Guide>
- dev blog: <https://www.eveonline.com/article/odyssey-ship-balancing>

**11. City of Heroes**

- status effects: <https://archive.paragonwiki.com/wiki/Status_Effects>
- diversification: <https://archive.paragonwiki.com/wiki/Enhancement_Diversification>
- Trick Arrow: <https://wiki.homecomingservers.com/wiki/EMP_Arrow>
- interview: <https://www.gamebanshee.com/hdk3>

**12. RuneScape (the old-school rules)**

- design article: <https://gamedesignskills.com/game-design/runescape-combat-systems/>
- a player's arena guide: <https://www.osrsadvice.com/t5016-last-man-standing-guide-tips-work-in-progress>
- post: <https://devtrackers.gg/osrs/p/db7028d9-question-from-a-noob-regarding-prayer-flicking>
- interview: <https://www.gamesradar.com/new-mmo-from-runescape-creator-lets-you-automate-and-afk-the-boring-stuff-instead-of-fighting-against-people-doing-this-lets-make-it-part-of-the-game/>
- article: <https://accountshark.net/blog/osrs-pete-kayer-pvp-challenges-ferox-october-7-guide>

**13. MUD1 and MUD2**

- fighting: <https://mud.co.uk/muse/fighting.htm>
- MUD2 combat: <https://mud2.com/CMS/index.php/help/library/46>
- magic: <https://mud.co.uk/muse/magic.htm>
- 1991: <https://mud.co.uk/richard/tglate91.htm>
- guide: <https://mud.co.uk/richard/imucg4.htm>

**14. Discworld MUD**

- a warrior's page: <https://www.oocities.org/timessquare/alley/2959/usefulin.htm>
- overview: <https://en.wikipedia.org/wiki/Discworld_MUD>
- new player page: <https://web.unbc.ca/~quinlane/sites/discworld/newbie.html>

**15. Aardwolf and BatMUD: two answers to "how much"**

- classes: <https://www.aardwolf.com/wiki/index.php/Help/NewGuide-Classes>
- mage guide: <https://batmudnotes.blogspot.com/2024/06/mage-guild-guide.html>
- new player guide: <https://batmudnotes.blogspot.com/2023/01/new-player-guide.html>

**16. Armageddon**

- overview: <https://en.wikipedia.org/wiki/Armageddon_(MUD)>

**17. Genesis and the LPMUD family**

- guilds: <https://genesismud.org/occGuilds.php>

**18. God Wars II (added: the most elaborate hand-to-hand fight in text)**

- tutorial: <https://godwars2.github.io/help/tutorial>
- techniques: <https://godwars2.github.io/help/techniques>
- interleaving: <https://godwars2.github.io/help/interleaving>
- maker's interview: <https://gaminghud.wordpress.com/2011/08/15/meet-the-devs-kavir-of-god-wars-ii/>

**19. Final Fantasy XI and Dark Age of Camelot (added: the two clearest *chain* rules)**

- skillchains: <https://www.bg-wiki.com/ffxi/Skillchains>
- order of cuts: <https://www.darkageofcamelot.com/article/friday-grab-bag-03292019>

**20. What Koster and Bartle wrote**

- the book, free from its author: <https://mud.co.uk/richard/DesigningVirtualWorlds.pdf>
- Hearts, Clubs, Diamonds, Spades: <https://mud.co.uk/richard/hcds.htm>
- lecture: <https://archive.legendmud.org/Community/lectures/ptypes.html>
- MUD-Dev, "Cognitively interesting combat": <http://mud-dev.zer7.com/2004/8/30536/>
- reply: <http://mud-dev.zer7.com/2004/8/30575/>

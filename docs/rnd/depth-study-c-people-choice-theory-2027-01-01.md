# Depth study, part C: people, consequence, choice, and what depth is

Written 2027-01-01. Part A (worlds that react, fights with depth) and part B (MUDs and online worlds) are separate
files. This is research, not a decision.

**How sure each claim is.** [read] = I read the page, paper or slide. [snippet] = only a search result said it.
[known] = from my own knowledge of the game or text, no source found in this study. Quotes are short and come from
pages marked [read]. An unknown is written as unknown. The source links are at the end.

**Each game or group answers the same six questions.** (1) Where the depth comes from, as rules. (2) Situations, told
as rule + rule -> outcome. (3) What the makers said. (4) What failed. (5) How a new player learns. (6) What carries
over to text, on a phone, with one author who writes every word, and what does not.

**Order of the file.** Part 1 people who live and remember. Part 2 choice and consequence. Part 3 text games where the
world model is the game. Part 4 tabletop, where a person judges. Part 5 theory. Part 6 the crossing. Part 7 our own
design. Part 8 where I agree and disagree with parts A and B. Then what I could not read, and the sources.

---

# Part 1. People who live and remember

## 1.1 Crusader Kings 2 and 3

**1. Where the depth comes from.** The unit of play is a person, not a country. Each person has a few personality
traits (about three in CK3 [snippet]), skills, and an **opinion** of every other person. Opinion is a sum of named
causes, each with a number and an end date, and the game shows the whole sum on request [known]. The computer players
read the same traits: CK2's trait files carry values named rationality, honor, ambition and greed [snippet]. Nearly
every story beat is a hand-written event with a trigger, choices and effects: the game is a very large deck of
storylets drawn by state [known]. CK3 adds **stress**: a choice against your own traits adds stress, and stress ends
in a break or in death [read, Wikipedia; read, PC Gamer]. Inheritance law splits the realm among heirs [known].

**2. Situations.**
1. A "just" ruler + plots to kill a spouse -> stress [read] -> a bad habit taken up to cope [snippet] -> worse health
   -> early death -> the realm is split among the sons -> the brothers fight. [last three steps known]
2. A strong vassal's opinion falls below a line + he has a claim -> he joins a faction -> an ultimatum -> war. [known]
3. A weak hook on a rival (a secret found) + a demand -> he must accept -> he holds a grudge with its own end date. [known]

**3. What the makers said.** CK3 has "fewer, more fixed traits", so ignoring them needed a price: stress. Stress is
also "another tool" to balance traits against each other. The best play is to use coping well, not to avoid stress.
[snippet, developer diary 31]

**4. What failed.** When the event deck gives nothing fresh, play is "repetitive and uninspired" [read: a review
quoted by Wikipedia]. Once the realm is large nothing can threaten it, and people stop mattering [known]. Players who
only want land can ignore character play unless a rule such as stress charges them for it [snippet].

**5. How a new player learns.** CK3: nested tooltips on every word, a small guided start, and a list of "things you
could do now" [known]. CK2 was learned from videos and wikis [known].

**6. For us.** Carries: opinion as a visible sum of named causes with end dates; traits that both change numbers and
gate written events; a price for acting against a stated nature. Does not carry: generated dynasties; an event deck
sized for a team of writers.

## 1.2 RimWorld

**1. Where the depth comes from.** Few people (three at the start [known]), each known by name. Mood is a bar from 0
to 100 that moves toward a target: a base number plus the sum of named thoughts (hungry: -6; low expectations: +18).
Below 35% a minor break can come, below 20% a major one, below 5% an extreme one: the player loses control of that
person. Opinion runs from -100 to +100; rivals are below -20, friends above +20. People near each other trade random
small acts: a deep talk is +15 for 20 days, an insult -15 for 20 days; an insult has a 4% chance to start a fist
fight; after a fight a 50/50 roll makes it cathartic (+38) or bitter (-22). [all read, RimWorld wiki] A storyteller
picks events. It reads wealth, head count, recent deaths and time since the last threat. An **adaptation** score
"grows over time and is knocked down when you take damage". The chance of a new colonist is 8 times the base at zero
colonists and zero at twelve. [read]

**2. Situations.**
1. Insult (-15) + 4% fight chance + a hit -> an injured worker -> less food -> "hungry" on everyone -> one more
   break. [rules read; chain known]
2. A colonist dies + the storyteller's score drops -> smaller raids for a while + higher chance of a wanderer
   joining -> the colony recovers, with a stranger in it. [read]
3. Wealth rises + threat follows wealth -> a rich, weak colony gets a raid it cannot stop. [read for the inputs]

**3. What the makers said.** It is "not a game, but a story generator" [snippet, talk description]. The simulation
"is a co-author of stories with the player": it does logistics and chance, the player supplies the feeling [read].

**4. What failed.** Threat tied to wealth teaches players to stay poor on purpose [known]. One defence (a narrow
killing ground) beats most raids, so raids stop making stories [known]. A mode without wealth scaling warns that
recovery after losses "may be nearly impossible" [read]: the adaptive storyteller is what keeps failure playable.

**5. How a new player learns.** Every thought is listed by name with its number in one panel [read]. Small pop-up
lessons appear when first needed [known].

**6. For us.** Carries: a named list of reasons behind every feeling; a pacer that eases after a loss; few people.
Does not carry: watching many actors at once; stories that need a real-time view.

## 1.3 The Sims

**1. Where the depth comes from.** Needs are numbers that decay. Objects, not people, hold the knowledge: each
object **advertises** actions and the needs they refill (a fridge: "prepare food", +30 hunger). The person scores
every advertisement against present needs, with low needs weighted much more, and picks at random among the top few
so as not to "look unpleasantly deterministic". Adding an object adds behaviour with no change to any person. A
broken fridge advertises only "fix me". [read, Zubek] Sims 3 gave each person up to five traits [known].

**2. Situations.**
1. A false advertisement (promises hunger, gives none) -> picked again and again -> "addictive" behaviour. [read]
2. A cheap stove + low cooking skill -> fire -> no phone -> death -> a ghost. [known]
3. A redhead prefers the roommate -> the player reads jealousy -> the player arranges a fire. The game modelled only
   the first step. [read, Sylvester]

**3. What the makers said.** The player "will have no such access" to the numbers and "is likely to build an entirely
different mental model", so a thought bubble "goes a long way" [read, Zubek]. In The Sims 3 a shy Sim with guests at
the door could only answer or not answer; he could not answer **reluctantly**. Text can say that in one adverb: it
is "cheaper" and "more expressive" than animation [read, Evans and Short].

**4. What failed.** Global tuning numbers become "very difficult to tune after the game has grown". The method
"makes it hard to do scripted scenes": a trigger built from needs "will be brittle" [read, Zubek]. Relationships were
two numbers, so talk had little content [known].

**5. How a new player learns.** Need bars, bubbles, and no way to lose quickly [known].

**6. For us.** Carries: knowledge of "what can be done here" stored on the room and the thing; one written line that
says why a person did something; the adverb. Does not carry: play that consists of watching.

## 1.4 Dwarf Fortress, its people only

(Part A covers the rest.)

**1. Where the depth comes from.** Each person has personality facets, values, needs (to pray, to drink, to make
something), and thoughts: a feeling plus a cause [known]. A few strong thoughts are kept as long-term memories; a
memory relived can move a facet for good [known; the wiki page refused reading, so the slot counts are unknown
here]. A witnessed deed becomes a rumour carried by the witness, and reputation is held per group, not as one number
[known]. Friend and grudge grow from time spent near each other and likeness of character [known].

**2. Situations.**
1. A friend dies + the death is seen -> a memory of horror -> relived in later seasons -> the dwarf "does not care
   about anything anymore". [known]
2. The adventurer kills in one town + a witness walks to the next -> he is named a killer there before he arrives. [known]
3. Grudge + shared meeting hall -> more bad thoughts each meeting -> a tantrum. [known]

**3. What the makers said.** Dwarves are "allowed to embody bigger emotions" and "to make bigger mistakes" than
people [snippet]. Part A records: motives "lag far behind" a written story; generated history needs a pass to find
the good parts [read there].

**4. What failed.** Most of it is never seen: it lives on a screen the player must open, one person at a time
[known]. Talk in adventure mode is a long menu that few learn [known]. Part A: stress was slowed until the famous
spiral became rare.

**5. How a new player learns.** By reading each dwarf's page of thoughts, written as generated sentences [known].

**6. For us.** Carries: feeling + cause as one sentence from a small table; reputation per group; a rumour that walks
at the speed of its carrier. Does not carry: hundreds of facets and people that nobody reads.

## 1.5 Shadow of Mordor: the nemesis system

**1. Where the depth comes from.** Enemy captains are generated with "names, traits, and ranks" [read]. One who kills
the player is promoted and grows stronger; one who meets the player again speaks of the last meeting; they
"accumulate scars" from past fights [read; promotion known]. Each has named fears and strengths that change how he
can be fought [known]. Ranks left empty are filled by fights among the captains while the player is away [known].

**2. Situations.**
1. A common soldier lands the killing blow + promotion -> he has a name, a title and a line about it next time. [known]
2. The player burns a captain who then escapes -> he returns scarred, now afraid of fire, or now enraged by it. [known]
3. The player brands a bodyguard + sends him back -> the bodyguard turns on his chief in the chief's own fight. [read
   for branding as the shipped rule]

**3. What the makers said.** The aim was to bring the "competition and revenge" of multiplayer into a game for one,
and the season-long stories of real sport [read]. An earlier design gave "each Uruk faction" its "own morale and
discipline ratings" that changed behaviour and world events; it was scrapped, and the "experiment in complexity led
to a much more elegant solution: domination" [read, a report of the director's postmortem]. Elsewhere he called the
early version overcomplicated, with too much on the orcs' relations with each other [snippet].

**4. What failed.** The stories need the player to lose. A skilled player is rarely killed, so few rivals form
[known]. The sequel added more layers and was judged busier, not deeper [known].

**5. How a new player learns.** The first death plays the promotion in front of the player [known].

**6. For us.** Carries: one remembered fact per named foe (how the last meeting ended), one mark, one line. This is
a small table, not a generator. Does not carry: generated names, faces and voices; a rank ladder of dozens.

## 1.6 Ultima VII

**1. Where the depth comes from.** Named townsfolk keep daily rounds; nearly every object can be picked up and
used; flour, water and an oven make bread [known; a schedule allows up to eight entries: see the repo's RPG note]. A
reader walks a real-time world with sixteen height levels and no fixed screen furniture [read].

**2. Situations.** The baker is not at the shop at night + doors lock -> the player learns who lives where by
following people [known]. Murder in the first town + everyone has a schedule -> alibis can be checked by where people
were [known].

**3. What the makers said.** Garriott on the villain: "We wanted a bad guy who was really evil" [read]. Cost about
one million dollars by his own count; the studio's staff grew from 40 to 120 in 1991 [read].

**4. What failed.** The historian's verdict: inventory "profoundly flawed in execution"; the studio "struggled to
adapt combat" to real time; feeding the party by hand is tedious; levels and gear give little. The plot "threatens
to get forgotten entirely", and the game is best as "a sort of Britannian walking simulator". Bread is "neat" but of
doubtful use. [read]

**5. How a new player learns.** A murder scene at the start that asks for looking and talking, nothing else [known].

**6. For us.** Carries: the simulation gave **texture**, and the writing gave the worth; schedules as clues. Does
not carry: the belief that usable objects make depth by themselves. Nothing in Ultima VII's simulation fed its
fights or its plot.

## 1.7 Oblivion's Radiant AI, and what was cut

**1. The rule.** People get goals, not scripts: "Eat in this location at 2pm". Each decides how to meet the goal
with what the world offers [read, Wikipedia].

**2. Situations, all from before release.**
1. Addicts need a drug + a merchant holds it + killing is an allowed means -> the merchant is dead before the player
   meets him: they "were killing the merchant to get it!" [read, a designer's account as reported]
2. A man is told to rake + has no rake -> he kills a man who has one. [read; source unnamed there]
3. A guard is hungry -> leaves his post -> the others follow -> the town's thieves take everything. [read; the article
   itself says to take some of these "with a pinch of salt"]

**3. What the makers said.** The system "had to be dialed back"; a programmer confirmed the team "had to specifically
stop some NPCs from attacking each other" [read]. A later lead said each improvement makes the system **less**
noticeable, and that it was the quirks that players noticed [snippet].

**4. What failed.** Free means plus written content. A quest-giver killed by a hungry neighbour is a broken quest.
The shipped game kept schedules and removed most of the freedom. What remained (people eat and sleep) is the
clearest case in this study of simulation nobody notices until it goes wrong.

**5. How a new player learns.** Nothing to learn; it was scenery.

**6. For us.** Carries: goals with a **closed list of means**, none of which can destroy written content. Does not
carry: open-ended need-solving next to hand-written quests.

## 1.8 S.T.A.L.K.E.R.'s A-Life

**1. The rule.** Over a thousand people and beasts are simulated across the whole Zone whether or not the player is
near. They take tasks, fight, rest, eat and move in groups [read, Wikipedia]. Far from the player the simulation is
coarse; near the player it is full [known].

**2. Situations.** Bandits move toward a camp + dogs migrate across their path -> the player arrives to find the
fight half over, or only the bodies and what they carried [known].

**3. What the makers said and did.** The publisher sent a producer "to oversee cutting features"; several enemy
tactics were cut (healing the wounded, giving orders); the one world became eighteen maps [read]. A 2004 build had a
"fully functional" A-Life and was unstable [read]. That rivals could finish the story before the player is widely
told of early builds; I found no source I could read, so it is **unknown** here.

**4. What failed.** The full simulation did not ship. The sequel in 2024 launched with its version largely not
working [snippet]. Twice, the most ambitious part was the part that broke.

**5. How a new player learns.** By walking into its results [known].

**6. For us.** Carries: the player meets the **aftermath**: who holds the camp now, whose body lies here. Aftermath
is cheap in text: one variant line. Does not carry: simulating fights nobody reads.

## 1.9 Kenshi

**1. The rule.** Named leaders hold towns. If the player kills or captures one and leaves, on return "the city is
taken over by a rival faction" [snippet]: each town has a few written states keyed on who is alive. Squads of every
faction walk the map and fight each other without the player [known]. The player's people start as weak as anyone
[repo note].

**2. Situations.** Slavers beat the player's lone man + carry him to a mine -> weeks as a slave -> stronger from the
labour and the beatings -> escape [known].

**3. What the makers said.** "Too many games let their players succeed." "A writer's job is to torment their
protagonist." [read]

**4. What failed.** Long empty stretches; few written words per person; a town only changes when the player is
away, so the change is never seen happening [known].

**5. How a new player learns.** By losing; the first hours are mostly defeat [known].

**6. For us.** Carries: a place with a few written states keyed on two or three named facts. It is the cheapest
large consequence in this study. Does not carry: the empty map.

## 1.10 Prom Week (Comme il Faut) and Versu

**1. Where the depth comes from.** *Prom Week*: people choose social moves by scoring them against a large set of
social rules: "more than 5,000" considerations [snippet]. A record of past acts is kept, and later lines refer to
it [known]. About six thousand lines of dialogue were written for it [snippet]. *Versu*: a **social practice** (a
dinner, a flirtation, a murder inquiry) offers moves to whoever takes part; each person picks the move that best
serves their desires; many practices run at once, which is why "the player has such a wide range of options". A
manager for each episode is "reactive", "hand-crafted" and may be played by a person. [read, Evans and Short]

**2. Situations.** *Versu*: one practice wants some shared pastime but "doesn't mind which", so it starts reading,
music or cards on different runs, "leading to significantly different run-throughs". A character arc lets a man
decide "to his own great surprise" to stay with his mistress. [read]

**3. What the makers said.** Author control was bought "at the expense of emergence at the narrative level" [read].

**4. What failed.** [all read, Versu paper] Over 300 desires; tuning them so the right move wins is "a difficult and
unrewarding problem". Beliefs are only a relation between two named things: no "the murderer is one of the guests",
no belief about a belief. Many practices at once "complicates the tuning and debugging". When a body is found, all
flirting should stop, but the one tool for that is "too broad and crude": it also stops weeping. *Prom Week* was
played as a puzzle whose rules could not be seen [known]. Both were research or small releases; neither grew [known].

**5. How a new player learns.** *Prom Week* shows why a move will work before it is chosen [known].

**6. For us.** Carries: the practice as the owner of moves (the room or the occasion offers what can be done); a
line that cites a past act by name; a hard override for grave moments, written by hand. Does not carry: hundreds of
tuned desires. Two experts with their own tool called it unrewarding.

## 1.11 Façade

**1. The rule.** A story is a run of **beats**. About 200 beats exist; a play uses about 18; a manager picks the
next beat whose conditions hold and which best fits a rising line of tension. [read]

**2. Situations.** The guest praises one spouse -> the other's hurt rises -> a different beat wins next. [read for
the method]

**3. What the makers said.** Two person-years of writing alone give "only a 20 minute one-act play replayable 6 or
7 times before it is exhausted". [read]

**4. What failed.** Cost. It is the worst ratio of writing to play in this study: roughly two years for about two
and a half hours. Free typing was matched against word patterns, and players soon found the edges [read for the
method; the judgement is mine].

**5. How a new player learns.** By typing anything [known].

**6. For us.** Carries: choose the next piece by conditions plus fit, not by a fixed tree; a tension line the chooser
follows. Does not carry: free text input; a density of reaction that costs a year per hour.

## 1.12 Talk of the Town

**1. The rule.** Each person keeps a model of every other person and place, one belief per feature. Each belief
holds its evidence: seen, told, lied to, overheard, mixed up with someone alike, made up without knowing, changed
by time, forgotten. A belief's strength is the sum of its evidence. What people talk about, and what they forget,
follows **salience**: closeness, and how striking the feature is. A told fact records who told it. [read]

**2. Situations.** The searcher asks after a man + one witness recalls his hair wrongly (black drifts to brown, not
to white, by a written table) + that witness tells two others -> three people now agree on the wrong colour. [read
for each rule]

**3. What the makers said.** Without this, people show "perfect recall" and know of deeds "before word of it could
have ever spread to them". [read]

**4. What failed.** It shipped only as a piece performed by a live actor [snippet]: turning the model into good
spoken lines was left to a human. A player cannot tell a lie from an honest error without much asking [my judgement].

**5. How a new player learns.** By being misled once [snippet].

**6. For us.** Carries: every fact an NPC holds has a **source** and can be asked for ("who told you?"). News then
has a path the player can follow. Does not carry: generated wrong beliefs. A wrong fact in hand-written prose reads
as the author's mistake unless its source is shown.

## 1.13 Mount and Blade

**1. The rule.** Each lord has one of seven temperaments (upstanding, good-natured, martial, calculating, pitiless,
quarrelsome, debauched) and a relation number with the player and with his king. Kinder lords are "more loyal" but
"harder" to win over. The player's honour, earned by acts such as freeing a captured lord (+1), is read by the kind
lords before they ever meet him. Each temperament has its own lines; players tell them apart by the words used in
surrender. [snippet, players' guides] Companions each like one other and dislike two; enough dislike and one
leaves [known].

**2. Situations.** Free a captured lord -> honour +1 -> a stranger of good temper greets the player warmly -> he can
be turned against a cruel king later. [snippet for each rule] Two companions who dislike each other + both in the
party -> complaints -> one walks out [known].

**3. What the makers said.** Unknown: no statement found that I could read.

**4. What failed.** Seven temperaments over dozens of lords: the same lines return within hours [known]. The late
game is a long chain of sieges [known].

**5. How a new player learns.** By talking; the temperament is never shown as a label in the first game [snippet].

**6. For us.** Carries: a temperament as a small label that picks lines and sets thresholds; honour that walks
ahead; written pairs of companions who cannot stand each other. Does not carry: one pool of lines shared by many
people. With one author and few people, each person can have their own.

## 1.14 Animal Crossing

**1. The rule.** The clock is the real one. Neighbours notice absence, answer letters, keep gifts and show them in
their homes, and may move away [known]. Each has one of a few temperaments that choose a pool of lines [known].

**2. Situations.** A shirt given in spring + the neighbour's room shows kept gifts -> the player sees it on the wall
in autumn [known]. A month away -> weeds, and a neighbour who says how long it has been [known].

**3. What the makers said.** The aim was "a parallel world", "similar to your own but also different", with rules
"of its own" [snippet].

**4. What failed.** Pools run dry: the latest game was faulted for neighbours who repeat themselves [known]. Players
set the clock forward to skip waiting [known].

**5. How a new player learns.** There is nothing to fail [known].

**6. For us.** Carries: absence noticed by name and length; a gift that turns up later in a description. Both are one
fact and one variant line. Does not carry: shared line pools.

## 1.15 What part 1 shows

| Pattern | Seen in | Cost to one author |
|---|---|---|
| A feeling is a sum of named, dated causes, and the list is shown | CK, RimWorld | One short phrase per cause |
| The place or the thing says what can be done there | The Sims, Versu | None beyond the place |
| One remembered outcome per person, said aloud at the next meeting | Nemesis, Prom Week, Animal Crossing | One line per person per outcome |
| A place has a few written states keyed on named facts | Kenshi, S.T.A.L.K.E.R. (aftermath) | One variant per state |
| News has a carrier and a source that can be named | Dwarf Fortress, Talk of the Town | One line per listener |
| A temperament label picks lines and thresholds | Mount and Blade, CK, Animal Crossing | Low, but pools repeat |
| A pacer that eases after loss | RimWorld | None |
| Free means for a need | Oblivion before release, The Sims | **Breaks written content** |
| A tuned field of desires | Versu, The Sims | "Difficult and unrewarding" |
| Dense reaction to anything said | Façade | About a year per hour of play |

Every large people simulation here was cut back before or after release: Oblivion, S.T.A.L.K.E.R., Nemesis's morale
layer, Dwarf Fortress's stress. What survived each cut was the small part the player could see and name.

# Part 2. Choice and consequence

The repo's own notes already cover New Vegas's two-sided standing, Fallen London's menaces, storylets and the
salience idea ([RPG note](rpg-genre-innovations-2026-11-04.md), sections 3, 4 and 8) and fail-forward in Baldur's
Gate 3 ([its note](baldurs-gate-3-lessons-2026-11-04.md)). I do not repeat them; I add rules, costs and failures.

## 2.1 Fallout 1 and 2, and New Vegas

**1. Where the depth comes from.** Every main problem has several ways through, and each way belongs to a different
build. The lead's own test: "The hard part was making sure there was no character that couldn't finish the game"
[read]. Nobody is protected: the rule was "Do what you want, so long as you can accept the consequences" [read]. A
very low intelligence replaces the hero's lines with grunts, and people answer in kind [known]. The first game has a
clock: the water must be found in 150 days [known]. Each town's fate is told at the end [known]. New Vegas adds
standing with each faction, four endings by backer, and dialogue lines that need a skill level, such as "50 Barter"
[read, Wikipedia]. The needed number is shown on the line, and a player below it gets a visibly bad version of the
line [known].

**2. Situations.**
1. Help one faction + its rival reads standing -> the rival's quests close and it "may send assassins" [read].
2. A companion dislikes a faction + the player's standing with it -> the companion "can leave" [read].
3. Intelligence below the line + a quest-giver -> he gives up explaining, or another man takes pity [known].

**3. What the makers said.** Everyone "needed to have flaws and positive points" [read]. New Vegas wanted no
"Jesus/Hitler" moments [read]. Its lead has said a team goes through the game to make sure each skill has enough to
do [snippet: headline only; the pages were cut short]. New Vegas was made in 18 months with over 65,000 lines [read].

**4. What failed.** Fallout's time limit was loosened by patch after complaints [known]. New Vegas: land east of the
river was cut, and the end closes the game [read]. A single good-and-evil number sat beside faction standing and
mattered little [known]. Launch was full of faults [read].

**5. How a new player learns.** A starting town that offers one task for each way of playing [known].

**6. For us.** Carries: the needed number printed on the choice; the test "no build is locked out of the main
line"; a closing page that tells each place's fate (a few lines per place per state). Does not carry: freedom to
kill any person, unless every written thread survives that person's death.

## 2.2 Planescape: Torment

**1. Where the depth comes from.** Talking is the main verb: most quests end in speech, and later talks give
experience. Alignment starts neutral and moves by what the hero says and does. Dying is a setback, not an end, and
is sometimes needed. [read, Wikipedia] Wisdom, intelligence and charm open lines, and wisdom recovers memories, so
the "talking" numbers are the strong ones [known]. About 800,000 words [read].

**2. Situations.** Lie about your name often + the lie gathers belief in that world -> the false man appears
[known]. Let yourself be killed + death is not the end -> you wake inside the place you could not enter [known].

**3. What the makers said.** One right answer is "predictable and stupid"; they wanted "two wrongs or two rights".
Many ideas "could only have been communicated through text". [read]

**4. What failed.** Fights: a reviewer called them simple and too easy; the lead later regretted that the focus on
talk hurt them. Sales were a "commercial disappointment". A critic said never dying made life "cheap". [read]

**5. How a new player learns.** The first room has a talkative guide and no danger [known].

**6. For us.** Carries: stats that open **lines**, not only hits; a vow spoken in talk that the rules remember.
Does not carry: 800,000 words. Warning: two half-games. If talk is deep and fights are not, players feel it.

## 2.3 Disco Elysium

**1. Where the depth comes from.** Twenty-four skills in four groups. Each skill is also a **voice** that breaks
into the text when its number is high enough: the character sheet talks. Checks are two dice plus skill. A very high
skill has a cost (high Drama makes the hero paranoid). Thoughts take game time to think through and then change
numbers, for good and bad. Clothes change skills. No fights. [read, Wikipedia] Some checks run unseen in the
background; some may be tried again after the skill is raised; some may never be retried [snippet, team interview].

**2. Situations.**
1. A failed check + the failure has its own written scene -> the hero says the worst possible thing, and the
   person remembers it. [read]
2. Repeated failures in one tense scene -> the hero threatens himself with his own gun -> the suspects now think
   him unhinged, and the player must plan around that. [read, lead writer]

**3. What the makers said.** "You never prevent them from accessing a part of the game." "Getting it wrong makes the
game more fun." People "feel closer to their character when he gets something wrong". A roll where failure "doesn't
strictly change anything" is a trap. The aim was "microreactivity". [read]

**4. What failed.** A critic found real choice of role limited [read]. Players reload failed rolls anyway [known].
The cost: over 1.2 million words, about 35 staff and 20 outside writers [read].

**5. How a new player learns.** The first scene is three skills arguing inside the hero's head [known].

**6. For us.** Carries: a failed roll is a different written beat, never a closed door; a skill that speaks one
line when it passes an unseen check; a strength with a stated cost. Does not carry: the word count. A skill voice
for one author is one line at a few chosen places, not a chorus everywhere.

## 2.4 Alpha Protocol

**1. Where the depth comes from.** Each reply is a **stance** (three, sometimes a fourth) chosen against a timer.
Each person reads stances differently and their view of the hero changes what they do later. Three cities can be
done in any order and events in one change the others. [read] Being disliked also pays: a person who hates the hero
gives a different gain, not nothing [known]. A talk cannot be rewound [known].

**2. Situations.** Spare a man in one city + do that city first -> he turns up in another with help [known]. Anger
a handler on purpose + dislike has its own perk -> a fighting bonus [known].

**3. What the makers said.** Rewards whichever path; morals kept unclear; the timer was for immersion [read].

**4. What failed.** The shooting was poor and the scores (63 to 72) were well below the studio's hopes. Stance
labels told too little about what would be said. [read]

**5. How a new player learns.** By being surprised by a consequence in the first city [known].

**6. For us.** Carries: **no reply is a null reply**: every attitude moves something and pays something. Order of
places as a choice. Does not carry: the timer.

## 2.5 Pathologic

**1. Where the depth comes from.** Twelve days. One main task a day. Fail it and one of the people bound to the
healer falls ill; 27 such people exist. Hunger rises even in sleep. Medicine raises exhaustion. Above about 15%
infection, health drains. Protection against plague damages health. In panic the price of food "rises tenfold".
Standing falls if the healer does harm, and shops close to him. [read, a long review] Every way to mend one need
worsens another.

**2. Situations.** Sleep to end exhaustion + hunger rises in sleep + bread is ten times the price -> sell the
gun for bread -> meet the robber unarmed. [rules read; chain known]

**3. What the makers said.** Unknown here: the pieces I tried were refused. That the hardship is intended is
widely reported [known].

**4. What failed.** Slow; same-looking streets; side tasks that give "a generic 'thank you'"; a poor translation.
Scores about 66% [read]. Many who praise it did not finish it [known].

**5. How a new player learns.** Badly, and by losing a person they were told to protect [known].

**6. For us.** Carries: a fixed count of days; named people who can be lost by neglect; a price that moves with the
town's fear. Does not carry: misery as the whole tone. Use one or two cross-linked needs, not five.

## 2.6 King of Dragon Pass and Six Ages

**1. Where the depth comes from.** Two layers. A small economy (cattle, grain, people, magic, neighbours) runs by
seasons. Over five hundred written **scenes** interrupt it, "often picked at random", "filtered by conditions".
A choice runs a hidden test (one example: a leader's skill against a number) and moves several values. A choice can
set a scene to come back "ten player actions" or a year later. One late sequence uses "25 variables across 8
scenes". Seven advisers comment on every choice, each by their own skills and temper; their advice lines are
written per scene with conditions. [read: the history, and the designer's post "Not Branching"]

**2. Situations.** Refuse a neighbour + his clan's liking falls -> next year a scene picks "the clan that likes us
least" -> he is the one raiding. [read for the casting-by-state rule] A promise made in one scene + a year's delay ->
the collector arrives when the herd is smallest [read for delay; example mine].

**3. What the makers said.** They are "definitely not branching narratives". Two options a choice makes "a huge
number of paths", mostly unvisited, and harder to test. The economy "gives an implicit connection to the next
scene". Scenes "won't be the same any two times". [read]

**4. What failed.** The first release sold about 8,000 boxed copies on a cost near $500,000. It needed "a large and
necessary manual". [read] Which number a choice tested was hidden, so advice was the only guide [read for hidden
tests; judgement mine]. It sold far better later on phones [read].

**5. How a new player learns.** From the advisers: the tutorial is people with opinions [read].

**6. For us.** This is the nearest model to ours in the whole study: text, a phone, scenes drawn by state, delayed
returns. Carries: casting a scene from state (who likes us least); returns after a delay; advice in a person's
voice as the teaching. Does not carry: 400,000 words by a full-time writer. One author needs fewer scenes, each
written to be cast several ways.

## 2.7 Fallen London and Sunless Sea

**1. Where the depth comes from.** Everything is a **quality**: a number for a skill, a thing owned, a story's
progress, a person's regard. A storylet is content plus the qualities it needs plus the qualities it changes.
[read, Short] The player picks among what is open. The text grew from 10,000 words to over a million in five years
[read].

**2. Situations.** A storylet meant as a joke gives many weasels + another accepts weasels as payment -> a player
funds a venture in weasels [read for the first half]. Suspicion rises from thefts + at a set level the player is
jailed, and jail has its own storylets [repo note].

**3. What the makers said.** Major stories are "fires in the desert"; the player crosses the dark between. On
Sunless Sea, the lead's "biggest mistake": asked whether it was a role-playing game or a roguelike, the answer for
most of the work was "Yes!" [read]. Death restarted a game whose pleasure was reading, so players reread [known].

**4. What failed.** Early Fallen London gated stories "by repetitive grinds". The form "feels thin until the
database is large". Players "may lose track of why a resource matters". Long lists of open storylets overwhelm.
[read, Short] Stories stretched over months [read].

**5. How a new player learns.** Each choice shows what it needs and the chance of success before it is taken [read
for the chance display].

**6. For us.** Carries: show what a choice needs; a rising bad number that opens its own place instead of ending
play. Does not carry: grind as a gate; permadeath beside prose meant to be read once.

## 2.8 80 Days

**1. Where the depth comes from.** Three numbers (money, days, the master's health) and a map of routes. Goods
bought in one city sell well in a named other [read]. Routes are learned by talking [known]. About 750,000 words; one
trip shows "roughly 2%" [read].

**2. Situations.** Spend the night talking + learn a fast route + it leaves at dawn -> no time to visit the bank ->
arrive rich in days and poor in money [known].

**3. What the makers said.** "Agency is an effect, not a goal." The hero passes through other people's stories and
rarely decides them. In one city a girl mistrusts whatever the hero offers; some players were angry; the writer:
"maybe unfair isn't the worst thing a game can be". [read]

**4. What failed.** Little, in its own terms. Cost: a very large text of which each player sees a fiftieth.

**5. How a new player learns.** The first choice is between two routes, with price and days shown [read].

**6. For us.** Carries: people who want things that the player cannot grant or buy; three plain numbers that every
scene touches. Does not carry: writing fifty times what one reader sees.

## 2.9 Tyranny

**1. Where the depth comes from.** A board-like opening where the player decides how a war went before play; the
world and each faction's view start from it [read]. Each faction holds **two** separate numbers for the player,
favour and wrath, and each companion loyalty and fear; each of the four gives powers at set levels [known].

**2. Situations.** Burn a town in the opening + arrive there in act one -> the people name the deed to the hero's
face [known].

**3. What the makers said.** No "moustache-twiddling" evil; the villain as hero of his own story [read].

**4. What failed.** An "abrupt ending" and weak fights [read]. The war of the opening promised more than the acts
delivered [known].

**5. How a new player learns.** The opening is itself the lesson: choose, and read what changed [known].

**6. For us.** Carries: fear and regard as two numbers, both useful; a short set of past choices made before play
that later lines cite. Does not carry: powers handed out for being hated, unless the fiction explains them.

## 2.10 The Age of Decadence

**1. Where the depth comes from.** Checks have fixed target numbers and no dice [read]. Eight backgrounds, 23
skills, seven factions, over 100 quests; no person is needed by the plot [read]. A talker can finish without a
fight [read].

**2. Situations.** A merchant with no fighting skill + a fixed check he meets -> he sells the town to a rival house
without drawing a blade [known].

**3. What the maker said.** [read] The first scale, 1 to 300, was "a mistake". 1 to 100 was "still too vague for
non-combat": "If you have 35 points in some skill, do you put a few points in it or not?" and "What if the check
value is 38 and you missed it by a lousy point and died?" The fix was 1 to 10 and separate pools for fighting and
other skills. The next game made skills grow by use instead of spending points [snippet].

**4. What failed.** Fixed checks plus hidden targets plus saved-up points taught players to hoard points, reload,
and spend exactly enough. The maker names this "meta-gaming". [read]

**5. How a new player learns.** By dying; the game tells the player to expect it [known].

**6. For us.** Carries: small scales (1 to 10) so that one point is felt; separate budgets for fighting and other
skills. Does not carry: fixed hidden thresholds with a free pool of points. Either show the number, or let skill
grow by use.

## 2.11 Roadwarden

**1. Where the depth comes from.** One writer-developer; an illustrated text game [read]. A limit of forty days
(thirty on hard, none on easy) [snippet]. The hero chooses a tone for many replies, a personal aim at the start,
and must keep fed, rested and presentable [known]. People remember how they were spoken to [known].

**2. Situations.** Arrive dirty + a gatekeeper judges looks -> no bed inside the walls -> a night outside costs
health -> less done the next day [known].

**3. What the maker said.** He wanted "a humble tale" of "tiny tragedies", and "the illusion that the game fully
recognizes their journey". Reaction was costly to code; he fears it "may never be ported" or translated. [read]

**4. What failed.** His own talk lists "mistakes that slowed development and hurt sales"; I could not read it
[snippet]. The easy mode removes the day limit, which critics call central [snippet].

**5. How a new player learns.** The opening asks why you took the job and shows that the answer is kept [known].

**6. For us.** The closest living proof that one author can do this. Carries: a day limit; a stated personal aim;
tone as a choice; looks and rest as social numbers. Its lesson is the word **illusion**: he wrote recognition at
chosen points, not everywhere.

## 2.12 The Witcher 3

**1. The rule.** A choice's result arrives hours later, past the reach of a quick reload. The writers want choices
that "leave players uncertain" [snippet, story lead]. One famous quest reads a choice from an earlier quest the
player did not know mattered [snippet].

**2. Situations.** Free a spirit under a tree + hours pass -> a village is dead and a family with it; leave the
spirit bound -> children die instead [known].

**3. What the makers said.** The designer of that quest: "I made so many mistakes"; it is "almost four hours long";
"I could have told that story better with better pacing". His rule now: beats of "around 40 minutes", then "a
breather where the world opens back up". [read]

**4. What failed.** The ending depends on a handful of small kindnesses that players could not know were counted
[known]. Long quests with no pause [read].

**5. How a new player learns.** Not taught; learned at the first delayed result [known].

**6. For us.** Carries: a delayed result, with a line that names the cause when it lands; written arcs cut into
sittings with a rest between. On a phone the sitting is far shorter than forty minutes. Does not carry: a hidden
count that decides the ending.

## 2.13 Undertale

**1. The rule.** Every foe can be spared by finding the right acts. Kills are counted. Killing everything, or
nothing, changes who remains in the world and what they say. The game remembers across restarts. The growth number
is revealed late to mean "level of violence". [read]

**2. Situations.** Kill a boss + reload + spare her -> another character says he knows what you did [known]. Empty
an area of monsters -> the town is deserted and the shop is unattended [read].

**3. What the maker said.** He found it wrong that a character "had to be killed to progress", and so built
sparing. The difficulty of a no-kill run is "the crux of one of the major themes". No grinding should be needed.
Made mostly by one person in 32 months. [read]

**4. What failed.** A critic calls the all-kill path punitive. Fans harassed players who killed. [read]

**5. How a new player learns.** The first fight is against a training dummy that can only be talked to [known].

**6. For us.** Carries: the fight system and the story system are **the same system**: how a fight ends is the
choice. A count of the spared and the killed, read aloud by the world. A small game can afford this because every
foe is written. Does not carry: memory across deleted saves.

## 2.14 What part 2 shows

| Pattern | Seen in | What it costs one author |
|---|---|---|
| Failure is a written beat, not a closed door | Disco Elysium, 80 Days | One extra passage per check that matters |
| The needed number is shown on the choice | New Vegas, Fallen London | Nothing |
| No reply is null: each moves something | Alpha Protocol, Tyranny, Roadwarden | A rule, plus a line now and then |
| Scenes drawn and cast by state, not branched | King of Dragon Pass, Fallen London | Scenes written to fit several casts |
| The result comes late and names its cause | Witcher 3, King of Dragon Pass | One line per delayed result |
| A clock of days | Fallout, Pathologic, Roadwarden | Nothing, but everything must be reachable in time |
| How a fight ends is the moral choice | Undertale | A spare path per kind of foe |
| A closing page per place | Fallout, Age of Decadence | A few lines per place per state |
| Branching with no merge | Alpha Protocol's claim of 32 endings, 80 Days' 2% seen | **Most of the writing is never read** |
| Hidden fixed thresholds + free points | Age of Decadence | Teaches reload and hoard |
| Deep talk, shallow fights | Planescape, Tyranny, Alpha Protocol | Half the game drags |

Two numbers frame the cost. 80 Days shows a player about 2% of its text in one trip. King of Dragon Pass shows most
of its scenes across a few plays, because scenes are drawn, not branched. For one author the second shape is the
only one that pays.

# Part 3. Text games where the world model is the game

## 3.1 Infocom

**1. Where the depth comes from.** A general world model (rooms, containers, light, things inside things) and a
parser that lets any verb meet any noun [known]. *Deadline* (1982) added time: the house's people come and go on
their own, and a phone call "around nine o'clock" is missed by a player who is elsewhere. Papers in the box carried
what the 35,000-word limit could not. [read, the Digital Antiquarian]

**2. Situations.** Stand in the hall until seven + people keep their own hours -> the player sees who meets whom
[read]. Follow one suspect + miss a second event at the same hour -> play again, elsewhere [known].

**3. What the makers said.** "Time flow is the critical one." The earlier games' world was static; this one would
change whether or not the player acted [read].

**4. What failed.** Design became "a whole lot more complicated" [read]. Events missed made the case unwinnable with
no warning; the game was solved by replaying with notes [known].

**5. How a new player learns.** From the manual and from dying [known].

**6. For us.** Carries: a short list of timed events that happen with or without the player, and that leave a
trace for the one who missed them. Does not carry: a case that can be lost silently.

## 3.2 Inform 7 and its rulebooks

**1. The idea.** Behaviour lives in **rules**, not in objects. Rules sit in rulebooks and are sorted by how
specific they are: "the first Law to distinguish X and Y gets to decide which is more specific"; if none does, the
order of writing decides. A rule that names more things (actor, thing, place, scene, a "when") comes before one
that names fewer. New rulebooks "can be a neat way to tackle complicated simulations full of exceptions". [read, the
Inform manual]

**2. What it gives.** A general rule covers every case with one line of prose. A special case is one more rule, and
it wins without anyone editing the general one. Depth grows by exception.

**3. What the makers said.** The manual's own claim is above; the wider argument for rules over objects I did not
read and leave unsourced.

**4. What failed.** An author of a very long Inform game reports that special modes (talk, dreams, flashbacks)
"caused many bugs" because older every-turn rules still fired [read, Reed]. Many rules at once are hard to trace;
he built his own tools to see which rule ran [read].

**5. For us.** Our kernel already decides by rules. The lesson is for **prose**: write the general line first, then
add the specific line only where a player will notice, and let the most specific win. This is how one author
writes a reacting world without writing every pair.

## 3.3 Savoir-Faire

**1. The rule.** One magic: link two things that are alike, and what happens to one happens to the other
[read, Wikipedia]. The world under it models what things are made of, whether they open, burn, hold water, and so
on, so that "alike" has meaning [known].

**2. Situations.** A locked box + a door that can be opened + a link -> open the door and the box opens [known].
Link a thing to something that will be burned -> both burn [known].

**3. What the maker said.** Not found in a form I could read.

**4. What failed.** The likeness rule is strict and partly hidden; a refusal does not always say which property
failed [known]. It is hard, and many finish it with hints [known].

**5. How a new player learns.** The first rooms hold pairs that link for obvious reasons [known].

**6. For us.** One verb over many properties gives many answers from little prose, **if** every refusal says why.
The cost is in the property table, not in the words.

## 3.4 Galatea

**1. The rule.** One room, one person, no puzzle. Every line already said is remembered, so a repeat gets a new
answer or a remark on the repeat. Topics sit in a web; a jump to a far topic is noticed. Queued topics let her
speak when the player is silent. A hidden sympathy number turns her toward or away; mood decides what she will
discuss. "At least seventy" endings. [read, Reed's history]

**2. Situations.** Ask about her maker twice + memory -> the second answer is about being asked twice. Ask kindly
in sequence + sympathy rises -> she turns to face the player, and new topics open. [read for the rules]

**3. What the maker said.** Four aims: "memory, sense of context, active promotion of conversation, and emotional
state". "I don't want people playing to particular endings." [read]

**4. What failed.** Ask-and-tell makes players guess words [read, Short's own article]. She is "mostly reactive
rather than active" [read]. Seventy endings for one small room: each player sees one or two.

**5. For us.** Carries: the four aims are a checklist for any person we write. Memory of what was said is the
cheapest and the most felt. Does not carry: typed topics; seventy endings.

## 3.5 Blue Lacuna

**1. The rule.** A very long parser game (nearly 400,000 words of prose and source [snippet]) with one main
companion whose feelings toward the hero move along several lines and who acts on his own [known].

**2. What the maker said.** [all read, his twelve lessons] He lost three months to one bad save. Endless redesign,
"seven dream sequences rewritten and three epilogues", left the companion "with tangled code": lock the design
first. Gather testers "before you've even begun". Try experiments in small games. Build debugging in from the
start. Backstory moved from telling, to showing, to letting the player do it: "do, don't show, never tell".

**3. What failed.** The companion's model was the part that tangled. Three years for one author [snippet].

**4. For us.** The strongest single warning in part 3: one author, one deep simulated person, and the person's
code was what broke. Keep each person's state small and the same shape as every other person's.

## 3.6 Emily Short on conversation and on structure

**On conversation** [read, her article]. Ask-and-tell: free, but hard to make flow, and players guess words. Menus:
the author controls the voice, but players mow every branch (the "lawnmower effect"). A bare topic list leaves the
person "still a dictionary". The hybrid, topics offered by context, is best and "requires more writing to implement
usefully than any other". People "don't repeat the same words". "Too much NPC autonomy makes the player feel
helpless." Show enough of the logic that players spend their time on what was written.

**On structure** [read, two posts]. A storylet is content, "prerequisites" and "effects"; such systems are "simple,
atomic, robust, and recombinable". Quality-based: the player picks among what is open. Salience-based: the system
picks the best-fitting line from a pool; it lets an author start with broad defaults and add specific lines later,
and "most choices carry few consequences", so additions are safe; but weights are tuned "mostly by trial and
error", and without a dramatic shape the pick can be badly timed. Her advice: pair salience with an arc.

**For us.** Salience is the Inform sorting law applied to prose: the most specific line that fits wins. It is the
one structure here that gets **better** as an author adds to it, with no rewriting. The repo's note on the
Left 4 Dead method says the same; her warning about timing is the addition.

## 3.7 What part 3 shows

The text tradition found three things that a phone game with one author can use directly. First, rules sorted by
how specific they are: general first, exceptions later. Second, a person feels alive through memory, context,
initiative and mood, in that order of cost. Third, a world that moves on its own needs to leave traces, or the
player only learns of it by losing. It also found its own limits: a deep single person tangles (Blue Lacuna), many
endings are mostly unseen (Galatea), and a strict hidden rule reads as unfair (Savoir-Faire).

# Part 4. Tabletop, where a person judges

The sources for this part are thin: the Blades in the Dark reference pages were read; the rest is from
encyclopedia pages and from memory of the rulebooks. Marked accordingly.

## 4.1 What each game's depth comes from

| Game | The rule that makes depth | Mark |
|---|---|---|
| D&D, old (1974 to 1981) | A 2d6 **reaction roll** when strangers meet, so most meetings are not fights. A 2d6 **morale** check, so foes flee or yield. Experience mostly for treasure brought out, not kills. Wandering monsters rolled by time spent, so time is a cost. The judge rules on anything the rules do not name. | [known]; the reference page failed to load |
| D&D, new (5th edition) | Advantage: roll twice, keep the better, in place of stacks of small bonuses. Numbers kept in a narrow band so low foes stay a threat. Many fixed powers per class. | [known] |
| GURPS | One roll for everything (3d6 under skill). Characters bought with points; **disadvantages give points back**, so a flaw is a resource. A reaction table for every stranger. | [known] |
| Blades in the Dark | **Position and effect** named before the roll: controlled, risky or desperate; limited, standard or great. Results: 1 to 3 "things go badly", 4 or 5 "you do it, but there's a consequence", 6 "you do it". A player may **resist** a consequence at a cost. **Clocks**: a circle of 4, 6 or 8 parts filled as trouble nears; racing, linked and tug-of-war clocks; faction clocks tick while the players rest. | [read] |
| Burning Wheel | Each character writes **beliefs** and instincts; the judge must challenge them; play rewards acting on them. "Let it ride": one roll stands, no retry. State intent and task before rolling. Skills rise only after tests of set difficulty, including ones too hard to pass. | first two [read, Wikipedia]; the rest [known] |
| Ars Magica | Magic is a **verb plus a noun**: five techniques, ten forms. Fixed spells are strong; improvised ones are weak but free. Time runs in seasons of study. The shared home is "the central character". | [read, Wikipedia] |
| Apocalypse World | A **move** fires only when the fiction matches it. 2d6: a full hit, a hit with a cost where "the player chooses" the cost, or a miss that moves the story. The judge follows a written agenda and a list of moves of his own. | [read, Wikipedia, for the three bands]; the rest [known] |

## 4.2 Situations

1. Old D&D: a reaction roll comes up friendly + the party is hurt -> the goblins sell them passage, and the night's
   story is a deal, not a fight. [known]
2. Old D&D: a leader falls + morale check fails -> the rest run, and carry word to the next room. [known]
3. Blades: a guard clock at 3 of 4 + a 4 or 5 on a risky roll -> the player chooses: fill the clock, or take the
   harm and keep it quiet. [read for each rule]
4. Blades: the crew rests + faction clocks tick -> a rival finishes his own plan unseen. [read]
5. Burning Wheel: a belief says "I will never leave my brother" + the judge puts the brother on the wrong side ->
   the player must break a belief or a law. [known]
6. Ars Magica: "create" is high + "fire" is low + the lower limits the cast -> the mage who can make anything can
   barely light a candle. [read for the rule]

## 4.3 What failed

Old D&D: everything rests on the judge; a poor one makes a poor game [known]. New D&D: fights are long, and most
rules are for fighting [known]. GURPS: the depth is spent before play, in building [known]. Ars Magica: critics said
"the mechanics inhibit role-playing" and the fights were "too complicated" [read]. Burning Wheel: "complex"
sub-systems [read]. Apocalypse World and Blades: the cost on a middle result must be invented on the spot by a
person [known].

## 4.4 What a fixed set of rules can take from a judge

| The judge's skill | What a fixed rule can do | What it cannot do |
|---|---|---|
| Meets a stranger and decides their mood | A reaction roll on a written table, per kind of person, moved by standing and by what is carried or worn | Invent a new mood |
| Decides foes have had enough | A morale check at set moments (leader down, half down), with flee, yield and bargain as outcomes | — |
| Says how risky a thing is before the roll | Show position and effect on the choice itself | Argue about it |
| Turns a near miss into "yes, but" | A middle band with a **written** cost, chosen by the player from two | Improvise the cost |
| Keeps trouble coming | Clocks the player can see, which tick at named events and while the player rests | — |
| Aims the story at what the player cares about | A stated aim or belief, checked by written conditions | Read the player's face |
| Rules on the unforeseen | Nothing. This is the one thing only a judge has. A fixed game answers with more general rules and honest refusals. | |

The tabletop games that feel deepest give the judge the fewest numbers and the most **procedures**: when to roll,
what a result must change, when the world moves. Procedures can be coded. Four of them need almost no writing:
reaction, morale, clocks, and the middle band.

# Part 5. Theory: what depth is

## 5.1 What each writer says

| Writer | What depth (or its nearest word) is | The useful part | Marked |
|---|---|---|---|
| Hunicke, LeBlanc, Zubek (MDA) | Not named. Mechanics are "data representation and algorithms", dynamics are "run-time behavior", aesthetics are "emotional responses". The designer reads M -> D -> A; the player meets A first. | Depth lives in the dynamics. It cannot be read off a list of mechanics. "The content of a game is its behavior." A dynamic can be modelled before play (two dice, Monopoly's rich-get-richer loop). | [read] |
| Juul | Two structures. Emergence: "simple rules combining, leading to variation". Progression: "serially introduced challenges". | The guide test: a progression game gets a walkthrough; an emergence game gets a strategy guide. Three grades: rule interaction (mine climbing: "not really emergence"), combination (many states), emergent strategy (rules of thumb nobody wrote). Most computer games are hybrids. | [read] |
| Harvey Smith and Randy Smith (2004) | Emergence is "a second order game Dynamic created by the interaction of first order game Mechanics". | It only comes from **indirect** links: a guard with a torch slips on oil and only falls, unless fire also reads oil. Invest in one family (fire: extinguisher, oil, candle, water arrow) before a second. It counts only if the player perceives it, it changes play, and it fits the fiction. Two kinds: reactive (a hard situation arises by itself) and proactive (the player builds a solution). | [read, slides] |
| Harvey Smith (2001) | More simulation, fewer special cases, so the player's plan works because the rules are general. | Guards and player use the same sound model, so the player can predict. Costs he admits: exploits, a need for strong feedback (Thief's light gem), and too much simulation with too little control (Trespasser). Of his best example he says the team "did not plan this or even foresee it". | [read] |
| Doug Church (1999) | Three tools. Intention: the player makes "an implementable plan of their own creation". Perceivable consequence: the world reacts clearly. Story: the thread that binds events. | The tools pull against each other. More written story means less room for the player's own plan. | [read, as quoted by Dormans and a review; the original is on a site that refuses reading] |
| Sid Meier | A game is "a series of interesting decisions". | A decision is dead if one option is always right: give a reason to refuse it, or take the choice away and do it for the player. Good decisions are tradeoffs, depend on the situation, fit a personal style, and last. Tell the player what is at stake before, and show the result after. "Something that's interesting you do once doesn't mean it's something interesting to do ten times." He cut a second technology tree from Civilization. | [read, two reports of the talk] |
| Keith Burgun | Depth is how long a contest of decisions stays unsolved for a learner; it should come from one core mechanism, not from piled content. Size alone is not depth. | Distrusts output randomness (a roll after the choice) and favours input randomness (a varied situation before the choice). | [known; one critic's summary in a snippet; his own pages did not load] |
| Lantz, Isaksen, Jaffe, Nealen, Togelius (2017) | Depth is a property of the rules: a game is deep if it has a long **strategy ladder**, a ranked series of better and better ways to play, each costing more thought. | A game with a "simple best available strategy" is shallow. A game of "pure search" is shallow too: no rule of thumb helps, so nothing can be learned. Depth needs a "semi-ordered" structure, where heuristics work as compressed search but have exceptions. Signs: a skill chain, life-long learning, a body of written strategy. | [read, slides] |
| Lantz (talk, 2019) | Play is "toy science": guess, test, revise. | A loss must teach: "I lost, but there was meaning to my loss." | [read] |
| Elias, Garfield, Gutschera | Skill chain: count how many ranks of player exist where each rank beats the one below most of the time. | A number one can compare across games. | [known] |
| Daniel Cook | Loops repeat and build "wisdom"; arcs are used once. "An arc is a broken loop you exit immediately." | Arcs burn out and put the maker on a "content treadmill". Test: take the arcs away (missions, story) and see if the loops alone are still a game. Skill atoms: action, simulation, feedback, and the player's updated model; an atom the player stops using has burnt out. | [read for loops and arcs; snippet for atoms] |
| Tynan Sylvester | "The whole value of a game is in the mental model of itself it projects into the player's mind." | Simulation the player cannot see "is worthless". Players add meaning themselves (apophenia). Measure **story-richness**: the share of interactions that interest the player. Pick "the minimum representation that supports the kinds of stories you want". Detail that feeds nothing back ("hair") is cheap flavour. | [read] |
| Richard Lemarchand | Attention, not immersion. | Attention is a small store. Reflex attention is taken by change; chosen attention is spent by the player. | [snippet] |
| Michael Sellers | A game is parts, loops and wholes; four loops run at once: the game's model, the player's mental model, the interaction, and the designer's own. | Depth is in loops between parts, not in parts. | [snippet] |
| Adams and Dormans | Emergence comes from feedback structures in the game's inner economy (health, gold, time all count). | Dormans also notes that design vocabularies have worked for analysis, not for making. | [snippet; Dormans' note read] |
| Chris Crawford | Process intensity: work done by rules per unit of stored data ("crunch per bit"). | A hand-written game is data-heavy by nature; what matters is how much each written line is reused by rules. | [snippet] |
| Zubek (needs-based AI) | Not on depth, but on people: needs decay, objects advertise what they satisfy, the agent scores and picks among the top few at random. | "The player will have no such access" to the numbers and "is likely to build an entirely different mental model": show a thought bubble. This style "makes it hard to do scripted scenes". | [read] |

## 5.2 Where they disagree

1. **Is depth in the rules or in the head?** Lantz and Burgun put it in the rules: it is there whether or not anyone
   sees it. Sylvester and Zubek put it in the player's model: unseen depth is worth nothing. Both are right about
   different games. A fight against a fixed rule set is judged by Lantz's ladder. A world of people is judged by
   Sylvester's model.
2. **Many systems or one?** Harvey Smith wants broad general simulation. Burgun wants one core mechanism. Sylvester sits
   between: the least simulation that gives the stories you want. Smith himself says to deepen one family before
   starting another, which is nearer Burgun than it looks.
3. **Story against intention.** Church names the conflict and does not solve it. Cook says the same in other words: an
   arc is spent once. Juul says most games settle as a hybrid: emergent play with progression laid on top.
4. **Decisions against watching.** Meier's test assumes the player is trying to win. The Sims and RimWorld are played
   to see what happens. Meier's test still works inside them (no choice should have one right answer) but it does not
   explain them.
5. **Randomness.** Burgun holds a roll after the choice to be noise. Tabletop games (part 4) hold that a roll with
   graded results is where stories start. The settlement in practice: a roll is fine when every result moves the
   situation, and bad when one result is "nothing happens".

## 5.3 Which survive contact with real games

The crossing (part 6) gives the evidence. In short:

- **Survive whole:** Sylvester's player model; Smith and Smith's three conditions (perceived, changes play, fits);
  Meier's dominated-choice rule; Juul's guide test; Cook's loop and arc split; Church's pair of intention and
  perceivable consequence.
- **Survive in part:** Lantz's ladder. It is the right measure for a contest. It says nothing about people, and a
  one-player story game has no rank list, so the ladder must be built from scripted players (5.4, test 2).
- **Do not survive as stated:** "more simulation is deeper" (Oblivion, S.T.A.L.K.E.R., Ultima Online's ecology: part 1)
  and "size is depth" (state space). Every large simulation in this study was cut back before release.

## 5.4 The best practical tests

| # | Test | From | How to run it on a deterministic text game |
|---|---|---|---|
| 1 | **Guide test.** Would players write a walkthrough or a strategy guide? | Juul | Try to write the best advice for a fight as a fixed list of steps. If that works, it is progression. If the advice has to say "when X, prefer Y, unless Z", it is emergence. |
| 2 | **Ladder test.** How many rungs of play exist, each clearly beating the last? | Lantz and others; Elias and others | Write scripted players: random; always the strongest attack; one rule of thumb; two rules; look one round ahead; look three rounds ahead. Run each over the same set of fights. Count the rungs that beat the rung below by a set margin (say 60% of fights, or 15% less harm taken). One or two rungs is shallow. No gain from looking ahead means there is nothing to plan. |
| 3 | **Dominance test.** Is one option right almost always? | Meier | From the best scripted player, log the share of rounds in which each skill is chosen. A skill above about 70% should become automatic. A skill below about 2% is dead. |
| 4 | **Situation test.** Does the right answer move with the state? | Meier | Over the same log, count how many distinct states change the best choice. If the best opening is the same against every foe, builds matter and fights do not. |
| 5 | **Perception test.** Can the player name the cause? | Smith and Smith; Sylvester; Church | After a fight or a world event, ask a tester "why did that happen?" Score the share answered rightly from the page alone. |
| 6 | **Intention test.** Can the player plan before acting? | Church | Ask a tester to say what they will do and what they expect, before the fight. A plan that cannot be stated means the rules cannot be read in advance. |
| 7 | **Loop-only test.** Is it still a game with the story removed? | Cook | Play ten fights in a bare arena with no prose reward. If nobody wants an eleventh, the depth was in the arcs. |
| 8 | **Story-richness.** What share of events interest the player? | Sylvester | Have a tester mark each line of a play log as "cared" or "did not". Cut or merge systems whose lines are never marked. |
| 9 | **Once or ten times.** | Meier | Repeat each decision ten times in a row. Note the repeat at which the tester stops thinking. |

Test 2 is the only one that measures depth in Lantz's sense. Tests 3 and 4 find shallow spots cheaply. Tests 5, 6 and 8
decide whether depth that exists is depth the player has.

# Part 6. The crossing

## 6.1 Patterns the deep ones share

1. **Few kinds of state, read by many rules.** Opinion in Crusader Kings, mood in RimWorld, qualities in Fallen
   London, clan numbers in King of Dragon Pass, the four words of a Blades roll. Depth came from how many rules read
   one number, not from how many numbers there were. This is Smith and Smith's "indirect link" and Crawford's
   "crunch per bit" seen in shipped games.
2. **The cause is kept with the effect.** An opinion is a list of named causes. A mood is a list of named thoughts.
   A belief in Talk of the Town holds its source. A Nemesis captain states what happened last time. Where the cause
   was dropped (Dwarf Fortress's unseen pages, Radiant AI's off-screen murders) the event was not felt.
3. **Failure moves the story.** Disco Elysium's failed checks, the tabletop middle band, RimWorld's adaptive
   storyteller, Kenshi's capture, Undertale's spare. None of these ends play; each leaves a changed state.
4. **The world moves without the player, in a few visible places.** Blades' faction clocks, Deadline's timed
   events, Kenshi's town states, S.T.A.L.K.E.R.'s aftermath, King of Dragon Pass's delayed callers.
5. **Content is drawn by state, not laid on a tree.** King of Dragon Pass, Fallen London, Façade's beats, salience.
   Every large hand-written game that lasted used this.
6. **People are small.** Three traits (Crusader Kings 3), one temperament (Mount and Blade), one remembered outcome
   (Nemesis). The research systems with large people (Versu's 300 desires, Prom Week's 5,000 rules) did not grow.
7. **Teaching is done by people or by the first scene.** Advisers (King of Dragon Pass), a dummy that can only be
   talked to (Undertale), a first death that shows the promotion (Nemesis), three skills arguing (Disco Elysium).

## 6.2 Patterns that conflict

| Pull | One side | The other side | What shipped games settled on |
|---|---|---|---|
| Free people against written story | Radiant AI before release; The Sims | Hand-written quests | Goals with a closed list of means; nobody may destroy written content |
| Seen numbers against felt people | Crusader Kings shows every number | Mount and Blade hides temperament; Baldur's Gate 3 shows regard in behaviour (repo note) | Show the **cause** always; show the number where the player must plan with it |
| Hidden consequence against planning | Witcher 3's hidden counts; Age of Decadence's hidden targets | Church's intention; New Vegas's printed thresholds | Delay the result, but print the stake. Hidden stakes teach reloading |
| Pressure against reading | Pathologic, Sunless Sea's permadeath, Fallout's clock | Prose meant to be read once, slowly | A clock of days is fine; losing prose already read is not |
| One author against reactivity | Roadwarden's "illusion" of full recognition | Disco Elysium's 1.2 million words | Recognition at chosen points, drawn by salience, with a general line underneath |
| Depth of talk against depth of fight | Planescape, Tyranny, Alpha Protocol | Most fighting games | Undertale alone joined them: the way a fight ends is the choice |
| Player power against people's agency | "Entitlement" (Jayanth's word) | People who refuse | Let some people want what the player cannot give; Short's limit: too much autonomy makes the player feel helpless |
| A roll against a plan | Burgun: a roll after the choice is noise | Tabletop: graded results make stories | A roll is good when every band changes the state, and position is shown first |

## 6.3 What each kind of depth costs one author

Figures are from the sources in parts 1 to 4. "Seen" is the share of the writing one play shows.

| Kind of depth | Example and its cost | Seen per play | Verdict for one author |
|---|---|---|---|
| Dense reaction to free input | Façade: two person-years of writing for a 20-minute play worth "6 or 7" runs | High, briefly | No |
| Wide branching | 80 Days: 750,000 words | About 2% | No |
| A chorus of inner voices everywhere | Disco Elysium: over 1.2 million words, some 55 people | Perhaps a third [my estimate] | No; one voice line at chosen checks, yes |
| Many endings | Galatea: "at least seventy" | One or two | No; a closing page of short per-place lines, yes |
| A tuned field of desires | Versu: over 300 desires, "difficult and unrewarding" | — | No |
| A large deck of state-drawn scenes | King of Dragon Pass: over 500 scenes, about 400,000 words, three years, a full-time writer | Most, over a few plays | In small: yes. It is the best ratio among the writing-heavy kinds |
| Qualities and storylets | Fallen London: 10,000 words at launch, workable; a million later | High | Yes, but thin until large; do not gate by grind |
| Most-specific-line-wins (salience) | Left 4 Dead, Firewatch; Inform's sorting laws | High | **Yes.** The only structure that improves with each added line and never needs rewriting |
| One remembered outcome per person | Nemesis | High | **Yes.** One line per person per outcome |
| A place with a few states | Kenshi | High | **Yes.** One variant per state |
| Named causes for feelings | RimWorld, Crusader Kings | High | **Yes.** One phrase per cause |
| Reaction, morale, clocks, middle band | Old D&D, Blades | High | **Yes.** Rules; a handful of lines per kind of foe |
| A pacer that reads recent loss | RimWorld | — | **Yes.** No writing at all |
| News with a carrier and a source | Talk of the Town | Medium | Yes if each hearer needs only one line |

The sorting is stark. What costs words per **pair** (this person in this state about that event) is out of reach.
What costs words per **thing** (per person, per place, per cause, per kind of foe) is affordable. What costs no
words (rules that reuse existing lines) is nearly free and is where most of the depth in this study came from.

## 6.4 How a simulated event becomes legible and felt

Across the games, an event was felt only when it passed five gates. Each gate names the game that shows it.

1. **It has a cause the player can name.** Preferably the player's own act (Nemesis: he was promoted because he
   killed me).
2. **Someone or something carries it to the player.** A person who says it, a changed room, a body, an empty shop
   (S.T.A.L.K.E.R., Undertale, Kenshi). An event nobody carries did not happen (Sylvester: unseen simulation "is
   worthless").
3. **The words give the cause, not only the fact.** RimWorld's thought list; a belief's source in Talk of the Town.
   Text can also give the **manner**, in one adverb, which animation could not (Evans and Short).
4. **It changes what the player can do next.** A price, a door, a line, a foe's weakness (Smith and Smith: it must
   "change play"). A remark with no effect is flavour.
5. **It comes back.** Later, from another mouth or in another place (King of Dragon Pass's year-later caller;
   Animal Crossing's gift on the wall). The return is what turns an event into a story.

An event that passes gates 1 to 3 is **legible**. One that also passes 4 and 5 is **felt**. Most failed simulations
in part 1 stopped before gate 2.

## 6.5 The known ways depth dies

| # | How it dies | Where it happened |
|---|---|---|
| 1 | Nobody sees it | Ultima Online's ecology; Dwarf Fortress's inner lives; Oblivion's schedules |
| 2 | It breaks the written story, so it is cut | Radiant AI; S.T.A.L.K.E.R.; Nemesis's morale layer |
| 3 | One answer wins | RimWorld's killing ground; any dominant build (Meier) |
| 4 | It is solved and then repeated | Mount and Blade's late sieges; Crusader Kings once the realm is large |
| 5 | The deck runs dry | Animal Crossing's lines; Crusader Kings between events; Mount and Blade's seven voices |
| 6 | The stake is hidden, so the player reloads or hoards | Age of Decadence; Witcher 3's ending count |
| 7 | The gate is grind | Early Fallen London |
| 8 | The writing is mostly unseen | 80 Days' 2%; Galatea's seventy endings |
| 9 | Half the game is shallow | Planescape's, Tyranny's and Alpha Protocol's fights; Ultima VII's everything but walking |
| 10 | The tuning never ends | Versu's desires; The Sims' global numbers |
| 11 | One deep person tangles | Blue Lacuna's companion |
| 12 | The rule that made stories is softened for comfort | Dwarf Fortress's stress (part A); Roadwarden's easy mode |
| 13 | The player is too good for it to fire | Nemesis needs the player to lose |
| 14 | A punishment destroys prose already read | Sunless Sea |
| 15 | Autonomy leaves the player helpless | Short's warning; Pathologic for many players |

# Part 7. Against our own design

Read only after parts 1 to 6 were written: [combinations](../design/combinations-2027-01-01.md),
[skill trees](../design/skill-trees-2026-12-31.md), [NPC behaviours](npc-behaviours-2026-11-06.md) and
[its decision](../decisions/owner-decision-npc-behaviours-2026-11-06.md). I read the skill trees' overview, its
sections 2, 8, 10, 11 and 12, not every tree.

## 7.1 What the design has right, by the evidence

| The design says | The evidence |
|---|---|
| Few shared states; a skill asks for "wet", never for "Douse" | Pattern 1 of part 6; Smith and Smith's indirect links |
| Every change of state prints one line and says what caused it | Gate 3 of part 6.4; RimWorld's thought list |
| Every combination has a "beaten by" | Meier's dominated choice |
| No needs simulation; behaviour is authored conditions | Versu: tuning desires is "difficult and unrewarding"; Zubek: hard to script beside |
| Plans are closed data: a fixed list of verbs, no script | Radiant AI was cut back for free means |
| The author marks who may die; nobody the story needs is lost | The same |
| The teacher's bout; foes demonstrate; a refusal names the missing state | Undertale's dummy; King of Dragon Pass's advisers; Savoir-Faire's fault |
| An action nobody uses in two steps goes | Nemesis's cut morale layer |
| Each step is played before the next | Every large simulation here was cut after the fact |
| A foe has at most two tricks, shown before the second use | Church's perceivable consequence |

This is a better-defended design than most of the shipped games in this study had on paper. The faults below are
about what it will reward, what it will cost to write, and what its tests count.

## 7.2 Does section 7 measure depth?

**Mostly it measures variety and reach.** Those are needed, and they are not depth.

| Section 7's test | What it really measures | Verdict |
|---|---|---|
| Layer 1: the state table has no blank | Completeness of reaction. Juul's lowest grade: rule interaction | Keep as a checklist, not as evidence of depth |
| Layer 2: a foe or villager uses three combinations unprompted | That the feature exists | Keep; add "and the player could say why it did it" |
| Layer 3: one request won three ways from three people | Breadth of answers | Good |
| Layer 4: two players' villages differ in five things | Persistence | Good; add that each difference was **told to the player with its cause**, and that at least one **came back** later (gates 3 and 5) |
| Layer 5: same boxes, different preparation | Meier's "personal style" | Good |
| Layer 6: a trick works less well the third time | Anti-dominance | Good. Note Nemesis: it fires only if the foe survives |
| Layer 7: a low character who knows beats a high one who does not | **Depth.** This is the skill chain in one sentence | The best test in the section. Make it the lead |
| Judging 1: new chains counted by a tool | Size of the space of combinations | Weak as a lead test. A chain counts even if it is worse than swinging a sword. "Size is depth" did not survive part 5 |
| Judging 2: five ways through one problem | Breadth | Not enough: see below |
| Judging 3: no way wins more than half the fights | Dominance, loosely | Tighten |
| Judging 4: cut the unused | Pruning | Good |
| Judging 5: the owner plays it | Everything else | Good, and not replaceable |

**The sixteen answers to the toll bridge show the gap.** The last answer is to pay. If paying is cheap, it
dominates, and the other fifteen are decoration: Meier's rule. If fighting gives practice and the clever ways give
none (7.4, fault 1), fighting dominates for any player who wants to grow. A count of answers cannot see either.

**Measure instead** (tests are those of 5.4):

1. **The ladder** (test 2). Scripted players of rising thought on the same set of problems: swing only; swing,
   guard and break; one state set and used; two; looks a round ahead; prepares before the fight. Count the rungs
   where each beats the one below by a set margin. Three is a floor; more is the aim. The fight tool the skill trees
   already plan for hunting stun chains is the place for it.
2. **The gap between the plain player and the deep one.** Section 5 says no combination is ever needed. Then measure
   what the plain player **pays**: harm, supplies, days, standing, a person. If the gap is near nothing, depth is
   optional and most players will never touch it. If it is a wall, the promise is broken. Name a target band.
3. **Share of choice, not share of wins** (test 3). From the best scripted player: any move or answer chosen in over
   about 70% of the cases where it is offered is not a choice; under about 2% is dead.
4. **Does the best answer move?** (test 4). Run the bridge with three differently built players and in three states
   (rain, frost, poor). If the best answer is the same in all nine, the place is not deep, however many answers exist.
5. **Prediction and cause** (tests 5 and 6). Before: the tester says what they will do and what will happen. After:
   the tester says why it happened, from the page alone. Score both. This is the only test of whether depth that
   exists is depth the player has, and section 7 has none.
6. **Cost per answer.** For each new way through, count the lines the author had to write for it. A way that costs
   lines per place is not emergent, whatever it looks like.

## 7.3 The NPC behaviours plan: most depth for least work, in order

The plan orders its slices by "alive-ness". Ultima VII and Oblivion show what alive-ness without consequence
buys: texture that players enjoy for an hour and then stop seeing. Ordered instead by depth, meaning an NPC act
that the player's plan can read, cause or be hurt by:

| Rank | Part (the plan's slice) | Size | Why here |
|---|---|---|---|
| 1 | Plan runner and arbiter (1, 2) | M, M | Nothing else exists without them. The four fixed layers and the closed verb list are the Radiant AI lesson already learned |
| 2 | **Event wake** (8) | S | The largest gain for the least work. It lets a person **answer the player's act**: go to the noise, bar the door at the alarm. Every sound, light and smell action in the combinations file needs it. Gate 1 of part 6.4: the cause is the player |
| 3 | **Hurt, so flee or yield**: the narrow part of NPC-relative conditions (13) | M, less if only "self is hurt" | Morale. It gives every fight a second and third ending, which is where Undertale and old D&D got their stories, and it is what Give way, Dare and sparing need |
| 4 | Take, drop, put, give, with the no-credit rule (3) | M | Needed by 5; also opens theft, return, planting and gifts |
| 5 | **Doors and lights** (11) | M | These verbs change states that many rules read: dark, barred, lit. "A raider closes the door on you" is the design's own first example of layer 2 |
| 6 | Walk-in engage (6) | S | The guard that comes. Cheap |
| 7 | **The day's pick, readable** (12), and lines for what changed while away | S | Without it, ranks 8 to 10 are Dwarf Fortress's unseen pages. Zubek: show the thought bubble |
| 8 | Posture (10) | S | Asleep is a state the theft and song rules read, so this is more than scenery |
| 9 | Harvest, canned routines, the gatherer and the sweeper (4, 5, 9) | S, S, M | Texture. Worth having; not depth, unless an emptied patch costs the player something |
| 10 | Replenish by season; leads (7, 16) | S, M | Texture |
| 11 | NPC against NPC (17) | L | Do not simulate the fight. Decide the outcome in one step and write the **aftermath**: who holds the place, what lies there. S.T.A.L.K.E.R. and Kenshi show that aftermath is what is felt. Three of the design's own answers need the outcome (wolves to the raiders, word to both camps, set them on another); none needs the rounds |
| 12 | Perform, sell and buy (14, 15) | M, L with a save change | Last, or never. An economy nobody reads is Ultima Online's ecology. Build it only when a price the player pays depends on it |

Ranks 1 to 7 are about the size of the plan's own "minimum alive set", and they give foes and people that react,
retreat, shut doors and explain themselves. The plan's set gives people who walk, pick herbs and sweep.

Two cautions. Full-fidelity catch-up runs every step nobody saw; S.T.A.L.K.E.R. ran the far world coarsely and
still had to cut. The plan's own rule (measure cold open, then decide) is right; expect to need the summary. And the
owner's aim, people who "play like a real player", is word for word the aim Oblivion had before release. The closed
plan language is what keeps it safe. Do not loosen it.

## 7.4 What the design has that failed elsewhere

1. **The clever way is paid less than the plain way.** "Nothing is learned from a foe that never could strike
   back", and killing without risk gives "no practice, no experience". Terrain, traps, fire, sleep and other
   people's quarrels are exactly what the combinations file is for. Under this rule a player who wants to grow
   should walk up and swing. RimWorld's wealth rule taught players to stay poor; Age of Decadence's points taught
   hoarding; players follow the reward, not the intent. Old D&D paid for the treasure, not the kill, so that
   avoiding the fight was good play. **This is the most damaging rule in the design.**
2. **Breadth before depth.** 148 boxes, 14 trees, 22 states, 38 actions, 120 listed combinations, none played.
   Smith and Smith: invest in one family before a second. Nemesis: the "experiment in complexity" was cut for one
   verb. The skill trees' own smallest whole (about 36 boxes) is the right size for the first two years, not a
   fallback.
3. **The page may do the thinking.** "An action is offered only where it can work." Then the list of offered
   actions is the list of solutions, and the player mows it: Short's lawnmower effect. Church's intention needs a
   plan that is the player's own, and a wrong try that says why. The skill trees already say a refused move names
   the missing state; the combinations file takes that away.
4. **Actions on people cost words per pair.** Show, Plant, Dress as, Promise, Warn, Dare, Give way, Mimic: each
   needs an answer from each person it is tried on. That is the shape of Façade and of Short's "requires more
   writing than any other". The file says "the author writes the place and the people"; for section 2.4 the author
   writes every person against every action.
5. **Land that changes for good.** Dig, Turn the water, Bring it down, Burn off. Each changed room needs its own
   words, and every later scene there must still read rightly. Kenshi shows this works for a **marked** place with
   two or three states, not for any room.
6. **An economy of NPCs.** See rank 12 above.
7. **In time everyone can do everything.** The ready limit of eight helps. But nothing yet makes a character a
   **person**: no stated aim, no trait that charges for acting against it (Crusader Kings 3's stress; Burning
   Wheel's beliefs; Roadwarden's opening question). Two players differ by what they carry, not by who they are.
8. **Talk may be the shallow half.** The fight has rounds, states, time and answers. The design's talking verbs
   are single presses with authored results. Planescape, Tyranny and Alpha Protocol each shipped one deep half.
   Here the risk is the reverse of theirs.

## 7.5 What the design lacks

| Lacks | Evidence | Cost |
|---|---|---|
| A price for plain play, and a pacer that eases after a loss | Meier; RimWorld's adaptation; Kenshi | Rules only |
| A rule for losing that leaves a changed world and a line, not a reload | Disco Elysium; Nemesis; Kenshi's capture | One line per kind of foe |
| Morale as one general rule (leader down, half down, badly hurt), with flee, yield and bargain | Old D&D; Undertale | Rules; a few lines per kind of foe |
| One remembered outcome per named person or foe, said at the next meeting | Nemesis; Galatea's memory | One line per person per outcome |
| The reasons for a person's regard, on request | Crusader Kings; RimWorld | One phrase per cause |
| A source on every piece of news: who told you | Talk of the Town | One line per hearer, if not already there |
| Risk and effect shown on a choice before it is taken | Blades; New Vegas; Fallen London | None |
| A threat the player can watch approach | Blades' clocks; Deadline | A few lines per threat |
| Results that arrive late and name their cause, counted as a test | King of Dragon Pass; Witcher 3 | One line per result |
| A stated way to write people-actions: one general answer, specific lines only where noticed, the most specific wins | Inform's sorting laws; Short on salience | Saves writing |

Several of these may exist in the engine already (standing, witnesses, rumours, a chronicle, description
variants). I did not read the engine's specification; where one exists, the point is to use it as the standard
form and to test it.

## 7.6 Rules to change, add or cut

**Change**

1. **Practice goes to the lines that did the work.** A snare that kills practises Snares; a fire, Fire; a rumour
   that empties a camp, Tales. Only the fighting lines learn nothing from a foe that could not strike back. Keep a
   bound against farming one place. (Old D&D; Age of Decadence's own later fix, growth by use.)
2. **Offer an action where it can be tried, not only where it will work.** A failed try names the missing state.
   Keep the page short by putting actions under the thing, as the file already says. (Short; Savoir-Faire; Church.)
3. **Lead section 7 with the ladder, the plain-to-deep gap, and the prediction test.** Keep the chain count as a
   secondary sign. (Part 5.)
4. **Tighten "no best trick"** from half the fights won to share of choice. (Meier.)
5. **Reorder the NPC slices** as in 7.3.
6. **NPC against NPC: outcome and aftermath, not rounds.** (S.T.A.L.K.E.R.; Kenshi.)
7. **"No combination is ever needed"** stays true of the main line, and gains a second sentence: plain play pays a
   named price, and from step 3 there is always something nearby that plain play cannot do.

**Add**

8. One general morale rule, numbers in the cartridge.
9. One remembered outcome per named person, with its line. Layer 6 ("foes learn") becomes this, widened.
10. A pacer: after a death or a flight, the next trouble is lighter, by a rule that reads the recent past.
11. Regard with its causes; news with its carrier.
12. For actions on people: a general answer by kind of person, before any action in section 2.4 is built.
13. A test added to each step: three delayed results, each named with its cause when it lands.

**Cut, or put off until the first six steps are played**

14. NPC perform, sell and buy.
15. The land-changing actions, except at places the author marks with their states.
16. Mimic, Dress as and Plant, until rule 12 exists.
17. The masters, and whatever section 8.5 of the skill trees already lists. Its list is right.

# Part 8. Against parts A and B

Read last, after part 7 was written: the verdict of [part A](depth-study-a-reacting-worlds-2027-01-01.md)
(its sections E to J) and of [part B](depth-study-b-muds-and-online-worlds-2027-01-01.md) (its section 22). They
also read the combat round design, which I did not. Neither judged the NPC behaviours plan.

## 8.1 Where all three agree

| Finding | A | B | C | Why it can be trusted |
|---|---|---|---|---|
| The base is right: states, not pairs; the same rules for both sides | E | 22.2 | 7.1 | Three bodies of evidence with no game in common |
| Too much, too soon. Start from the skill trees' own smallest whole of about 36 boxes | E5, cuts | 22.1, row 19 | 7.4 (2) | A from roguelike change logs, B from dead skills in online games, C from Smith and Smith and the cuts in Nemesis and Oblivion |
| "Knowing beats numbers" is the best test in the depth bar; test it first | I | 22.7 | 7.2 | It is the skill chain in a sentence |
| The player must be able to say why | H, add 4 | L8 | 7.2 (5) | Miyazaki and Into the Breach; BatMUD's exact words; Church and Sylvester |
| Practice by repeating fails | G2 | L10 | 7.4 (1) | See 8.3: we agree on the fault and differ on the cure |

## 8.2 Where I agree with one of them

1. **With A, that "offered only where it can work" lets the page solve the puzzle** (A's G5 and H6; my 7.4, fault 3).
   A found it in press-turn fights and in Counterfeit Monkey; I found it in Short's lawnmower effect. Two roads to
   one fault: change it.
2. **With A, that patience must cost** (A's F3). A wants the place to move on while the player waits. That is the
   visible clock of Blades and the timed events of Deadline. Add my other half: mercy after a **loss** (RimWorld's
   pacer). Pressure while waiting and ease after losing do not conflict.
3. **With A, that one fight in three should end another way** (A's F9). Undertale built a whole game on it, and
   morale gives it for the price of one rule.
4. **With A, on the table with no blank** (A's G3). A counts 110 squares. I called it the lowest grade of emergence.
   A's three short tables are the right repair.
5. **With A, on a first hour where the clever way is also the easy way.** It is the near side of my "gap between
   the plain player and the deep one". A makes clever easy at the start; I ask that plain cost something after.
   Both are needed.
6. **With B, that nothing may take the player's whole choice away** (B's row 8). Short's warning about autonomy
   and Pathologic's lost players say the same.
7. **With B, on one oath in each tree** (B's row 14). B reached it from online worlds. I reached the same lack
   from Crusader Kings 3's stress, Burning Wheel's beliefs and Roadwarden's opening question: nothing yet makes
   a character a person. Two unrelated bodies of evidence; it deserves the owner's answer.
8. **With B, on two sizes of fight.** The Witcher 3's designer gives the same rule for quests: short beats, then a
   breather.
9. **With B, that teachers and quests for 120 boxes is a great deal of writing.** I missed this cost.
10. **With B, on teaching the first link aloud, by a person.** King of Dragon Pass taught its whole game through
    advisers with opinions.

## 8.3 Where I disagree

1. **"No practice from a foe that could not strike back." A says keep it. I say it is the most damaging rule in
   the design.** A's evidence is the safe loop, and it is real. Mine is that players follow the reward: if the
   snare, the fire and the rumour teach nothing, the design's own combinations are the worse way to play. The three
   parts can be joined. A's practice "by new things" (its H3), B's "first three times for a kind" (its L10), and my
   "practice goes to the line that did the work". With novelty and a count of three, the safe loop is already shut,
   and the blanket refusal is no longer needed. Its only remaining effect would be to punish the first clever kill.
2. **"Foes learn": A and B disagree with each other, and I side with B.** A wants a trick to give less the third
   time against a kind of foe, with a line. B says that punishes understanding, and that a foe may learn only as
   something seen. Nemesis is the shipped proof for B: the one who got away comes back marked, says why, and is
   changed in one named way. A hidden or general decay cannot be planned around; a scarred man can.
3. **B calls the depth bar "good" because it counts chains and answers. I do not.** Counting chains and ways
   through measures the size of the space. Part 5 found that size does not survive as a measure. B's own repairs
   (per foe, two answers per warning) and A's (say why; clever beats patient) are better than the bar they amend.
   I would lead with the ladder and the plain-to-deep gap.
4. **Both put nearly all their changes into the fight.** They had the evidence for it and I did not read the
   round's design, so I do not dispute their fight rules. But B's "five things before step 3" are all fight rules,
   and A's ten lacks are nine fight rules and one of convenience. My evidence says the cheapest depth for a text
   game with one author is in people who react: event wake, morale, one remembered outcome, causes shown. These
   cost little and do what text does best. I would add two of them, morale and event wake, to any list of what
   must exist by step 3.
5. **A's list of twelve first actions is chosen by how many nouns each verb meets. I would also choose by writing
   cost.** Pour, Throw, Shove and Block cost lines per kind of thing. Show costs lines per person. A's list keeps
   Show and sets aside Dare. I would do the reverse of that one pair until people have a general answer: a dare
   and a yielding are fight endings, answered by one rule; showing a thing is answered by each person.
6. **A says immunities should be shown to all, not read by a skill. Agreed for foes in a fight; not for people.**
   For people the evidence is split (Crusader Kings shows every number; Mount and Blade hides temperament; the
   repo's Baldur's Gate note shows regard in behaviour). Show the cause always, the number rarely.

## 8.4 What only this part says

- The binding limit is **words per pair**. Neither A nor B counts writing cost by shape. Sections 6.3 and 7.4
  (fault 4) do.
- The NPC plan is ordered for texture, and its depth is in slices it ranks eighth and later (7.3).
- An event is felt only if it **comes back** (6.4, gate 5). The depth bar counts differences, not returns.
- Talk may become the shallow half (7.4, fault 8).

# What I could not read

| Wanted | What happened | Used instead |
|---|---|---|
| Doug Church's "Formal Abstract Design Tools"; Daniel Cook's "Chemistry of Game Design"; the Sunless Sea and Roadwarden accounts by their makers; Sawyer's and Dunham's articles | On a site known to refuse automated reading; not tried | Quotations in Dormans' thesis and a review; Cook's "Loops and Arcs"; a news report of the Sunless Sea account; a magazine feature on Roadwarden; Dunham's own blog |
| Rock Paper Shotgun's three-part study of Pathologic | Refused | A long review at Hardcore Gaming 101 |
| Elder Scrolls wiki pages on Radiant AI; one page at a mod site | Refused (403) | The Escapist; Wikipedia |
| Dwarf Fortress wiki pages on memory and rumour | Over their limit (429) | Memory of the game, marked [known]; part A |
| Crusader Kings 3 wiki and developer diaries | Pages need scripts; nothing returned | Search snippets; PC Gamer; Wikipedia. Exact stress numbers are unknown here |
| Keith Burgun's own essays | His site returned no posts | Marked [known] |
| Lantz and others, "Depth in Strategic Games", the paper itself | Only slides and the record were reachable | The slides |
| Dormans' full thesis | Over the size limit | One chapter |
| Several PC Gamer and GamesRadar pages (Nemesis, Kenshi, Crusader Kings stress, Radiant AI, Sawyer on skill checks, Disco Elysium, the Witcher 3's best quest) | Cut short | The opening lines only; claims marked [snippet] |
| The Digital Antiquarian on Fallout; Old-School Essentials reference page | Not found (404, my guess at the address); server error | PCGamesN's making-of; memory, marked [known] |
| A university copy of one paper; one news page; one archive of electronic literature; the second half of a S.T.A.L.K.E.R. retrospective; the Façade authors' own site | Not found, unreachable, empty, or the wrong page | Other copies where one existed (Façade: a university mirror) |
| The Prom Week and Comme il Faut papers; the Bad News paper; Apocalypse World, Burning Wheel and GURPS rulebooks; Matt Finch's primer; primary texts by Lemarchand, Sellers and Adams | Not obtained in a readable form | Snippets, the project's own page, encyclopedia pages, memory |
| Talks on video (Sawyer on New Vegas, Jayanth on 80 Days) | No text | A written report of Jayanth's; Sawyer's is [known] only |

Not found at all: a maker's statement on Mount and Blade's lords; Emily Short's own notes on Savoir-Faire; a
readable source for the claim that S.T.A.L.K.E.R.'s rivals could finish its story; Nikolay Dybowski's stated aims
for Pathologic.

**Where this part is weak.** Part 4 (tabletop) rests mostly on memory. Many "situations" in parts 1 and 2 are
[known] and not read at a source. The cost figures in 6.3 mix words, lines and years and are comparable only
roughly. Part 7 judges a design nobody has played, and I did not read the engine's specification or the combat
round design.

# Sources

Theory

- [MDA: A Formal Approach to Game Design and Game Research](https://users.cs.northwestern.edu/~hunicke/MDA.pdf)
- [Juul, The Open and the Closed](https://www.jesperjuul.net/text/openandtheclosed.html)
- [Sylvester, The Simulation Dream](https://tynansylvester.com/2013/06/the-simulation-dream/)
- [Smith and Smith, Practical Techniques for Implementing Emergent Gameplay (slides)](https://mirror.deusexnetwork.com/planetdeusex.com/witchboy/GDC04_Emergence/index.htm)
- [Harvey Smith, The Future of Game Design](https://mirror.deusexnetwork.com/planetdeusex.com/witchboy/articles/thefuture.shtml)
- [Lantz and others, Depth in Strategic Games (slides)](https://www.sambuz.com/doc/depth-in-strategic-games-ppt-presentation-815533), [record](https://researchr.org/publication/LantzIJNT17)
- [Frank Lantz in conversation](https://preposterousuniverse.com/?p=2560)
- [Sid Meier, Interesting Decisions (notes)](https://dandylyons.github.io/notes/Clippings/Sid-Meier's-Interesting-Decisions), [report](https://www.escapistmagazine.com/gdc-2012-sid-meier-sees-interesting-decisions-even-in-rhythm-games/)
- [Cook, Loops and Arcs](https://lostgarden.com/2012/04/30/loops-and-arcs/), [The Chemistry of Game Design (announcement)](https://lostgarden.com/2007/07/19/the-chemistry-of-game-design/)
- [Dormans, thesis chapter quoting Church](https://pure.uva.nl/ws/files/1167833/102090_08.pdf), [a review of Church's article](https://gamedesigntheory.wordpress.com/2008/01/22/formal-abstract-design-tools-by-doug-church/)
- [A continuous measure of depth from ratings (abstract)](https://arxiv.org/abs/1511.02006)
- [Zubek, Needs-Based AI](https://robert.zubek.net/publications/Needs-based-AI-draft.pdf)

People

- [Evans and Short, Versu](https://versublog.wordpress.com/wp-content/uploads/2014/05/versu.pdf)
- [Mateas and Stern, Façade (2003)](https://faculty.cc.gatech.edu/~isbell/classes/reading/papers/MateasSternGDC03.pdf)
- [Ryan and others, Talk of the Town](https://cdn.aaai.org/ojs/12825/12825-52-16341-1-2-20201228.pdf), [Bad News](https://eis.ucsc.edu/papers/ryanEtAl_BadNewsCHI2016.pdf)
- [Prom Week](https://promweek.soe.ucsc.edu/?p=73)
- RimWorld wiki: [storytellers](https://rimworldwiki.com/wiki/AI_Storytellers), [mood](https://rimworldwiki.com/wiki/Mood), [social](https://rimworldwiki.com/wiki/Social)
- [The Digital Antiquarian, Ultima VII](https://www.filfre.net/2019/02/ultima-vii/)
- [The Escapist on Radiant AI](https://www.escapistmagazine.com/?p=44251), [Wikipedia, Radiant AI](https://en.wikipedia.org/wiki/Radiant_AI)
- [Wikipedia, S.T.A.L.K.E.R.: Shadow of Chernobyl](https://en.wikipedia.org/wiki/S.T.A.L.K.E.R.:_Shadow_of_Chernobyl)
- [PC Gamer on the nemesis system](https://www.pcgamer.com/shadow-of-mordors-nemesis-system-inspired-by-multiplayer-sports), [Game Informer on its postmortem](https://www.gameinformer.com/b/news/archive/2015/01/20/shadow-of-mordor-s-nemesis-system-was-once-a-bit-more-complicated.aspx)
- [PC Gamer on stress in Crusader Kings 3](https://www.pcgamer.com/crusader-kings-3s-best-feature-is-that-you-can-get-so-stressed-out-you-die/), [Wikipedia, Crusader Kings III](https://en.wikipedia.org/wiki/Crusader_Kings_III)
- [PC Gamer, Kenshi's maker](https://www.pcgamer.com/games/survival-crafting/too-many-games-let-their-players-succeed-says-developer-of-notoriously-tough-survival-rpg-kenshi-and-thats-mind-numbingly-boring-to-me)

Choice and consequence

- Wikipedia: [Alpha Protocol](https://en.wikipedia.org/wiki/Alpha_Protocol), [Pathologic](https://en.wikipedia.org/wiki/Pathologic), [King of Dragon Pass](https://en.wikipedia.org/wiki/King_of_Dragon_Pass), [Tyranny](https://en.wikipedia.org/wiki/Tyranny_(video_game)), [The Age of Decadence](https://en.wikipedia.org/wiki/The_Age_of_Decadence), [Undertale](https://en.wikipedia.org/wiki/Undertale), [Disco Elysium](https://en.wikipedia.org/wiki/Disco_Elysium), [80 Days](https://en.wikipedia.org/wiki/80_Days_(2014_video_game)), [Planescape: Torment](https://en.wikipedia.org/wiki/Planescape:_Torment), [Fallout: New Vegas](https://en.wikipedia.org/wiki/Fallout:_New_Vegas)
- [PCGamesN, the making of Fallout](https://www.pcgamesn.com/fallout/making-of)
- [Kurvitz, Choose your own misadventure, part 2](https://discoelysium.com/devblog/2019/07/23/choose-your-own-misadventure-part-2), [PC Gamer, failing in Disco Elysium](https://www.pcgamer.com/why-i-love-failing-in-disco-elysium)
- [Hardcore Gaming 101, Pathologic](https://www.hardcoregaming101.net/pathologic-windows/)
- [Reed, 1999: King of Dragon Pass](https://if50.substack.com/p/1999-king-of-dragon-pass), [Dunham, Not Branching](https://blog.sixages.com/index.php/page/2)
- [Reed, 2009: Fallen London](https://if50.substack.com/p/2009-fallen-london), [Sunless Sea's maker on his biggest mistake](https://siliconangle.com/2015/03/04/sunless-sea-creator-on-his-biggest-mistake-when-making-the-indie-hit/)
- [Kill Screen on Meg Jayanth's talk](https://www.killscreen.com/80-days-writer-thinks-you-should-stop-playing-the-hero/)
- [Interview with Vince Weller](https://www.rpgnuke.ru/2013/10/23/interview_with_vince_weller_eng.html)
- [TechRadar on Roadwarden](https://www.techradar.com/features/how-roadwarden-converted-tabletop-ideas-into-a-game-of-choice)
- [Kotaku, the Bloody Baron's designer](https://kotaku.com/a-witcher-3-dev-reflects-on-its-most-memorable-quest-the-bloody-baron-quest-i-made-so-many-mistakes-2000730612)

Text games

- [The Digital Antiquarian, Deadline](https://www.filfre.net/2012/07/deadline/)
- Writing with Inform: [rulebooks](https://ganelson.github.io/inform-website/book/WI_19_1.html), [the laws for sorting them](https://ganelson.github.io/inform-website/book/WI_19_16.html)
- [Wikipedia, Savoir-Faire](https://en.wikipedia.org/wiki/Savoir-Faire)
- [Reed, 2000: Galatea](https://if50.substack.com/p/2000-galatea)
- [Reed, Developing Blue Lacuna: Twelve Lessons Learned](https://spag.ifarchive.org/archives/backissues/spag54.html)
- Emily Short: [Conversation](https://emshort.blog/how-to-play/writing-if/my-articles/conversation/), [Beyond Branching](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/), [Storylets: You Want Them](https://emshort.blog/2019/11/29/storylets-you-want-them/)

Tabletop

- Blades in the Dark: [the action roll](https://bladesinthedark.com/action-roll), [progress clocks](https://bladesinthedark.com/progress-clocks)
- Wikipedia: [Powered by the Apocalypse](https://en.wikipedia.org/wiki/Powered_by_the_Apocalypse), [The Burning Wheel](https://en.wikipedia.org/wiki/The_Burning_Wheel), [Ars Magica](https://en.wikipedia.org/wiki/Ars_Magica)

In the repo

- [RPG genre innovations](rpg-genre-innovations-2026-11-04.md), [Baldur's Gate 3 lessons](baldurs-gate-3-lessons-2026-11-04.md), [research index](README.md)
- [Part A](depth-study-a-reacting-worlds-2027-01-01.md), [part B](depth-study-b-muds-and-online-worlds-2027-01-01.md)

# Build: the open page

How Build works once it is built as the owner picked it (2026-12-22, `loka-hcnlh.182`: direction A). It covers
every kind of thing the engine knows, so a developer can take one [slice](#slices) and build it without asking.
Pictures: [build-open-page.html](build-open-page.html) (phone and desktop). Why this direction: the
[taste audit](builder-taste-audit-2026-12-22.md). What each kind and field means stays in
[source kinds](../reference/source-kinds.gen.md) and [vocabulary](../reference/vocabulary.gen.md); how the engine
plays them, in [mechanics](../system/mechanics.md). Until a slice lands, today's rules in
[book-ui.md, Author mode](../system/book-ui.md#author-mode-dev-only) hold; the slice rewrites the bullets it
replaces.

1. [In one page](#in-one-page)
2. [Moving about](#moving-about), [the page](#the-page), [what opens where](#what-opens-where)
3. [Where each thing lives](#where-each-thing-lives)
4. [The sentence](#the-sentence): the one editor for when, only if and then
5. [The editors](#the-editors)
6. [Seeing the world alive](#seeing-the-world-alive)
7. [A large world](#a-large-world)
8. [Coverage](#coverage), [what no author can reach](#what-no-author-can-reach)
9. [Slices](#slices), [rulings replaced](#rulings-replaced), [open questions](#open-questions)

## In one page

- The room's page is home. Its lines, its people and its ways out open where they stand.
- Everything that belongs to a place, person or thing is on that one's page. The rest is in the Index. A thing
  has one home; anywhere else it is a link.
- When, only if and then are written as sentences, by one editor, wherever they occur.
- The page says at its top when and how the author is playing, and any line that is not there says why.
- Nothing is a bare form. A number, a word or a yes/no that no sentence needs is a plain row with a plain name.

All labels here are builder labels: agents write them, by the terms in [builder words](builder-words.md).

## Moving about

One row, always the same: `Page`, `Map`, `Index`, `Checks 3`, and `Undo` at the right end.

- **Phone.** Each is a full screen. `Page` is home and keeps its scroll and what was open. A page of its own (a
  person, a quest, a rule) comes over it with one `‹ Room name` at its top: that is the only Back, and it leads to
  where the author came from.
- **Desktop.** The Book's page stands at the left and never moves. One pane at its right shows the Map, the
  Index, Checks, or the open thing. What the author presses on the page opens in the pane when it has a page of its
  own, and in place when it is a line.
- **Index.** One list of names under one search field. It replaces Contents, Story, Find and Recent, and is the
  palette on the phone (`Cmd-K` puts the cursor in it). Before a search it shows the last five things opened, then
  the groups: *Story*, *Places*, *People*, *Things*, *Talk*, *Quests and scenes*, *Rules*, *What people can do*
  (actions, spells, skills, emotes), *What can happen to them* (statuses, bleeds), *Facts and topics*, *World*.
  Each group has its count and ends with `New…`.
- **Checks.** Grouped by the thing, by its name. A row opens the page at that line; above the keyboard stand
  `1 of 6 · Next`. On the desktop the list stays in the pane.
- **Undo** takes back the last saved write, as now. Off, `Build` leaves the player's page as it is.

## The page

The room as the player reads it, then, in the author's hand (small, dim, a thin dashed rule at the left):

1. **The play line**, above the title: `Evening, day 2 · Playing ›`. It opens [the play](#the-play).
2. The room's own words. Tap: write in place.
3. **Lines that are not there now** (ghost lines, as today), each with its reason. The reason is the way to its
   condition.
4. **Who and what is here** is the page's own list (*A person is here.*), not said twice. Under it, dashed: `Add
   someone or something`.
5. **The ways out**, a small cross with the rooms' names, an empty side dashed. It stands where the
   [small map](../system/book-ui.md#minimap-map-and-presentation-controls) stands, only while Build is on, and keeps
   its gesture: drag from the centre to walk. A side opens under the cross: `Go there`, the door, the lock, one-way,
   `Remove`. An empty side: a new room, or pick one by name.
6. **What happens here**: this room's rules, actions, details and who comes, each one line, folded past five.
7. **A day here** ([the forecast](#a-day-here)), one line, closed.
8. **About this room**, last: area, dark, light and sound, tags, who may come in, the site for building, what
   points here, `Open source`, `Delete`.

**Three weights of act.** Main, one to a screen, in small red capitals over a rule. Plain, in ink with a faint
rule. Rare, dim and last. The row's names and `Undo` are the row's own and are none of these. (Slice 1 builds
these as `main`, `plain`, `rare`, `tab` and `undo`; that is this design.)

## What opens where

- **A line opens in place.** The words of a room, a detail, a person's name and look, a way out. One thing is open
  at a time; opening another closes it.
- **A thing opens in place as far as its words**, then as one summary line per part: *Talk: 3 conversations.* *Their
  day: 3 rooms.* *Sells 4 things.* *Fights.* A part it does not have is not listed; `Add…` ends the list. This keeps
  a crowded room readable.
- **A summary line opens the thing's own page** at that part. There, too, one part is open and the others are
  lines. This is one step more than the first drawing of direction A, which put the whole person in the room.
- **Words always look like the Book.** A conversation, a cutscene, a journal and an outcome are drawn with the
  Book's own faces, never in a box.

## Where each thing lives

One home, so there is one place to change it. The first row that fits decides:

| The thing | Its home |
|---|---|
| Room, person, item | its own page; a person or item also opens in the room it starts in |
| Conversation, their day, shop, fight, drops, temper | the person |
| Way out, and the barrier on it | the room; a barrier on an item, the item |
| Rule | what its *when* names: a room, a person (who dies, attacks, is asked), an item, a quest, a scene, a barrier, a status, a fact; else its zone's area; else the Index |
| Rule that came from a behaviour | the behaviour; on the person or item it reads `from Behaviour name` |
| Action | the room that lists it, or that holds the detail it acts on; used on an item, the item; a spell or a general act, the Index |
| Quest | its own page; a line on whoever offers it and in each conversation that starts or ends it |
| Scene | its own page; a line on the room, quest, action or story point that starts it |
| Who comes (a population) | the room it calls home; a line on the second room |
| Service | the person who does it |
| Transport | the room it boards in; a line on the other end |
| Restock (replenish) | the shop, holder or room it fills |
| Structure | the Index; a line on each room it may be built from |
| Skill, status, bleed, liquid, emote, topic, fact, pool, attribute, behaviour, named condition | the Index |
| Words with a key of their own | the line that shows them |
| Map places | the Map |
| Story parts and beats | the Index, *Story* |
| Everything true of the whole game | the Index, *World* |

- **Shared rules.** A rule of an area shows on every room of it as `In every room of Area name`, dim. Opening it
  opens the area's page: a change there changes all of them, and the page says so before it is made.
- **From a pattern.** A person or thing that `extends` another shows what it takes from it dim, `from Pattern
  name`. Writing over a dim line makes it this one's own; `Remove` gives the pattern's back. The pattern's own page
  lists who follows it.
- **What points here**, at the foot of each page, lists everything that names this thing from another home: that
  is how a rule that only *changes* a room is found from the room.

## The sentence

The one editor for conditions, steps and events. Rules, conversations, quests, actions, scenes, statuses, skills,
locks, ghost lines and temper all use it. **It is the design's main piece; most later slices stand on it.**

**How it reads.** A sentence in the Book's text face. The words that can be changed carry a faint rule. Things are
said by their names, never their keys. Tap a word: its picker opens (phone: over the lower half, where the
keyboard would be; desktop: under the word). Choosing closes it and the sentence says the new thing at once.

| Written | Reads |
|---|---|
| `all` | the lines one under another, joined by *and* |
| `any` | *one of these:* and the lines set in under it, joined by *or* |
| `not` on one | the verb turned round: *does not have*, *is not here* |
| `not` on `all`, `any` | *not all of these:*, *none of these:* |
| deeper than two | the inner group folds to its first line and a count; tap to open. Offer `Name this` once [named conditions](#what-no-author-can-reach) can be written |

`and…` and `or…` stand after the last line, `Remove` in each line's picker. The empty state is `Always`.

**What the sentence does not say.** Any field the pattern below leaves out stands after it as a plain row under
`also`. A test walks the schema and fails when a condition, event or step has no pattern, or a field is in neither.

**The picker** has a search field and shows the groups below, not one wall. What this room, person or quest
already uses comes first. It offers only what the compiler takes at that place (today's `offered`,
`mobile/app/author/build/rules.tsx`), and says why where the list is short: *A rule that waits cannot move people
or change a quest.*

**Built as** one read, `kernel/ts/play/say.ts`: policy, event or step in; a list of pieces out (`{text}` or `{text, path,
pick}`). It knows no React, so it is tested by itself, and `Why` and the lists use its plain text. Today's
`why_words.ts` shows the shape; its strings speak in keys and are not reused.

### Only if

| Group | Condition: reads |
|---|---|
| The player | `has_item`: you have {item} · `wearing`: you wear something {tag} · `level_compare`: you are level {at_least} or more · `stat_compare`: your {attribute} is {at_least} or more · `skill_compare`: your {skill} is {at_least} or more · `resource_compare`: {subject} has {at_least} {resource} or more, or {at_least_percent} in a hundred · `status_active`: {subject} is under {status} · `visited_count`: you have been in {room} {at_least} times or more · `light_off`: you carry no light |
| What has happened | `quest_state`: {quest} is {state} · `fact_compare`: {fact} is {equals} · `fact_at_least`: {fact} is {at_least} or more · `time_since`: {at_least} have passed since {fact} · `escort_state`: the one you lead in {quest} is {state} |
| Here and now | `npc_present`: {npc} is here · `item_present`: something {tag} is here · `population_count`: {at_least} or more of {plan} are alive · `cue_perceived`: {npc} can {sense} it · `barrier_state`: {barrier} is {equals} · `target_present`: what it acts on is still here · `has_tag`: {room}, {item}, {barrier} or {subject} is {tag} |
| Sky and hour | `time_window`: it is between {from} and {to} · `sky`: it is {weather}, {tide}, {season}, {lunar} |
| Named | `named`: {key} |

A fact held by a person, an item or between two people adds whose it is: *for {npc}*, *for {item}*, *toward
{with}*, *read from {subject}*. Every fact sentence, here and below, does the same.

### When

| Group | Event: reads |
|---|---|
| Someone moves | `entity_entered_room`: you or {npc} come into {room} · `rested`: you rest in {room} |
| Someone speaks | `spoken`: you say {word} near {npc}, {loudness} · `asked`: you ask {npc} about {topic}, {answered} · `choice_opened`: a talk opens · `choice_resolved`: you answer {choice} |
| Things | `item_acquired`: you take {item} · `item_dropped`: you drop {item} in {room} · `shooed`: you shoo off the one carrying {item} in {room} · `barrier_changed`: {barrier} becomes {to} · `filled`, `poured`, `drank`: you fill, pour out, drink {kind} |
| The story | `quest_activated`: {quest} begins · `quest_resolved`: {quest} ends with {outcome} · `quest_failed`: {quest} fails with {outcome} · `scene_ended`: {scene} ends · `story_point_reached`: {story_point} is reached, {outcome} · `fact_changed`: {fact} changes · `custom_event`: {custom} is called |
| Doing | `action_completed`: you do {action} · `check_passed`, `check_failed`: you pass, you fail {check} · `level_reached`: you reach level {level} |
| Body and fight | `attack_result`: {attacker} strikes at {target}, {hit} · `entity_died`: {victim} dies in {room} · `status_applied`, `status_ticked`, `status_expired`: {status} takes hold, works, ends |
| Time | `clock_hour`: every hour |

A filter left open reads as the widest word (*anyone*, *anywhere*, *anything*) and is changed like any other. Where
an event takes one, `witness` adds *and {witness} sees it*.

### Then

| Group | Step: reads |
|---|---|
| Remember | `fact.assign`: {fact} becomes {value} · `fact.adjust`: {fact} goes up by {amount} (down, when less than nothing) · `fact.stamp`: remember now as {fact} |
| Quest | `quest.activate`: {quest} begins · `quest.resolve`: {quest} ends with {outcome} · `quest.fail`: {quest} fails with {outcome} |
| Tell | `narrate`: the words themselves, written in place · `emote`: {npc} does {emote} to {to} |
| People and things | `npc.move`: {npc}, or one of {plan}, goes to {room} · `item.move`: it goes to {room} · `population.spawn`: one of {plan} comes · `population.suppress`: none of {plan} come for {duration} · `replenish.run`: {replenish} fills up · `barrier.set`: {barrier}, or every one {tag}, becomes {to} |
| The player | `status.apply`: {status} takes hold of you, {npc}, {item}, {room}, everyone here ({co_present}), or those {tag} · `status.cure`: {status} ends · `resource.adjust`: your {resource} goes up by {by} · `damage`: {amount} {kind} harm to {npc} · `experience.grant`: you learn {amount} · `skill.acquire`: you learn {skill} · `topic.grant`: you can ask about {topic} · `light.ignite`: {item} lights |
| Other | `event.emit`: call {event} · `end_talk`: the talk ends · `build`: {structure} goes up to the {direction}, on {site}, paid from {escrow}, kept as {fact} · `wait`: a rule across the list, *later, after {after}* |

What a service gives has its own ten, offered only there: `entitlement`: a right to use, {fact}, held in {escrow} ·
`meal`: a meal from {stock}, taking {debit}, {amount}, giving {recovery} · `drink`: {amount} of {liquid} from {vessel},
giving {recovery} · `repair`: {fact} mended by {amount} · `claim`, `cancel`: takes up, gives up {service} · `deposit`,
`withdraw`: {amount} into, out of {vault}, on {account} · `mend`, `raze`: the building to the {direction} of {site} is
mended (from {escrow}), pulled down.

## The editors

Each keeps today's writes; what changes is how it is shown. *Now* names the file that is taken over.

**Conversation** (person's page, *Talk*; now `talk.tsx`, `choices.tsx`). A script: what they say, then the answers
in their order, each with, in the author's hand, `only if`, `then` and `goes to`. `goes to` offers this talk's other
lines, a new line, back to the answers, or the end. The parts used rarely wait in the answer's `More…`: once, a
test, a price, giving or getting something, starting a quest, an hour it is open, sitting, a story point, leading
someone, a patrol, a lesson. A person with several conversations shows them in the order the engine tries them: *They
open with the first that fits.* One marked `entry` always opens first; one with a `keyword` opens only when that
word is said. `See it as…` stays: it plays the talk with the facts the author picks.

**Quest** (own page; new layout over `generic.tsx`). Five parts, in the order a player lives it:

1. *How it begins*: offered by {someone}, or by an answer, or by a rule; each a link. `only if`.
2. *What must be done*: one goal. Something that must be true (a sentence), something that must happen after it
   begins (a *when*), a patrol, or an expedition.
3. *How it ends*: each ending by name, and the answer or rule that brings it about.
4. *What can go wrong*: a time limit, and the rules that fail it. `Can be done again`.
5. *What the journal says*: the five entries in the Book's own journal face; the words for one ending, entries that
   change, and a hint after so many real minutes stand under the entry they belong to.

At its head, `The way through it`: a read list of the steps a player goes through, from who offers it to each ending,
made from what the world holds (today's `flow`). Many steps are many rules and answers, not many goals: the engine
gives a quest one goal. The list is how a long quest is seen, and each line opens its home.

**Rule** (where [its home](#where-each-thing-lives) is; now `rules.tsx`). *When … Only if … Then …*, one sentence
each. Under it: `once`, `not again for`, `after`. A rule has no name; its *when* is its name in every list. Rules of
one moment run in the order shown and each sees what the ones before it did; the list says so once. A rule that changes
something must tell the player or be marked `quiet`; the editor asks at the first such step, instead of a check.

**What someone can do** (an action). The label as the button the player sees, then *They can when …*, *Else it
says*, *It takes* (time, pools, a wait before again), *They must pass* (a check), *Then* and, with a check, *If they
fail*. A recipe adds *Uses up* and *Makes*.

**Cutscene** (own page; now `cutscene.tsx`, `scene.tsx`). *Plays when …, once.* Then its pages one under another,
each as the reader sees it. `Add a page` between any two. At the foot *Then …* (`on_end`). `Read it` turns
its pages as the player will, and changes nothing in the play. The player cannot skip it and it never plays again; the
page says so. A dream (`presentation_only`) is the same page.

**Their day** (person's page; now `schedule.tsx`). One line an hour that is listed: *From 6: Room name.* With `walks
there` or not, a case (*if it rains: Room name instead*) and the words told as they leave. *Between these hours they stay
where they are; a change takes hold at the next one.* A case reads only the world, never one player, so its picker offers
only facts of the world, the hour and the sky. Someone who comes by a population has no day; the line says so and
links to it.

**Who comes** (home room's page). *Up to {cap} of {person} live between {room} and {room}. By day {n}, by night {n};
night is {20} to {6}. One that falls is replaced after {time}. They wander every {time}.* Only two joined rooms with no door
between can be picked, and the picker says why. Under `also`: only if, a chance instead of a count, always at least, what
they carry, pack, hunts, flees at sight, leaves a trail, picks things up, what they leave behind.

**Fight** (person's page, *How they fight*; now `combat.tsx`). *They have {hp}. They strike {attacks} times a round, {chance} in
a hundred, for {min} to {max}.* What they shrug off, what never takes hold, what they drop with the chance of each. *How
they take to you*: hostile if, friendly if, else wary; the words as they attack, refuse, or arrest. `Run the fight` plays it
many times at each level and says how often the player wins, how long it takes and what is left. It is the fight's own,
not a tool's.

**Shop and service** (person's page). *Sells*: a row a thing, name and price. *Buys*: the same. *Restocked every … up to
…* is the replenish, in place. A service: *{Name}, for {price} {currency}: …* and what it gives, as a *then*.

**Status** (own page). *Lasts {time}*, or *until cured*. *Every {time}: {pool} goes down by {n}.* *While it lasts*: their
{attribute} is {n} more, they cannot {act}, they see in the dark, they cannot be seen, unless … *Ended by*: links to
what cures it. *Told*: as it takes hold, works, ends. `Try it on me` puts it on the player now (as a dev step; needs
[a new cheat](#slices), slice 8).

**Spell** (own page, *What people can do*): an action whose target is a word. *Said as {word}. Known once {fact}; learned
from …* with the links that set the fact, or *nothing teaches this yet*. *It takes {mana}.* *Then …* offers what only a spell can
do: harm, a status, light. *If they cannot yet*: the words.

**Skill** (own page). *Learned from …*; *can be learned if …*; *works only if …*; *grows after {n}, {n}, {n} uses*, with
each rank's name.

**Item** (own page). The words, then a line for each thing it is: *can be worn*, *is a weapon*, *can be eaten*, *gives
light*, *holds liquid*, *holds things*, *can be read*, *stops bleeding*. `Add…` offers those it is not. Mass, bonuses
and tags are plain rows. The same shape serves *a liquid*.

**Area** (own page, from *About this room* or the Map). Its rooms, its rules for every room, its people and quests as
links, `Move…`, `Delete`. An area kept as one file (`areas/<name>.json`) looks the same; the file is only in `Open source`.

**Leading and travelling.** Escort: said on the answers that start, take up again and end it (*{Person} comes with you, for
{quest}*). Patrol: said in the quest's goal, as a list of rooms walked in order with the marks among them; the room picker
offers only rooms next to the last. Expedition: the same list, with its shelter. Transport: *From {detail} in {room} to
{room} and back, for {fare}*, and where a stranded player is set down.

**Factions and standing** have no kind of their own: standing is a number fact, one for the world, a person, or
between two people. The Index lists such facts under *Standing*, each with what raises it, what lowers it and what reads it. On
a person, *How they take to you* uses it: *friendly if {Standing} is 3 or more*. `New standing…` makes the fact; a gift
that raises it is a rule on the person, *when you give …*, offered as a starting sentence.

**Words that are not told by a thing** (rumours): a fact carried by a person, passed by a rule when two meet. It is
written as those rules; there is no picture of it and no promise of one.

**World** (Index, last group; now `world.tsx`). Seven short pages, in sentences: *Time and calendar*, *Weather and tides*,
*Body* (pools, attributes, carrying, water, food), *Fights and death*, *Levels*, *Going about* (moving, mounts, trails),
*The game* (title, version, start, chapters, what is turned on). Pools show their curve at each level (now *Numbers*).

**Structures.** *Can be built from {rooms}, by {service}.* What it is, what it costs, one each or more, how it wears, what it
is when it falls.

## Seeing the world alive

Three questions, three answers. They are new reads in `kernel/ts/play`, not a new look for old ones, except where said.

### The play

The line at the top of the page says when it is and that this is play. It opens one page, which takes over the
Notebook's tools:

| Today | Here |
|---|---|
| Advance | *It is evening, day 2.* `Later…`: an hour, until morning, a number of minutes. Time only goes forward |
| Checkpoints | *Saved points*: `Save this point`, `Play from here`, `Start here each time` (pin), and which no longer play through |
| Go to room, Set fact, Set level | `Change something…`: where you are, what is true, your level |
| State | *What is true now*: quests, facts, pools, statuses, by name, search; a row opens its home |
| Step | *What just happened*: the last step only, in sentences. No history: the engine keeps none for this |
| Hold | not here: while a line is open for writing, saving waits, and the open line says so |
| Why | [on the line it is about](#why-not) |
| Numbers | with the fight, the pool, the level |
| Worlds | the Index, *World* |

`See as…` stays at the head of the page's ghost lines: it only draws, and changes nothing in play.

### Why not

Press the reason on a line, person, answer, action, offer, scene or rule that is not there. It lists that thing's
conditions in the sentence's own words, each `yes` or `no`, with what is so now: *You have been in Room name twice or
more. No: once.* The first *no* stands first.

- It answers **would it happen now**, not *why did it not happen then*. The page says so.
- Beside a *no*, where the play can be changed: `Make it so` (a fact, a level, a place, a later hour; an item or a status once slice 8 adds
  those two cheats, which the engine's `dev` rule does not have today). That is a cheat,
  as now: a recorded step. `Back to before` takes the play back to the step before. Else, what would bring it about, as links: *Set by:
  an answer in Conversation name.*
- For a **person who is not here**: where they are and which hour put them there, or that nobody has come yet, or that
  they are dead. For a **rule**: whether its *when* can still come, then its conditions, then `once` or the wait before
  again. For a **quest**: offer, where it stands, limit. For a **scene**: what starts it, and whether it has already
  played.
- Extends `kernel/ts/play/why.ts`, which today answers for actions and conversations.

### A day here

At the foot of a room's page, from hour to hour: who comes and goes, how many wander in, when the words and sounds
change, what the sky does, which rules the hour can start. Tap a line: its home. `Later` on an hour plays to it.

It is a **forecast**, headed *If nothing is changed*. It takes today's facts as they are. It cannot know chance, what the player
does, who gets killed, or a rule that changes a fact in between; a line that depends on one says *may*. It reads `daily_schedule`,
populations, hours and sky in conditions (weather is decided by the play's seed and the day, so it can be told). A new read,
`kernel/ts/play/day.ts`. The same read, for one person, is the *Their day* line; for a whole area, a day in each room, on
the area's page, comes last and only if wanted.

### What it touches

On a quest, fact, person and scene: *Changed by* and *Read by*, one line each, as links (today's `reach.ts` and
`consequences.ts`). After a write, `Now also different` lists what the change reached, as now, under the open part.

## A large world

- **A crowded room.** The page's own list stays; the author's hand does not repeat it. *What happens here* groups its rules by
  their *when* with counts, folded: *When someone comes in, 12.* Opening a group shows the first lines of four rules, then how many more. Past twelve rules a
  `Find among these` field stands over them. Rules shared by the area are one line.
- **People who are not here** stand as ghost lines up to one; from two they fold into *Two more people are not here now. See
  who and why.*
- **Long names** wrap to two lines on the page and in the Index, never cut. In the cross a name takes two lines of about
  twelve letters and then ends in `…`; the side opened under it says it whole.
- **Many of the same name** (six guards): the Index and every picker add the room, and then the number: *Guard, Gate room*.
- **The Index** opens closed groups with counts; *Places* folds by area; a group shows twenty at a time. Search is over names and
  words, so the author can find a person by something they say.
- **A picker** shows what is here, then what was used last, then a search field. Never the whole list.
- **A long quest**: *The way through it* folds each part to its first line, with the one the play stands at open.
- **A long conversation**: each line folds to its first line of words, with what leads to it; the open one is whole.

## Coverage

Every kind and every field in `kernel/ts/play/registry.json`, and the two source kinds it does not list (`areas`,
`conditions`). *Said* is in a sentence, words in place, a picture or a list of its own. *Plain rows* stay a name and a value, because
each is one number, word, yes/no or short list that a sentence would only make longer. `extends`, `with` and `abstract` are the
*from a pattern* lines on every kind that has them.

| Kind | Lives | Said | Plain rows |
|---|---|---|---|
| `actions` | room, item or Index | `name` `policy` `reason` `target` `input` `check` `outcomes` `costs` `cooldown` `duration` `craft` `tip` | `abstract` `accessibility` `aliases` `command` `priority` |
| `attributes` | Index, World: Body | `attributes` | |
| `barriers` | way out or item | `name` `initial` `key_item` `opens_when` | `abstract` `keywords` `tags` |
| `behaviours` | Index, Rules | `reactions` | `params` |
| `bleeds` | Index | `duration` `hp_loss` `narration` `tick_every` | `abstract` |
| `cartridge` | Index, World | `title` `entry` `calendar` `time_policy` `chapters` `ancestries` `alternates` `speech` `world` | `id` `version` `requires` `supported_profiles` `api_version` (read only) |
| `dialogues` | person | `prompt` `choices` `policy` `entry` `keyword` `quest` `riddle` `npc` | `abstract` `name` `roles` |
| `emotes` | Index | `others` `to` | `abstract` |
| `facts` | Index | `facts` | |
| `items` | own page | `name` `description` `room_line` `location` `name_variants` `description_variants` `room_line_variants` `readable` `edible` `equip` `slot` `affects` `weapon` `vessel` `fuel` `bandage` `container` `capacity` `barrier` `locks` `ambient` `cues` `behaviours` `identified` | `abstract` `block_chance` `give_allowed` `immune` `intended_level` `keywords` `mass_grams` `tags` `words` |
| `layout` | the Map | `room` `x` `y` `z` | |
| `liquids` | Index, Things | `name` `applies` `cures` `drink_amount` `resource` `amount` | `abstract` `grams_per_unit` `unit_label` |
| `npcs` | own page | `name` `description` `room_line` `room` `name_variants` `description_variants` `ambient` `ask` `daily_schedule` `shop` `services` `attack` `hp` `disposition` `drops` `resistances` `immune` `locks` `perception` `mount` `cues` `behaviours` `spawn_template` | `abstract` `attributes` `capacity` `keywords` `resource_starts` `unattackable` `words` |
| `outline` | Index, Story | `parts` | |
| `populations` | home room | `npc` `area` `home` `cap` `day_target` `night_target` `night_start` `night_end` `replacement_delay` `wander_interval` `birth_when` `wander_when` `chance` `floor` `item` `corpse` `pack` `scavenge` `sight` | `abstract` `hunts` `member_role` `trail` `walks` |
| `quests` | own page | `name` `offer` `objective` `journal` `deadline` `exchange` `patrol` `expedition` `repeatable` | `abstract` |
| `reactions` | by its *when* | `on` `when` `steps` `after` `once` `cooldown` `zone` `silent` | `abstract` |
| `replenish` | what it fills | `items` `from` `to` `cap` `count` `every` | `abstract` |
| `resources` | Index, World: Body | `resources` | |
| `rooms` | the page | `name` `description` `variants` `dark` `dark_description` `exits` `details` `actions` `ambient` `cues` `locks` `site` `zones` | `abstract` `sanctuary` `sound` `tags` |
| `scenes` | own page | `on` `steps` `treatment` `description` `on_end` `name` | `abstract` `control` |
| `services` | person | `provider` `name` `price` `currency` `benefit` `narration` | `abstract` `action` |
| `skills` | Index | `name` `prerequisite` `qualification` `growth` `ranks` `learned` `profession` | `abstract` `hidden` `requirement` |
| `statuses` | Index | `name` `duration` `tick_every` `resource` `per_tick` `ticks` `modifies` `allows` `blocks` `movement` `perception` `resistances` `concealment` `pierced_by` `narration` `cues` | `abstract` `fear` `kind` |
| `structures` | Index | `name` `description` `variants` `locks` `ruin` `weathering` `max_per_owner` | `abstract` `tags` |
| `text` | the line that shows it | `text` | |
| `topics` | Index | `name` `fact` | `abstract` |
| `transports` | boarding room | `room` `detail` `destination` `reverse` `fare` `currency` `recipient` `recovery_rooms` `name` `narration` | `abstract` `action` |
| `treatment:reverie` | the scene | `treatment:reverie` | |
| `areas` (not in the registry) | own page | its rooms, rules and links | |
| `conditions` (not in the registry) | Index, Rules | a sentence with a name | |

`cartridge` `world` is one row there and seventeen settings here: *Body* derived, carry, water; *Fights and death* combat, bands,
death, death_credit, theft, group, gear_budget; *Levels* levelling; *Going about* movement, mount, trails; *Weather and tides* bell_cue; *The
game* identity, construction.

Against the [capabilities](../TOOLBOX.gen.md): each of the 50 is reached by a kind above, but for those no author sets
(dev, target_resolution, policy, position, narration, and the `spirit` treatment).

### What no author can reach

**In the engine, but not in Build today** (each gets its slice):

1. **Named conditions** (`conditions/<key>.json`). The compiler, Flow and the Story map read them. Build cannot make,
   list or edit one; they are not in `new.json` or the registry, and have no schema in `schemas/source/`. Slice 20.
2. **`extends` and `with` on something that exists.** Settable only when a person or thing is made from a pattern; `Add…`
   does not offer them, and no registry row holds them. Read in the code, not seen live. Slice 20.
3. **The order of a person's conversations, and of rules on one event.** It is the order of their file names. The pages
   above show the order and say it; changing it means a new name. An engine `order`, as answers have, would end this.
4. **A pattern of a scene**, and a set inside an area file, open without their pages drawn. Slices 12 and 20.

**Only from the command line** (`docs/system/cartridge.md`, content reports): who roams where (`roam`), what a play-through never
reached (`coverage`), the power report, the money ledger, how long flows take, where players are stopped, which lines were never read. The first
two belong on the area's page and in Checks, the rest under *World*. Not in the slices below: say when they are missed.

**What the engine cannot do** (a page must not promise it): a wandering group over more than two rooms; a quest with several
goals at once; a spell without an aim at someone who came by a population; a spell that uses up a thing (`loka-kgd.83`);
moving a named item to a room outside its own rule; a schedule that reads one player; a cutscene that plays twice or can be
skipped; history of past steps.

## Slices

Each leaves Build working and whole: what has no new page yet opens as today's sheet, over the page. **Order: what
the author uses most first**, by what the largest sampler holds (`toolbox_showcase`: 144 rules, 139 items, 66
actions, 64 rooms, 43 people, 32 statuses, 21 conversations, 17 services, 11 skills, 5 populations, 3 quests, 2 cutscenes),
moved up where a story leans on it more than a sampler does (conversation, quest), and after what it stands on. 1 to 3 are
Beads `loka-hcnlh.184.1` to `.3`.

| # | Slice | Stands on | Takes over (`mobile/app/author/build/`) | Done when |
|---|---|---|---|---|
| 1 | The row, `Undo`, weights of act | | `strip`, `act` | one row at 390, nothing moves when news comes |
| 2 | Titles, groups, names not keys, Checks by thing | 1 | `sheet`, `contents`, `checks` | no file path or key on those screens outside `Open source` |
| 3 | Ways out on the page | 1 | `roomedit`, `exits` | a room is joined, locked, unjoined without a sheet |
| 4 | People and things open in place; their own page; summary lines | 3 | `thing`, `add`, `page` | `Person` and `Item` sheets are gone |
| 5 | **The sentence**, first in rules | 2 | `rules`; new `play/say.ts` | the schema test passes for all conditions, events, steps |
| 6 | Conversation | 4, 5 | `talk`, `choices` | a talk with three lines, two conditions and a quest start is written without leaving the page |
| 7 | *What happens here*, About this room, homes, areas | 4, 5 | `room`, `roomfields`; new `play/home.ts` | every rule and action in the sampler has one home; `Room` sheet is gone |
| 8 | The play line, *Why not*, `Make it so` | 5 | `tools`, `reading`, `seeas`; extends `play/why.ts`; two new `dev` cheats: hold an item, take a status | `Tools` tab is gone; each ghost line says why and can be made so where a cheat exists |
| 9 | Quest | 5, 6 | `generic` for quests, `flow` | one is written from offer to two endings on its page |
| 10 | Index | 7 | `contents`, `find`, `recent`, `palette`, `story` | one search finds any thing by name or words |
| 11 | Items: what it is | 4, 5 | `thing`, `generic` for items | every item field is on the page |
| 12 | Cutscene | 5 | `cutscene`, `scene`, `trigger` | pages read as the player sees them; a pattern too |
| 13 | Actions, spells, skills, statuses | 5, 7 | `generic` for the four | a spell is made, learned and cast in one sitting |
| 14 | Person: their day, fight, temper, shop, restock, services | 4, 5 | `schedule`, `combat`, `numbers` | `Run the fight` stands with the fight |
| 15 | Who comes | 7, 14 | `generic` for populations | the picker offers only pairs that compile |
| 16 | A day here | 14, 15 | new `play/day.ts` | the forecast agrees with a played day in `schedule_sampler` |
| 17 | Checks one after another | 4 | `checks` | six missing lines are written with `Next` alone |
| 18 | Desktop: page left, one pane right | 10 | `pane`, `Build` | the page never moves; two sheets are never open |
| 19 | World, transports, structures, liquids, bleeds, leading and travelling | 5 | `world`, `worldtab`, `worlds` | none of these opens as the generic form |
| 20 | Patterns, behaviours, named conditions, facts and standing, topics, emotes; the generic form goes | all | `generic`, `form`, `mechanic`; `new.json`, a `conditions` schema | the coverage table is a test: a field in the registry with no place here fails |

That is 20 slices: 17 beyond the three already planned. The audit's figure of 8 for this direction counted only the
place, its people and things, the Index, Checks and the desktop (here 1 to 4, 7, 10, 17 and 18); the living world is the other 12. Good places to
stop: after 4 (a place is made by hand), after 9 (a story is), after 16 (the world can be seen going round).

## Rulings replaced

- [R&D design](../rnd/in-game-builder-mode-2026-11-19.md): §1 "everything a thing owns lives on its sheet" and "nothing
  on the page is a chip" (slices 3, 4, 7); §9 decision 4, hidden data in the sheet's head (4, 7); the wide layout half of §10
  ruling 7 (18).
- [Author mode](../system/book-ui.md#author-mode-dev-only), by bullet: Add, Add here, Name pencil, Person and Item sheets
  (4); Title pencil, Room sheet, Room sheet edits (3, 7); Two layouts, Wide layout (18); ghost lines and See as (8); the
  Rules block (5); the Dialogue sheet and the conversation (6); scene rows (12); the palette (10); the Notebook's Tools
  (8); the generic sheet (20).
- Kept: writing in place, `Undo` a gesture, keep-my-place, changed on disk, the Build map, the walk keys.

## Open questions

For the owner:

1. **A person's page.** In the room, a person opens to their words and one line a part, and talk opens on their own page.
   Is that one step too many for the talk, which today opens in the room?
2. **Order of conversations.** Is it worth an engine change so that they can be put in order by hand, or is *the first
   that fits* enough?
3. **`Make it so`** changes the play the author is in. Should it ask first, or is `Back to before` enough? This design
   does not ask.
4. **Stop at 9 first?** Writing the prologue may need who comes and a day here (15, 16) sooner than the Index (10).

For the PM: whether the command-line reports are wanted in Build at all.

## Not checked

- Drawn, not built: the sentence's feel under a thumb, and its picker over a real iPhone keyboard.
- The forecast's cost on a large world. It is one room and one day; it should be a read under a tenth of a second.
- Slice counts are the designer's estimate.

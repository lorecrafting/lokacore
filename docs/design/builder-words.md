# Builder words

The in-game builder's own labels: author-only, never in a player build, so agents write them (owner
2026-11-27, paraphrased). Authorities: [Book UI, Author mode](../system/build/README.md),
[component catalogue](../BOOK-UI-COMPONENTS.md).

## The rule: a tool's words

Owner, 2026-12-22 (paraphrased, [record](../decisions/owner-decision-build-redesign-answers-2026-12-22.md)): Build is a tool.
Use the word other editors use, even a technical one; keep the bookish voice for the game.

- Take the standard word first: Undo, Edit, Rename, Delete, Restore, Filter, Preview, Simulate, Checkpoint, Spawn, Inventory.
- A button is a verb or the name of what it opens. It is not a phrase that needs its context to be understood.
- A quiet page (`quiet.tsx`, loka-mgcff) says what a thing is in short plain sentences, its numbers in them: *It hits 60% of the time and does 1 to 2
  damage.* Units a person reads: hours, not game seconds. Where a value opens, and in the plain form (behind `All settings`, and the few kinds with no page of their own), numbers and switches are labelled rows
  (*HP*, *Hit chance*, *Duration*).
- In the sentences of *When, Only if, Then* it is *the player*, not *you*, and a step is a command: *set*, *start*, *spawn*, *apply*.
- Not the project's inside words: *cartridge* is the *world*, *the Book* is the *game* or the *page*, a run of play is the
  *playtest*.

| Not | But |
|---|---|
| Back to before | Undo step |
| Make it so | Set now |
| See as, See it as; Seeing | Preview as; Previewing |
| The way through it | Walkthrough |
| Change something | Edit state |
| Save this point, Start here each time, Pin | Save checkpoint, Set as start |
| Later | Advance time |
| Notebook, Index | Project |
| Numbers | Balance |
| Hold | Pause updates |
| Run fights | Simulate fights |
| Held | Inventory |
| Put back, for discarded words | Restore |
| Drop the rest | Discard the rest |
| Retitle; Bind | Rename; Link |
| Sheet | Edit |
| Rules that looked | Rules checked |
| fired; no when leaf held | Ran; Not run: its condition does not hold |
| unreached | unreachable |
| Nothing north yet; There is no way back | No exit north; One-way exit |
| Who comes; Their day; A day here | Spawns; Schedule; Day forecast |
| How they take to you; standing | Attitude; reputation |
| What points here; What it touches | Used by; Dependencies |

## Terms

One word per concept in every builder file:

- **Delete**: a whole definition or file goes (`Delete <key>`, `Delete all`, `Also deletes`).
- **Remove**: a part of a definition goes (field, item, choice, line, page, beat, part, hour, exit,
  placement).
- **Undo**: takes back a saved write, from the strip's chip or from Recent; never "Put back". Its
  refusal reads `not undone`.
- **Cancel**: drops a pending act or prompt (Move…, Join…, the `Also deletes` confirm, a phone
  field); never "Keep" as a button.
- **Go there**: puts the player in a room the context already names (a Story row, the map selection), the playtest kept.
  **Walk there**: the player's own move by a way out, so its door can refuse
  (greyed, `the player does not see this way`, by one hidden from them).
  **Start again**: the playtest from its beginning.
  **Go to `<room>`**: the button names the room (Flow, Search).
- **Edit**: opens the definition's own sheet. **File**: its file's generic sheet. **Open source**: opens
  the file in your editor (`/open`), nothing else.
- **unwritten**: a `~` line, or the count of them; never "words still to write", never a shown `~`
  (ruling 9).
- **turned on**: a mechanic a world has not locked yet; a gate reads `needs <what the module brings> in this game`, such as `needs shops in this game`,
  and `. Turn on` where its row turns them on (loka-hcnlh.137); never `in cartridge.json`.
- Counts agree in number (`used in 1 place`, `1 word`, `1 problem`, `1 checkpoint fails`).

## Refusal rows and the last good build (loka-hcnlh.126)

Audit F2.2, F8.2, F8.3, F12.1 (`builder-ux-audit-2026-12-02.md`). Agent-written; the designer
approves the book-ui.md Checks text.

- A Checks refusal row is a sentence that begins with the thing's name, `The world` when no file is at fault; then the field by its caption, then `<words>` (loka-mgcff.10). Two that would read alike: `<name> in <room>`, else `<name> (<key>)`.
- `<words>` are the compiler's words without the schema-path sentence (`The full shape is in
  schemas/…`), the `prologue@0.0.1:` qualifier or a `.json` suffix. `Add it to text.json` therefore
  reads `Add it to text`; the designer may prefer other wording.
- `strip.tsx` `lastGood`: `'Playing the last good build'`, beside Checks while a refusal (not a
  warning) stands.
- Pinned by `checks.test.ts` (a refusal row names the file, field and key) and by
  `mobile/app/tests/build.ts` (a refused value: the real compiler's row and the strip line).

## Reference picks (loka-hcnlh.128), proposed

Audit F6.1. Agent-written and proposed; the designer approves the book-ui.md text.

- Each pick is named by what the player reads: a person's or item's name, a room's title. The key
  is never said: two of one name each say where they are, or their number; a thing with no name, or an
  unwritten title, is named by its key as words (loka-mgcff.18).
- Order: in every reference field (a def sheet's, the World card's, the holder pick), what the
  Book's room holds first (its people and items; a room field: that room), then the rest by name.

## Added

- `kinds.ts`, `contents.tsx`, `search.tsx` (loka-hcnlh.184.10): one name for each kind, wherever Build names one: `person`, `spawn`, `door`, `building`, `transport`, `item`,
  `liquid`, `conversation`, `quest`, `cutscene`, `story point`, `rule`, `behaviour`, `service`, `restock`, `named condition`, `action`, `skill`, `emote`, `status`, `bleed`, `fact`,
  `topic`, `attribute`, `pool`, `text`. Never `npc`, `reaction`, `population`, `barrier`, `replenish` or `resource` to the author. `Search names, words and commands`, `Clear`,
  `Here at the start: <names>.` (another room's page), `Loading…`, `New person`, `New item` (one with no name yet), `Type a name to find N more.`, `Your last change took N s to show.`, `Other name 1` (a list's rows, by their place);
  `Nothing is called “…”.`; the commands' `… the selected room`. Rule: [Book UI, Project](../system/build/README.md).
- `contents.tsx`, `namelist.tsx`, `search.tsx` (loka-mgcff.10): `Story`, `Facts`, `World settings` at the top; beside a kind found by its name, `Project`; `Loading…`; `Actions and spells`; `N more kinds`; `In no area`; `Lately:`; `＋ Add something`, `Recent changes`, `New <kind>`, `Type the … first, then press New ….`;
  a search row's dim word is its kind and place, `Page`, `World settings` (a part of it) or `Not turned on · World settings` (a mechanic); `The words could not be searched: <why>`, `Only the first N of M lines were looked at.` Never a key beside a name. Rule: [Book UI, Project](../system/build/README.md).
- `checks.tsx`, `checksaid.ts` (loka-mgcff.10): `To fix`, `Worth a look`, `Still to write`; `The world`; `Write both, one after another`; `No word of its <field> leads to <thing>, so the player cannot press it.` (`it`, of the line's own thing; loka-mgcff.25) with `Link a word`, then `Press the word that leads to <thing>: …` and `Cancel` (`linkword.tsx`, loka-mgcff.21); `not saved.` (of a line, or of a field left with words it refuses, loka-mgcff.19), `discarded.`, `not confirmed.`; from the reports (loka-mgcff.23) `The player cannot reach <rooms>.`, `The player can never hold enough to pay for <thing>.`, `Some things cost <money>, and nothing gives the player any.`, `The player makes money by selling <item> back to <person>.`, `Nothing ends the story: no rule leads to the ending.`, `The ending cannot be reached: the player never gets to what sets off <rules>.` (loka-325f8), `Nothing says “<first words>”.` (`an unwritten line`). `Open the file in the code editor`, of a file Build has no page for (loka-mgcff.30). What the lint finds (`lintsaid.ts`, loka-y2fui): one sentence each, the thing's name, `: `, what is wrong and what mends it by the field's own caption (`<item>: the player can give it away, and then <quest> can never be finished. Turn on “Cannot be given away”.`), never the linter's file, field or key; `The world could not be looked over for warnings this time.` Rule: [Book UI, Checks](../system/build/README.md).
- `leads.ts` (loka-mgcff.30): `the door from <room> to <room>`, `the lid of <item>`: a door or lid with no name of its own, wherever a list names it.
- `facts.tsx` (loka-mgcff.10): `What the game remembers.`, `Search facts`, `About the player`, `About the world`, `Edit “<fact>”`, `Starts as <yes, no or value>.`, `Set by <names>.`, `Read by <names>.`, `N things`, `Say how many`, `Nothing sets it.`, `Nothing reads it.`,
  `the world settings`, `a theft`, `a death`, `whoever buys the item`, `＋ Add a fact`, `Remove this fact`, `No facts yet.`, `Loading…`, and when it fails `The world could not be read.` (`contents.tsx` `unread`). Never `bool`, `default` or `scope` to the author. Rule: [Book UI, Facts](../system/build/README.md).
- `story.tsx`, `storytray.tsx`, `follow.tsx` (loka-mgcff.10): `Part N. <title>`, `Beat N`, `Edit part N`, `Edit beat N`; `written`, `N lines to write`, `N things to fix`, `cannot be reached`, `nothing linked yet`, `linked, but not in the world: …`; `＋ Add a beat`, `＋ Add a part`, `Add a beat here`, `Number of the new beat. A part’s beats stand in the order of their numbers. Left empty, it is N.`,
  `Link <name>`, `Not in the story yet · N`, `Seeds with no payoff`, `“<seed>”, planted in <beat>, is never paid off.`; `Trace of <name>`, `Consequences of <name>`, `Leads to`, `If it fails, leads to`, `Starts`, `Finishes`, `Reaches`, `Knows`, `May know`, `Not yet`, `Pacing`; `No parts yet. Add a part, then a beat in it, and link the quests and other things that tell it.`, `No story yet.`, `Loading…`. Rule: [Book UI, Story](../system/build/README.md).
- `flow.tsx` (loka-mgcff.10): `Flow of <name>`, `Leads here`, `Unlocks`, `2 steps away`, `Answers`, `N more with nothing after` (`N with nothing after` with none listed above); the filters `Hide story points`, `Hide quests`, `Hide conversations and cutscenes`, `Hide rules and actions`, `Hide facts and topics`, `Hide conditions`, `Only what needs words`, `Only potential problems`. Rule: [Book UI, Flow walk](../system/build/README.md).
- `settings.tsx`, `settingssaid.ts` (loka-mgcff.10): the headings `Beginning`, `Time`, `Weather and seasons`, `Carrying`, `Fights`, `Death`, `Ending` and the pencils `Edit <heading>`, `Edit afterword line N` (loka-325f8), `＋ Another afterword line` (loka-mgcff.35); the sentences, `The player starts in <room> at <h:mm>.`, `Time follows the real clock: N minutes pass in each real one.`,
  `After N minutes away, the player reads what they missed.`, `The weather can be … or ….`, `A year of … lasts N days.`, `The player can carry N kg. Their attributes change how much.`, `With bare hands the player swings twice a round. Each swing hits N% of the time, for N to N damage. Their attributes change how often it hits and how hard.`, `The player can line up 3 moves.` (loka-yv6fu.9), `Moving in a fight costs twice as much.`, `The player wakes in <room> with <n pool>.`, `The player wakes 3 hours after dying: the clock moves on at once.`, `What they leave behind lasts 3 hours, so it is gone when they wake.` (loka-czoln), `The words they read before they wake show for N seconds.` Rule: [Book UI, World settings](../system/build/README.md).
- `cutscene.tsx`, `cutpages.tsx`, `trigger.tsx`, `itemcaptions.ts` `SCENE` (loka-hcnlh.184.12, loka-mgcff.7): `Edit the pages`, `Continue`, `Play again`, `Edit when it plays`, `It plays once, when <moment>. The player cannot skip it.`, `It does not play yet: pick when.`, `When it plays shows once the game has it, or pick when.`, `It is a pattern: what extends it plays once, when <moment>.`, `Then <what follows>.`, `It is drawn as a <look>.`; its kinds `A new game starts`, `They enter a room`, `They enter an
  area`, `A story point is reached`, `A quest ends`, `They do an action`, `They sleep in a paid bed`; `Page N`, `Add a page`, `Add a page after`, `Join with the next`,
  `An empty line starts a new page.`, `Then`, `Look`, `Facts it sets`, `Story point it reaches`, `Ending`. Never `modal`, `trigger`, `narrate`, `await_ack`
  or `on_end` to the author, but under `Advanced`. A sheet's head names its kind as Project does. Rule: [Book UI, a cutscene's own page](../system/build/README.md).
- `rulepage.tsx`, `madepage.tsx` (loka-mgcff.8, .26): the title `When <event>`, or `Every hour`; an event of the author's own is its name with spaces, `When “theft seen” happens`, or `any custom event` (`ruleSaid`, `kernel/ts/play/say.ts`); the pencils `Edit when it happens`, `Edit only if`, `Edit what it does`, `Edit how often`; `As in its pattern.`; `It happens only once.`, `It does not happen
  again for <time>.`, `It happens <time> later.`, `It is for every room of <area>.`, `It is quiet: it tells the player nothing.`, `It follows the pattern <name>.`; `What the pattern asks for`; `<time> of
  game time, about <time> of real time`. Rule: [Book UI, a rule's own page](../system/build/README.md).
- `abilitypage.tsx`, `abilitysaid.ts` (loka-mgcff.8): `Edit what it is`, `Edit the words when it is done`, `Edit the words when it cannot be done`, `Edit the words when the test fails`, `Edit what it asks`;
  `The player says “<word>” at someone there, if <condition>.`, `The player lines it up in a fight, and a round uses it.` (loka-yv6fu.9; `in a fight, if <condition>, and a round uses it`), `It costs <n> <pool>.`, `Its test is <test>.`, `What it does: <steps>.`, `They learn it from <names>.`; `It is a good status. While it
  lasts, <attribute> is <n> higher.`, `it takes <n> HP each time`, `It takes <time> of game time, which passes at once.`, `It gives <items>.`, `It begins`, `While it lasts`, `It ends`, `It comes from <names>.`, `It is cured by <names>.`; `It is listed under <heading>.`; `What it does is the game’s own: <command>.`, a command of a thing of its own as `riding a way to travel`, `getting a service`, `gathering what is there` or `a step of an expedition`. A thing with no name yet: `It has no name yet.`
- `worldpage.tsx`, `worldsaid.ts`, `patterns.tsx`, `area.tsx` (loka-mgcff.9): `Edit the words as they travel`, `Edit what it looks like`, `Edit how it reads otherwise`, `If <condition>:`, `Edit how it begins`,
  `When a hit starts it again`, `Edit what they read when it starts again`, `Edit what it takes`, `Edit how it ends`; `It brings <person>: up to <n> by day and <n> by night, from <hour> to
  <hour>, never more than <n> at once.`, `The player boards it at the <detail> in <room> and goes to <room>.`, `The fare is 1, in <money>, paid to <name>.`, `This is the room it becomes once it is raised.`, `It is counted in <unit>.`, `Only the player can have it. A new hit starts its time again.`, `It comes from a hit by <names>.`; `Is a pattern`, `It is a pattern,
  never in the game itself.`, `Made from it`; `Its rooms are <names>.`. Never `population`, `target`, `structure` or `abstract` to the author. Rule: [Book UI, a spawn's own page](../system/build/README.md).
- `servicepage.tsx`, `servicesaid.ts` (loka-mgcff.23): `Edit the words when it is used`; `The player gets it from <person>, in the same room, for <n> <money>.` (nothing of a price of none; `The price is 1, in <money>.`), `The player gets <what>.`, `It will <step>.`, `It is a right to
  use.`, `It is a trade.`, `It is an order.`, `The player hands over <n> of these: <items>. It is kept in <room>.`, `They get <item> at once.`, `After <time>, <item> is ready to fetch.`, `They can have it only once. After that this is true: <what the fact means>. If that stops being true, they can have it again.`; `It stands between <room> and <room>.`, `It is the lid of <item>.`, `It is on no way and no item yet.`, `It starts <open, closed or locked>.`, `The player locks and unlocks it with
  <item>.`, `The player cannot lock or unlock it: it has no key.`, `The player can open it only if <condition>. If not, they read “<words>”.`, `The player can close it only if <condition>. If not, they read “<words>”.`, and `the game’s own words` where the author wrote none (loka-3vv5d.14; the same on the page of a thing raised); `The player knows it once this is true: <what the fact means>.` `It is used, and no longer listed, once <condition>.` A step at a vault: `hand <n> to <vault>, kept as <account>`, `take <n> back from <vault>, kept as <account>`. Never `provider`, `benefit`,
  `escrow`, `custody`, `barrier` or `entitlement` to the author. Rule: [Book UI, a service's own page](../system/build/README.md).
- `behaviourpage.tsx` (loka-mgcff.23): `It has <n> rules.`, `It has no rule yet, so it does nothing.`, `The holder is each person or item that has it.`, `the holder`, `It asks each holder for <names>.`, `Who has it`, `No person and no
  item has it yet.`; `Edit its rules`, `Edit what it asks for`; under its title, `behaviour`. A rule's pencils as a rule's page has them, its name after them when there are more (`Edit only if, on drop`). Rule: [Book UI, a behaviour's own page](../system/build/README.md).
- `abilitycaptions.ts`, `ability.tsx`, `rules.tsx` (loka-hcnlh.184.13): an action's, a spell's, a skill's and a status's fields. `Kind of action`: `On a thing in a
  room`, `With an item`, `A spell, by its word`, `A move in a fight`; `Spoken word`, `Fact that says it is learned`, `Cost`, `Test`, `What happens` (`When it works`, `When the test fails`),
  `Then`, `What the player reads`, `Makes something`. A skill's `Can be learned if`, `Works only if`, `Level 2: after 5 uses`, `Name of each level`. A status's `Lasts` (`A
  time`, `Until cured`), `Takes effect every`, `Pool it changes`, `Changes attributes`, `Actions it stops`, `Senses`, `Hides them`, `Messages`. The presses `Learn it in the playtest`, `Apply to player`. `New spell` takes `the word that casts it`. Never `outcomes`, `narration`,
  `policy`, `tick_every`, `modifies` or `perception` to the author. Rule: [Book UI, a spell's, a skill's and a status's page](../system/build/README.md).
- `itemcaptions.ts`, `item.tsx`, `parts.ts` (loka-hcnlh.184.11): an item's parts, `Equipment`, `Weapon`, `Food`, `Light`, `Holds liquid`, `Container`, `Readable`,
  `Bandage`, `Taking and giving`, `Sounds and smells`, `Other text`, `Weight and tags`, each with what it holds after a colon (`Light: refills one`, `Other text: 4`, the texts counted; `none` where there is none), and their fields (`Worn on`, `Bonuses while worn`, `Most items`, `Lid`, `Statuses it
  gives`, `Cannot be given away`). A list's own `Add status`, `Add bonus`, `Add immunity`. Never `slot`, `edible`, `vessel`, `fuel`, `affects`,
  `applies` or `barrier` to the author. Rule: [Book UI, an item's parts](../system/build/README.md).
- `behind.tsx`, `here.tsx` (loka-mgcff.4): `Behind this page: 2 rules, 1 detail, 1 other description, 3 not shown now` (`nothing yet`); the pencils `Edit who is here`,
  `Edit the items here`; `Words in the room` (a line that is not on the page now), `Add a line for this room`. Never `ghost`, `variant` or `room line`. Rule: [Book UI, the quiet page](../system/build/README.md).
- `itempage.tsx` `PERSON`, `personsaid.ts` (loka-mgcff.3): the pencil `Edit who they are`; the sentences, `They start in <room>.`, `They are not placed anywhere yet.`, `They come by a spawn.`,
  `They have <N conversations>, <N things to sell> and <N services>.`, `They have the behaviour <name>.` (`behaviours <name> and <name>`), a service's `<name>, for <n> <money>` (`for goods`, `free`), `Their day: <room> from <hour>`, `If <condition>, they are called “<name>”.`, `They have <N> hit points and can fight: …`,
  `and cannot be attacked`, `They have no hit points, so nobody can fight them.`, `They are hostile when <…>`, `one of <N> things is true`, `a longer condition holds`, `friendly when <…>`, `They are wary of the player.`, `They attack when they walk in.`, `They arrest the player and take them to <room>.` Rule: [Book UI, a person reads as who they are](../system/build/README.md).
- `itempage.tsx`, `itemsaid.ts`, `quiet.tsx` (loka-mgcff.2): the pencils `Edit the words`, `Edit what it is`; `＋ Add to it`, `Everything else`; the sentences, `It is the key of …` (`a door`, `a lid`), `It hits …`,
  `Eating it …`, `It burns for <time> when full, and starts full.`, `It refills a light.`, `It stops <bleed> …`, `It holds …`, `It weighs …`, `It has the behaviour <name>.`, `It uses the <skill> skill.`, `The player fights with it.` (`holds it for light`, `wears it on the <part>`), `It starts in <room>`, `<Person> has it at the start.`, `It is not placed anywhere yet`.
  Rule: [Book UI, an item reads as what it is](../system/build/README.md).
- `captions.ts` `PERSON`, `person.tsx`, `schedule.tsx`, `parts.ts` (loka-hcnlh.184.14): a person's parts and fields. `Schedule`: `From 6: <room>`, `Goes to`,
  `Walks to`, `It depends`, `Otherwise`, `A room, with more`, `Add case`, `Words as they leave`. `Combat`: `Hit points` (`Lowest`, `Highest`, `Starts at`, `Regains
  each hour`), `Attack` (`Hit chance (%)`, `Least damage`, `Most damage`, `Attacks per round`, `Damage type`, `Critical hits`), `Resistances`, `Immunities`,
  `Drops`. `Attitude`: `Hostile if`, `Friendly if`, `Words as they attack`, `Attacks when they walk in`, `Words while hostile`, `Arrests instead of attacking`. `Shop`: `Currency`, `Sells and
  buys`, `The player pays`, `The player gets`, `Discount`. Under an offer's `Item`: `Only what this person starts with can be sold. To add an item, open its page, press Everything else, then All settings, and set Where it starts to this person. Or make a new one here.`,
  or `Only what a person starts with can be sold here as stolen.` One typed that is not offered: `This person does not start with “badge”, so it cannot be sold here.`, `Nobody starts with “badge”, so it cannot be sold here as stolen.` or `This shop sells “badge” already.` `Coin and pools: HP and pennies`, `Attitude: wary` (neither hostile nor friendly), `Which services`, `Spawns in <room>`. Never `disposition`, `offers`,
  `daily_schedule` or `cases` to the author. Rule: [Book UI, a person's parts](../system/build/README.md).
- `quest.tsx`, `questpage.tsx`, `questsaid.ts`, `questshown.tsx` (loka-mgcff.6, loka-mgcff.23): a quest's page: `Begins`, `Goal met`, `Then it ends one of N ways`, `Nothing ends it yet.`; the pencils `Edit what it is`,
  `Edit how it begins`, `Edit the goal`, `Edit “<ending>”`; the sentences
  `The journal calls it “<…>”.`, `It can be taken again and again.`, `The player picks “<offer>” with <person>.`, `The player says “<answer>” to <person>.`, `Nothing starts it yet.`, `After <n> real minutes, a hint: “<…>”.`, `Time runs out before the hint shows.`, `Time runs out before the hint after <n>.`, `When <goal>.`, `Time runs out <…> of game time after it starts, about <…> of real time.`,
  `Edit what every ending says`, `Every ending with no words of its own has these.`, `Write words for this one only`, `As it ends, the player reads:`, `Words when it ends this way`, `These words are in this rule: <rule>.`. In `＋ Add to it`: `Offer`, `Rule that starts it`, `Time limit`, `Can be taken again`, `Journal`, `Hint while it runs`, `Hint once the goal is met`. With no real clock: `Hints come after real minutes, so they need a world whose time follows the real clock.` Conditions: `the goal of <quest> is met`; `<quest> is running` (`ended`, `failed`, `given up`), `in <quest>, the goal is met`, turned round `in <quest>, it is not so that the goal is met`: the state's words stand once, in `say_words.ts`, for the page, the sentences and their pickers.
- `questwalk.tsx`, `order.ts` `QUEST`, `rules.tsx` (loka-hcnlh.184.9): its `Walkthrough`: `Start`, `While it runs`,
  `Goal`, `Endings`, `Failure`, `What follows`, `… · the playtest is here`; `In the playtest: not started` (`running`, `the goal is met`,
  `ended`, `failed`, `given up`); `Offered by`, `Words the player presses`, `Who or what offers it` (`A person`, `A thing in a room`); a goal's
  `Something is true`, `Gets an item after it starts`, `A patrol`, `An expedition`; `Time limit`, `Runs out after`, `Ends as`; `New ending`, `Add ending`, `New way to
  fail`, `Add way to fail`; the journal's `While it runs`, `Once the goal is met`, `Once it ends`, `Once it fails`, `Once it is given up`, `Hints …`,
  `Other words while it runs`, `Words for “<ending>”`. Elsewhere `Quests offered`, `Quest: <name>`. Never `objective`, `outcome`, `resolve` or
  `active` to the author. Rule: [Book UI, a quest's own page](../system/build/README.md).
- `homes.tsx`, `about.tsx`, `area.tsx` (loka-hcnlh.184.7): `Rules and actions here`, `Add rule`, `Add action`, `All N`, `Show fewer`;
  a line's `… · in every room of <area>`, `… · from <behaviour>`, `Action:`, `Spawns:`, `Restock:`, `Transport:`, `Detail:`;
  `This rule changes the game and tells the player nothing.` with `Quiet`; `About this room`, `Area: <area>`; an area's
  `Its rooms are …`, `Its people are …`, `Rules`, `It runs in every room of the area.` `Description` stands for `description`
  on a room's page. Rule: [Book UI, a room's own page](../system/build/README.md).
- `here.tsx` (loka-hcnlh.184.4): `Add a person or item`, its `Person` and `Item`, `Close`, `<key> is not in the game yet: see Checks.` `thing.tsx`, `parts.ts`: a part's line is its name and what it holds, `Placement: <where>` (`by its spawns`, `none`),
  `Other names and looks: N`, `Restock: N`, `Rules: N`, `Schedule: N rooms`, `Shop: N items`, `Services: N`, `Combat`; an item's, below. `Written in another file: see All settings.` stands for a part the parent
  writes. Rule: [Book UI, people and things in place](../system/build/README.md).

- `checks.tsx` (loka-hcnlh.178): `<name>: … not saved.` with its act `Discard`, then `discarded.`
  with `Restore`, on the Checks row of a line whose field closed with its typed words unsaved; `<page>: <button> not
  saved.` with `Discard`, on that of what was typed for an Add that made nothing (loka-utsro); `build.ts`
  `badge`: `N not saved`. Rule: [Book UI,
  The strip, Checks](../system/build/README.md).
- `theirs.tsx` (loka-mgcff.32): `Not saved.` under a box left with words it could not save, with `Save` and `Discard`.
  Rule: [Book UI, Changed on disk](../system/build/README.md).
- `form.tsx` `fields`, `mechanics` (loka-hcnlh.157, audit F4.7): `Settings` and `Mechanics`, the two
  headed groups of the root's one `Add…`. Rule:
  [Book UI, The plain form](../system/build/README.md).
- `form.tsx` `item` (loka-hcnlh.158, audit F4.8): `` `Add ${one}` ``, was `Add item`; `<one>` is
  the list's field made singular (`order.ts` `singular`: `steps` → `Add step`, `offers` → `Add
  offer`, `allies` → `Add ally`). A list item's head is its tag, name, title or named definition
  (`narrate`, `wait`, an offer's item key), was its index. Rule: [Book UI, The sentence,
  List items](../system/build/README.md).
- `form.tsx` `shop` (loka-hcnlh.127): `'needs an item this person holds and one resource that never recovers'`,
  the reason Add shop is greyed when the seed could not name the offer's item or the paid resource.
- `value.tsx` `value` (loka-hcnlh.142): `Person, line N` (`npc:`, the Builder's word for an NPC),
  `With, line N` (`with:`, a second speaker; the line's own word), `Then, line N` (`then:`). Not
  `Next scene`: a `then:` names a dialogue (a nested set's has no scene file) or `end`.
- `build.ts` `badge` (loka-hcnlh.147): `` `${m} here` ``, after `N unwritten`, only when M and N
  are both nonzero (`Checks · 41 unwritten · 5 here`); `here` is this page. Rule:
  [Book UI, Checks](../system/build/README.md).
- `sheet.tsx` `back` (loka-hcnlh.184.25): `‹ <where it goes>`, read `Back to <where>`; `Page`, a phone's way back from its last
  sheet. Rule: [Book UI, Page and pane](../system/build/README.md).
- `known.ts` `DOWN` (loka-mgcff.27): `Build’s server has stopped. Start it in a terminal, then try again: bin/author.sh cartridges/<world>`,
  or `bin/author.sh` alone where the server never named a folder. `SILENT` (loka-mgcff.30), where nothing answered, so it may
  be the network: `Build’s server did not answer. If it has stopped, start it in a terminal: bin/author.sh cartridges/<world>`. Rule:
  [Book UI, Text](../system/build/README.md).
- `strip.tsx` `building` (loka-hcnlh.134): `Building…`, the strip's live status from a Build write
  (any but a line's words) until the server's next message; `The page updates when you leave this box` or `Updates paused` wins the text. Rule:
  [Book UI, Build](../system/build/README.md).
- `map.tsx` control names (loka-hcnlh.134): no new words; the controls' existing names (`Level up`,
  `Level down`, `Zoom out`, `Zoom in`, `Fit`) now also show beside them. Rule: [Book UI, Build
  map](../system/build/README.md).
- `Build.tsx` `undo` (loka-hcnlh.132): the strip's chip is `Undo <what>`. `<what>` is the label of
  the button pressed (`Undo Rename`), the field a sheet write changed or removed, by its label (`Undo Shop`), the
  sheet foot's `Delete <key>`, a map gesture's `New room <dir>`, `Join` or `Place`, or `edit` for a
  Book line (`Undo edit`, Recent's word). A write with none of these keeps plain `Undo`.
- `add.tsx` (loka-hcnlh.130): the strip's `Add` and its list, `Room next to this`, `Person here`,
  `Item here`, `Conversation`, `Shop`, `Cutscene`, `Rule`, `More…`; the
  greyed reasons `no room loaded yet` and `open a person first`; the abouts `spoken by <name>` and
  `sold by <name>`. `person.tsx`: `Conversation` and `Shop` among what a person's own page adds; `money name`, `Type the money name first, then press Shop.` Rule:
  [Book UI, The strip, Add](../system/build/README.md).
- `build.ts` `count` (loka-hcnlh.130): the strip's checks chip is `Checks N` (lines not saved, diagnostics,
  unconfirmed and unwritten together), or `Checks` at none; the long `badge` is now the Checks sheet's title.
- `roomedit.tsx` `undone` (loka-mgcff.29): `What was pressed after it was not done. Press it again.`, beside a button pressed while
  the box it left was being saved, that save refused. Rule: [Book UI, A press behind a save](../system/build/README.md).
- `Build.tsx` `held` (loka-hcnlh.130): `The page updates when you leave this box`; `paused` (loka-mgcff.29): `Updates paused`, where
  the command `Pause or resume updates` or another window holds them, a box typed in or not;
  nothing shows at none waiting.
- `worlds.tsx`, `ways.tsx` (loka-mgcff.21): `New world`, `the new world’s name`, `Type the new world’s name first.`; `New room “<name>”`, `That is this room.`, `through <door>` or `a door`
- `play.tsx`, `cheats.tsx`, `reading.tsx` (loka-hcnlh.184.8): the play line `Playtest · H:00 on day N`; `Advance an hour`, `Until <part>`, `minutes to move on`, `Advance`, `Next round`, `Time stands still here until you move it on.`, `No clock`, `This world has no clock, so time does not pass by itself and a fight stands still. Set how time passes in World settings.`,
  `Undo step`; the sections `Checkpoints` (`Play from <name>`, `Set as start`), `Edit state` (`Go to room`, `Set a fact`, `Give the player an
  item`, `Apply a status`, `Set level`), `Game state`, `Last step`. `Balance` and `Worlds` are under World
  settings' `Everything else`. Rule: [Book UI, Playtest](../system/build/README.md).
- `whynot.tsx`, `seeas.tsx` (loka-hcnlh.184.8, .184.23): `Would it happen now?`; `yes`, `no`, `depends on who it is about`; `Now: …`; `Set now`,
  `Advance to H:00`, `Go there`, `What sets it`, `Open`; `N people not here now: …`; `too dark to see`, `here, but not seen`. Rule: [Book UI, Why not](../system/build/README.md).
- Names, not keys or paths (loka-hcnlh.131, audit F3.2, F4.2, F5.4, F11.3, F14.3). A thing's name
  is its written name or room title, else its key as words; never a ref, a path or `~`. Rule: [Book UI,
  Author mode](../system/build/README.md).
  - `mapcontrols.tsx` `titled`: a map box, the bar and an unplaced chip show the room's title, or
    `<key> · unwritten`; `map.tsx` `selected`, `joining`, `moving` take that name
    (`The Gate — selected`).
  - `refs.ts` `nameKind`: `<name> (<kind>)`, a sheet's head and a Referred to by row
    (`Old Bram (npc)`); a file extending it is `<name> (extends)`; a referrer outside any defined
    file is `<key> (<kind>)`.
  - `generic.tsx`, `thing.tsx` sheet titles and the Person/Item summary (`Room · <name>`): the name.
  - `recent.tsx`: a row is `HH:MM · <name>: <what>`; `<what>` is `<fields> changed` (`name, exits
    changed`), `new`, `deleted`, `moved`, `undone`, `changed outside` or `changed`.
    `notUndone`: `<name> changed since; not undone.`
  - `rules.tsx` `in`: an item's location picks `In a room`, `Carried by a person`, `Inside an
    item`, `Copy source only` (were `room`, `npc`, `item`, `template`).
  - `say_words.ts` (loka-hcnlh.184.5): every condition, event and step as a sentence, with the picker's groups; the words
    for a closed list's values too (`sound`: *hear*). A definition with no name reads as its key with spaces.
  - `strip.tsx` keep-my-place (audit F12.3): `Discard the rest` drops the
    refused step and every step after it; the notice's step reads `go to <room>`, `talk to <name>`,
    else the action's words and its targets' names (`take Old Bram`).
- `form.tsx` (loka-hcnlh.133, audit F4.4, F4.5): `Saved`, after a field's name for 2 s once its
  write goes through; a root `name` or `title` field is named `Name` (its hint `Unwritten: Name`).
  The field's accessibility label stays its schema name. Rule: [Book UI, the generic
  sheet](../system/build/README.md).
- A conversation (loka-hcnlh.184.6; `order.ts` `TALK`, `conversation.tsx`, `choices.tsx`), written as a script: `They say`,
  `Answer N` (under `All settings`), `Reply`, `Goes to`, `On a failed test, goes to`, `A new line`, `Back to the answers`, `The end`,
  `Talking to <person>`, `Add conversation`, `Another conversation…`, `Show that line`, `Add answer`, `Remove answer`; `The first that fits is
  used.`, `after “…”`, `opens on the word “…”`, `always opens first`, `nothing opens it`, `unwritten line`. `Ending` is an
  answer's key in a quest's conversation. `talkpage.tsx`, `talksaid.ts` (loka-mgcff.5): the pencils `Edit what the player presses` (its box `Words the player presses`, loka-okt2r), `Edit what they say`, `Edit the answer`, `Edit the reply`, `Edit the reply to a failed test`, `Edit what it does`, `Edit when it opens`; `Show every answer`, `One answer at a time`, `If failed:`;
  the sentences, `Offered only if <…>.`, `It can be picked once.`, `It dims once picked.`, `It hides until the next talk.`, `It tests <…> against <…>.`, `The player pays <…>.`, `They pay the player <…>.`, `The player gives <…>.`, `The player gets <…>.`, `It starts <quest>.`, `What happens: <…>.`, `If passed, <…>.`, `If failed, <…>.`, `It cannot be picked again.`,
  `It reaches <…>.`, `It leads to “<…>”.`, `Then back to the answers.`, `Then the talk ends.`, `It opens when the player talks to them, <whenever they like, only if …>.`, `It settles <quest>.`, `It is a riddle.` In `＋ Add to it`: `Starts a quest`, `Test`, `Only once`, `Dim once picked`, `Hidden until
  the next talk`, `Other replies`, `They give an item`, `The player gives an item`, `They pay the player`, `The player pays`,
  `Open between`, `Reaches a story point`, `They follow the player`, `Patrol`, `Swaps quest items`. Never `choice`, `prompt`,
  `narration` or `then` to the author.
- `refs.ts` `ROOT` (loka-hcnlh.184.26): `World settings` (`cartridge.json`), `Facts`, `Pools`, `Attributes`, `Text`.
- `settings.tsx`, `settingsrows.tsx`, `worldtab.tsx`, `worlds.tsx`, `mechanic.tsx` `HAS` (loka-mgcff.19): the rows of World settings' `Everything else`. Under `The game`: `It is called <title>.`, `Also set: <parts, or “nothing more”>.`,
  `It keeps N facts, N pools, N attributes, N restocks and N ambient lines, and its own words for N lines.`, `It leaves out <mechanics>. Turn one on`, or, of one it has things of, `It has not turned on the pools it keeps.` Under `The rest`: `Time and weather`, `Stats`, `Combat and death`, `Levels`, `Movement`, `Balance`. Under `Worlds`:
  `This is <title>. Open <title> or a sample, or start a blank world, a copy of this one or a copy of another.` Last: `For a programmer: key <key>, version <version>, format <format>, file cartridge.json. Change`. A mechanic is said by what a world has once it is on: `shops`, `fights`, `spawns`, `doors and gates`,
  `light and dark`, `telling like things apart`. Never `module`, `capability` or a module's key to the author. Rule: [Book UI, World settings](../system/build/README.md).
- `fieldrow.tsx`, `rowsaid.ts` (loka-mgcff.19): a row of any other `Everything else` is `<name>: <what it holds>`, never the name alone: the kind picked (`Kind of action: on a thing in a room`), else how many (`Other names: 1`), else the parts it has, `on` for one with none to have, and `none` where it is empty; `Remove <name>` stands last in its card; shut over words that are not saved, `Not saved: “<the words>”`, as a row of World settings; `the given <name>` for what is asked where a behaviour is given. Rule: [Book UI, The quiet page](../system/build/README.md).
- `rules.tsx` `NAMED`, `order.ts` `INNER` (loka-mgcff.19): the kinds a value can be: `Fills the page`, `Plays as the game goes on`; `A status`, `A status, for a time of its own`; `As it is`, `With its own settings`; `Burns while lit`, `Refills another item`; `Empty`, `A liquid`, `A liquid of another world`; `Nothing`, `One thing here`;
  and the fields inside a cost or a condition: `At least`, `At least (% full)`, `They hand over`, `How many`, `Kept in`, `They get`, `Ready after`. A pool or an attribute is its short name, `HP`. Never `null`, `entity`, `custody` or `escrow` to the author. Rule: [Book UI, the generic sheet](../system/build/plain-form.md).
- `onward.tsx`, `checks.tsx` (loka-hcnlh.184.17): `Write all N, one after another`; the bar's `1 of 6`, `Next`, `Done`, `Stop`. A missing line is named by its field's name and its place in
  a list, never by a file's path. Rule: [Book UI, Checks](../system/build/README.md).
- `settings.tsx`, `settingscaptions.ts`, `worldcaptions.ts` (loka-hcnlh.184.19): the settings' parts, `The game`, `Time and weather`, `Stats`, `Combat and death`, `Levels`, `Movement`, and a plain name for
  every field of the settings, of pools and attributes, and of a liquid, a bleed, a transport and a building (`Game seconds in a real second`, `Most the player can carry (grams)`,
  `Room they wake in`, `They wake after`, `Free while their corpse is in`, `Status that mending cures`). An answer that leads someone: `Who`, `For quest`, `What it does`. Never
  `cartridge`, `real_elapsed`, `derived`, `levelling`, `units_per_hour` or `bell_cue` to the author. Rule: [Book UI, World settings](../system/build/README.md).
- `thingcaptions.ts`, `abilitycaptions.ts` `choice`, `rules.tsx` (loka-hcnlh.184.20): a plain name for every field left: an exit's (`Leads to`, `Who can go through`, `Item needed to
  climb`), a thing in a room's (`Can be read`, `Things are gathered here`), a person's, an answer's, a door's, a service's, a restock's, a fact's (`Whose it is`, `Kind of value`), a
  topic's (`Used when`: the condition past which it leaves the list), an emote's and a behaviour's; and each fixed choice in words (`added`, `only these`, `each player`, `yes`). Game time is said in words (`2 days`), never in seconds alone: a caption in the code ends in `(game seconds)` to mark such a field, and the mark is not shown. `Type a time, such as 2 days, 3 hours or 90 minutes.`, `About N minutes of real time.` `captions.test.ts` walks
  the schemas and fails for a field with no name, so an engine change that adds one names it here. A behaviour's rules read `When`, `Only if`,
  `Then`. A conversation's `entry` is `How it opens`; a fact's owner is `each player` or `the whole world`, the two the engine loads. Rule: [Book UI, the generic sheet](../system/build/README.md).
- `held.ts`, `numbers.ts`, `mechanic.tsx`, `person.tsx`, `settings.tsx` (loka-mgcff.15): `Not in the game yet. It still needs: <names>.` over a part that waits for the author, a part headed by what it does by what it is (`Quest`, not `Starts a quest`); beside a dim `Move up`, `Copy` or `Remove`, `Finish or remove the new <row> first.` (or `changed`); `What this was in has changed, so it was not written: <words>.` for a part with no place left; `At least one is needed here.` over the last of a list the thing must have, `At least 2 are needed here.` where it needs more; what a dim Add waits for,
  `needs fights in this game. Turn on`, `needs <setting> first`, `needs a person with Attack first`, `needs hit points, and fights in this game`, `needs Stealing in World settings`, `needs Riding in World settings`, `needs Worn on`, `not for someone who leads a patrol` (Schedule and Combat),
  `needs Holds items`, `needs Bonuses while worn`, `not while an action takes time, or runs the game’s own wait` (How time passes), `not while time passes by itself, nor on an action that gives a status` (Takes), `not while time passes by itself` (a built-in `wait`), `a wait after dying needs How time passes` (`They wake after`, and what removes the clock);
  `Time then passes by itself, and the player can no longer wait.` beside `Fights`, its `Turn on` and `New spawn` where the player has a Wait; why a box takes no such number: `Type a whole number.`, `Type a number.`, `Type a whole hour, such as 20:00.`, `It is N or more.`, `It is N or less.`, `It is more than N.`,
  `It cannot be 0.`, `This number does not fit here.`, `This fact does not take that.`; why it takes no such word (loka-mgcff.25): `Type lowercase letters, digits and _, with a letter first.`, `Type lowercase letters, digits and _.`,
  `Type one word of up to 32 lowercase letters.`, `Type one word of up to 32 letters.`, `Type two numbers with a dot, such as 1.2.`, `Type three numbers with dots, such as 1.4.0.`, `It is N letters or fewer.`, `This does not fit here.`; `Type the name first, in <field>, then press <Add>.`; `Fights` on a person; `Add kill`; `No area` in `Move to area`.
  Never a module's key, `requires`, `min`, `max` or `null` to the author. Rule: [Book UI, The quiet page](../system/build/README.md).

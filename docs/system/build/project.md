# Build: Project, Story, Facts and World settings

- **Project** (`contents.tsx`, `namelist.tsx`, `search.tsx`, `things.ts`; loka-mgcff.10). The strip's `Project` opens
  the panel, or closes it when that is the top sheet. At its top stands one search field, `Search names, words and
  commands`; under it, while nothing is searched for, `Story`, `Facts` and `World settings`, each a press to its page,
  `Lately: ` with the last five things opened, the latest first, then a row for each kind the world has things of, its
  name (`Loading…` until the world is first read; [`kinds.ts`](../../../kernel/ts/play/kinds.ts)) and its count, the
  common ones first, three or more others under one row, `N more kinds`: shut, it fits a screen (loka-mgcff.17). At the
  foot, in sight however long the list, `＋ Add something` and `Recent changes` (the journal): either stands in the place
  of the kinds, and its press again, or making something, brings them back. What is open is kept over a reload.
  - **A kind** opens to the names of its things in the latest story, in name order, one a line, and shuts the one open
    before; more than twenty stand by area, those in none last. The list is one stop of Tab: Up and Down go along it.
    Two of one name have their room, speaker or area beside them, else their place among the alike (`(1 of 2)`); a
    conversation is its first words, a rule its *When*. A press opens the thing's own page, else its `def:<file>` sheet;
    a conversation, its line on its speaker's page. To play from a room is on the Map, on its page and among Search's
    commands, not here.
  - **New.** Under `＋ Add something` stands `New <kind>` for every kind that can be made. It makes the kind's starter
    under a free key, and turns on the modules it needs; a kind whose key is the author's (text, behaviours, a pool, an
    attribute: the last two have no other name) has a field for it once its New is pressed, the cursor in it, and Enter
    or New again makes it; the next New to ask takes an empty one away. What a starter guesses stands open to be picked:
    a new transport opens at where it goes, a new quest at its goal. What is made while the world does not compile is
    listed and has its page like any other (`newborn.ts`). A behaviour is listed before anyone has it. A person, item or
    quest opens its own page, a fact its line on Facts, any other the sheet of the file it wrote (its own, else the one
    it changed).
  - **Search.** Rows are ranked by [`palette.ts`](../../../kernel/ts/play/palette.ts): what is called just that, by name
    or key, then a name or key that starts with it, one that holds it, then a row whose detail does (what it is and
    where). Things come before the story's beats, then the words the player reads (GET `/find`, asked once per typing
    pause and again when the world changes; at most twenty lines, one with a word that starts so first, each with whose
    words they are, and words of no kind (`reason.lux`) with the one thing of that key), then Build's commands. A key, a
    reference or an index file is no words, an unwritten line none, a script's direction (`sets: …`) none, and a thing's
    own name is not listed again as words. What a fact means leads to the fact, which is not listed twice. Each row is
    the name alone, with a dim word beside it for its kind and where it is, never a key. A press opens the thing's page,
    a fact its line on Facts, a line no thing owns its field among the texts, a beat Story; a command runs. Undo is
    offered only while the strip's shows; a room command with no room selected opens the Map to pick one. `Story`,
    `Facts`, `World settings`, `Map` and `Checks` are found too, each a `Page`; so are the parts of World settings, by
    name or by what they set, and each mechanic the world lacks (`Shops`, `Not turned on · World settings`): a press
    opens World settings at that card. `Worlds` is one of them, found by `open` and `copy` too, as another world is
    opened, started or copied there. Each kind Project has a row for is found by that row's name (`Services`, `Project`;
    `kindlist.ts`): a press opens Project with that row open. The row a press leads to comes to the top of what scrolls,
    however long its list, with the cursor on what it opened (`focus.ts` `arrives`). `Clear` empties the field; a
    refused `/find` says so; nothing found, `Nothing is called “…”.` and New for a room, a person and an item.
  - **Keys.** Cmd-K (Ctrl-K) opens Project with the cursor in the field. In it, Up and Down choose a row (the first at
    each new search, shown as the selected act), Enter opens it, Esc clears the search; anywhere else Esc is that
    place's. What refers to one attribute is not shown: all share one page (the old Find's list went with it).
- **Story** (`story.tsx`, `storytray.tsx`; loka-mgcff.10). A page: each part a heading (`Part 1. <title>`), its beats
  under it as a path. A beat is its title (`Beat N` with none), the names of the things linked to it, each a press to
  its page, and its state in words: `written`, `N lines to write`, `N things to fix`, `cannot be reached`, `linked, but
  not in the world: …` or `nothing linked yet`.
  - **A pencil** stands at each part and each beat. A part's opens its title with `Rename` (empty removes the title),
    `Remove` (its beats with it) and, with `Add a beat here`, a box for the new beat's number that says what the number
    does (left empty, the next). A beat's opens its title with `Rename`, `Remove` (no confirm: the Undo chip covers it),
    `Knowledge`, `Link…` (a fold of `Link <name>`) and each thing linked to it, with its own marks and acts: `Go there`
    (the room a placement edge, `.room` or an item's `.location.room`, joins it to; none, no Go there), `Edit`, `File`
    (only where Edit is its own page: its file's generic sheet), `Trace`, `Consequences` and, for one the Flow draws,
    `Flow` (the walk centred on it).
  - **The foot** has `＋ Add a beat` (to the last part, by the outline's highest number + 1) and `＋ Add a part` (an
    untitled part, or with no outline asks /new for the starter; hidden while the last compile refused outline.json).
    `Everything else` holds `Pacing`, the seeds with no payoff and the things not in the story yet, each with its acts
    once pressed.
  - Each edit is one gesture with one Undo. A typed title is kept as a sheet's typed values are until the story shows it
    or its Remove is written; removing a part drops every part's typed title, as each later part takes the number before
    its own.
  - **Trace, Consequences, Knowledge and Pacing** (`follow.tsx`) open as sheets of sentences by name: `Set by <name>`,
    `Nothing reads it.`, `If it fails, leads to <name>`, `Part 1`, `120 words`. A name leads to the thing's page.
  - **No story yet.** Until the world is first read the page says `Loading…`, as Facts and Project do; until a story
    arrives, or while the compile is refused, `No story yet.` (Facts: `No facts yet.`), never a blank page. A world read
    with no parts, whatever quests it has, says that and what to add: `No parts yet. Add a part, …`; over an
    `outline.json` that cannot be read, only why. With a story but no parts it says so over `＋ Add a part`, which writes
    the first.
- **Facts** (`facts.tsx`; loka-mgcff.10, loka-hcnlh.184.45). A page of its own, from Project: `What the game
  remembers.`, `Search facts` (by meaning, key words, and the names of what sets or reads one), then the facts `About
  the player` and `About the world`, a sentence each: what it means (its description, else its key in words), what it is
  before anything sets it (`Starts as no.`), `Set by <names>.` and `Read by <names>.`, each name a press to its page, or
  `Nothing sets it.` and `Nothing reads it.` Three names or more are `N things`, a press that names them. Two things of
  one name are told apart as in Checks. The world settings, a theft, a death and a sale are named where they set or read
  one. Its pencil opens its fields under it (what it means, its kind of value and what it starts as first, `Version`
  last), with `Remove this fact`. Taking out a fact, an attribute, a pool or money, and turning `Whose it is`, `One for
  each person or thing` or `One for each person toward another`, is tried on a copy first: where that would stop a world
  that runs, it writes nothing and says `Still used by …. Change those first.`, or `Something still needs it.` when the
  refusal names nothing (loka-mgcff.25). A fact an area's one file holds has that file's page instead, and one no file
  of this world holds has no pencil. `facts:<fact>` stands that one first, open. The foot has `＋ Add a fact`.
- **World settings** (`settings.tsx`, `settingssaid.ts`, `worldcaptions.ts`; loka-mgcff.10). `cartridge.json`'s page:
  six sections, `Beginning`, `Time`, `Weather and seasons`, `Carrying`, `Fights` and `Death`, each a heading with one
  pencil over sentences of its values (`The player can carry 40 kg.`); A seventh, `Ending`, is there once the world has
  one: the afterword's lines as the player reads them, each with its own pencil, one still to write open in its box.
  Added here, the ending starts with one such line, and one Undo takes back both (loka-325f8). From then its Add offers
  `Another afterword line`, unwritten, one Undo each (loka-mgcff.35). `Their attributes change how much.` stands where
  the attributes change that number and only there (carrying, the chance to hit, the damage). `Fights` or `Death`, added
  here, sets up all the engine asks for it, as `Turn on` beside `Fights` on a person's page does: the settings, their
  lines unwritten, two corpses and the pools. What the world has of them is kept. `Fights` and `New spawn` also start
  the clock (`real_elapsed`, 50 game seconds a second) where the world has none, for no round is due while no time
  passes. Not where an action has a `duration` or is a wait: the compiler refuses the two together, so in Build `How
  time passes` is dim beside such an action, `Takes` is dim beside a clock, and a built-in action takes no `wait` there.
  A clock takes the player's `Wait` away ([mechanics](../mechanics.md)): where the world has one, `Fights`, its `Turn
  on` and `New spawn` say `Time then passes by itself, and the player can no longer wait.` before the press. A wait
  after dying needs the clock: `They wake after` is dim with its reason where the world has none, and so is refused what
  would take the clock from under one (`generic.tsx` `gate`). Added, it starts at three of the world's hours. Where what
  the player leaves behind lasts no longer than that wait, `Death` says it is gone when they wake. A value the file does
  not write is not said, but the one swing a round the engine then gives, which is no press. The pencil opens the
  section's fields under it. Where the world has moves, `Fights` says `The player can line up 3 moves.` (loka-yv6fu.9).
  At the foot `＋ Add to it` lists the fields not written yet, `Moves that may wait at once` among them in a world of
  fights that has none: it starts at 1, open in its sentence. `Everything else` is one sentence a row, the values it
  names pressed to open their card under that row, one card at a time (loka-mgcff.19):
  - **The game.** `It is called <title>.`; `Also set: …` for what no other row says (the opening scene, the chapters),
    each its own value; `It keeps N facts, N pools, N attributes, N restocks and N ambient lines, and its own words for
    N lines.` (`no pools` where the file is there and empty; a restock or an ambient line of an area's one file leads to
    that file), only those there are: `N facts` opens the Facts page, any other its entries in the card, each with its
    fields; `It leaves out <mechanics in words>. Turn one on`, whose card has one press for each mechanic the world
    lacks, said once and in words, never by its module's key. One it already keeps things of is not left out: `It leaves
    out <mechanics>, and has not turned on the pools it keeps. Turn one on`. First those a kind of this world needs, or
    the latest compile's `UNDECLARED_CAPABILITY` names; then the rest, in registry order (loka-hcnlh.154,
    loka-hcnlh.170). Never `dev` (the host's own tooling, loka-hcnlh.65), nor one the kernel has no rules for yet, as it
    would refuse the whole world. A press writes `requires.capabilities` at the module's registry version, one write
    that one Undo takes back; a write sent from an old read is refused, never overwritten.
  - **The rest.** `Time and weather`, `Stats`, `Combat and death`, `Levels`, `Movement` and `Balance`, a value each; a
    part's card has its fields.
  - **Worlds**, below. Last, one dim row, `For a programmer: key …, version …, format …, file cartridge.json. Change`:
    its card has those fields, the mechanics turned on, `text.json`, each area kept in one file, and Delete. Nowhere
    else does a page of World settings show a key or a file, and nowhere else is a link to an area's one file as a file.
    It draws nothing with nothing to do in it: not the one clock there is, nor the pools the player wakes with once
    `Death` says both. A Checks row's field opens its section, or its part. The first field added to `world` makes it,
    the last removed takes it away. Every field of the settings, of a pool, an attribute, a liquid, a bleed, a transport
    and a structure has a plain name (`settings.test.ts` walks the schema for one without).
- **Balance**, a value of World settings' `The rest`: `Run`, which asks the watcher's balancing reports; while they run
  a plain line stands in its place. A failure, and a report older than the cartridge in the Book, each say so in the
  danger tone. Then the reports under `Pools`, `Levels` and `Fights` headings, each table row one line
  ([looks](../../BOOK-UI-COMPONENTS.md#component-catalogue)); a section with nothing to measure says so in one plain
  line.
- **Worlds** ([`GET /world`](../cartridge.md#author-preview)), the last rows but one of World settings: the refusal
  line; while a switch waits, one plain line naming the world opening; then `This is <title>. Open <another> or a
  sample, or start a blank world, a copy of this one or a copy of another.` The present world is plain, the others are
  pressed. `a sample` opens a card of the `*_sampler` worlds, `a copy of another` one of every world but this. Two
  worlds of one title have their folder beside it, `The Mill (the_mill_2)`, and only those. Then a field for the new
  world's name and `New world`; a copy takes its name from the same field. The name is the world's title, any words; its
  folder is made from it (`The Salt Road`: `the_salt_road`, `the_salt_road_2` where that stands). `New world` also ends
  Project's `＋ Add something`, which the search's `New world` opens; there the field stands once it is pressed.

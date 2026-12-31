# Build: the quiet page

- **The quiet page** (loka-mgcff.4; the owner's pick, [the mock-up](../../design/build-quiet.html)). In Build a page
  reads as the player's.
  - **One pencil, one place.** Every line that can be changed has a faint pencil in the page's margin, level with its
    first line, and nothing else has one: the title, the description, each sentence that names people or items, an
    item's or a person's name and words on the game's own page of them, and what Build adds. For the Book's own line the
    pencil is a drawing and the line is the press; for a sentence, whose names play, the pencil is.
  - **Names lead somewhere.** In a sentence that is only read, each thing it names that has a page (a person, an item, a
    room, a quest, a conversation, what starts or ends a quest) is a dotted name, as on the player's page, whose press
    opens it; any other value is plain. The name is a link within its line, so it wraps with the words and Enter opens
    it. Being changed, every value is ruled and opens its picker. A sentence with nothing to change has no pencil
    (loka-99hwt). A value within a list opens the list, at its own row. The words of a rule's `When`, `Only if` and
    `Then` look the same while they are changed.
  - **Keys.** Enter in a one-line box and Escape in an open tray save what is typed, as a press outside does, and leave
    the focus on the line's pencil. Escape shuts the innermost: a picker, then its tray (loka-nj75c). A line opened on
    the page itself does the same: Enter that saves it, or Escape, leaves the focus on the line (loka-mgcff.27). A row
    of `Everything else` or of World settings, which has no pencil, does the same with its value: pressed by a key it
    puts the cursor in its card, and Enter and Escape in the card's box give the focus back to the value, Escape
    shutting the card (loka-mgcff.19).
  - **Where the cursor is** (`CURSOR` in `fieldstyle.ts`; loka-mgcff.26). A text box with the cursor has one thicker
    rule under it in the accent and no frame, pressed or reached by a key. Every other control has the frame when the
    keyboard reaches it, and none after a press.
  - **Things by name.** A box that names a thing shows its name and takes its name or its key; typed, a name comes
    before the key of another; its picks are names, each with where it is only where two share one. Every box is called
    by its caption, never by a key, to who hears it. A person or item with no name yet is titled `New person` or `New
    item`.
  - **Lengths of time** (`lasting.tsx`; loka-jh7pl). A field that holds game seconds shows and takes them in words: `2
    days`, `1 hour 30 minutes`, `3h`, or a bare number of game seconds, by the calendar's own hour and day. Beside it,
    `About 2 minutes of real time.` where the world follows the real clock at a rate of its own (never of a moment,
    `Runs out at`, nor of the wait after dying, which takes no real time). What is no length is not written: it stays in
    the box, which says how to type one.
  - **Reading a file.** A page whose file is still being read says `Loading…`; that of a person or item no longer in the
    game says so, under its key. A list that could not be read at all (Project, Story, Facts, the lines on a page that
    come from the whole world) says the world could not be read, never `Loading…` for good (loka-mgcff.11).
  - **The end of a page.** `＋ Add to it` and `Everything else` open one at a time, and what opens is brought into view,
    never what was pressed out of it. What may be added stands in a tray, as a value's picker does.
  - **Behind this page.** Under the items paragraph, one line says how much the page does not: `Behind this page: 2
    rules, 1 detail, 3 not shown now`, or `nothing yet`; `…` until the map is read. A press opens, in order: `Add a
    person or item`, the ghost lines, the room's other descriptions, what happens here, the day forecast and `About this
    room`. Each room's stays as it was left.
- **One press.** A press that leaves a box and lands on something else does both: the box saves and shuts once the press
  has come up, so nothing moves from under it, and what was pressed opens once the words are saved. Words refused keep
  their box, which says why, and the next press goes on. A press that opens a page or a list, or turns Build off, shuts
  the box as it does so: its words are sent first, and refused ones wait in Checks as not saved (loka-99hwt).
- **What a press writes** (loka-mgcff.15). No press in Build writes what the compiler refuses. A step that sets a fact
  offers, and starts on, none that only the engine sets (`position`, a skill, a rule's once).
  - **Whole at once.** An Add that can stand writes everything it needs in one gesture, one Undo: its field, the modules
    it needs on (`turns.ts`), the pools, the words or the settings beside it. Where the turn-on changes what the game
    plays by (fights), the press waits, dim, with `needs fights in this game. Turn on`.
  - **It asks first.** An Add that needs something only the author can say is drawn on its page at once and held
    (`held.ts`): `Not in the game yet. It still needs: <names>.` stands over its fields, nothing is written, and the
    pick or word that completes it writes it whole. One removed, or left by a reload, was never in the game. What is
    written always comes from the file on the disk, so other presses on the page never carry a held part with them. A
    held part is a new row at its list's end, or a change that is written in its own place. While a list holds one,
    `Move up`, `Copy` and `Remove` on its other rows are dim and say `Finish or remove the new <row> first.` (`changed`
    for a change), and one new row waits at a time; its own `Remove` always works. When an Undo or an edit made
    elsewhere moves the rows, it goes with its own row; when that row is not to be told (gone, or one of two alike), or
    the file was deleted and another has its name, it is written nowhere and its words stay on the page's head: `What
    this was in has changed, so it was not written: <words>.`, until `Remove`, on its own page and in its Fields. A
    thing moved to another area takes along what is held and typed in it. One that waits for something another part of
    the game must have first is dim and says it: `needs a person with Attack first`.
  - **A new thing's name is what the player types.** A thing just made is known to the player by its key alone
    (`item_1`). The first name written on it writes its `keywords` too (a door's and a pattern's as well; a transport
    detail's `aliases`): the name and its last word, lower case, no article, in the same write and Undo
    ([`known_by.ts`](../../../kernel/ts/play/known_by.ts)). A word with a letter a keyword cannot hold (`straße`,
    `keeper’s`) is left out whole, and where none is left the key stays. Words the author gave are never changed, nor
    those of a thing whose name was written already, unless its key is a counted one. `New pool` or `New attribute` in a
    field takes what is typed there as the name.
  - **The last of a list.** Taking out the last of a list that needs one takes out the list; where the thing must have
    the list, it is refused in place: `At least one is needed here.` A list that needs two or more (the cases of a
    schedule's hour, a scene's choices) never goes while something is left in it: `At least 2 are needed here.`
  - **A thing is picked by name** (`refs.ts`, `fits.ts`). Each field that names a thing offers only those the compiler
    takes there, with `New <kind>` where one can be made there. A name of none is refused in its place. A shop's offer
    names what its keeper starts with (`stolen` goods, what anyone starts with) and nothing the shop sells already; when
    that leaves some out, a line under the field says so and how to add one, and `New item` there starts with the
    keeper; one of them typed is refused with why. While the world does not compile, a field leaves out nothing by the
    last build: an offer lists every item the shop does not sell already. An offer priced by how many are left starts
    that list with its own item and price and keeps them first, with a price for each number that can be left
    (`turns.ts` `leading`); its items are offered as an offer's is (loka-mgcff.30).
  - **A number, an hour or a word with a fixed shape** (a key, a spoken keyword, a version, a fact's start) says under
    its box why it does not take what was typed, before anything is sent: `Type a whole number.`, `It is 1 or more.`,
    `Type a whole hour, such as 20:00.` (`20` and `20:00` are the same hour), `Type three numbers with dots, such as
    1.4.0.` Words the player reads may be anything, a cutscene's `Question` among them.
  - The tests `mobile/app/author/adds_*.test.ts` press every Add, `New …` and `Turn on` of every kind of page and
    compile what each wrote; what they cannot apply is listed there by name, with why.
- **The end of these pages.** `＋ Add to it` lists what the file does not have, what needs a module turned on last; what
  is added opens where the page says it. `Everything else` holds only what no line says, then the file and Delete. A
  Checks refusal opens the line it is at. A field opened on a page of sentences shows its name and its box, never the
  schema's paragraph about it, which only the plain form draws. Each field there is a row, `<name>: <what it holds>`,
  the thing by its name, the words as the player reads them, a length in days, hours or minutes (`rowsaid.ts`,
  `fieldrow.tsx`; loka-mgcff.19). What no short words say is said by the kind picked (`Kind of action: on a thing in a
  room`), by how many, or by the parts it has; an empty one says `none`. No row is a name alone. A shut row, in World
  settings too, says what is typed in its card and refused, `Not saved: “…”`. What was started in it and is still held
  says `Not in the game yet.` there. A press on the value opens its field under the row, with `Remove <name>` last in
  that card and nowhere else. What reads as sentences already (conditions, steps), what is still held, and the few that
  are the whole of their page (`FLAT`, `abilitycaptions.ts`: a conversation's answers) stand open. The plain form keeps
  its blocks.
- **Two clocks.** Where the world's time follows the real clock at a rate of its own, every length of time on these
  pages says both: `After 1 hour of game time, about 72 seconds of real time.` (owner 2026-12-25, paraphrased: a status,
  a spell's wait and a rule's delay say it as a quest's limit does). The time an action takes is not waited for: `It
  takes 1 hour of game time, which passes at once.`
- **Text keys.** A name, description or part's words that the file gives as a text key show the key's words from
  `text.json` and are written there, a key it lacks as unwritten; while `text.json` cannot be read they show the key and
  take no writing. No page shows the key, `All settings` neither. Things that share a key share its words. A schema note
  that says no more than its field (`The words for its name.`; under `Name`, `The words for its short description.`) is
  not drawn.
- **A pattern's page** (`patterns.tsx`; loka-mgcff.9). A rule, action, skill, status, spawn, transport, building, liquid
  or bleed that is a pattern reads as its kind's page does, under a line that says it is one and `Made from it`, a line
  each. A sentence whose values it leaves to what is made from it is not said, and a value it asks for reads `the given
  <name>`. `Is a pattern` makes one of any of these from `＋ Add to it`; on a pattern it is under `Everything else`,
  where taking it away puts the thing back in the game. Project does not list patterns: one opens from what is made from
  it.
- **Where each thing lives** ([`home.ts`](../../../kernel/ts/play/home.ts)). Each thing has one home, the one place it
  is changed; anywhere else it is a link. The first row that fits decides:

  | The thing | Its home | |---|---| | Room, person, item | its own page | | Conversation, schedule, shop, fight, drops,
  temper | the person | | Exit, and the barrier on it | the room; a barrier on an item, the item | | Rule | what its *when*
  names: a room, a person (who dies, attacks, is asked), an item, a quest, a cutscene, a barrier, a status, a fact; else
  the home of the action, check or answer it names; else its zone's area; else Project | | Rule that came from a
  behaviour | the behaviour; on the person or item it reads `from <behaviour>` | | Action | the room that lists it, or
  that holds the detail it acts on; else Project (a use names a tag or a liquid, never one item) | | Quest | its own
  page; a line on whoever offers it and in each conversation that starts or ends it | | Cutscene | its own page, with a
  line on what starts it | | Spawn (a population) | the room it calls home; the second room has it under `Referred to
  by` (not one kept in an area's one file) | | Service | the person who does it | | Transport | the room it boards in;
  the other end has it under `Referred to by` (as above) | | Restock (replenish) | the shop, holder or room it fills | |
  Building | Project; a line on each room it may be built from | | Skill, status, bleed, liquid, emote, topic, fact,
  pool, attribute, behaviour, named condition | Project | | Words with a key of their own | the line that shows them | |
  Map places | the Map | | Story parts | Project's Story | | What is true of the whole game | Project's World settings |

- **Open source** (6.5a). At every width, never only when wide, as
  the changed-on-disk notice's `Open source` already is:
  - The Sheet foot's path is a button named by the path; a press asks the owner's editor to
    open that file (`/open`). A refusal shows under it, politely, until the next press: `Not
    opened: <why>`; success says nothing.
  - Alt-click (Option-click) on a Book line, a fine pointer, Build on or off, opens its source
    once (one `/open` per click), with Sheet foot's refusal line on the strip.

# Build: Quests, cutscenes, rules and the rest

- **A quest's own page** (`quest.tsx`, `questpage.tsx`, `questsaid.ts`, `questwalk.tsx`, `questjournal.tsx`,
  `questshown.tsx`; loka-mgcff.6, loka-mgcff.23). Every list, link and `New quests` opens it; its plain form is under
  `All settings`, and one kept in its area's one file has only that. At its head, one line says how it stands in the
  playtest: its state, the time left and, not started, where the person who offers it is, with `Go there`; then a
  sentence for whether it can be taken again, and what the journal calls it while its pencil is open or there is nothing
  else to say. Then a path, read downwards, as a player lives it: `Begins`, `Goal met`, and each ending and failure
  under its own name. A stop has the journal's words there, as the player reads them, and under them a sentence for what
  brings the player to it: the offer, answers, actions, rules and scenes that start or end it, the goal, the time limit,
  and its hints. A stop has one pencil: its words open in their box and its sentence to be changed, each value opening
  its field under it, or leads to the thing that brings it. Words two endings or more share stand once, over them all,
  with a pencil of their own; one such ending alone shows them. An ending's pencil can give it its own. Under the
  journal's words stand those the rules show the player as it ends that way, changed by the same pencil; with none, the
  pencil offers `Words when it ends this way`: a step that shows unwritten words, right after the one that ends the
  quest where a single rule does, else in a new rule that answers the ending. A rule `Add ending` or `Add way to fail`
  makes has that step already. A name they cannot take says why beside its box. Words a rule has from the one it follows
  are read, with no pencil; so are those of a rule kept in an area's one file, with a person or in a behaviour, under
  them `These words are in this rule: <rule>.`, a way to it. Where any words stand the pencil offers none. What the
  quest it extends writes is read there, with no pencil, merged map by map as the compiler does. A swap's goal is the
  swap, and a condition or a walk the goal does not use is said to be unused. At its foot: `Walkthrough`, shut until
  pressed: who or what starts it, what names it `While it runs`, its goal, each ending and failure with what brings it,
  and `What follows`, each line opening its home, the part the playtest stands at marked; past ten lines every other
  part folds to its first. `＋ Add to it`: only what the file can take, each starting as one that compiles, and opened
  under its stop: an offer by the first person on the page's room, else the first its file may name; a limit of whole
  game days, an hour or more of real play where time follows the real clock. Its sentence says a limit in game time and,
  there, in real time, a hint in real minutes, and that a hint comes after time has run out. A hint only in a world
  whose time follows the real clock, as the compiler refuses one elsewhere; a line says so. An ending is typed by name,
  and makes a rule that brings it `Only if the goal of <quest> is met`, read from the quest and never copied (the engine
  refuses one whose goal is not met, with the player's move), when the player enters the page's room (else one of the
  quest's area; one where no such rule waits yet, while one can be spared: the last is kept for the rule that starts it,
  or ends it, while it has none), and opens it to be changed. A rule that starts it and one that ends or fails it never
  begin on the same room: the engine refuses the move that would do both. With no other room, it says to add one; a
  patrol, an expedition and a swap end themselves, so have no such Add. `Everything else`: the words every ending has,
  those for one that fails or is given up, words for an ending nothing brings, the rules that answer it, `All settings`
  and Delete. A quest not in the game yet says so, and that what starts and ends it shows once it is. Whoever offers a
  quest has it under `Quests offered`, a room under `Rules and actions here`, and a conversation that starts or ends one
  has `Quest: <name>` on its open line.
- **A cutscene's own page** (`cutscene.tsx`, `cutsaid.ts`, `cutpages.tsx`; loka-mgcff.7). Its title, and its name in
  Project, is when it plays (`When the player enters <room>`) unless it has a name. First its pages, one at a time as
  the player gets them, each with `Continue`, the last with `Play again`, and a dot for each page, which turns to it; a
  dream's question has its answers as buttons. Turning them writes nothing, leaves the playtest be, and starts again
  once the page is closed. Their pencil opens them all to be written, one under another, each typed in a box and written
  on leaving it; while words are still to write, or not saved, they stand open. `Page N` opens what can be done to it:
  `Add a page after`, `Move up`, `Move down`, `Join with the next` (a `.cut`'s) and `Remove`, one that cannot greyed
  with why; Alt with an arrow moves it. `Add a page` follows the last. The pages are its `.cut`'s, where an empty line
  starts a new page, as a dim line says; or, when its own file has `steps`, the lines among those. With both, which does
  not compile, a line says so and `Keep the .cut file's` drops the `steps`. An act pressed straight from a box waits for
  its words to be written; while a page's words are unwritten (a refused save), every act is refused, saying so, as is
  one on pages that another editor changed. Unsaved words follow their page as others are written, split or moved
  (`cutdrafts.tsx`); a page another editor changed asks which words to keep (Changed on disk), and words whose page
  another editor took away are said under the pages, `Not saved: “…”`, with `Discard`. A dream has exactly three, then
  its question and each answer with what they read then. Under the pages, a sentence with its pencil: `It plays once,
  when <moment>. The player cannot skip it.` (a dream, which they can close, without the last), what follows (`Then
  <fact> becomes <value> and <point> reaches <ending>.`) and how it is drawn, each value opening its picks or its field.
  `Everything else`: its other fields, what it can still be given, Delete, and a folded `Advanced`: its kind (`Fills the
  page` or `Plays as the game goes on`, as picks: a switch writes the whole new branch), its raw `steps` and, when its
  sentence does not own all of it, its raw `on`. A Checks row aimed at one of these opens them. A pattern (abstract), or
  one that extends another, is the same page; one with no pages of its own says they are in the cutscene it extends and
  offers no first page, which would replace them all: its raw `steps` under Advanced can. Its sentence is said with what
  the other wrote, merged map by map as the compiler does; until the game holds it, when it plays is said to show once
  it does. A pattern's sentence says it is one. One kept in its area's one file (`areas/<a>.json`) is still the plain
  form.
- **When a cutscene plays** (`trigger.tsx`). A value in its page's sentence, by name: `a new game starts`, `the player
  enters <room>`, `the player enters the area <area>`, `<point> reaches <ending>` (where one answer alone brings it
  there, `the player says “<answer>”`), `the player does <action>`, `<quest> ends as <ending>`, or, a pattern with none,
  `It does not play yet: pick when.` (loka-hcnlh.136, .153). Pressed, it opens its kinds (`They enter a room` offers
  each room no other cutscene starts on, `They enter an area` each area none of whose rooms one starts on), then the
  room, story point, quest or action as a long-list pick, an area or a bed as picks, and the `Ending` where there is
  one. A quest's is typed and written on leaving the field; a refused one tells why. A switch writes the whole new `on`.
  When it leaves the starter's `<scene>_quest` and nothing else names that quest, a dim note reads `<quest> is now
  unused` (the author may delete it; it is never deleted for them), never `~` (ruling 9). A dream (a presentation_only
  scene on `rest`) reads `the player sleeps at <detail> in <room>`; its one kind is `They sleep in a paid bed`, and its
  value offers each bed whose entitlement a service gives, is a true-or-false player fact, is not the dream's credit and
  is no other dream's bed (loka-hcnlh.153). Any other scene that is not modal draws its raw `on` under Advanced.
- **Rows** ([scene-structure rulings](../../design/scene-structure-rulings.md), [builder mode §4.6,
  §5](../../rnd/in-game-builder-mode-2026-11-19.md)). On a `.scene`'s sheet each line of words is a row. It shows the
  line's words as written (case and quotes kept), indented by its depth. A tap, or Enter on the row, opens its acts
  beneath it; again closes them. A line still unwritten reads `Unwritten` (ruling 9).
- **Acts.** A `.scene` line: `Add after line N` (opens the kinds that line may be followed by), `Move up line N`, `Move
  down line N`, `Remove line N`. An act the shown bytes refuse is greyed with its reason and sends nothing. Each act is
  one `/restructure` and one Undo.
- **A line's value** (loka-hcnlh.142). An open `npc:`, `with:` or `then:` row draws, under its
  acts, one long-list pick (the generic sheet's World block, loka-hcnlh.128) of the keys `/set`
  takes that this file may name ([cartridge, Author preview](../cartridge.md#author-preview)). For
  `npc:` and `with:`, people, named and ordered as that pick names and orders a person. For
  `then:`, the dialogues, each named by its story name, else its key, in name order, then `end`
  last. Captioned `Person, line N`, `With, line N`, `Then, line N` (never
  `Next scene`: a `then:` names a dialogue, a nested set's with no scene file, or `end`). Its
  current value is picked as the long-list pick shows the present one. A pick, or an exact key
  typed and left, is one `/set` and one Undo; a refused `/set` shows as other Build refusals. A
  closed row, or a line with no such value, draws none.
- **Keys** (rulings §5). With focus on a row or its acts, never inside an input: Alt-ArrowUp and
  Alt-ArrowDown move the line (or page), Alt-Enter opens Add (pressed again, Add stays open;
  loka-hcnlh.53). After a move the row keeps focus
  and its acts stay open at its new place; an added row takes focus at its `~` field.
- **A selected act.** Where acts are picks (a trigger's kind, value and outcome; an enum's
  values; a link's target; the parts of World settings), the current one is drawn selected and announced as
  selected; the others stay acts.
- **ScenePage.** In Build a `.cut` page is captioned `page P` and edits through the seam's field;
  each line of a many-line page is its own press, as an in-place field's line, and opens and
  saves only that line. The page stays one key: its unconfirmed mark is on every line, and its
  Checks row opens its first line (loka-hcnlh.51).
- A new cutscene from the starter is a `.cut` (one `~` page) beside its `on`/`control` JSON
  (loka-hcnlh.50). Project's New cutscene sends the room the player stands in, so it plays on
  entering that room; with that room taken by another scene, it starts on its own quest
  (loka-hcnlh.136).
- **A rule's own page** (`rulepage.tsx`, `madepage.tsx`; loka-mgcff.8). Its title is when it happens (`When the player
  enters <room>`), with a pencil of its own; then a path, `Only if` and `Then`. At rest a condition reads a line each, a
  step whose words the player reads as those words, and any other step as a sentence; a person, item, room or quest
  named there leads to its page. A pencil opens the one part it stands at, word by word (*The sentence*); a rule with
  words to write, or that does nothing yet, has its `Then` open. A sentence under the path says how often it happens,
  where that is said (`It happens only once.`, `It is for every room of <area>.`, `It follows the pattern <name>.`). A
  rule that follows a pattern says the pattern's parts with no pencil, `As in its pattern.` until the game holds it. A
  rule in its area's one file is still the plain form.
- **A spell's, an action's, a skill's and a status's own page** (`abilitypage.tsx`, `abilitysaid.ts`, `ability.tsx`;
  loka-mgcff.8). The words the player reads, a line each (as it is done, `When it cannot be done:`, `When the test
  fails:`; what a skill asks), then what it is in sentences whose values open their fields under them, as an item's. A
  status is a path, `It begins`, `While it lasts`, `It ends`, each its words and when that is; one that moves no pool
  never takes effect, so it has no `While it lasts` and those fields are under `Everything else`. One that follows a
  pattern says so, and `As in its pattern.` for what the game does not hold yet. Under the sentences, the `Rules` that
  wait for it (What happens here). What teaches a spell or a skill, and what gives or cures a status, is a sentence too,
  each name a way there; past four, three and `<n> more`, which opens the whole list; with none, a line says so and what
  can. `Learn it in the playtest` and `Apply to player` are recorded steps of the playtest, or a line says the player
  has it already. A skill has no such press: only an answer teaches one. A spell (an action cast by its word) is a kind
  of its own in Project; its `New spell` takes the word, letters alone, and makes the action with the fact that says it
  is learned. Nothing says a word to the player for a spell not yet learned: the game refuses it as any unknown word.
  A [move](../mechanics.md#moves-loka-yv6fu2) says `The player lines it up in a fight, and a round uses it.`, its
  condition between the two, as the game asks it at both; its kind, its strike and whom it falls on are under
  `Everything else` (loka-yv6fu.9).
  The built-in action an action runs is picked from those the game has, and one that needs more than itself (a way to
  travel's, a service's) is offered no other.
- **A spawn's, a transport's, a building's, a liquid's and a bleed's own page** (`worldpage.tsx`, `worldsaid.ts`;
  loka-mgcff.9). The words the player reads there (a spawn's are its person's, whose page changes them; a building's
  other descriptions each under `If <condition>:`), then what it is in sentences whose values open their fields under
  them, as an item's. Each says what the engine does: a spawn fills up to its number by day and by night and none leaves
  at dawn; one with both at 0 comes only by a rule; a free transport names no money, and its page draws no field for who
  is paid until it has a fare, when only who can be paid is offered, and one paid in another money brings it with them,
  on its way back too, in the one press; a building's statuses are the one it has when raised or mended and the one
  mending cures. A bleed is a path, `It begins`, `When a hit starts it again`, `While it lasts`, `It ends`, and a
  sentence says whose hit gives it, each name a way there.
- **A service's, a door's or lid's and a topic's own page** (`servicepage.tsx`, `servicesaid.ts`; loka-mgcff.23). A
  service's words as it is used, then in sentences whose values open their fields under them: who sells it, in the same
  room, and for how much (a price of none is not said; a price of one has a sentence of its own, as a money is named for
  many of it); what the player gets, or the step it takes; what they hand over, where that is kept, and what they get
  for it, at once or after a time (work that hands over no thing says only when it is done); and the fact that says they
  have it, which they can have only once while that is true. That fact, a topic's, and one in any condition or step is
  said by what it means, where it has a meaning with no key in it; a topic's leads to it on the Facts page, which leaves
  out a service's own, as the engine writes it. A door says the rooms it stands between, a lid the item it is on, or a
  line says it is on neither yet; then how it starts, what locks it (with no key, nothing does), what the player must
  meet to open it and to close it, each with the words they read if not, and what they call it. A topic says the fact the player knows it by. Each name is a way to its page.
  A person's services, a way's door, an item's lid and Project lead here.
- **A behaviour's own page** (`behaviourpage.tsx`; loka-mgcff.23). Its head counts the lines still to write, as any
  page's does. How many rules it has, each then under its own name as a rule's page has one: when it happens, only if,
  what it does, each its own pencil, and how often. A value the holder fills reads `the holder` or `the given <name>`,
  and so does a whole condition, event, step or list of steps the holder fills (a group whose list they fill is one
  line, `all of the given <name>`), over which no pick is offered (a condition is still joined, turned round or
  removed); what each holder is asked for is one sentence. `Edit its rules` adds, names and removes them: a new one says
  what it still needs, and nothing is written until it is whole. `Who has it` lists each person and item that has it, a
  way there.
- **A spawn's fields** (`spawn.tsx`, [`spawns.ts`](../../../kernel/ts/play/spawns.ts)), each opened by its value in the
  page's sentences. Each pick offers only what compiles: who has hit points, an attack and is a spawn template placed
  where a way leads out; a room joined to another both ways with no door; a room next to where they come in, each other
  one saying why not (`Not The Cell: there is a door between.`). Picking who brings the rooms along; another room to
  come in at moves the person too, in one gesture, unless another spawn brings them there. A move brings the words a
  pack or one that flees lacks for its new ways, unwritten, and one with a nest keeps to the rooms on its way there. An
  item picked while it stands in a room is taken from there, made a template in the same gesture (one that anything else
  names is not offered); the page says so, and when only this spawn uses the one it has. Fields that would not compile
  together are refused with the rule they break (`Alive by day is at most alive by night`). One that extends another,
  names a thing by its full reference or is kept in its area's one file has plain fields.

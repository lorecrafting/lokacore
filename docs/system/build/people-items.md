# Build: People and items

Every edit here runs, refuses and answers a pending Delete question as *Edits on a room's page*
(*Sheets, pages and the pane*) says.

- **People and things in place** (`here.tsx`, `one.ts`; loka-mgcff.4). In Build each of the page's people and items
  sentences that names something the story defines (another player is not) has a pencil in the margin, `Edit who is
  here` or `Edit the items here`. A press opens, under the sentence, what the room says of each thing it names (`Words
  in the room`, written in place: a line written there is that thing's own from then on), and of several, each one's
  name to press. A thing stands open under the sentence that names it, or over `Behind this page` when the page does not
  name it (just made, or hidden now); a sentence that names one thing opens it at once; a second press or `Close` shuts
  it. A Checks row of a room line opens the sentence it stands under. One thing is open on the page at a time, a side of
  the ways out counted, and it stays open over the reload its own edit brings. It opens as its own page (*A person's or
  item's own page*); its name and `Close` stand only where no sentence names it. A thing an area's one file holds has no
  fields here: its name, and `All settings`, which opens that file. While its words are read again it keeps the room it
  had. What a press opens there, or on a person's or item's sheet, is scrolled into view, just far enough to show its
  end and never so far that what was pressed leaves the top (`arrive.ts`, `GROWS`; loka-mgcff.3); a refusal's own place
  is too (`settle` in refused.tsx; *Edits on a room's page*); a reload scrolls nothing.
- **Add.** Behind the page, `Add a person or item`: `Person`, `Item` and one button per template (abstract person or
  item), named by its key. Each makes a new thing placed in this room, keyed `npc_N`, `item_N` or `<template>_N`, every
  word unwritten, and leaves it open in place. It shuts when nothing of it is left: the make refused, cut or never sent
  (a cut make cannot be told from an unsent one), or a refused place putting it back; a refusal shows with Add's choices
  still there. Once the make answered ok, even with its body lost, it stays; while the world is refused it reads `<key>
  is not in the game yet: see Checks.` A room the author is not standing in has no Add: `Go there` first.
- **Name pencil.** In Build a page title that is exactly one person's or item's name, on a page that is not theirs or
  the room's, is followed by a pencil named `Edit <key>`, which opens its own page. The name is the one the page drew
  those words for (a new thing's unwritten name, a refused compile's old words), else the one name whose file words they
  are; two things drawn in the same words get none. A room's own title never takes one, both unwritten included.
- **A person reads as who they are** (`itempage.tsx`, `personsaid.ts`; loka-mgcff.3), as an item does: where they start,
  then a sentence for each part: `They have 1 conversation, 2 things to sell and 3 services.` `They have the behaviour
  walks out.` (each their file lists, or the pattern they follow where it lists none; its name opens its page, but one
  two areas each have) `Their day: The Mill from 6:00 and The Loft or The Hall from 20:00.` `They have 5 hit points and
  can fight: they hit 60% of the time and do 1 to 2 damage.` `They are hostile when …`, `They attack when they walk
  in.`, `They arrest the player and take them to The Cell.` An hour that depends names each room it may send them to,
  the usual one first. Another name says when: `If it is night, they are called “a hooded man”.` A condition is said
  when it is one line, counted when it is one plain list (`2 things are true`, `one of 3 things is true`), else `a
  longer condition holds`: a group in a group and a `not` over one have no true count. One who can never be fought says
  so (`They have 20 hit points and cannot be attacked.`), as does one with an attack and no hit points. What other files
  hold (a shop's wares, services, the spawn that brings them) is a value whose press opens that part under `Everything
  else`; a second press shuts it; their conversations open a page of their own. `＋ Add to it` holds `Conversation` and,
  for each they lack, `Schedule` (one hour, where they start; greyed with no room), `Combat` (hit points) and `Attitude`
  (the first two greyed for someone who leads a patrol), each opening its part, none for one that extends another; then
  `Add rule`, and `Shop` where they keep none.
- **A person's parts** (`person.tsx`, `captions.ts`). Every field of theirs that a part holds is named in plain words,
  on their page, their All settings sheet and in every Add. `Combat: 8 hit points, 1 to 3 damage`: hit points, attack,
  resistances, immunities and drops, an Add for each they lack, and `Simulate fights`; in a world with no combat it says
  to set that up first. `Attitude: can be hostile or friendly` (`wary` where neither) is a part of its own; `Coin and
  pools` names the pools. A hostile person with an attack is given `Words as they attack`, unwritten, in the same write,
  as the compile asks for it; unwritten, it goes with either. `Add case` stands a case to fill in before the last.
  `Shop` heads each ware `<item>: the player pays 4, gets 1`, and ends with what restocks it. `Services` is a line for
  each, `<name>, for 3 pennies` (at no price `for goods` where goods are handed over, else `free`; `<name>: the price is
  1, in pennies`), opening its fields. An open part's required numbers stand side by side. *Why not* adds, for one where
  their schedule sent them, `by their schedule from 6:00`.
- **An item reads as what it is** (`itempage.tsx`, `itemsaid.ts`, the shared parts in `quiet.tsx`; loka-mgcff.2). Its
  page is its description, then a sentence for each thing it is (`Eating it restores 5 MV.` `It weighs 200 g.` `It has
  the behaviour hums.`, its pattern's too) and where it starts. A key says first what it is the key of, each a way to
  its page: `It is the key of the oak door and a lid.` (`a door` or `a lid`: one with no name.) Two folds stand at its
  foot, as on every page of Build, shut until pressed: `＋ Add to it` and `Everything else` (a line for each of its
  parts, `All settings`, Delete). A pencil in the margin, always there and faint, stands beside the words and beside the
  sentences. The words' pencil turns them into the `Name` and `Description` fields, which stand open by themselves while
  either is unwritten. The sentences' pencil marks each value its own file writes; a press on one opens its field below,
  one at a time. What a parent gives it is said and not marked, but for where it starts: a press there gives it a place
  of its own. The page is the same in the pane, open in the room, and at the end of the game's own page of the item
  while playing, which already says its words and what the player can do. A write there reloads the game back to that
  page, once; `Leave`, a start over or a jump opens on the room.
- **An item's parts** (`item.tsx`, `parts.ts`, `captions.ts`). Every field an item can have is in one part, named in
  plain words. A line stands for each thing the item is, with what counts most: `Equipment: held to fight`, `Weapon: 1
  to 3 damage`, `Container: 1 item at most`. The last two, `Other text: 4` (its line in the room, the words typed for
  it, other names: how many are written) and `Weight and tags: 300 g, 2 tags`, are on every item's page, `none` where
  there is none. A part with nothing to count says which of its fields it has (`Food: statuses it gives`). `＋ Add to it`
  holds what it is not yet: first what can be added now, then, dim, what waits, with why (`Weapon`: `add Equipment
  first, worn on “wield”`; a module that is off, `Turn on`). A pick writes something that compiles and is fit to play,
  and opens that part. A new weapon hits a little harder than the player's own blow and at least 75% of the time; it and
  a bandage need the skill most others in the world do, else (a weapon) one an ancestry is born with, else the first;
  with none, `make a skill first`. A food restores 10 `mv` where standing restores it, else gives a status that does no
  harm, else cures one that does (harm: marked bad; or, unmarked, it frightens, stops the player acting or sensing, or
  lowers a pool, an attribute or a resistance). A person's new attack hits half the time for 1 to 2. A part with nothing
  to start from opens for the author to choose, and writes nothing until they do. The lines read the item's own file, so
  one that does not compile yet keeps them. An open part has an Add for each field it lacks, none before the field it
  goes with (`identified if` needs a bonus, a lid a container).
- **A person's or item's own page** (`thing.tsx`). A sheet titled by the name, else the key (loka-hcnlh.131): the same
  page as in place. Under `Everything else`, a line for each part, one open at a time, kept over a reload. Opened at a
  part, it is scrolled to that part once, and the page behind stands still. An open part shows its fields, unfolded but
  for a list's entries, and `Remove <part>` last where one field makes it. A part its file leaves to a parent says so.
  Where it starts is a value of its sentence (`Placement`), its parent's place when only the parent gives one. A person
  has a `Room` field; an item has `Room`, `Person` and `Item`, which pick the holder's kind, then a field named by that
  kind. The field shows the current holder while its kind is the current one, else empty. It is a long-list pick (*World
  block*; loka-hcnlh.128) of the keys of that kind this file may name, an item never offered as its own holder; there is
  no Move button: a pick, or an exact key typed and left, moves the thing at once, one write one Undo takes back.
  Emptied and left, the field shows the current holder again and writes nothing; a key no definition of that kind holds
  is refused at the field without a write; the sheet stays on the thing after the move. A thing a spawn places says `by
  its spawns`, with no field; a person, that they have no schedule, with a line to each spawn. Room-line words a write
  sets or changes (a `room_line`, or a `room_line_variants` entry's `description`; not a text key, not a bare `~`) that
  do not link the thing itself (`[words]`, or `[words](<its key>)`) are refused without a write, `needs a link to
  itself: put the words that name it in [brackets]` (the compiler would only warn, TOUCH_LINK_MISSING; loka-hcnlh.138).
  One its own file places also offers `Remove placement` (6.3a; removes where it starts). Last under `Everything else`:
  `All settings` (its `def:` sheet) and the Delete foot.

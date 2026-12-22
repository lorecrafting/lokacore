# Build: taste audit and three directions (2026-12-22)

Would a person with good taste enjoy using Build, and what would make it feel designed? (loka-hcnlh.182.)
Walked at 390x844 with touch and at 1440x900 on a small test world. What Build can and cannot do is in the
[2026-12-21 audit](builder-ux-audit-2026-12-21.md); its open rows (loka-hcnlh.174, .175, .176, .91) are not
repeated here. Nothing on this page is decided: the owner picks.

**The pictures:** [today and the three directions, side by side](builder-taste-audit-2026-12-22.html), phone and
desktop, at five moments. One file, no outside requests: open it in a browser.

## Verdict

**The idea is right and should stay: the author writes the Book inside the Book.** Words are edited where the
player reads them, and the best screens (Talk, the desktop Map) feel made for a writer.

**Its second half does not follow the idea.** Everything that is not words lives on a sheet, and the sheet is a
form: it repeats the page it covers, then lists every other act in one long column, all in the same red small
capitals. A better dress fixes the red and the crowding. It does not fix the form. So the answer is not
"right structure, wrong dress": the structure is right for words and wrong for a thing's parts.

## What already works, and stays in every direction

- Tap a line on the page and write. No sheet, no box, the Book's own type.
- A dashed line with a faded name where words are still missing. It shows what to write and where it will stand.
- Talk: each choice is a card on the page, opened in place. It is the model for direction A.
- Checks: press a missing line, land in its field, press Back, and you are in Checks again.
- The desktop Map: rooms with their names, and it can be read as a place.
- Words, not icons. Build has three marks (`✎`, `＋`, arrows) and needs no more.
- Undo for every change, so no "are you sure?" boxes.

## Faults, ranked by what they cost the author

| # | Where | What is wrong | Why it costs | Fix |
|---|---|---|---|---|
| 1 | Room sheet, phone | 759 px of rows in a 291 px window, over a page whose lower half is empty (nothing drawn from about y 370 to 730). It starts by repeating the room's name and description, the description cut to one line | The author leaves the page to edit the page, then scrolls 2.6 screens to find a door. This is where Build feels like a form | Parts belong on the page, or on a full page of their own (A, B). Dress alone cannot fix it |
| 2 | Room page | The ways out are not on it, only a mark on the small map. A room's shape, the first thing an author decides, is a list in a sheet | Building a place means reading `east → room_2` and imagining it | Draw the ways out as sides of the room, with room names |
| 3 | Everywhere | One style for every act: red small capitals. `Delete`, `Fields`, `Join west`, `Close` and a tab look alike. The World tab is the worst: 18 engine words in it, wrapped wherever the line ends | Nothing says what matters, so every screen must be read in full | Three weights (below), in every direction |
| 4 | Desktop | The page moves sideways whenever something opens: its text starts at x 360, then 120 with a sheet, 552 with the Notebook, 24 with the Map, 408 (and 480 px wide, not 720) with both | The author loses the line they were reading, many times an hour | The page has one place on a wide screen; other things open beside it |
| 5 | Notebook, Find | The index lists files (`npcs/person_1.json`), and Find answers with a file, a line number and raw JSON. The desktop palette finds the same person by name, but no phone screen offers it | On the phone there is no way to find a person by name | One index of names; the palette's search behind it on both widths |
| 6 | Finding one's way | Six ways to reach a thing (page, pencil, Notebook, Map, Checks, palette), each opening a different kind of surface: a page, a half sheet, a column, a dock. The Notebook has two rows of tabs, and Checks and Map sit beside it, not in it | The author has to remember how to get somewhere, not where it is | Few places with fixed names, always in the same spot |
| 7 | Strip, phone | When `Undo` appears the strip takes a second row. The page drops 52 px, the half sheet's top 26 px | The next tap lands on the wrong line, straight after an edit | `Undo` has a fixed place on one row |
| 8 | After adding | Adding an item in one run took about 8 s to settle, the whole page blank for about 3 s of it (development server, busy Mac). Then the page reads `name and a person are here.`, which looks like a sentence the player will see | Making something should be the best moment in the tool; here it is an empty screen, then an odd sentence | Keep the old page until the new one is ready (engineering work, not a restyle); open the new line for writing in place |
| 9 | Room sheet, sides | `＋ west ＋ up ＋ down`, then a field for a typed room key, then `Join west Join up Join down`: three rows for one question, "what is on this side?" | Six words that differ only in the last one, wrapped wherever the row ends | One place per side: empty, or a room. Tap an empty side: new room, or an existing one |
| 10 | Checks | The thing's name and its missing lines are the same size and colour, 44 px apart. On the desktop they stand alone in a tall empty column | Eleven equal red lines instead of "three things, eleven lines" | The thing is a heading; its lines stand under it, set in |
| 11 | Person sheet | The holder picker shows all six rooms with their keys, the chosen one a solid red block, the heaviest mark on the screen | The loudest thing is the one least often changed | Say it as a line, `Stands in Room name`; the list opens on a tap |
| 12 | Names | Where a thing has no name yet, its key is shown: `south → room_5`, `npc_1 (npc)`, `Undo` rows such as `00:15 · npc_1: new`. The phone Map cuts names that would fit (`Sixt…`) | A key is a file's name, not a place the author remembers | Say `a room without a name`, dim; let the Map use its space |
| 13 | Notebook, Tools | A second row of tabs under the first, so two red blocks at once; a form of keys and values (`room key`, `fact key`); `prose 755 + 6 = 761 ms`, touching the screen's edge | An engineer's panel in an author's notebook | Keep, folded away under one plain word |

## Everything the brief asked to judge

| Aspect | Today |
|---|---|
| Hierarchy | Poor. One style (3); a sheet's title is as small as its buttons |
| Grouping | Poor on sheets: sides, people, area, fields, delete follow each other with no break. Good in Contents (five plain groups) |
| Rhythm and spacing | Poor. 44 px targets are right, but the text in them floats: every row has the same gap, so nothing belongs to anything. Label spacing is loka-hcnlh.176 |
| Type roles | The page: excellent. Sheets use two of the Book's roles where they need four (title, body, note, act) |
| Colour as meaning | Poor. Red is "press", "chosen", "tab" and "file path" |
| Density | Phone too dense in sheets, empty on the page. Desktop the reverse |
| Words | Better since the last audits; engine words left are loka-hcnlh.176 |
| At night | Holds up: the paper follows the game's hour, all is readable, and the faults are the same. The amber of unwritten lines is even louder than the red |
| Icons | Right: words. Do not bring the old panel's icons back |
| Motion and feedback | The sheet's short slide is right. The jumps (4, 7) and the blank page (8) are not motion, they are loss of place |
| Empty states | Good on the page and in Checks. Poor in the palette: before typing it lists `New actions, New areas, New attributes…` by alphabet, not what was last open |
| Finding one's way | Poor (5, 6). Back is good from Checks. From a person just added it goes to `Add`, not to the page |
| Beside the Book | The strip is quiet and clear. Sheets share the Book's paper, so a form looks as if the game showed it; in A the author's marks get one hand of their own |

## In every direction: the dress (2 slices)

1. **Three weights of act.** *Main*: one per screen, red small capitals with a rule under it. *Plain*: ink, body
   type, no capitals. *Rare* (`Delete`, `Remove`, source path): small and dim, last, apart. The chosen tab is ink
   with a rule under it; the others dim. No red blocks.
2. **Groups, titles, one-row strip.** A sheet's title in the Book's section title. A space and a thin rule
   between groups, none inside them. `Undo` in a fixed place.

Done alone, this answers faults 3, 7, 10 and 11, and softens 9. It leaves 1, 2, 4, 5 and 6: Build would look
designed and still work like a form.

## Direction A: the open page (recommended)

**In Build, the page shows its own parts, and each part opens under its own line.** What Talk does today, for
the whole room.

- **Moving about.** One row, always the same: `Page`, `Map`, `Index`, `Checks 3`, and `Undo` at the right end.
  On the phone each is a full screen, never half of one. `Page` is home and keeps its place.
- **The page.** The room as the player reads it. Under it, in one author's hand (small, dim, a thin dashed rule
  at the left, as Build marks its lines today): a dashed line to add someone or something; the ways out as a small
  cross with the names of the rooms, an empty side dashed; last and dim, `About this room` (area, what points here,
  delete, source). The page's own lines (*A person is here.*) are the list of who is here; it is not said twice. The
  cross stands where the [small map](../system/book-ui.md#minimap-map-and-presentation-controls) stands, only while
  Build is on, and keeps its gesture: drag from the centre to walk. An open side also says `Go there`.
- **Editing.** Tap a side: it opens under the cross, with its door, lock, one-way, remove. Tap an empty side:
  a new room, or pick one by name. Tap a person: their name, their words, where they stand, conversation, shop.
  What is open is said in sentences with the changeable words underlined, not in fields. One thing is
  open at a time; opening another closes it.
- **Checks.** A missing line opens the page at that line, with `1 of 6 · Next` above the keyboard to go through them
  one after another. On the desktop the list stays in the pane.
- **Index.** One list of names under one search field: places, people and things, talk, rules, the world. It
  replaces Contents, Story, Find and Recent, and is the palette on the phone. `New…` stands at the end of each group.
- **What has no line in the Book** (a rule, a quest, a resource, a cutscene's order) opens from the Index as a full
  page on the phone and in the side pane on the desktop. It keeps today's sheet, dressed and at full height, not a
  new screen: this part of Build stays closest to a form.
- **Desktop.** The page stands at the left and never moves. One pane at its right: Map, Index or Checks.
- **Replaces:** the Room, Person and Item sheets; the strip's order and `Add`; the pencil on the title; the
  Notebook column beside a docked sheet; the small map at the foot of the page, in Build only.
  Rulings: R&D design §1 ("everything a thing owns lives on its sheet",
  "nothing on the page is a chip"), §9 decision 4 (hidden data in the sheet's head), and the wide layout half of
  §10 ruling 7; in [book-ui.md, Author mode](../system/book-ui.md#author-mode-dev-only) the bullets Add, Two
  layouts, Wide layout, Title pencil, Room sheet, Room sheet edits, Add here, Name pencil, Person and Item sheets.
- **Cost: 8 slices.** The dress (2); ways out on the page; people and things open in place; `About this room` and
  the Room sheet's end; Index; Checks; the desktop's two halves. After each one Build still works, and the owner
  can stop after any.
- **Risk.** The page shows more than the player sees. The author's hand and one tap on `Build` answer that: off,
  the page is the player's. A busy room gets long; that is why only one part is open at a time.

## Direction B: the back of the leaf

**Every thing is a page with two sides: the front is what the player reads, the back is how it works.**

- **Moving about.** `Turn` flips the page. The Notebook becomes the Book's own end matter: contents, index, the
  map as an endpaper, and errata (Checks).
- **The back.** Written as sentences with the changeable words marked: *East leads to* Room name, *through a
  locked door. The key is* Item name. The index keeps its order while the author types; what does not match fades.
- **Phone:** one full page at a time. **Desktop:** a two-page spread, front left, back right.
- **Replaces:** all sheets and the notebook. Rulings: R&D design §1 (three layers) whole, §9 decision 3 (the
  notebook is builder chrome), §10 ruling 7; the bullets Sheets, Sheet head, Sheet foot, Two layouts, Wide layout,
  Contents, Tools.
- **Cost: 11 slices.** The dress (2); the turn and its history; backs for room, way out, person, item, rule and
  quest (6); end matter; the spread.
- **Risk.** The most beautiful and the least direct: a door is always a turn away from the words about it. Every
  kind of thing needs its sentences, and those read badly for a rule with many steps.

## Direction C: the map is the desk

**The author stands over the world, not in it: the map is home, and a chosen place opens beside it.**

- **Moving about.** The map is always on screen. Tap a room: its page. Tap an empty side: a new room. Drag between
  rooms: a way. People and things are small names in their room;
  the count of missing lines stands on it.
- **Phone:** map above, page below, the line between them dragged. **Desktop:** map left, page right.
- **Replaces:** the page as Build's home. Rulings: R&D design §1's first layer ("words live where the player reads
  them") as the starting point, §10 ruling 7; the bullets Two layouts, Wide layout, Title pencil, Room sheet, and
  the strip's order.
- **Cost: 9 slices.** The dress (2); a phone map worth using all day (2); people and things on it; the split; ways
  edited on the map; index over the map; Checks shown on the map. Rules and quests keep today's sheets, as in A.
- **Risk.** Best for laying out a world, worst for writing it. On the phone the keyboard leaves room for the map
  or the page, not both, and the Book becomes a preview.

## Nothing is lost

| Today | A | B | C |
|---|---|---|---|
| Door, Lock, One-way, Remove | under the side, on the page | a sentence on the room's back | on the way, on the map |
| `＋` a side, Join | tap the empty side: new, or pick by name | a sentence, *North leads nowhere yet* | tap or drag on the map |
| Move to area, Delete, Referred to by, source | `About this room` | foot of the back | the room's page, last |
| Fields | `All fields`, last in the open part | last on the back | the room's page, last |
| Conversation, Shop | under the person | the person's back | the person's page |
| Cutscene, rule, quest, resource | Index, then a full page or the pane | a page of their own | Index, over the map |
| Add, and Contents' `New` | the dashed line on the page; `New…` in each group of the Index | *no one else* on a room's back; `New…` in the index | tap the room or an empty side; `New…` in the Index |
| Story (parts, beats, unplaced beats, Facts, Pacing), Flow | Index, a group of its own; Flow at the head of a quest or scene | contents | Index, a group of its own |
| Rooms not yet on the map | the Map, along its foot, as now | the endpaper, along its foot | the map, along its foot |
| World (`cartridge.json`, the parts of the game to turn on, All modules) | Index, last group | end matter | Index, last group |
| Tools (Play, State, Why, Step, Numbers, Worlds, Hold, checkpoints) | Index, last group, folded | end matter, last | Index, last group, folded |
| Recent | Index, before a search | contents, *lately* | Index, before a search |
| Checks, Undo | the row | errata; Undo on every page | marks on the map, and the row |
| Cmd-K, Cmd-Z, Cmd-E | same keys; Cmd-K puts the cursor in Index | same keys | same keys |

## Recommendation

**A.** It carries Build's own best idea to the rest of the tool instead of adding a second one. It answers all of
the first seven faults, uses the half of the phone's page that is empty today, and is the only direction that can
be stopped halfway with a better tool in hand. B is worth keeping in mind for one thing, its sentences: `Stands in
Room name` is better than a field called `holder`, and A should borrow them.

If nothing else is wanted now, take the dress and the ways out on the page (3 slices): the most change for the least work.

## Quick wins, good in every direction

All in `mobile/app/author/build/`. None is an open row of the earlier audits.

| Where | Change |
|---|---|
| `strip.tsx:27` | No wrap: `Undo` in a fixed place at the right end |
| `sheet.tsx:48` | The chosen tab or pick: ink and a rule under it, not a red block |
| `sheet.tsx:211`, `:246` | The sheet's and column's title in the section title role, not the button's |
| `sheet.tsx:125` | The source path dim, not red |
| `contents.tsx:163` | A row says the thing's name: `fileName` (`refs.ts:55`), as Checks already does, not the file |
| `contents.tsx:28` | `Go to` with the room's name, not its key |
| `checks.tsx:102` | The thing's name as an ink heading, its missing lines set in under it |
| `roomedit.tsx:186`, `roomfields.tsx:45` | The free sides under one label, `Free sides`, in the order of a compass, each word once |

Fault 8's blank page is not a quick win: it needs a look at why the page is redrawn.

## Not looked at

- A real iPhone with its keyboard up (loka-hcnlh.19, .62 wait for the owner). The keyboard in the drawings has a
  phone's usual height; today's screens were taken in a browser, without one.
- The dawn and dusk papers, and a large world: everything was seen with six rooms. A's cross and C's map need
  a look with long room names and a busy room before they are built.
- Slice counts are the designer's estimate, not a plan checked by a developer.

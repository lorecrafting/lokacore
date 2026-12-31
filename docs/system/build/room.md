# Build: a room

- **Title.** In Build a press on a page's own title, the room's or that of a person or an item, writes it in place, in
  its own lettering; unwritten, it shows `Unwritten name`. While a talk waits, the title is its speaker's and takes the
  talk's own line instead.
- **The ways out** (`ways.tsx`). In Build the footer's small map, its drag and its tap unchanged, stands in a cross
  without its two hairlines: at each side the name of the room the exit leads to (two lines at most) over its door by
  name (`through the oak door`), `a door` for one unnamed, or `one way`, or the bare direction, dim and dashed. One side
  opens at a time, under the cross; a second press or `Close` shuts it, and it stays open over the reload its own edit
  brings. A way says where it leads, through which door, and whether there is a way back, and with a door on it, dim,
  `Go there passes the door, locked or not.` Then `Walk there`, on the Book's page only (the player's own move, the
  footer's: a shut door opens with its key or refuses in the Book's own words, on the page; greyed, `the player does not
  see this way`, while a way is hidden from them), `Go there` (the player is put in that room with all they hold, a
  recorded step; where the game refuses that, as in a fight, a cutscene or a rest, they stay and the news line says why:
  `Start again`, in the playtest, is its own press), `Door` and `Lock` (a new closed or locked barrier on both faces,
  under a generated `barrier_N` key; Lock also makes its key, an item `barrier_N_key`, every word unwritten, in
  whichever of the two rooms the player reaches without passing it, since a lock no reachable key opens stops the world;
  Lock is refused, nothing changed, where that cannot be told because the world does not run, and Door and Lock both on
  a way the game keeps open: a hidden one, or, while the world runs, one a spawn walks or a dive goes by, each with that
  reason beside the button), `One-way` (drops the way back) and `Remove` (both ways); Door and Lock are greyed with the
  reason (`one-way: no way back`) where there is no way back. With a door on it, its name (`The oak door`, or `A door`;
  its barrier's page) and `Remove` stand in place of the four. An empty side offers `New room` (keyed `room_N`, in this
  room's area, linked both ways, every word unwritten; not toward a cell another room holds on the map), the room the
  map has on that cell, and a field that finds a room by its title or key, five at most, each joined both ways by a
  press; one whose own side back is taken is greyed, with where that side leads. The field has the cursor as the side
  opens (not on a phone, whose keyboard would cover the cross), and Enter in it does what is offered where that is one
  thing (loka-mgcff.24); Escape shuts the side, as `Close` does, and leaves the focus on it. It names a room as well as
  finding one, so typing in it holds compiles. While a name no room has stands in the field, `New room “<name>”` is
  offered in place of `New room`: it makes the room called that, keyed by the name or `<key>_2` where that stands, as
  one Undo, and opens its page. A refusal shows there as in the sheet. A room the last `/story` does not know keeps the
  plain footer.
- **A room's own page** (`room.tsx`, `about.tsx`). Titled by the room's title, or its key while that is unwritten
  (wherever Build names a room; ruling 9), never `~`. From the top: the refusal line; its description as the player
  reads it, whose pencil opens its file's `Name` and `Description` (open while one is unwritten; no pencil for a room an
  area's one file holds; loka-vssri); its ways out, as the cross; who and what starts there, each name a way to its
  page; what happens here; then `＋ Add to it` (`Person`, `Item`, `Add rule`, `Add action`, made there) and `Everything
  else`, as every page ends; the room the player is in has the latter as `About this room`. It holds: `Area: <area>`,
  opening the area's page; an `Area` field holding the room's area and `Move to area`, a pick by name (`No area` is the
  root); the fields used rarely (its other descriptions, darkness, sound, tags and the like); `All settings`, its `def:`
  sheet; and the foot, `Referred to by` and `Delete <name>`. In Build the room page itself has the last two parts behind
  its one line (The quiet page). Another room's own page opens from the Map's `Edit`, a list, a search or a link.
- **What happens here** (`homes.tsx`). Every rule, action, spawns, restock and transport has one home, the server's
  answer (`homes` in `/story`, by *Where each thing lives*), and is listed there only. Under `Rules and actions here`, a
  line each: the rules of this room and of its doors, each called by its *when* (`When the player enters The Hall`,
  `Every hour`; two with the same *when* add what each does first), as its own page's title is, and a cutscene with no
  name by when it plays, a story point by the answer that brings it there (`When the player says “Burn it”`); the rules
  every room of the area runs, dim, `… · in every room of <area>`; then `Action:`, `Spawns:`, `Restock:`, `Transport:`
  and `Detail:` lines. More than five fold under `All N`. A line opens the one file its thing is written in; one a
  behaviour brought is dim and ends `· from <behaviour>`. `Add rule` makes a rule that waits for someone to enter this
  room (an action's own `Add` makes one that waits for that action, but not on a pattern or a built-in command) and `Add
  action` an action here, both in the room's area, unwritten, and open it. Any other thing's own page, and a door's,
  status's or fact's `def:` sheet, lists its own rules the same way under `Rules`, and what restocks it: under `Restock`
  on its own page, as `Restock:` lines there on a sheet. A rule that changes the game and tells the player nothing says
  so on its sheet, with `Quiet`, which marks it as meant.
- **Ghost lines** (Build only, Build's exception to the [room page anatomy](../book-ui.md#room-page-anatomy)). Behind
  the page, each person, item, detail action or way into a dialogue that this room holds and the page does not show is
  one line: `<words> · <reason>`, the reason `hidden until …`, `not here now`, `too dark to see` or `here, but not seen`
  for who is in the room as the game stands, or `not offered now`. Each is cut to one line, the words giving way before
  the reason; a link in the words shows as its own word. Two or more people who are not here are one line, `N people not
  here now: <names>`, which opens to each one's line (owner, 2026-12-22, paraphrased,
  [record](../../decisions/owner-decision-build-redesign-answers-2026-12-22.md); it replaces the 2026-11-23 ruling that
  every ghost line be visible); one alone, and one a condition hides, keeps a line. Unwritten words read as the thing's
  key and field (`npc_1 short`), never `~` (ruling 9). A press on the words opens its sheet (its person's, item's or
  room's, else its definition file's); words with no sheet are not pressable and their label does not say edit. A press
  on the reason opens *Why not*. Ghost lines are never in the log or the save, and leaving Build removes them.
- **Why not** (`whynot.tsx`, judged by `kernel/ts/play/now.ts` on the game the page runs, no server). Under the
  ghost's line, on a reason's press; and in every form, `Would it happen now?` under a condition, shut until pressed
  and absent where the playtest does not run that definition yet. It answers whether the **compiled** condition holds
  *now*, its named conditions and patterns filled in: one line for each of its lines, `yes: …`, `no: …`, or `depends on
  who it is about: …` where no target or event is chosen yet, then `Now: …`, what is so, where the line has not
  said it. At the top level each no and what it heads stand first. Only a no that keeps the whole from holding is in the
  danger tone and has a way on: not one in a group that holds without it, nor one under a `not` round a group, where a
  yes would be the wrong way.
  - `Set now` gives the playtest what the line asks, a recorded step as every cheat is, which `Undo step` takes back: a
    fact kept once for the player or the world, a level, an item, a status on the player. `Advance to H:00` for hours,
    `Go there` for a person who is elsewhere. A refusal is said on the refusal line.
  - Where no cheat can: `What sets it`, the fact's Trace; `Open`, the quest's file. Neither: no press (the sky, visits,
    a pool, a door).
  - A person or item on a ghost line first says where it is: `in <room>`, `<name> has it`, `the player has it`, `dead`,
    or `not in the world now`, with `Go there`.
- **Room lines** ([owner, 2026-12-24](../../decisions/owner-decision-room-lines-2026-12-24.md)). A line of one's own is
  a line of the page, with its own pencil, written where it stands. One that is not on the page (blank, or its thing
  gathered now) stands under the sentence that names the thing once that sentence's pencil is pressed (*People and
  things in place*), and reads as Build's other unwritten lines (never `~`). A person away from where they start, with
  no line for this room, has `Add a line for this room` there instead: it adds a blank one, written where it then
  stands. A blank one is not in Checks. The rest of a person who stands on a line is at the end of their own page: a
  line for each part, then `Add…`.
- **Other descriptions** (loka-hcnlh.184.34). Behind the page. Two or more not in force are one line, `N other
  descriptions`, which opens to each one's; one alone is drawn at once. Each has its words, cut to one line, whose press
  opens the room's own page; under them its reason, `only when: …` (the condition in [the sentence](sentence.md)'s
  words), never cut, whose press opens *Why not*; and `Preview as` beside them.
- **Preview as…** A press redraws the room's words with that variant's
  words, writing nothing, and the strip shows a chip, `Previewing: <reason> · Exit`, whose press
  ends it. A same-room act does not end it, nor do the clock's pulses. Any write, a hear (a live
  message), the Build toggle, a tap on a line, a new room, new words in force or a new game end
  it. A tap on a line while Preview as is on only ends it, so the true words show before any field
  opens. It never writes to the save.
- **Day forecast** (`day.tsx`, [`day.ts`](../../../kernel/ts/play/day.ts)). One line under what happens here, shut until
  pressed, in the room the player is in: the hours of the next day when something they see or hear changes, headed `If
  nothing is changed and the player waits here.` Pressing an hour advances the playtest to it. An hour holds who comes
  in and who leaves, and for where (`Tam: leaves for The Mill`; several of a spawn once, with how many), the sky, the
  room's words when they change, and what the player is told; a person's line opens their page. It also says when a door
  or the season changes, when a sound starts, and who is there but can no longer be seen. With no clock (`time_policy`)
  an hour is only words. The engine plays the day an hour at a time on a world of its own, so chance falls as it would
  in this playtest, which is not touched. It stops, saying so, at a fight, when the player is taken elsewhere, or when
  they cannot wait. It is played when opened, and again once the game moves on.
- **An area's page** (`area.tsx`; loka-mgcff.9). Under its name, `area`. A sentence each for its rooms, people, items
  and quests (`Its rooms are <names>.`), every name a way there; past four, three and `<n> more`, which opens the whole
  list. Then its rules, a line each (one of every room listed once). Its `Add rule` makes a rule that every room of the
  area runs.

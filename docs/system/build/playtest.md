# Build: Playtest and Flow walk

- **Playtest** (`play.tsx`, `cheats.tsx`). While Build is on, the news line begins with the play line, `Playtest · 19:00
  on day 2` (`Playtest` in a world with no calendar); a press opens the playtest's page, and another shuts it. On a
  phone it is a touch target tall, so a page there starts that much lower. While a fight is on, `Next round` stands
  beside the play line and goes on by the time of one round; in a world with no clock (`time_policy`) `No clock` stands
  there and opens the page, which says that time does not pass by itself, with the way to World settings, and its acts
  that move time on are greyed. From the top: the refusal line; `It is 19:00 on day 2, dusk.`; `Time stands still here
  until you move it on.`; `Advance an hour` and `Until <part>` for each part of the day the calendar names, to its next
  start; a field (60 by default) with `minutes to move on` beside it and `Advance`; `Undo step`, which plays the game
  again up to the step before the last, greyed with none. Then sections, each shut until pressed and drawn only while
  open; last, the last compile's timing: `<kind> <compile> + <publish> [+ <load>] = <total> ms`, marked over budget by
  colour and by its spoken name (`Last edit timing, within|over <budget> ms`), none on a Book opened with no compile
  since. With no game or no state yet, the readers show one plain line saying so.
  - **Checkpoints.** A name field and `Save checkpoint`, which saves this play's steps under the name; it is greyed
    until the name is valid and there is a step. An invalid name shows the name rule as a plain line under it. While any
    checkpoint fails, the row ends `N checkpoints fail` (`1 checkpoint fails`). One row per saved checkpoint, listed
    when the section first opens and after a save: `Play from <name>`, `Set as start` (selected for the pinned one) and
    its verdict. Play from replaces this play with the checkpoint's steps; a refused read or a file with no steps
    changes nothing and says so on the refusal line. Set as start marks the checkpoint a fresh Book (no steps yet)
    replays once on load; pressing the pinned one unpins it. Each request names this page's world, so
    none is saved into, or read from, a world switched to since. With none saved, one plain line says how to make one, never
    a blank.
  - **Edit state.** `Go to room`, `Set a fact`, `Give the player an item` and `Apply a status` each search by name or
    key as it is typed and show up to six matches, or `No match`; a press on one sends it, and Enter the first. A fact
    then asks for a value its type takes: `yes` and `no`, its words, or a whole number. In a world with levelling, a
    level, an attribute key and points, and `Set level`, greyed until filled. Advance and each of these is one recorded
    step; a refusal says why on the refusal line, and an accepted one clears it (never repeating an older stop note).
  - **Game state**: the game as the view shows it now, each a heading over its lines: the room, people, held things,
    pools (`<name> <current>/<maximum> <the band's words>`, `HP 20/20 in good health`), statuses, the clock, a pending
    choice's prompt over its options; then `Search quests and facts`, the quests (`<name>: <state>`, the state as the
    quest's page says it) and the facts (`<what it means, else its key in words>: <value>`, still found by its key;
    `unset` when it has none; what play set first, a value still at its default dim and marked so), each folded past
    five; a quest opens its file or Flow, a fact what sets and reads it. A heading with nothing under it shows `none`,
    never a bare heading, and what has no words yet reads `Unwritten`.
  - **Last step**: what the last step did. Before the first step one plain line says to take one; past 400 steps one
    plain line says Step is off and to jump to a checkpoint, with no ask. Otherwise a heading `Step N` (with the step's
    command and outcome once told), the time the ask took (marked slow past 2 s, never hidden), then three headed lists,
    each with its count: the facts it changed (`<name>: <from> → <to>`, named as in Game state), the quests it changed
    (`<name>: <state>`, and of one that ended the ending's name: `The raider's bounty: failed, done`; a press opens its
    page), and every rule whose trigger matched, those that ran first, folded past five as Game state's lists: named as
    its page's title names it, never by its ref, a button opening that page when the last story names its file, then
    `Ran.` (`Ran 2 times.`) or, in the danger tone, `Not run:` and why in its page's words: `only if` the first
    condition that did not hold, or how often it may (`it happens only once.`). Where one of several ways was wanted,
    `Not run: its condition does not hold.`; with no condition that failed (it waits, say), `Not run.` An empty list
    shows `none`; the quests and rules show `Loading…` until the answer comes, then `none` and `none matched`. It asks
    once per step; a step taken with the Project panel shut still pairs with the state before it. A refused ask says why
    in the danger tone.
- **Flow walk** ([builder mode decision 9 as amended](../../rnd/in-game-builder-mode-2026-11-19.md)). `flow:<ref>`, one
  sheet titled `Flow of <name>`. In order: the walk's trail, when it has more than one step (its names joined ` › `,
  under the header); a `Filters…` fold (expanded while open), followed while shut by each filter that is on, so a filter
  hiding nodes always shows and one press turns it off; open, every Flow filter as a toggle, on marked selected. A
  filter hides its lane's nodes from every band, never the centre. The filters on are kept from walk to walk until the
  Book reloads. Then `Leads here` (the nodes with an edge into the centre), the centre, `Unlocks` (the nodes it leads
  to); a band with no nodes is not drawn. For a fact the bands are its thread, as Trace's: `Set by`, then `Read by`. A
  band's node is its name with its kind dim beside it, never a key, a press re-centres the walk on it, with `Edit` when
  /story named its file. The centre has, for a conversation, its `Answers` in the player's words, each with what it
  leads to, and `N more with nothing after` (`N with nothing after` when none leads on); it offers `Edit`, each person
  and item an edge joins it to (opening their own sheets) and `Go to <room>` for each room. A press on a node already on
  the trail cuts the trail back to it (never a loop). Re-centring keeps the walk one sheet: the stack neither grows nor
  reorders, and the body starts at its top. Back steps back one trail step; on the first it closes it. Beside the page
  (Page and pane) the walk adds two hops: `2 steps away` above `Leads here` (what leads to those nodes) and below
  `Unlocks` (what those nodes lead to), each node a band node, the filters applied; the phone draws none. With no story
  the sheet says Nothing here.

# Build: the plain form

`def:<file>` (`generic.tsx`; [builder mode §6.4](../../rnd/in-game-builder-mode-2026-11-19.md)): any source file's
fields, drawn from its kind's schema. It stands behind `All settings` on a page of its own, and is all there is for an
area kept in one file. A restock, an emote, a pool and an attribute are cards in World settings, and `Text` stands in
its `For a programmer` row. Every write runs and refuses as edits on a room's page do; it is sent with the file as the
sheet read it, so a file changed since is refused, never overwritten.

- **Sheet.** Titled by the name of what the file defines, else the file's key (loka-hcnlh.131;
  its path is among what is rare at its end). Its root
  fields, each a block indented one step deeper than the field holding it. Open blocks and `Add…`
  lists, typed values not yet written and the field with the cursor come back after the reload a
  write causes (on web, for the browser session).
- **A block** shows the field's name, then its value. Every field of every kind has a plain name, never its schema's
  ([builder words](../../design/builder-words.md); `captions.test.ts` walks the schemas for one without,
  loka-hcnlh.184.20), and so does each fixed choice, each kind a value can be (`A liquid`, `Empty`) and each amount in a
  cost or a condition. An author's own key stays as they wrote it, but a pool or an attribute reads by the short name
  the Book prints (`HP`), and typing finds it in capitals or not (loka-mgcff.19). A schema's note in the file's own
  words is not drawn. A root `name` or `title` field is named `Name` (loka-hcnlh.133, audit F4.4). A field that holds
  fields (an object or a list) is folded: its name is a button that opens or closes it, closed at first. A field the
  schema does not require, and every list item, has `Remove`, which deletes it. A condition goes with the words of its refusal (`Words when they
  cannot`), which do not compile alone: one write, so one `Undo` brings both back. An optional constant (a flag such as
  `hidden`) is a switch instead: `On` writes it, `Off` deletes it, and the one that holds is picked; a required constant
  shows its value as plain text.
- **Objects.** The fields present in the order an author uses them (loka-hcnlh.133, audit F4.4): `name` or `title`,
  `description`, the other words (`room_line`, `keywords`, `words`, `dark_description`, each `*_variants`), the
  placement (`room`, `location`, `exits`), the rest, then the fields `Add…`'s Mechanics may offer, written or not; each
  group in the file's order. Only a definition's own fields move: an author-keyed map's keys (a `resource_starts` named
  `name`) keep the file's order. Then `Add…` while the schema has fields the file lacks (loka-hcnlh.157, audit F4.7); it
  opens or closes one list of their names, a field the schema requires named `<name> (required)`. At the root the list
  has two groups, each under its heading and drawn only when it has a name: `Settings`, then `Mechanics`; a nested
  `Add…` lists its fields with no heading. A pick, of either group, closes the list. A name whose first write would be
  refused before it is sent is greyed and disabled, with why (for example a capability `cartridge.json` lacks: `needs X
  in cartridge.json`); turning a capability on is Mechanics', root fields only. A pick writes that field's least valid
  value (a definition's own starter value where it has one); a field with none shows empty and is written when it is
  first entered. A number's least valid value is 0 when its range holds 0, else the bound nearest 0. A map ends with a
  `Key` field and `Add`, which adds an entry under that key; an empty key or one already present adds nothing.
- **Lists.** Each item, with `Remove`, then `Move up` (every item but the first) and `Copy`
  (a duplicate after it); a file that is itself a list has neither, and a shop's offers have no
  `Copy`, as a shop sells a thing once. Last, `Add item` appends a
  least valid item.
- **Picks.** An enum or a boolean is one button per option, a union one button per branch (named by its title, a `$ref`
  by its definition's; else its value of the key that is a distinct constant in every branch; else its one required key;
  else its type, when the branches differ only by type; else its own constant; a name two branches share, or none, is
  `option n`; an item's location `in` branches read `In a room`, `Carried by a person`, `Inside an item`, `Copy source
  only`, loka-hcnlh.131, audit F5.4), the present one picked (for a union whose branches carry a constant `type` or
  `in`, the branch its value names); a press writes it, and a union then shows the picked branch's own fields. A union
  offers only the branches the compiler takes in the file's kind, plus the one present; a switch is one write that sets
  the new tag and keeps the fields the two branches share. Conditions, events and steps are sentences (*The sentence*),
  not Picks. A union that only constrains (a missing or second subject) draws nothing; the compiler reports it.
- **Paragraphs.** A description's, a speech's and a longer text's box, and any whose words hold a break, keeps them, as
  a conversation's words do.
- **Typed fields** (a string, a number, a text's words, a definition's key) show the present value on a ruled line and
  write when they lose focus, only when changed; a number field that does not read as a number writes nothing and says
  why (*What a press writes*). One holding `~` opens empty with the hint `Unwritten: <field>`, never `~` (ruling 9);
  typing replaces it, and leaving it empty keeps `~`. Each fits the sheet's width, however deep its block; a name's box
  grows with its words. A write that goes through shows `Saved` after its block's name for 2 s, across the reload it
  causes; a refused one does not (audit F4.5). Focusing a number field selects its whole value, so typing replaces it,
  unless it holds a draft brought back by a reload (audit F4.6).
- **Mechanics** (root fields only, `Add…`'s second group). The fields that are mechanics are never under Settings; they
  are under Mechanics, except `abstract` (a template's mark, a Settings pick). An abstract definition (a template, which
  the compile never validates: cartridge.md `abstract`) of a kind with one shape (an npc, item, room and so on) draws
  the fields it has by its kind's schema, none required, and offers every field of its kind as a Settings pick, with no
  Mechanics group, as its children inherit its fields; Add…'s gate still applies to each pick (loka-hcnlh.168). An
  abstract scene, its kind a union of shapes (modal or presentation), still draws the bare sheet: its fields unschemaed
  and no Add…. First the absent mechanics this cartridge allows for the kind, a pick written as a Settings pick; then
  the absent ones it refuses, greyed, each with why: `needs X in cartridge.json` (several joined by ` + `) or `needs
  another field first`. A greyed row whose only lack is capabilities in the registry is pressable: it writes them on in
  `cartridge.json` (`requires.capabilities`, each at its registry version) and then the field, one gesture that one Undo
  takes back and a refusal undoes whole; it asks no confirm and, like a pick, closes the list. Its reason reads as an
  action. Any other greyed row is disabled, its reason greyed with it. A turned-on field with no least value shows
  empty, as an `Add…` pick's does, and stays shown through the page's reload after the write (on web, for the browser
  session) until it is written or removed. `Remove` on a mechanic takes only its field off; the capability stays on.
  `Remove` on a field shown empty and never written hides it, writing nothing.
- **Combat and Schedule blocks** (root fields only, chosen by the field's registry
  row). On a person's sheet `hp`, `attack` and `daily_schedule`, and on an item's sheet `weapon`,
  are each drawn by a block; every other field is drawn as above.
  - **Combat.** The field's block as above; `hp` has nothing more. Under a present `attack` or `weapon`, folded or open,
    `Simulate fights` asks the fight report: for an attack the person's own rows and those of the spawns that make them,
    for a weapon every target's (the weapon in the player's hand). While it runs, `Simulating…` stands in for the button
    and the last answer is gone. The answer is, per target, its name, its verdict, then its no-build table: a header
    row, then one row per level, each row one line of its cells joined by ` · `. Or one line saying why there are none:
    the report's own reason, `It has no attack, or no life at the start, and no spawn makes it.`, `Nobody in this world
    can be fought.`, or the request's error. The answer stays until the next write anywhere; an answer that arrives
    after a newer run or write is dropped. The table never scrolls sideways or clips: a row wider than the sheet wraps,
    so its cells are read in the header's order.
  - **Schedule.** The day's hours in hour order, each one line, folded: `From 13: Low Wardle Green, if warden knows is
    yes; otherwise: The Toll Gate`. Pressed, it opens to its number on a short ruled line with `Remove`, then where it
    sends them: `Goes to` or `Walks to` a room, picked as any room is, or `It depends`, a list of cases, each headed by
    its room and condition, the last a plain room for when none holds (`Otherwise`). The number moves the hour when it
    loses focus, only when changed, to a whole number below the cartridge's hours per day (24 when it names none) that
    is not already an hour; it stays open where it went. A refused move shows its reason as any refused write does (`an
    hour is a whole number`, `an hour is below N`, `already N`), writes nothing and keeps the typed value, so leaving
    the field again refuses again. Last, `Add hour` writes the first free hour, open, sending the person to the room in
    their own file; with no room there, or every hour taken, it is a disabled greyed row with `place the NPC in a room
    first, or the day is full`. Under it, that they stay where they are between these hours.
- **World block** ([`world_card.ts`](../../../kernel/ts/play/world_card.ts)). In
  `resources.json` and `attributes.json`, a root entry's `Add` writes the World card's new entry
  for that key instead of the least value. Elsewhere, a field that names a resource or an
  attribute gets one pick per key of the read root file under its typed field, the present one
  picked; a press writes it. A typed value naming no key is refused without a write
  (`no <kind> <key>`). While that root file is unread the field is free text.
  - **Long-list pick** (loka-hcnlh.66; its keys from [`world_card.ts`](../../../kernel/ts/play/world_card.ts)). A field
    naming a room, an item, a person or a transport (`pickable` in `world_card.ts`; in a list such as `rooms` or
    `allies`, each item's field) offers the keys the latest good compile holds of that kind that this file may name: any
    room, and no other area's item, person or transport (`reachable`). An exit's `to` names a room. With none known (no
    compile yet) the field is free text and refuses nothing. Whatever the count, such a field refuses at the field,
    never at the sheet's top; only its picks differ. Pick order (loka-hcnlh.128): first what the room the player stands
    in holds (a person or item field: its people and items; a room field: that room), then the rest by name or title.
    Each pick is named by the thing's name or the room's title, with where it is, or its number, only where another has
    the same (loka-mgcff.18); a thing with no name, or an unwritten title, is named by its key as words. Untouched, the
    row under the field holds the first six picks in that order (the present one, if among them, picked), then `Type a
    name to find N more.` when there are more. From the first keystroke until a write, or until the field loses focus
    holding its present key, the row under the field holds, first, while the typed text is not empty and no key or name
    equals it, the refusal `no <kind> <text>` (`npc` for a person); then the matches by key or name, case ignored: those
    equal to the text, then those starting with it, then the others containing it, each group in the list's order, at
    most six; then, when more match, one plain line `Type a name to find N more.`, N the matches not shown. An emptied
    field matches every key.
  - A match press writes that key at once, one write that one Undo takes back: the field shows
    it and the row goes. Leaving the field writes the key the typed text is, or is the name of; any
    other text sends nothing and stays in the field with its refusal, so leaving again refuses
    again, until the next keystroke or a match press. A match pressed after typing (the press
    that takes the focus from the field) writes only that key: the typed text is not sent
    first, even when it is a key itself (`room_1`, then a press on `room_12`), and no refusal
    for it shows.
  - Focusing a long-list field scrolls it to the top of the body, so on a phone the field, the refusal
    and the first matches sit above the keyboard. Each match is named as above. The
    refusal is read (politely) when the field loses focus holding that text, never per
    keystroke.
  - Open items: nothing marks a picker `stale` while the last compile is refused (its keys are the last good compile's).
    A refusal at a sheet's top scrolls away with the body on any long sheet (a sheet-wide question; the long-list pick
    refuses at the field). A typed name two things share, or share but for case, is refused: a pick, or the name with
    what tells it apart, says which.

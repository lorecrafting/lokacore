# Build: Sheets, pages and the pane

- **Sheets.** A sheet has its title, a header that takes focus whenever a new sheet comes on top (but a `＋`'s new room,
  whose `name` field takes it: *The map*, and a new rule, whose words do), over a body that scrolls from its start. Over
  the title stands the one way back, `‹ <title of the sheet under it>` (a place, by its tab's name), read `Back to
  <title>`; a phone's last sheet goes back to `Page`. Sheets stack, at most four. A sheet opened from another as its
  child goes on top of it: All settings over a room's, person's or item's own page, a dialogue over its Person, a part,
  list item or mechanic sheet over its owner, a row of Project, the Map or Checks over that sheet. A jump to another
  definition (a `Referred to by` row) replaces the top sheet instead. Opening a fifth replaces the top one; opening or
  jumping to one already in the stack pops back to it, closing the sheets above it (but a place's tab: *Page and pane*),
  so no sheet shows twice. Back goes to the parent, closing only the top one, and shows the parent scrolled where it was
  left (a Flow walk first steps back along its trail, and Back names that step: *Flow walk*). On every sheet, the first
  too (loka-mgcff.27), `Close`, at the header's right, closes every sheet, back to the page. Closing the last, by
  either, returns focus to what opened the first, or beside the page, when that is no longer drawn, to the tab of the
  place left showing. The stack and each sheet's scroll survive a reload, an emptied stack staying empty; leaving Build
  closes every sheet. Beside the page, `Close` leaves the place that stands there. `Go to <room>` opens no sheet: it
  starts play in the room.
- **Sheet head** (loka-hcnlh.71, .184.2). Under a sheet's title, one read-only line, which stays with the title while
  the page scrolls: the kind of thing its definition is, then `N unwritten` and `N problems` where the last story counts
  any, by the definition's own file and the `text.json` keys it names (as Checks counts); then `unreachable from the
  start` when the story finds it so, dim as the rest: Checks says it as a thing worth a look. A sheet of no definition
  (a root file's) has none. A title or head never shows a ref, a path or `~` (ruling 9, loka-hcnlh.131). A title is the
  name alone: the page says the rest. A thing with no name of its own is titled as Project lists it: a spawn or a
  restock by what it places (`a goblin`), and its Delete says the same (loka-mgcff.11, .18). Anywhere else two things of
  one name are told apart by where they are, and by a number where they share that: `a goblin (Chief's Den)`, `a rat (2
  of 5, Cellar)`; one a spawn brings is where it comes in, and a room is in its area. A key is never said. A rule's
  title, which its page draws as a line to change, stays over its page the same way while it is shut. What stands beside
  the page shows no title that only repeats its name on the strip: Map's says its level (loka-mgcff.16).
- **Sheet foot** (6.2b; loka-99hwt). Last among what is rare on the page of a thing one file holds (`Everything else`,
  `About this room`, the end of its fields) is `For a programmer: <that file's path>`, the one place a page shows a path
  (loka-hcnlh.131, loka-mgcff.19); a thing kept in its area's one file opens that file there, and nowhere else on its
  page; a page drawing no single file has none. Above it (6.3a, §4.9) every page of one deletable definition (any file
  under a folder, never a root file) ends with `Delete <name>`, as edits on a room's page run it.
- **Page and pane** (loka-hcnlh.184.25; [why](../../design/builder-frame-2026-12-22.md)). `Project`, `Map` and `Checks`
  are places: each a tab on the strip, one chosen at a time, each keeping its scroll while another is open. A place
  shuts no page: on a phone it stands over the pages open, whose top one its Back names; beside the page it stands in
  the pane, and the page stays (loka-nj75c). Another place or a tool there gives way to it. Pressing the chosen tab
  shuts it.
  - **Beside the page** (from `WIDE`: the page column and the least pane, 320; loka-mgcff.4). The page stands alone in
    the middle of the window, as wide as in play, so Build turns none of its lines. A pane comes at its right only when
    one is asked for: a place, or a tool used with the page in sight (`Add`, the playtest). The same tab, or `Close`,
    shuts it. From 1440 it stands in the page's margin and opening it moves nothing; below that the page gives way to
    it. The pane is not modal and the page stays playable, links and walk keys included.
  - **A page of Build's** (loka-99hwt; owner 2026-12-24, paraphrased: open every page in the middle). Whatever is opened
    to be read or changed, a person, an item, a room, a quest, a rule, any file, stands in the Book's place, on its
    paper, its title centred as the Book's is and what kind of thing it is under it, wherever it was opened from; the
    place it was opened from stays beside it. One way back names the page under it, at last the Book's own by its name
    (`‹ Crossroads Inn`). Under it the Book is inert, and its walk keys walk no one. Going to a room, or asking for the
    page of the room the player is in, shuts it: that room's page is the Book's.
  - **The strip.** Build, `Add`, the news and Undo stand at the left, the tabs at the right end, where nothing that
    comes or goes moves them. A tab pressed keeps the focus.
  - **On a phone** (below `WIDE`) the page is alone, and a place, a tool or a page of Build's covers it whole, modal,
    under the strip. It slides up, and its title takes the focus without scrolling the window; under reduced motion it
    cuts in; closing never animates. Pressing the chosen tab, once at its place, closes it. A tool's title is drawn as a
    page's.
  - **Margins.** The pane's text starts at the page's margin and is at most a page column wide; the Map alone runs to
    the pane's edges. A place's title shows only when it says more than its tab (`Checks · 2 refused`, the Map's `Level
    1`).
  - **Height.** Every control is a touch target, but a name in a sentence, as tall as its line; beside the page, where a
    mouse points (`pointer: fine`), a row is a line and its air (32) instead. A typed field's rule stops at the margin,
    the foot's Delete stands clear of `Referred to by`, and a long sheet scrolls to its last control, clear of the cues
    (audit F13.3, F13.4, F14.2).
  - **Crossing `WIDE`.** Narrowed, what is open covers the page.
- **Device size**. The builder follows the window: a
  window, or the browser's responsive device mode, at a phone's width is the phone layout (a sheet covers the page),
  so no control previews the Book at a phone's width inside a wide window, where it would sit
  beside a pane no phone shows (designer ruling 2026-11-26; the owner may overrule).
- **Edits on a room's page.** One runs at a time; a press while one runs does nothing. Each holds compiles (the Hold: *Build*)
  from before its first write to after its last, so its own compile never reloads the page part way; meanwhile the strip
  says `Building…`. A refusal (the server's words, or `<key>: no source file` for a room with none) is one alert. It
  stands beside what was pressed (at its page's top; a Delete's, or an ending with no name's, by its own button or box)
  when that place is drawn and all of it can be seen as the refusal is first drawn, not under a fixed title, the strip
  or a phone's bar; else on the news line. That is measured once and it is not moved after, but a page the builder
  itself scrolls back after a reload is measured again. An own place first scrolls into sight, up or down, if the author
  has pressed, typed and scrolled nothing since. The things it names are links to their pages. It goes with the next
  press elsewhere (by pointer, or Enter or Space on a button), Escape, a page left or a search typed. A reload within 10
  seconds keeps it, a later one does not, as it may be untrue by then; a write the reload itself cut off is no refusal
  and is not kept (refused.tsx, loka-mgcff.27). When Delete would take other files, the foot reads `Also deletes
  <files>` with `Delete all` and `Cancel`; any other press on a sheet answers Cancel first, then does its own edit. The
  server's refusal names a deleted room's referrers. Once read (6.3a, §4.9), Delete reads `Delete <name> · used in N
  places` (`used in 1 place`; nothing where none), N counted by the same rule as the server's delete gate (find.ts
  `users()`, `extends` included); while N > 0 it is greyed, its reason the count, and still pressable, so the server's
  refusal names the referrers. A deleted room's sheet, and the sheet of each file `Delete all` also took, closes
  wherever it sits in the stack.

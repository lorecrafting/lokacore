# Build: the map

While Build is on the strip carries `Map` between `Project` and `Checks`; it opens the map, a place (*Page and pane*;
[builder mode §4.7](../../rnd/in-game-builder-mode-2026-11-19.md)). The map is the builder's drawing of every placed
room in the story's layout, not the player's discovered [Map](../book-ui.md#minimap-map-and-presentation-controls),
which keeps its rule against actions.

- **The drawing.** One level at a time, titled `Level N`: each room a box at its cell
  showing its title, or `<key> · unwritten` while the title is unwritten (loka-hcnlh.131, audit
  F3.2, F14.3; never `~`), cut with an ellipsis (no words when the box cannot hold any), each exit between
  two rooms on the level a line from centre to centre under the boxes, the current room ringed
  (told by shape as well as colour, as on Map). It opens on the current room's level, fitted, and
  follows the current room until a level step; Go there makes it follow again, refitted.
- **Controls.** On the title's row: `⌃` `⌄` step up or down a level; they show only when the placed rooms span levels,
  and at the top (bottom) level `⌃` (`⌄`) is disabled. `−` `+` zoom about the drawing's centre; `⤢` fits. Each is a
  touch target named `Level up`, `Level down`, `Zoom out`, `Zoom in`, `Fit`, and (audit F3.3) shows that name in dim
  label type at their left when it is held (a hold never presses it), hovered or focused; it clears when the hold ends,
  the pointer leaves or focus leaves; a press's release clears only a name its hold showed. A disabled control shows
  none. A one-finger drag on empty ground pans, two fingers pinch about their midpoint, and on the web the wheel zooms
  about the cursor. The view never leaves the level: at least one cell of it stays on screen.
- **Ground.** The drawing fills the pane, down to the selection's bar. A level opens with its rooms' names readable:
  fitted when that keeps a box at twice its least labelled size or more, else at that size, centred as a level too big
  to fit is (*Touch*). A box holds its room's whole title on as many lines as it has, and none below zoom 1. When the
  bar comes or goes, or the window grows, the rooms stay where they are, but a selection the bar would cover moves up
  above it.
- **Touch** (designer ruling, 2026-11-24, after Map's touch-sized dots; the PM may overrule). Every room box is a button
  at least a touch target in both axes: its target is its whole cell, centred on its box. The least zoom, `⤢` included,
  makes a cell a touch target wide, so no two targets overlap and fitting never shrinks a box below one. A fit leaves
  one cell round the level's rooms, so while the fit is shown the `＋` handles (*Edits*) are on the ground, whichever
  room has them after it. Nothing on the drawing, a box, line or `＋`, draws over the ground's rule (audit F3.1). A level
  that does not fit at that zoom, that cell included, is shown at it, centred on the selected room when it is on the
  level, else on the current room when that room is on the level, else on the level's middle, and the author pans. A
  press on a room that moves past a tap's slop pans and selects nothing.
- **Selection.** A tap selects a room and never plays. A bar under the drawing reads `<title> — selected` (the box's
  words), then `Go there` (the player is put in that room, as from a way out) and `Edit` (its own page opens on top).
  The bar shows without scrolling the sheet. A selected room that is renamed or deleted is no longer selected.
- **Unplaced.** Rooms with no cell are a row under the drawing: `Unplaced (n):`, then one button
  per room, in the box's words; a press selects that room as a tap on its box does.
- **Edits.** After `Edit` the bar carries `Join…` (when the room is on the level shown), `Move…` (when it is placed),
  `Area…`, and `＋ up` `＋ down` for each free side up or down. On the drawing a `＋` sits in each free cell north, east,
  south or west of the selected room, else (nothing selected, audit F3.1) of the current room when it is on the level
  shown; a side is free when the room has no exit that way and no room holds the cell. A tap on `＋` grows `room_<n>`
  there, in the room's area, with the exit and its way back, selects it, and opens its `def:` sheet on top with focus in
  its `name` field (audit F3.4); Back returns to the map. A side's `New room` (*The ways out*) opens its new room's
  `def:` sheet the same way, Back returning to the room's page.
  - `Join…` and `Move…` arm the map: the bar's words read `<title> — tap a room to join` or
    `<title> — tap an empty cell`, read politely when they change; its acts are `Cancel` alone and
    the `＋` hide. In Join… a tap on another room writes the exit toward it (the larger offset's
    side, east or west on a tie) and the way back; a tap on the room
    itself writes nothing and Join… stays armed. In Move… a tap on an empty cell writes the room's
    layout row; a tap on a room does nothing. A write ends the mode.
  - An unplaced room picked from its row reads `<title> — tap an empty cell`; a tap on an empty cell
    places it there (on a map with no placed room, every room is laid out, as
    `bin/loka new layout` lays it, the first by key at 0,0,0).
  - `Area…` shows About this room's Area row under the bar's words, then `Cancel`.
  - `Cancel`, Esc or the sheet closing ends a mode, writing nothing. Every act of the bar, `Cancel`
    included, shows without scrolling the sheet.
  - Each gesture is one step on the strip's Undo chip. The chip and the selection outlast the
    reload a structural compile brings. A refusal shows at the sheet's top; a refused undo on
    the strip.
  - A moved room's exits keep their directions: a line runs centre to centre even when the layout contradicts its
    direction ([E3a Exits](../../design/editor-map-and-story-rulings.md)), so it may slant; a line shows through a box
    that is not one of its two rooms, but for its name, which it never strikes out.
- **Keys.** While focus is on the ground or a room in it and no mode is
  armed: an arrow selects the nearest room that way on the level shown (from the
  selection, else the current room, else the first), Enter selects, Shift-Enter is `Go there`,
  PageUp and PageDown step a level up or down (none past the last), `+` (`=`) and `-` zoom by one
  step, `0` fits. On a focused room Enter and Space are its press. A key with Cmd, Ctrl or Alt is
  the browser's. A click on the ground focuses it, drawing no ring (the focus rule); Tab draws it.
- Not here: a long-press drag (`Move…` stands in) and the minimap's open gesture.

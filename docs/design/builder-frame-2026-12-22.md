# Build's frame: where the panels go (audit, 2026-12-22)

The owner asked for another play-through and critique of where Build's panels are laid out and how, with a redesign if
needed. Earlier audits looked at the parts; this one looks at the frame that holds them. The rule it led to is
[Book UI, Page and pane](../system/book-ui.md#author-mode-dev-only); the work is loka-hcnlh.184.25.

**Superseded in part (2026-12-24, loka-mgcff.4).** The one frame stands; the pane is no longer always there. The page is centred and a pane
comes when asked for, as the owner found the page still busy beside it. And of what opened there only the lists and tools do now: a thing's own page
opens in the middle, in the Book's place, one design wherever it was opened from (loka-99hwt).

**Method.** Two walks of a copy of the showcase world in Chrome, before (3579df2f0) and after, at 390×844, 1100×800,
1440×900 and 1920×1080: the page, a person opened in place, the Room sheet, Add, every Project tab, Map, Checks and the
palette, with the place and size of each panel measured. Not done: a real phone, a tablet, or an hour's writing in it.

## Verdict

The parts are good. The frame was not: it had three layouts, a sheet, a column and a dragged pane, and each opened,
closed and took its room by its own rule. So the page being written moved each time something was looked up.

## What was wrong

| # | Fault | Before | After |
|---|---|---|---|
| 1 | The page moved and changed width with whatever was open | at 1440 its words started at 0, 96, 336, 384 or 528 px, 528 to 768 wide | one place at each size, whatever is open |
| 2 | On a laptop's narrower window a panel was a letterbox over the page | at 1100: 1100×366, over the lower half | a pane 495 wide, the window's whole height |
| 3 | On a phone a panel had half the screen | Project showed 274 px of 10,248 | the whole screen under the strip, about 700 px |
| 4 | Up to three columns at once, two of them lists | Project, the page, a sheet | the page and one pane |
| 5 | Two ways out side by side, and neither said where it led | `Back`, titles joined by `›`, `Close`, a grip | `‹ Map`: one way back, by name; `Close` only on a phone two sheets deep |
| 6 | About 140 px of frame before the first word of a panel | grip, Back row, title, an empty news band | about 60 beside the page |
| 7 | Nothing lined up: panels had an 8 px margin, the page 24 | three left edges in one window | the strip, the page and the pane share the page's margin |
| 8 | The map was a small square of empty boxes in a frame in a frame | no room named until zoomed | it fills the pane and opens with names readable, on the current room |
| 9 | An exit passing a room struck through its name | `Boar Run` crossed out | the line passes behind the name |
| 10 | Pressing a room on the map moved every room | the drawing was fitted again as the bar came | nothing moves, unless the bar would cover the room pressed |
| 11 | Coming back to a list started it at its top | the place was lost | each panel comes back where it was left |
| 12 | Rows stood 44 px apart under a mouse | 13 px words, thin lists | 32 with a mouse, 44 under a finger |

## What was decided

1. **An open book.** The page is the left page and the pane the right one, always there, so nothing slides in and
   nothing is covered. The line between them never moves; there is nothing to drag, as nothing needs more room.
2. **Three places, three tabs**, over the pane they fill. A room, a person or a rule opens over a place and goes back to it.
3. **On a phone, one thing at a time.** Half a screen of a list is too little to read and half a page too little to write in.
4. **One margin.** The page's.

This is the design the owner had already agreed ([What opens where, Desktop](build-open-page.md)), moved ahead of its turn (it was
slice 18), as each later slice would else be drawn for a frame about to go.

## Inside the panels

The walk also found faults inside the panels. Fixed next, as one small change (loka-hcnlh.184.26):

- Contents listed every definition, 58 rooms first: a kind with more than eight files is shut under its count, `All 58 rooms`.
- World named its rows by file (`attributes.json`): they have names.
- A person opened from the room's page opened at the foot of the list: they open under the sentence that names them.
- A Room sheet's exits stood off the line of their acts.
- `The words for its name.` under `Name` said nothing: a note that only repeats its field is not drawn.

Left to the slice that replaces the panel: Story's hundreds of unplaced keys (10), the Room sheet's description on one
line (7), and the compile's timing in Tools (8).

# Builder UX audit (2026-12-21)

A new world, made and played in Build alone: two rooms, a locked door, a person with a conversation, a
resource, an item, a shop, a cutscene and a rule. Walked at 390x844 with touch, then at 1440x900, on a test
world, never on the owner's prologue. It follows the [2026-12-02 audit](builder-ux-audit-2026-12-02.md), whose
key (Sev **B** blocks, **S** should fix, **P** polish) it keeps.

The emulated phone is not a phone: loka-hcnlh.19 and .62 still wait for the owner's walk on the iPhone.

## Verdict

A whole small world can be made in Build. Before this audit three things stopped it, all in a new, small
world, which the earlier walks on larger worlds did not show: a door's lock landed in part, a shop could
never sell, and two ordinary presses in a rule stopped every later change from reaching play. All three are
fixed. What is left is wording: Build still speaks in file names and engine words.

## Fixed

| # | What happened | Sev | Fix |
|---|---|---|---|
| 1 | `Lock` wrote one side of the door, or only a stray file, and gave no Undo. Its own first write reloaded the page and cut the rest | B | loka-hcnlh.172 |
| 2 | A lock that landed was refused: it had no key | B | loka-hcnlh.172 |
| 3 | A Hold left on by a closed page kept every later change from play, with nothing on screen that said why | B | loka-hcnlh.172 |
| 4 | After a reload an open sheet came back one line lower than it was, each time | S | loka-hcnlh.172 |
| 5 | `Shop` opened a long sheet at its top and refused, out of sight, for want of an item and a resource | B | loka-hcnlh.173 |
| 6 | A new resource held 10 of at most 10, so the shopkeeper could never take a coin: `You can't do that` with no reason | B | loka-hcnlh.173 |
| 7 | `Add step` in a rule began with an experience grant, which a world with no levels refuses | B | loka-hcnlh.173 |
| 8 | Choosing `entity_entered_room` wrote no room: refused, and the sheet showed no field to fix | B | loka-hcnlh.173 |
| 9 | Checks listed each unwritten line twice, by file path and raw key; a press opened the code editor and nothing in Build | S | loka-hcnlh.173 |
| 10 | `Undo` and status came and went before `Add`, `Notebook`, `Map` and `Checks`, moving them under the finger | S | loka-hcnlh.173 |
| 11 | `~` showed on the page's ghost lines, a cutscene's page and State's lists; a cutscene also showed its raw end mark | S | loka-hcnlh.173 |
| 12 | The second line of a chosen pick was dim grey on red, unreadable | S | loka-hcnlh.173 |
| 13 | After a missed reload (a phone locked, or a second change while the page loads the first) the Book played the old world under current Checks and Undo | B | loka-hcnlh.172 |
| 14 | With the author server stopped, a save said the room's file was `not found` | S | loka-hcnlh.173 |

## Open

Ranked by what an author meets first.

| # | What happens | Sev | Ticket |
|---|---|---|---|
| 1 | After a change that reloads the page, `Loka is already open in another tab` can show with one tab open. The save's file is still held by the page that left; the open gives up at the first refusal | S | loka-hcnlh.117 |
| 2 | Two new people or things in a room both read `name`, with a `room` box each: nothing tells which is which | S | loka-hcnlh.174 |
| 3 | Fields: a label sits nearer the field above than its own; `Name` but `description`; help such as `The words for its name.` says nothing new; the head repeats the title and `0 diagnostics` | S | loka-hcnlh.176 |
| 4 | Engine words as labels: `room_line`, `keywords`, `entity_entered_room`, `referrers`, `diagnostics`; the event list is 27 of them | S | loka-hcnlh.176 |
| 5 | An exit's row does not open its door or lock, offers no way to take one off, and greys `Lock` with no reason. `One-way` can be pressed where it will be refused | S | loka-hcnlh.175 |
| 6 | A new choice needs an invented `Choice key`, and the sheet does not scroll to it | S | loka-hcnlh.176 |
| 7 | `＋ east` opens the plain Fields, not the Room sheet; a new person or item does not start on its name | S | loka-hcnlh.174 |
| 8 | After Undo of a new room its empty sheet stays open | S | loka-hcnlh.174 |
| 9 | `Conversation` and `Shop` in Add say `open a person first` even with one person in the room | P | loka-hcnlh.91 |
| 10 | On the phone the map gets about 100 px of the half-height sheet; its actions wrap to two rows under it | P | loka-hcnlh.91 |
| 11 | `New blank world` with no name does nothing and says nothing; `Join` is offered in a world of one room | P | loka-hcnlh.91 |
| 12 | Undo's label can be `Undo two` or `Undo edit`: a key or a kind, not what was done | P | loka-hcnlh.176 |
| 13 | Prices read `p` and `penny` for any coin; a coin's State row says `perfect health` | P | loka-hcnlh.119 |
| 14 | `~` is still read aloud (`Take ~`), and the room name's pencil is a button inside a button, the one serious fault of the automated scan | P | loka-hcnlh.105 |

## Tried and sound

A purchase from the new shop; a double press (one person made); a file changed on disk under an open field
(both changes kept); a refused world mended from Checks alone (one press to the field, the real rooms offered);
panning and pinching the map; the page by keyboard with a visible focus; the automated accessibility scan of
the page, the Room sheet, Checks, the Map and the Notebook (contrast and labels clean but for row 14).

## Not tried

A real iPhone and a real screen reader; the night palette; checkpoints; the exact width where the sheet docks;
an area of more than a few rooms.

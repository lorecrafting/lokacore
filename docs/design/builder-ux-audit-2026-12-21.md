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


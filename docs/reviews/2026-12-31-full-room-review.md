# loka-xe308: a full room and a full pack always draw, independent review

- PR #1029, branch `builder/full-room`, reviewed at `efdd3eb3b4975882b309cb92601ae5c49d9697a3`, base `5158bfa33`.
- Governing: [protocol.md](../system/protocol.md) "Budgets", [save.md](../system/save.md) (the first screen).
- CI at the head, seen once: `ci`, `book-e2e` and `graph-diff` succeeded.
- Verdict: CHANGES REQUIRED. No blocker; F1 is a logic change, so it needs a fix round.

## Open

- **F1 (should-fix, reproduced on SQLite)** `mobile/authority/local-story/shape-save.ts:56` (`damaged`): it checks the form of a quest row and
  of an observed-NPC row, not that the quest or NPC exists. Case: escort sampler, an active quest's row with `quest.key` changed to `zz`. The
  first screen throws (`reading 'deadline'`). Main says `save_corrupt`, and Start over gives a new game. Here it is the plain failure:
  no Start over, so a release player has nothing to press at any launch. The same for `observed_npcs` with an unknown `npc_id` (showcase).
  The PR body's "Every damage that main calls corrupt ... is still called corrupt" is not so. The rows are kept in both cases.
- **F2 (should-fix, reproduced)** `kernel/ts/src/view/item_pairs.ts:45`: no test found pins `!holders.has(item)`. Without that filter 174 kernel
  test files (1,565 tests) stay green, and a held sack offers a Put into itself, whose press faults `containment_cycle`.
- **F3 (should-fix, measured)** `docs/system/protocol.md` "Budgets": "Its work is one pass over what the room and the pack hold" is not so. The work
  grows with things times things, and with every row of the world for each offer that looks (table below).
- **N1 (nit, reproduced)** the same section, "in a world of more rows than `query_steps`": it begins earlier, as one press can read the rows more
  than once. Escrow sampler with 25,000 rows elsewhere: `commission` is offered and its press faults `budget_exceeded` (not at 16,000).

## Older than this change (same on `5158bfa33`)

- **P1 (reproduced)** `boxes` in `kernel/ts/src/mechanics/locks.ts` does not ask `visible`, as `putRefused` on main did not. In a dark room with a
  container on the floor, the page does not list the container, yet every held thing offers a Put into it, and the press answers `not_present`.
  The offer tells of a thing the player cannot see. For its own issue.

## Growth of one page (Mac, one drawing each, showcase, things of no weight)

| world | time | page |
|---|---|---|
| 30 open sacks on the floor, 48 things held | 0.1 s | 0.4 MB |
| 200 and 200 | 0.3 s | 7.0 MB |
| 800 and 800 | 2.5 s | 7.1 MB |
| 1,600 and 1,600 | 5.4 s | 7.5 MB |
| 100 and 100, and 5,000 / 20,000 things elsewhere | 0.7 / 2.3 s | 2.3 MB |
| 100 / 800 held vessels | 0.8 / 2.0 s | 1.9 / 3.0 MB |
| 800 sacks, each in the one before | 1.5 s | 0.3 MB |

The limits bound the number of offers, not the time. Main threw in all of these. No phone was measured.

## Tried, and right

- Saves: about 5,400 damaged rows (33 samplers and the showcase; fields dropped, of a wrong type, negative, unknown; rows gone; keys
  changed), each opened from SQLite. Ten differ from main, all F1. None opens here that main refuses, and no open changed a row.
- `damaged` is false in all 8,299 sound worlds walked, over 37 cartridges and 24 sections.
- Sameness: 11,170 made pages that main draws are the same here, byte by byte: dark rooms, lids, nested and worn things, capacities, full
  hands, NPCs at no health, kept things, bodies of others.
- Presses: 52,000 offered Puts and Gives were pressed; every refusal is P1 (the container is not visible). 11,198 presses with 6,000 to 25,000 rows planted: only N1.
- Own mutants: 8 made against the changed tests; 6 red there, one red in the older Give and dark-room tests, one is F2.
- The rewritten tests: what they no longer say is no longer the rule.

## Not checked

A phone, the Book with thousands of buttons, blind status, sleeping people as such, the Elixir translation beyond CI. Read only, a question:
`kernel/ts/src/view/use.ts` looks at its count at the start of each thing, so a condition that spends it on the last thing may leave a
part of the pairs.

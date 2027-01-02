# loka-yv6fu.9: the fight's dock, independent review (Book)

- PR #1063, branch `book/fight-dock`, read and run at `5b9f4c4c840946f4ec1f8979a19631f1c607d6ff`.
- Governing: [the dock](../design/fight-page-2027-01-01.md#the-dock), [book-ui.md](../system/book-ui.md) "The fight's dock",
  [fights never wait](../decisions/owner-decision-experience-and-fights-2027-01-01.md).
- CI at that head, seen once: `graph-diff` green, `ci` in progress, `book-e2e` queued.

The dock itself holds still and the contract is right. The opener's list does not hold still, and a press in it can land on another row.

## Open

- **S1 (should-fix, reproduced in the browser at 390 by 844)** `mobile/app/book/Dock.tsx`, `low` (`justifyContent: 'flex-end'`): the
  opener's list stands on its bottom edge, so a row that comes or goes below moves every row above it by one row's height.
  - Two taps 120 ms apart on "Cast a spell on the goblin…": the first opens it, the row rises, the second lands on "Flamma" and
    casts it (ma 5 to 4). On main the same two taps open and close the row.
  - List open, a goblin falls: Break goes from y 120 to 174, where Guard was. A Bandage row that appears (drawn in a story, no
    shipped cartridge has a bandage and moves) puts "mend, cast" where Strong blow was.
  - Tried in scratch: without that line the rows start at the top and the same two taps cast nothing. A story should pin it.
- **S2 (should-fix, reproduced)** `mobile/app/book/Dock.tsx`, `Leave` (`if (!act) return null`): a status whose `blocks` names `flee`
  takes Flee out of the view's actions. Its place is then blank and nothing says why. Seen with `on_guard` given
  `blocks: ["flee"]` in a scratch copy of the showcase, for the two rounds it lasts. No shipped public cartridge does this. The
  design says Flee or Stand is always there.
- **N1 (nit, older than this change)** `mobile/app/book/foes.ts`, `nextAttack`: two quick taps on "Attack the other goblin" turn the
  player there and back; the card reads the same each time. Main does the same. The design's 400 ms rule (slice 3b) would cover it.
- **N2 (nit, reproduced in a story)** `mobile/app/book/Combat.tsx`, `shown`: a list open as the fight closes is open again, over the
  log, if another fight starts while that page still stands.

## Checked

- **Contract:** `moves` is derived from the cartridge, counts a move not learned, is absent without a queue and is not stored.
- **A world without moves:** `targets_sampler` and an edited `sleep_sampler`, 12 rounds each, on main and on this head: the GameView
  (generated ids aside), every label and the log are the same. Six drawn pages with `moves` taken out (390 by 844, and 375 by 667 at
  the largest text; won; died) have every control at the same place. The owner's private story was not opened; that it has no moves
  is the brief's word.
- **Largest text, 375 by 667:** the last log line ends at 167, the dock starts at 175. Focus order: Attack, Flee, round buttons, opener.
- **Mutants:** `nextAttack` order, and "another" for three alike: `foes.test.ts` fails. `toldIn` always the room's log:
  `fight_press.test.ts` "a Flee with no way out" fails. `Place` without its held height: stories Won and Died fail.

## Not checked

A phone, a real screen reader, and a live fight with three foes (the unit rows only).

Verdict: CHANGES REQUIRED (S1, S2).

## Fix disposition (the developer's, source head `c7301e149`)

- **S1** fixed: the list starts at the top, a foe's spells open downward, a foe that falls leaves its space and the list's height
  never shrinks while it is open. The web's focus no longer scrolls it. Stories, each red without its part: "Two taps on a foe" at
  390 and on the small phone, "A foe falls, the list open", "The first foe falls, the list open". In the browser two taps 120 ms
  apart cast nothing at 390, or at 375 with the larger text. Left: spells that open below the edge are scrolled to by hand, and a
  Bandage that appears with the list open still moves the foes' rows, not the moves; no shipped cartridge has both.
- **S2** not changed in the Book: the view drops the offer (`resolved` in `kernel/ts/src/commands/actions.ts` filters by `permits`; a
  barred verb "is not listed", [mechanics.md](../system/mechanics.md)), so there is no reason to say. The smallest way to a word is
  the engine's: list a barred Flee as unavailable with `invalid_state`, as a barred exit is; the dock already draws a refused Flee.
  The PM decides.
- **N1** left for slice 3b, named with Stand in [the design's 400 ms rule](../design/fight-page-2027-01-01.md#the-dock).
- **N2** fixed: the list closes with its fight. Story "The next fight", red without it.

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

## Second opinion

By an agent that wrote none of this and had not reviewed it, at `b9efdf00c`; the record above was read last. Scope: the field on
`CombatView`, and the two fixes.

- **T1 (should-fix, reproduced in the browser at 390 by 844)** `mobile/app/book/Dock.tsx`, `DockList` (`own`, one open list for all
  foes): with the first foe's spells open, opening the second's closes the first's, and the second's row rises by what closed. Two
  taps 180 ms apart on the second "Cast a spell on the goblin…" cast flamma on it (ma 5 to 4). book-ui.md says that "a second tap
  lands on the row the first did". In a pack of two alike the rows read the same, so opening the wrong one first is likely.
  Tried in scratch: without `own` and `state: own` each foe's list opens by itself, and the same taps open and close the row. No
  story opens both.
- **T2 (small)** `protocol/gameview.schema.json`, `CombatView.moves.total`: nothing reads it. The Book asks only whether `moves` is
  there, and the design asks only for how many may wait. It counts what the cartridge has (the schema says so), not what the player
  has learned, so the ready list of slice 16 will not want it either. Cheapest to drop before anything reads it.
- **T3 (nit)** `kernel/ts/src/view/combat.ts`, `movesView`: the compiler allows `world.combat.queue` with no move, and such a world
  gets a dock with empty rings, `total` 0, where the specs say "a world with moves".
- **T4 (nit)** `protocol/fixtures/moves_contracts.json` has no row for `moves`, so its bounds are held by the schema alone.

**Held:** the field is derived from the pinned cartridge at each view, and no save or op carries it. The queue row, a warning, the
six places and the ready list can each come without changing it. A foe that falls with the list open left its space, live. A Flee
with no way out kept its place and told its reason in the fight's log. With `on_guard` given `blocks: ["flee"]` its place was blank
until the status ended, and nothing moved: acceptable for now, since no public cartridge does it and main shows nothing there either.
`moves.test.ts`, `c4_schema_contracts.test.ts`, `foes.test.ts` and `fight_press.test.ts` pass.

**Not checked:** a phone, a screen reader, 375 by 667, the stories, a Bandage row arriving (my try at one was not offered), the play
tool and Build's preview by hand.

Verdict: FIX FIRST (T1; T2 in the same change if the PM agrees).

### Disposition of the second opinion (the developer's, source head `43de2b7a4`)

- **T1** fixed: each foe's list keeps its own state. Story "Two foes, both open", red with one state for all. Taking the state out of
  the list showed a second fault, which "Two taps on a foe, small phone" caught: the list's held height was set only when the whole
  list drew again, so closing one foe's spells while scrolled down moved the rows. It is state now.
  This sets aside the Pick list's "one list is open at a time" for the dock; book-ui.md says so, and the test of that rule
  (`cast_pick.test.ts`) now runs in a world without moves, where it still holds, with its expected answer unchanged.
- **T2** fixed: `total` is gone from the schema, the view, the specs and the tests.
- **T3** fixed: the field is there only in a world that has a move. The test's world without moves now keeps its `queue`.
- **T4** fixed: seven rows for `CombatView.moves` in `moves_contracts.json` (1, 5, 0, 6, text, missing, unknown).
- **The same fault looked for in every row:** in the browser, every row of the open list tapped twice with every foe's spells open, and
  each foe's own row tapped twice both closed and open, at 390 by 844, 375 by 667, and 375 by 667 with the larger text. Nothing moved:
  on a foe's row both taps hit that row; on any other row the first tap sent it and closed the list, and the second hit no button.

# loka-yv6fu.9 slice 3b: six places, the queue row, cooling and the 400 ms rule, independent review (Book, GameView schema)

- PR #1066, branch `book/fight-queue`, read and run at `abccfaee94e376c523fca2a7cc5a847a8b13dd93`.
- Governing: [the design](../design/fight-page-2027-01-01.md) sections 2 to 5, 8 and 9, [book-ui.md](../system/book-ui.md) "Live
  combat response", [protocol.md](../system/protocol.md).
- CI at that head, seen once: `ci`, `graph-diff` and `book-e2e` green.

The contract is right, places hold, and a press lands on what it names. Nothing below loses a press or a save.

## Open

- **S1 (should-fix, test only)** `mobile/app/book/in-place.ts:12`: no test pins that a world without moves keeps its page turns in
  a fight. With `!!after.combat?.moves` changed to `!!after.combat`, a press in such a fight turns no page (the mounted Book's turn
  goes from 1 to 0), and all 865 tests of `mobile/app/book/*.test.ts` pass. That world is the owner's story. One more case in
  `dock.test.ts:203` is enough.
- **S2 (should-fix)** `mobile/app/book/actionGlyphs.ts:26,29`: the spell Ward and the move Guard are the same shield. The line is
  older, but three slots held only Break, Guard and Strong blow; with six, a player who has learned ward has Guard in the second
  place and Ward in the fifth. By eye only the place tells them apart. Ward costs ma and acts at once, Guard waits for a round. The
  names differ for a screen reader and in the opener's list. Any other drawing for `guard` cures it.
- **S3 (should-fix, no harm at six)** `mobile/app/book/Hotbar.tsx:27`: the owner wants the number to be able to grow, and `PLACES = 8`
  does not work with no other edit. Run at 375 by 667: the first disc starts at x -34 and the opener at 358 of 375, both mostly off the
  page. Seven is too wide there too (388, by arithmetic). The data follows the number, the row's width does not. Give the row
  `flexWrap` (not tried), or say at `PLACES` that six is the most one row holds.
- **N1 (nit, read, not reproduced)** `mobile/app/book/Dock.tsx:140`: the raw key (`strong_blow`) shows in the row when the fight is
  reopened while a queued move is not offered. It takes a status whose `blocks` names `perform`, a move waiting and a reload, all at
  once; no shipped public cartridge has such a status. Smallest cure: the view names the queued moves; not worth a contract now.
- **N2 (nit, seen; main does it too)** `mobile/app/book/Hotbar.tsx:157`: after one press on a disc with a full list, its hidden line
  "You have planned as far as you can." stays beside that disc for a screen reader after the list has room again.

## Checked

- **Contract:** the pair is derived in `cooled`, never stored, both or neither (schema and generated contract). A full list's refusal
  carries none. No reader takes `ends_at` to mean "refused".
- **A world without moves:** GameView and log over 12 steps of `targets_sampler` (6 in the fight) and of an edited `sleep_sampler` (12), with main's
  `action_lists.ts` and with this one: the same text, ids numbered (chance reorders ids in one
  of two runs on the same code). In the code a non-move takes the old path; a refused cooldown has
  the same fields in another key order. The Book there changes two accessible names ("Moves", "All moves" for "~"), gives a cooling
  disc its "n of m" on the web, and takes `aria-disabled` off once a refusal lifts. That the owner's story has no moves is the
  brief's word; it was not opened.
- **The 400 ms rule:** two taps 100 ms apart on "Attack the other goblin" turn once. Three presses on discs in quick succession all line up, and the
  same disc twice lines up twice. It waits only where one button replaced another, so a second move elsewhere is never swallowed.
- **Leaving the fight:** Flee gave its closing page and Back to World, a death its Let go. Leaving changes the page stack, which
  turns whatever `inPlace` says (turn 1 in the mounted Book).
- **Live**, `toolbox_showcase`, 390 by 844 and 375 by 667 at the largest text: full list, rounds taking names, cooling, Clear, the
  opener and Escape (focus back on the opener), a reload in the fight. Six discs span 22 to 354 of 375; a long row ends in an
  ellipsis and its name has every move.

## Broken on purpose

| Break | Result |
|---|---|
| `action_lists.ts`: every move offered has the pair | `moves.test.ts`, "a cooling move is offered with its end and length" and others |
| `Hotbar.tsx`: a listed move jumps into a ring; a new one takes no left ring | `dock.test.ts`, "a move keeps its place" (each) |
| `Dock.tsx`: a round read as a press; a name only from the present view; no wait on Attack | `dock.test.ts`, one test each |
| `press.ts`: an empty place ends the wait | `dock.test.ts`, "a button that has just replaced another" |
| `press.ts`: a place never filled waits too | none; harmless |
| `in-place.ts`: asks the view before the press | none; same behavior, the stack turns the page |
| `in-place.ts`: any fight, moves or not | none: S1 |

## Not checked

A phone, VoiceOver, Stand to Flee live, Guard and Ward side by side live (read from the glyph table and the slots' order), and a
fight that starts on the same press that fled another.

Verdict: APPROVE WITH NOTES (S1, S2, S3).

## Dispositions

- **S1** fixed: the page-turn test in `dock.test.ts` has a second case, a world without moves. Red with `!!after.combat`.
- **S2** fixed: Guard is a wall of two courses. No drawing we had reads as blocking, so this one is new, in the same frame.
- **S3** fixed: the row wraps when `PLACES` is above six, the opener last. At six nothing changes. Run with 8 at 375 by
  667 and the largest text: five and three, every control a touch high and in the window, four lines of log left.
- **N1** filed as loka-yv6fu.22 (P3).
- **N2** fixed: the hidden sentence goes with the refusal. Red without the line.

## Second opinion

2027-01-02, head `fedb84f9c`, by an agent that wrote and reviewed none of it; the contracts only. **MERGE.** No finding.

- **Sides agree.** Schema, generated types, kernel and `docs/system` say the same of `ends_at` and `duration`. A half pair, a zero and a
  negative are refused. The schema lets any available action but a spell word carry the pair; only its description, and the kernel, keep it to moves.
- **Old worlds.** Random play over 42 cartridges, 2,225 steps: the view equals main's once the pair is taken off offered moves. No move was
  cooling there; `moves.test.ts` holds that case and passes.
- **Readers.** Only `mobile/app/book/Hotbar.tsx` reads an action's pair, and it bars a press by the refusal, not by `ends_at`.
- **With #1065** (`d8f00a997`): one conflict, `docs/system-graph.gen.json`, which `bin/merge_resolve.py` settles; `bin/regen.sh` then changes nothing. The
  app typechecks and the move, contract, dock, hotbar and recap tests pass on the merged tree.

Not checked: pages in a browser, a phone, the builder's tests, the whole suites.

# loka-3vv5d.14: a lock says why, independent review (engine, protocol, compiler, Book, Build)

- PR #1054, branch `engine/lock-why`, read and run at `f04c9b63c43a4688cfda6b8297a23fa82a9afb2a`.
- Verdict: CHANGES REQUIRED. No blocker; three small should-fixes, to go in with the merge of main that #1051 needs anyway.
- Governing: [a lock's own words](../system/mechanics.md#locks-own-words), [lock reasons](../system/cartridge.md#lock-reasons).
- CI at that head, seen once: 31 checks green.

## Open

- **S1 (should-fix, reproduced)** `kernel/ts/src/mechanics/barrier/rule.ts:143`: `knock` still reads the exit with `exitOf`, so a hidden
  door answers. The d10 door with `hidden_until` on an unset fact: `open` is `not_found`, `knock` is accepted and tells "answer". The
  amended section says such an exit "tells nothing, its door included". No page offers it; a sent command reaches it. Older than this
  PR. Fix: `shownExit(world, room, direction, actor)`, and one test.
- **S2 (should-fix, seen at 390 px)** `mobile/app/book/Menu.tsx:80`: refused cards stand in a plain `View`, so the two refused Put cards
  this PR makes (access_sampler, the pebble held in the hut: bag and chest) touch with no gap. Fix: `Cards` in place of `View`.
- **S3 (should-fix, mutant)** `kernel/ts/src/mechanics/containment/theft.ts:33`: with the thing's own `get` lock asked before the NPC's,
  the nine kernel test files run stay green. The order had no effect before; now it picks the line. One row in `theft.test.ts` with both
  locks worded and refusing.
- **N1 (nit, seen)** Build: "Remove only if" on a worded lock leaves the words alone, and the game no longer compiles ("Playing the
  last good build"). Checks names the place, and Undo restores the file.
- **N2 (nit, read)** `mobile/app/author/build/worldsaid.ts:102`: words that end in a stop read `“It hangs.”.`; `gate()` in
  `servicesaid.ts` avoids it.
- **N3 (nit)** `cartridges/toolbox_showcase/areas/withy_end/reactions/press_broken_shut.json` can no longer fire, and only the PR body
  says why it stays. The check of #1051 is what should stop its removal.

## Checked

1. **Leaks.** Open, close, lock and unlock on a hidden door: `not_found`. An inner container with a silent lock in a worded chest is not
   listed, and its refusal is plain.
2. **Order.** Traverse before enter, and `exit_closed` with the door's line: both mutants red. View and refusal share the functions.
3. **`closes_when`** (read): walking residents relock only doors that began locked, and flight and followers do not ask it. A forced
   press standing shut in an older save has no `opens_when`, so it opens.
4. **Compiler.** `content_access_locks_test.exs` green; a missing line, a line without its lock and an unknown fact are refused.
5. **Book at 390 px** (access_sampler): refused north and east, in the drag label and the footer's accessible name; refused Take
   on the chest and on the ring in it; refused Put in each container. Each reads its own line, once pressed.
6. **Build at 390 px**: room, way, item and container, and a new door. One place for each line, plain words. The room's words
   edited and undone: the file is as it was.

Not run: saves of release 1 (waits for #1051), stale presses, NPCs and flight through a `closes_when` door, VoiceOver, a phone.

## The merge must not change

The kept names (`detail.wicket_lock.watched`, `room.hospice_gate.watched`, `narration.press_broken_shut`, `press_broken_shut`); the order
of the checks; hidden exits silent. Transcripts, `live/*.sql` and `toolbox_showcase_hash.json` conflict: generate them again, never pick
a side. Then run `bin/loka release`.

## Words for the owner

Showcase: `reason.open_wicket`, `reason.drain_full`. Samplers only: four lines in `access_sampler`, two in `barrier_sampler`.

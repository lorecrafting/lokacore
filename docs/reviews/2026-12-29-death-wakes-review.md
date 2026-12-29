# loka-czoln: a player who dies wakes some hours later, independent review (kernel, host, compiler, Book, Build)

- PR #993, branch `builder/death-wakes`, reviewed at `33ea2e8561cfaae3cefe53fc8e4f677a47145001` (merge base `17e89bd4c`).
- Governing: [Waking later](../system/mechanics.md#waking-later-loka-czoln), [save](../system/save.md#durable-elapsed-sessions),
  [Waking declarations](../system/cartridge.md#waking-declarations), [book-ui.md](../system/book-ui.md) (Dead page, Away recap),
  [decision](../decisions/pm-decision-death-passes-time-2026-12-29.md).
- CI at that commit: `ci` **failed** (run 52602655001: `lint`, `elixir`, `kernel (1)`, `builder (typing)`), `book-e2e` **failed**
  (run 52602654914: `phone`), `graph-diff` succeeded.

## Must be true (written before reading the code)

1. One death makes one waking, at exactly the death plus `wake_after`, whichever producer killed; what is due between runs in due order. Holds.
2. The save is readable after every commit; a cold open from any of them reaches the waking, once. Holds.
3. The away cap, the wall clock and a second death neither shorten, repeat nor wedge the wait. Holds.
4. While the player lies dead: no attack, hp loss, press or told line; the death's own lines and the waking's are told once. Holds.
5. Without the field: same receipts, rows and bytes; the Book differs only where the spec says so. Holds, but see N1.
6. The compiler refuses each world the kernel cannot run; Build writes none. Holds, by reading for Build's Undo.

## Findings

- **B1 (blocker)** `kernel/ts/test/waking.test.ts:73`: `run_id as never` turns `lint` red (`bin/check_as_never.sh`: 1, baseline 0).
- **B2 (blocker)** `schemas/source/defs.schema.json:1205`, `:1213`, `:1303` and the `player_woke` trigger of `source.ReactionRule.on`
  (from the descriptions in `protocol/`): field help shown to authors names engine fields (`wake_after`, `real_elapsed`,
  `player_woke`). `test/loka/content_source_schema_test.exs:39` is red on these four.
- **B3 (blocker)** `kernel/ts/test/card.test.ts:102`: the new trigger moves `action_completed` from 15 to 16 in the union, so
  `start(on, 15, ...)` gives `custom_event`. Red in CI and here (21 pass, 1 fail). The test's index only; no product fault.
- **B4 (blocker, a missing test)** `kernel/ts/src/mechanics/resource.ts:95`: with `actorOf(world, entity) &&` taken out of `spared`, both
  waking test files and `recap.test.ts` stay green. No other test sets `wake_after`. That fault would stop every NPC's hp loss
  too: a poisoned NPC would take no harm for the three hours the player lies dead. The code at this commit is right; one assertion
  on an NPC's loss during the wait closes it.
- **S1 (should-fix, already known to the PM)** `mobile/app/author/build/lasting.tsx:34`: `They wake after` says `About N of real time.`
  though the wait takes none.
- **N1 (nit)** `mobile/authority/local-story/session.ts:217`: the PR text says one thing changes in worlds without the field. A second
  does: a held press dropped because the water changed (`invocation.ts:117`) used to show `This game has been replaced`, and now
  leaves the game open. The new behaviour is right; the text should name it.
- **Q1 (question)** `builder (typing)`: `mobile/app/tests/build_typing.ts:426` found the cursor on the page's heading, not in the new
  person's Name. This PR does not touch that path, and the same case failed before on another branch (run 52386198996). Cause not
  proved; it has to be green on the next head. `phone` failed installing WebKit's system packages, before any test.

## Looked at hardest

1. **Clock and save.** Probes on the real host, since deleted: a round, a bleed, a poison and a drowning each wake at the death plus
   `wake_after`, stay there on reopening and pass the cold replay (a spell's victim is always an NPC, by reading). A second death in the same catch-up waits its full
   three hours, for absences of 60 s, 5 h and 30 days. The wall clock moved back by 1 s and by 400 days: waking on the second. Closed as the waking commits: no second waking.
2. **The dead page.** Holding who comes and goes for Let go is right: the Dead page rule already keeps a later receipt's lines for it.
3. **A replaced game** is still seen: by `runId()` in memory and by the driver's `blocked` state from the database (by reading).
4. **Silence.** The death's lines and the penalty are told in the fatal step, before the silence starts; the waking's after it ends.
   A quest that ends in the wait, its waking instant included when its job id sorts first, is in the journal only, as the spec says. The
   order by due time and job id is stable on replay.
5. **`spared`** acts only on a loss, of `hp`, of the player's body, with a waking pending. NPC losses pass (B4 is its test).
6. **Compiler and Build.** `death.ex` refuses the wait without the clock or `schedule`. Build refuses taking the clock away; Undo
   is refused unless the file is as that change left it, and both fields are in one file, so no order of Undo leaves the wait alone.

Faults planted, one at a time: ten. Nine turned a waking test red (`spared` off; the waking dropped from the driver's target; the
absence not carried over the wait; the dropped press; the silence, twice; the due hour one second late; an NPC met and the
ambience in the fatal step). The tenth is B4.

## Not checked

The author's diff-mutant run (unfinished); Build and the dead page in a browser; a phone; a second connection's new run while a press
is held (by reading only); Undo orders by hand; any full suite.

Verdict: **CHANGES REQUIRED**

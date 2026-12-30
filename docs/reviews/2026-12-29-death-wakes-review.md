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

# Re-check of the fixes

- Commit `fbb96365f596e242dcf00db5ccba207fbac02ed7`; only `33ea2e856..fbb96365f` (`53cc05212`, `c4155a5cc`, `fbb96365f`), what it
  touched and its direct callers.
- CI at that commit, read once: `book-e2e` and `graph-diff` succeeded; `ci` (run 52611706915) in progress, with `builder (typing)` still
  running and the 13 other jobs green, `lint`, `elixir` and `kernel (1)` among them.

## Dispositions

- **B1 fixed**: the cast is gone; `bin/check_as_never.sh` passes.
- **B2 fixed**: the field names stand in backticks and the trigger comes after `action_completed`; `content_source_schema_test.exs` is green.
- **B3 fixed**: `card.test.ts` finds the trigger by its event, not its index.
- **B4 fixed**: the hp test also has an NPC lose hp during the wait; red with `actorOf(world, entity) &&` taken out of `spared`.
- **S1 fixed**: no real time beside `They wake after`; its test is red with the exception taken out.
- **N1 fixed**: the PR text names the held press and the water.
- **Q1 open**: `builder (typing)` had not finished.
- "Nobody attacks" is now red with `lying` taken out of the `away` flag in `elapsed.ts`.

## Two surviving mutants, ruled

- **The `fault` return, `invocation.ts:108`: worth one test, not a condition of this merge.** The behaviour is main's, only reformatted.
  It does matter. Probe: a reaction whose step faults on a status tick, two hours pass, a press, then another press. As it stands
  both answer `fault`. Without the line the first answers `catching_up` and the second `conflict`; with `return status` in its place
  the second answers `conflict`. Nineteen host test files stay green without the line. One test of that shape pins both halves.
- **The early return for other kinds, `generic.tsx:209`: fine as it is, no test.** Every refusal of `refuseNew` comes from a document's
  own `choices`, which of the authored kinds only a dialogue has. Without the line the answer is the same; it saves a copy.

The two in `lasting.tsx` are accepted by the PM.

## Undo in odd orders

On Build's own `/change` and `/undo` server with a copy of the sampler, each result compiled. Control: a wait with no clock is refused
by the compiler, so the probe can see the fault.

- Add the clock, set the wait, undo the clock: refused (409, names `cartridge.json`); the world still compiles. Both undone as one gesture: compiles.
- Set the wait, remove Death, undo: the wait is back and the world compiles.
- Remove Death, remove the clock, undo Death first: refused (409). Undone newest first: compiles.
- 1,391 random steps of adding and removing the clock, the wait and Death, with 519 Undos taken and 187 refused: never a wait without a clock.
  The probe modelled Build's own refusal to remove the clock.

With Death removed and not yet undone, the sampler does not compile, because its two corpse items need Death. That is not about the wait;
it was not run on the merge base.

## Not checked in the re-check

A browser or a phone; any full suite; the author's mutant table beyond three of its rows and the two survivors above; commits after `fbb96365f`.

Verdict: **APPROVE WITH NOTES** (merge once `ci` is green on the head)

# Second opinion, after the merge

- By a second reviewer who wrote none of it, on the merged code as it stands under PR #996 (`3078c008c`), plus the diff of PR #993. My own
  list and probes came before I read the review above. **No fault found; no fix PR is needed.**
- **Random play through the real host** (the sampler with a three-hour wait and an ending): 169 seeds, 57 deaths, 1,508 cold reopens,
  absences of hours and of three days, the wall clock set back. The view was equal across every reopen, the save always `ready`.
- **A second connection starts a new game while a press is held**, the player lying dead or not, on an active, a drain and a resume pulse
  (six cases): the held press ends `stale_view`, the old connection then reads `replaced`, and the new game's save, clock and receipts are untouched.
- **Build in a browser**: World settings, Death, the wait typed from 3 hours to 2; the file and the sentence both change.
- **The dead page in a browser**, on the player's real clock: the poison kills, the page shows the death's lines and Let go; Let go opens
  Stone Hall with full HP, two hours later, with the waking line. A reload on the dead page gives the same end. In the author preview
  time stands still until Playtest advances it, so there the death waits for that.
- **N2 (nit)** `kernel/ts/test/waking.test.ts` and the host tests have no case for that second connection; the behaviour is right today.
- **Not checked**: a phone; advancing Playtest across a death in a browser; any full suite.

Verdict: **APPROVE**

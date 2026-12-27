# loka-mgcff.25: the last raw words, Checks' walk, and a row still named kept, independent review (Build)

- PR #987, branch `builder/final-13-words`, reviewed at `f3625f7654aabcbb80bef48107cae0226d976f85`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (Facts, World settings, Undo); [author preview](../system/cartridge.md#author-preview); [builder words](../design/builder-words.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

1. A write to `facts.json`, `resources.json` or `attributes.json` is refused only when the world would stop by it. **Does not hold**: B1, S1, S2.
2. A write that would stop the world there is refused, and nothing is written. Holds but for N1 and the limits the PR lists.
3. The refusal names what still uses the row, in words, and each place named does use it. The words hold; the places do not always: S2.
4. A changed kind drops only what the new kind cannot hold. No fault found by reading, and three planted faults were caught; not tried in a browser.
5. No strip button stands over another at any settled width. Holds, 1440 to 300, also with `Undo` showing.

## Findings

Each was run with the real compiler, the kernel's loader and the real `/change`, on copies of worlds in `cartridges/`.

- **B1 (blocker)** `kernel/ts/play/find.ts:172`: removing a world's own row for `hp`, `ma` or `mv` is refused, though the world runs without it.
  The engine has these three pools in every world (`@defaults`, `lib/loka/content/resources.ex`); a row only changes their numbers, so taking it out goes back to the engine's.
  Copy `cartridges/resource_sampler`, open World settings, `Everything else`, `2 pools`, `HP`, press `Remove hP`: "Still used by Pray at the shrine and Shove the cart. Change those first." Nothing is written. Without the row the world compiles and loads.
  The same for its `mv`, for `hp` in `fed_sampler`, and for `hp` and `ma` in `toolbox_showcase`, where 24 places are named for `hp`. It worked before this change. Changing those uses is no way on: they are right.
  The row is sometimes needed: without `mv`, `fed_sampler` and `toolbox_showcase` do not compile. So leaving the three keys out of the check is not a whole answer, but it refuses nothing that works.
- **S1 (should-fix)** `kernel/ts/play/find.ts:141` (`misfits`): a fact cannot be turned once its reader already fits the turn.
  Fact `wet` is plain and reaction `fed` reads it. Change the reader in its file to read `wet` of `npc: miller`: the compile is refused, rightly (`FACT_SCOPE_UNSUPPORTED`), and tells the author to change the fact's scope. Turning `One for each person or thing` on then answers "Still used by" that reaction. The same turn made by hand compiles.
  The other way round is the same. The reader is judged as the last good compile had it, and `spelt` sees the key in the new reader too. Build does not offer `npc` on a plain fact, so this takes an edit outside Build; the refusal is then of the one write that mends the world.
- **S2 (should-fix)** `kernel/ts/play/find.ts:162` (`spelt`), `:178`: while the world is refused for another reason, a use already taken out still holds the row, if the key's word stands anywhere in the source.
  (a) Break an exit; take out the only reaction that reads `wet`; leave a room that says "The square is wet." Removing `wet` is refused, naming the reaction that no longer reads it.
  (b) From Build alone: break an exit; take the condition on `wet` out of a reaction and leave another that sets it, which is right either way. The turn is refused, naming the condition that is gone.
  It lasts until the other fault is mended. A key that is an ordinary word, as `wet` is, is what meets (a).
- **N1 (nit)** `kernel/ts/play/find.ts:173`: the other side of B1. In `damage_sampler`, removing `mv` is let through and the world stops: `world.death.restore.mv` in `cartridge.json` names the pool by its key, which `users` does not see.
- **N2 (nit)** `kernel/ts/play/known_by.ts:14`: a thing called `Lamp, the` is offered the word `the`, which no player can type.

`kernel/ts/test/spared.test.ts` runs over an artifact written by hand and never compiles, so it holds none of B1, S1 and S2. For each, the case to add is a write that the compiler takes and `/change` must take.

Tests: nine planted faults, each caught by the test files of the module: four in `find.ts`, one in `generic.ts`, two in `rules.tsx`, one in `known_by.ts`, one in `factrow.ts`.

Noted, not a finding: with `Undo` showing, a window under 366 px is narrower than its page (by 6 px at 360, by 46 at 320). The strip's layout is not touched here. `Add` and `Playtest` were never one over the other, nor in any frame of two resizes from 1440 to 390.

## Verdict

CHANGES REQUIRED: B1, S1, S2.

## Re-check, fix round 1

- Commit `f32b56efee3c856af7dc2999fef6125fc01269f3`, the delta from `f3625f765` only. CI there: `ci`, `book-e2e` and `graph-diff` succeeded.
- `spared`, `misfits` and `spelt` are gone. `kernel/ts/play/trial.ts` compiles and loads a copy with the write in it, and refuses only when that copy stops and the source as it is does not.

| Finding | Disposition | Proof |
| --- | --- | --- |
| B1 | Fixed | `hp` and `mv` in `resource_sampler`, `hp` in `fed_sampler` and `damage_sampler`, `hp` and `ma` in `toolbox_showcase` go, and each world compiles without them. `mv` in `fed_sampler` and `toolbox_showcase` is refused, as the compile by hand is. In a running Build, on a copy of `toolbox_showcase`: `Remove hP` went through and `Undo HP` put it back; `Remove mV` was refused, naming its users, and the file was unchanged. |
| S1 | Fixed | With the reader already fitting, the turn is made, both ways; with the old reader it is refused, naming `reactions/fed.json`. |
| S2 | Fixed | (a) and (b) both go through while the exit is broken. |
| N1 | Fixed | `mv` in `damage_sampler` is refused, naming `cartridge.json`. |
| N2 | Accepted by the PM | `Lamp, the` offers no word and keeps its key. |

No false refusal was found, in these or in all 60 turns of a fact in `toolbox_showcase`.

New in the delta:

- **S3 (should-fix)** `kernel/ts/play/trial.ts:30` (`thingAt`): a refusal can send the author to a thing that is not in the way.
  `section.endsWith(dir)` is true for section `reactions` and folder `actions`, and `actions/` is found first. So where an action and a rule share a key, a fault in the rule is laid on the action.
  In Build, a copy of `toolbox_showcase`: Facts, the pencil of "When this plot was last watered, in logical seconds.", `One for each person or thing`, `Off`. It says "Still used by Water (1 of 2). Change that first." That is `actions/water_croft.json`, which does not name `watered_at`. The loader's path is `reaction/water_croft`, in `areas/homestead/reactions/water_croft.json`. The same in `farm_sampler`, with `water_furrow`.
  `kernel/ts/test/spared.test.ts:84` holds the wrong file as the right answer, and the comment at `:82` says the loader names `scripted_actions[…/water_croft]`, which it does not. The PR body says of its surviving mutant here that no sample has such a pair; these two do.
  Tried: `section.replace('scripted_', '') === dir` names the right file, and only that one case goes red. Its expected file, its comment and the PR body's sentence need to change with it.
- **N3 (nit)** `mobile/app/author/build/roomedit.tsx:147` (`run`): a refusal is lost when any source file is saved outside the page just before or during its trial. The reload waits for the gesture, then wipes the sentence.
  Seen twice on `Remove this fact`, with `resources.json` saved 0.2 s before the press and 0.6 s after it: the refusal stood for about 0.5 s and 0.1 s, then the page came back without it. Nothing is written, and a second press says it again. The wipe is older; a trial of 3 to 5 s makes it likelier.

Tried against the trial, with no fault found:

- Two risky writes to one file: 200 and 409. To two files: each its right answer. The same press four times at once: one 200, three 409. A plain write in between: both land. An Undo of that file, or a `/new`, in between: that lands, and the risky write is a 409.
- A world that does not compile takes the write. No copy was left behind in any run.
- No right to write in the temporary folder, or a full disk: 500, and nothing is written. Its words are the system's own.
- The wait: about 1.6 s when taken, 3 s when refused, 5.6 s with another compile running. `Building…` shows from about 0.1 s to the answer. A second press, on the same button or another, sends nothing.
- Planted faults, each caught by `spared.test.ts`: no compile of the source as it is; no look at whether it changed; `npc_pair` left out; a running `/new` not looked at.

Not checked: Ctrl-C or a change of world during a trial (by reading, a copy would stay behind); an attribute taken out, and how a 500 looks, in the page; the full suites; the merge with #986. No gesture was found, by reading, that sends a risky write along with others.

### Verdict of the re-check

CHANGES REQUIRED, for S3 alone. It is small enough to go in with the commit that follows #986. N3 holds nothing up.

## Re-check, fix round 2 and the merge with #986

- Commit `44000071c50e87cbdfe0601bc01ccf54d39350c3`, the delta from `f32b56efe` less what #986 brought. CI there: `ci`, `book-e2e` and `graph-diff` succeeded.
- **S3: fixed.** A refusal over `watered_at` names `areas/homestead/reactions/water_croft.json`, the rule's own file; `spared.test.ts` holds it with the real compiler. Taking the folder out of the comparison turns it red.
- **The merge: right.** Both sides' changes were compared with the result, `contents.tsx`, `onward.tsx` and `questwalk.tsx` line by line: none is lost.

New:

- **S4 (should-fix)** `mobile/app/author/build/ways.tsx:187`: the name typed for a new room is lost when a compile lands.
  The box of an empty side is marked `FINDS`, but its words are also the new room's name (`New room “…”`). Since this delta a `FINDS` box takes no Hold (`hold.ts:32`), and the text is kept only in the module (`ways.tsx:47`), which a reload clears.
  In a running Build, on a small copied world: on a room's page, press `No exit south.`, begin a name ("The Mill l…"), and let a change to an exit be saved in another file. One to two seconds later the page reloads: the box is shut and the name gone.
  Control: the same steps with the listener as `main` has it (`isBox` for `saves`). The page waits (`Held: 1 changes wait`), the name stays, and the reload comes once the box is left. So this is new here.
  A save of words alone reloads nothing and loses nothing. With presses in the page alone (make a room, go straight to its next empty side) it was not reproduced: there the reload came before the first letter. A slower compile leaves more time for it.
  Way on: take `{...FINDS}`, and its import, off this box. Without the mark, the six test files nearest to it stay green (878), so none holds this box; the case to add is that typing in it holds a compile. The fix itself was not tried in the browser.

Checked, with no fault found:

- `New`, for a rule, a cutscene, a transport, a quest, a person, a fact and a room: one Undo chip, one focused element, its own page, all three after the reload too. A transport opens at `To room`, a quest at `Goal`.
- Checks, `Write all 24, one after another`: the cursor was in the framed box at each of the 24, none of them inert, and `Next` was gone at the last. That inert lines are stepped over is held by tests only.
- `Facts changed`: a first change, a fact of one person, and a fact set to what it was. By tests and planted faults only, not seen in the browser.
- `hold.ts`: a Name box still holds a compile. The pick box: letters typed just after it opens stand in order, at the end.
- Nine planted faults: eight caught. The ninth is N4.

Nits:

- **N3** is open as it was, and holds nothing up.
- **N4** `kernel/ts/play/trial.ts:33`: no test covers the fallback for a thing with no source file of its own; `${section}/${key}` in its place stays green.

Not checked: `New` for the other kinds (item, conversation, shop, door, spell and the rest); the text of Project search over a reload (by reading it is lost, but it is only a search); the full suites.

### Verdict of the second re-check

CHANGES REQUIRED, for S4 alone: it loses typed words, and one line mends it.

## Re-check, fix round 3

- Commit `2a3a8ec4c21fa7aaba5678dcc03e7676b9dfd156`, the delta from `44000071c` only. CI there: `ci`, `book-e2e` and `graph-diff` succeeded.
- **S4: fixed.** The same steps in a running Build: the page waits (`Held: 1 changes wait`) and the whole name stays. The new case in `build_tab.ts` passes at this commit and fails with the search mark put back on the field.
- **N4: answered.** The new row in `spared.test.ts` goes red when the fallback loses its folder. `${section}/${key}` still stays green: it differs only for an action with no file of its own, and only in the refusal's words.

Checked in the browser, with a compile waiting each time unless said, and no fault found:

- Leaving by Escape, by `Close` and by a press elsewhere each let the compile go: the page reloaded within about 0.3 s. After a press elsewhere the side stands open with an empty box, as accepted.
- Escape with nothing waiting: the side is shut, the name dropped and the focus on that side, on the room's own page, at 390 wide and on the Book's page.
- `New room “…”` by a press of 0.11 s, and Enter with that one thing offered: the room is made with the whole typed name, and its page is open after the reload. `New room` with the box empty makes a room too.
- A room found, joined by a press at 390 wide: both ways are written. The page is no wider than the window.
- The other three search boxes (`facts.tsx:171`, `sentencepick.tsx:177`, `search.tsx:189`) only filter, by reading; `New room` under Project search does not take the words searched for.

One early run of `Close` ended with the side open, its box empty. It did not come back in four more runs, and its cause was not found; no words were lost by it.

Not checked: the full suites; Escape while an input method is composing. N3 is open as it was, and holds nothing up.

### Verdict of the third re-check

APPROVE WITH NOTES (N3)

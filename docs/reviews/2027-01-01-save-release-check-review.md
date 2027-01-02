# loka-tf2yw.22 slice 3: the release check, independent review (save)

- PR #1051, branch `engine/save-check`, read and run at `5ab51b662ea48e38662285f589c7de1d96b6d52e`.
- Governing: [the release check](../system/save.md#the-release-check), [design](../design/save-across-updates-2026-12-31.md) sections 4 and 6.
- CI at that head, seen once: `ci`, `book-e2e` and `graph-diff` green.

No save was lost in any run, and no list was half written. The gate has one blind spot, two unpinned steps and a reason that does not
name the fault.

## Open

- **S1 (should-fix, reproduced)** `kernel/ts/play/release_diff.ts:91` (`spoiled`): the saved pin is never compared. Input: `fitted`
  (`mobile/authority/local-story/fit.ts:296`) broken to swap two rooms in the saved `names`, so that the player stands in another room
  without an error. Result: the 0, 50 and 200 press saves of the showcase's `releases/1` all pass. `fit.test.ts` does catch that break, so no
  player is at risk today; the gate alone is blind to it. Smallest fix, tried: in `spoiled`, refuse when `after.pin.names[i]`
  differs from `before.pin.names[i]` for any old `i`. All three saves are then refused by name, and `release.test.ts` stays green.
  One case pins it.
- **S2 (should-fix, reproduced)** `kernel/ts/play/release.ts:103`: with `stuck(open)` taken out, or `open.reopen()` taken out,
  `release.test.ts` stays green; so it does without `game.pulse('active')` for a kept save (`breaks.ts:62`). Nothing shows that a
  save which sticks only after the wait, or does not open again after it, is refused. Smallest fix: one case for each, or delete the step if
  the random walk covers it.
- **S3 (should-fix, reproduced)** `release.ts:98`: a misfit that is not a removed name gives only "it holds something the new version
  removed, or does not allow". Inputs: a population cap lowered to 1, a person's hour moved, two people swapped. All were rightly refused,
  none was named, and the first half of the sentence is wrong there, since removed names were ruled out before. Smallest fix: say "a value or
  thing this version does not allow" and add the rule or row the refusal already knows, where it has one.
- **N1** `release.ts:191`: "Nothing was written" is false when the list cannot be replaced after `keep` (line 169): the run exits 1, and
  `releases/3` and `carries.json.new` stay. The list itself is whole, and the next run goes through.
- **N2** `release.ts:155`: a passed trial run counts as the last release. A text key that only that never shipped build had is then
  "removed or renamed since releases/3". Add "if it never went out, delete its folder" to the message.
- **N3** `mobile/authority/local-story/store.ts:215`: a release that drops `time_policy` makes a sound save read as `save_corrupt`, which
  offers Start over. The check refuses such a release, so only a skipped check reaches a player.
- **N4** `docs/system/save.md:121`: "a lowered carrying limit the save is above" is listed as refused. With `max_grams` at 1 the save opens and
  plays; the limit only stops the next Take. Older text, harmless behavior; correct the line.

## Rulings asked for

- **The five surviving mutants**: accept. Another seed, or a wait of one second or 0.1% more, is as good a check.
- **Refusing a removed, unused text key**: right. Receipts hold narration keys (153 of 444 in the 200 press save) which the chronicle reads
  again, and the command cannot know which keys are safe. Putting a key back costs one line.
- **CI passes with a stale `carries.json`**: loses no save; the phone refuses and keeps it. But a build that ships without a run
  leaves no kept saves, so later releases cannot prove that they carry it. The phone build (loka-zdq12.1) must fail on a stale list.
- **`engine/lock-why` (#1054)**: at `fcccf0c50` it removes four names of `releases/1`: `reaction/press_broken_shut` and the text keys
  `detail.wicket_lock.watched`, `narration.press_broken_shut` and `room.hospice_gate.watched`. After the merge the check goes red until they are put
  back, as was done for `profession.kitchen` here. Then regenerate the fixtures, run the command and commit the new `carries.json`.
- **Size**: `releases/1` is 316 KB packed. Each kept release with changed rules adds about that, and about 14 s to CI. Fine for a year if
  showcase releases are kept only when wanted; deleting a folder is the documented way out.

## Checked

1. **One fault at a time** on the three kept showcase saves. Refused and named: a removed room, person, item, quest, scripted action, reaction
   and text key. Refused, not named: see S3. Found in the played presses: a fact's range cut to 0..1 (press 85), combat settings removed (only the
   50 press save). Passed and played on: a smaller bag.
2. **The command** on the showcase: exit 0 in 48 s, the committed list fresh. With `profession.kitchen` taken out: exit 1, key named, list
   and folder unchanged.
3. **The disk**, with a made-up story outside the repository: two runs at once (one passes, one stops with exit 1, the next passes), a read-only
   folder, a list that cannot be replaced. None left a half list or listed a release that had not passed.
4. **Privacy**: none of that story's words reached the output or the list, and the repository stayed clean. `git check-ignore` covers the
   private story's `releases`. That folder was not opened.
5. **The page** at 390 wide: a save of another release offers no Start over; a damaged one does.
6. **Words the player reads**: none new. "Your save is kept. Please don't delete the app." now also stands under "This save was made with a
   different version of the game."

Read only, covered by the tests in the PR: kills inside a fit and inside a copy, the life of the copy from before a fit, bad list entries.
Not checked: a phone; a full disk; a kill between two writes of the command; a job that faults only in time away (the kept saves owe none).

Verdict: CHANGES REQUIRED (S1 to S3, all small).

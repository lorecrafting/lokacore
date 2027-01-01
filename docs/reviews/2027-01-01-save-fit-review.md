# loka-tf2yw.22 slice 2: an older save opens in a newer version, independent review (save)

- PR #1045, branch `engine/save-fit`, read and run at `fe2ec358a77cea53c951710bab2bae3161312ccb`.
- Governing: [when the rules changed](../system/save.md#when-the-rules-changed),
  [design](../design/save-across-updates-2026-12-31.md) section 4, [starting names](../spec/conformance/numeric-profile.md).
- CI at that head, seen once: `ci`, `book-e2e` and `graph-diff` green.

No save was lost, half written or given another thing's history. One finding must be fixed: a damaged row is rewritten and the save opens.

## Open

- **S1 (should-fix, reproduced)** `mobile/authority/local-story/fit.ts:109` (`pool`): the correction of the player's pools runs before
  any check, and builds a new row from a malformed one. With a release that changes the pool's maximum and recovery, a movement row
  with `"at":null`, `"rate":"x"`, no `rate`, `"remainder":-1` or the like opens as fitted; the release that wrote the save
  refuses the same row as `save_corrupt`. 13 such rows did. So the damage goes unsaid, and no copy from before it is offered.
  The value kept is a lawful one, and the day's copy holds the row as it was. Smallest fix: return the row untouched unless `at`, and
  `rate` and `remainder` where either is there, are natural numbers (`natural`, `elapsed-store.ts:14`); the load then refuses it. Tried in
  scratch: the 13 refuse, the two fit test files pass (54). One case beside "a new pace for a row from the future" pins it.
- **N1 (nit, reproduced)** `fit.ts:58`: a `null` entry in `carries.json` stops every save that needs a fit with a `TypeError`. Nothing is
  written and no Start over is offered. Our own command writes the list, so a word for that slice, no code here.

## The gap between the trial and the open

Made on purpose: 1,025 jobs fall due after the trial read the clock and before the open did. The fit is written, the game opens, and the
clock and each press answer `fault` (`budget_exceeded`), also at later starts. Nothing is deleted and no Start over is offered, but the save
cannot be played in that release. The copy from before the fit stays until the next day's copy. The same job due a minute later does the same
to any trial, so closing the gap would not help: it is the kept saves' play before release that must meet such jobs. Not a finding.

## Checked

1. **Random pairs of versions** of the showcase: 84 with one to three things added, removed, renumbered or reordered (55 fitted,
   20 refused, 9 no valid world), each fitted one played on with 1, 8 and 50 hours away between. 700 more with two small random edits
   anywhere in the content (190 fitted, 6 refused, the rest no valid world). A refusal wrote nothing; no fitted save stuck or was refused
   later. Six runs met a fault in a press: two where my edit had emptied a skill's `growth`, four on `attack` (`evaluator_error`), which
   the unedited showcase gives too, without a fit: not this change, and worth its own issue.
2. **Row by row**: 50 pairs, 46 fitted: every saved name kept its place, no old row was gone, each added row had a new id or belonged to a new
   population, and only fuel and pools over a new maximum changed.
3. **Numbers**: 40 random sets against a model from save.md: 285 values lowered, each to a maximum; 37 paces restarted at the save's clock; none raised.
4. **Kills**: 60 real SIGKILLs spread over opening, copying, fitting and the first presses: the old bytes or the whole fit, a copy beside it
   each time, and the next open went through.
5. **Full disk**: a 12 MB volume at 30 levels of free space, a read-only folder and a read-only file: the old bytes, or the fit; no Start over where the copy
   failed.
6. **The list**: 13 forms (empty, doubled, another `into`, kernel or cartridge, none, malformed): only a list with the exact entry carries.
7. **Two openers**: a second process fitted and played 40 presses between the first one's trial and its write; nothing of it was overwritten.
   One file has one opener in the app, by reading.
8. **New games**: 47 public cartridges, two seeds each, 60 presses, against the merge base: every table byte for byte the same but the pin's `names`.
9. **Time** (M1, Node, showcase): an open 107 ms, the fit once 420 to 440 ms, 522 ms after 30 days away.
10. **Mutants**: 10 by hand (new-name filter, `into`, each check, the trial's silent writes, the copy, the clock of new rows, the pace): all red.

Not checked: a phone, a power cut, a browser, a world of the owner's, the release command that will write the list.

Verdict: CHANGES REQUIRED

After the review: S1 fixed by the PM at `2cddd1ee7` (`paced`, `fit.ts`; three damaged rows in `fit_numbers.test.ts`, red without it). N1 goes
to the release command's slice. The second opinion checks both.

**Second opinion** (another fresh agent, at `9c64823c6`): merge, with two small findings, both settled by the PM. A malformed
health row of a person or a beast was still put right by the fit, as S1 was for the player: it is now refused, with a case seen
red first. `sight` given to a population that had none was a refusal `save.md` did not list.

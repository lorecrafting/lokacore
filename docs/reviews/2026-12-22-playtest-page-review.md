# loka-hcnlh.184.8 part 2: the playtest's line and page, independent review

- PR #934, branch `builder/play-8`, reviewed at `9b8bd2b1da64590b4df58f18abc321d79a712c63`; its own commits only (`3f47c3ae3`, `1209c7f63`, `9b8bd2b1d`), not those of #933 under it.
- Governing: [book-ui.md, Playtest](../system/book-ui.md#author-mode-dev-only), [build-open-page.md, the play](../design/build-open-page.md#the-play), [builder-words.md](../design/builder-words.md).
- CI at the head: ci, book-e2e and graph-diff success.

## Must be true

1. `Until <part>` lands on the next start of that part from any time, a whole day on when it is that part's first second; `Advance an hour` is one game hour in any world with a clock.
2. `Undo step` takes back the last thing done in the play, and nothing else; no recorded step is lost unasked.
3. Each cheat sends the operation, key and value its label says, also when two names are alike.
4. The page's line, time and `Undo step` follow the game after every step; a shut section asks nothing.
5. Nothing live still leads to the Tools tab, and a browser that saved it as open still opens.

## Findings

- **S1 (should-fix)** `mobile/app/author/panel.tsx:215`, offered by `mobile/app/author/build/play.tsx:165`: after a replay stopped partway, `Undo step` deletes a recorded step that was never played and takes nothing back. Reproduced through the test file's `panel()`: four recorded steps, the second refused, so the game stands after step 1; `Undo step` leaves three steps, still refused at the second, with the game again after step 1. Each further press loses another recorded step. It breaks requirement 2 and the design's "takes the play back to the step before". Either grey it while a replay stands stopped (the strip already offers `Discard the rest`) or cut from the played part; add that case to the `Undo step` test, which covers a clean replay only.
- **S2 (should-fix)** `mobile/app/author/build/play.tsx:154`: in a world with `units_per_hour: 100` (`boss_sampler`, `fen_sampler`, `raid_sampler`, `settle_sampler`), `Advance an hour` does nothing and says nothing. It passes 100/60 minutes, and `advance` (`panel.tsx:156-162`) returns silently for a number that is not whole. Reproduced through `panel()`: no step recorded, an empty note. It breaks requirement 1. `Math.ceil`, as `until` does at line 141, makes the button work; the time test uses 3600 units an hour only.
- **N1 (nit)** `mobile/app/author/build/cheats.tsx:142-147`: `abc` in the level field leaves `Set level` live and sends `NaN`. The old Tools page did the same; `Set` for a fact (line 118) already checks for a whole number.
- **N2 (nit)** `mobile/app/author/build/cheats.tsx:110-118`: the number typed for one whole-number fact is still in the field, with `Set` live, when the next such fact is picked, so a press at once gives the second fact the first one's value.
- **N3 (nit)** `mobile/app/author/build/reading.tsx:163-165`: `gate_open` in `Search quests and facts` finds nothing, because only the words (`gate open`) are searched; `Edit state` finds the same fact by its key.
- **N4 (nit)** `docs/system/book-ui.md:1342`: the rule names the section `Step`; the page and builder-words say `Last step`.
- **N5 (nit)** The PR body shows no `/code-review` result.

## Checks run

- 1: `Until` is right at the edges of a day; fails on S2.
- 2: fails on S1. On a clean replay it holds, also in a real browser.
- 3: holds but for N1 and N2.
- 4: holds. In a real browser at 1280 px on a copy of the sample world: a move, a five-minute and an hour's advance, `Until dusk` and a taken item left the line, the `It is` row, `Undo step` and the saved steps right.
- 5: holds. A saved `Tools` tab falls back to Contents, and no live entry, command or doc link still names it.
- `play`, `reading`, `worlds`, `hold`, `notebook` and `build` test files: 56 pass.

## Tests of the tests

Six planted breaks, each red in `play`, `reading` or `worlds`: a section drawn while shut, `until` off by one, no redraw when the hour changes, an item sent as a status, a fact row opening the wrong home, the World folds always open.

## Not checked

The author's 17 planted breaks, the type check, the repository's browser suites (hosted CI ran them), a phone, a screen reader. The changes to the browser tests, `parity.json` and `cartridge.md` were read lightly.

Verdict: **CHANGES REQUIRED** (two should-fix, both small; no blocker).

## Re-check at `913cfc321` (fixes `afcd203bb`, `5743ce00d`)

- **S1: partly fixed, still open (should-fix)** `mobile/app/author/build/play.tsx:149`. `Undo step` is greyed when the game refused a step. A replay that stops on a fault or a pending reply sets no `refused` (`panel.tsx:122`, on purpose: `place.ts:26`), so the button stays live and the loss is the same. Reproduced through `panel()`: four steps, the second answering a fault (and, apart, pending); `Undo step` is live, a press leaves three steps and the replay stops at the second again. A timed rule that faults after an edit gets there. `place.stopped` is set for every such stop: with `place()` passing it on and the button greyed by it, the refused, fault and pending cases were all greyed in a trial.
- **S2: fixed.** A 100-unit hour advances 2 minutes.
- **`afcd203bb`: right.** The defaults, 3600 and 24, are the engine's own (`kernel/ts/src/mechanics/calendar.ts:6-11`).
- **N1, N2, N4: fixed. N5:** to be stated in the PR body, not checked.
- **N3: fixed for keys, with a new nit, N6** `mobile/app/author/build/reading.tsx:164-165`: `_` now reads as a space in what is typed but not in the rows, and a fact's value is shown as written. With a row `mood: very_angry`, the search `very_angry` finds nothing; it did before. `scene_sampler` has such values (`player_led`). Put the rows' words through the same replacement.
- **N7 (nit)** `mobile/app/author/build/cheats.tsx:156`: with the points check removed, the `play` tests stay green (14 pass), so points of `abc` could be sent as `NaN` again unnoticed.

Ran: `play`, `reading`, `worlds` and `build` test files, 38 pass. Planted breaks: the `refused` condition, the rounding and the 24-hour default each turned `play` red; the points check did not (N7). Not run: any browser, the type check, CI (the head is not pushed).

Verdict: **CHANGES REQUIRED** (S1's remainder, a line or two; N6 and N7 are nits).

## Last look at `5d17b87df`

- **S1: fixed.** `place()` passes on `place.stopped`, which every stopped replay sets and a full replay, a reset or an undone edit clears; `Undo step` is greyed by it.
- **N6, N7: fixed**, each with a test.

Ran: `play` and `reading` test files, 24 pass. No planted break of the reviewer's own this time. Not run: any browser, the type check, CI (the head is not pushed).

Verdict: **APPROVE**

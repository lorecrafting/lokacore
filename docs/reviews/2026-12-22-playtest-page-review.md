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

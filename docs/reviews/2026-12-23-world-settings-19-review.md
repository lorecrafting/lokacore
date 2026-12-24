# loka-hcnlh.184.19: the world's settings in parts, with plain names, independent review

- PR #950, branch `builder/world-19`, reviewed at `1372bfa72e62e6e691d50a44d27a751e20ac9a08`, its own diff only (`034f8b7f5...`; #948 and #949 are reviewed elsewhere).
- Governing: [build-open-page.md](../design/build-open-page.md) (row 19), [book-ui.md](../system/book-ui.md) (World settings), [builder-words.md](../design/builder-words.md).
- CI at the head: `ci`, `graph-diff` and `book-e2e` green.
- First verdict: **CHANGES REQUIRED** (one blocker, in the tests; two should-fix). The write path itself is right at this head.
- After the re-check below: **APPROVE WITH NOTES** (two nits).

## Must be true

1. A setting added, changed or removed from any part writes its own path and leaves every other setting as it was.
2. Each field of `cartridge.json` is in exactly one part; one that no part names is still reached.
3. The picks, refusals and turn-on writes of the old single form still work, for root fields and for `world`'s.
4. A name or a unit says what the engine does, in plain tool words, wherever Build shows the field.
5. Pages of other kinds do not change.

## Findings

- **B1 (blocker)** `mobile/app/author/settings.test.ts:157`, for `mobile/app/author/build/settings.tsx:54`: no test adds a setting to a `world` that already has some. With `!world &&` taken out of line 54, all 1345 author tests stay green, and in a world with `mount` and `identity`, Movement, Add…, the trails field sends `{"path":["world"],"value":{"trails":…}}`: the write replaces `world`, so every other setting is lost. At this head it rightly sends `["world","trails"]`. One more case in that test closes it: add to `CART` as it stands and expect the path `['world', <field>]`.
- **S1 (should-fix)** `mobile/app/author/build/checks.tsx:161`: a Checks row for a line in a root file shows the engine's keys, not the names this slice gives. `file.split('/').at(-2)` is undefined for `cartridge.json`, `resources.json` and `attributes.json`, so `ownCaption` finds nothing. Rendered with such lines missing, the rows read `world › levelling › level_up`, `world › combat › narration › player_hit`, `resources › hp › name`. Build itself writes those `~` lines when Levels or Combat is added. The line is older than this diff, but `builder-words.md:227`, new here, says `levelling` is never shown to the author.
- **S2 (should-fix)** `mobile/app/author/build/settings.tsx:85`: Stats always draws `Pools` and `Attributes`, also for a world without those files. Pressing one there opens a sheet with its title and nothing in it, no message and no way on. Of the 113 committed cartridges read, 89 have no `attributes.json` and 47 no `resources.json`. Project's World group draws only the files it can read (`mobile/app/author/build/worldtab.tsx`, `worldRows`); `read` is already handed to `settings`. No test covers the links: with them removed the suite stays green.
- **N1 (nit)** `mobile/app/author/build/refs.ts:83`: `ROOT` was put between `stem` and its comment, so "A file with no ref in a label" now heads `ROOT`.
- **N2 (nit)** `mobile/app/author/build/settingscaptions.ts:101`: `People who fight beside the player` promises more than the engine does: by the schema only the first one listed who lives in the room strikes.

## Evidence

- From a clean run (1345 of 1345, types clean), eleven planted breaks, each against every author test. Caught, nine: `world` removed with any setting; the first setting sent into no `world`; `worldly` not used; a part held by a missing field; two parts open; an unnamed field in no part; a Checks row's field ignored; `naming` dropped from `world`; Project's name opening another part. Not caught, two: B1 and the links in S2. All put back; clean run again after.
- Each of the 17 settings of `world`, added from its own part with no `world` there: one write, and the kernel's `change` takes it.
- The old single form against the six parts together, on 11 sample cartridges: no field, pick or Remove lost or shown twice.
- The names of the settings, pools, liquids, bleeds, transports, structures, water, wages, theft and levelling read against the schema and the kernel's rules: they agree, but for N2.
- The new choice words are in no enum or const of an action, a skill, a status or a population, so those pages do not change. `naming()` and `world()` behave as before the split.
- Not run: browser suites (green in CI, not run against the planted breaks), the live page, a phone, a screen reader. A setting was not edited against a running server; the writes were read at the client and applied with the kernel's `change`.

## Re-check at `12a135a774cb5835ae75fec9e49a1cd85673ee56`

That one commit only. It had no hosted run when read, so the green CI above is the first head's.

- **B1 closed.** The test adds `trails` beside `mount` and `identity` and expects `['world', 'trails']`; without `!world &&` it is red.
- **S1 closed.** Rendered again, the rows read `Words as they reach a level` and `The player's name › Name`. Rows of the other kinds rendered (a liquid, a dialogue, `text.json`) keep their names. Without `?? stem(file)` the test is red.
- **S2 closed.** Stats draws only the links whose file `read` finds; red with the filter taken out and with it turned round.
- **N1, N2 closed.**
- **Correction to S1, the reviewer's mistake.** Its example `resources › hp › name` cannot occur: by the schema a pool and an attribute have no `name`, nor any words a player reads, so neither file ever has a missing line. S1 held for `cartridge.json` only.
- **N3 (nit)** `mobile/app/author/build/worldcaptions.ts:10`, `mobile/app/author/onward.test.ts:45,228`: made for that wrong example, the pool caption `name` and the `POOLS` rows of the test stand for a field the schema refuses. Delete both; the `CART` rows cover the fix.
- **N4 (nit)** `mobile/app/author/build/checks.tsx:173`: no test covers dropping the leading `world`; with that taken out both files stay green, and a row would read `world › The player's name › Name`.

`settings.test.ts` and `onward.test.ts` 20 of 20, types clean, five planted breaks (four red, N4 not), all put back. The whole suite was not run again, nor a browser.

Verdict: **APPROVE WITH NOTES**.

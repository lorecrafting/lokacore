# Review: a new cutscene plays on entering its room; its trigger says when it plays (PR #876, loka-hcnlh.136)

- PR #876, branch `builder/136-cutscene-trigger`. Round 1 reviewed at `ac04e7ab972a7e48242b069b791edfc6cbbf82e8` (a PR comment, no record: Build plus starter only). Fix round 1 reviewed at `3718a7d62b58cc98e1bc2c90389576867f6044ad`; it adds a scene trigger to protocol, compiler and kernel, so this record.
- Governing: [book-ui.md, A modal scene's trigger](../system/book-ui.md); [writing-the-game.md, starter table](../guides/writing-the-game.md) (`cutscene` row); [mechanics.md scene@1](../system/mechanics.md) (room scene paragraph); [cartridge.md](../system/cartridge.md) (`on.entered`); [contract lessons](../lessons/contracts.md); audit F9.2 ([builder UX audit](../design/builder-ux-audit-2026-12-02.md)).
- CI at the head (`gh run list --commit 3718a7d6…`): graph-diff success; ci and book-e2e in progress.
- `/code-review`: run by the developer, in a PR comment (2 fixed, 1 disputed).
- Verdict: **APPROVE WITH NOTES**. Every round-1 finding is disposed. One new should-fix (S1, may become a follow-up), one nit, one question.

## Must be true (written before the fix diff)

1. The protocol change is additive; schema, source schema and `contracts.gen.ts` agree, and a fixture fails when `entered` leaves `exactlyOneRequired`.
2. The kernel starts an `entered` scene only on the delivery actor's own body entering that room, once, and not at world creation.
3. The compiler resolves the room (short key expanded), refuses `entered` beside anything else, and keeps one scene per trigger.
4. The starter writes `on: {entered: <room>}` for `--from <room>` or the entry; with that room taken it falls back without breaking the cartridge; a rerun is idempotent.

## Dispositions of round 1

| Finding | Disposition | Proof |
|---|---|---|
| B1: the seeded cutscene never plays (quest never started) | Fixed: new `on: {entered}` trigger, `enteredStarts` (`kernel/ts/src/mechanics/scene/shared.ts:52-66`) | Fresh cartridge, `new rooms hall --from start north`, `new cutscene bell --from hall`, compile, `bin/loka play`: `look` works in start; after `north`, `look`/`south` are rejected `unsupported_capability` (the modal holds the actions), and the run's trace records `fact_changed` `scene_bell` 0 to 1. The text client does not show the scene's lines or send `continue`, so this proves the scene started, not that it rendered. `scene.test.ts` covers second entry, other room, NPC entry and play beginning in the room. |
| S2: `~w(rooms)` refuses an all-bundled cartridge | Fixed: `templates.ex:40` needs `entry` | `speech_sampler` copy: `new cutscene bell` writes `scenes/bell.json` with `entered: square`. |
| S3: mutants M1 (`knowledge` cap) and M4 (`endsWith`) survived | Gone: the capability and the quest lookup in `trigger.tsx` are removed | Fix diff, `templates.ex:40`, `trigger.tsx:61-66`. |
| N4: no `/code-review` | Done | PR comment. The disputed item (the fallback quest is never started) is documented as the author's to switch (`writing-the-game.md:400`). |

## Checks run

- 1 holds. `protocol/scene.schema.json`, `defs.schema.json` and `contracts.gen.ts` add `entered` in the same places. Mutant: dropping `entered` from `exactlyOneRequired` fails 4 tests across `content_scenes_test` and `content_starters_fresh_test`.
- 2 holds. Fact `scene_<key>` 0 to 1 per actor gives once only; `fresh.ts` nets to no change (opening scene is `start` only).
- 3 holds. `scenes.ex:153-155`, `resolve.ex:240-242`, `duplicates/1` groups by the resolved `on`. Tests at `content_scenes_test.exs:166-185`.
- 4 holds except S1. Rerun leaves `scenes/bell.json` unchanged; a second cutscene on a taken room writes `<name>_quest`; an area-folder room (`areas/under/rooms/crypt.json`) puts both in `areas/under/` and the cartridge compiles; a rerun there leaves `areas/under/scenes/dark.json` at `entered: crypt` and writes no `dark_quest.json`. In Build, switching a fallback quest scene to `entered` writes the whole `{entered: <room>}` with no `outcome` (`trigger.tsx` kind pick, `scene_trigger.ts` `offers`). `new cartridge --from <dir>` takes its own clause (`loka.new.ex:79`), so it never reaches the binary `from` in `build/5` or `Area.pick`. Build sends `from` only for a cutscene and only for a room this world defines (`contents.tsx:54-55`, `write.ts` validates `[a-z0-9_]+`).
- Focused tests green: kernel `scene`, `scene_trigger`, `write` 36/36; mix `content_scenes`, `content_starters_fresh`, `content_starters` 54/54; mobile `author/scene`, `author/notebook` 26/26.

## Tests of the tests

- `enteredStarts` own-body check replaced by `true`: 1 failure (red).
- `enteredStarts` room match replaced by `true`: 1 failure (red).
- `parts.ex` `entering` taken check forced `false`: 2 failures (red).
- `parts.ex` own-file exclusion dropped: 2 failures (red).
- `parts.ex:53` string split dropped: survives (N1).
- `trigger.tsx:63` `entered` line in `plays()` removed: 1 failure in `author/scene.test.ts` (red).
- `scene_trigger.ts` `offers` `entered` built from quests, not rooms: 1 failure in `scene_trigger.test.ts` (red).

## Findings

- **S1 (should-fix)** `lib/loka/content/starters/parts.ex:43-44`: `entering/3` reads only `scenes/*.json` and `areas/*/scenes/*.json`, but an area bundle `areas/<name>.json` may hold `scenes` (`areas.ex:3`, any definition directory). Scenario: a `speech_sampler` copy with `areas/village.json` `scenes.arrive` `on: {entered: square}`; `new cutscene bell` writes a second `entered: square` scene, and compile then fails "already taken" at `scenes/bell.json:3` and `areas/village.json:191`. The failure is loud and the form is in no shipped cartridge; fix by also reading bundles' `scenes`, with a test.
- **N1 (nit)** `parts.ex:53`: the `cart:room/key` string split is dead; a source room string is a Key (`^[a-z][a-z0-9_]*$`, `partial.DefinitionRef`), so the mutant survives. Delete the clause, or keep only the identity.
- **Q1 (question)** Build opens in the entry room, so New cutscene there writes `entered: <entry>`, which plays only after the player leaves and comes back (documented, `writing-the-game.md:400`). Should the entry room seed `start` instead? Not a defect against the amended spec.

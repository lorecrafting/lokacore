# Review: cutscene triggers in Build for entering an area, and dreams (PR #902, loka-hcnlh.153)

- PR #902, branch `builder/153-area-dream-triggers`, reviewed at `6c56199c95d8cd4cf7d9ecf3ba3a63ca7781d384`. It adds a scene trigger form to protocol, compiler and TS kernel, so this record.
- Governing: [mechanics.md scene@1](../system/mechanics.md) (area scene paragraph); [cartridge.md](../system/cartridge.md) (`on.entered_area`); [book-ui.md](../system/book-ui.md) (a modal scene's trigger); [contract lessons](../lessons/contracts.md); precedent [#876 record](2026-12-09-hcnlh136-cutscene-trigger-review.md).
- CI at the head (`gh run list --commit 6c56199c…`): ci, book-e2e, graph-diff success.
- `/code-review`: run by the developer (one finding disputed, judged below).
- Verdict: **APPROVE WITH NOTES**. One should-fix, fixed by the reviewer in `7dcb3e618`; three nits.

## Must be true (written before the diff)

1. An area scene starts on the player's body's first entry into any room of the area, including a move between two of its rooms; not in the room play begins in, not for an NPC, once.
2. `on.rooms` is compiler-written, sorted, from the path-derived area; a source `rooms` cannot reach the artifact.
3. An unknown or roomless area is `UNRESOLVED_REFERENCE` at `.on.entered_area`; anything beside it is refused.
4. An area overlapping another scene's room or area is `DUPLICATE_DEFINITION` at each site.
5. The schema change is additive, both kernels agree, and every new required entry and bound has a failing fixture.
6. Build offers a dream only beds `dreams.ex` binding accepts.

## Findings

| # | Severity | Where | Scenario | Disposition |
|---|---|---|---|---|
| S1 | should-fix | `protocol/scene.schema.json:51` | Dropping `minItems: 1` from `on.rooms` (regenerated) left `scene.test.ts`, `scene_trigger.test.ts`, `contracts.test.ts`, `source_schema.test.ts`, `content_scenes_test`, `content_source_schema_test` green: an artifact with `entered_area` and `rooms: []` would load and never play. | Fixed `7dcb3e618`: `kernel/ts/test/scene.test.ts:423-424`; red under the mutant, green at head. |
| N1 | nit | PR body | "No save or protocol contract changes beyond the new trigger form" understates a protocol change (new property, `dependentRequired` pair); no schema mutant sweep reported, which WORKFLOW Build requires. | Fixed: PR body rewritten (`gh pr edit 902`) to state the protocol change and list the sweep below. |
| N2 | nit | `kernel/ts/play/story.ts:179` | Story map rooms built twice (`:172`, `:179`) per Build refresh; cost only. | Acknowledged by the developer; follow-up. |
| N3 | nit | `kernel/ts/play/scene_trigger.ts:132` | A bed whose entitlement is also the dream's `on_end.assign` memory fact is offered; the compile then refuses it, OUTCOME_MISMATCH at `.on_end.assign.0` (`dreams.ex:117`). Author error only (a service-granted fact used as a memory). | Open. |

## Checks run

- 1 holds. `kernel/ts/src/mechanics/scene/shared.ts:63` takes `on.rooms` else `[on.entered]`, same body and modal guards as `entered`. `scene.test.ts:398-425` covers start in area, move within area, re-entry, room outside.
- 2 holds. `zones.ex:81` `Map.put` overwrites any source `rooms`; `rooms` alone is refused (Elixir test); `entered` plus `rooms` is refused `missing_property /on/entered_area` (reviewer's TS `validate` run).
- Disputed `/code-review` finding: the developer is right. `Areas.area_of` (`areas.ex:57-63`) and `story.ts` `rooms()` (`:186`) both take the area from the path, folder and bundle. A `speech_sampler` copy with bundle `areas/village.json` and `entered_area: village` compiled clean with its rooms.
- 6 holds for `binding` (N3 aside). `bedsOf` (`scene_trigger.ts:58-80`) matches `dreams.ex` `binding` (`:42-58`) and `boolean?` (`:177-180`): service entitlement benefit, player-scoped bool defaulting false, own credit excluded; one bed per dream on both sides (`{"rest", room, detail}`, unchanged).
- Book UI: `book-ui.md` trigger entry matches `trigger.tsx` `WORDS.entersArea`, `WORDS.rests` (builder labels).
- kernel_api not bumped: no released content has `entered_area`, and existing `on` shapes take the same path in `shared.ts`, so no save replays differently; as #876.
- Mutants: `shared.ts:63` without `rooms` red (developer claim confirmed); `source_schema.ex:128` without `no_rooms` red in `content_source_schema_test` (claim confirmed); `scenes.ex:290` ids not `entered` red; `rooms -> [entered_area]` dependentRequired dropped red; `minItems` dropped green (S1).

## Schema bound sweep (re-check, head `6ed607389`)

Per [contracts lesson](../lessons/contracts.md) lines 6-9: each new `scene.schema.json` entry removed or weakened alone, `bin/regen.sh`, then TS `scene`, `scene_trigger`, `contracts`, `source_schema`, `validate` and Elixir `content_scenes`, `content_source_schema`, `core/contracts`, `core/fixture_contracts`. Expected errors are from the schema text.

| Entry | Mutant | Result | Fixture |
|---|---|---|---|
| `rooms` `minItems: 1` | removed | survived | `scene.test.ts:424-425`, `rooms: []` refused (`7dcb3e618`) |
| `dependentRequired.rooms: [entered_area]` | removed | killed | `content_scenes_test.exs` |
| `dependentRequired.entered_area: [rooms]` | removed | killed | `scene.test.ts:423` |
| `entered_area` in exactly-one-of | removed | killed | `scene.test.ts`; `content_scenes_test.exs` area test |
| `entered_area` `$ref` Key | removed | killed at compile (Elixir schema subset, `schema.ex:67`) | none needed |
| `entered_area` `$ref` Key | `"type": "string"` | survived | `scene.test.ts:426-427`, `entered_area: 'Shore'` refused, Key pattern `^[a-z][a-z0-9_]*$` (`6ed607389`); red under the mutant, green at head |
| `rooms` items `$ref` DefinitionRef | removed, `type: object`, `anyOf` | killed at compile (schema subset) | none needed |
| `rooms` items `$ref` DefinitionRef | `$ref` Key | killed | `scene.test.ts:422`, the valid area scene |

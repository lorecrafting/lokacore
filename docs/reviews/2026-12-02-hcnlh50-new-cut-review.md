# Review: New cutscene writes a .cut; every seed and starter write validates alone (PR #853, loka-hcnlh.50)

- PR #853, branch `builder/50-new-cut`. Reviewed at `fb1a443cb0abe2ac5fb393c5d48d3056eec9dab9`.
- Governing:
  - [cartridge.md](../system/cartridge.md) "Scene files" (a `.cut`'s `on`/`control` come from its JSON; a missing JSON or `steps` in it is refused) and "Source schemas" (a writing aid, never stricter than the compiler);
  - [book-ui.md](../system/book-ui.md) Build's ScenePage;
  - the #852 review's should-fix ([record](2026-12-02-hcnlh127-shop-completable-review.md)).
- CI at the head (`gh run list --commit fb1a443cb…`): graph-diff, ci and book-e2e all succeeded.
- `/code-review medium`: reported in the PR body, with dispositions.
- Verdict: **APPROVE WITH NOTES** (two nits).

## Must be true (written before the diff)

1. New cutscene writes `scenes/<key>.cut` and a JSON with only `on` and `control`. The pair compiles, and the scene is narrate, await_ack, end.
2. The compiler still refuses a scene JSON with no `steps` and no `.cut`, and a JSON with `steps` beside a `.cut`.
3. The source schema accepts nothing the compiler refuses except what one file cannot know (a sibling `.cut`). Unrequiring `steps` keeps the scene `oneOf` unambiguous.
4. Generated files are regenerated, not hand-edited.
5. Delete and move keep the JSON and its `.cut` together. Undo of a New removes the `.cut`.
6. Existing cartridges still compile.

## Checks run

- 1 holds. `mix loka.new cutscene rv` in a toolbox_showcase copy wrote the JSON (`on`, `control`) and `~\n---\n`, and it compiled. The artifact scene is `narrate scene.rv.steps.0.text`, `await_ack`, `end`. Not played end to end; book-e2e is green at the head.
- 2 holds. With the `.cut` removed: `scenes/rv.json:1 steps is required`. With inline `steps` plus the `.cut`: "`steps` here would replace every word of `scenes/rv.cut`".
- 3 holds:
  - ajv on `scenes.schema.json`: `{on, control}`, the same with steps, a dream without steps and a dream with steps each validate, so the `oneOf` is not ambiguous.
  - `TextKey` keeps the old pattern and maxLength 128, and adds `{prose}`. `Prose.lower` walks every definition, so action prose compiles. The action starter writes prose, and editor_crud compiles it.
- 4 holds. `mix loka.source_schema` and `bin/regen.sh` at the head leave the tree clean.
- 5 holds:
  - `create` journals a snapshot diff, so the `.cut` is in the New entry and undo takes it.
  - `--area village` (speech_sampler, bundle-only area) wrote `areas/village/scenes/zz.{json,cut}` and compiled. The developer's open starters.ex:82 nit did not reproduce here.
- 6 holds. `mix loka.compile` exits 0 on toolbox_showcase and on a scratch copy of the untracked prologue (no scenes or actions, so a regression check only).
- `bin/mutate_diff.sh origin/main` at the head exited 3:
  - 8 red-narrow on write.ts. Five of them are SyntaxError, so they are not test evidence.
  - 5 BASELINE-RED on find.ts. find.test.ts passes alone, so the baseline went red under load.
  - 6 TIMEBOX on starters.ex and source_schema.ex.
  - The PR's 10/10 was measured at 27b650617.
- Hand mutants, all red:
  - find.ts:134 never adds the `.cut` (write.test);
  - find.ts:134 drops `cut !== file` (write.test);
  - starters.ex:85 drops the `steps` clause (fresh_test:50);
  - starters.ex:85 drops `File.exists?` (fresh_test:37, starters_test:285).
- Reran two PR claims, both hold:
  - the seed.ts:80 `offers` dropped: allowed.test is red with "`source.NpcDefinition.shop: data must have required property 'offers'`";
  - write.ts:156 never carries the `.cut`: write.test is red (fail 1).

## Findings

1. **nit** `lib/loka/content/explain.ex:75` (not in the diff). A scene JSON with no `.cut` and no `steps` gets "`steps` is required here … The full shape is in schemas/source/defs.schema.json". That schema now accepts the file, and the message never mentions writing `scenes/<key>.cut`. Author-side.
2. **nit** `kernel/ts/play/find.ts:134` (the developer's open nit, confirmed). Deleting a bare `.cut` leaves a JSON with no steps. The compile names it and undo restores it. Author-side.

- `docs/system/book-ui.md:1533` can ride with the PR. Replacing "Not in 5.2: … no `.cut`" with shipped behavior is a stale-line fix, which the stale-line rule ([WORKFLOW.md](../WORKFLOW.md), "Every agent") lets any agent make. It makes no design decision.
- F9.2 is deferred to loka-hcnlh.136, outside this slice.

# Review: Build map fixes F3.1, F3.3, F3.4, F3.5 (PR #863, loka-hcnlh.134)

- PR #863, branch `builder/134-map`. Reviewed at `94caa4e68774b48ac97a2fddce967d512ab202ce`.
- Governing: [builder UX audit](../design/builder-ux-audit-2026-12-02.md) F3.1, F3.3-F3.5; [book-ui.md "Build: the Build map"](../system/book-ui.md) (edits, ＋).
- CI at the head (`gh run list --commit 94caa4e68…`): ci, book-e2e and graph-diff all succeeded.
- `/code-review medium`: reported in the PR body.
- Verdict: **CHANGES REQUIRED** (one blocker); **APPROVE WITH NOTES** at the re-check of `e1c151ae3` (below).

## Must be true (written before the diff)

1. Every caller of a changed kernel function (`mapedit.grow` now returns a file) still reads its result correctly.
2. The "Building…" dim always clears: on a good compile, a refused compile, a held build, a refused or lost post, and Undo.
3. The Build-only gate (`build_world.ts`) loses no assertion, and its #855 red control still goes red.
4. Behaviour that differs from book-ui.md is amended there by the designer, not left silent.

## Checks run

- 1 fails at `roomedit.tsx:176` (B1). `map.tsx:224-229` wraps the call and discards the file; the kernel tests (`author_mapedit.test.ts:154`) assert the file.
- 2 holds.
  - Lost reply: the TypeError throws before `compiling ||= ok` (`roomedit.tsx:61`), so the dim is never set.
  - Refused post: `ok` is false.
  - Every 2xx write renames a file, so the watcher compiles. `author.ts` `publish()` always pushes (held at :124, overlay at :129, `write()` at :146), and a refused compile pushes through `notCompiled` (:162). `Build.tsx:152` `hear` clears on any push.
  - Undo put-back dims through `putBackIds(io)` and clears on its compile.
  - Gap: a build that throws pushes nothing. That is pre-existing ("Not updated"), not this slice.
- 3 holds. The only change to `build_world.ts` is `:271 await button(LABEL.back).click()`, and every assert is the same. The click must succeed, and `:272` still needs room_2 attached. The `generic.tsx:133 const shop = false` control fails in its own earlier case, which this line does not reach (reasoned, not rerun).
- 4: the PR lists the deviations under "Behaviour for the designer". Design PR #864 amends `book-ui.md:1441-1443` (＋ beside the current room, the new room's sheet open). This is an open item; merge #864 with or before #863.
- PR cites rerun: `map.tsx:233` (the `?? rooms().find(...)` fallback) and `mapedit.ts:154` (`return told.files?.find(...)`) match the head.

## Tests of the tests

- `bin/mutate_diff.sh origin/main` at the head: 21 mutants, red-narrow 17, NO-TESTS 4. This matches the handback's table (taken at 338b818).
- The NO-TESTS rows `mobile/app/tests/build_phone.ts:55-58` are acceptable: they are e2e test-file lines, as with #855's NO-TESTS rows. Their product red control is the `map.tsx:304`/`:427` inset rows, which go red-narrow in map.test.ts.
- Hand mutant: dropping `compiled()` at `Build.tsx:152` fails `mapedits.test.ts` "a written gesture dims the Book under Building… until the compile answers" (1 of 10). Reverted.
- The handback's hand mutant `compiling ||= ok -> false` is red. The `map.tsx:233` row covers the `plusses` fallback.
- Gap: no test feeds the Room sheet's ＋ a `/new` answer that carries `files` (B1).

## Findings

- **B1 blocker, `mobile/app/author/build/roomedit.tsx:176`.**
  - Cause: `run(() => ed.grow(...))` passes the file that `grow` now returns (`kernel/ts/play/mapedit.ts:154`). `run()` treats any string as a refusal (`roomedit.tsx:107`).
  - Scenario: an author presses `＋ east` on the Room sheet. The real `/new` answers with `files`. The sheet shows `areas/yard/rooms/room_3.json` at its top as a refusal in danger ink. `saved()` is skipped, so no Undo chip appears.
  - Proof: a reverted scratch test (the `/new` fake answers with `files`) showed `refused() === 'areas/yard/rooms/room_3.json'`.
  - No test catches it: the fakes at `roomedit.test.ts:42` and `:113` return no `files`.
  - Fix: discard the result as `map.tsx:226` does, e.g. `run(async () => void (await ed.grow(...)))`. Add a `files` answer to the ＋ test at `roomedit.test.ts:113`, and assert that there is no refusal and the chip appears.
- **N1 nit, `roomedit.tsx:61`, `Build.tsx:152`.** The dim clears early on any push, for example a late `{lint}` or `{checkpoints}` from the previous compile, or the `changed` SSE that arrives after the reply. Scenario: a quick second gesture shows its page undimmed while it builds. This is cosmetic: it never sticks.
- **N2 nit, `formwrite.ts:91`.** Form field writes go through `io.post`, so they dim the page too. builder-words.md speaks of a map gesture. Scenario: a typed description flickers the page. Confirm in #864 that this is intended.
- **N3 nit, `mapcontrols.tsx:13`.** The tip lingers after its control unmounts. Scenario: long-press ⌃, the room changes level, and the tip stays until the next press.
- **N4 nit, `map.tsx:228`.** `focusing(...).onFocus()` is called with a dummy handler to preset focus. It works, and the F3.4 assert in mapedits.test.ts holds it, but it reads as an event fired by hand. Scenario: a later change gives `onFocus` a side effect, and the preset fires it. Plainer: export a preset setter from the focus module.

## Re-check at `e1c151ae34cea06b2d5a18d120e26faed0febe86`

- CI at the head: ci, book-e2e and graph-diff all succeeded.
- Verdict: **APPROVE WITH NOTES**. B1 is fixed. N1, N3 and N4 stay open as nits (N4's preset now sits in `openNamed`, `roomedit.tsx:168`). N2 is settled by #864's rule.
- Each disposition was checked with a hand mutant in a throwaway worktree, then reverted. The clean run of the four files passed 53/53.
  - **B1, fixed.** `roomedit.tsx:178-184` wraps `ed.grow` in `openNamed`, which returns nothing, so `run()` sees no refusal. Red control: putting back `run(() => ed.grow(...))` fails `roomedit.test.ts` "＋ grows a new room…" (no refusal shown, the chip, the `def:` sheet on top). The default fake answers with `files`.
  - **#864 rule (the Room sheet's ＋ opens the new room named).** `openNamed` (`roomedit.tsx:167-169`) is shared by `map.tsx:227` and `room.tsx:211`. Back is not unit-tested; `tests/phone.ts:263` presses it after ＋ south.
  - **#864 S1 (press).** `mapcontrols.tsx:34` clears on press-out only a name that a hold set. Red control: an unconditional press-out fails `map.test.ts` "a held, hovered or focused control shows its name…".
  - **#864 S2 (Undo dims).**
    - The strip's Undo (`Build.tsx:194-196`) goes through `io.post`. Red control: back to `api!` fails `mapedits.test.ts` "the strip's Undo of a field write dims…".
    - Recent's Undo (`recent.tsx:46-52`) goes through `io.post`. Red control: back to `known.api!` fails `notebook.test.ts` "the edges…".
    - A lost reply still maps to not undone (`.catch(() => ({ ok: false }))`), and a refused undo sets no dim.
  - **Docs.** The builder-words.md hunk is reverted. The rules live in #864.

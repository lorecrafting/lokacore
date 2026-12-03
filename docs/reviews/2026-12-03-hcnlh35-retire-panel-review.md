# Review: retire tools/author-panel, Build is the only authoring surface (PR #860, loka-hcnlh.35, 6.8)

- PR #860, branch `builder/6.8-retire-panel`. Reviewed at `f00f6a864756a98a1a1be1d822e91293781df7a4`.
- Governing: the loka-hcnlh.35 brief; the owner's rule that everything needed to make a world is in Build; [cartridge.md](../system/cartridge.md) (author mode). PM rulings followed: `/set` lands in #858; `author_shell.test.ts` deleted; `mobile/app/book/tokens.ts:61-64` stays (loka-hcnlh.143); `uiSchema` drops `registry`; the designer owns the `book-ui.md:1336` text.
- CI at the head (`gh run list --commit f00f6a86…`): graph-diff success, book-e2e success, ci **failure**. The only failing test is kernel `every server route has a client caller or an exemption`, on `POST /set` (expected until #858).
- `/code-review medium`: reported in the PR body.
- Verdict: **APPROVE WITH NOTES**. Merge only after #858 is in and the route test is green. One should-fix (it may become a follow-up) and one nit.

## Must be true (written before the diff)

1. `tools/author-panel` is gone, and nothing imports it.
2. CI runs without the panel, and no workflow names it.
3. The editor gate checks `book` alone, parity rows lose `panel`, and every remaining check has a red control that fails.
4. No living doc links to the panel.
5. No authoring capability is lost: every panel feature has a Book home, except `/set`, which waits on #858.
6. `bin/author.sh` opens the Book (`?dev=1`) alone.

## Checks run

- 1 holds. No import of a deleted file is left. `git grep author-panel` outside the exemptions finds only `tokens.ts:61` (by ruling).
- 2 holds. `ci.yml` drops the panel's cache, tsc and smoke steps. The mise shim and Builder smoke stay.
- 3 holds. `elixir bin/red_controls.exs` exits 0, and all 16 `editor gate:` controls print `ok`. `bin/author_red_controls.sh` exits 0 while the PM's author.sh holds 19006.
- 4 holds. The remaining hits (HANDOFF.md:32, `docs/rnd/*-2026-11-*`) are history.
- 5 holds, with N1 as the exception.
  - All 277 registry keys have book create/edit/delete homes.
  - All 60 parity rows map to a book file.
  - The panel files with no row have Book homes: story checks are in `build/story.tsx`; quest, reaction and trigger use generic; AddMenu is `card.ts` cardMenu; scene choice words are `field.tsx` `/restructure`.
- 6 holds. `author.sh` starts the watcher and `npm run author`, then prints `:19006/?dev=1`.

## Tests of the tests

- `bin/mutate_diff.sh origin/main` gives 1 row, BASELINE-RED (`ui_schema.ts:75`, caused by the `/set` red). This matches the handback.
- Hand mutants:
  - `uiSchema` returning `{}`: `ui_schema.test.ts` has 2 failures (red).
  - `arms` set to `[n]`: the route test adds `POST /edit` and `GET /fights` (red). This reruns a PR-body claim.
  - Dropping `combat.tsx:24`'s `/fights` call adds `GET /fights` (red).
  - Dropping only the true arm in `arms` survives, because other callers cover `/restructure` and `/fights`. This is acceptable.
- Second PR-body claim rerun: `toolbox_page.exs --check` exits 0.

## Findings

- **S1 should-fix**: the postMessage bridge has no client left. Nothing sends `{loka:'author'}` any more, so `panel` (`mobile/app/author/panel.tsx:206`) is never set.
  - Dead code:
    - `OPS`/`tell`/`stateOf`/`onMessage`/`ready` at `panel.tsx:195-285`;
    - `todoHere` at `build/page.ts:25-27`;
    - `relays` at `prose_rules.ts:87`, now used only by its test;
    - `page.test.ts:277,297,310`, which pin output nobody reads.
  - Live harm at `build/page.ts:30-31`: `shortcut` calls `preventDefault` on Cmd/Ctrl + `.` `\` `/` every time, and on `k`/`e` whenever `palette.tsx` `took` declines (Build off, or Cmd-E with no selection). It then tells no one. Scenario: on Linux Chrome at `?dev=1` with Build off, Ctrl-K does nothing, instead of the browser's search.
  - Fix: delete the bridge and the `shortcut` swallow, or file it as a follow-up.
- **N1 nit**: Build shows no "~ N of M here" count. It is computed only for the dead bridge (`page.ts:25-27`). Per-file unwritten totals (Checks, Inspected) and the walk keys remain, so making a world does not depend on it.

## Re-check at bca70b4ae

The re-check covers `git diff f00f6a864 bca70b4ae` only: the fix 088d7572d, the comment edits, the designer docs (f3a12098d, 9738eae3e, 37d1df01f) and the merge of origin/main.

- **S1 resolved.** Removed:
  - `build/page.ts`: `tell`, `counted`/`todoHere`, the `shortcut` swallow and `recount`;
  - `panel.tsx`: `OPS`, `onMessage` and the ready post;
  - `prose_rules.ts`: `shortcut` and `relays`.
  - Callers checked: `Build.tsx` exports `{ api, start }`, and `panel.tsx` calls `build?.start()` with no argument.
  - `node --test author/page.test.ts`: 13/0.
  - Red controls:
    - Re-adding the Cmd/Ctrl-`.` `preventDefault` to `onKey` fails "with Build off, Ctrl-K and Cmd-. stay the browser's" (12/1).
    - Replacing `cancelAnimationFrame(frame)` in `stop` fails "a stop cancels the frame already asked for" (12/1).
    - Both mutants were reverted.
- **N1 resolved by removal.** book-ui.md no longer specifies the count.
- **Docs spot-check**: each rewritten rule matches the code.
  - cartridge.md:
    - Run fights: `combat.tsx:15`.
    - Replay: `tools.tsx:37`.
    - Drop it and go on: `strip.tsx:14`.
    - The cheats: `tools.tsx:257,264,276`.
    - Checks: `checks.tsx:15`.
  - book-ui.md:
    - Hold: `Build.tsx:45`.
    - Union branch names: `kernel/ts/play/ui_schema.ts:18-40`.
    - Beat `· unwritten` when a bound ref holds `~`: `story.ts:242-249` and `story.tsx:80`.
  - Comments: `map.tsx:144` and `scene.tsx:4` no longer cite the panel.
- `kernel/ts` `editor_routes.test.ts`: 2/0, now that #858 has merged.
- **N2 nit**: the header at `mobile/app/author/panel.tsx:1-2` still describes "the bridge an author page drives over postMessage". `:225` ("Serves the author panel page") and `:227` ("the bridge lives per game") are also stale. Scenario: a reader looks for a postMessage client that no longer exists. These are comment-only; fix them at will.
- CI at bca70b4ae (`gh run list --commit`): ci, book-e2e and graph-diff all succeeded.

**Verdict: APPROVE.**

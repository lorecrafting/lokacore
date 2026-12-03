# Review: Refusal rows in builder words open the field outlined; the strip says Playing the last good build (PR #850, loka-hcnlh.126)

- PR #850, branch `builder/126-refusal-at-field`. Reviewed at `5f07c4ce53d382dc7077d8a9671524d776ecd88d`.
- Governing:
  - [book-ui.md](../system/book-ui.md) "Author mode (dev only)", Checks;
  - builder UX audit (`docs/design/builder-ux-audit-2026-12-02.md` on main) F12.1, F8.3, F2.2, F8.2, and its "Proposed checks" line 324.
- CI at the head (`gh run list --commit 5f07c4ce5…`): ci, book-e2e and graph-diff all succeeded.
- `/code-review medium`: reported in the PR body (run twice).
- Verdict: **CHANGES REQUIRED** (one blocker, two should-fix, nits).

## Must be true (written before the diff)

1. A refusal row opens its file's sheet, scrolled to the field at fault and outlined; the label names the field in builder words, with no schema path or qualified ref.
2. A "names nothing that exists" refusal names the field and the bad key, for the refusals the compiler really emits (the audit's case: a shop offer's item, a resource).
3. The strip says "Playing the last good build" only while a refusal stands and a good build is being played.
4. A lint holds that builder labels carry no `prologue@`, `schemas/` or `.json`, with a red control.
5. Nothing reaches a player build; compile output is unchanged.
6. The outline is a mark of the refusal: it ends when the refusal does.

## Checks run

- 1 and 3 hold (unit rows in `author/checks.test.ts`, e2e `mobile/app/tests/build.ts`).
- 5 holds: `card.ts` and `compile_run.ts` are imported only by author code and their tests; `valued` only adds reads, guarded by `try/catch` (`compile_run.ts:103`). `kept` is a dev-server message field.
- 2 fails for the audit's case; see B1.
- 4 is met only for Checks rows; see S1.
- 6 fails; see S2.
- `bin/mutate_diff.sh origin/main` in a detached worktree at the head, exit 0: 9 red-narrow, 7 SURVIVED (`form.tsx:77,80,83`, `formwrite.ts:66,69`×2, `strip.tsx:38`; only the e2e reaches them), 8 NO-TESTS (`author.ts:168`, the e2e helper). Hand mutants with `bin/mutate.sh`, the e2e (`node tests/build.ts`) as the full command:
  - `author.ts` `kept: written !== undefined` -> `kept: true`: red-narrow (`kernel/ts/test/author.test.ts`), clearing the NO-TESTS row the PR left unmutated;
  - `strip.tsx:38` `&&` -> `||`: red-full (e2e).
- Reran two PR claims; both hold:
  - the `compile_run.ts:104` regex -> `/^\S+$/` control: red-narrow (`compile_run.test.ts`);
  - dropping `{...aiming(key)}` in `form.tsx`: red-full ("the field at fault is outlined").

## Findings

- **B1 blocker. The offer-item refusal names no key.**
  - `lib/loka/content/commerce.ex:37` emits UNRESOLVED_REFERENCE for an unstocked offer at `npcs/<npc>.shop`, not at the offer's `item`.
  - `valued` (`kernel/ts/play/compile_run.ts:95-104`) reads an object there and keeps no value. The row reads `npcs/smith: shop: This reference names nothing that exists…`, which is exactly F8.3's complaint. The outline lands on the whole shop.
  - The unit fixture (`mobile/app/author/checks.test.ts:14`) uses `npcs/smith.shop.offers[0].items[1]`, a path the compiler never emits (the stock path is `.shop.offers[i].stock.items[j]`, `commerce.ex:56`).
  - Run: `prices_sampler` copied to scratch, `fish_a` misspelt as the offer's `item`, `mix loka.compile --json`: the diagnostic's path is `npcs/fishmonger.shop`, and `valued` returns no value for it.
  - Required: the diagnostic the compiler emits for a missing offer item names the field and the key. Test it from a real compile's path, not a hand-written one.
- **S1 should-fix. The audit's lint is not there.**
  - Audit line 324 asks for a lint over builder labels (F4.2, F8.2, F12.3). The PR asserts only the Checks row text (`checks.test.ts`, one `doesNotMatch` in `tests/build.ts`). The PR body calls this "the audit's lint".
  - Scenario: a room's sheet and its "Referred to by" still show `prologue@0.0.1:room/room_4` (audit F4.2), and nothing goes red. The same holds for the keep-my-place notice (F12.3).
  - Fix: widen the check to those labels, or reword the claim and file a Beads follow-up for F4.2/F12.3.
- **S2 should-fix. The outline outlives the refusal.**
  - `aim.key` is cleared only by a successful write of that exact field (`mobile/app/author/build/formwrite.ts:69,84`). Undo from the strip, or a fix made in the file, clears the refusal, but the valid field stays outlined in warning ink (`form.tsx:76-81`) until the page reloads.
  - Probe: one assertion that the outline is gone, planted after `lastGood.waitFor({ state: 'detached' })` in `tests/build.ts:125`, failed ("outline cleared after Undo"). The e2e Undo path does not assert it.
  - Fix: clear `aim` when no standing diagnostic has that file and path, and assert it after Undo.
- Nits (author-side):
  - N1 `compile_run.ts:104`: the key regex admits `prologue@0.0.1:npc/npc_2` and `x.json`, so a row can show the very text the slice strips.
  - N2 `build.ts:124`: the `standing` comment says "as the badge counts", but the badge counts warnings too.
  - N3 `formwrite.ts:67`: `aim.due` stays set when `block` never draws the path (claimed or shape-less fields); the next sheet that draws it scrolls.
  - N4 parsing each diagnostic's file again in `valued`: accepted, author-only.
- Disputes:
  - The `schemas/` regex at `build.ts:90`: accepted; the only source is the fixed SCHEMA_VIOLATION row (`explain.ex:24`).

## Designer spec text needed (book-ui.md, not the developer's)

- Checks row format: `<file>: <field> <key>: <words>`. book-ui.md still says `<file>: <path>: <words>`.
- A refusal row closes the sheets and opens its file's sheet, folds open, the field outlined and scrolled to once; the outline ends with the refusal. book-ui.md says a refusal "opens its file, leaving the sheet open".
- The strip line "Playing the last good build", and an outline mark in BOOK-UI-COMPONENTS' author-mode marks.
- Whether `.json` stripping inside messages ("Add it to text") reads right.

## Re-check (fix commits `dbc86422f`, `a48fd13cd`)

- Reviewed at `a48fd13cd140b447ff0461e43de6eeb01756ca00`. CI there (`gh run list --commit`): ci, book-e2e, graph-diff succeeded.
- Verdict: **APPROVE WITH NOTES**.
- **B1 resolved.** `commerce.ex:37-39,115-121` adds `target` to the shop's UNRESOLVED_REFERENCE; the path stays at the shop, as [mechanics.md](../system/mechanics.md) (Fence, "stays UNRESOLVED_REFERENCE at the shop") requires.
  - Real compile: `prices_sampler` copied to scratch, offer `item` `fsh_x`, `mix loka.compile --json`, rows through `valued` + `checks`. Row: ``npcs/fishmonger: shop: Nothing defines the item `fsh_x`. Create it or fix the spelling.`` The outline lands on `shop` (spec path).
  - Red controls: `target` -> `%{}` fails `content_prices_test.exs`. Dropping the resolve guard (`if is_map(r)`) stayed green across all 100 shop tests. Fixed in place under [small should-fix](../WORKFLOW.md#small-should-fix), `c06a04d82`: one `refute` in `content_theft_test.exs` (another NPC's item carries no target), red under that mutant.
  - Other "names nothing" refusals: 5 sites have no `target`. `commerce.ex:58` and `death.ex:45,54` sit at a string field, so `valued` supplies the key. `death.ex:77` and `room_parts.ex:164` are left as they are (author-side).
  - Pins: no file under `protocol/`, fixture or conformance is in the PR diff. The diagnostic `path` is unchanged; only `data` was added.
  - Observation, not this slice: the same edit also gives a cascading SCHEMA_VIOLATION at `offers[0].stock`. Main gives it too.
- **S2 resolved.** `checks.tsx` `reheard` unaims a field that no row refuses. Unit test red under two mutants (skipped clear, inverted condition). The e2e assertion is at `tests/build.ts:125`, and book-e2e is green.
- **S1 resolved.** The comment at `checks.test.ts:6` now claims Checks rows only. The label lint is loka-hcnlh.131.
- **N1 fixed** (`compile_run.ts:104`, with two assertions). **N2 fixed** (`build.ts:124`). **N3 kept**: accepted, since `aim.due` persists only while the field is refused and `reheard` now clears it.

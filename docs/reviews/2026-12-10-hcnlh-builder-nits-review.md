# Review: Builder cleanups: retire chrome tokens, Build raw-values lint, hasOwn picks, panel comments, stop test (PR #889, loka-hcnlh.143/145/146/148/149)

- PR #889, branch `chore/builder-nits`, reviewed at `fdad753b336a51f90b283aba27bd0140800180cb`. One engine line (`kernel/ts/play/scene_lines.ts`), so one reviewer ([review count](../WORKFLOW.md#review-count)).
- Governing: [BOOK-UI-COMPONENTS.md, Design tokens](../BOOK-UI-COMPONENTS.md#design-tokens); `lib/loka/content/dialogue_links.ex` `unlinkable/3` (the compile's rule `picks` mirrors).
- CI at the head (`gh run list --commit fdad753b…`): graph-diff success; ci and book-e2e in progress.
- `/code-review`: no result in the PR body (nit).
- Verdict: **APPROVE WITH NOTES**.

## Must be true (written before the diff)

1. `picks('then', …)` leaves out exactly the dialogues the caller marks unlinkable (own keys), and offers every other dialogue, whatever its name, as the Elixir rule does (an Elixir map has no prototype).
2. Nothing in `mobile/`, `kernel/ts`, `tools/` or Storybook reads `tokens.chrome` after its deletion.
3. `mobile-book-raw-values` reports a raw value in `mobile/app/author/build/*.tsx`, Build has none left, and the two stand-ins draw what they drew before or a deliberate token value.
4. Each new test or check fails on its planted break.

## Checks run

- (1) `scene_lines.test.ts` passes at the head. Mutants: back to `!(k in unlinkable)` fails it; dropping the unlinkable filter (`true`) fails it. `dialogue_links.ex:407-417` returns nil for a target named `constructor`, so TS and Elixir now agree.
- (2) Text search over `mobile/` (stories, `.storybook`), `kernel/ts`, `tools/`: no `chrome.` token reader; the only namespace import of `tokens.ts` (`book/haptic.web.ts:3`) reads `haptic` only; `Tokens.stories.tsx:5` imports named exports, not `chrome`. Remaining `chrome.*` mentions are in the panel's ruling docs, which the PR marks as a record.
- (3) `ast-grep scan --filter mobile-book-raw-values mobile/app/author/build`: clean, no `ast-grep-ignore` in Build. Red control: the planted `'#fff'` is reported with the head's rule (1) and not with `origin/main`'s (0). `size.rule` is 1, identical. `size.touch * 2` is 88, not 80 (N2).
- (4) `page.test.ts` stop test: alone, fails on `main`, passes at the head; whole file 14/14. Mutant: `build/page.ts:92` `cancelAnimationFrame(frame)` removed fails it alone.

## Findings

- **N1 (nit, pre-existing, outside the diff): the same `in` class remains in `kernel/ts/play`.** `scene_trigger.ts:75` (`has`, `k in keys`) and `:54` (`detail in …`): probe `offers({points:{},actions:{},taken:{},named:{}}, 'sc', [{ref:'action:mine/actions/toString',kind:'action'}]).action` returns `[{"action":"toString","outcome":"success"}]`, a trigger with no room or detail that `scenes.ex:174-181` refuses. Also `story.ts:76` (`choice in d.choices`: a reaction on choice `constructor` links every dialogue), `palette.ts:52` (a text key `constructor` drops out of the palette), `lines.ts:52`. `story.ts:87,245` and `ui_schema.ts:55` take refs or schema names, not bare author keys. File in Beads; contrived names, so not this PR's.
- **N2 (nit): `mobile/app/author/build/tools.tsx:86`** `minWidth` goes 80 → 88 px; a sensible token stand-in, but the PR body does not say the field widens.

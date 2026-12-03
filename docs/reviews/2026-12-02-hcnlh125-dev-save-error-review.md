# Review: a dev save error shows its kind and message, with Try again (PR #849, loka-hcnlh.125)

- PR #849, branch `fix/125-dev-save-error`. Reviewed at `4030485590eb19dae20994d14a615223ccf8a045`.
- Governing: [book-ui.md](../system/book-ui.md) "Chapters, scenes and recovery" (book-ui.md:736-746); [save.md](../system/save.md) refusal table, `cartridge_error` row (save.md:38); `br show loka-hcnlh.125`.
- Why a record: the change is in the save-open failure path (`SaveError`, `detail`).
- CI at the head (`gh run list --commit 4030485…`): ci, book-e2e and graph-diff all succeeded.
- `/code-review medium`: reported in the PR body (1 important issue and 4 nits, fixed or kept with a note).
- Verdict: **CHANGES REQUIRED** (one blocker; it needs one test assertion to fix).

## Must be true (written before the diff)

1. In a player build (`dev` false), the screen is unchanged: a headline and at most one plain sentence, never a raw kind or message, and Try again only on the lock and the worker timeout.
2. In a dev build, any failure other than the lock and `cartridge_error` shows its kind and its message.
3. The lock still reads "Loka is already open in another tab." in dev.
4. `cartridge_error` keeps its own text and controls (save.md:38).
5. Start over appears only where `failed.startOver` allows it, and it always goes through `shell.confirm`. A pending Start over (`start_over_pending`) is never lost silently.
6. `dev` follows the same gate as `host.dev` (`?dev=1` on the dev-cartridge web build), never a release.

## Checks run

- Requirement 6 holds. `devClock` (`mobile/app/author/panel.tsx:32-34`) needs `EXPO_PUBLIC_LOKA_DEV_CARTRIDGE=1`, web and `?dev=1`. It is also the gate that sets `host.dev` (`App.tsx:98-99`), and a release build that bundles the dev cartridge throws (`App.tsx:58`).
- Requirement 1 holds. Without dev, `detail` gives the same result as main for every input: the only reordering puts `locked` before `message === kind`, and no kind matches the lock regex.
- Requirement 5 holds.
  - `App.tsx:286` still passes `shell.confirm(startOver)`.
  - The deviation is endorsed. A Start over drawn outside `failed.startOver` would do nothing (`session.ts:296`), which makes it silent, and the brief forbids that.
  - A pending Start over has `message: ''` (`session.ts:302`), so dev never offers Try again on it.
- `bin/mutate_diff.sh origin/main` in a scratch worktree:
  - The `SaveError.tsx:61` rows were red-narrow, the same as the PR table.
  - The `words.ts:59,61` rows were BASELINE-RED. The cause is the environment: `pass1_ui4.test.ts` needs mix deps that the worktree lacks.
  - The same three mutants run by hand against `save_error.test.ts` and `book/presenter.test.ts` were all red. The PR table holds.
- Hand mutants:
  - Dropping `dev &&` in `SaveError.tsx:61` or in `words.ts:59` is red.
  - Showing only the message (no kind) is red.
  - Dropping `&& failed.kind !== 'cartridge_error'` **survives** (finding 1).
  - Removing the `Set` dedupe or `.filter(Boolean)` in `words.ts:60` **survives** (finding 3).
- PR claims rerun:
  - Backed: the red control. With main's `SaveError.tsx`, `words.ts` and `App.tsx`, `save_error.test.ts` fails exactly 1 test. The cite `save_error.test.ts:69` is correct.
  - Not backed: two catches. The test does not catch "'undefined' is printed for an untyped failure" (finding 3). It also does not back "[Try again is] never offered for cartridge_error" (finding 1).

## Findings

1. **Blocker:** `mobile/app/SaveError.tsx:61`. Nothing tests the `failed.kind !== 'cartridge_error'` guard: the suite stays green when it is deleted.
   - The cartridge test (`save_error.test.ts:60`) draws with `dev` defaulted to false. A real `cartridge_error` only ever happens with dev on.
   - Scenario: an edit drops the guard, and a dev `cartridge_error` gains a Try again. The suite stays green, against save.md:38 ("the author fixes the files") and the PR's own claim.
   - Fix: give the cartridge label assertion `dev: true`.
2. **Should-fix (designer):** `docs/system/book-ui.md:747-751`. A developer wrote this sentence, but the designer owns the file. It also conflicts with book-ui.md:738-739, which allows a retry only "where a retry can clear the cause". The PR's own ponytail note (`SaveError.tsx:30-31`) admits a reload cannot clear a damaged or newer save. The issue asks for Try again, so the code stands, but the designer must rule on both sentences before merge.
3. **Nit:** `mobile/app/book/words.ts:60` and `save_error.test.ts:91,98-101`. Neither the dedupe nor the filter is tested.
   - `Array.join` already renders `undefined` as `''`, so the `!includes('undefined')` assertion cannot fail. `.filter(Boolean)` only strips a leading blank line.
   - The kind-only case asserts `/save_corrupt/`, which a doubled `save_corrupt\nsave_corrupt` still matches.
   - Fix: assert the exact text of both cases, or replace the expression with a plain conditional.
4. **Nit:** the "States" list in the `SaveError` doc comment adds "dev (kind and message)", but `stories/RecoveryPages.stories.tsx` has no dev story for it.

## Fix round re-check (2026-12-02)

- Reviewed `8fe4fab9d`, head `8fe4fab9d537575fefb3511daa8acf0e4b9a978d`. CI at that head (`gh run list --commit 8fe4fab…`): ci, book-e2e and graph-diff succeeded.
- Hand mutants, run against `save_error.test.ts` and `book/presenter.test.ts` (base: 23 pass).

1. **Blocker 1 fixed.** `save_error.test.ts:61-64` draws the `cartridge_error` with `dev: true`. Deleting `&& failed.kind !== 'cartridge_error'` (`SaveError.tsx:61`) fails 1 test.
2. **Finding 2 fixed.** The `book-ui.md` sentence is reverted: the PR no longer touches `docs/system/book-ui.md` (diff from the merge base). The designer writes the rule.
3. **Nit 3 mostly fixed.** `words.ts:60-62` is now a plain conditional. Dropping the `f.kind !== f.message` check fails 1 test (`save_error.test.ts:101-102` counts one `save_corrupt`).
4. **Nit (open):** `save_error.test.ts:95`. The fix removed `!untyped.includes('undefined')`, and now the check could fail. Dropping `f.kind &&` (`words.ts:60`) shows `undefined\ndisk I/O error` for an untyped failure, and the suite stays green (23 pass). The PR body still claims that it catches "'undefined' is printed for an untyped failure". Fix: assert `untyped === 'disk I/O error'`, or remove the claim. This is dev-only text and no fix round is needed.
5. Nit 4 (no dev story) is unchanged. The record does not hold it open.

Verdict: **APPROVE WITH NOTES**.

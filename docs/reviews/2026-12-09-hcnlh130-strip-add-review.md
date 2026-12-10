# Review: the Build strip's top-level Add, Checks N, timing on Tools (PR #881, loka-hcnlh.130)

- PR #881, branch `builder/130-strip-add`, reviewed at `8bd0c0a3e83b5a383233a34775c407f5481d36ff`. A Build behavior change with new entry points that write, so this record.
- Governing: [book-ui.md, Build: Undo, Checks, keep my place and Add](../system/book-ui.md) (lines 997-1021, 1557-1560); [builder-words.md](../design/builder-words.md) (line 185); [builder UX audit](../design/builder-ux-audit-2026-12-02.md) F2.1, F2.3, F2.4, F2.5, F2.6, F7.1, F8.1, F10.1, F13.1.
- CI at the head (`gh run list --commit 8bd0c0a3…`): graph-diff, ci and book-e2e success.
- Merge: `origin/main` (`dd203ebfc`) is an ancestor of the head; `git merge-tree` clean.
- `/code-review`: run by the developer at medium (1 fixed, 2 disputed, 1 left for the PM).
- Verdict: **CHANGES REQUIRED** (B1).

## Must be true (written before the diff)

1. Add opens one list in the audit's order: room next to this, person, item, conversation, shop, cutscene, rule, More….
2. Each row reuses the existing write path (room grow, Contents' New, the Person sheet's Add dialogue) and writes what its words say; Rule makes a reaction and opens it.
3. No timing on the strip; it shows on Tools' Play.
4. The phone strip is one row: Build, Add, Notebook, Map, `Checks N`.
5. The Notebook has no Checks tab; each Tools reader has a purpose line.
6. Held reads `Saving paused while you type`, and nothing shows with nothing pending.
7. The Person sheet has Shop, opening Fields with `Add mechanic…` open.
8. Every write compiles (a world state the compiler accepts).
9. book-ui.md and builder-words.md say what ships.
10. No player-facing words change.

## Checks run

- 1, 3, 5, 6, 7 and 10 hold. Shop sets the same menu id `mechanic.tsx:44` reads (`id(at, ['+mechanic'])`). The wide Checks fix (`Build.tsx:199`) keeps the stack and is tested (`wide.test.ts`).
- 2 holds except B1: room rows use `room.tsx` `find`, `roomedit` `grows`/`addTo`; person-held Conversation is `thing.tsx` `talk`; Cutscene and Rule are Contents' `made('cutscene')` and `made('reactions')`.
- 4 is not backed by any run (S1).
- 8 and 9 fail for the no-person Conversation (B1).
- Focused tests green at the head: `author/add.test.ts` 4/4; `author/build`, `author/tools`, `author/notebook`, `author/wide` 35/35.

## Tests of the tests

`bin/mutate_diff.sh origin/main` (`MUTATE_MINUTES=25`): 13 mutants, 12 run; 9 red-narrow, 3 SURVIVED, 1 NO-TESTS.

| Mutant | Result |
|---|---|
| `Build.tsx:199` `&& -> \|\|` | red (`Checks: the badge opens the list…`) |
| `Build.tsx:206` `=== -> !==` (More… opens the column when wide and shut) | **SURVIVED** (S2) |
| `Build.tsx:248` `>= -> >` | red (wide column) |
| `Build.tsx:272` `&& -> \|\|` (Held) | red |
| `build.ts:150`, `:151` `0 -> 1`; `:153` drop return (`count`) | red ×3 |
| `contents.tsx:34` `0 -> 1` (`toContents` lands on Story) | **SURVIVED** (S2) |
| `room.tsx:107` `=== -> !==` | red (Add's room rows) |
| `thing.tsx:109` `=== -> !==` | red (Person sheet's Shop) |
| `thing.tsx:129` drop `if (!file) return;` | **SURVIVED** (N2) |
| `timing.tsx:27` drop `if (!t) return null;` | red (`author/reading.test.ts`) |
| `tests/build.ts:79` `1 -> 2` | NO-TESTS (e2e file) |

## Findings

- **B1 (blocker)** `mobile/app/author/build/add.tsx:27,69`, `docs/system/book-ui.md:1017`, `docs/design/builder-words.md:185`. With no person sheet open, Conversation runs Contents' New dialogues (`made('dialogues')`). The starter binds `npc` and `roles` to the world's first NPC key (`lib/loka/content/starters/templates.ex:21,141-151`; `lib/loka/content/starters.ex:152-155,261-273`; pinned by `test/loka/content_starters_test.exs:418`). Scenarios: (a) a world with `ann` and `hen`, no person open: the row says `no speaker yet` and writes a dialogue spoken by `ann`; (b) a world with no NPCs: the row is pressable and the write is refused `no npcs yet: use New npcs first`. A speaker-less dialogue never exists: book-ui.md:1559 itself says the compiler requires `npc`/`roles`. `add.test.ts:103` mocks `/new` and cannot see the speaker. Fix: say the speaker the starter will pick (or grey the row with no NPC), and make the spec and words match; or grey Conversation like Shop with no person open. Also, F7.1's "turned on conversations" is not said on this path, as `made` skips `turned.add`.
- **S1 (should-fix)** `docs/system/book-ui.md:998-999`: "fit one row on a 390-wide phone" (F2.4, the core finding) is backed by no test or book-e2e artifact; the PR body defers it to book-e2e, whose artifacts hold no 390 strip screenshot. And `lastGood` (`Build.tsx:233`, "Playing the last good build") renders in the chip row while a refusal stands, which the spec's wrap exceptions (status, Undo, replay note) do not list. Scenario: a refused compile on a 390 phone wraps the strip to two rows against the spec. Fix: a 390 screenshot or test, and either list the last-good note among the exceptions or move it.
- **S2 (should-fix)** `mobile/app/author/build/contents.tsx:34` and `Build.tsx:206`: both mutants survive. More… landing on Story instead of Contents, or not opening the shut column when wide, goes unseen; `add.test.ts:107` checks only that `more` was called.
- **N1 (nit)** `Build.tsx:203`: `more()` calls `back('add')`, against book-ui.md:1020 "The Add sheet stays under the sheet a row opens, so Back returns to it". After More… on a phone, Back does not return to Add. Say More… is the exception, or keep Add.
- **N2 (nit)** `thing.tsx:129`: the `if (!file) return;` guard mutant survives (an author-side stale-file edge; the developer disputed it).
- **Q1 (question)** `starters.ex` `first` takes `List.first` of the sorted own files with no `abstract: true` filter. Could New dialogues name a template NPC the compile drops? Not checked here.

## Re-check of fix round 1

- Reviewed at `f5cfe0874bbe2ce865210b71f8cc85d7c4ae25bc` (one fix commit on top of this record). CI (`gh run list --commit f5cfe087…`): graph-diff, ci and book-e2e success. Merges cleanly with `origin/main` `dd203ebfc`.
- Verdict: **APPROVE**.

| Finding | Disposition | Proof |
|---|---|---|
| B1: no-person Conversation says `no speaker yet` but writes the first NPC | Fixed: greyed `open a person first`, like Shop (`add.tsx:68`); `no speaker yet` gone from code, book-ui.md:1016-1018 and builder-words.md:184-185 | Mutant restoring `made('dialogues')` there: `add.test.ts` red (`Conversation with undefined`). The test also covers a stack with no person sheet (`['room:hall', 'def:x']`). |
| S1: one row at 390 unbacked; `lastGood` wraps unlisted | Fixed: `tests/build.ts:23-29` asserts the five chips share one `y` at 390 and 1280; `lastGood` added to book-ui.md:999 | book-e2e green at the head. The planted three-chip red is the developer's report; not rerun here (Playwright, shared machine). |
| S2: `contents.tsx:34` and `Build.tsx:206` survived | Fixed: `wide.test.ts:205-229` | `Build.tsx` `===`→`!==`: red (`the column opens`). `contents.tsx` `tabs[0]`→`tabs[1]` red by a TypeError (Story's reader lacks fixture data), but a real kill: `tabs[2]` and `tabs[4]` fail on the tab assertion (`actual: 'World'` / `'Tools'`, expected `'Contents'`), and `tabs[3]` also throws. The assertion is there and reached whenever the wrong tab renders. |
| N1: More… closed Add | Fixed: `back('add')` removed (`Build.tsx:202`) | Mutant re-adding it: `wide.test.ts` red (`Add stays docked`). |
| N2: `thing.tsx:129` guard | Left (author-side edge, nit) | — |
| Q1: `first` ignores `abstract` NPCs | Filed as loka-hcnlh.156 | — |

- Focused tests at the head: `author/add.test.ts`, `author/wide.test.ts` 7/7.
- No new findings in the fix diff.

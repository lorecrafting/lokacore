# loka-hcnlh.184.46 and .44: Simulate fights for one person, and words in place of text keys, independent review

- PR #955, branch `builder/rough-spots`, reviewed at `d8c9ac7ee4f8efa034f8f5274fd5ce52f4c3301c`. The head moved to `1e0eacaba` during the review: one assertion fewer in `generic.test.ts`, read, no objection (the stub now answers for that person alone).
- Governing: [fight matrix](../system/cartridge.md#fight-matrix-and-encounter-rating-balance-tool-7), [book UI](../system/book-ui.md), Text keys, and Combat and Schedule blocks.
- CI at `1e0eacaba`, looked at once: `graph-diff` green, `ci` and `book-e2e` running.

## Must be true

1. One person's fights hold that person and the spawns that make them, nobody else, with the whole run's numbers.
2. The shares split the targets exactly, and joined they stand in one run's order, also with more shares than targets.
3. A share that fails or times out is never shown as a complete answer.
4. Words typed for a text key go to `text.json` under that key; everything else goes to the thing's own file.
5. A field that is a key on purpose still shows its key, and the specification says what the page does.

1 to 4 hold in the code; the tests do not hold 1 (B1) and 3 (B2). The second half of 5 fails (S1, S2).

## Findings

- **B1 (blocker, test only)** `kernel/ts/play/fight.ts:43`, `kernel/ts/test/blocks.test.ts:109`: no test holds that a person's key is matched whole. With `ref.endsWith(only)` for ``ref.endsWith(`:npc/${only}`)`` all of `fight.test.ts` stays green, and on the showcase Simulate fights for `wight` also answers `attic_wight`, `chief` also `cellar_chief`, `boar` also `tilt_boar`. The old `blocks.test.ts` case had `old_warden` beside `warden` for this break; it went with `fightOf`, and the match moved to `fight.ts` without it. The head is right. Add a target whose key ends in another's to the new test.
- **B2 (blocker, test only)** `kernel/ts/play/reports.ts:45`: no test covers a failed share. With `if ('why' in p) continue;` `fight.test.ts` and `live.test.ts` stay green; one share past 90 s would then leave its quarter of the targets out of a weapon's answer, with nothing said. The head is right (it returns the reason). Test the join with one `{ why }` among its parts.
- **S1 (should-fix, specification)** `docs/system/book-ui.md:1224`: "The `Fields` sheet shows the key" is now false for every kind, and so is the comment at `mobile/app/author/build/first.tsx:32`. It was also the way to give a thing another key. On the showcase `goblin`, `tilt_goblin`, `cellar_goblin` and `den_goblin` share `npc.goblin.short`: renaming one in `Fields` renames all four, the page does not say so, and `name` is required, so it cannot be removed and typed anew. The kinds in `READS` were already so. Correct both lines; whether Build should say that a key is shared, or let a thing leave it, is the PM's to decide, not this PR's to build.
- **S2 (should-fix, specification)** `docs/system/book-ui.md:1521-1527`: stale. An attack now shows the person's own rows and those of each spawn that makes them, and the lines quoted, `not a fight target…` and `no fight targets in this world`, are now `It has no attack, or no life at the start, and no spawn makes it.` and `Nobody in this world can be fought.`
- **N1 (nit)** `mobile/app/author/build/first.tsx:25`, `mobile/app/author/build/cutscene.tsx:55`: `words: textWords` repeats what `atOf` now sets; delete it (`inner` is then `raw`).
- **N2 (nit)** `kernel/ts/play/fight.ts:1`: the usage line leaves out `--wield`.
- **N3 (nit)** PR body: "about 17 to 20 s, from 32" was not reproduced on a busy M1: 33 and 39 s in four shares, 50 s in one run (`training_sword`, showcase). Faster, but by less under load. No `/code-review` result is given.
- **Q1 (question, by reading)** `mobile/app/author/build/combat.tsx:24`: any write brings the button back while the old run's four children go on, for up to 90 s, so a second press makes eight. Before, it was two. Is that acceptable on the M1?

## Evidence

- `fight`, `blocks`, `live`, `generic`, `sheetuse`, `shop` and `sentence` tests green at `d8c9ac7ee`.
- Showcase, 43 people and 16 targets, 2 seeds, 15 rounds: each person's own run equals their rows in the whole run; together they cover all 16; no armed person is without a target; with and without `--plain` the output is the same; 2, 4 and 50 shares joined equal the whole run.
- Through `numbers`, under load: `raider` 2.3 s; `goblin` 2.2 s, its spawn's rows; a key nobody has, an empty list in 0.8 s.
- Breaks planted from green and restored. Caught: the spawn filter dropped, the person filter dropped, a share that takes only its first target, the join out of order, `atOf` without `words`. Not caught: B1, B2, and `--plain` left out, which changes only the time.
- `one_fight.ts` read against the old `fight.ts`: the same logic but for the `plain` guard.
- By reading: words are taken only for fields the schema claims as `TextKey`; a key `text.json` lacks shows as unwritten and typing makes it; while `text.json` is unread the key shows and takes no writing. Every value in the showcase's `text.json` is a string.

Not checked: a browser or phone; a share timing out for real; the full suites and type checks (CI); cartridges other than the showcase and the tests' own.

Verdict: **CHANGES REQUIRED**. No wrong behaviour was found; two test cases and two specification passages are missing.

## Re-check at `2e148bf5ebe956c05f21ae965245a42be57e8922`

Read: `d8c9ac7ee..2e148bf5e`.

- **B1 closed.** The planted `endsWith(only)` now fails `fight.test.ts` ("a whole key, not its end").
- **B2 closed.** The planted `continue` past a failed share fails it, and so does a join out of order.
- **S1, S2 closed.** Both passages and the comment say what the pages do. Saying that a key is shared, and leaving it, are in loka-hcnlh.184.24.
- **N1, N2 closed. N3** goes to the PR body, not seen here. **Q1** accepted by the PM: author-only, ended by the 90 s limit.
- **B3 (blocker, new in the fix)** `kernel/ts/play/reports.ts:48`: `npm run typecheck` in `kernel/ts` fails, so CI's kernel job will: `error TS7034: Variable 'reports' implicitly has type 'any[]'`, and TS7005 at line 54, as `joined` now reads `reports` inside a callback. With the `reports.ts` and `fight.test.ts` of `d8c9ac7ee` it passes. `const reports: FightsReport[] = [];` was tried and passes.
- **N5 (nit)** `kernel/ts/play/fight.ts:47`: the whole-key test covers people only. `plan.npc.key.endsWith(only)` leaves `fight.test.ts` green; one more line, a cut-off key asked of `encounters`, would hold it.

Evidence: `fight`, `blocks` and `live` 28 tests green; the app's `generic`, `sheetuse`, `shop`, `sentence`, `scene` and `cutscene*` 883 green; the app's `tsc` clean. Every break was planted from green and restored.

Not checked: a browser; the full suites; CI, as this head is not pushed.

Verdict: **CHANGES REQUIRED**, for B3 alone.

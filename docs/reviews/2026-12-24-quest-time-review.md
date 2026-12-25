# loka-mgcff: a quest's times say which clock they are on, independent review

- PR: #966, branch `builder/quest-time`; commit reviewed `28aa040c846b8aecb524c24285d378648d485132`
- Governing: [Book UI, author mode](../system/book-ui.md#author-mode-dev-only), `kernel/ts/src/view/quest_journal.ts` `hint`, `kernel/ts/src/mechanics/quest/lifecycle.ts` `begun` and `stamp`
- CI at that commit, looked at once: `ci`, `book-e2e` and `graph-diff` passed

## Must be true

1. A hint is said never to show exactly when the engine never shows it, for an extending quest too; nothing is said of a limit with `at`, or with no real clock.
2. Game time is said in the world's own hours, real time in real seconds, and no real time where there is no `time_policy`.
3. A new limit is a whole number of the calendar's days, valid at any rate, and never replaces a limit the file has or inherits.
4. Each sentence is true and reads right with one hint and with several, at both stages, and in the `Walkthrough`.
5. The tests fail when one of these breaks, and the docs say the same.

## Findings

**S1 (should-fix)** `mobile/app/author/build/questsaid.ts:116`: a hint for once the goal is met is never said to come too late. Limit 86400 at rate 50 (28.8 real minutes), one `objectives_met` hint after 30: the page says only `After 30 real minutes, a hint: “…”.` The engine never shows it, because that stage starts no earlier than the quest does. This is the trap the change is for, and `docs/system/book-ui.md:1311` states the rule for every hint. `after >= ends` is safe to say here. It misses some: with the goal met at 5 minutes and a limit of 40, a hint after 35 is not seen either.

**S2 (should-fix, test only)** `mobile/app/author/build/questsaid.ts:45`: with several hints, `>=` changed to `>` leaves both suites green. Limit 86400 at rate 60, hints after 5 and 24: the page would stop saying that the second is never seen. `questsaid.test.ts:47` pins the equal case for one hint only. The code is right; it needs one assertion.

**N1 (nit)** `mobile/app/author/build/questsaid.ts:135`, `mobile/app/author/build/questwalk.tsx:114`: `dur` (`mobile/app/book/words.ts:68`) counts 3600 units to an hour, whatever the calendar says. In the test's own world (100 units an hour, 10 hours a day) the new default of one day, 1000, reads `17m of game time`. The helper is older than this change and the player's Book uses it too, but `of game time` is now a claim. No sampler with such an hour has a time limit.

**N2 (nit)** `mobile/app/author/build/questsaid.ts:50`: hints after 1 and 5 with a limit of 3000 at rate 50 read `Time runs out before the 1 minute are up.`

**N3 (nit)** `mobile/app/author/build/questsaid.ts:136`: a limit of 60 at rate 200 reads `about 0s of real time`.

**N4 (nit)** `mobile/app/author/build/questwalk.tsx:43`: the `Walkthrough` line gives game time only, while the PR body says a limit says both. No test reads the line: `game` changed to `real` in it stays green.

**N5 (nit)** The PR body gives no `/code-review` result.

## Evidence

- On the engine, with a scratch test over the compiled quest sampler (rate 50, limit 120000, so 40 real minutes) stepped a minute at a time: an `active` hint after 39 is seen at 39; after 40 or 41, never. With a limit of 120001, one after 40 is seen and one after 41 is not. The page's rule agreed in all six cases.
- The same for the goal met at 5 minutes: an `objectives_met` hint after 34 is seen at 39; after 35 or 36, never. Met at 1, one after 40 is never seen.
- `after >= limit / rate / 60` against the engine's whole-number comparison: 2 million random cases on and beside the boundary, no mismatch.
- The default is a safe whole number of days lasting an hour or more at rates 1 to 1e9 and days of 1, 1000, 2400 and 86400 units. Only at the largest rate the schema takes (2^53 - 1) is it not a safe integer. By reading: the Add is not offered where the file has a limit or inherits one.
- By reading: an extending quest is judged on the merged quest, and a limit with `at` says `at a set time` and nothing of hints.
- 15 breaks planted one at a time from a green run (29 tests) and restored: 13 caught, among them the one-hint boundary, `/ 60` and `/ rate` dropped, `ceil` to `floor`, the one-day floor dropped, the rate dropped at each call, and the child's own file read for the merged quest. The two that survive are S2 and N4.
- The added sentences in `docs/design/builder-words.md` match the code.

Not checked: the page in a browser, the full gate, and a quest begun by a job while a long absence is caught up, where `begun` moves an already past limit to the next advance.

Verdict: **APPROVE WITH NOTES**

## Re-check at `2b2f29bf59dd1efff3de4b010005a5f092d09bf3`

Only the change since `28aa040c8`. CI was looked at once, just after the push, and had not finished.

- **S1 closed.** `goalSaid` takes the rate, and both stages use one `lasts` (`mobile/app/author/build/questsaid.ts:35`). The limit is a safe bound for a goal met later: it may miss a late hint, and never calls one late that shows. The page's only call passes the rate (`mobile/app/author/build/questpage.tsx:131`).
- **S2 closed.** `>=` to `>` with several hints now fails `questsaid.test.ts`.
- **N2 closed.** `Time runs out before the hint after 1.` reads right; `docs/design/builder-words.md` has the new sentence and no old one is left.
- **N3 closed in the code.** 60 at rate 200 now gives `1s`. No test holds it: `Math.ceil` back to `Math.round` (`questsaid.ts:143`) stays green, as 90 at rate 20 is 5 either way. **N6 (nit)**: one case, 60 at rate 200, would.
- **N4 closed.** The PR body now says the `Walkthrough` gives game time alone. Its wording there still has no test.
- N1 and N5 are left as they are, by the author's choice.

Evidence: 29 tests pass and the app type-checks. Eight breaks planted one at a time and restored: seven caught (the boundary, either stage without its limit, the page's goal without the rate, `/ 60` dropped, `ceil` to `floor`, the last late hint named for the first); the one that survives is N6.

Not checked: the page in a browser, the full gate, the outcome of CI at this commit.

Verdict: **APPROVE WITH NOTES**

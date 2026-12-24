# loka-hcnlh.184.43: no one who walks in while the player is away starts a fight, independent review

- PR #953, branch `kernel/away-attack`, reviewed at `4299d56636882cc5a9461597b08a7f9fe3f6eda1`.
- Governing: [decision](../decisions/pm-decision-no-attack-while-away-2026-12-24.md), [mechanics, On arrival](../system/mechanics.md#standing-and-disposition-toolbox-rows-15-and-g11), [save, Durable elapsed sessions](../system/save.md#durable-elapsed-sessions).
- CI at that head: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. Every elapsed step that settles time away carries `away: true`; time in play does not.
2. The kernel leaves out only the new arrival fight. Schedules, statuses and a fight already open run on.
3. The flag is in the receipted and digested command, so a retry, a cold reopen and a trace replay decide the same.
4. The schema change is additive, on `elapsed` only, and `kernel_api` is raised.
5. The docs say what happens.
6. The test goes red when any of these breaks.

1 to 4 hold as far as checked, with one edge of 1 in N1 and one in Q1. 5 holds but for N1 and N2. 6 fails in S1.

## Findings

- **S1 (should-fix, test only)** `mobile/authority/local-story/combat_schedule.test.ts:206`: the `closed` case does not test a reopened driver's first pulse. Without `recap_after_minutes`, opening itself pulses `resume` (`authority.ts:133`), so the test's `pulse('active')` comes after the gap is settled. Two breaks in `elapsed.ts` stay green here and in `elapsed-driver`, `elapsed-resume` and `open_catch_up`: `private away = false` (line 84), and `this.away = resumed || ...` in place of `!live || ...` (line 129). In a cartridge with a recap, where opening does not pulse, a first `active` pulse then settles the gap unmarked: with the second break the rat attacks the absent player; with the first, a catch-up cut short by closing the app goes on unmarked. The head is right in both (run), and the App's own first pulse is `resume`, which hides both, so no player meets this today. Author `recap_after_minutes: 1` in the test's cartridge, and add a case that closes in the middle of the 20 hours and reopens with `active` pulses. Tried, 9 lines: green at the head, red for each break.
- **N1 (nit)** `docs/system/save.md:323`: "a step of session time carries none" is not exact. Session time still owed when the app closes is settled marked at the reopen. Run: an `active` pulse over 3700 s whose COMMIT fails, the process ends, and the reopen settles the same span with `away: true`, so the rat who came in it does not attack. The behaviour is sensible; say that a reopen marks whatever was still owed.
- **N2 (nit)** `docs/system/mechanics.md:2612`: the new sentences sit before the feature's own closing "kernel_api 1.162", which now reads as the version of "A fight already open runs on".
- **Q1 (question, not from this PR)** `mobile/authority/local-story/elapsed.ts:129`: after a stall with the tab visible, a press that runs before the App's next tick settles the gap as session time, uncapped and unmarked, and an arrival in it attacks (run on the host: a press after an unpulsed gap). The cap has the same hole at the base, and the overdue timer normally runs first. Not seen in a browser.

## Evidence

Runs on the real driver and SQLite, each save then cold reopened with its receipts replayed (but for the press after a stall and Start over):

- **Marking.** A press while a `resume` is armed behind a lost COMMIT: marked, no fight. A failed or lost COMMIT, in the same process or reopened, with the arrival in the segment after it: a marked span stays marked to its end, and an unmarked one stays unmarked in the same process. Start over in the same process: the new run's play is unmarked and the rat attacks. A first open credits nothing.
- **Command id.** The same span was delivered under one id with both flags only after a failed COMMIT and a reopen (N1): no receipt existed, so no conflict; the trace keeps the failed and the committed entry. After a lost COMMIT the receipt and checkpoint are both there, and the span is not sent again. By reading, only a trusted `story.elapsed` caller could meet a conflict.
- **Coalescing.** A marked and an unmarked tick merge, and the row takes the newest flag. Only ticks that did nothing but move the clock merge, so nobody arrived in them: it cold reopens.
- **Trace replay.** Traces of saves with marked, unmarked and merged spans replay identical (7 and 32 commands). A trace with a failed entry is refused, as before this PR.
- **Other openers.** By reading, every other way to open an encounter (a move, Sleep, a cast, Attack, an expedition's hound) needs the player's command; schedules, `npc.move` and a copy's wander all go through `met`. A fight open at the leave runs on, and a second arrival did not change it (run).
- **Breaks planted from green and restored.** Five caught: the debt's mark dropped, the mark never cleared, a resume counted as play, the kernel ignoring the flag, the delivery dropping it. The other two are S1.
- `combat_schedule`, `coalesce`, `elapsed-driver`, `elapsed-resume`, `elapsed` and `trace_refused` green.
- Not checked: a browser or phone (the App's pulses by reading only); the full suites (CI); an old save's upgrade beyond the existing test.

Verdict: **APPROVE WITH NOTES**. The behaviour is right in every run; S1 is a small, test-only change.

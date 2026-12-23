# loka-hcnlh.184.16: Day forecast, independent review

- PR #942, branch `builder/day-16`, reviewed at `7565b4e9b3081aa88aee43cdaa6bd3e91162bc9e`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Day forecast), [book-ui.md](../system/book-ui.md) (Day forecast), [builder-words.md](../design/builder-words.md) (ruling 9), `mobile/authority/local-story/elapsed.ts`.
- CI at this head: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. The forecast equals the day as the host then plays it, from any state the player can be in.
2. Opening it never changes the playtest or its recorded steps.
3. A press always ends, at the pressed hour, and its steps replay alike.
4. No line states something false, shows `~` or shows a raw key.
5. Other places where `act` is drawn look as before.

2, 3 and 5 hold as far as checked below. 1 holds but for the order of told lines within one hour (N3). 4 does not: `~` is shown (S1).

## Findings

- **B1 (blocker, test only)** `kernel/ts/play/day.ts:153`, `kernel/ts/test/day.test.ts`: nothing tests that the day has 24 hours. With the loop ending at `first + hours - 1`, all 7 tests stay green. The 24th hour matters: at 08:00 in the schedule sampler the forecast is that Maud comes at 12 and leaves at 8 the next morning, and the 8 is the hour that would vanish. One assertion of that day is enough. The code is right today.
- **S1 (should-fix)** `mobile/app/author/build/day.tsx:64` and `cut` (`:44-47`): a person or item whose name is not yet written is drawn as `~`, against ruling 9 ("never a shown `~`") and the file's own comment. Build gives every new person and item that name (`kernel/ts/play/seed.ts`).
  - With Tam's short name `~`, the open forecast in `warden_gate` reads `10:00 ~: leaves for mill` and `15:00 ~: comes in`.
  - `cut` tests only the whole line, so a told line around such a name passes it: the ambient emote sampler with unwritten names forecasts `~ hums.` (read from the kernel's output and `cut`, not drawn).
  - No test covers this: `cut` without its `unwritten` branch leaves `mobile/app/author/day.test.ts` green. Say the key or `unwritten` for the name, and add a test row.
- **N1 (nit)** `docs/design/build-open-page.md`, Day forecast: still says the forecast tells "which rules the hour can start" and "Tap a line: its home". No rule is listed, and only a person's or item's line opens a page.
- **N2 (nit)** `docs/system/book-ui.md`, Day forecast: "says when a door, a sound or the season changes". A sound that starts is told; one that ends is not.
- **N3 (nit)** `kernel/ts/play/day.ts:43-44`: "one step said the same in every room of every sample world" holds for the fresh worlds measured, not for later ones. In `elements_sampler`, played on, two told lines of the same hour ("You are no longer stunned.", "You are no longer shocked.") come in the other order than the host gives them. Same lines, same hour.

## Evidence

- Forecast against the day played with the host's stops, as `elapsed.ts` makes them, comparing every hour:
  - every room of 49 clocked sample worlds, at 0 and 777 minutes: 392 runs, no difference. Four worlds (damage, derived, durability, ranged samplers) refused the time while being aged to 777 minutes; why was not looked into.
  - after random play, 48 clocked sample worlds: 2924 states, 2 differences, both N3.
  - after random play, the showcase: 384 states, no difference.
  - In no state did the forecast change the world it was given. Play reached people coming and going, several at once, the sky, doors, room words, told lines, and endings by a fight and by being moved. It did not reach a sound, someone hidden or shown, or a refused wait; for those there are only the PR's tests and reading.
- The press, on a real SQLite session in the showcase with the real `advanced` and `replay` and a copy of the page's `advance` loop, at clock rates 7, 50 and 1440, two starting times for most rooms: 25 passes each, no refusal, the pressed hour reached (up to 58 s past it when the clock is not on a whole minute), and all steps replayed to an identical state. By reading it cannot hang: each pass moves the clock or returns. Rate 1 was not seen to finish.
- Ten planted breaks, each run against the test file of its own module and reverted. Seven were caught: hidden told as leaving, the moved check skipped, cues repeated, one jump in place of hourly steps, the press stopping after one hour, no cache, the no-clock guard dropped. Three were not: B1, S1's, and `advance` without its refusal check, which changes nothing seen because the clock check also returns.
- Names: people merge into one line only when they share one text key, so two different people of the same written name are not merged.
- `act.tsx` `maxWidth`: callers in wrapping rows, plain rows and the strip read; none looks worse for it. Not seen in a browser.
- `bin/check_as_never.sh` passes; both day test files pass at this head.
- Not checked: the browser suites locally (hosted CI ran them), screenshots, and the PR's timing claim (about 100 ms typical, 240 ms at worst). My own figures were higher (showcase median 419 ms, worst 1608 ms) but taken on a heavily loaded machine, so they neither confirm nor refute it.

Verdict: **CHANGES REQUIRED**

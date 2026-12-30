# loka-325f8: the ending's second half, engine part (shop rows, Checks' two answers, the closed view), independent review

- PR #998, branch `builder/close-the-book-pages`, reviewed at `7b711e7d69fdede37d9912bc84ec5f4414c801ca` (merge base `4b77c847f`).
  The Book's pages and Build are another reviewer's half.
- Governing: [The story's end](../system/mechanics.md#the-storys-end-loka-325f8), [decision](../decisions/pm-decision-story-ends-2026-12-29.md),
  [Builders' Guide](../BUILDERS-GUIDE.md) ("Checks says so while no rule leads to the ending or the player cannot get to it").
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true (written before reading the code)

1. A shop row is available exactly when the press succeeds, in every state. Holds.
2. Checks never says a world that can be finished cannot be. **Fails: F1**, and rarely N1.
3. A closed save shows no action, shop or service, reopens the same, and looking writes no row. Holds.
4. The differential covers the changed rule files. Holds.
5. The docs match the code. Holds but for N2.

## Findings

- **F1 (blocker)** `kernel/ts/play/mend.ts:28`, used by `ending` at `:39`. A room the player reaches only by a transport or a death
  shrine is taken off the shut list, but the rooms beyond it, through plain exits, stay on it. An ending there gets "The ending cannot
  be reached". Two sample worlds, changed in a scratch copy, compiled, then played to the close through the real host:
  - `fast_travel_sampler`, the lane's south exit cut and the rides' own condition removed, a room `den` east of `south_post`, the closing action in `den`. Checks:
    `rooms: [den]`, `unended: [the rule]`. Played: ride south, east, close. Accepted; the afterword shows.
  - `recap_sampler`, the shrine moved to `garden`, which is cut off from the hall, `den` east of it, the player at 1 hp. Same answer. Played: die, wake at the shrine, east, close.
    Accepted; the story is closed.

  It blocks nothing, but it tells the author that a sound ending is broken. The older line on `den` itself ("room cannot be reached") is
  wrong for the same reason and predates this PR. Fix: spread reach from the `works` rooms through their exits before calling a room
  shut, with one test on such a world.
- **N1 (nit)** `kernel/ts/play/mend.ts:66`. `on.check` looks only at scripted actions. When a talk's choice makes a check with the same
  key as an action in a shut room, `unended` is given although the talk can bring the ending. Shown with `mend` on a hand-built world.
- **N2 (nit)** `docs/system/mechanics.md:1101`, "each row carries the code that command is refused with": true of the bare command
  (`invalid_state`). The host refuses the same press with `unsupported_capability`, seen asleep and in a fight.

## Looked at hardest

1. **Shop rows.** `standing_sampler`, buy and sell, a fresh host for each press: awake, resting, sitting, asleep, slept then stood, in a
   fight, after a death with waking, and with a hostile keeper. No row was offered and then refused, and none was barred that a press
   would pass. `shop()` is the only production caller of `shelf`. The probe that found the bug, seeds 4, 5 and 6, 150 presses each
   with a reopen every 50: nothing offered was refused. The shop has no opening hours and no sleeping keeper.
2. **Checks.** No false `endless` was found. A rule can close the story only on an action, a check or a choice, so a story point, a
   cutscene or a timer cannot bring the ending (such a rule does not compile). Schedules, patrols and people sent by a rule count.
   A locked way whose key cannot be had is refused by the compiler.
3. **Closed save.** Five worlds with the ending joined on. No action, shop or service, and nothing marked available; the same view
   after 50 hours away. Looking again changed no table. The elapsed pulse moves only its clock row, and a refused press writes only its
   receipt. The view data still holds the place and who is there; whether the Book draws them is the other half.
4. **Differential.** By reading: `gameView` is among the recorded doors (`kernel/ts/elixir/record.ts:22`), and the `kernel` job in CI
   replays them through `bin/rules_elixir.sh`. `mend.ts` is an author's tool, is not translated and needs none.

## Run

- `mend`, `showcase_social` and `standing` tests: 29 pass. `ending.test.ts`: 9 pass.
- `bin/mutate_diff.sh` on the five engine files: 24 mutants, 22 red, 2 survived, both in `kernel/ts/src/view/services.ts` (`:19`, `:21`).
  The script had not picked the tests that cover them. Planted again by hand, `showcase_social`, `standing`, `prices` and
  `ending.test.ts` turn both red. No real survivor.

## Not checked

The Elixir replay on this machine; a press while lying dead and a keeper who is away (by reading only); an attacked keeper (the probe
could not set it up); a rule whose `when` can never hold (a declared limit); a browser or a phone; any full suite.

Verdict: **CHANGES REQUIRED** (F1; a small change to `mend.ts`; the shop, view and rule code need none)

## Re-check at `20e7a0111816576e9875fcfccb247b9550db94bc`

Read: `f777e0ebc`, `3dd999240`, `20e7a0111` and the merge `a23d706c8`. The merge equals git's own merge of its parents: nothing was resolved by hand.

- **F1: fixed.** Both worlds compiled again and played to the close; Checks is silent on both. With the way from the shrine, or from the ferry's far post, to
  the ending's room cut, the ending is reported again. Each of the four words of `BRINGS` taken out by hand turns `mend.test.ts` red.
- **N1: fixed.** A check made by a talk's choice counts; red with that line removed.
- **N2: fixed.** The text and its cite (`resolve`, `kernel/ts/src/commands/invocation.ts:113-119`) match the code.
- **The refusal's four moments** (`lib/loka/content/explain.ex:149`): the picker's words, held by a test. Worlds for each, open and with a named
  action, check or answer, with a witness and on an act that takes time, compiled and closed through the host. A step after a `wait` is refused,
  with its own clear message. `Fen_%28place%29` compiles, raw brackets are refused, and by reading the Book's `LINK` takes the escaped address whole.
- **Afterword lines** (`mobile/app/author/build/checksaid.ts:89`): numbered by their place after one is removed (test; red with the place off by one).
  By reading, a press on an unwritten one opens its box on the Text page, not its pencil in World settings; the PR says so as a known limit.

New:

- **N3 (nit)** `kernel/ts/play/mend.ts:17`. A ride, pool, arrest or shrine counts as reached though the player may never meet it. With the scratch shrine
  world's only cause of death removed, the ending past the shrine cannot be reached and Checks says nothing. A missed advisory, much better than the
  false alarm it replaces; the limit deserves a `ponytail:` line there. No fix round.

Run: `mend` 7, `ending` (kernel) 2, `facts` 16, `closed` 4, all pass. CI when read: `graph-diff` succeeded, `ci` and `book-e2e` in progress.
Elixir: 198 modules written, and the replay of `test/ending.test.ts` (`bin/rules_elixir.sh`) has no difference. Of the translated files only
`cartridge_barriers.ts` changed since the first review, in `reach`, which no rule calls.
Not checked: a browser or a phone; Build's press by hand; the Elixir replay of the other kernel tests here.

Verdict: **APPROVE WITH NOTES** (N3; for the whole PR, with the Book and Build half approved in its own record, once CI is green)

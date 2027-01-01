# loka-yv6fu.2: fight moves and a queue of them, independent review (kernel, protocol, save)

- PR #1049, branch `engine/moves`, read and run at `893a241aeee1b0c873ec387a5d4e196a786c1f67`, against `62d2a86eb`.
- Governing: [Moves](../system/mechanics.md#moves-loka-yv6fu2), [move declarations](../system/cartridge.md#move-declarations),
  [design](../design/combat-round-2026-12-31.md) section 9.
- CI at that head, seen once: `ci`, `book-e2e` and `graph-diff` green.

No wrong play, lost key or damaged save was found. No blocker.

## Open

- **S1 (should-fix, reproduced)** `kernel/ts/test/compose.test.ts:149`: the contract change "`cooldown.start` may fall inside an advance"
  has two guards, and the end of the advance is tested in one. With `&& op.at <= horizon` cut from
  `kernel/ts/src/runtime/invariants_delta.ts:134`, the 49 kernel test files that read that check or a cooldown stay green (514 tests), so a
  cooldown dated after the clock would pass the independent check. Composition itself refuses it, so nothing is wrong in play today.
  Fix: add `'cooldown-start-past-the-advance'` to that test's `ids`. Tried: green as it is, red with the cut.
- **N1 (nit, reproduced)** `docs/system/mechanics.md:2381` and `:2384`: both lines speak as if `initiative` always spends round 1 at once.
  Only Attack does. A fight a spell opens under `initiative` still has its round 1 to come and offers moves, so a foe put off balance
  in it is helpless until a round ends with it free there too.
- **N2 (nit, reproduced)** `docs/system/save.md:119`, "Still refused", does not name an update that removes a move a save has lined
  up, or shortens `world.combat.queue` below its list. Both are refused, the save's bytes stay and the old release still opens
  it. No test holds it, as the PR says.
- **Q1 (question, read)** `kernel/ts/src/mechanics/combat/queued.ts:45`: any fault of the move's run, not only a refusal, is told as the move's
  `reason`. No cartridge was found that reaches it.

## Checked

1. **The round.** Killed in round 1 with three lined up, flight, the foe away, the foe killed by the first move: nothing fires after
   the fight, and at most one key goes each round. An ally strikes as before, and a move's numbers and words stay the player's own.
2. **The queue.** Presses when dead, rest and sleep in a fight: refused. Every command sent twice: no change.
3. **Old play.** Five cartridges without moves, 100 seeds, 60 steps: 500 fights, 30,000 steps, every decision and state the same bytes as
   `62d2a86eb`.
4. **Saves.** 36 seeded runs over real SQLite, 6,660 steps, reopened and resent after each: 633 rounds, 312 moves used, 17 dropped.
   5,566 kills, one before each write of each round with a list: always the state before or after. All equal to a twin never reopened.
   More than half the steps were refusals, since foes do not come back.
5. **Helpless.** Without `initiative`: off balance in round 1 and killed in round 2, or in rounds 1 and 2 and killed in round 3,
   pays. Killed by a spell while the round 1 status holds does not, as the limit says.
6. **Compiler.** The refusal table passes. The stepless action that left `invalid.json` is still refused, by the compiler, with a row.
7. **Budget.** Ten swings a side, an ally, `initiative`: 240 rounds without a fault, the ally striking in all.
8. **Speed.** 2,400 steps without moves, twice each: 11.8 and 11.6 s of processor time here, 12.1 and 11.6 s on main.
9. **Own mutants.** A strike by a held player, `at: foe` turned on the player, a key never removed, any list accepted by an advance:
   each red. The fifth is S1. The eight `mutate-skip` reasons read true.
10. **Later slices.** None made hard. A move's policy is judged without a target, so a rule about the foe will need one passed.

Not checked: a phone, the page in a browser, Build, `bin/mutate_diff.sh`, a rules translation in Elixir.

Verdict: APPROVE WITH NOTES

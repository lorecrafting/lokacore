# loka-tf2yw.16, loka-xqxqr: a random player as a CI check, and created things by id, independent review (engine)

- PR #1008, branch `builder/roam-check`, read and run at `75c4a0da7`, judged at `e2b219df316b83537e5c8542261b0e8818c625f8`
  (on top of it only `roam.test.ts` and two `mutate-skip` comments in `breaks.ts`).
- Governing: [protocol.md](../system/protocol.md) (adoption), [mechanics.md](../system/mechanics.md) (`close_choice`, Give pairs),
  [cartridge.md](../system/cartridge.md) (Roam). No save, protocol or contract file changes; `kernel_api` stays 1.167.
- CI: `75c4a0da7` all green, `sim (roam)` 46 s. `e2b219df3`: **`lint` failed**; `graph-diff` green; `kernel`, `sim`, `mobile`, `elixir`
  and `book-e2e` still running when read.

Verdict at `e2b219df3`: CHANGES REQUIRED, for B1 alone. The engine change and the check itself are sound.

## Open at `e2b219df3`

- **B1 (blocker)** `kernel/ts/test/roam.test.ts:113`, `:142`, `:144`: three new `as never`. `sh bin/check_as_never.sh` fails (`3 as never,
  baseline 0`), here as in CI, so `ci` cannot go green; the lint steps after it did not run on this head. Without the casts
  `tsc` refuses all three lines, so they need real types (an `EndingSettings` for `closed`, a `Key` for the direction).
- **S1 (should-fix)** `kernel/ts/play/breaks.ts:99`: no test pins the long wait before a page counts as stuck. With the wait taken out
  `roam.test.ts` (13) and the whole `sim (roam)` leg (7) stay green. State: a page with no button until time passes; the
  player would call it a break and turn CI red on a sound game. The PR's self-review fixed this very fault, with no test.
- **N1 (nit)** `kernel/ts/play/breaks.ts:140-141`: the shrinker's pass over pairs has no test (trying pairs only at even places: 13 green).
  Acceptable: what it keeps must still break for the same reason, so a fault there only leaves a checkpoint longer.

## Checked

- **Order.** All 53 transcripts (1,475 steps): this engine gives every recorded digest; main's differs only at croft 63 and 93
  (file lines 64 and 94), the same 7 operations with two `observation.record` swapped. At each step the world rebuilt from its
  saved rows has the same entity order, page and next decision (0 differences; main's engine: 9 orders, 6 pages, no decision).
  By reading: `entity.create` is the only way a created row appears, no operation removes one, and each slice of a
  proposal is hydrated the same way. The cost falls only on a press that creates or builds something.
- **Elixir.** Hounds, scene and transcripts replayed: 202 modules, 0 with a difference.
- **Dialogue.** During a scene the page offers Continue only; played to its end, Leave works again.
- **Red controls**, each fault put back once: order out of `hydrate`, `hounds.test.ts` and seed 5 press 125 red; `closable: true`,
  `scene.test.ts` red; the shop row without what bars the actor, seed 10 press 4 red; #1002 reversed, seed 1 press 51 red
  (`budget_exceeded`). In `breaks.ts`: a save that does not open passed over, the order not compared, the offer not looked up,
  each 1 red.
- **`mutate-skip`.** All three stand on a start value or a unique id, no logic.
- **CI wiring.** The two older `sim` legs run as before; the path filter only grew.

## Not checked

- A save file written by an older build (by reading, it loads through the same `hydrate`); a phone; the full suites.
- Already filed as loka-waxlf: money and items conserved, quests that cannot end, being wanted, no seed that reaches a scene.

## Re-check at `35c102ca3617323b7f97480d829f3a48f43993b3`

One commit on top, `roam.test.ts` only.

- **B1 settled.** The three casts are real types (`GameView`, `Step`, `ActionInput`, `Key`); `sh bin/check_as_never.sh` exits 0, the typecheck and
  prettier pass. The three changed cases still pin their breaks: a throw passed over, the offer not looked up, an ending passed
  over, each 1 red.
- **S1 settled.** A new case has a button that comes only with time: `roam.test.ts` is 13 green, and 1 red with the wait in `breaks.ts:99`
  taken out.
- **N1** accepted and left.

**Verdict: APPROVE.** CI when read: `lint`, `kernel`, `elixir`, `sim (roam)`, `sim (showcase)` and `graph-diff` green, nothing failed;
`sim (fresh)`, `mobile (1)`, `storybook` and five `builder` legs still running.

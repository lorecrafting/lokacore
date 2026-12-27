# loka-mgcff.25: the last raw words, Checks' walk, and a row still named kept, independent review (Build)

- PR #987, branch `builder/final-13-words`, reviewed at `f3625f7654aabcbb80bef48107cae0226d976f85`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (Facts, World settings, Undo); [author preview](../system/cartridge.md#author-preview); [builder words](../design/builder-words.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

1. A write to `facts.json`, `resources.json` or `attributes.json` is refused only when the world would stop by it. **Does not hold**: B1, S1, S2.
2. A write that would stop the world there is refused, and nothing is written. Holds but for N1 and the limits the PR lists.
3. The refusal names what still uses the row, in words, and each place named does use it. The words hold; the places do not always: S2.
4. A changed kind drops only what the new kind cannot hold. No fault found by reading, and three planted faults were caught; not tried in a browser.
5. No strip button stands over another at any settled width. Holds, 1440 to 300, also with `Undo` showing.

## Findings

Each was run with the real compiler, the kernel's loader and the real `/change`, on copies of worlds in `cartridges/`.

- **B1 (blocker)** `kernel/ts/play/find.ts:172`: removing a world's own row for `hp`, `ma` or `mv` is refused, though the world runs without it.
  The engine has these three pools in every world (`@defaults`, `lib/loka/content/resources.ex`); a row only changes their numbers, so taking it out goes back to the engine's.
  Copy `cartridges/resource_sampler`, open World settings, `Everything else`, `2 pools`, `HP`, press `Remove hP`: "Still used by Pray at the shrine and Shove the cart. Change those first." Nothing is written. Without the row the world compiles and loads.
  The same for its `mv`, for `hp` in `fed_sampler`, and for `hp` and `ma` in `toolbox_showcase`, where 24 places are named for `hp`. It worked before this change. Changing those uses is no way on: they are right.
  The row is sometimes needed: without `mv`, `fed_sampler` and `toolbox_showcase` do not compile. So leaving the three keys out of the check is not a whole answer, but it refuses nothing that works.
- **S1 (should-fix)** `kernel/ts/play/find.ts:141` (`misfits`): a fact cannot be turned once its reader already fits the turn.
  Fact `wet` is plain and reaction `fed` reads it. Change the reader in its file to read `wet` of `npc: miller`: the compile is refused, rightly (`FACT_SCOPE_UNSUPPORTED`), and tells the author to change the fact's scope. Turning `One for each person or thing` on then answers "Still used by" that reaction. The same turn made by hand compiles.
  The other way round is the same. The reader is judged as the last good compile had it, and `spelt` sees the key in the new reader too. Build does not offer `npc` on a plain fact, so this takes an edit outside Build; the refusal is then of the one write that mends the world.
- **S2 (should-fix)** `kernel/ts/play/find.ts:162` (`spelt`), `:178`: while the world is refused for another reason, a use already taken out still holds the row, if the key's word stands anywhere in the source.
  (a) Break an exit; take out the only reaction that reads `wet`; leave a room that says "The square is wet." Removing `wet` is refused, naming the reaction that no longer reads it.
  (b) From Build alone: break an exit; take the condition on `wet` out of a reaction and leave another that sets it, which is right either way. The turn is refused, naming the condition that is gone.
  It lasts until the other fault is mended. A key that is an ordinary word, as `wet` is, is what meets (a).
- **N1 (nit)** `kernel/ts/play/find.ts:173`: the other side of B1. In `damage_sampler`, removing `mv` is let through and the world stops: `world.death.restore.mv` in `cartridge.json` names the pool by its key, which `users` does not see.
- **N2 (nit)** `kernel/ts/play/known_by.ts:14`: a thing called `Lamp, the` is offered the word `the`, which no player can type.

`kernel/ts/test/spared.test.ts` runs over an artifact written by hand and never compiles, so it holds none of B1, S1 and S2. For each, the case to add is a write that the compiler takes and `/change` must take.

Tests: nine planted faults, each caught by the test files of the module: four in `find.ts`, one in `generic.ts`, two in `rules.tsx`, one in `known_by.ts`, one in `factrow.ts`.

Noted, not a finding: with `Undo` showing, a window under 366 px is narrower than its page (by 6 px at 360, by 46 at 320). The strip's layout is not touched here. `Add` and `Playtest` were never one over the other, nor in any frame of two resizes from 1440 to 390.

## Verdict

CHANGES REQUIRED: B1, S1, S2.

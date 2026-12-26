# loka-mgcff.15: whatever you add, the world still runs, independent review (Build)

- PR #980, branch `builder/final-13-adds`, reviewed at `85ed338ccdc8fdbcbe349359dbf9dd2e67fd9eeb`, base `24e97dbf6`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only), "What a press writes"; [builder words](../design/builder-words.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.
- **Verdict: CHANGES REQUIRED.**

## Must be true

From the cited section and the brief.

1. A held Add reaches the disk only when whole, and in its own place as the rows around it change. **Does not hold**: B2, S3.
2. No typed word is lost. **Does not hold**: B1, S3. It does hold through a reload, a change of page and a file changed on disk.
3. Nothing is written that was not asked for. **Does not hold**: S4.
4. A starter overwrites nothing (holds) and leaves a world that compiled still compiling. **Does not hold**: B5, S1, S2.
5. A picker offers what the compiler takes, no more and no less. **Does not hold**: B4, S5.
6. A first write cannot overwrite a file or leave the tree. Holds, by reading.
7. The guard fails on a planted break (holds) and its `cannot` lists are honest (hold for the five read). Its gaps are S6.

## Findings

B1, B2, B3, S3 and S4 have one cause: a held part is kept by its row's number, and a list written whole is taken from the page as drawn, held parts and all.

- **B1 (blocker)** `mobile/app/author/build/held.ts:92` (`joined`), `:116` (`whole`), with the whole-list writes at `form.tsx:248-260` and `sentence.tsx:219-220`:
  saved words are overwritten by an older copy. An answer with steps one, two, three: Add step, make it `add … to …` (held, it needs an amount), Move up on it, type
  `TYPED` over step one's words. The disk has `TYPED, two, three`, though the page says `one` again. Fill in the amount: the disk has
  `one, two, add, three`. It compiles and nothing is said. Copy on step one, instead of Move up, does the same.
- **B2 (blocker)** `held.ts:34-39` (`toEnd`): a held part at a row's number is always taken for a new last row. Same answer: change step one's own kind to
  `add … to …` and fill in the amount. The disk has `one, two, three, add`; step one was to be replaced.
- **B3 (blocker)** `generic.tsx:303`, `turns.ts:78-94` (`banded`): a press writes what the compiler refuses. A resource's page, `Words for how full it is`,
  Add band twice (both held); the first From 50; the second From 80, key `high`, tone `normal`. The disk gets both bands at 80, one with no tone:
  "`tone` is required here and is missing". The bands are rewritten from the page's copy, which has the held one in it.
- **B4 (blocker)** `mobile/app/author/build/fits.ts:26-43` (`FACTS.trust_fact`): new in this PR, and wrong. A patrol's fact is the player's own yes or no, starting at no
  (`lib/loka/content/patrol.ex:92-96`); only the old `deadline.trust_fact` is a number. Copy of `patrol_sampler`, `watch rounds`, Everything else, Fields, Patrol,
  `Fact set when it is done`, New fact: a number is made and named, the quest is refused, and the page says `Playing the last good build`. The list also offers
  `position`, which breaks it too, and leaves out a right one. `fits.test.ts:64` pins the wrong rule.
- **B5 (blocker)** `lib/loka/content/starters.ex:318-329` (`lacking`), `starters/world.ex` (`calendar/0`): Fights, or New spawn, breaks a world with its own
  day. A calendar with no `solar` is given one in 24-hour seconds, which its own hours refuse (`cartridge.calendar.solar[0..3]`, `not_in_enum`).
  `cp -r cartridges/fen_sampler cartridges/x; bin/loka new populations body cartridges/x`, then compile. Fights: boss, fen, raid, settle, sky and time samplers;
  a spawn: boss, fen, raid, settle. At the base the same command refused and wrote nothing.
- **S1 (should-fix)** `lib/loka/content/starters/templates.ex:9` (`@dies`): Death and Fights do not turn on `containment`, which the corpses need.
  `ambient_sampler` with Fights: `UNDECLARED_CAPABILITY` at `cartridge.world.death` and both corpses. 14 samplers lack it; a world made in Build has it.
- **S2 (should-fix)** `starters/world.ex` (`fights/2`): in a world with groups and no fights (`trial_sampler`), Fights writes no `ally_hit` or `ally_miss`, which
  `lib/loka/content/combat.ex:113-118` then requires.
- **S3 (should-fix)** `held.ts:106-112` (`closeUp`), `:130`: rows 0 and 1 each hold a part. Remove row 0 and row 1's part is drawn on, and written into, the row after it.
  With only row 1 held, removing row 0 drops its part and the words typed in it, and says nothing; `held.test.ts` pins that ("is let go"), and the PR's limits do not list it.
  Undo of an earlier removal also puts a held part on the wrong row. Seen by calling `whole` and `overlaid`, not on the page.
- **S4 (should-fix)** `generic.tsx:303`, `cast.ts` (`onceOnly`): answers a and b; `They give an item` on a (held), then type words in b. The disk gets `once: true` on a.
  Remove the held part: `once` stays, and players can pick a only once.
- **S5 (should-fix, older than this change)** `mobile/app/author/build/person.tsx:51`: `Combat` on a person who leads a patrol is offered, and writes `hp`, which `patrol.ex:84`
  refuses (`OUTCOME_MISMATCH` at `patrol.npc`). Copy of `patrol_sampler`, tobin, Add to it, Combat.
- **S6 (should-fix)** `mobile/app/author/adds_*.test.ts`, `fits.test.ts`: three wrong rows of `FACTS` planted together (`fight` to a yes or no, `credit` and `survived_fact` to a number)
  pass all ten `adds_*` files; `fight` and `credit` pass `fits.test.ts` too. That is how B4 got by. The guard also never has a held part beside a second write, nor a
  world with its own day or without `containment` (B1 to B3, B5, S1).
- **N1 (nit)** `mobile/app/author/build/talksaid.ts:42`: a held `They give an item` reads `The player gets undefined.`, at 390 and 1440. By reading, `payment`, `lesson_payment` and
  `hand_over` have the same hole; `test`, above them, says `…`.
- **N2 (nit, by reading)** `mobile/app/author/build/mapedit.ts` (`naming`): the write after New sends no `was`, so a file changed by hand since it was read is not refused.

## Evidence

| Fault planted | Result |
| --- | --- |
| `held.ts` `toEnd`: length less one | 2 tests fail |
| `fits.ts`: a fuel's unit is not checked | `fits.test.ts` fails |
| `fits.ts`: the scope of the `stolen` fact dropped | the `adds_settings` guard fails |
| `held.ts`: `past` `<` to `<=`; `closeUp` `>` to `>=` | pass; no input found that tells them apart |
| `fits.ts`: three `FACTS` rows wrong | **all ten `adds_*` files pass** (S6) |

- B1 to B4 and S4 were run through the page's own code and its writes; B4, S5 and N1 in a browser too, on a copy of `patrol_sampler`.
- A held Add and a greyed one (`Schedule`, `needs schedules in this game. Turn on`) were looked at at 390 and 1440: one pencil a line, nothing cut off, the words as the rules say, but for N1.
- The starters change or lose no value already there, in any sampler. Every other fact field, kill row, drop, fuel and drink in the samplers fits its picker.
- The ten `adds_*` files with `held` and `fits` take 224 s here, two at a time; about 100 to 170 s more of CI's machine time, not on its longest path.

## Not checked

- A refused number kept as typed when its row moves; a file renamed, moved or deleted with something held in it; a value refused for its shape but said as `It still needs`.
- One Undo, or a refusal, part way through a write over several files: seen only for single Adds.
- The bounds of the `account` and `faction` facts against `services.ex:335-339` and `exchanges.ex:147-166`.
- The five other `cannot` lists, the author's mutation table, and the full suites.

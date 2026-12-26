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

## Re-check at `aebfce2dd9a352fdb8f437c6b034cae3ad7e0548`

Fix round 1, delta from `85ed338cc`. CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

| Finding | Disposition |
| --- | --- |
| B1, B2, B3, S3, S4 | Fixed as reported: `held_page.test.ts` runs these cases on the page. The same kind of loss is left by two other ways: B6, B7. |
| B4, S6 | Fixed. Every row of `FACTS` was read against its compiler line, `account` and `faction` bounds too. The three wrong rows of S6 now each fail `fits.test.ts`. |
| B5, S1, S2 | Fixed: `content_starters_sweep_test.exs` and `content_starters_fresh_test.exs` pass (22). |
| S5, N1, N2 | Fixed, by reading and the author's tests. |

- **B6 (blocker)** `mobile/app/author/build/held.ts:77-100` (`settle`): a part held where nothing stood does not notice when something stands there again, and writes over it.
  Answer a, one step `one`: Remove on its whole `Then`; Add step, `add … to …` (held); Undo, which brings the removal back. The disk has `one`, the page draws only the held step and
  says nothing. Fill in the fact and the amount: the disk has only the new step, `one` is gone, nothing is said. A hand edit that puts the list back does the same.
  Undo of the fill brings it back. Fix: a path absent in `was` and present in the file now is `lost`, or the row is added at the list's end.
- **B7 (blocker)** `mobile/app/author/build/schedule.tsx:51` (`move`): an hour's new number is written from the page as drawn, held parts and all, and not through `whole`.
  A person with hours 0 and 6, 6 having a condition list: at hour 6 Add condition, `fact_compare` (held, it needs its fact); change hour 0 to 3. The disk has
  `{"op": "fact_compare", "equals": true}` and the compiler says "`fact` is required here and is missing". The page says nothing and still shows it as held.
  Changing 6 to 7 writes it too, and leaves the held part at hour 6. No test covers it.
- **S7 (should-fix)** `Takes` on an action and `How time passes` in World settings are each offered where the other stands, and `lib/loka/content/scripted_actions.ex:87-91` refuses the pair.
  With `time_policy {real_elapsed, 50}`: an action, Add to it, `Takes`, 60: a world that compiled is refused ("This needs a time policy the cartridge does not have, or does not fit it").
  The other order, an action with `duration` and then `How time passes`, does the same. Older than this PR, but Fights and New spawn now give most worlds a clock.
  The guard's worlds have none, so it cannot see this. Dim both with why, and give the guard a world with a clock.
- **S8 (should-fix, words; the PM may rule otherwise)** Fights or New spawn takes the player's Wait away, and nothing says so. In `schedule_sampler` `wait` is accepted before
  `loka.new fights` and refused after. [mechanics.md](../system/mechanics.md) documents that a clock does this; the [book-ui.md](../system/book-ui.md) text on the starters names only the clock.
  One clause there is enough. A world with a scripted `duration` is left without a clock (`starters.ex`, `still?`), so a fight added there still stands still for the player.

### Evidence

- 25 tests pass in `held`, `held_page` and `fits`. Seven mutants, seven killed: `placed` taking the first of equal rows; `settle` without its `gone` check; `kept` `>` to `>=`; `whole` without its refusal; three `FACTS` rows.
- `settle`: two equal rows with one removed, two held parts in one file with rows inserted and swapped, and a held part inside a held row all land right. A row inserted before two equal ones, a renamed key, a list or row that is gone: said as lost, words kept.
- Lost words stay on the page as text that can be copied, with Remove. They are not put back, even when Undo brings the row back.
- `brought`: the compiler refuses one name in two areas for people, topics, rooms, dialogues and items, so folder and name are enough there. One key under two kinds is told apart by its folder.
- `Finish or remove …` is always said and the typed words stay, by reading its callers.
- Note, older than this PR: a refused number typed in a row, then Undo that moves the rows: the typed number is no longer shown. Nothing wrong is written.
- Note on `held.ts`: computing from the file and not the page is the right rule, and simpler than before. Both blockers are parts that step round it: a page that writes what it drew, and
  "a whole new list", which is held as another kind of thing than "a new row". One kind of held part, and no write from a drawn value, would be smaller.

### Not checked

- `reactions` and `actions` of one name in two areas; a file renamed by hand on the page; a refusal part way through a write over several files.
- `Built-in action it runs` as `wait` beside a clock (`resolve.ex:407` looks to refuse it as in S7).
- The other `cannot` lists; the lost note and the dimmed presses in a browser; the author's mutation table; the full suites.

**Verdict of the re-check: CHANGES REQUIRED** (B6, B7).

## Re-check at `9ba52bc28273a3ec6c824a59e85ccc2a0f4d9f1d`

Fix round 2, delta from `aebfce2dd`. CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

| Finding | Disposition |
| --- | --- |
| B6 | Fixed: `settle` compares what a held part stands over; replayed in `held_page.test.ts`. |
| B7 | Fixed: only the hour that moves, or the new one, is sent, through `whole`. The other direct writes, `spawn.tsx` `pick`, `mechanic.tsx` and `worldtab.tsx`, send whole keys or constants: safe, by reading. |
| S7, S8 | Fixed, by reading and by mutants. `actions` with `command: wait` is dimmed beside a clock too. |

- **B8 (blocker, new in this delta)** `mobile/app/author/build/held.ts:188-193` (`without`): Remove on one case of a Schedule hour takes the other case with it, and nothing is said.
  `without` takes any list that is now too short for one that is now empty, and an hour's cases need two (`source.NpcDefinition` `daily_schedule`, `minItems` 2).
  A person with `"daily_schedule": {"0": "start", "6": [{"room": "start", "when": {...}}, "start"]}`: open hour 6, Remove on either case. The disk has `{"0": "start"}`.
  The world compiles, so only the missing `From 6` line shows it; one Undo brings it back. At `aebfce2dd` the same press kept the other case, and the compiler said the hour was short.
  With three cases one Remove is right. Fix: let the list go only when nothing would be left in it, else refuse. Tried here (the count of `get(doc, list)` under 2):
  both presses are refused, the hour stays, and the 27 tests of the three `held` files pass. It needs a test with such an hour.
- **N3 (nit)** `held.ts:175`: with that fix `At least one is needed here.` is said of lists that need two. It already is for a scene's choices, a shop's stock, a patrol's route and an expedition's footprint.

### Evidence

- `held`, `held_page` and `held_random`: 27 pass. Mutants: `settle` without `other`; `without` skipped; the `bare` test dropped; `moves` without its refusal; the clock not read in `allowed.ts`; `waitGoes` and `timed` each
  missing a condition: seven killed. One lives: the whole `bare` branch of `whole` turned off. No word was lost with it off in the wider random run below.
- The random test's model is one file of flat rows. It leaves out maps, lists in lists, two files, a change of a whole value, and **a list that needs two**, which is B8.
  A wider run here with all but the last of these, 3,000 seeds of each mode, lost no word unasked.
- `lost` is not too ready: 49 Adds that hold, on 12 kinds of page, with 235 neighbour fields typed and saved beside them and a reload after each. None was `lost`, and every world compiled.
- `without` elsewhere: a conversation's last choice and a thing's last keyword are refused with why; a last step goes with its list; quests and spawns still compile.
- Note: the last written entry of an optional map removed while a new one of it is held makes the held one `lost`. It is said and its words are kept.
- Note: an hour held as a whole and then given a new number would be written half (`waits` looks only inside it). No press was found that holds an hour so.

### Not checked

- A refusal or an Undo part way through a write over several files; a file renamed by hand on the page; `reactions` and `actions` of one name in two areas.
- This round in a browser: B8 was run through the page's own code, its writes and the compiler. The author's mutation table and the full suites.

**Verdict of the last re-check: CHANGES REQUIRED** (B8 only).

## Close at `86ef67f2627d13689e76a03530318e249e700934`

Only the delta from `9ba52bc28` (`67db6157e`, `86ef67f26`). The commit was not pushed when read, so it has no CI run yet.

| Finding | Disposition |
| --- | --- |
| B8 | Fixed: `without` in `held.ts` lets a list go only when nothing is left in it, else refuses. Both Removes on a two-case hour are refused and the hour stays. |
| N3 | Fixed: the line gives the schema's own number, `At least 2 are needed here.` |

- `held`, `held_page` and `held_random`: 29 pass. Three mutants of `without`, three killed: what is left not looked at (B8 put back: both new tests fail), the number not read, the list never let go.
- `67db6157e` is tests only; `content_starters_fresh_test.exs` passes (23). That each new test was seen red is the author's word, not run here.

**Final verdict: APPROVE** at `86ef67f2627d13689e76a03530318e249e700934`, on green CI for that commit.

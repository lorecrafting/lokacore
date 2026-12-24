# loka-hcnlh.184.42: new weapons, attacks and food start fit to play, independent review

- PR #952, branch `builder/starting-values`, reviewed at `c333c30e4e2bfd4ef865fcce4d4e439158b76c43`.
- Governing: [book-ui.md](../system/book-ui.md) (an item's parts), `lib/loka/content/food.ex`, `lib/loka/content/status.ex` (`meals`), `lib/loka/content/resources.ex`.
- CI at that head: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. What Add… writes compiles, in any world that compiled before it.
2. A new weapon is no worse in the hand than the player's own blow.
3. A new food does good, and is never worse than the start it replaces.
4. A start names only what the file may name.
5. Other fields' starts, and things already made, are unchanged.
6. The tests go red when any of these breaks.

2, 4 and 5 hold as far as checked (but for N3). 1 fails in N1, 3 in S1, 6 in S2.

## Findings

- **S1 (should-fix)** `kernel/ts/play/seed.ts:171`: `.edible.` also matches `.edible.cures[n]`, so a status that other foods cure is counted as one they give. In `curse_sampler` with standing's `mv` recovery taken out, a harmless `blessed` added and one food that cures `cursed`, a new food starts as `applies: [cursed]`, which stops the player taking things off, and it compiles. Without the curing food it starts with `blessed`; the base took `blessed` in both by its code (first by name). Run at the head. It needs a harm `HARM` does not see (N2). Count only `.edible.applies` there, with that edge in the last test of `starting_values.test.ts`.
- **S2 (should-fix, test only)** `kernel/ts/play/seed.ts:153`: no test fails when `HARM` stops reading a status's own `per_tick`. Run against `starting_values`, `item` and `person` tests. It is the usual way to drain a pool (22 statuses in the repository's cartridges, none a `debuff`; `status_sampler`'s poison is one), and `kernel/ts/test/starting_values.test.ts:73` has only a `debuff` and a `ticks`. The code is right; one more status in that test holds it.
- **N1 (nit)** `kernel/ts/play/seed.ts:92`: a status that modifies an attribute in `world.derived.hp_max.terms` may not be eaten. In `derived_sampler` with `might` on `con` and no `mv` recovery, the new food is refused at `applies[0]`, against book-ui.md's "A pick writes something that compiles". Run. The base does the same by reading.
- **N2 (nit)** `docs/system/book-ui.md:1251`: "a status that does no harm" is wider than the code, which knows a `debuff` or a drain (the PR body says so, the page does not). In `fear_sampler` and `curse_sampler` with no `mv` recovery, a new food gives `afraid` and `cursed`. Run. Say what counts as harm there.
- **N3 (nit)** `mobile/app/author/build/generic.tsx:244`: while `cartridge.json` is unread, or after a read of it failed, a new weapon starts at 75%, 2 to 4, whatever the world's blow; where that is 100%, 5 to 5 (`damage_sampler`), it is worse than bare hands. By reading: the item's Add… does not wait for that file. The time for it is short.
- **N4 (nit)** `docs/system/book-ui.md:1251`: "one with no least value opens for the author to choose" was about an item's parts and now reads as about a person's attack. Move the attack sentence to its end, or to the person's bullet.

## Evidence

- At the head: `starting_values` 4 of 4, "every part an item can start with" passes, the `item`, `person` and `generic` tests 824 of 824, `tsc` clean.
- Thirteen breaks planted from green and restored, twelve caught: the 75% floor turned to a ceiling; the least damage not raised; `on_positive_hit` kept; the least-named skill taken; the ancestry step dropped, and given to every field; `ticks` and `debuff` not read; a person's attack at 0%; the blow, the edges and the statuses each not passed in. The other is S2.
- Compiled with the seeded part added to scratch copies of the samplers: a weapon where the blow has `kind` and `crit`, 3 attacks, 1% to hit, or 10 attacks of 1,000,000 damage at 0%, and in `toolbox_showcase`: all compile. A cartridge with combat and no `player_attack` is itself refused. Foods: as in S1, N1 and N2.
- `mv` with no entry of its own has no recovery in the compiler either, so the `mv` test in the seed agrees with `food.ex`.
- By reading: `usual` picks only among the keys the file may name, so never a deleted or another area's thing; the new argument is last and optional, so no other caller's shifted; an item that extends another is not offered Weapon or Food on its page.
- Not checked: a browser or phone; how the numbers feel in a fight; Add… from the Fields sheet of an extending item; the whole of `editor_crud.test.ts` (left to CI); a status made since the page loaded, which the compiled statuses may not hold yet.

Verdict: **CHANGES REQUIRED** (S1 and S2, a line each; no blocker).

## Re-check at `b223436c3` (the fix commit `924dfecf0`, and the type-only change in the merge)

- **S1 fixed.** With a food that cures an unmarked `cursed` that blocks `remove`, a new food starts with `blessed` (run through `usual`).
- **S2 fixed.** Dropping `per_tick` from `HARM` turns the test red (run).
- **N2 fixed.** `HARM` reads what an unmarked status does, and book-ui.md lists the same. A status marked `buff` is taken at its word, as the page says.
- **N4 reworded. N1 and N3 left**, agreed: both are nits, and N1 is as the base.
- **N5 (nit, new)** `kernel/ts/play/seed.ts:156`: an unmarked status whose only effect is dearer moves (`movement.cost_percent` 300) still counts as harmless, so a new food may give it (run). No cartridge in the repository has one, and book-ui.md's list does not claim it.
- **N6 (nit, new, test only)** `kernel/ts/test/starting_values.test.ts:85`: no row for deafness; the test stays green when `deaf` is dropped from `HARM` (run). The code is right (run).

Evidence: `starting_values` green; `item` and `person` tests 20 of 20; `tsc` clean in the kernel and the app. Eight
breaks planted from green and restored, seven red: cures counted, `per_tick`, `kind` ignored, `kind` only adding
harm, any `perception` as harm, `allows`, `resistances`. The other is N6.

CI: `ci` queued and `book-e2e` running when looked at, once.

Not checked: the rest of the merge (step 20); the compile probe and `editor_crud.test.ts` again, as only which status is chosen changed; a browser or phone.

Verdict: **APPROVE WITH NOTES** (N5 and N6 may stay).

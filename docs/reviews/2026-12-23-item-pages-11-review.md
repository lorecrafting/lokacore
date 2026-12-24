# loka-hcnlh.184.11: an item's own page, independent review

- PR #945, branch `builder/items-11`, first reviewed at `6d3e2f8587a0e5292603bfcc98b7558703a7a920`, re-checked at `ebc95779bf9c84a6fa367cacfbb08e5410a295bc`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Item; What opens where), [builder-words.md](../design/builder-words.md), [book-ui.md](../system/book-ui.md) (An item's parts).
- CI at both heads: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. What each Add writes compiles, or the page says what is still missing or must be made first.
2. An Add is offered only where the compiler can take the field, and is never held back where it would.
3. An item that extends another, one the compile refuses and one just made lose nothing and say nothing false.
4. Every field is reachable and named in plain tool words; the only word a player could read that we write is `~`.
5. People, rooms and quests draw and write as before.
6. A test fails when a first value names the wrong thing.

## Findings

- **B1 (blocker)** `kernel/ts/play/seed.ts:71` (`SEEDS` has no `edible`), offered at `mobile/app/author/build/parts.ts:85`: `Add…`, `Food` writes `{label: ~, narration: ~}`, which the compiler refuses in every world: 101 of 101 items in the committed cartridges ("`edible` is not valid here"). `effect?` in `lib/loka/content/food.ex` wants a pool, a cure or a status. The open part shows only `Add…` and does not say one is needed. book-ui.md says a pick "writes the least that compiles", the PR body "First values now compile". Start it with the first status or pool the world has, or say on the page what is missing.
- **B2 (blocker, test only)** `kernel/ts/test/editor_crud.test.ts:201` calls `added` without `first`, so weapon, bandage and bonus return nothing and are skipped; food and vessel are never offered there. The PR body says this test "writes every starting value through the real compiler". So broken, all stay green: a bonus that names a skill as its attribute (`seed.ts:83`), a bandage whose skill is a kind of bleeding (`:77`), a vessel that starts with 1 of no liquid (`:86`; `liquids.ex` refuses it). The code is right today. Pass `first`, and give the scratch item what each needs (a slot, a weight).
- **S1 (should-fix)** `kernel/ts/play/allowed.ts:88-93`: the new rules read only the item's own file. An item that extends a container, one with a bonus, or one with a weight is refused `barrier`, `identified` and `vessel` ("needs another field first"), though its parent has that field. main offered all three. Compiled on copies of `barrier_sampler`, `identify_sampler` and `use_sampler`: each is accepted. Such an item has no `Add…` on its page, so Fields was the only place to add them.
- **S2 (should-fix)** `kernel/ts/play/allowed.ts:85`: `Container` is offered on an item that starts as a template, and refused by the compiler (`death.ex:130-136`), e.g. `items/knife.json` in `boss_sampler`; most of the 25 container refusals over the cartridges are this. The rule is older than this PR, but `Add…` now leads with it, and `capacity` and `vessel` beside it have the check.
- **S3 (should-fix)** `mobile/app/author/build/itemcaptions.ts:64`: the caption is for `vessel.initial.amount`; the schema's field is `quantity`. `Holds liquid` shows the raw `quantity`. The test "every field … has a place and a name" looks at top-level fields only.
- **N1 (nit)** `mobile/app/author/build/order.ts:110`: `Other text` offers `Add name_variant`, a schema word.
- **N2 (nit)** `kernel/ts/play/seed.ts:75`: a new weapon has `chance` 0, so it never hits, and its line (`Weapon: 1 to 1 damage`) does not show it.
- **N3 (nit)** no focused test fails when `items.fuel` loses its rule (`allowed.ts:86`), when an extending item's lines drop what its parent gives (`thing.tsx` `written`), or when `first` takes the last key (`generic.tsx` `npcSeed`).
- **N4 (nit)** `kernel/ts/play/seed.ts:73`: `Add most items` writes 1 on a container that starts with 2 (`items/chest.json` in `access_sampler`), refused with a clear message. `npcSeed` passes 0 held; older than this PR.

## Evidence

- `item`, `here`, `person`, `order`, `generic`, `quest` and `allowed` tests 868 of 868; `about`, `add` and `shop` 23 of 23; `editor_crud` green alone.
- Every offered Add written on every item (and `cues` on people and rooms) of the committed cartridges but one, unread by rule, and compiled: 3623 shapes, 134 refused: 101 food, 25 container, 4 capacity, 3 `words` on a corpse that extends another, 1 `give_allowed` (a crow's rule).
- Weapon, bandage, bonus and vessel also on a plain new item where the world has what they name: all compile, given a slot, its module and a weight. With no skill, bleeding or attribute they write nothing.
- Every field held back, written anyway: 2240 shapes, none compiles. That run leaves out `barrier`, `identified` and `fuel`, which have no first value; S1 tried the first two by hand.
- 21 breaks planted from green against `item`, `here`, `person`, `generic`, `order` and `allowed`: 12 caught, 9 not. Six of the nine are first values; four of those (bandage, bonus, vessel, sound) and the weapon's were run against `editor_crud` too, which caught none (for the bandage, its action rather than its skill; that test never writes a bandage). The other three are N3.
- `Remove` on a field added and still empty, and `person.tsx` `add`, reach people and quests; their tests pass and nothing wrong was found.
- `applies`, `affects` and `immune` read right for every kind that has them.
- Not run: browser suites, the live page, screenshots, a phone, a screen reader, the full suites.

Verdict at `6d3e2f858`: **CHANGES REQUIRED**

## Re-check at `ebc95779b` (the one fix commit)

- **B1 fixed.** Food was added to all 101 items of the committed cartridges (but one, unread by rule) that are offered it, with the world's real resources and the first key the file may name: 101 compile (94 restore `mv`, 7 give a status), none refused.
- **B2 fixed.** The new test compiles all five parts. A bonus that names a skill, a bandage whose skill is a kind of bleeding, a vessel with 1 of no liquid and a food that does nothing each fail it.
- **`added` without the fallback: nothing else relied on it.** With nothing to name, `minimal` gave a value for only one seed that can answer with none: `edible`, the one meant. For `weapon`, `bandage` and `affects` it gave none before too; the other 13 seeds always answer.
- **S1 fixed.** Dropping `inherits` from `barrier` or `identified` fails `allowed.test.ts`.
- **S2 fixed for the case reported, and it opened R1.** Of 271 items offered `Container`, 262 compile. The 9 refused are none of them templates: other files' rules refuse them (a restock, a crow's pickings).
- **S3, N1, N2 and N3 fixed.** N4 left, agreed: older than this PR and refused with a clear message.

New, from the fix:

- **R1 (should-fix)** `kernel/ts/play/allowed.ts:85-86`: `container` is now refused on every template, but a corpse must have it (`lib/loka/content/death.ex:122-138`). In `boss_sampler`, take `container` off `items/npc_corpse.json`: the compiler says "`container` is not valid here", and `Add…` holds `Container` back with `needs another field first`, which no field cures. The same on all 99 committed templates that are containers. main offered it. The way round is to start the item somewhere else, add `Container`, then set `Copy source only` again. S2 as first written here missed this exception. Least fix: drop `!patterned(doc)` from `container` alone and let the compiler refuse it on a spawn's carried item, as main does.
- **R2 (nit)** `mobile/app/author/build/item.tsx:30`: `make an effect first, for it to give`. Build has no kind called effect: it is a `status` (`Add status`, `Statuses it gives`; builder-words.md). The same word is in book-ui.md:1246.
- **R3 (nit)** `mobile/app/author/build/parts.ts:24`: `never hits` can be false. Where the world gives a hit bonus (`derived_sampler`: 5 per point of `str` over 10), a weapon of chance 0 held at `str` 12 hits 10 in 100 (`round_attack.ts` `bonused`; read, not played).
- **R4 (nit)** `mobile/app/author/item.test.ts`: two breaks its comments name stay green. A food that restores an `mv` which comes back, but not while standing (`seed.ts`, `.by_position?.standing` dropped); and a parent's value shown over the item's own (`thing.tsx` `written`, the spread swapped: the test's compiled parent already carries the item's `capacity`). `Add other name` (`order.ts` `ONE`) is untested too. The code is right in each.

Evidence: 21 breaks planted from green, one at a time, each put back; 18 caught, the other three are R4. `item`, `order`, `generic`, `person`, `here`, `quest`, `spawn`, `about`, `add` and `shop` 891 of 891; `allowed` 10 of 10; `editor_crud` 5 of 5, alone.

Not checked: browser suites, the live page, a phone, a screen reader, the full suites; the other Adds were not swept again.

Verdict: **APPROVE WITH NOTES** (R1 before merge)

## Author's fixes after the re-check

- **R1** `container` is offered on a template again, with a test (`allowed.test.ts`). **R2** `make a status first`, and book-ui.md says status. **R3** the line says `hit chance 0%`, the weapon's own number. **R4** all three breaks now fail `item.test.ts`. Each was shown red with its break planted.

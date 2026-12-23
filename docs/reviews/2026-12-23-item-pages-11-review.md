# loka-hcnlh.184.11: an item's own page, independent review

- PR #945, branch `builder/items-11`, reviewed at `6d3e2f8587a0e5292603bfcc98b7558703a7a920`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Item; What opens where), [builder-words.md](../design/builder-words.md), [book-ui.md](../system/book-ui.md) (An item's parts).
- CI at the head: `ci`, `book-e2e` and `graph-diff` green.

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

Verdict: **CHANGES REQUIRED**

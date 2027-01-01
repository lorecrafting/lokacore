# A save survives an app update: design (loka-tf2yw.22)

Approved by the PM on 2026-12-31. **All three slices are built** (words, sections 2 and 3; names and the fit, and the release
check, section 4): save.md is their contract now ([words](../system/save.md#when-only-words-changed),
[the fit](../system/save.md#when-the-rules-changed), [the release check](../system/save.md#the-release-check)). Carries out item 3 of the [way to release](../decisions/owner-decision-way-to-release-2026-12-30.md).
Lines are `origin/main` at 409f5ded8, before slice 1; "tried" means run on public worlds (last section).

**In short.** Word changes are easy: compare a hash that leaves the words out. The danger is a new room: ids are
numbered by position, so one room added today can open a save **in the wrong room, without an error** (tried). Let the
save remember its names, add what is new when it opens, and let a release carry older saves only after playing kept ones.

## 1. What is pinned, and what a save takes from the cartridge

- `first()` writes the pin (`mobile/authority/local-story/authority.ts:194`). Open compares two fields: `content_hash`
  (`:98`) and `kernel_api` (`:102`), by equality. Either differing is `pinned_release_missing`, nothing written. The hash
  covers the whole compiled cartridge, words included (`lib/loka/content.ex:239`).
- Rows hold ids, definition references (with the cartridge **version** in them), numbers, jobs and open choices. They
  hold text *keys*, not prose. Receipts hold the command and the decision, whose lines are also keys; the Book looks the
  words up when it draws (`mobile/app/book/words.ts:28`), so an old line shows the new words.
- Ids of the starting world are `id(context, NIL, ordinal)`, counted over the sorted names (`kernel/ts/src/runtime/fresh.ts:41`).
  The [numeric profile](../spec/conformance/numeric-profile.md) (line 74) says a new room or detail shifts all that follow.

## 2. "Only words changed"

**Definition: the same `rules_hash` and the same `kernel_api`.** A second hash of the cartridge leaves out
every `text` value (keys stay), `manifest.title` and each fact's `meaning`. Anything else, a new text
key too, counts as rules: the safe side. As built, the app works the hash out from the cartridge it has just checked,
not the compiler: nothing is claimed that the phone must trust, and the artifact keeps its shape.

Where a word could still matter:
- *Decision or row:* none found. The one kernel read of words is a shop's sale line (`mechanics/commerce/rule.ts:63`):
  a blank one picks the generic line, so the receipt gets another key; no state differs, except at the query budget's edge (a condition of some 33,000 parts).
- *Replayed receipt:* the same decision, drawn with the new words.
- Words a player types or says (keywords, speech, ask topics) are outside `text`, so they count as rules.

## 3. Opening after a word change

1. Same `rules_hash` and `kernel_api`: load and run today's checks against the new cartridge. Nothing is written yet.
2. One transaction updates `content_hash` in `save.pin`, so the trace and story-point reports name the running release.
3. A crash before the commit leaves the old pin, after it the new one; both open.
4. A retried press with an old receipt gets its stored answer: the receipt check reads ids and digests, never the
   cartridge (`invocation.ts:63-69`). Tried: same answer, same revision, one receipt.

## 4. Opening after a change of rules or engine

**Ids.** The save keeps the list of starting names in order (`pin.names`; 13 KB for the showcase). A name keeps its
place and a new one goes to the end. A new game gets exactly today's ids (tried), so no fixture changes. Ids made from
the name would need no list, but change the id contract and about a hundred files.

**The fit, at open.** If the save's `rules_hash` and `kernel_api` are in the release's **carries** list: build the world
with the saved names plus the new ones; add the starting rows of the new names only, counted from the saved clock; correct
the old rows a changed number makes impossible, and no other; run every check, with `custodyValid` and `damaged()` always
on, and settle the time away; then write rows, names and pin in one transaction. It never deletes an old row. Any misfit
is `pinned_release_missing` with nothing written, not `save_corrupt`. ([As built](../system/save.md#when-the-rules-changed).)
Not in the list: refused as today.

| Change | Today, if only the pin moved | With the fit |
|---|---|---|
| number, new quest | opens right (tried) | same, but for the numbers below |
| new room, detail, item, person | wrong room, or `save_corrupt` (tried) | opens in place, plays on (tried) |
| removed room, player in it; removed item | | refused (tried) |
| removed room, nobody in it | | opens, plays on (tried) |
| removed quest in progress, population or one of its places; lowered population cap | refused (tried, its row planted by hand) | refused |
| lowered limit on carrying | by reading: refused if the save is above it | same |
| lowered maximum of a pool, an NPC's health, a fuel or a liquid | | opens; a value above it becomes it (tried) |
| changed recovery rate for the player's position | | opens; the new pace starts at the saved clock (tried) |
| NPC's hour moved; thing added to a full container; `knowledge` first used | | refused (tried) |
| thing added to an NPC dead in the save | | opens, the thing out of reach (tried) |
| cartridge `version` changed | `save_corrupt` (tried) | never do it: it is in every saved key |

So the author's rule after release is **add and change, never remove or rename**; put a room out of reach instead.

**"Tested on kept saves."** At each release, on the owner's computer, one command:
1. compares the new cartridge with the last released one and stops on any removed name;
2. takes the kept saves, made with the last released build by `bin/loka roam` runs of several lengths;
3. opens each in the new build and demands that old rows are byte-equal, but for those a changed number corrects, and the first page draws, then plays some
   hundred presses, a long wait and a reopen (`kernel/ts/play/breaks.ts` already does these);
4. only if all pass, writes the old `rules_hash` and `kernel_api` into **carries**, and keeps new saves for next time.
   An older release stays listed while its own kept saves pass, for a player who skipped an update.

CI runs the same command on the showcase. Kept saves only show what they hold: a rare state can still be refused on a
phone, never opened wrong in the ways the checks know. An engine change that reads old rows differently brings its own
reviewed row change, or the release waits. A refused player sees today's page (`mobile/app/SaveError.tsx:18`), the save kept.

## 5. Chapter two

Yes, if it is added to the same cartridge with the same `version`, as `chapters` allows ([cartridge](../system/cartridge.md)):
it is then new rooms, people and quests. A separate cartridge would not carry; that is the
[deferred carry-over](../decisions/owner-decision-carry-over-deferred-2026-10-15.md).

## 6. Slices

Slices 1 and 2 must be in the **first** release: a save without `rules_hash` and names can never be carried.

| PR | Files | Tests, by the break each catches | Rough size |
|---|---|---|---|
| 1. Words (built) | `cartridge.ts` in the kernel, `authority.ts`, `store.ts`, `save.md` | a corrected word refuses; a changed number passes as words; a failed commit loses the save; a retried press decides twice | 80 lines + tests |
| 2. Names and the fit (built) | `fresh.ts` and its job and population callers, `authority.ts`, `store.ts`, `created.ts`, `save.md`, numeric profile | a new room moves the player; a new person has no row or a job in the past; a misfit writes something; a failed commit leaves half a fit | 150 lines + tests |
| 3. The release check (built) | `kernel/ts/play`, `bin/loka`, kept showcase saves, `CHECKS.md` | a removed name passes; a save that opens and then sticks is listed; an old row is altered that no changed number forbids | 150 lines + tests |

Slice 2 adds rows to a player's save, so the daily spare copy (`loka-zdq12.10`) comes first, taken before the fit
writes. Slices 1 and 3 do not need it. `loka-oehox` (wording, not tempting a player to delete a good save) owns the page
a misfit shows; it should land before the release.

## 7. For the owner

1. After release, no name is removed or renamed, only put out of reach. *Recommended: yes.* Asked of the owner; slice 2 needs it.
2. When kept saves do not pass, the release waits, rather than players starting over (a phone cannot go back to
   the old app). *Yes, it waits: it follows from the way to release (PM).*
3. Kept saves of the prologue live with its private source and are tested only on their computer. *Yes, likewise (PM).*

## What was tried

On `toolbox_showcase`, each variant one source change: all refused today with `pinned_release_missing`. Then with the
pin moved by hand, and on `barrier_sampler`:

- One word: `content_hash` moves, `rules_hash` does not. A number, room, detail, item and quest each move both.
- `barrier_sampler` plus a room `alcove`: saved in the storeroom, **opens in the north room**, the chest beside the player
  gone. `custodyValid` runs at load only with `death`, a food holder or created things (`kernel/ts/src/runtime/created.ts:64`),
  so larger worlds say `save_corrupt` instead.
- A throwaway prototype of section 4: each save that opened had the same room and things held, then took 150 of 150
  presses and reopened.
- Not tried: a phone; a killed process (a rolled-back transaction stood in for it); a new population; a changed
  `kernel_api`; a removed fact or dialogue.

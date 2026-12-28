# loka-mgcff.30: Lock's key by reach, a shop's list, To fix opens Build's page, independent review (Build)

- PR #990, branch `builder/walk-offers`, reviewed at `43494f1246a44f02e29c1f8889a216aa7d155127`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (doors, things picked by name, Checks); [author preview](../system/cartridge.md#author-preview) (`GET /side`).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

1. A Lock never stops the world; where its key's side cannot be told, it is refused, nothing is written, and the reason is true. Holds while the world runs. **Does not hold** when it does not: F1.
2. `/side` has the guards of the other routes and leaves no copy behind. Holds.
3. A shop's offer lists what the compiler takes, and says truly why the rest is left out and how to add it. **Does not hold**: F2, F4, F5.
4. Where a known gap still stops the world, the message says why. **Does not hold**: F3.
5. To fix opens the right page; the code editor opens only from words that say so. Holds.

## Findings

Run on copies of sample worlds, by the server's routes and in headless Chrome.

- **F1 (blocker)** `kernel/ts/play/trial.ts:92-103`, `kernel/ts/play/write.ts:306`: when the world does not run, `/side` judges by the last good compile, which can be out of date. Lock then stops the world, or Door is refused untruly.
  1. `scars_sampler`: break `text.json`, delete the way between `hall` and `p`, press Lock on `p`'s east exit. The lock is made with its key in `p`. Mend `text.json`: `BARRIER_UNREACHABLE_KEY barriers/g.json`, from the Lock alone.
  2. The same with the start room moved from `hall` to `p` while broken, Lock pressed from `den`: the key goes to `den`, same stop.
  3. `boss_sampler`: break `resources.json`, delete the spawn `guards`, press Door on its way: "The spawn guards uses this way, so it takes no door or lock". No such spawn is left.

  book-ui.md says Lock is refused where the side cannot be told because the world does not run. Smallest fix: drop `last`, so `/side` tells nothing then and Lock gives its `NO_SIDE` reason; the sentence in cartridge.md changes with it. This is less code. The branch that handles it has no test: with `runs || rooms.has(near) ? room : undefined` cut to `room`, `author_lock`, `author_mapedit` and `first_writes` stay green.
- **F2 (should-fix)** `mobile/app/author/build/fits.ts:138`, `turns.ts:133`: `Items sold as one` offers every item in the world, with no line, and starts empty.
  `theft_sampler`, the shopkeeper, the ring's offer, `Price by how many are left`, `Add item`: pick a badge, then a ring, prices 3 and 2. The file gets `items: [badge, ring]`, `buy: [3, 2]` and the world stops. Nothing said that the first must be the offer's own item and price. An item another offer sells is offered too, and is refused with "This name or key is already taken", which is not what is wrong.
  The PR text names the stop as left. book-ui.md says each field offers only what the compiler takes there. Smallest fix: seed the list with the offer's item and price, and pass its field through the same filter.
- **F3 (should-fix)** the PR text: "the message then says why". For the stop of F2, Checks says only "shop › Sells and buys › 1 › Price by how many are left: this is not valid here." True for `stolen` turned off and for an item moved away; not here. Give this refusal its reason, or make F2 unable to happen.
- **F4 (should-fix)** `kernel/ts/play/world_card.ts:71`, reached from `mobile/app/author/build/world.tsx:112` by the shorter list: an item that exists is said not to.
  In an offer's Item, type `a badge`, which the shopkeeper does not hold: "No item is called “a badge”." The author can open that badge. The line under the field is right; the red one contradicts it.
- **F5 (should-fix)** `mobile/app/author/build/fits.ts:131-145`: what a seller holds is read from the last good compile, so the way out the page gives does not work while the world is stopped.
  Move the ring to the merchant: the world stops, and the words are good. Do as they say and start the ledger with the shopkeeper: the offer still lists only the ring, and typing `ledger` gives "No item is called “ledger”." and is not saved. Left are Undo, putting the ring back, or removing the offer. Same root as F1.
- **N1 (nit)** the last good page still draws an exit as bare after a Lock on a stopped world; a second press says "square's exit west already has barrier_1": true, but in keys (`kernel/ts/play/mapedit.ts:150`, older words).
- **N2 (nit)** `mobile/app/author/build/world.tsx:63`: the line says to set `Where it starts`. That caption stands only under `Everything else`; the item's page says "a shopkeeper has it at the start."
- **N3 (nit)** `kernel/ts/play/trial.ts:102`: `...without(near, dir)` is not needed, since only the way back can lead round the door; without it the lock tests stay green.
- **N4 (nit)** `mobile/app/author/build/checksaid.ts:162`: no test I ran fails when `rel === 'layout.json' ||` is removed.

## Tried and found right

- Lock from both sides, on a loop, three locks in a chain, beyond a one-way way, in a bundled area and over an area border; two presses at once (the second refused, nothing half written); every way of the sample worlds tried. No running world stopped. Hidden, one-way, spawn and dive ways are refused beside the button, truly, with nothing written. "Undo Lock" takes back every file in one step.
- Door refused on a spawn's or a dive's way, and no `Copy` on an offer: the compiler refuses both, so no author loses something that worked.
- `/side`: another host 403, another world 421, another origin no right to read; odd `room` or `dir` answers `{}`; no copy left behind. Its wait shows as "Building…", 4 to 10 s on a loaded machine.
- The shop's Item list agrees with the compiler on the standing, prices, theft and property samples, `stolen` included. `New item` there starts with the seller, and Undo restores both files.
- `not_carried` and `unheld`: no other diagnostic of that code found with those data keys; code and path unchanged. `stolen` turned off names the shop and the item.
- To fix at 1280, one planted refusal in each of 21 places (`/open` stubbed): each row opened the right page of the right thing, and `/open` was never called. A refusal of a whole thing opened its page at 390. Doors and lids take their name from one place (`leads.ts` `doorSaid`).
- Planted faults caught: sides swapped, the spawn check skipped, `stolen` ignored, items sold twice.

## Not checked

The field-by-field To fix walk at 390 (whole things only); the code editor's own opening; a pattern's shop by a mutant; mutants in Elixir; the browser suite with faults planted; Safari, Firefox, a phone. That a page of another origin could start compiles through `GET /side` was reasoned, not shown; it cannot read the answer.

Verdict: **CHANGES REQUIRED** (F1 to F5).

## Re-check at 5fc311a83885654c4b51a26af538b79d1cc7eb5d

Read: `git diff 43494f124 5fc311a83` and the direct callers. Run on copies of sample worlds stopped by something else, by the server's routes and in headless Chrome. CI: `ci`, `book-e2e` and `graph-diff` succeeded.

**Dispositions, each step repeated.**

- **F1 fixed.** Each of the three stopped worlds: Lock is refused with the true reason and nothing is written; Door is no longer refused for a spawn that is gone. Once mended, Lock works. Mutant (`side` answering `{room}` while stopped): 2 tests red.
- **F2, F3 fixed** for `Price by how many are left`: the list starts with the offer's own item and price, and offers what an offer does. Mutant on `leading`'s size rule: red.
- **F4 fixed.** The refusal under the box agrees with the line and is true.
- **F5 fixed.** The message's own advice followed to the end, without Undo: the ledger is offered, saved, and the world runs again.
- **N2** nearly: `Where it starts` is under `Everything else`, then `All settings`, one press deeper than `mobile/app/author/build/world.tsx:64` says. **N3** gone. **N4** fixed: the mutant is red now.

**The moment between.** Just broken or just mended, compile not back: Lock and Door judge by a compile of the files as they are. The shop's list can be the old one for about 0.6 s after a break and 2 s after a mend; nothing wrong could be written in it.

**No server answers.** The sentence is true, with the right folder. Typed words are kept (a line, and a shop's price); `Try again` works once the server is back, and the note goes. Where it is shown: R1.

**Findings.**

- **R1 (should-fix, a regression of this round)** `mobile/app/author/build/page.ts:33-35`: the first refusal with no server is not beside the press. Stop all of `bin/author.sh`, press Lock, Door or Undo, or change a shop's price: the same sentence stands twice in the top strip, one above the other, and nothing beside the button; it stays so. The next press shows it beside. `heardFrom(SILENT)` redraws the strip before the refusal is set, and `refused.tsx` `settle` measures once, before the button's own line is drawn. With that one line taken out the first press is right. With only the author API stopped (502) it is right too.
- **R2 (should-fix, tests)** two rules of this round have no test; each fault leaves the files that import it green.
  1. `mobile/app/author/build/fits.ts:152`: `!stopped()` taken out of `lacking` (`fits`, `shop`, `worldpage` run). In a stopped world the line under an offer's Item then speaks by the old compile, which is F5's root.
  2. `mobile/app/author/build/form.tsx:262`: `Copy` allowed again in `stock.items` (`shop` run). A copied item stops the world.
- **R3 (should-fix, the PR text)** "each stops the world, and Checks then says why" is not true of two of those it lists. A door on a spawn's way: "guards: and walk to: this is not valid here.", the door never named, though the text also says Checks names it. `stolen` beside `Price by how many are left`: "Buys only stolen ones: this is not valid here." True of `stolen` turned off and of an item moved away. The words are older than the PR, so correcting the text is enough here.

**Follow-ups.** Checks' words for the two cases of R3. N2's path. `Remove buy` with equal prices does nothing and says nothing. An Undo pressed with no server takes its chip away for good (`mobile/app/author/build/Build.tsx:242-257`, older than this round); the server's journal is in memory, so a restart would lose that undo anyway.

**Not checked.** A phone that loses its network (only a stopped server); 390 px in this round; Safari and Firefox; the browser suite with faults planted.

Verdict: **CHANGES REQUIRED** (R1, R2, R3; all small).

## Re-check at 58ac9db08bc8e1bad15a01fb5d9024a938419342

Read: `git diff 5fc311a83 58ac9db08`. Run in Chromium on a copy of a sample world, at 1280 and 390. CI: `ci`, `book-e2e` and `graph-diff` succeeded.

**Dispositions.**

- **R1 fixed.** With no server, the first press of Lock and a first price say the sentence once, beside what was pressed, fully in sight. The 8 new cases of `mobile/app/tests/build_rows.ts` pass. Without the condition at `mobile/app/author/build/Build.tsx:306` all 8 are red; without `position` and `zIndex` at `mobile/app/author/build/refused.tsx:65` the 4 price cases are red.
- **R2 fixed.** `!stopped()` taken out of `lacking`, and `Copy` allowed again in `stock.items`: each turns its own new test in `mobile/app/author/shop.test.ts` red.
- **R3 fixed.** The PR text now says in both places what was measured.
- **N2 fixed.** The line names `Everything else`, `All settings`, `Where it starts`. A wrong path and a wrong field name each turn the new test red.

**Can `newsLine` hide a message told nowhere else?** In one state (R4). Otherwise the strip's note comes back once the refusal closes: seen after Escape, a press elsewhere, the Checks and Map tabs, Build off and on, and Contents over the page at 390.

**Does the refusal on top take the pencil's presses?** No. It covers about 8 px of the top of the 44 px box of `Edit the words`. Clicks at its middle, 14 px down and 4 px from its top edge all opened the words at both widths, and the typed price was kept.

**Finding.**

- **R4 (nit, new here)** `mobile/app/author/build/Build.tsx:306`: a refusal scrolled out of sight still keeps the note off the strip. No server, a shop's page, change a price, scroll down by wheel (or move on by Tab): nothing in sight says the server is stopped until the page is scrolled back, or the next press or Escape. Before this commit the strip kept it. No words are lost, and the next refused write says it again.

**Not checked.** A phone, or a device that loses its network; Safari and Firefox; N2's path by hand in a browser (its test only). The condition loosened to "any refusal hides the note" leaves the 59 unit tests run green; the browser rows were not run against it.

Verdict: **APPROVE WITH NOTES** (R4).

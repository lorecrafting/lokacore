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

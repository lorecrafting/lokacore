# loka-mgcff.21: new things known by their words, no empty window at a compile, saved words asked about, independent review (Build)

- PR #984, branch `builder/final-13-small-2`, reviewed at `244342acb9ef9ebe234d7ce3fb01052f86f10fab`, base `6c2eeb659`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only); [author preview](../system/cartridge.md#author-preview) (`/undo`); [builder words](../design/builder-words.md).
- CI at that commit, asked once: `ci` and `graph-diff` succeeded; `book-e2e` was still running.
- No blocker, no should-fix; four nits, two questions.

## Must be true

From the cited sections and the brief, written before the diff was read.

1. No path drops typed words: a full store, a reload, a conflict, Undo, a box closed. Holds for every word that reached a box; Q1 is of keys pressed before there is one.
2. `/undo {ids}` takes back all or none: two ids on one file, an id twice, a write between. Holds.
3. A player outside the author preview sees no change, and the page's inline script does nothing there. Holds by reading only.
4. A first name writes keywords only while they are the starter's own, in the same Undo, and never touches the author's. Holds; N1 is what it writes.
5. Where a box's words changed elsewhere, nothing is written until answered; the box's own save never asks. Holds.
6. A fare is written both ways in one gesture and one Undo. Holds in the unit test only.

## Findings

- **N1 (nit)** `kernel/ts/play/known_by.ts:13` (`typed`). The words written are not always ones a player types. `Straße` gives `e` and `stra_e`, `Łódź cap` gives `odz_cap`, `Æther stone` gives `ther_stone`:
  NFD does not split these letters, so they are dropped. Its comment says it reads names "as the target rule reads them", but that rule (`kernel/ts/src/commands/target.ts:23`) keeps an apostrophe, a hyphen and an
  accent: `keeper's coat` is compared as `keeper's_coat`, and `keepers_coat` is written. The last word alone still works for such a name. A keyword is ASCII by schema, so the comment is what to correct.
- **N2 (nit)** `mobile/app/author/build/person.tsx:217` (`coinRow`). In a world with no money, on a person's page, press `Shop`: `Type the money name first, then press Shop.` is said and the box opens,
  but the cursor falls to the page's body. By keyboard, what is typed next goes nowhere, and Tab starts from the top.
- **N3 (nit)** `mobile/app/author/build/checksaid.ts` (`refused`, the value before `said`). The row that offers `Link a word` shows a raw text key: `an oilskin coat: line in the room: “item.oilskin.room”: no word here
  leads to “an oilskin coat”, so it cannot be pressed.` Seen at 390 and 1440 where the line is a text key. The quoting is older than this change; its new words are the ones it stands in.
- **N4 (nit)** `mobile/app/author/theirs.test.ts:103`. The test named for a box's own save stays green with `&& before.get(box) !== shown` taken out of `elsewhere` (`formwrite.ts`). `author/rulepage.test.ts:383` does fail, so the rule is
  covered, but not where a reader looks.

## Questions

- **Q1** Eleven letters typed in the 1.4 s or so after a reload, before the box had the cursor, were lost; the rest landed in the box. The spec says the kept picture "takes no press", and base's empty window should lose
  the same (not run on base). Is it wanted that a picture that looks ready takes no typing?
- **Q2** `mobile/app/author/build/world.tsx:244` (`field`): a reference picked by typing is written over another program's change with no question (by reading only). Are references meant to be outside the rule for typed words?

## Evidence

| Fault planted | Result |
| --- | --- |
| `/undo` without `left`; with one check skipped | `write` fails, both |
| `known_by.ts`: the counted-key check gone | killed |
| `still` ignores the draft | `theirs` fails |
| `over` not taken back on a reload | `formkeep` fails |
| `elsewhere` without `before` | `theirs` passes, `rulepage` fails (N4) |
| `mends` ignores a refusal | `checks` fails |
| `Link a word` always links the first such word | `linkword` fails |
| `fares` without the way back | `fare` fails |

- Kept picture and drafts, real Chrome, 390 and 1440, on a copy of a sample world: with the store filled near its limit the picture's write was refused at 1440 and the draft came back; a second reload at 0, 100, 300, 600, 1000 and
  1500 ms after the first kept the draft each time.
- `/undo`: an id twice is undone once; two ids on one file with a write between, or one stale of two, are refused and neither file changes; an edit then a move goes back whole; bad ids are refused.
- Words changed by another program under a box: asked, the file left as theirs over a blur, a reload, a failing compile and its fix. `Keep mine` and `Take theirs` reached by Tab and pressed by Enter; one Undo puts theirs back and does
  not ask. Two boxes are answered apart. The Checks badge was right in each state.
- `Link a word` and the money name by keyboard: the word pressed is the one linked, one Undo gives it back; a half-typed money name outlasts a reload; one Undo takes back the coin, the ware and the shop.
- Tests' honesty: every changed test hunk read; no weakened assertion, no expected value from the code under test.

## Not checked

- A real second tab or a real phone: another device was a second program writing the file.
- A released web build and a plain preview: the inline script is without effect there by reading only. Native; a screen reader.
- A Book that never draws (the 8 s drop, by reading); a held part with a conflict (`held.ts`); `fares` in a browser.
- The full suites, and the author's own mutation run.

**Verdict: APPROVE WITH NOTES** at `244342acb9ef9ebe234d7ce3fb01052f86f10fab`.

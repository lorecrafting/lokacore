# loka-hcnlh.184.12: a cutscene's pages on its own sheet, independent review

- PR #947, branch `builder/cutscene-12`, reviewed at `eae42df105038a10ab839e1514dea8167923ce47`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Cutscene), [builder-words.md](../design/builder-words.md), [book-ui.md](../system/book-ui.md) (A cutscene's own sheet).
- CI at the head: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. Words typed in a page's box are written to that page, or stay in that page's box; no act, write or reload moves or hides them.
2. An act changes the page the author pressed it on, or is refused with why; also when another editor changed the file.
3. A `.cut` and a cutscene's own `steps` each go through their own writer, and neither replaces pages it cannot see (extends, a pattern, an unread `.cut`).
4. Preview reads as the player will, writes nothing and leaves the playtest and saves be.
5. The only word a player could read that Build writes is `~`.

## Findings

- **B1 (blocker)** `mobile/app/author/build/cutpages.tsx:72`: a page's unsaved words and cursor are kept under "the nth page with these words", so writing one unwritten page renumbers the unwritten ones after it. In a `.cut` of three new pages (`~`, `~`, `~`), type `One.` in page 1, go to page 2 and type `Two.` while page 1 saves. After the reload page 2 is empty; `Two.` and the cursor are in page 3, and leaving the box writes `One.`, `~`, `Two.`. With two new pages, `Two.` is in no box at all, and acts are not held: `Add a page` goes through and `Two.` then shows on the page just added. Leaving page 2 before page 1 has saved does the same (`another change was still saving`, then the words under page 3). This is the ordinary way to write a new cutscene. Pages that repeat written words do it too. The suite does not cover it: with the count fixed at 0, `cutscene_pages`, `cutscene`, `scene` and `scene_structure` stay green. Smallest fix: key an unwritten page by its place (`unwritten(w) ? i : …`). Tried and put back: both cases above come out right and the `cutscene_pages` and `cutscene` tests pass. It does not cover page 1's words splitting it in two (an empty line): the drafts below must then move down by the pages added. Add a test for each.
- **S1 (should-fix)** `mobile/app/author/build/cutpages.tsx:185`: for a cutscene with its own `steps`, "changed since" compares the steps without their words. Sheet drawn with `A.`, `B.`, `C.`; another editor makes the file `NEW.`, `A.`, `B.`; `Remove` on `A.` deletes `NEW.` and says nothing. `Move up` and `Move down` act by the same index. book-ui.md says such an act is refused, as the `.cut`'s is. Fix: also refuse when the words differ on any page but the one just typed in.
- **S2 (should-fix)** `mobile/app/author/build/cutpages.tsx:71-73`: when another editor changed the words of the page being typed in, the save is refused, and after the reload the typed words are in no box, nothing says so, and acts are not held (`held` looks only at the keys drawn). Type `B2.` in `B.` while the file's page becomes `Bx.`: the box shows `Bx.`, `B2.` is only in the kept drafts. The comment admits the limit, but it loses what the author typed. Fix: show each draft of the file that no page claims, as a dim line with its words, and count it in `held`.
- **N1 (nit)** `mobile/app/author/build/cutpages.tsx:211`: the box of a page in `steps` is kept by index. A refused `A2.` for `A.`, after another editor put `NEW.` first, shows in `NEW.`'s box, and leaving it writes over `NEW.`. The generic form did this before the PR; the `.cut` side is guarded and tested.
- **N2 (nit)** `mobile/app/author/build/cutpages.tsx:249`: Preview stays on when the sheet is closed without a reload: opened again, the cutscene starts at `Page 2 of 3` with no boxes. End it as the sheet closes.
- **N3 (nit)** a cutscene inside an area bundle (`areas/<a>.json`, `scenes`) is still drawn by the generic form, with no pages or Preview (`generic.tsx:280` goes by the file's kind). Nothing is written wrongly. A line in book-ui.md would do.

## Evidence

- Green from the head: `cutscene_pages` 12, `cutscene` 9, `scene` 16, `generic` 803, `story` 24, `scene_structure` 3.
- B1, S1, S2, N1 to N3 were each run with the suite's own small author server in a scratch test, since deleted. That the web reload carries drafts and cursor by key was read in `formwrite.ts`, not run in a browser.
- 14 breaks planted one at a time from green and put back, against `cutscene_pages`, `cutscene`, `scene` and `scene_structure`: 13 caught (the place after a split, acts held, the several-pages refusal, steps changed, waiting for the box, keeping refused words, Preview's end, a first word other than `~`, a child's first page, an unread `.cut` twice, an emptied page, extra empty lines). The other is B1.
- Held up: distinct pages typed on while another saves; closing the sheet while typing; Preview pressed straight from a box (writes the words, shows them after the reload; nothing else written); CRLF and indented lines read right; a box emptied writes `~`; `---` typed in a page is refused.
- The PR's "about 40 planted breaks, all caught in the end" and 1311 Build tests were not rerun.
- Not checked: browser suites, the live page, screenshots, a phone, a screen reader, the full suites, the Elixir compile of a written file, `cartridges/prologue` (unread by rule).

Verdict at `eae42df10`: **CHANGES REQUIRED**

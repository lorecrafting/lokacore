# loka-hcnlh.184.12: a cutscene's pages on its own sheet, independent review

- PR #947, branch `builder/cutscene-12`, first reviewed at `eae42df105038a10ab839e1514dea8167923ce47`, re-checked at `29eaf48fb2eba7a6b56fd70df0f23d4f58385dfa` and `6804777356c2c8fec39eabcf9025da3b18150512`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Cutscene), [builder-words.md](../design/builder-words.md), [book-ui.md](../system/book-ui.md) (A cutscene's own sheet).
- CI at the first head: `ci`, `book-e2e` and `graph-diff` green; at the re-check's, `graph-diff` green, `ci` and `book-e2e` still running when asked.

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

## Re-check at `29eaf48fb` (the one fix commit)

- **B1 fixed.** Two and three drafts, with the cursor, follow their pages as an earlier page saves as one page, as two or as none (`~`), and stay put when it is refused.
- **S2 fixed for the case reported, and it opened R1.** A page changed, removed or worded elsewhere, or a `.cut` that is gone: the typed words are said with `Discard`, and acts are held.
- **S1 fixed for the case reported**; what is left is R3.
- **N2 and N3 fixed.** N1 left, agreed: older than this PR.

New, from the fix:

- **R1 (blocker)** `mobile/app/author/build/cutdrafts.tsx:41`: when a page is written, every draft kept under its place is taken to its new words, also one said under the pages as `Not saved`. Pages `A.`, `B.`, `C.`; type `B2.` in `B.` while another editor makes it `Bx.`: `Not saved: “B2.” … Copy it to where it goes`. Do so: type `Bx. B2.` in that page and leave it. The file is right, but the box now shows `B2.`, the line is gone and acts are held with `Click into their page, then out, to save them`. Doing that writes `B2.` over `Bx. B2.`. Two more ways in:
  - With no other editor: write `X.`, an empty line, `Y.` in a new page, and type more in it as it saves (those words are rightly said as not saved). Then change page 1 to `X. New.`: its box shows the old words over the saved ones.
  - Type on in the page while its new words save: both drafts get one key, and `B2.` is dropped unseen.

  Least fix: give `went` the words the page was typed over, and take a draft of the page itself only when `d.words` are those. Tried and put back: all three come out right and `cutscene_pages` stays 21 of 21. Add the first case as a test.
- **R2 (should-fix)** `mobile/app/author/cutscene_pages.test.ts:201-227`: the `, reloaded` tests do not test the reload. With `hiding.add(…)` (`cutdrafts.tsx:43`) doing nothing they stay green, since the harness keeps the module's `gone` and the next draw follows it; a real reload loses `gone`, and B1 would be back on the web. Least fix: after running `hiding`, check the drafts' keys (or places) before `s.reload()`. Also green when broken: the `!more` of line 41 (more typed in a page that saves as two would show over its first half), and `'~'` for an emptied page (line 38; the test's server writes an empty page where the real one writes `~`). One test of each.
- **R3 (nit)** `mobile/app/author/build/cutpages.tsx:174`: `written` stays true till the page loads again, so a page of `steps` written once is never compared again. Two pages, both written; another editor swaps them; `Remove` on `A2.` before the sheet redraws deletes `B2.` and says nothing. It needs a second editor within that moment, and on the web most writes reload. Fix: compare with the words last written there, not with none.
- **R4 (nit)** `mobile/app/author/build/cutdrafts.tsx:35`: a page typed with an indented line (`X`, then ` y`) is kept under words the file does not have, as its lines are trimmed. More typed in it as it saves is then said as `Not saved` rather than left in its box. Nothing is lost.

Evidence: `cutscene_pages` 21, `cutscene` 9, `scene` 16, `generic` 803, all green. About 20 cases run in a scratch test on the suite's own server, since deleted; for the web, `hiding` was run before the redraw. 14 breaks planted from green, one at a time, each put back: 8 caught. Of the other six, three are R2; the other three are a draft moved onto a page that has one, a write followed before its bytes are drawn, and the count of `steps`, each needing a rarer state, not probed further.

Not checked: browser suites, the live page and its real reload, a phone, a screen reader, the full suites, `scene_structure` and `story` again, `cartridges/prologue` (unread by rule).

Verdict at `29eaf48fb`: **CHANGES REQUIRED** (R1; R2 with it)

## Author's fixes after the re-check

- **R1** a draft moves to its page's new words only when it was typed over the old ones. **R2** the reload tests read the kept keys, and one test each covers a page emptied, set in, split and written again. **R4** the key's lines are trimmed as the file's are. The five breaks were each shown red.
- **R3** left: it needs a second editor between a write and its redraw.

## Re-check at `680477735` (that one commit)

- **R1 fixed** (`mobile/app/author/build/cutdrafts.tsx:41`): a draft is taken to its page's new words only if typed over the old ones. The case reported is now a test.
- **R2 fixed.** The reload tests read the kept keys before the redraw, and the two untested branches have a test each.
- **R4 fixed** (`mobile/app/author/build/cutdrafts.tsx:35`): a page set in keeps what is typed on in its box.
- **R3 and N1 left** (nits), agreed: R3 needs a second editor between a write and its redraw; N1 is older than this PR.
- Nothing new found.

Evidence: `cutscene_pages` 23 of 23. Five breaks planted from green, one at a time, each put back, each turning one test red: the `d.words === over` check gone, `hiding` doing nothing, `!more` gone, an emptied page not `~`, the lines not trimmed. CI when asked: `graph-diff` green, `ci` and `book-e2e` still running.

Not checked: the real web reload in a browser (the PM's own check), R1's two other ways in run again at this commit (they came right with the same fix tried at the last re-check), the other suites, `cartridges/prologue` (unread by rule).

Verdict at `680477735`: **APPROVE WITH NOTES** (R3 and N1 stay as nits)

Author's check of the real web reload, in Chrome on the sample world, after the reviewer's last planted break was put back: `Two` typed in page 2 while page 1 saved; page 1 split in two and page 3 typed in as the page reloaded; then `Add a page`. The file read `One.`, `One b.`, `Two!`, `Three`, `~`, and the cursor stayed in its page.

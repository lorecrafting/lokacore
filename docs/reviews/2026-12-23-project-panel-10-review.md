# loka-hcnlh.184.10: the Project panel as one list and one search, independent review

- PR #944, branch `builder/index-10`, reviewed at `bac044500634c674e92aedff506fc772b5b9af5a`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Project; A large world), [builder-words.md](../design/builder-words.md), [book-ui.md](../system/book-ui.md) (author mode, Project bullets).
- CI at the head: `lint` and `ci-green` red (B1); every other check green.
- First verdict: **CHANGES REQUIRED** (two blockers, two should-fix).

## Must be true

1. Whatever the palette, Find, Recent and Contents reached is still reached, or its loss is written in the spec; every kind that had Delete has it.
2. Each thing is listed once, under its own kind and name, and opens a page that draws.
3. Off Build, and in any field that is not the search, the keys belong to the Book or that field.
4. The search shows the words as they are now, never an older answer.
5. A blank world and one that does not compile still draw the panel.
6. A letter typed in the largest world costs no visible delay.

## Findings

- **B1 (blocker)** `kernel/ts/test/palette.test.ts:61`: `contentGraph(content as never)` fails `bin/check_as_never.sh` (one, baseline 0), so hosted `lint` is red. The lint steps after it were skipped and have not passed at this head.
- **B2 (blocker)** `mobile/app/author/palette.test.ts`, `mobile/app/author/project.test.ts`: five breaks of core logic leave both files, and the 25 other author test files that import these modules, green.
  - `mobile/app/author/build/palette.tsx:64`, the `on` check removed: with Build off, Cmd-K opens the panel and Esc, Cmd-Z and Cmd-E can be taken from the Book. The base's test "off Build, the keys are the Book's" caught this; this PR deletes it and puts nothing in its place. Restore it.
  - `mobile/app/author/build/palette.tsx:69`, `top() === 'contents'` removed: Esc over another sheet clears the search kept beneath and is swallowed.
  - `mobile/app/author/build/things.ts:95`: behaviours left out of the list.
  - `mobile/app/author/build/things.ts:80`: an area's page written as `room:<key>`.
  - `mobile/app/author/build/things.ts:43`: the `bundled` fallback dropped, so a thing written in a bundle loses its page.
- **S1 (should-fix)** `mobile/app/author/build/search.tsx:50-55`: `/find` is asked only when the search is typed in, so found words go stale. Search `oven`, open the row "The oven is hot.", change the line, close the page: the kept search still shows the old line. In the same way, words just written stay "Nothing found." Reproduced with a new `/story` arriving. The base's palette asked afresh on each opening. Ask again when the world changes or the panel is opened.
- **S2 (should-fix)** `mobile/app/author/build/palette.tsx:68-69`: a kept search takes Esc from the Book. Wide layout, a search kept, Project on top, focus on a Book button inside an open option list (`mobile/app/book/actions.tsx:113`): the first Esc clears the search and is stopped, and the list closes only on a second. Reproduced at the key handler with a button as the target, not in a browser. `elsewhere` lets go only for text fields.
- **N1 (nit)** `kernel/ts/play/palette.ts:31`, used at `:49`: one-word prose outside `text.json` is never found. `"prose": "Leave",` in a dialogue gives nothing for `leave`, while `Leave now` is found. The committed cartridges hold four such lines (`speech_sampler/areas/village.json`).
- **N2 (nit)** `kernel/ts/play/palette.ts:38`: a script line of a `.scene` that is a direction or a comment is shown as the player's words. `npc: stranger` in `identity_sampler/scenes/stranger_talk.scene` is quoted for `stranger`, against the `book-ui.md` line that a reference is no words.
- **N3 (nit)** `docs/design/builder-words.md:210-212`: the edit broke a sentence: "which folds them again" has lost its full stop and runs into an indented "Rule:".
- **Question** `kernel/ts/play/find.ts:76`: `/find` still works out `refs` on each search, though no screen reads them since Find went. Drop them, or is a use planned? With Find gone, is there still a way to see what refers to one attribute, whose page (`attributes.json`) all attributes share? Not settled here.

## Evidence

- The list built from the compiled data of the 112 committed cartridges that compiled (the private one not read): no thing twice, every page has a sheet, no sheet threw. The only things left out are four of codex_sampler's five `wanderer` reactions, which are one rule in one file, listed once as intended.
- A world that does not compile and a blank one: no throw, every group at 0, commands still offered.
- Speed on toolbox_showcase (699 things): about 17 ms to rebuild, only when the world changes; 0.3 to 1.1 ms a letter; 0.4 to 2.4 ms to draw.
- Nothing else found lost. Delete is on the page of a room, a person or item, a quest and every other file but the root ones, which never had it. The room page still edits exits, doors and locks. Search by a text key is gone, as `book-ui.md` now says.
- Eleven further planted breaks caught: Esc in another field, a late answer, once per rule, a twin's key, a pool in no file, the cap counted before the filter, the `/find` filter off, Undo always listed, the typing pause, a failed search unsaid, a shared page in Recent.
- `project.test.ts` 13 of 13, `mobile/app/author/palette.test.ts` 10 of 10, `kernel/ts/test/palette.test.ts` 3 of 3, `find.test.ts` 8 of 8. The changed tests were read: literal expected values.
- Not run: browser suites (green in CI, not run against the planted breaks), the live page, a phone, a screen reader.

## Re-check at `b189dc5f299a47096a0d122d4515c4932a0ecc8d`

That one commit only. It was not pushed when read, so it has no hosted run: the red `lint` still shown on the PR is the first head's.

- **B1** fixed: `bin/check_as_never.sh` passes.
- **B2** fixed: all five breaks planted again, each caught.
- **S1** fixed: words are asked for again when the world changes, once for each world; a failed search does not repeat itself.
- **S2** fixed: Esc is taken only from the search field.
- **N1** fixed: a word with a capital is found, and a scan of the committed cartridges shows no key or reference let in by it. A single word all in lower case is still taken for a key; accepted, the two cannot be told apart.
- **N2** fixed: the directions skipped are those `lib/loka/content/scene_files.ex` reads. **N3** fixed.
- **Question** answered: `/find` keeps `refs`, documented for tools; what refers to one attribute is a loss now stated in `book-ui.md` and filed as loka-hcnlh.184.38.

New, none blocking:

- **N4 (nit)** `mobile/app/author/build/search.tsx:66`: the second asking also puts the chosen row back to the first. Search `oven`, Down to the second row, a file changes, Enter: another page opens (reproduced: `npc:nell` where `room:hall` was chosen). Reset only when the answer is to a new search.
- **N5 (nit)** two breaks no test catches; the code is right. `mobile/app/author/build/palette.tsx:67` without `!!sought()`: Esc in an empty search is swallowed. `kernel/ts/play/palette.ts:33` without `(:|$)`: the line of a speaker whose key begins `with` or `once` is lost.

Evidence: 14 planted breaks, 11 caught; the others are the two of N5 and directions skipped in a `.cut` too, which has none. `project.test.ts` 16 of 16, `mobile/app/author/palette.test.ts` 11 of 11, `kernel/ts/test/palette.test.ts` 3 of 3, `find.test.ts` 8 of 8, `live.test.ts` 9 of 9; `bin/check_docs.exs` clean. Browser suites, the lint red controls and the live page not run.

Final verdict: **APPROVED** (nits only), on hosted checks passing at this head.

## Last look at `94da611d69327e05917d97b3e1a0c37523fdbca0`

Only the change since the head above. It has no hosted run either when read.

- **N4** fixed: the same search asked again keeps the chosen row; a test holds it. **N5** fixed: both missing tests are there. All three breaks planted again at this head, each caught.
- **Remark, no change asked** `mobile/app/author/build/search.tsx:67`: the row is kept by its place, not by what it is. If the file change also adds or removes a row above it, the mark stands on its neighbour (read, not run). The mark shows which row Enter opens.

Evidence: `project.test.ts` 16 of 16, `mobile/app/author/palette.test.ts` 11 of 11, `kernel/ts/test/palette.test.ts` 3 of 3. Browser suites and the live page not run.

Final verdict: **APPROVE**, on hosted checks passing at this head.

# loka-mgcff.7: a cutscene's own page plays its pages first, independent review

- PR #964, branch `builder/quiet-7`, reviewed at `a47f6ace44c6e96516257b67cdddf669c59fbfdc`.
- Governing: [book UI](../system/book-ui.md), "A cutscene's own page" and "When a cutscene plays"; [builder words](../design/builder-words.md); mock-up `docs/design/build-quiet.html` (`scene`); [mechanics](../system/mechanics.md), modal scenes and dreams; `lib/loka/content/extends.ex`, `scenes.ex`, `dreams.ex`.
- CI at that commit, looked at once: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. Every sentence is true of the scene the game plays: each trigger kind, a dream, a pattern, a child, a file not compiled.
2. Typed words are never lost, hidden or written to another page.
3. Every field the old sheet reached can be reached and removed, and a Checks row opens the field it names.
4. A cutscene with no name can be told from the others wherever it is named.
5. Turning pages writes nothing, leaves the playtest alone and starts again once the page is closed.
6. Pages come in the player's order; a dream shows its question and answers.
7. Pencils and dots can be pressed at 390 and 1440 px.

1 fails (S1, S2). 2: no word was lost, but unsaved words can be hidden (S3). 3 fails for one aim (S4). 4 to 7 hold.

## Findings

- **S1 (should-fix)** `mobile/app/author/build/cutscene.tsx:69`: `said` reads only the child's own file, though the compiler merges a child over its parent. A child holding only `steps`, over an abstract parent with `on: {entered}` and `treatment`, compiles and plays. Its page says `It does not play yet: pick when.` under its own title `When the player enters Ferry Landing`, and leaves its `reverie` unsaid. A child with only `on: {"outcome": "success"}` also compiles and reads `undefined reaches success`; one with only `on_end: {"outcome": …}` reads `Then ….`. The quest page merges for this (`wholeOf`, `quest.tsx:160`).
- **S2 (should-fix)** `mobile/app/author/build/cutscene.tsx:75`: `The player cannot skip it.` is false of a dream. A dream's Close returns to the world with no write (`mechanics.md:1868`); only a modal scene is not skippable (`mechanics.md:593`). The old sheet said it too, and the new bullet in `book-ui.md:1832` repeats it for every cutscene, so both need the exception.
- **S3 (should-fix)** `mobile/app/author/build/cutscene.tsx:181`: `unsaved` looks for drafts under the scene's file and its `.cut`, but a page whose words are a text key keeps its draft under `text.json:["<key>"]` (`form.tsx:290`). Type in such a page, have the write refused as stale, press the pencil: the boxes shut and the page plays the old words. The typed words come back when it is opened again, but the spec says unsaved pages stand open. Pages written in place (`{prose}`) do stay open.
- **S4 (should-fix)** `mobile/app/author/build/cutscene.tsx:234`: `Advanced` no longer opens for an aim at `steps` (it did before this PR). The compiler reports a wrong step as `["steps", i, "type"]` (`lib/loka/content/scenes.ex:120`). That Checks row now opens only the pages, where no field for a step's type is drawn, and the raw `steps` stay shut under `Everything else`, `Advanced`. The spec says a row aimed at one of these opens it.
- **S5 (should-fix, test only)**: six mistakes, planted one at a time, leave `cutscene`, `cutscene_pages`, `generic`, `scene`, `project` and `add` tests green:
  - `cutscene.tsx:96`: the `playsWhen` guard dropped, so a `presentation_only` scene not on a rest is said to play once.
  - `cutscene.tsx:183`: the `["steps"` half of `unsaved` dropped, so pages in the scene's own file shut over unsaved words.
  - `cutscene.tsx:179`: a dream's question and answers left out of `blank`, so unwritten answers do not hold the pages open.
  - `cutscene.tsx:117`: the `<quest> is now unused` note dropped.
  - `cutpages.tsx:287`: a dot turns one page too far; the test has two pages and the clamp hides it. Three pages would show it.
  - `trigger.tsx:143`: the empty `on` guard dropped, so a cutscene with `on: {}` is titled by a moment that is not set.
- **N1 (nit)** `mobile/app/author/build/cutscene.tsx:75`: an abstract pattern with `on` is said to play once, though a pattern never plays; with `on: {"entered": {"param": "r"}}` it reads `the player enters [object Object]`.
- **N2 (nit)** the PR body gives no `/code-review` result.
- **Q1 (question)** `mobile/app/author/build/sentencepick.tsx:77`, `refs.ts:42`: links to a nameless cutscene still call it by its key, while its title and Project call it by its moment. The spec promises only those two; is the key meant to stay in links?

## Evidence

- `cutscene.test.ts` and `cutscene_pages.test.ts`: 35 pass.
- Sentences drawn for 18 made-up cutscenes: every modal trigger kind and a full `on_end` read right; S1, S2 and N1 are the ones that do not. Both S1 children were compiled with the real compiler on a copy of `scene_sampler`.
- 33 mistakes planted one at a time: 24 caught by those two files and 2 by `generic`, `scene`, `project` or `add`. Of the seven left, six are S5; the seventh (`aria-current` on a dot) is asserted by the `QuietParts` story, which was read, not run.
- Chrome at 1440 and 390 px on `scene_sampler` with scenes added: a cutscene of 15 pages turned by five of its dots (each 22 by 44 px, wrapping to a second row at 1440) and by `Continue`; both pencils pressed (44 by 44 px). After turning, the scene's file and the browser's storage were unchanged. Two cutscenes in rooms both titled Hall are listed as `When the player enters Hall (hall_a)` and `(hall_b)`.

Not checked: a real phone, Safari, a screen reader, a refused write in the browser (S3 was shown in the node harness), the whole suites (CI ran them).

Verdict: **CHANGES REQUIRED**.

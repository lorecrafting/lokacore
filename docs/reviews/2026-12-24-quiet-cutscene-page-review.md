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

## Re-check at `a65265a414fe38e2e374a96171762a154d7ac4fd`

The one fix commit, and what it touches. CI there, looked at once: `graph-diff` green, `ci` and `book-e2e` still running.

| Finding | Disposition |
|---|---|
| S1 | Fixed for every kind but an action (R1): a child is said with its parent's, through the shared `whole.ts`. The quest page's tests pass after the move. |
| S2 | Fixed, in the page and both places of the spec. |
| S3 | Fixed for a page's words; a dream's question and answers are still missed (R2). |
| S4 | Fixed for a step's kind, key or wait; an aim at `steps` itself is still missed (R3). |
| S5 | Fixed: all six mistakes, planted again, are caught. |
| N1 | Fixed, but for a half-written moment (N3). |
| N2, Q1 | Declined, as this is the independent review; filed as loka-xstv3. |

New findings:

- **R1 (blocker)** `mobile/app/author/build/cutscene.tsx:88-89`: the filter keeps only the first key of `on` and `outcome`, but an action's `on` also holds `room` and `detail` (`scene_sampler`'s `rope_reverie` does). Two results:
  - **It loses the author's data.** With no `extends`, `wholeOf` returns the file's own parsed document, so the filter strips `room` and `detail` from the copy the page writes from. Open such a cutscene, then under Advanced press either kind: the write sends `on: {action, outcome}`. At `a47f6ace4` the same press sent all four keys. The compiler refuses `rope_reverie` left so (``scenes/rope_reverie.json:2 `on` is not valid here``).
  - **It says a false thing.** With `room` or `detail` written before `action`, which compiles, the page says `It does not play yet: pick when.` So does a child that writes only `on: {room, detail}` over a pattern's action, which compiles too.
  - Narrowing a copy, and dropping only the other kinds' keys, would mend both. No cutscene test has an action's `on`.
- **R2 (should-fix)** `mobile/app/author/build/cutscene.tsx:182`: `kept` reads each step's `text` only. A dream's `prompt` and its answers' `label` and `text`, kept by a text key, have drafts under `text.json:["<key>"]` too. Type in the question, have the write refused, press the pencil: the pages shut over the typed words. The same holds for an answer's `label` and `text`; words kept in place hold the pages open.
- **R3 (should-fix)** `mobile/app/author/build/cutscene.tsx:71`: a dream whose steps are in the wrong order is refused at `["steps"]` (`lib/loka/content/dreams.ex:67`). That row opens the pages and leaves Everything else and Advanced shut, though a dream's pages can be neither added nor removed, so only the raw steps mend it. Before this PR an aim at `steps` opened Advanced.
- **N3 (nit)** `mobile/app/author/build/cutsaid.ts:21`: a moment is taken as whole once its kind is there. A pattern with `on: {story_point: "bell"}`, its ending left to its children, reads `when bell reaches undefined`; a child the game does not hold yet that writes only `on: {rest: {credit}}` reads `the player sleeps at undefined in undefined`.
- **N4 (nit, test only)** four mistakes stay green in the two cutscene files: `kindless` never true (`cutscene.tsx:91`); `raw` false for every aim in a `narrate` step; `raw` false for every aim in a `choice` step; and `i !== undefined` dropped.

Evidence: `cutscene`, `cutscene_pages`, `generic`, `scene`, `project`, `add`, `quest` and `questsaid` tests: 908 pass. A throwaway test drew or pressed each case above; R1's write was also made on `a47f6ace4`'s page, where it was whole. That a dream is refused at `["steps"]` (R3) was read, not compiled. R1's shapes were compiled with the real compiler on copies of `scene_sampler`. 20 mistakes planted one at a time: 16 caught, four are N4.

Not checked: a browser (these fixes change no layout), a real phone, the whole suites.

Verdict: **CHANGES REQUIRED**.

## Re-check at `77f6fbdb8eb7d6af1b31aaad205137a59f2c557f`

The one fix commit, and what it touches. CI there: green.

| Finding | Disposition |
|---|---|
| R1 | Fixed: the page narrows a copy, and `moment` drops only the other kinds' keys. Every modal kind and a bed, inherited whole or in part, is said right, and what is written from the merged copy is whole. |
| R2 | Fixed: a draft under any text key standing in the steps holds the pages open. |
| R3 | Fixed: an aim at `steps` itself opens Advanced. |
| N3 | Fixed in the "plays when" sentence for every half-made moment tried; its ending is N5. |
| N4 | Fixed: the four mistakes are caught. `kindless` always true stays green and is accepted: it differs only for a file whose `control` disagrees with its `on`, which the schema refuses. |

A dream's child is offered no fourth page and no look; planting the old check is caught.

New findings, none of which holds the merge:

- **N5 (nit)** `mobile/app/author/build/cutsaid.ts:13-14`: `follows` does not ask `told`. A pattern with `on_end: {story_point: "bell"}`, its outcome left to its children, reads `Then bell reaches undefined.`
- **N6 (nit)** `mobile/app/author/build/trigger.tsx:110-114`: a child's own kind does not take the place of its parent's, as the comment says: the compiler merges both and cannot delete an inherited key. A child with `on: {start: true}` over a pattern with `on: {story_point, outcome}` is said to play at the start, and the compiler refuses it (`` `on` is not valid here ``). The kinds were offered to such a child before this commit, and Checks shows the refusal.
- **N7 (nit, test only)** `mobile/app/author/build/trigger.tsx:104-109`: three mistakes in `told` stay green: a quest left out of `ends`, and a bed asked for its room only, or for its detail only.

Evidence: the `cutscene`, `cutscene_pages`, `generic`, `scene`, `project`, `add` and `quest` tests: 911 pass. A throwaway test drew each shape of `on` above and read what a press writes. N6 was compiled with the real compiler on a copy of `scene_sampler`; a child that only extends a pattern compiles. 19 mistakes planted one at a time: 14 caught; the five green are `kindless`, the three of N7, and `moment` dropping `room` and `detail`, which changed nothing found on the page or in a write.

Not checked: a browser (no layout changed), a real phone, a screen reader, the whole suites (CI ran them), a child of a dream the game does not hold yet.

Verdict: **APPROVE WITH NOTES**.

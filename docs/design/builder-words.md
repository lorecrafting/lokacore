# Builder words (loka-hcnlh.99)

The in-game builder's own labels: author-only, never in a player build, so agents write them (owner
2026-11-27, paraphrased). Designer pass 2026-11-28 against main `d80062b59`. A developer applies the
code, tests and spec lines below on branch `builder/99-builder-words`. Authorities:
[Book UI, Author mode](../system/book-ui.md#author-mode-dev-only),
[component catalogue](../BOOK-UI-COMPONENTS.md).

## Terms

One word per concept in every builder file:

- **Delete**: a whole definition or file goes (`Delete <key>`, `Delete all`, `Also deletes`).
- **Remove**: a part of a definition goes (field, item, choice, line, page, beat, part, hour, exit,
  placement).
- **Undo**: takes back a saved write, from the strip's chip or from Recent; never "Put back". Its
  refusal reads `not undone`.
- **Cancel**: drops a pending act or prompt (Move…, Join…, the `Also deletes` confirm, a phone
  field); never "Keep" as a button.
- **Go there**: play starts in a room the context already names (a Story row, the map selection).
  **Go to `<room>`**: the button names the room (Contents, Flow).
- **Sheet**: the definition's own sheet. **File**: its file's generic sheet. **Open source**: opens
  the file in your editor (`/open`), nothing else.
- **unwritten**: a `~` line, or the count of them; never "words still to write", never a shown `~`
  (ruling 9).
- **turned on**: a mechanic a cartridge has not locked yet; a gate reads `needs <caps> turned on`,
  and `. Turn on` where its row turns them on (loka-hcnlh.137); never `in cartridge.json`.
- Counts agree in number (`1 referrer`, `1 word`, `1 diagnostic`, `1 checkpoint fails`).

## Changed

Paths under `mobile/app/author/build/`. 17 of the 271 `WORDS` labels change; 254 stay as they are.
Of the 9 words outside a `WORDS` block, 2 change; the second is the same string as `recent.tsx:17`.

| File:line | Key | Old | New |
|---|---|---|---|
| `checks.tsx:13` | `todo` | `` `${file} · ${n} words still to write` `` | `` `${file} · ${n} unwritten` `` |
| `flow.tsx:24` | `go` | `` `Go there: ${room}` `` | `` `Go to ${room}` `` |
| `inspected.tsx:11` | `counts` | `` `${todo} unwritten · ${diagnostics} diagnostics` `` | `` `${todo} unwritten · ${diagnostics} ${diagnostics === 1 ? 'diagnostic' : 'diagnostics'}` `` |
| `map.tsx:33` | `go` | `'Go here'` | `'Go there'` |
| `reading.tsx:43` | `offPast` | `` `Why is off past ${n} steps; …` `` (shown by Step) | `` `Step is off past ${n} steps; …` `` (rest unchanged) |
| `recent.tsx:15` | `back` | `'Put back'` | `'Undo'` |
| `recent.tsx:17` | `notUndone` | `` `${file} changed since; not put back.` `` | `` `${file} changed since; not undone.` `` |
| `recent.tsx:23` | `did.undo` | `'put back'` | `'undo'` (Recent's `undo r.json`; PM ruling, #841) |
| `roomedit.tsx:25` | `barred` | `` `has ${key}` `` | `` `already has ${key}` `` |
| `roomedit.tsx:26` | `oneWayOnly` | `'one-way: no way back to bar'` | `'one-way: no way back'` |
| `roomedit.tsx:28` | `unlink` | `'Delete'` | `'Remove'` |
| `roomedit.tsx:32` | `refs` | `` `${n} referrers` `` | `` (n === 1 ? '1 referrer' : `${n} referrers`) `` |
| `roomedit.tsx:35` | `no` | `'Keep'` | `'Cancel'` |
| `story.tsx:23` | `source` | `'Source'` | `'File'` |
| `story.tsx:42` | `words` | `` `${n} words` `` | `` (n === 1 ? '1 word' : `${n} words`) `` |
| `thing.tsx:22` | `unput` | `'Delete placement'` | `'Remove placement'` |
| `tools.tsx:39` | `empty` | `'Play to a beat, name it, Save; later, pick it to replay there.'` | `'No checkpoints yet. Play to a point, name it, Save checkpoint; pick it later to replay there.'` |
| `tools.tsx:40` | `failed` | `` `${n} checkpoint ${n === 1 ? 'fails' : 'fail'}` `` | `` `${n} ${n === 1 ? 'checkpoint fails' : 'checkpoints fail'}` `` |
| `field.tsx:275` | (empty field) | `'Empty. Esc keeps the words.'` (a phone has no Esc) | `'Empty. Write ~ to leave it unwritten.'`, on a fine pointer `+ ' Esc cancels.'` (book-ui.md:925) |

Kept on purpose:

- `running the fights…`, `Level up`, `Level down`, `Add after page`: kept to match the web author panel
  (`Combat.tsx:14`, `areamap.tsx:234`, `edit/cards/ScenePages.tsx:30`). That panel was deleted in 6.8, so
  these words are now open to the wording pass (`loka-hcnlh.19`).
- No words for a field that is read-only while it saves. The spec has no in-progress marker
  (book-ui.md:927), and on a phone a caption shown only during the save would jump the content
  below (:920).

## Outside a `WORDS` block

- `kernel/ts/play/mapedit.ts:218` `` `put back stopped: …` `` becomes `` `undo stopped: …` `` (PM ruling, #841).
- `kernel/ts/play/palette.ts:22` `'Delete exit'` becomes `'Remove exit'` (an exit is a part).
- `mobile/app/author/build/trigger.tsx:89` `` `~ ${gone}` `` becomes a `WORDS` key,
  `` unused: (q) => `${q} is now unused` ``: never `~` (ruling 9; book-ui.md, a modal scene's trigger).
- Storybook demo pages, neutral names in place of the cartridge's Bram:
  `mobile/app/stories/ActionCard.stories.tsx:40` (`Ask the demo person a long question that wraps
  onto a second line at phone width`), `EntityLine.stories.tsx:12,25,78` (`Demo person`),
  `Page.stories.tsx:149,184,290` and the frame titles at :208,257 (`Demo person`), and every
  `Bram says line N.` in that file (:187-283) becomes `Demo person says line N.`.

## Spec text

Written by the designer; the developer lands it with the code in the same PR.

`docs/system/book-ui.md`, Author mode:

- :930 `**Put it back.** No key puts a write back` becomes `**Undo.** No key undoes a write`.
- :984-986 `puts back exactly that write` becomes `undoes exactly that write`; `unsent put-back`
  becomes `unsent undo`; `` `<file> changed since; not put back.` `` becomes
  `` `<file> changed since; not undone.` ``.
- :1021-1022 after `` `N unwritten · N diagnostics` `` add `` (`1 diagnostic`) ``.
- :1074 the exit row's `` `Delete` (removes both ways) `` becomes `` `Remove` (removes both ways) ``; :1075
  add after "one reason shown once": `` (`already has <key>`, `one-way: no way back`) ``.
- :1088 `` `Delete all` and `Keep`; any other press on a sheet answers Keep first `` becomes
  `` `Delete all` and `Cancel`; any other press on a sheet answers Cancel first ``.
- :1090 after `` `Delete <key> · N referrers` `` add `` (`1 referrer`) ``.
- :1113 `Delete placement` becomes `Remove placement`.
- :1135 `` `Source` `` becomes `` `File` ``.
- :1172 `` `N checkpoint(s) fail` `` becomes `` `N checkpoints fail` (`1 checkpoint fails`) ``.
- :1230 `` `Go there: <room>` `` becomes `` `Go to <room>` ``.
- :1377, :1391, :1421 `Go here` becomes `Go there`.
- :1414 `a refused put-back` becomes `a refused undo`.
- :1491-1492 `` `Add page after page P` `` becomes `` `Add after page P` `` (the builder and the panel
  both say it).

`docs/BOOK-UI-COMPONENTS.md`:

- :292 `not put back` becomes `not undone`; :359 `a refused put-back` becomes `a refused undo`.
- :351, :357 `Go here` becomes `Go there`.
- :434 `Delete placement` becomes `Remove placement`.

## Tests that pin changed words

Under `mobile/app/author/` unless noted; the developer updates each with the code.

1. `field.test.ts:308,317,324` (`not put back`)
2. `notebook.test.ts:53,66,184` (`not put back`)
3. `notebook.test.ts:63,182` (`Put back`)
4. `mobile/app/tests/build.ts:245` (`Put back`)
5. `map.test.ts:105` (`Go here`)
6. `roomedit.test.ts:341,349,353` (`Delete placement`)
7. `roomedit.test.ts:493` (`Keep`)
8. `story.test.ts:236,239` (`Source`)
9. `flow.test.ts:142` (`Go there: hall`)
10. `build.test.ts:412` (`words still to write`)
11. `roomedit.test.ts:122` and `mobile/app/tests/phone.ts:274` (the exit's `Delete`)
12. `story.test.ts:259` (`1 diagnostics`)
13. `reading.test.ts:240` (`Why is off past`)
14. `mobile/app/stories/Page.stories.tsx:190-283` play functions (`Bram says line N.`)
15. `scene.test.ts:410` (`~ dawn_quest`)
16. `notebook.test.ts:263`, `mapedits.test.ts:274` and `kernel/ts/test/author_mapedit.test.ts:512` (`put back`)

`tools.test.ts:47` (`1 checkpoint fails`) and `story.test.ts:316` (`0 words`) stay as they are.

## Refusal rows and the last good build (loka-hcnlh.126)

Audit F2.2, F8.2, F8.3, F12.1 (`builder-ux-audit-2026-12-02.md`). Agent-written; the designer
approves the book-ui.md Checks text.

- A Checks refusal row reads `<file>: <field> <key>: <words>`. `<file>` drops `.json`
  (`npcs/smith`). `<field>` is the sheets' breadcrumb, with lists counted from 1
  (`shop › offers › 1 › items › 2`). `<key>` is the text that field holds, in backticks, when it
  holds text (`` `iron_nail` ``). Each part is left out when there is none.
- `<words>` are the compiler's words without the schema-path sentence (`The full shape is in
  schemas/…`), the `prologue@0.0.1:` qualifier or a `.json` suffix. `Add it to text.json` therefore
  reads `Add it to text`; the designer may prefer other wording.
- `strip.tsx` `lastGood`: `'Playing the last good build'`, beside Checks while a refusal (not a
  warning) stands.
- Pinned by `checks.test.ts` (a refusal row names the file, field and key) and by
  `mobile/app/tests/build.ts` (a refused value: the real compiler's row and the strip line).

## Reference picks (loka-hcnlh.128), proposed

Audit F6.1. Agent-written and proposed; the designer approves the book-ui.md text.

- Each pick is named by what the player reads: a person's or item's name, a room's title. The key
  is its secondary label (read after the name) when the two differ; a thing with no name, or an
  unwritten title, is named by its key.
- Order: in every reference field (a def sheet's, the World card's, the holder pick), what the
  Book's room holds first (its people and items; a room field: that room), then the rest by name.
- The Item and Person sheets' `Move` button is gone (`thing.tsx` `move: 'Move'` removed): a pick,
  or an exact key typed and left, moves the thing at once. The holder field keeps its label
  (`WORDS.holder`). No new words.

## Added

- `checks.tsx` `WORDS` (loka-hcnlh.178): `<key>: not saved` with its act `Discard`, then `<key>: discarded`
  with `Put back`, on the Checks row of a line whose field closed with its typed words unsaved; `build.ts`
  `badge`: `N not saved`. Rule: [Book UI,
  Edit in place and Build: Undo, Checks, keep my place](../system/book-ui.md#author-mode-dev-only).
- `form.tsx` `fields`, `mechanics` (loka-hcnlh.157, audit F4.7): `Fields` and `Mechanics`, the two
  headed groups of the root's one `Add…`, replacing the separate `Add mechanic…` list. Rule:
  [Book UI, Build: the generic sheet](../system/book-ui.md#author-mode-dev-only).
- `form.tsx` `item` (loka-hcnlh.158, audit F4.8): `` `Add ${one}` ``, was `Add item`; `<one>` is
  the list's field made singular (`order.ts` `singular`: `steps` → `Add step`, `offers` → `Add
  offer`, `allies` → `Add ally`). A list item's head is its tag, name, title or named definition
  (`narrate`, `wait`, an offer's item key), was its index. Rule: [Book UI, Build: the Rules
  block](../system/book-ui.md#author-mode-dev-only).
- `cutscene.tsx` `WORDS` (loka-hcnlh.155): a scene step's sentence head, `Narrate:`, `Wait for
  Continue`, `End`, `Choice:`, `Show the picked option` (`narrate`, `await_ack`, `end`, `choice`,
  `branch`); `Change` (a step's type picks), `Add step`, `Advanced` (the folded control and raw
  `on`). Rule: [Book UI, Build: scene rows](../system/book-ui.md#author-mode-dev-only).
- `form.tsx` `shop` (loka-hcnlh.127): `'needs an item this person holds and one resource that never recovers'`,
  the reason Add shop is greyed when the seed could not name the offer's item or the paid resource.
- `value.tsx` `value` (loka-hcnlh.142): `Person, line N` (`npc:`, the Builder's word for an NPC),
  `With, line N` (`with:`, a second speaker; the line's own word), `Then, line N` (`then:`). Not
  `Next scene`: a `then:` names a dialogue (a nested set's has no scene file) or `end`.
- `build.ts` `badge` (loka-hcnlh.147): `` `${m} here` ``, after `N unwritten`, only when M and N
  are both nonzero (`Checks · 41 unwritten · 5 here`); `here` is this page. Rule:
  [Book UI, Checks](../system/book-ui.md#author-mode-dev-only).
- `pane.tsx` `edge` (loka-hcnlh.139): `Map width`, the docked Map pane's left edge, a separator a
  drag or the Left and Right keys move. Rule: [Book UI, Wide layout](../system/book-ui.md#author-mode-dev-only).
- `strip.tsx` `building` (loka-hcnlh.134): `Building…`, the strip's live status from a Build write
  (any but a line's words) until the server's next message; `Saving paused while you type` wins the text. Rule:
  [Book UI, Build](../system/book-ui.md#author-mode-dev-only).
- `map.tsx` control names (loka-hcnlh.134): no new words; the controls' existing names (`Level up`,
  `Level down`, `Zoom out`, `Zoom in`, `Fit`) now also show beside them. Rule: [Book UI, Build
  map](../system/book-ui.md#author-mode-dev-only).
- `Build.tsx` `undo` (loka-hcnlh.132): the strip's chip is `Undo <what>`. `<what>` is the label of
  the button pressed (`Undo Retitle`), the field a sheet write changed or removed (`Undo shop`), the
  sheet foot's `Delete <key>`, a map gesture's `New room <dir>`, `Join` or `Place`, or `edit` for a
  Book line (`Undo edit`, Recent's word). A write with none of these keeps plain `Undo`.
- `add.tsx` (loka-hcnlh.130): the strip's `Add` and its list, `Room next to this`, `Person here`,
  `Item here`, `Conversation`, `Shop`, `Cutscene`, `Rule (when X happens, do Y)`, `More…`; the
  greyed reasons `the Book shows no room yet` and `open a person first`; the abouts `spoken by <key>` and
  `sold by <key>`. `thing.tsx` `shop`: `Shop` on the Person sheet. Rule:
  [Book UI, Build strip](../system/book-ui.md#author-mode-dev-only).
- `build.ts` `count` (loka-hcnlh.130): the strip's checks chip is `Checks N` (lines not saved, diagnostics,
  unconfirmed and unwritten together), or `Checks` at none; the long `badge` is now the Checks sheet's title.
- `Build.tsx` `held` (loka-hcnlh.130): `Saving paused while you type`, replacing `Held · N waiting`;
  nothing shows at none waiting.
- `timing.tsx` `PURPOSE` (loka-hcnlh.130): one line under each Tools reader's tab: Play `Change this
  play: checkpoints, time, room, facts and level.`, State `What the game holds now: room, people,
  pools, quests and facts.`, Why `Why each action or conversation here is offered or not.`, Step
  `What the last step changed, and every rule that looked.`, Numbers `Balance reports for pools,
  levels and fights.`, Worlds `Switch to another world, or make a new one.`
- Names, not keys or paths (loka-hcnlh.131, audit F3.2, F4.2, F5.4, F11.3, F14.3). A thing's name
  is its written name or room title, else its key; never a ref, a path or `~`. Rule: [Book UI,
  Author mode](../system/book-ui.md#author-mode-dev-only).
  - `mapcontrols.tsx` `titled`: a map box, the bar and an unplaced chip show the room's title, or
    `<key> · unwritten`; `map.tsx` `selected`, `joining`, `moving` take that name
    (`The Gate — selected`).
  - `refs.ts` `nameKind`: `<name> (<kind>)`, a sheet's head and a Referred to by row
    (`Old Bram (npc)`); a file extending it is `<name> (extends)`; a referrer outside any defined
    file is `<key> (<kind>)`.
  - `generic.tsx`, `thing.tsx` sheet titles and the Person/Item summary (`Room · <name>`): the name.
  - `recent.tsx`: a row is `HH:MM · <name>: <what>`; `<what>` is `<fields> changed` (`name, exits
    changed`), `new`, `deleted`, `moved`, `renamed`, `undone`, `changed outside` or `changed`.
    `you ·` and `from <file>` are gone. `notUndone`: `<name> changed since; not undone.`
  - `rules.tsx` `in`: an item's location picks `In a room`, `Carried by a person`, `Inside an
    item`, `Copy source only` (were `room`, `npc`, `item`, `template`).
  - `strip.tsx` keep-my-place (audit F12.3): `Drop the rest` (was `Drop it and go on`) drops the
    refused step and every step after it; the notice's step reads `go to <room>`, `talk to <name>`,
    else the action's words and its targets' names (`take Old Bram`).
- `form.tsx` (loka-hcnlh.133, audit F4.4, F4.5): `Saved`, after a field's name for 2 s once its
  write goes through; a root `name` or `title` field is named `Name` (its hint `Unwritten: Name`).
  The field's accessibility label stays its schema name. Rule: [Book UI, the generic
  sheet](../system/book-ui.md#author-mode-dev-only).
- `worldtab.tsx` `all`, `fewer` (loka-hcnlh.154, audit F11.5): the World tab's `All modules…`, which
  shows the capabilities this world's kinds need none of, and `Fewer modules`, which folds them again
  (Contents' `More kinds (n)` and `Fewer kinds` pattern). Rule: [Book UI, the World
  tab](../system/book-ui.md#author-mode-dev-only).

## Settled

`mobile/app/author/prose_rules.ts:104` and the spec's no-field note now agree:
`A choice's words are edited in the scene card. Alt-click opens the scene.` (book-ui.md, Author mode).

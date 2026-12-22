# Builder UX audit (2026-12-02)

Followed by the [2026-12-21 audit](builder-ux-audit-2026-12-21.md) of a new, small world.

Designer audit for Builder 6.7, the owner walk (loka-hcnlh.34). The gate: can the owner author a whole
session in Build alone, without the panel? I walked the 11 steps of the PM brief on the dev Book
(`?dev=1`, `cartridges/prologue/`) at 390x844 with touch, then at 1440x900. Every audit change was
keyed `zz-audit` and then deleted; `diff -r` against a backup taken first came back clean, so nothing
was left behind. Main was at `64dbc3579`.

Authorities: [Book UI, Author mode](../system/book-ui.md#author-mode-dev-only) (named rules below
are its bullets, e.g. "Build: the generic sheet"), [component catalogue](../BOOK-UI-COMPONENTS.md),
[builder words](builder-words.md), [builder mode R&D](../rnd/in-game-builder-mode-2026-11-19.md).

How to read each finding:

- **Sev**: **B** means it blocks the owner's walk, **S** is should-fix, **P** is polish.
- **Size**: S, M or L.
- **Kind**: **bug** means the code differs from the spec (developer). **spec** means the code matches
  the spec but the spec is unintuitive (designer changes the rule). **one-off** means a local fix.
  For the brief's one-off vs design-system split: `spec` and `design-system` are design-system;
  `bug` and `one-off` are one-off.
- **Existing**: the Beads id, if an open issue already covers it.
- Labels in backticks are builder words (author-only, agent-written). Anything the player sees is
  marked `~` and left to the owner.

## Top 10 changes

| # | Change | Sev | Size | Findings |
|---|---|---|---|---|
| 1 | Make a shop completable in Build: type a resource's entries so its numbers get inputs, seed a new shop's required fields, and name the bad reference in refusals | B | M | F8.1-F8.4 |
| 2 | Let a refused world be repaired from where it shows: each Checks row opens the field at fault, in plain words, with no schema path | B | M | F12.1, F12.2 |
| 3 | In dev, show the real failure kind and message on the "cannot go on" screen | B | S | F12.4 |
| 4 | Pick holders and references from a list (Person, Room, offer item, resource), never by typing a key | B | M | F6.1, F8.3 |
| 5 | Add a top-level `Add` to the strip (room, person, item, conversation, shop, cutscene, rule), so nothing is found only deep inside a sheet | S | M | F2.3, F7.1, F8.1, F10.1 |
| 6 | Hide the timing line unless asked, and fit the phone strip on one row | S | S | F2.1, F13.1 |
| 7 | Name things by their names, not their keys, everywhere in Build: map boxes, Recent, keep-my-place, breadcrumbs | S | M | F3.2, F11.3, F12.3 |
| 8 | Let Undo stay reachable: keep the chip until the next write, and offer Undo on every gesture (Remove included) | S | S | F11.1, F11.2 |
| 9 | Replace engine help text with one plain sentence per field, and order fields by use, not alphabet | S | L | F4.3, F4.4 (loka-wfrgk.102) |
| 10 | On wide screens, give the map and sheets real width instead of a 380 px column | S | M | F14.1, F14.2 |

**Counts:** 5 B, 35 S, 11 P, 2 questions (F8.5, F12.2, F13.1, F13.2, F13.4 carry no Sev: cross-references and untested notes).

## 1. Build entry and orientation

![Build on at 390](builder-ux-audit-2026-12-02/02-build.png)

- **F2.1 Timing line in the strip.**
  - What I did: I turned Build on.
  - What happened: the strip showed `structural 767 + 9 + 1215472 = 1216248 ms`, in warning colour, on the first screen.
  - Why it is unintuitive: it is debug output. It reads as an error, and its 20-minute figure is a stale load (loka-hcnlh.69).
  - Proposal: show it only on Tools, or behind a `Timing` switch there. Drop it from the strip.
  - Sev S. Size S. Kind spec (Author mode, "Build", the 6.2a timing sentence). Existing: loka-hcnlh.69, for the stale value only.
- **F2.2 World already refused on open.**
  - What I did: I opened Build.
  - What happened: the strip read `Checks · 1 refused · 8 unwritten`, with nothing to say what was refused or whether play is affected.
  - Why it is unintuitive: the first thing the owner meets is an unexplained error count.
  - Proposal: when a refusal stands, the strip says `Playing the last good build` beside Checks.
  - Sev S. Size S. Kind spec ("Build: Undo, Checks, keep my place").
- **F2.3 No obvious place to start.**
  - What I did: I looked for how to add a room, a person or an item.
  - What happened: `＋ Add here` exists only inside the Room sheet, reached by the title pencil. New kinds exist only as ~40 `New <kind>` rows in Contents.
  - Why it is unintuitive: the two most common acts (add a thing here, add a room) have no entry point on the strip.
  - Proposal: an `Add` button on the strip. It opens one short list: `Room next to this`, `Person here`, `Item here`, `Conversation`, `Shop`, `Cutscene`, `Rule`, then `More…` (the Contents list).
  - Sev S. Size M. Kind spec ("Build: Add here…"). Design-system: a new strip control.
- **F2.4 Phone strip wraps to 2-3 rows.**
  - What happened: Build / Notebook / Map, then Checks, then timing take ~120 pt of a 844 pt screen.
  - Proposal: one row with `Build`, `Add`, `Notebook`, `Map` and `Checks N` (the count only). Move the timing per F2.1. The longer Checks words move into its sheet.
  - Sev S. Size S. Kind spec (Undo/Checks: "The strip wraps").
- **F2.5 Notebook tabs.**
  - ![Notebook](builder-ux-audit-2026-12-02/03-notebook.png)
  - What happened: there are six tabs (Contents, Story, World, Checks, Recent, Tools). Checks duplicates the strip's Checks. Tools holds checkpoints, Hold, Advance and readers with no line saying what each is for.
  - Proposal: drop the Checks tab (the strip owns it). Give each Tools reader a one-line purpose.
  - Sev P. Size S. Kind spec.
- **F2.6 `Held · 0 waiting`.**
  - What happened: this showed while I saw nothing waiting (a focused field takes a Hold, so this is an intended state).
  - Why it is unintuitive: "Held" means nothing to the owner.
  - Proposal: `Saving paused while you type` with no count at 0, or nothing at 0.
  - Sev P. Size S. Kind spec ("Build", the live status).

## 2. Map

![Map at 390](builder-ux-audit-2026-12-02/05-map.png)

- **F3.1 Small map; adding is invisible until you select.**
  - What happened: the map is a small panel. The ghost `＋` for a new room shows only after a room is selected, and the north one is clipped by the panel's top edge.
  - Proposal: show `＋` on every free side of the current room from the start. Pad the map by one box so no ghost clips.
  - Sev S. Size S. Kind spec ("Build: the Build map"). Existing: loka-hcnlh.86, loka-hcnlh.114 (clipping).
- **F3.2 Boxes show keys.**
  - What happened: a new room reads `room_4`. Owner rooms with a title also show keys at 1440.
  - Proposal: draw the room's title, with the key only when it is unwritten (`room_4 · unwritten`).
  - Sev S. Size S. Kind spec.
- **F3.3 Unlabeled controls.**
  - What happened: `^ v – + ⤢` are small glyphs with no visible names.
  - Proposal: give each a touch target, and label them `Up` / `Down` / `Zoom out` / `Zoom in` / `Fit`, at least by accessible name and long-press tip.
  - Sev P. Size S. Kind design-system (icon buttons; [icon style guide](icon-style-guide.md)).
- **F3.4 New room gets a key with no naming step.**
  - What happened: `＋` writes `room_N` and opens nothing to name it.
  - Proposal: open the new room's sheet with its title field focused (`Unwritten: title`).
  - Sev S. Size S. Kind spec.
- **F3.5 Page blank 1-4 s after a structural edit.**
  - What happened: the page blanks for 1-4 s with no sign of work.
  - Proposal: keep the old page drawn, dimmed, with `Building…` in the strip's live status.
  - Sev S. Size M. Kind spec ("Behind the compile").

## 3. Sheets and the generic card

- **F4.1 Title and description only via Fields.**
  - What happened: on the Room sheet the words are not there; you edit them on the page (tap) or under `Fields`.
  - Proposal: the Room, Person and Item sheets show `Title` and `Description` as their first two fields.
  - Sev S. Size S. Kind spec ("Build: sheets, the title pencil, the Room sheet").
- **F4.2 Raw ids.**
  - What happened: `prologue@0.0.1:room/room_4` shows in sheets and in Referred to by. A room lists itself among its referrers.
  - Proposal: show `<title> (room)`. Drop the self-reference.
  - Sev S. Size S. Kind bug (self-referrer), spec (ids).
- **F4.3 Engine help text.**
  - What happened: `name`: "Text key of its short description." A cutscene step: "The installed closed scene step subset; no arbitrary writes." An offer: "custody determines availability". `mass_grams`.
  - Proposal: one plain sentence per field (the field guide), e.g. `name`: `What the player calls it in a list.`
  - Sev S. Size L. Kind design-system. Existing: loka-wfrgk.102, loka-hcnlh.94.
- **F4.4 Alphabetical field order; `title` vs `name`.**
  - What happened: fields come A to Z, so a room's title sits among rarer fields. Rooms say `title` and things say `name` for the same idea.
  - Proposal: order fields by schema order or by use: words first, then placement, then mechanics. Keep the schema names, but caption both as `Name`.
  - Sev S. Size M. Kind spec ("Build: the generic sheet"). Existing: loka-hcnlh.105 (F26, alphabetical).
- **F4.5 Enter-only commit with no saved sign.**
  - What happened: a typed field writes on Enter or blur, and nothing says it saved.
  - Proposal: a quiet `Saved` in the field's caption for 2 s after the write.
  - Sev S. Size S. Kind spec.
- **F4.6 Number fields not selected on focus.**
  - What happened: a field prefilled with `1` became `15` when I typed `5`.
  - Proposal: select the whole value on focus for numbers.
  - Sev S. Size S. Kind one-off (`form.tsx:239-262`, `typed`).
- **F4.7 `Add…` vs `Add mechanic…`.**
  - What happened: these are two adjacent lists with no clear difference. The mechanic list starts with `abstract` and stays open after an add.
  - Proposal: one `Add…` with two groups, `Fields` and `Mechanics`. Close it after an add. Move `abstract` out of the mechanic group.
  - Sev S. Size S. Kind spec. Existing: loka-hcnlh.40, loka-hcnlh.63, loka-hcnlh.119 (two adjacent Add…).
- **F4.8 List items labeled `0`, `1`.**
  - What happened: an offer or step entry is headed by its index. A step list's add button reads `Add item`, which collides with game items.
  - Proposal: head each item by its tag or name (`buy <item>`, `narrate`). Make the add button `Add <singular>` (`Add offer`, `Add step`).
  - Sev S. Size S. Kind spec ("Build: the Rules block" names branches; extend that to list items).
- **F4.9 No close control; Back walks history.**
  - What happened: on a phone the sheet covers `Leave`. `Back` steps through every sheet visited, not up a level.
  - Proposal: add a `Close` at the sheet's top right. Back goes to the parent sheet.
  - Sev S. Size S. Kind spec. Existing: loka-hcnlh.19 (sheet drag).
- **F4.10 Stray key boxes.**
  - What happened: a map's `Key` box keeps its typed value after Add, and two `Key / Add…` rows stand together (see F8.4's shot).
  - Sev P. Size S. Kind bug. Existing: loka-hcnlh.119, loka-hcnlh.112.

## 4. Items and placement

- **F5.1 Placeholder name leaks into play.**
  - What happened: a new item's line reads `~` "name is here." in play. The keyword defaults to the key (`item_2`).
  - Proposal: an unwritten name draws as the unwritten mark in Build. In play it shows nothing (or the kind), never a key.
  - Sev S. Size S. Kind spec (ruling 9).
- **F5.2 room_line with no link: accepted, then silently refused.**
  - Proposal: the field refuses at once with `Needs a link to <name>, written as a bracketed link to the key.`
  - Sev S. Size S. Kind bug.
- **F5.3 room_line cannot be edited on the page.** It is reachable only through Fields.
  - Sev P. Size S. Kind spec.
- **F5.4 Location union labels.**
  - What happened: `in` / `item` / `room` show as engine words.
  - Sev P. Size S. Kind spec.

## 5. Items on people (step 4)

![Person field](builder-ux-audit-2026-12-02/37-person-typing.png)

- **F6.1 Placing on a person needs the typed key.**
  - What I did: Item sheet, then `Person`.
  - What happened: an empty field with placeholder `Person`. No list of the people here. I had to know `npc_2`, then press Move. Moving back to a room needs `room_4` typed too.
  - Why it is unintuitive: the owner thinks in names, not keys. A wrong key is refused only after the press.
  - Proposal: a pick list. The people in this room come first, then everyone, by name. Rooms: this one first, then by title. The field filters as you type.
  - Sev **B**. Size M. Kind spec ("Person and Item sheets": "a field named by that kind"). Existing: loka-hcnlh.91 (same pattern for Join).
- **F6.2 Move bounces to the room.**
  - What happened: after Move the sheet returned to the room, not the item.
  - Proposal: stay on the item. Say `Moved to <name>.` politely.
  - Sev P. Size S. Kind spec.

## 6. NPCs and dialogue (step 5)

- **F7.1 A conversation is found only by its sheet.**
  - What happened: `＋ Add dialogue` sits on the Person sheet. It made `dialogue_1` with one choice `one` and turned on the dialogue module silently.
  - Proposal: say once `Turned on conversations for this world.` Name the starter choice with the unwritten mark, not `one`.
  - Sev S. Size S. Kind spec ("Build: the Dialogue sheet").
- **F7.2 Choices nested two disclosures deep.**
  - What happened: choices are under `choices`, then `one`.
  - Proposal: the Dialogue sheet lists the prompt, then every choice expanded, with its answer and `then` inline.
  - Sev S. Size M. Kind spec.
- **F7.3 Button text holds an explanation.**
  - What happened: `Rename` carries a long can't-rename paragraph. `then: none` and `Flow` are unexplained. Flow shows only `dialogue dialogue_1 / Sheet npc_2`, not the choices.
  - Proposal: `Rename` is disabled, with one line under it. `then` captions read `Ends the conversation` and so on. Flow draws the choices.
  - Sev S. Size S. Kind one-off (`talk.tsx`, `flow.tsx`). Existing: loka-hcnlh.60 (Flow).
- **F7.4 Talking in play works.** Prompt, choice, answer and Leave all behaved. No finding.
- **Q7.5 (question)** Dialogue lines (`zz-audit answer.`, `zz-audit prompt?`) stayed on the room and item pages after the talk, and after a reload. Is a closed conversation's last exchange meant to stay in the room's story?
- **Q7.6 (question)** The NPC's authored room_line (`A zz-audit clerk waits here.`, linked to npc_2) was not shown. The page kept the generic `A zz-audit clerk is here.` An item room_line did the same. Is room_line drawn only after a later compile, or is this a bug?

## 7. Shops (step 6): a blocker

![Shop refused](builder-ux-audit-2026-12-02/41-shop-open.png)

- **F8.1 A shop is hidden.**
  - What happened: it is found only as `shop` in Person › Fields › `Add mechanic…`.
  - Proposal: `Shop` on the Person sheet beside `＋ Add dialogue`, and in the strip's `Add`.
  - Sev S. Size S. Kind spec.
- **F8.2 Adding a shop writes an invalid skeleton.**
  - What happened: the world went to refusal at once. `offers` is required but sits behind `Add…` as `offers (required)`. The message cites `schemas/source/defs.schema.json`.
  - Proposal: seed every required field (one offer with the unwritten mark). Never cite a schema path to the author.
  - Sev **B**. Size M. Kind bug. Existing: loka-hcnlh.121, loka-hcnlh.108.
- **F8.3 Resource and offer item are free text.**
  - What happened: there is no list of resources (the prologue has none) or items. Checks then said "This reference names nothing that exists" without naming the reference.
  - Proposal: pick lists as in F6.1. When none exist: `No resources yet. New resource` inline. Each refusal names the field and the key.
  - Sev S (the blocker is F8.4). Size M. Kind spec, and bug (the unnamed reference).
- **F8.4 A new resource cannot be given numbers.**
  - ![Resource numbers](builder-ux-audit-2026-12-02/46-resource-entry.png)
  - What happened: World › resources.json › `Key` › `Add…` wrote `minimum/maximum/start/gain = 0`. Each shows as a label and `Remove` with no input. A coin that tops out at 0 can never pay. The refusal "minimum <= start <= maximum" stays.
  - Cause: `source.resources` types each entry as `{"additionalProperties": {}}` (`schemas/source/defs.schema.json:15456-15462`). An untyped value is shape `none` (`kernel/ts/play/generic.ts:72-77`), and `form.tsx:57-71` draws nothing for it.
  - Proposal: type the resource entry in the schema (ResourceInt bounds, start, gain), so the generic sheet draws number fields.
  - Sev **B**. Size S-M. Kind bug (schema).
- **F8.5 Buying could not be tested.**
  - What happened: while refused, play keeps the last good build, so the shop never appeared. This is by design ("Behind the compile"). The fault is F8.2-F8.4 plus F12.1.
- **F8.6 `p/pennies` for any resource.** Existing: loka-hcnlh.119. Sev P.

## 8. Cutscenes (step 7)

![Cutscene steps](builder-ux-audit-2026-12-02/48-cut-steps.png)

- **F9.1 `New cutscene` writes JSON, not a `.cut`.**
  - What happened: it wrote `scenes/cutscene_1.json` plus `quests/cutscene_1_quest.json`, and turned on quest and scene.
  - Sev S. Size M. Kind bug. Existing: loka-hcnlh.50.
- **F9.2 Surprising trigger.**
  - What happened: the auto quest's objective is `has_item` of the first item in the world (an owner test item). Nothing says when the cutscene plays.
  - Proposal: the starter's trigger is `entering <this room>`. The sheet's first line says `Plays when: <trigger>`.
  - Sev S. Size S. Kind bug (starter seed).
- **F9.3 Engine fields up front.**
  - What happened: `modal / presentation_only / control / on start quest cutscene_1_quest` come first. Each step shows a type row (`narrate / await_ack / end / choice / branch`) plus `Move up / Copy` and `Add item`.
  - Proposal: the steps first, each as a sentence (`Narrate: <words>`), with the type behind a `Change` pick. Group the engine fields under `Advanced`.
  - Sev S. Size M. Kind spec ("Build: scene rows"). Existing: loka-hcnlh.57, loka-hcnlh.53.
- **F9.4 Editing narrate text worked.** No finding. Playing the cutscene was untested.

## 9. Rules and mechanics (step 8)

- **F10.1 There is no "rule" anywhere.**
  - What happened: the owner's word is "rule". Build offers `Add mechanic…` (per definition) and `New reaction` / `New action` in Contents.
  - Proposal: the strip's `Add` lists `Rule (when X happens, do Y)`, which makes a reaction and opens it.
  - Sev S. Size S. Kind spec.
- **F10.2 Mechanic gates read `needs X in cartridge.json`.**
  - Proposal: `Needs <module> turned on. Turn on` as one button.
  - Sev P. Size S. Kind spec. Existing: loka-hcnlh.112 (the needs match).
- **F10.3 Reactions were not tried** (time). See Untested.

## 10. Undo, Contents and Recent (steps 9-10)

- **F11.1 The Undo chip lasts 5 s, then is gone.**
  - What happened: I read the result, looked back, and Undo had vanished. Recent has it, but the owner does not know that.
  - Proposal: keep the chip until the next write or leaving Build, and label it `Undo <what>`.
  - Sev S. Size S. Kind spec ("Build: Undo…", the 5 s rule; `Build.tsx:47`, `UNDO_MS`).
- **F11.2 No chip after a Fields Remove.**
  - What happened: removing the shop showed no Undo chip. Generic writes reach `wrote` through `onSaved` (`Build.tsx:77`), so this may be the refused-world path.
  - Sev S. Size S. Kind bug (reproduce first).
- **F11.3 Recent names files.**
  - What happened: `10:35 you · edit npcs/npc_2.json`.
  - Proposal: `10:35 · <name>: description changed` (the change op's path, named).
  - Sev S. Size M. Kind spec.
- **F11.4 Contents is a file list.**
  - What happened: ~40 `New <kind>` rows in engine plurals, each over its files.
  - Proposal: group the rows into `Places`, `People and things`, `Talk`, `Rules`, `World settings`. Collapse empty kinds under `More kinds`.
  - Sev S. Size M. Kind spec ("Contents (minimal)"). Existing: loka-hcnlh.98, loka-hcnlh.67.
- **F11.5 World tab lists `Turn on <module>` x45.**
  - Proposal: show only the modules a kind on this world needs, plus `All modules…`.
  - Sev P. Size S. Kind spec. Existing: loka-hcnlh.65.
- **F11.6 Persistence after a reload is good.** Room, NPC, dialogue and item all survived. No finding.

## 11. Errors and recovery

![Keep-my-place](builder-ux-audit-2026-12-02/70-after-delete-live.png)

- **F12.1 A refusal cannot be repaired from where it shows.**
  - What happened: the rows say `<file>: <path>: <words>`, e.g. `A resource must have minimum <= start <= maximum`. Pressing one opens the file's sheet, not the field.
  - Proposal: a refusal row opens its sheet scrolled to the field at fault, outlined. It reads in builder words, with no schema path.
  - Sev **B**. Size M. Kind spec ("Checks": a refusal opens "its file").
- **F12.2 One bad mechanic freezes all play changes.** This is correct by design, but nothing says so (see F2.2).
- **F12.3 Keep-my-place speaks engine.**
  - What happened: after I deleted the room I stood in: `Couldn't keep your place: step 1, dev_go_to_room, was refused.` Dropping took 5 presses through `dialogue_1 prologue@0.0.1:npc/npc_2`, `choose`, `close_choice`. The sheet stayed on the deleted room's breadcrumb.
  - Proposal: one `Drop the rest` that drops all the refused tail. Name steps in words (`go to <room>`, `talk to <name>`). Close the sheets of deleted things.
  - Sev S. Size M. Kind spec (`build/build.ts:74`). Existing: loka-hcnlh.119 (raw refs).
- **F12.4 "The game cannot go on yet. The save could not be opened."**
  - Not reproduced. Any failure with a message (other than the tab lock or `cartridge_error`) collapses to one sentence (`mobile/app/book/words.ts:51-62`). Its kind is missing from `PLAIN`, so the title falls back (`mobile/app/SaveError.tsx:53`). The real cause is hidden from the author.
  - Proposal: in a dev build, show `kind` and `message` under the title, as `cartridge_error` already does, plus `Start over` and `Try again`. Players keep the plain sentence.
  - Possible same family: loka-hcnlh.117 (a phone write, then Build off, gives a false lock).
  - Sev **B** (the owner hit it, and it is unrecoverable without a reason). Size S. Kind spec ("Chapters, scenes and recovery"; SaveError doc comment).

## 12. Phone specifics (390x844)

- **F13.1 Strip height.** See F2.4.
- **F13.2 Sheets cover Leave and the page.** See F4.9.
- **F13.3 Touch targets.** The map controls (F3.3) and inline `Remove` links sit below a 44 pt target. Sev S. Size S. Kind design-system (touch target token).
- **F13.4 Bottom of a long sheet.** Its last controls sit under the cues. Existing: loka-hcnlh.62, loka-hcnlh.19.9 (double top gap).

## 13. Wide layout (1440x900)

![Wide](builder-ux-audit-2026-12-02/60-wide-build.png)

- **F14.1 380 px column, tiny map, empty page.**
  - What happened: the sheet column is ~380 px, and the map is a postage stamp beside a wide empty page.
  - Proposal: at 1024 and up, the sheet column takes up to 480 px, and the Map opens as a resizable pane at least half the free width.
  - Sev S. Size M. Kind spec (wide Build layout).
- **F14.2 Field underlines run past the panel edge, and Delete runs into "Referred to by".**
  - ![Wide fields](builder-ux-audit-2026-12-02/62-wide-fields.png)
  - Sev P. Size S. Kind one-off (`fieldstyle.ts`). Existing: loka-hcnlh.68.
- **F14.3 Map boxes show keys.** See F3.2.

## Untested

- Buying from a shop (blocked by F8.2-F8.4).
- Playing the cutscene.
- Map pinch, pan and drag.
- Reactions and rules beyond `Add mechanic…`.
- Reproducing F12.4.
- The 409 "changed on disk" path.
- Night palette.
- Owner data quirk (not mine, not a finding): the start → room_1 exit is one-way.

## Proposed checks

- A test that every `source.*` map whose entries the builder can add has typed entries: no `additionalProperties: {}` under a builder-addable key (catches F8.4).
- A test that a starter's or mechanic seed's write passes validation on its own (catches F8.2 and F9.2).
- A lint that builder labels hold no `prologue@`, `schemas/` or `.json` path (F4.2, F8.2, F12.3).

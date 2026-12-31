# Book UI

Canonical presentation behavior for rebuilding the phone book. The host boundary lives in
[architecture](architecture.md#book-presenter); action admission, freshness and state come
from [GameView](protocol.md#gameview). This specification changes presentation, not rules,
authority, content, receipts or save formats.
The [Book component guide](../BOOK-UI-COMPONENTS.md) maps these rules to the current
shared client; the [delivery workflow](../WORKFLOW.md#book-interaction-delivery) requires
interaction-rule updates in the mechanic slice that needs them.

Governing direction: the owner's rulings on [touch and resumption](../decisions/owner-decision-touch-resumption-2026-10-03.md),
[room and detail polish](../decisions/owner-decision-c1-playtest-polish-2026-10-03.md),
[dialogue, Contents and pickup polish](../decisions/owner-decision-c1-dialogue-contents-polish-2026-10-03.md),
[journal, Leave, position and detail-flow polish](../decisions/owner-decision-c1-journal-position-polish-2026-10-03.md)
[detail-page order](../decisions/owner-decision-detail-page-order-2026-10-05.md)
and the detail-page redesign (owner pick mvlrlvappy4w, 2026-10-23: no status line on detail
pages, the shop page, one Talk card, services grouped by order, Whisper hidden) and its follow-ups
(owner picks mvlyb5x2m9i3, mvlymuams73l, mvlynyikyw57: no filler lines, Talk then Trade, no Give
an item…, the shop's buy and sell pages).
Original feedback lives in those records; independent reviews and retained interaction proof
are listed in the generated [review index](../reviews/README.md). The per-mechanic detail
sections of retired chapters were removed on 2026-10-22; the rules they shared are stated below,
and their text is at [the last commit that held them](https://github.com/lorecrafting/lokacore/blob/c88762e38eb9c3747f1de0b87e6536d58424c24e/docs/system/book-ui.md).

## Page column

On a screen wider than a tablet (a desktop browser), the Book is a centred column no wider
than a tablet (the page column [token](../../mobile/app/book/tokens.ts)), with the paper colour on
both sides (owner, 2026-10-30). Everything the Book draws stays in that column: the page, its
foot, the footer, the status line, the say field and overlays; only the night sky spans the
window, and it draws on a dark page only in a room open to the weather (the room's `exposed`
tag, [cartridge](cartridge.md): a sheltered room at night keeps its dark page with no stars over
it; owner 2026-11-16). A phone, narrower than the column, fills the screen.

## Room page anatomy

The rule every World-page passage obeys ([owner decision](../decisions/owner-decision-room-page-anatomy-2026-10-23.md)).
The scrolling World page is, top to bottom, and nothing else:

1. The room title.
2. The description paragraph. Its only pressables are fixture and furniture links in the prose,
   each opening its own detail page, where that thing's actions live.
3. The people paragraph (players and NPCs), each name opening its detail page.
4. The items paragraph, each name opening its detail page.
5. The room event log, the full record: every line lands here ([line placement](#line-placement)).
   Ambient lines (sounds from the next room, weather changes, room events, NPCs acting or emoting,
   arrivals and departures), the player's own lines and refusals, combat lines, the lines a
   detail page also shows and the [away recap](#away-recap) (one collapsible entry; its heading is
   the log's only pressable). An exit's projected warning (D6 water entry) is logged once when
   the player moves through that exit, after the movement line; World draws no warning block.

No loose actions, verbs, asides, chips, cards, notes or other blocks. An action lives on a
fixture, person or item detail page; an action with no fixture, person or item target is not
drawn, and content must give it one. A quest offer draws on its target's page, reading its authored label. On hold: a skill check (perception, lore) may add a sentence,
fixture or furniture to the description paragraph itself, never a block of its own. The minimap
and joystick, the status line and the say field sit outside the scrolling page and keep their own
rules below. A passage below that draws anything else on the World page is superseded; where the
Book still draws it, the passage names the Beads item that removes it.

One exception in play (owner, 2026-10-31): the `+ item` pop, one aria-hidden transient under the log's last
line after a pickup or a buy, reserving no layout, not in the record, in the small type. Its words are
the view's item names, two items on one line, a long name wrapping, and a page turn removes it. The
log follows to its end, so the pop is seen on a full page. It does not rise under reduced motion. The
log line stays the record.

In Build only (author preview, `?dev=1`; PM, 2026-11-23; loka-mgcff.4): a pencil in the margin beside each line that can be changed, and
under the items paragraph one line, `Behind this page: …`, for all the page does not say
([The quiet page](#author-mode-dev-only)). None of it is in the record or the save.

Under-ink layers (night sky, lamp glow, low-health vignette, lightning, wind flutter) are paper, not
parts: they draw no block, hold no words and take no touch.

## World and status entry

World is one current-room page ([room page anatomy](#room-page-anatomy)). Its centred title (owner, mvl8eti4yeoe: rooms centre their title; every detail page keeps a left-aligned one) remains fixed above the scrolling authored
description, the people and items sentences and, last, the event log (no word field in
single-player, [Word bar](#word-bar)). World draws no verb line, [unavailable card](#unavailable-actions) or
notice entry: every action, available or refused, draws on its target's fixture, person or item
page, a pair through its [pick list](#item-details-and-takedrop) (owner 2026-10-23, quoted: "all
actions on targets [...] should be in the target detail page, or item detail page, and not in the
main room page").
World draws no door card: Open and Unlock work from the
[joystick](#minimap-map-and-presentation-controls) (the Map has no door or movement actions, owner 2026-10-30), and a door's state shows on the minimap: World
draws no door state line (a walk into a shut door still logs its refusal, [Minimap](#minimap-map-and-presentation-controls)) (owner 2026-10-23, reversing pass-1 R4; quoted: "the 'locked' door
would show in the minimap joystick thing, not in the main description or event log page").
Close and Lock are not drawn (owner 2026-10-30, option C, paraphrased: doors you open stay open;
Lock returns later for property in the paid books; [Verbs the Book does not draw](#verbs-the-book-does-not-draw)).
The description
may contain underlined touch links for projected room fixtures: scenery, fixed doors or
exit cues, and other room-bound subjects. A fixture link stays within the authored prose,
whether it appears mid-sentence or at the end of the last paragraph; the Book does not
move it into a separate entity list or force a paragraph break. A fixture is
immovable room content: it cannot be taken, dropped, stored or otherwise removed
from the room. A removable object is a loose item in the item group instead.
The link opens a detail only when the current GameView supplies a visible,
current-room identity and detail route (a notice whose `key` is the
link's target); the link opens that detail's page, and a readable one also invokes its captured Read (Notice-board details). The Book does not infer visibility, identity,
detail or an action from bracketed prose alone. If that projection is absent,
the words remain ordinary prose until a mechanic adds the required projection
and admission contract. A notice, board, bed, transport or counted harvest reaches its page only
through its link in the selected description; one the description does not link
draws nothing on World. The selected room-description variant itself must omit
concealed fixture or exit text until the game reveals it; the Book cannot hide
an authored phrase after receiving it.

Below the description stand the people here, then the loose items. Whoever has a line of their own (`EntityView.room_line`,
[mechanics](mechanics.md#entity-description-variants-toolbox-row-w6)) stands on it, one line each with no space between the lines of a group and one gap between the groups, its
name the link: "Hob wipes the bar." ([owner, 2026-12-24](../decisions/owner-decision-room-lines-2026-12-24.md)). A line's `[words]` open the thing, `[words]` followed by `(key)` that detail
where the room has it; a line with neither is pressed whole. A line is not drawn while it is blank (`~`), while another of its
kind is here, or while another of its group has the same line. The rest of each group follow as one sentence
(owner, mvl9864n2qi8, mvl9q99wzm29): names joined with a serial
comma and "and" before the last, the first name capitalised, ending "are here." ("A and B
are here."; "A is here." for one), for example "Aldous, Bess, and the cook are here." With cartridge name words a person shows its bare name, one shared 'the' per run of adjacent definite
names, written again after a proper name ('The carpenter, Aldous, and the cook are here.') ('Aldous, Bess, the carpenter, chandler, and cook are here.'; owner 2026-10-23);
loose items share 'a' or 'an' the same way, written again when the word changes ('A wooden bench, knife, and an
orange are here.'; owner 2026-10-23), and written again on a name ending in the same word as the one before it ('A stick and a stick are here.'; 'A cowering goblin and a goblin are here.'; owner 2026-10-30);
same-kind entities with a plural collapse into one link, 'two crows', count words to
nine, digits after; the link opens the first member, and after Take the sentence recounts ('Five eggs are here.'), so
every member stays reachable (PM ruling 2026-10-23); a name without words draws as its `name`. Every entity that is not an
NPC or player goes in the item sentence, so none is dropped or listed twice. Each name is
its own inline link named "<name>, open" that opens its detail (a tap, or Enter or Space on a keyboard); the commas, "and" and "are here."
are not pressable. An item's Take option appears only when currently offered; an NPC or
player uses its own offered interactions. Omit an empty group. Player presence is a
future projection; the current Book has NPCs and items only. This distinction is
presentation and custody, not a new entity kind: fixture, actor and item actions still
come from the current GameView/ActionSet and its captured freshness context.

Tapping the room title invokes
the current offered Look under the [live action freshness rule](#live-action-freshness); it invents no refresh command. The [current sampler](cartridge.md)
projects authentic Look under the
[sampler capability repair](../decisions/owner-decision-sampler-development-look-2026-10-03.md).
Cartridges that do not offer Look retain a fixed text title.
Only the body scrolls, so description and entities may leave view while the title stays visible.
World scrolls to its end as its log grows, as a person's page does, while the reader is at the end; a
reader scrolled up to an earlier line stays put until they press anywhere on the page, which follows its own result.
Standalone exit directions, adjacent-sight listings and redundant navigation/
Look headings are omitted using structured outcome/TextKeys, never English matching. Under the owner's
explicit per-room clearing direction, the World event log scopes
to the actual room: after a confirmed accepted action changes place, clear the old-room log
before adding genuine new movement/quest/authored consequences. An accepted Look action (the room title's tap) starts the room's log over the same way, as if the player had just arrived: the old lines go, then Look's own lines (owner 2026-11-06, paraphrased). The room shown is the one the
committed receipt places the player in, never the exit's destination: an arrest (a wanted player
walking in on an arresting guard) turns the World page to the cell, and its log carries the move's
lines in receipt order (arrest line, then the reaction's charge). A death outside a combat round (a bleed or drain tick, drowning, in a press or an elapsed settlement) first shows the [dead page](#effects-sound-and-haptics) in the room the player died in, its log kept and ending with the death receipt's lines in receipt order (the tick, the fall line, the penalty line, `world.death.narration.woke`, which comes hours later instead when the cartridge has `wake_after`); only Let go turns the World page to the recovery room, whose cleared log opens with those same lines, never dropped by the room change, or holds them in the spirit state when the view carries `revival` (owner 2026-11-05, option B, paraphrased; loka-kgd.210); with `wake_after` the dead page alone tells the death's lines, and the cleared log opens with the waking's (loka-ui449). Such a settlement ends any away-recap holding, its earlier held lines go with the old room's log, and its own lines never enter a recap (Beads `loka-3w3q`, `loka-x6t.26`). Each narration record of a
receipt is its own log line, in record order; the Book never joins records into one line, and
the `words.ts` outcome word ("Time passes.") draws only for a receipt with no narration at all
(pass-1 UO). No card, note or banner. Attempts, pending/refused/stale
results, rerenders, same-room NPC actions, Leave and section navigation do not clear it. Active
save status/error UI remains accurate; NPC histories stay independently bounded. Map
draws no event log: the log lives on World only (pass-1 UF1); it draws no exit or door lines either
([Minimap](#minimap-map-and-presentation-controls)).
The World minimap/joystick sits outside
the scrolling body, with status beneath it, inside the existing safe area.

A projected Read place action keeps its exact detail target and authored label and follows
the canonical [notice-detail rules](#notice-board-details).

The enabled status/resources tap opens Contents. It lists exactly **Character**, **Skills**, **Inventory**, **Map**, **Journal**, **Settings**. There is no Menu button or extra World navigation
row. Character shows existing projected resources and position, without unrelated index links.
Inventory separates held items from worn slots; Journal uses projected quest text;
Settings retains Start over and its confirmation/error handling, and holds the
[Sound, Music, Haptics and Flashes](#effects-sound-and-haptics) on/off controls. Contents and every
section it opens draw no status line (owner, 2026-10-30, loka-8lpm; the [page foot](#detail-page-order)
rule). A section opened from Contents returns with **Back to Contents** (one page back), and Contents
returns with **Back to World**; a section opened another way (Character from a status icon, the map
from the joystick or footer) says **Back to World** and clears the stack to World; an Inventory
restored on reopen sits on Contents and returns with **Back to Contents**. A page a section opens returns to that section (an item page's Leave to Inventory).
A room change, death, combat, a new chapter, Start over and an accepted Take still clear
straight to World; an accepted Drop does too, except from a Contents section, where it returns to
that section ([Take/Drop](#item-details-and-takedrop)).

Settings opens with the **Reading size**: Standard, Large or Larger, one chosen, kept on the
device (not in the save) and Standard until changed. It scales the reading text (prose, entity
and action lines, the log, speakers, Controls, tags, the running head, titles, letter tiles,
small text and status labels) by the step (×1, ×1.15, ×1.3) times the device's text size, never
above ×1.5; icons and the map stay fixed, and the device's text size reaches the Book only
through this factor. Rows that no longer fit wrap, never truncate. Every text role scales with
the Reading size, titles and the status line included; the status line may take a second line,
the pools never split.

Resource-band phrases come from cartridge text (`band.<key>`); projected tones map to the paper
palette without presenter thresholds. Status shows the hp band phrase only on hp. The status line
shows only the condition pools hp, ma and mv, with their band tones; pennies and any other count
stay off the status line and show plain in Character (owner, polish pick mv1j35ltxddx): a
count (pennies, ash: any resource other than the pools hp, ma and mv named above; no new field) draws its current value alone
(`pennies  10`, `ash  0`; two spaces after the key, like `xp  30 / 50`), never `current / maximum`; a banded pool keeps `hp  10 / 10` (pass-1 UI). With a
cartridge calendar, status shows the sky as one glyph from the confirmed solar and lunar phase
labels (the sun by its phase while up, the moon by its phase at night, per
`StatusLine`'s doc comment ([Status.tsx](../../mobile/app/book/Status.tsx))); the confirmed day, displayed time
and phase words are its accessible label, not shown. With an authored weather table
([derived sky](mechanics.md#derived-sky-weather-season-and-tide-toolbox-row-31)) the day's
weather shows as a word after the glyph in the same item (`☀ rain`; trap 12: the sign is in the
words), and the label adds weather, season and tide (`day 1, 00:00, night, full moon, rain,
autumn, high tide`); season and tide are not shown (proposed wording, pending designer approval,
loka-kgd.30). It updates from confirmed GameView
time after actions, elapsed delivery and reopen, without settling elapsed on render. Historical
cartridges without an expanded calendar retain the earthly branch under the
[untimed Lantern decision](../decisions/owner-decision-untimed-lantern-2026-10-02.md).

The Book's look follows the confirmed GameView solar phase per the
[palette rule](../BOOK-UI-COMPONENTS.md#design-tokens); the Book reads the phase label and computes
no hours. There is no Settings override
([owner decision](../decisions/owner-decision-design-foundation-2026-10-07.md)).

Only World's current-position label is a distinct position tap target. Each tap directly invokes
the next currently offered legal action in standing → sitting → resting → sleeping → standing
order, skipping unavailable/absent actions. If none is offered, position stays informational.
The button follows [live action freshness](#live-action-freshness); pending/refused/stale results never advance the
shown position optimistically. A confirmed change writes one World log line: its authored narration, else the engine's position line ([line placement](#line-placement)). This opens no detail page or Contents and does not turn the
ordinary World page. Position in all details is informational; modal scenes expose no position
shortcut. Movement and position admission remain kernel-owned.

## Live action freshness

Buttons and gestures capture the offered action and interaction context when drawn or granted.
Before a fresh invocation, the presenter may refresh the token only if no player invocation
has been confirmed since capture and the exact action remains available: same action key, ordered target IDs and structured input, same actor and room, and
unchanged pending choice/continuation, scene, combat and detail membership context. Movement also retains its
projected destination and door state; position controls retain their drawn position. Elapsed-only
clock/resource updates therefore do not strand unchanged controls. A changed room, unavailable
exit, departed target, altered choice or other changed interaction context keeps its old token:
the authority refuses the stale invocation, the Book redraws and nothing acts. No substituted
target, extra movement or optimistic success is permitted. The clock and schedules keep running.

A scene's Continue carries the scene identity and line shown when
drawn. A changed line or scene remains stale even if the presenter obtains a fresh
invocation id; the Book redraws the actual saved line. An exact accepted retry retains
its receipt and presentation context. An epilogue's begin action appears as one
ordinary action only when eligible; rendering, arrival and reopening do not press it.

A pending retry keeps its original invocation, token, receipt and presentation context; this
rule never refreshes an already-sent invocation or weakens authority freshness/admission.

## Unavailable actions

(Owner, 2026-10-30, Beads `loka-uzt6`, `loka-3751`.) A grayed unavailable card shows only when the
player could change the outcome: an action the GameView lists unavailable (Take too heavy,
a [shop line](#npc-dialogue-and-action-details) not afforded, a blocked exit, a refused pick row, teach card or spell word) is the same
[Action card](../BOOK-UI-COMPONENTS.md) reading its plain label, never `label: reason`. A permanent
refusal, one the player cannot change, hides its card: its reason is on the hidden list beside
`reasonSentence` ([reasons.ts](../../mobile/app/book/reasons.ts), `hides`; today an Attack on a person who
cannot be hurt), and the card returns as its ordinary card once the action turns available. An Attack in a sanctuary is the deliberate exception (owner, 2026-11-01): the player cannot change it, but it teaches a rule of the world and a vanishing core verb can look like a bug, so on an attackable NPC's page, sitting or standing, the card stays gray with one authored sentence, the text key `combat.sanctuary`, the same for every sanctuary, as its hint and its logged refusal. A worn
item's Take (`not_present`) stays hidden as before. The shown card is
exposed as disabled, stays focusable and pressable, and carries its reason sentence as its hint; once
pressed its accessible name is its shown text, the label then the reason sentence (label in name), and the
hint is dropped, so the reason is read once.
A press sends nothing to the engine (a sanctuary's Attack excepted, so its refusal is logged): the card grays (the Note style) and shows the reason beneath
the label as one sentence (`reasonSentence`:
`It's too heavy to carry.`, `You can't afford it.`, `You can't do that here.`, with no reason
`You can't do that.`, otherwise the [novel-prose](#line-placement) fallback), which its own polite region reads once. The card follows
the latest GameView under [live action freshness](#live-action-freshness): a new reason clears the gray,
and an action that turns available becomes its ordinary card. A walked blocked exit (joystick) shows
and announces the same sentence. Web: `aria-disabled` is set on the node, never the prop, which
would also set the native `disabled` and drop the press.

## Minimap, Map and presentation controls

The World endpaper minimap sits in the footer: a center dot, existing compass paths/rings,
barred-exit ticks and offered up/down stair nodes. Holding enlarges it; dragging highlights an
existing direction and releasing attempts that exit. Returning to center cancels; a short tap
opens Map; a terminated gesture walks nowhere. Release keeps the action/context captured at
drag start and follows [live action freshness](#live-action-freshness), never a new target after redraw. An unavailable exit announces its projected reason
as one sentence ([unavailable actions](#unavailable-actions)) and logs the refusal without movement. The barred-exit tick tells a closed door from a locked
one ([MapDrawing](../../mobile/app/book/MapDrawing.tsx), owner 2026-10-23). Release (or an arrow key)
toward a shut door presses its offered Unlock, else Open, one action per release; with neither it
logs one line naming the door ("The door to the south is locked.", "above"/"below" for up/down)
and walks nowhere. Close and Lock are not drawn ([Verbs the Book does not draw](#verbs-the-book-does-not-draw)).
An authored Knock is an action on the door fixture's page. The engine's exit Knock has no control
yet (no cartridge declares one), so an offered one fails the stranded-verb check. The footer's
screen-reader exit actions name a shut exit's reason too ("Go west, locked").
Direction/reason appears opposite the finger. The existing
tip explains hold/drag/tap; Got it, a map tap or walking dismisses it, persisted separately with
memory fallback. The accessible Map activation opens the section; the footer and its keys are
the Book's only movement and door controls. Gesture/drawing details remain in
[joystick](../../mobile/app/book/joystick.ts) and [footer](../../mobile/app/book/Footer.tsx).

Map is a scrolling projection, distinct from the enlarged joystick, drawn as dots and lines
([DiscoveredMap](../../mobile/app/book/DiscoveredMap.tsx), owner 2026-10-30, loka-wz6f). It holds
no movement, door or room cards and no Go; the footer walks and works doors. Releases
without discovery metadata draw no map and keep the current place line.

The [discovery contract](mechanics.md#d10-discovered-places-observations-and-knock-selected-contract)
is installed: Map draws a filled dot for each visited room at its authored level/position and a
line for each link whose two endpoints were visited, as known static connections without a current
traversal claim. The current room's dot is ringed, told by shape as well as colour. Each exit of a
visited room that leads nowhere visited yet (`map.unexplored`) is a short line to an open, muted
dot; an up or down one leans aslant. An open dot stands for the exit only, never the unvisited
room, its name, an NPC or an item; nothing is drawn merely because the cartridge contains it or
adjacent sight names it. No room name is written inside the drawing: tapping a dot puts its room
title in the caption under the map, an open dot's "Unexplored"; changing level clears the caption.
Every dot is a touch-sized button named by its room title (", current place" on the ringed one), an
open dot "Unexplored, <direction> of <room>". A level stepper shows when rooms span levels.

Under the drawing the page keeps the current place line, "No way out" when the room has no exits,
and no Where ([Verbs the Book does not draw](#verbs-the-book-does-not-draw)).

In the web Book, unmodified Arrow Up/Down/Left/Right walk north/south/west/east and
Page Up/Page Down use offered up/down exits. Keyboard movement uses the same captured
exit, refusal and freshness path as the footer. A missing exit does nothing. Keys act only
on World when no scene, combat, pending save, catch-up or fault owns the flow. Editable
controls and dialogs keep their keys; handled movement keys do not scroll the page.

Full detail openings turn the arriving page forward; local World return turns backward. Ordinary
NPC results and direct position changes are stable-route exceptions below. The turn's form,
reduced-motion fallback and sound follow the [page-turn entry](../BOOK-UI-COMPONENTS.md#page-turn);
it never delays or blocks input. Explicit button labels/roles and section headings remain. World minimap and status stay outside the
body scroll, respecting the safe area.

Label in name (WCAG 2.5.3, PM decision 2026-10-08): a control's accessible name starts with its
shown text exactly as rendered (a run of whitespace counts as one space; nothing precedes it),
then a comma and what the tap does or where it goes: an entity, notice, board, Contents or
section row ends ", open"; the room title ", look"; the position word ", change position"; the
resources end "; opens Contents" after the hp band phrase. A control that shows no text (the
minimap at rest, "Map") names its destination alone, and the lit exit leads the name while a drag
shows it. A control whose shown text is its whole name (Leave, Got it, an action card) adds nothing.

## Detail-page order

Detail pages show title/identity, authored description, projected item state, then their
chronological event log only when entries exist, then currently offered options in the same
scrolling content. Options list in one fixed order (pass-1 UR): first the verbs that act on the
thing itself (Read, Eat, Drink, Wear, Light, Open, Talk, Attack, a scripted action), then the verbs that
move it (Take, Lift, Drop), then the verbs that store or hand it over (Put into <container>,
Give to…), then asks, Trade and services (a person's page orders its own cards,
[rule](#npc-dialogue-and-action-details)); the thing's own pick options (Use an item…, Use on…, Cast a
spell…, [rule](#item-details-and-takedrop)) close the first group in that order; a corpse's Take from it precedes Put into it. Within a group the
GameView's order stands. An empty log has no heading or placeholder. NPC, item, notice, board and
combat details follow this order; World follows the [room page anatomy](#room-page-anatomy).
A page's local returns (Leave, Back to World, Back to Contents, Back to board, Close) sit in its page foot, below the scrolling content, nearest first, and the foot's last
control ends the page; offered actions never do. Item, notice, board, NPC and shop pages, Contents and its
sections draw no status line or compass (owner pick mvlrlvappy4w, 2026-10-23;
loka-8lpm): a pending save shows
as one dim **save not confirmed** line in the foot under Leave, and the catching-up line and a
fault show there as on every page. Combat and World keep the
[status line](#world-and-status-entry). World, a scene, a chapter title, the ancestry choice and combat have no
foot. A control that opens a child stays in the content: Resume dream as a Control, and a person's **Look** and a container's **Look inside** as Action cards, last after the page's other cards, that send nothing (owner, 2026-10-30, loka-hvfj). An NPC or item detail's history belongs to the page visit: it starts empty when the page opens and is dropped when it closes by any route (Leave, a Back control, Contents, Map, a room change, death); a line shows at most once on one page ([line placement](#line-placement)). Combat closure and the notice-board readable restore are the exceptions in their sections.

## Line placement

Owner and PM rulings 2026-10-24 ([narration log brief](https://github.com/lorecrafting/lokacore/blob/3a0af6b75d34c7ee7fac55837038ab3833562dd0/docs/briefs/narration-log/README.md)). The
engine emits every line; the Book only words and places it. An engine line's sentence comes from
`mobile/packages/game-view/line_words.ts`, first person when the player acted, third person
otherwise; an authored line keeps its own text, except an `emote.performed` line: its sentence is the emote's authored form that the reader's line selects (`others`; `to.you` when the reader is the target; otherwise `to.others`), worded by `line_words.ts` with `{actor}` and `{target}` filled in and capitalised as a sentence.

- Every line lands in the room event log: narration, refusals, arrivals and departures, combat
  lines and a detail page's lines. Read text is the one exception ([Notice-board details](#notice-board-details)).
- One display table, keyed by event key and the open page, gives each line one treatment:
  **in place** (the open page's history and the room log), **log** (the room log only) or
  **quiet** (the room log only, compacted; no text on the open page). Quiet so far: the player's
  own buy and sale on the buy and sell pages when the line is the generic `commerce.bought` or
  `commerce.sold`, and the player's own take and put on an open
  container's item or Inside page (a corpse included). Any other line whose receipt routes to the open page is
in place; every other line is log. A shop's own written bought or sold line replaces the generic
  one and is in place on the shop page (PM ruling on loka-hcnlh.116, loka-hcnlh.124). The page's own redraw (purse, list, contents) is the
  feedback. Another person's action is never quiet.
- A page never draws the room log, so no line shows twice on one page.
- Every log line reads as novel prose (owner, 2026-10-30, Beads `loka-r9mr`): no colon label
  (`Name: ...`) anywhere in the log. A found person reads `Nell is here.` or `Nell was last seen
  at the Landing, 2m ago.`; an appositive name closes with a comma before its verb (`Bess, the
  alewife, is here.`); a refusal with no sentence of its own reads `You can't do that—locked.`, and so does an
  [unavailable card](#unavailable-actions)'s sentence
  Dialogue: speaker, speech verb, the
  listener when there is one, a comma, then the spoken line in double quotes. To the player:
  `Nell says to you, "Well, stranger?"`; to the room: `Nell says, "Ale's a penny."`; the player:
  `You say, "Ware."`, `You whisper to the jailer, "Ware."`, `You shout, "Ware!"`. The Book's own
  echo uses say, whisper and shout; an authored line chooses its own verb. The quoted line starts with a
  capital and its closing stop sits inside the quotes; a line ending in `?` or `!` takes no added
  comma or period. Never the colon form (`Nell: ...`) and never a bare quotation with no speaker.
  An authored line that already attributes itself (`"Gate's shut," says the guard.`) is kept as
  written. A dialogue line whose narration binds a `speaker` and whose authored text is a bare
  quotation reads `<Speaker> says, "..."`, or `<Speaker> says to you, "..."` when the player is
  addressed; the Book never adds a speaker the binding does not name.
- A line the Book composes itself, not authored narration, dialogue or an engine line's
  `line_words.ts` sentence, is a **narrated event** (owner, 2026-10-30, Beads `loka-lsqi`): one
  second-person sentence in the present tense (PM, 2026-10-30), drawn in the one narrated style ([LogLines](../BOOK-UI-COMPONENTS.md#component-catalogue)'s
  doc comment), never `Label: value`. The kinds: a refusal (`You can't do that—locked.`); a
  changed journal (`You make a note in your journal.`); a skill the reply taught (`You learn
  Cooking.`) or raised (`Your Cooking improves.`), in place on the teacher's page; a restored cue
  (`You remember what you heard earlier.` before the cue); a failed Start over (`Start over
  fails.` then the reason). A new kind joins this list. The lint `mobile-book-log-prose` refuses a
  colon label in a log line builder.
- A **page's own note and caption** takes the same rule as a log line, and its surface decides the words
  (owner, 2026-11-19, Beads `loka-bptw`): never `Label: value`. A bare value stands where the surface
  already says what it is (the Map's current place is the room's title alone, as the room page's title
  is); otherwise it reads as a short sentence (`Time left: 3 days` becomes `3 days left`; `Fare: 4p`
  becomes `It costs 4p to cross.`). A quest's hint is the authored hint text alone, set as a note under
  its quest; a patrol's next waypoint reads `Then <room>.` A colon between two joined values is not a label (`Recover belongings
  from Mill, the millstone`) and is unaffected. The lint `mobile-book-log-prose` covers the page
  builders (`labels.ts`, `model.ts`, `notices.tsx`, `offers.ts`) too.
- A vessel's liquid amount reads in words, never a count or unit label (owner, 2026-10-30, Beads
  `loka-ikat`), from quantity against capacity: `Empty.`; a third or less `Nearly empty, a little
  water left.`; between `Half full of water.`; two thirds or more `Nearly full of water.`; exact
  capacity `Full of water.` Only exact 0 reads empty and only exact capacity reads full. A light's
  fuel takes the same bands with the noun `fuel` and its state after a comma: `Nearly full of fuel,
  lit.`, `Empty, unlit.` (owner, 2026-10-30, Beads `loka-nkcr`). One helper words both
  (`amountWords`, `mobile/app/book/pick.ts`) on the item page; a liquid also on a twin row's note. A
  Fill, Pour or Drink log line is its sentence, then the level it left in the vessel it binds (Pour:
  the receiver) as a second sentence from the same helper: `You drink. The waterskin is half full
  of water.` The level comes from the line's own bindings (`remaining`, `capacity`, loka-tc2e), so
  an older line keeps its level; the vessel is named definite (`the waterskin`); a line binding no
  vessel the view names keeps its sentence alone.
- Compaction: a quiet line merges into the room log's last line when both have the same key, the
  same bindings and actor, the same pressed card target (the stock row or item), the same page
  visit, and no other line lies between. The merged line is the sentence once with " (N times)"
  after it, as the [away recap](#away-recap) groups ("You buy it. (3 times)"). The merge reads
  structured fields, never rendered words. A new visit or any other line ends the run.
- Quiet is visual only. The live region reads each quiet line in full on every press
  ([Announcements](#announcements)).
- A refusal on a detail page draws in that page's history and in the room log, and is read once.
  A refusal is never quiet.
- Each room speaks from its own point of view ([record](../decisions/owner-decision-room-point-of-view-2026-10-24.md); the player's lines are built, the other-actor lines "<Name> leaves north." and "<Name> arrives from the south." are a target: Beads `loka-glj8` follow-up).
  A room change clears the old room's log; the arrival lines then open the new room's log in
  receipt order. A plain move logs nothing new for the player in the room left (others there see
  "<Name> leaves north."); the room reached opens with "You arrive from the south." (others:
  "<Name> arrives from the south."). The direction is the destination's exit that leads back to
  the origin (its reciprocal face, as `cartridge_barriers.ts` finds it), never a blind opposite;
  with no way back the line is "You arrive."; up and down read "from below" and "from above". A
  flight's "You flee north." stays the last line in the fight room's log; the room reached opens
  with "You run in from the south." (same direction rules; "You run in." with no way back). A death in combat: "You fall." and the
  fight's last lines stay in the fight room's log; the recovery room's log opens with "You wake at
  the inn." With no waking line, or with [`wake_after`](mechanics.md#waking-later-loka-czoln) (the waking line then
  comes in its own receipt), the page of the death still keeps every line of the death's receipt: the recovery room's
  log opens with the return's lines alone, after the revival lines when the view carries `revival` (loka-ui449). A
  death in the recovery room itself changes no room, so its log keeps the death's lines, above the revival lines. Room
  text the World page already draws (the title and description) is not repeated in its log.

Later, not this batch: a verbose or brief setting that shows quiet lines in place.

## Notice-board details

Every projected detail opens its own page from its prose link; a readable one invokes its captured Read on entry, a plain fixture shows its description and its offered cards. Every readable notice opens its own detail page. A notice, board, bed, transport or harvest opens only from its prose link; a standalone readable notice also invokes its captured Read offer. Its Leave
option returns to World. Its page title is an authored noun distinct from the action label.
Read text never enters the room event log.

A projected notice board opens locally from its prose link, with its title and selected description,
nonempty chronological detail log, then its ordered notice options. A notice option uses the
current available place offer with exactly that notice ID and inspectable-details target
scope, including an authored Read alias. Unavailable offers are [unavailable cards](#unavailable-actions); absent offers
are not actionable. Neither English labels nor cartridge internals determine membership.

Tapping a notice pushes its detail and invokes that captured offer. Its title and selected
description precede the confirmed message and any nonempty detail-local history, then
options. Entry shows the message immediately when Read confirms, unless its plain text is the
description already shown, which is not shown twice; no second Read option is
shown. A pending entry can be retried by returning and opening it again. Body text comes only
from confirmed Read narration; pending, refused, stale and replayed attempts never invent or
duplicate it. Back to board pops to the board, then Back to World clears the board. Opening
a board or returning/backing creates no command or receipt; entering a notice invokes its one existing
Read. Room changes prune these routes; elapsed-only redraws retain them. Scene/combat
precedence and live action freshness apply unchanged. These local pages add no pause,
deadline extension or persisted transcript. On cold reopen, the resolved Read target from
the existing committed receipt restores its message once to that notice’s detail history
and its visible detail route after the chapter card. A board child restores its parent
board beneath it. This creates no command or receipt. A missing current-room target restores
no notice route; scene/combat precedence still applies. Ordinary unclassified narration
continues to follow the existing World recovery rule.

A readable detail's exact-subject scripted actions appear only in its Notice actions. Available controls
follow nonempty history; Leave sits in the page foot (on a person's page in conversation, Leave the
conversation, per the [conversation rule](#npc-dialogue-and-action-details)); unavailable controls are [unavailable cards](#unavailable-actions) with their real reason.
Available and unavailable controls use the same catalog action-label resolver
and its existing human-readable fallback. Never display an action TextKey as prose.
Opening the detail always invokes Read, never Study. Detail membership stays UI-only: a
no-target scripted action sends `target_ids: []`. These controls use the shared offer-to-button builder,
freshness and retry path. Confirmed readable-scripted action narration routes to the receipt-linked
detail, including replay after leaving its room, without World fallback. Recovery restores the
latest such narration once to its original history and opens a route only when that detail is
currently projected. A newer unrelated narration receipt cannot provide detail identity.

## NPC dialogue and action details

Tapping an NPC opens full details using its actual projected name, authored description and
actions. Description comes first. A person's carried-item line (EntityView `carrying`) follows the
description as a Note; World never draws it. Outside a conversation the page offers the person's actions as one
ordered list of Action cards straight after the description and history (owner pick
mvlrlvappy4w, mvlymuams73l, 2026-10-23): **Talk**, then **Trade**, the [pick
options](#item-details-and-takedrop) Use an item… and Cast a spell…, Lift or Take, [Ask
about](#fd7-ask-details), then the services. The foot is Leave. The Talk card reads **Talk**;
its accessible name stays the offer's label ("Talk to Nell"). Several Talk offers draw one Talk
card, the first available one; with none available the page draws nothing in its place, no
filler line and never "Talk: not now" (owner pick mvlyb5x2m9i3): a person with nothing to do
shows title, description, then Look and Leave. **Look.** Outside a conversation a **Look** Action card
ends the person's page, the last card, before Leave; it sends nothing, and opens their Look page, an anchored
detail of the person's page as the [Inside](#item-details-and-takedrop) page is of its container
(owner, 2026-10-30, loka-aqnc). It draws the person's name as title, their description as prose, then
what they visibly bear in the fixed order condition, worn, carried. Condition is one prose sentence from the person's
EntityView `band` (loka-ysbt), worded by the hp band phrase the status line uses: **<Name> looks to
be hurt.** A person with no band (no hp of their own) draws no sentence. The frame needs `band.<key>`
text that is a bare state phrase ("hurt", "covered in blood"), as the status and combat lines also
do; a verb phrase ("is hurt", "has a few bruises") reads wrong in all three. Worn is one sentence,
**<Name> wears a scorched apron and a badge.**, from EntityView `worn` (loka-oc5i), shown with or
without theft. Carried is one sentence, **<Name> carries a flask and a knife.** Both are joined as
the [room's who-is-here sentence](#room-page-anatomy) is (articles, serial comma and "and", plurals
collapsed), each item an inline link opening its item page; GameView has no pronoun, so each names
the person (loka-dgko). With nothing worn or carried that sentence is not drawn, and no Note stands in.
Carried means the person's directly held items offered under `world.theft`, less their shop stock
and less their worn items (by id), so no item is named twice. The page draws no actions; its foot is a local **Close**
that returns to the person's page and sends nothing, and it goes with the person, carrying or not. A person's page draws no Give an item… card: a gift is
given from the item's own Give to… (owner pick mvlymuams73l). **Trade** shows while the
person's shop has a row; it opens the child buy page **<Name> can sell you…**, as a notice opens
from its board, and its Leave returns to the person. The buy page holds one **shop line** per stock
row, then the purse Note
**You have <n>p.** under the list, the visit history, then a **Sell** card (no ellipsis), drawn
only while the player holds something the person will buy. Sell opens the child sell page
**<Name> will buy…** (owner pick mvlynyikyw57): one shop line per thing the GameView offers to sell
to this person, at its price, then the purse and history; Leave
returns to the buy page. It lists only what the engine marks sellable (wider sale lists are
loka-x6t.117). A buy or sale keeps its page open, with no page turn and no return to the person (owner,
2026-10-23): its own line is quiet ([line placement](#line-placement)), drawn on neither page and kept in
the room log; the purse redraws on both pages, and the lists redraw (a sold-out row takes its refused form;
a thing sold leaves the sell list). A row that goes moves focus to
the page title. Shop stock is not listed
as carried on the person's Look page. Each service is a shop line
of its authored label; the claim and cancel of an order are shop lines under a **Your order** Section
title after the order line, and show only while an order is open (either is offered, or either
is refused for a reason other than `service.no_order`); while Your order shows, the commission
line is not drawn.

**Shop lines** (owner, 2026-10-30, Beads `loka-ck8k`). A buy, sell or service row is one line of
[novel prose](#line-placement), never a card or button: a sentence with its price, closed by a
period, whose noun is the underlined link in the room links' style; the whole line is the press
target (a `Tap` line). A good reads `A cob of bread, 4p.` with "cob of bread" linked; a service reads
its authored label, `Order a knife, 3p.`, the label linked (the GameView projects no service noun).
Its accessible name is the shown text, then the action and the price in words (label in name):
`A cob of bread, 4p. Buy for 4 pennies.`, `… Sell for 1 penny.`; a service's label is already its
action, so `Order a knife, 3p. 3 pennies.`. A refused line reads the same plain sentence and follows
[Unavailable actions](#unavailable-actions) (grayed, its reason sentence beneath, both read in its
name). Leave, Back, Trade and Sell stay controls and cards. The purse Note shows on the NPC page only when a priced service is drawn,
after the description; pennies show nowhere else on a detail page, and "can't afford" stays a
bare reason (pass-1 E15). It shows
no past conversation log on a fresh visit to the page or after Leave the conversation; lines since that visit began or that Leave are the only
history. Answering (a `choose` press) puts that page **in conversation**, and it stays so after a one-reply
answer closes the kernel choice: the choice's options sit immediately after the latest
chronological dialogue/event entry **inside** the scrolling content; no Talk card and no other
action card shows; the foot is a single **Leave the conversation**. An option the view marks `asked` (one already taken) keeps its card and press; its words take the note style in italic, and its accessible name adds the words.ts asked words after the label. Action and dialogue choice labels are bare imperatives without a trailing period (an ellipsis is not a period); a quoted spoken line keeps its punctuation. Content lint refuses an authored choice that only leaves (a Leave or Close label with no effect beyond its narration) in a talk with more than one choice; the page's own Leave control ends the talk (loka-x6t.21). A talk has one exit, the foot (owner, 2026-10-30, loka-512o): an authored choice whose whole label is the Book's **Leave** or **Close** is never drawn among the choices; Leave the conversation sends that choice itself, so its narration and effects stand. The conversation belongs to
that page visit (the Book's latch, not the NPC): leaving the page any other way (Contents, Map,
Back to World) ends it, and reopening the person shows their actions again. This supersedes the
viewport-bottom dock. The ordinary long log remains scrollable, and newly appended results keep
current options reachable. Same-room NPC actions retain the route, mounted scroll area and
animation token; they do not flip the book or reset scrolling for each result. There is no
overlay or saved transcript.

After a confirmed accepted NPC action changes the actual projected journal, append the
[narrated event](#line-placement) `You make a note in your journal.` within that NPC's chronological history, visually distinct from
authored dialogue. Preserve meaningful authored narration. Pending/refused/stale/fault results
add no false event; rerenders and receipt retry do not duplicate it. This is local presenter
metadata, not story prose, a new game event or transcript persistence.

There is one foot control and no separate Close: **Leave** outside a conversation (local World
navigation, no engine verb) and **Leave the conversation** inside one. When a matching
authored exit choice (above) or `close_choice` is actually offered, Leave the conversation invokes it (the authored exit first) under
[live action freshness](#live-action-freshness) and, only after confirmation, returns to that
person's page with their actions offered again, its history fresh but for the exit's own narration
(**You take your leave.**), never to World; an absent speaker (the targetless
close of a departed NPC) returns to World. An unconfirmed/refused/faulted close retains the detail
and honest save/error UI; a retry keeps its original context. Without a matching closable choice
(the kernel already closed a one-reply answer), Leave the conversation is local: it ends the
conversation on the page, sends no engine verb and preserves any unmatched saved choice. Routine `choice_closed` fallback narration is suppressed
structurally; meaningful authored/quest consequences and genuine errors remain. Sections retain
Back to World. Item Leave remains local navigation.

[Branching dialogue](mechanics.md#branching-dialogue) on the conversation page: an option whose condition fails is not drawn, and a card gone stale is refused `invalid_state` and redrawn. A reply that leads on draws the next prompt and its options after the reply; the foot stays Leave the conversation. When a reply leads on to the same person's earlier options, their prompt draws again as authored. When nothing is left, the talk ends after the reply and the page keeps the reply. A hand-off to someone else in the room turns the page to that person, who then speaks; a hand-off to someone in another room ends the talk after the reply.

An absent pending speaker uses its actual continuation without invented NPC data. World draws no
control for it: the choice waits on the speaker's page, the conversation page opens on a reopen,
and a talk to anyone else closes it. Live results
stay in their original detail even when retried elsewhere. Available choices/actions use the
freshness token captured when drawn; scenes and queued chapters retain precedence.

Several present NPCs that share a name are each their own detail and action target, bound to
their exact EntityId, never the first definition match. Departure or death prunes the route; a
different generation never inherits an old invocation.

Descriptions use the explicit optional EntityView/ContentView `description` TextKey under the
[projection amendment](../decisions/pm-decision-description-projection-2026-10-03.md). Current
NPC/item room, held, worn and reachable-content projections supply their authored binding;
resolve that key using the existing cartridge text boundary. Older snapshots without the field
and absent speakers get no invented body, inferred name suffix or substituted room-line text.
Player descriptions are required when real player entities/descriptions are projected; there is
currently no player-presence UI.

**Barter offers.** A service offer with price 0 shows its authored label alone ("Knife for two pelts"), with no price, never "free", and its name is that label; unavailable, it is an [unavailable line](#unavailable-actions) reading the same label. The label names the inputs.

**Hostile refusal.** The Book cannot tell hostility from refusal codes (`invalid_state` also
means a full load or an open encounter), so the NPC EntityView carries `hostile: true` while
the person's [disposition](mechanics.md#standing-and-disposition-toolbox-rows-15-and-g11) is
hostile (a derived read, absent otherwise) and, when the cartridge authors
`disposition.refuse` (a TextKey, optional; compiler and loader admit it as `engage`), its key
as `refusal`. While `hostile` is projected the page shows the description, then one
[Note](../BOOK-UI-COMPONENTS.md#component-catalogue) in place of Talk: the `refusal` line, or
without one the sentence [words](../../mobile/app/book/words.ts) owns ("<Name> will have
nothing to do with you."). No Talk, Trade or Ask about card is drawn; services and lessons
stay as offered; the foot is Leave. The authored line names the mood, never the cause
("Nell turns her back on you.", not what the player did); hostility ending redraws the actions
without a line. A shop line's reason is always a word from `words.ts` `reason()` ("not now",
"too heavy to carry"), never a code with its underscores replaced; a buy refused `not_owned`
stays "sold out", and one refused `insufficient_resource` reads "can't afford" (`buyReason`),
except that a row whose `cause` has a word reads that word, as a
[refused line's](#shared-elapsed-statuscompletion-boundary) does: a buy the shopkeeper's full
purse refuses (`purse_full`) never reads "can't afford" (loka-hcnlh.115).
A shop reason from the cartridge is a lowercase fragment with no period.

## Item details and Take/Drop

Inventory separates Held from Worn slots, including empty slots. Held items of one kind — the
same authored `words.plural` text, as the room's sentence groups them (`two crows`, count words to
nine, digits after) — draw as one row: the kind's first member's name, then the count and its plural
as the row's [EntityLine](../BOOK-UI-COMPONENTS.md#component-catalogue) note, which draws below the
name (`an egg`, note `3 eggs`); the count is a digit, as the room's sentence counts past nine. The row
opens that first member's page, so the count is what keeps every grouped item reachable; a kind with
one member draws its own row with no note. An item whose words declare no `plural` never groups,
since its kind is only its name and two such items can share a name and differ in state. A grouped
row offers no inline consume control: consuming one of a stack is reached through the item page's
ordinary offered action, which is one engine verb per press and keeps the confirmation, refusal and
narration routing the Book already has (PM, 2026-11-18, for the owner to overrule; loka-x6t.132).
Held/worn item
taps resolve the same detail; item pages follow [detail-page order](#detail-page-order), with current legal item/container/equipment actions, plus local **Leave** back to the page it was opened from ([grammar](../BOOK-UI-COMPONENTS.md#grammar)). An available loose item therefore offers Take
and Leave; Leave sends no engine verb. Confirmed accepted `taken` returns to World with the engine's take line ([line placement](#line-placement)),
the item named as the player saw it. Under the PM's explicitly adopted Drop symmetry, confirmed accepted `dropped` also
returns to World with the engine's drop line; an item opened from a Contents section (Contents › Inventory › item) returns instead to that section, Contents beneath it, as its Back would (loka-8lpm), and a cold reopen of a Read restores Contents, Inventory, each holder's page with its Inside or Look page, then the book. Held items
open their same item detail from Inventory, with existing offered Drop/other actions
and Leave, without invented Use/Equip actions, Take while held, or a custom gesture.
Authored narration takes precedence and meaningful consequences remain. Pending, refused, stale or failed attempts announce no success.
Retry retains original action/target context and appends each confirmed Take/Drop event only once.
**Inside.** A container whose contents are reachable (an open lid, or a corpse or lidless container with contents) never lists them on its item page: a **Look inside** Action card follows its options, sends nothing and opens its **Inside** page, an anchored detail of the item page as the dream page is of its bed (owner, 2026-10-30, loka-mo0p); an accepted Open on the item page turns straight to it. That page draws the container's name as title, the section title **Inside** and one Entity line per directly held item, each opening that item's own page; an empty one draws one Note, **There is nothing inside.** A container's Inside page then draws, as Action cards, the item page's own Put into actions for held items (the same actions, admission and invocation; owner, 2026-10-30, loka-2qk5); an accepted Put stays on the page, now listing the item. Open, Take from and a person's actions stay on their item or person page. A lidded container's foot is its engine Close as offered, an Action card (**Close a seed sack**): accepted, the lid shuts, this page goes and the item page shows Open; refused or pending, the page stays. A lidless container's or a corpse's foot is a local **Close** that returns to the item page and sends nothing. A contained item's Leave returns to the Inside page. The page goes when its container goes, when the lid closes, when the contents stop being reachable (an emptied corpse), and on a room change, death or Map as every detail does; a cold reopen of a contained Read restores item page, Inside page and item page.
When Take removes an item from a corpse's Contents, the confirmed result returns to
that corpse's Inside page (its item page once the corpse is empty), where the take line is quiet ([line placement](#line-placement)), and keeps
Back to World available. The taken item appears in Carrying. An unavailable corpse
closes its detail through the ordinary stale-route rule; no success is inferred. A living NPC's directly held items, offered under `world.theft`, are the carried sentence of their [Look page](#npc-dialogue-and-action-details) (not Inside, never a list on the person's page), each link opening the ordinary item detail; there the theft card reads **Lift** (a `LABEL` word, never Take) with one Note **<Name> is holding it.** above it, so the verb and the line name the risk before the press (pass-1 E14, owner 2026-10-21); a corpse or container keeps its **Inside** page and Take. A worn item's page, opened from the worn sentence, draws neither its refused take (`not_present`) nor that Note until stealing exists; the theft lane is the item's listing in the person's `contents` (the Book has no theft flag), and there a worn item keeps Lift and the Note (loka-oc5i).

A container with a lid (cartridge item `barrier`, loka-x6t.121) draws its state as a note (**Closed**, **Open**) and, while closed, no Look inside: Open is one of its own cards (first group), an accepted Open logs **Opened.** in the item page's history and turns to the Inside page (owner, 2026-10-30, loka-mo0p), where Close is the foot (above), so the item page shows **Opened.** and **Closed.** with Open again; a refused or pending Open stays on the item page; Close is offered while open, on both pages, and nothing closes on Leave; Unlock appears only when the lid has a `key_item`. Take from and Put into a closed container are refused by the engine (`not_present`, `exit_closed`), so the page never lists them.

An item action advertised unavailable is an [unavailable card](#unavailable-actions) under its
actual catalog label; pressed, `too_heavy` reads **It's too heavy to carry.** and `over_load` (the
load is full) **That's more than you can carry.** (pass-1 R3); `permission_denied` reads **It's not
yours.** Available actions retain their existing buttons. The card follows the latest GameView,
including Take aliases and Contents, and becomes Take when shedding held load makes Take legal. An item or NPC page with nothing to do
draws no filler line ("Nothing to do here.", "<Name> has nothing to say just now."): title,
description, then Leave (owner pick mvlyb5x2m9i3, 2026-10-23).


Successful ordinary Take/Drop are the specific exceptions to item-page retention; corpse-content
Take follows the corpse-detail rule above. Other same-room item actions
retain the page and route their results to that item's local chronological history while the
item remains projected; leaving the room or losing the item closes
obsolete details. Inventory item taps keep existing reachable held/worn behavior.

Put appears as a concrete pair button using projected source/destination names and IDs.
Each button captures its projection freshness and follows the normal GameSession invocation
and confirmed receipt routing. There is no separate storage session or recipient selector.

**Pick a second thing.** An action that needs a second object never draws one card per pair; its page draws one option that opens a list of the GameView's pairs, and a pick sends one (owner 2026-10-23, quoted: "you click that option and it opens a list and you pick an item and then the item detail closes with an echo the log"). There are four such options drawn, each a `LABEL` word ending in an ellipsis:
- **Use an item…** on a target's page (an item, a person, a notice or a fixture with a page): one row per carried tool the GameView lists in a use pair (G4) on this target, target_ids [target, tool], labelled with the tool's projected name.
- **Use on…** on a held tool's page: one row per target the GameView lists in a use pair with this tool, labelled with the target's projected name.
- **Cast a spell…** on a target's page: one row per aimed spell the GameView offers on it, labelled with the spell's word (`lux`). The cast-with-target command is engine row loka-x6t.109; until it lands no target lists one.
- **Give an item…** is not drawn: a person's page has no Give card (owner pick mvlymuams73l, 2026-10-23); the item's Give to… gives.
- **Give to…** on a held item's page, its reverse (PM 2026-10-23, for symmetry with Use on…): one row per person the GameView lists in a Give pair with this item, labelled with the person's projected name.

Rows keep the GameView's order. When one list holds pairs of more than one scripted action, each row reads the scripted action's authored label and the other object ("Douse with the bucket", "Fill from the trough" on the cart; "Douse the cart" under Use on…), so two pairs of one tool never read alike. Two things that share a name stay two rows, each bound to its own EntityId, never merged, with no invented suffix: a row shows the item's projected state (empty, full) as its quiet note when the GameView projects one, otherwise the rows stay identical in listed order (PM 2026-10-23). A row's accessible name is its shown label, then the action ("bucket, douse the cart"). Unavailable rows: a use pair refused `cooldown` is one [unavailable](#unavailable-actions) row under the tool's name; under Use on…, one row per scripted action, `Fish in`, whatever its targets; a refused aimed spell is an unavailable row under its target's name; any other refused use pair and every refused Give pair is no row. An option whose list would have no row is not drawn, and the Book never infers usability; an option shown with only unavailable rows still draws.

The option is an Action card that sends nothing: a press opens its list in the page's flow directly beneath it, and focus moves to the first row; the option reads as expanded while open. The option again, Escape from anywhere in the list, or the device's Back (Android back, browser back) closes it unsent and returns focus to the option; Back closes an open list before it leaves the page (PM 2026-10-23). Device Back is not built yet: the Book has no Back handling on native or web (loka-x6t.113); until then the option and Escape close the list. One list is open at a time: opening another closes the first. Leaving the page by any route closes it, and a reopened page starts closed. A redraw keeps the list open with the latest rows; when it would be empty the option goes and focus moves to the page title.

A row press (or Enter on a focused row) sends that pair under [live action freshness](#live-action-freshness); nothing sends while an action is pending, and the list stays as it is. A confirmed accepted pick closes the detail page back to World and adds the receipt's authored narration to the World log once; without narration the Book writes one line from [`words.ts`](../../mobile/app/book/words.ts) with the original projected names: **You give an apple to the farmer.** (Give), **You douse the cart with the bucket.** (a use pair: the scripted action's authored label, first letter lowercased, then target and tool), **You cast lux on the cart.** (a spell). The existing [Announcements](#announcements) region reads it; the list adds no live region of its own. A refused pick keeps the page, closes the list, returns focus to the option, and the refusal shows as a refused line in that page's history; a stale pick redraws and nothing acts. An item the pick consumes follows the [consumed-item](#item-details-and-takedrop) line rule, which already ends in World. Put keeps its concrete pair button.

**Aimed spells off the target's page** (owner 2026-10-23, loka-x6t.109.5; PM approved as built 2026-10-23). The Skills page's Spells block draws one pick option per aimed spell the GameView offers on some target, labelled with the spell's label and **Cast on…** ("Flamma, cast on…"); its rows are that spell's targets, labelled with each target's projected name, a refused one an [unavailable](#unavailable-actions) row (`The lantern`), and an accepted pick turns to World with its line as above. During a live fight the Combat page draws each live foe's option last among its cards, naming the foe by its projected name (**Cast a spell on the goblin…**, owner 2026-11-02, loka-kgd.204); an accepted pick stays on Combat while the fight goes on, and its narration goes to the combat log, never the World log. When the foe dies its option goes with it. Open item: two foes of one name read alike.

**Equipment and skills.** A weapon's or shield's page shows its projected slot, attack or block
figures ("2–4 damage", or "2 damage" when the two are equal) and skill requirement, read from the projection, never renderer literals or inferred
names; a carried weapon is visibly distinct from a wielded one, and a description grants no use.
How the Skills page shows learned skills is the [skill tree rule](#skill-tree-details).
A worn item a curse holds on keeps Remove in its list as an [unavailable card](#unavailable-actions)
whose press shows the engine's reason as its sentence; the Book never hides it.
An item's authored `equip` words name its Wear and Remove buttons and their lines ("Wield the
training sword", "You take up the training sword."). With none, a wield-slot item reads **Wield**
and answers "You take it up." and "You put it away."; any other slot reads Wear and answers "You
put it on." and "You take it off.". A cure's authored `edible.label` names its verb the same way
(**Apply** a poultice); an authored narration line always wins over these defaults.

**Fuel and light.** An item with fuel words its amount and lit state from the confirmed view
([line placement](#line-placement)); Ignite, Douse and Refuel sit in its ordinary action list,
beside Remove when worn.
A two-item action names both items on its button (`Refuel <source> from <supply>`); the item that
owns the control keeps the history, and the bound participant's page does not repeat it. The
presenter owns no fuel arithmetic or clock. A dark room keeps exits, inventory and recovery
usable and shows no hidden detail link, readable entry or Scan identity. A dark room without an authored dark
description arrives as the place key `place.dark`; the Book words it "It's too dark to see..."
unless the cartridge texts that key (owner wording, loka-x6t.36; `mobile/app/book/words.ts`).

**Liquids.** A vessel's page shows the confirmed liquid kind, quantity and capacity with its
authored unit, and offers Fill, Drink or Pour only to exact eligible vessels; two vessels keep
their authored names and IDs, never an ambiguous keyword resolved for the player. A confirmed
liquid line is the authored sentence, then a compact quantity line (`Water · 1 quarter-litre`)
from the receipt's bindings; a missing binding invents no amount. Fill routes to its source
detail, Pour and Drink to their source vessel. The Book owns no liquid math.

**Held readables.** Opening a held book sends no Read; Read is an explicit option. Its confirmed
text joins that item's history and the page stays. A child of an open held container pushes its
own detail; its foot is Leave alone, which pops locally without a command to the page the item
was opened from (the container's Inside page, the person holding it, or inventory), and Back to World clears
the stack. There is no Back to container: it went to the same page (loka-x6t.94). Closed or locked ancestors expose no child Read. Cold reopen restores the latest committed
Read to its original history, opening a route only when custody still reaches it.

**Consumed items.** An action that consumes the item (Eat, a bandage) removes it from Carrying,
closes its page and routes its confirmed line to the World log, and also to Combat while an encounter
is open, matched by the reply's exact command ID even when it carries no event, appended once
across lost replies and replay. Cold reopen restores that line where it went and never reopens
the consumed item's page. Pending, refused or faulted attempts add no line and force no return.

Quest completion updates its journal and confirmed narration. A terminal side quest
never implies that the whole story has ended. World shows no whole-story completion
hint until an explicit main-story terminal signal has an authored consumer (M20-A/finale);
storage, travel and other quest actions remain available under their normal rules.

## Chapters, scenes and recovery

A declared chapter opens a title page on launch and on index change, once per presenter session.
A modal scene takes precedence: only its persisted current line, offered Continue and the
[running head](../BOOK-UI-COMPONENTS.md#component-catalogue) appear (a scene's [treatment](#book-treatments) may hide more);
ordinary details, Leave/Back, Contents and position controls are hidden or disabled. A chapter
title page shows its chapter label, title and the running head only: no Back to World, and Contents and position are
locked as in a scene. It turns itself about 4 s from appearing; a tap anywhere
skips, and its clock pauses while the app is in the background. With a screen reader active it keeps an
explicit Continue and does not turn itself. The theme cut plays into the next page; it fades out as it ends. A chapter
title reached with a scene waits until that scene ends. Dismissing the card is presentation
only. Same-room ordinary updates do not repeat or drop the chapter title.

A once-only choice before play (the ancestry choice) sends the exact offered invocation and is
never chosen by default on render, elapsed update or refresh. No time passes and no catch-up
shows while it is on screen; the first time shown after it is the start time. It shows the
authored differences and actual effects, never a promise the rules do not keep. Pending, stale
or refused presses claim no choice; once confirmed, Continue, refresh or death never reopens it.

A resumable dream is a detail nested under its real anchor (a bed): accepted Rest may open it,
Close returns to the anchor and changes only the local route, and after a cold reopen the anchor
offers Resume dream instead of forcing the dream. Leaving, combat or a scene exits the dream and
keeps its saved point. Its controls keep the beat and choice they were drawn with.

The host-neutral retained narration lacks action/target context. As the bounded PM recovery
choice from the previous polish, unclassified restored consequences stay in World rather than
being guessed or lost. A restored pending choice uses its actual speaker detail. Current room
title/description TextKeys already rendered are omitted structurally. Choices, scenes, receipts,
retry and relaunch persistence remain owned by the existing session/save boundary; NPC history
is bounded in this presenter session and adds no persistence schema.

Pending save status says save not confirmed; no unconfirmed result is presented as success. A later
invocation retries the original attempt before acting on its new button, preserving original
NPC/item context. Fault details remain visible with Start over recovery. Settings Start over
requires destructive confirmation; failure retains the existing game/retry, while successful
replacement remounts the book. Save-open errors expose only existing permitted recovery, plus, for
players, a retry where a retry can clear the cause. The
save-error screen has no GameView, so no phase; it shows a headline and at most
one plain sentence under it, never a raw kind or code and never the headline repeated; the
browser's save-file lock reads "Loka is already open in another tab." On web, that lock and the
save worker's timeout (Safari; its sentence stays "The save could not be opened.") add a
**Try again** Control that reloads the page to open the save again in a fresh worker; while the
cause stays (the other tab open) the same sentence returns, with no count or extra words
(loka-hcnlh.19.2). Every other cause offers only the permitted Start over (loka-x6t.25). A dev build (the
`?dev=1` dev-cartridge web build, never a release) differs because its reader is the author, who
needs the cause and a reload after fixing it: under the headline it shows the failure's kind and
message, and every cause except `cartridge_error` (its own text and controls, [save](save.md))
offers **Try again**, even one a reload cannot clear (a damaged or newer save); the lock keeps its
sentence. That tab has no Build either: the save is open in another, and Build in both would write over each other. A reload that takes both tabs at once can hand the save, and Build, to the other; and two addresses of one world (`localhost` and the phone’s) have a save each, so both have Build; there, words changed under a box being typed in are asked about before they are written over (Changed on disk, below) (loka-mgcff.20, loka-mgcff.21). Start over shows only where `failed.startOver` allows it and always asks first
(loka-hcnlh.125).
[words](../../mobile/app/book/words.ts) owns the sentences. Those
boundaries live in [session](../../mobile/packages/game-view/session.ts),
[app](../../mobile/app/App.tsx) and [save error](../../mobile/app/SaveError.tsx).

A cartridge that authors no ending ends with its last scene, then its last declared chapter's title page; the Book adds no ending page and no words of its own.

## The closed book

When GameView has `closed` ([The story's end](mechanics.md#the-storys-end-loka-325f8)) the story is over in this save for good. The press that closed it shows its own lines, scene or chapter title first, as any press; the turn after them opens the **closing Chronicle**, and a reopened save opens there too.

- **Closing Chronicle.** Title "Chronicle"; one block per day, every day open, in the [Chronicle's](#chronicle-details) day and line form, holding only the story points; a story with none shows all the Chronicle's lines instead. Its one control is **Afterword**.
- **Afterword.** Title "Afterword"; the authored paragraphs in order, as prose. A web link (`https` only, refused otherwise by the compiler) is an inline link with the role "link"; the shell opens it outside the app. A link that cannot open leaves the page as it is, with no line. Under them **Chronicle**, **Settings** and **Start over**.
- **Settings** is the ordinary page with a way back to the afterword; Credits is under it. **Start over** asks first, as in Settings.
- **Not there.** No World, Contents, status row, running head, footer, combat page, storm, room sound or music. Any page the closed book does not have shows the closing Chronicle, so no press or Back leads into the world.

Both pages have the Notice shape ([Credits](#effects-sound-and-haptics)), an ordinary page turn, and the title takes the focus as on any page. The Book's own words are "Chronicle", "Day N", "Afterword", "Settings", "Start over" and "Back".

## Book treatments

A treatment is a named, designed whole the Book draws over a host: a cartridge selects one by name and sets only its bounded parameters, never a colour, a layer, a timing or a combination of parts ([owner decision](../decisions/owner-decision-authoring-editor-plan-2026-11-04.md#book-treatments); [rulings](../design/book-treatments-rulings.md)). Each is designed once, here, for contrast in every palette, reduced motion, Flashes off and a screen reader; its parts are the Book's kit. Its layer takes the top slot of the [under-ink chooser](../BOOK-UI-COMPONENTS.md#design-tokens), so no fatal hold, vignette or glow shows with it, and two treatments never show at once. A new treatment, or a parameter on one, is a designer ruling with its contrast numbers, never a cartridge's.

| Treatment | Hosts | Parameters | Spec |
|---|---|---|---|
| `spirit` | revival, implicitly (not selectable on a scene: its kit needs revival's lines and seconds) | none (`lines` and `seconds` are revival's data) | [Spirit state](#effects-sound-and-haptics) |
| `reverie` | a modal scene's optional `treatment` | none | below |

**Reverie.** A scene told as a bright dream (owner 2026-11-04, paraphrased: bright and luminous, only Continue, lines at their own pace, silence). **Look.** A held under-ink layer inside the page column, set with the turn onto the scene's first line and gone with the turn off its last, in every mode: ivory by day and dawn, pale gold at dusk and night; every text role keeps 4.5:1 (its look and timing are in the [catalogue](../BOOK-UI-COMPONENTS.md#design-tokens)). Still: no breathing, no glow. Storm draws no light on it. The night sky stays as the hour draws it. **What shows.** Only the scene's current line, in the ink as plain prose, and Continue. The running head, the status row and the whole footer (catching up included) are not drawn. **Pacing.** Every line turns the page, as in any scene. The line starts a moment after the page lands and rises slowly from the paper to full ink; Continue's place is kept from the start and settles in once the line is full, until then not drawn, not pressable and not focusable. A tap anywhere on the page before then completes the line and shows Continue at once and sends nothing; only Continue advances, and the Book never advances by itself. Reduced motion and Flashes off: the same, since a slow opacity rise is neither motion nor a flash. Backgrounded, the arrival pauses; a reopen lands on the current line and it arrives again. **Screen reader.** The line and Continue show at once; the page's title focus lands on the line and reads it once; Continue's name is its label. **Continue.** The engine's offered button and its label, drawn as the scene's [ContinueButton](../BOOK-UI-COMPONENTS.md#component-catalogue), solid; the press keeps its selection haptic. **Sound.** Silence: on the turn into the reverie the room's bed, weather and any music fade out over the bed cross-fade; nothing plays inside it, its page turns and Continue included; the next page's bed opens over the bed cross-fade after the turn out. **Ends.** A fault shows the scene plain with the footer's fault, as the spirit state does; the scene's own precedence is unchanged.

## Text clarity

Scrolling content must remain readable with the existing authored text, fonts and fixed title.
Source/screenshot diagnosis found body blur at fresh revision 0 before Take; the owner's timing
remains a report, not proof that pickup caused it. Opaque scrolling surfaces and removing a
settled page's persistent 3D transform are supported UI candidates. Actual cause and resolution
need later native before/after proof; no unsupported prop, native plugin or dependency patch.

## Announcements

One polite live region, outside the page turn, reads each new batch of room-log lines once, in
log order. The room log is its one source: it already holds detail-page, combat, refused and quiet
lines, so a page history or the combat log is never read as well. One exception: a death's own lines that the next
room's log never gets (Line placement) are read once on the page of the death; the return's lines wait for Let go,
or for the rise. A quiet line is read in its plain
form on every press; its " (N times)" count is visual only ([line placement](#line-placement)). A refused line
reads "<reason>, <sentence>". History, redraws, page turns and a reopen are never read again. A
repeated line is read again. Condition changes arrive as log narration, so they are read the same
way. The region is text only, so motion settings do not apply to it. The one exception is an
[unavailable card](#unavailable-actions)'s own polite region: its press sends nothing and writes no log line, so it reads its sentence there. A sanctuary's gray Attack alone sends its press: the engine refuses it, the world does not change, and the refused line in the log tells the player and is read, not the card's region.

## Effects, sound and haptics

Values, roles and the wash's contrast exemption: the catalogue's
[design tokens](../BOOK-UI-COMPONENTS.md#design-tokens). An effect names which thing changed; none
delays a tap, moves text the eye is on, or reaches the live region.

**Press.** A pressable answers on press-in, before the command returns: an action card and a
letter tile lift; a Control, Continue, the page foot, a Tap and an entity name change ink; the
Contents button, a status icon and a map place thin; a chip lifts and, once chosen, holds its
pressed colour. The map's level arrows have no press look, nor has the say field's shield, which
only closes. An unavailable card does not lift; its reason dries. A press gives the selection haptic
on commit, never on press-in, so a scroll stays silent; a Tap, the Contents button, a status icon
and a map place give none. A chip's comes after its choice applies, so turning Haptics off is silent.

**Ink drying.** A line entering the log in this redraw dries in; a narrated event follows its line
by a beat. A refused line dries like any other, a repeat's count does not re-dry, an away recap
dries once, and history never does. Under reduced motion a line dries as a plain cross-fade.

**Status icon.** A status arriving scales up in its icon, and one ending fades. A permanent status
has no arrival effect. Under reduced motion an arriving icon just appears.

**Running head.** A changed objective cross-fades. A resolved one settles to secondary ink, then
out, and the next dries in; a failed one fades through secondary ink, then out.

**Blow wash.** A hit point loss during combat washes the paper once under the ink, and the hit point
value dries in the wash's colour and back, with the thud and the heavy haptic. The page swells 1.5%
at the wash's peak, with no layout change or reflow (owner, 2026-10-31). Reduced motion halves the
wash and removes the swell; Flashes off removes both, leaving the value, thud and haptic.

**Falling.** The player's death is a committed fact from the receipt, never a view diff, a rendered line or a room name. It is one S4: pending cues clear, music and beds cut at once, and one heavy haptic is the last thing felt: in a fight the thud's own, which is never cut; outside one, the death cue's. In a fight the fatal blow's wash falls to the fatal hold (the reddest the dim and warning ink bear at 4.5:1; its look is in the [catalogue](../BOOK-UI-COMPONENTS.md)) and holds there, still, with no pulse and no fade, until the page turns; the screen's edges hold a deeper bloodshot red, feathered inward and gone before the page margins, so no ink sits on it (owner 2026-11-02, loka-kgd.204; Flashes off: no peak, the hold rises over the settle time; reduced motion: the same still edges, the half wash, no swell, over the hold set at once). A death outside a fight has no blow, so no peak: the fatal hold and edges arrive with the turn to the dead page below and rise over the settle time, in every mode (reduced motion: set at once). The death sound plays once (for now the book's close: no Falling cue is recorded yet). There is no countdown: the held red says the player is dead, and the closed Combat page's one foot, or the dead page's, reads **Let go** ([Closure](#live-combat-response-m6-a)), which goes to World as Back to World does, or, when the view carries `revival`, to the Spirit state below. Waking has no chord: the page lands on the palette of the current in-game hour, because death does not move the clock, or, with [`wake_after`](mechanics.md#waking-later-loka-czoln), of the hour the player wakes, and the current room's bed returns. No palette change marks the fall. ([Designer rulings](../design/effects-batch-2-rulings.md).)

**Dead page.** A player death outside a fight (a bleed, drain or status tick, drowning; in a press or an elapsed settlement) shows the same death as a fight's closed Combat page, on the World page (owner 2026-11-05, option B, paraphrased; loka-kgd.210). A death whose receipt closes an encounter, whatever killed, is the Combat page's ([Closure](#live-combat-response-m6-a)), never this. **Where.** The World page of the room the player died in, its title kept from the view before the death receipt (as the Combat page keeps its encounter title), though the receipt has already moved the player: the recovery room is not drawn until Let go. **What shows.** The room title; the room's log, kept, ending with the death receipt's lines in receipt order (the tick, the death line, the penalty line, the waking line), as the Combat page shows every closing line (a later receipt's lines, and who came or went in the next update, wait, unread, for Let go); and one foot control, **Let go** (`LABEL.letGo`). The room's paragraphs are not drawn, and, as in the spirit state, the status row, running head, minimap and joystick, say field and Contents button are not drawn, catching up included. **The death line.** The receipt's own fall line, no new words: `world.death.narration.player_died` (default `world.combat.narration.player_died`), or `world.water.drowned` for a drowning. **Look and sound.** Falling above: the fatal hold and edges, held still until the page turns; one heavy haptic from the death cue; music and beds cut. **Turn.** From any page, World, a detail or conversation, Map, Journal, Character or Contents, the Book turns to the dead page with the death; already on that room's World page, the page does not turn and the layout changes in place. Focus goes to the title; the live region reads the death lines once. **A second death** before Let go (a tick in the room the player now is in) changes nothing on the page: title, log and lines stay the first death's, and its receipt's lines wait, unread, with every later line; its cue and haptic play as any death's (Falling), the held red already there with no new peak (loka-kgd.218). **Let go.** Local, no engine verb: the turn to the World page of the room the player is now in, through the existing room-change flow, its log cleared then opened with every waiting line in receipt order (both deaths' after two; World and status entry); with `revival`, into the Spirit state below, its held lines starting at the receipt's. With `wake_after` the death's lines are this page's alone and never wait. **Waking later.** With [`wake_after`](mechanics.md#waking-later-loka-czoln) the waking line is not in the death's receipt: the host settles the hours at once, and the waking line and the greeting come in the waking's own receipt, held for Let go (or for the spirit's rise) like any later line, so they log once, in order, on the page of the hour the player wakes. That wait is not an absence: it never makes an [away recap](#away-recap), and one that was being held ends at the death. While the player lies dead the Book tells no one coming or going and no sense cue; after the waking the room's cues are told as on arriving. **A scene or chapter.** World time runs in scenes ([owner rules](owner-rules.md)), so a tick can kill inside one; a scene's progress survives death ([save](save.md)). The dead page shows first; Let go then shows the scene or chapter card the view carries, and the spirit state does not begin (as a scene arriving ends it). **Reopen.** Nothing is stored: a reopen before Let go shows the World page of the recovery room, solid, as after a Combat closure. A fault ends the dead page the same way.

**Spirit state.** Built (loka-kgd.205); its open items settled 2026-11-04 ([rulings](../design/spirit-state-rulings.md)). Only when the view carries [`revival`](mechanics.md#death1--corpse-custody-and-same-body-return-m5-b-foundation) (else Let go goes to World as above), Let go, from the Combat page or the dead page, turns to the World page of the room the player is now in, in the spirit state. Its clock starts when that page lands, in wall-clock time, never from the receipt; nothing is stored. **Look.** A held under-ink layer, the highest in the chooser, so no fatal hold, vignette or glow shows with it: the spirit blue (pale by day and dawn, deep at dusk and night; its look is in the catalogue) under the page's ink, its foot included, inside the page column, never over the night sky; every text role keeps 4.5:1 ([tokens](../BOOK-UI-COMPONENTS.md#design-tokens)). It arrives with the page turn, set, in every mode; still, with no breathing. Opaque cards stay solid. Storm draws no light on it. **What shows.** The room title, its paragraphs drawn as plain prose (no link looks, nothing pressable), the log, and in the foot one Action card, the rise card, the Book's only control. The status row (line, icons, experience rule), running head, minimap and joystick, say field and Contents button are not drawn. **Lines.** The return's lines (the waking line, a greeting; with `wake_after`, the waking's receipt) and any line arriving meanwhile are held, as the away recap holds lines, and go to the log in order at the rise; the lines of a death in a fight stay on its Combat page, never told again here (loka-ui449). The revival lines dry into the log one by one: with n lines over `seconds`, line k (from 0) at k × `seconds` / (n − 1) after the page lands, so the first is at once and the last at zero (one line: at once); they stay in the log after the rise and are read once by the live region as log lines. **The rise card.** Before zero it is the unavailable form, its label plain, with the [status icon's](#conditions-details) countdown ring at its leading edge draining from full to empty over `seconds` (steps under reduced motion); a press sends nothing, gives warning and reads no sentence. At zero the ring is gone and the card is available; the Book does not rise on its own. Focus on the card stays on it; focus anywhere else does not move, so zero makes no announcement of its own (the last revival line marks it). Its accessible name is its label, the same at every tick; before zero it is disabled with the whole seconds remaining as its value (on the web, where a button carries no value, as its description: "4 seconds", "1 second"), read when focus lands, never announced per tick. **Rise.** A press sends nothing (no engine verb) and gives the selection haptic. The layer fades out over the palette cross-fade time (a plain fade under reduced motion; Flashes off the same, being no flash); the page does not turn; every hidden control returns at once, with no arrival effect; the held lines go to the log; focus goes to the room title. **Sound.** The room's bed returns on landing through `mix.muffle` and opens over the bed cross-fade at the rise; no other cue; thunder stays muffled. **Interruptions.** Backgrounded, the clock runs on: on return the page shows what is due then, its due lines in order, each drying once. A reopen shows the World page solid, its unplayed lines gone. An encounter, a chapter or a scene arriving ends the state at once, solid, with the held lines logged and the rest of the revival dropped. Catching up keeps the spirit layout (no joystick, no status line); a fault ends the state the same way, and the normal Book shows with it.

**Fight music.** A fight's opening plays a stinger into a lean loop on the music bus, and beds go silent; a fight within the fight gap of the last, or a reopened one, plays the loop alone. A foe falling cuts the loop into a short fanfare, then the room's bed returns. Flight or a quiet end lets the loop fall away with no fanfare. Death cuts it (Falling). A blow dealt plays one impact under the music; the player's own miss, read from the receipt's attack event, plays one whisper; a blow that moves no band, a dodge and a block add no sound, until events can tell them apart, and never from a rendered line.

**Beds.** Each room plays its tag's one loop on the ambience bus, or `wild`, or silence; the same tag across rooms carries on, a new tag cross-fades, and the background stops it. S3 and S4 sounds duck it; the paper turn does not.

**Exploration music.** The first entry since launch to a tag may play its one piece, at most once in a long gap. Waking in a room spends its tag's piece: only the bed returns. It never loops, plays out, lowers beds by `mix.bedUnderMusic`, and only a fight, a chapter or death cuts it.

**Level wash.** A level washes the paper once under the ink in the gilt colour, on whatever page shows, with no swell. It covers what `Page` draws, foot included; the running head and status row sit outside `Page` and stay unwashed, on every page. It shares the Flash limit with the blow wash; when both land together the level has it and the blow keeps value, thud and haptic. Reduced motion halves it; Flashes off removes it, leaving the gilt line, sound, haptic and experience rule.

**A level is never dropped.** A level arriving while an S3 plays takes the pending slot from any other S3. A level in the same view as a foe falling leads: its note and haptic come first, the fight-won haptic yields, and the fanfare waits out the settle hold. The engine's level line comes before a `level_reached` reaction's own line, so an ability is named after the level that opened it. A page turn or a chapter card in the same beat holds a pending level until it ends, and a page curl holds the level's haptic to the curl's end. A `level_reached` rule whose `when` fails or that says nothing leaves the level line at the end.

**Flash limit.** At most one full-page luminance change per second, never three in any second; a
later blow or level in that second keeps the value, thud and haptic, so a flurry never peaks twice in a second.
Flashes and reduced motion are separate.

**Chapter card.** Over the leaving page's picture, blurred, the card's label, title and rule dry in
one after another. The theme cut plays with the medium haptic. With no picture (reduced motion, a
failed or late snapshot) there is no blur and the label, title and rule appear together; the cut
stays. Only a chapter index change plays this, once as [Chapters](#chapters-scenes-and-recovery) says.
The card goes without its paper only while that picture lies under it; leaving, it has its own paper,
so its ink never shows over the next page. It does not curl in, so its haptic comes with the cut.

**Gilt.** A line that marks the player's own gain arrives gilded and settles to its own ink: a
skill learned or improved, or a level, recognised by `levelling.level_up` and never by its words, in the log; a quest resolved, on its Journal title at the Journal's next
opening, once. The Character page's level line stays gilt while points wait to be spent. No failure
is gilt, and gilt is never the only sign. Reduced motion is a plain fade in the line's own ink.

**Lamp glow.** While a flame is lit and the shown palette is dusk or dark, a glow sits at the page's
lower outer corner, in the dark palette's action colour fading out over 40% of the page width, in
over the palette cross-fade, out over the settle. Away from an exposed room it flickers; reduced
motion holds it steady. It lights no sound and no haptic. It is under the ink, draws no block, takes
no touch and is no part of the room page's anatomy.

**Map ink.** A room or link new since the Map last showed draws on over the settle; silent. The
first opening after launch draws nothing. Reduced motion: it appears.

**Page life.** A new choice's answers lift in one after another, never again on a redraw; under
reduced motion they appear together. A person arriving in the room dries in; one leaving fades, takes
no touch while fading, then the paragraph closes; both silent. At the danger hit point band a
vignette of the ink colour breathes at the page's edges up to the faint opacity (steady under reduced
motion), silent. A right riddle answer stays in its place in the warning colour for a held moment,
then settles, with one note; a wrong one sends the tiles back, silent, never gilt. On a night page
two groups of stars twinkle in opposed phase (still under reduced motion). A dream's page carries a
faint dusk tint. A travel, known by the sent expedition's confirmed room change, turns five quick
sweeps over one snapshot with one riffle and a light haptic after it (one fade under reduced motion).
Under-ink layers draw no block and take no touch.

**First times.** The first pickup, first quest and first level of a playthrough are one step
stronger: the warning colour held for a moment on the line that says so, one tier louder, one haptic step up. The view alone decides:
empty hands and worn before a pickup, an empty journal before a quest, level 1 before a level.
Nothing is saved for it.

**Event sounds.** A sound marks what the hand did or how the player's story moved, never what the
world did. Pressed or moved: the page turn, a pickup flick (a take that turns the page plays the flick alone,
and a buy plays coin instead, so one action is one sound), coin, a blow's thud. The story: level, new skill, quest resolved, quest failed, skill
improved (rate limited), quest gained, the chapter cut, and a tick when a debuff lands on the
player, since it marks the player's own state (a buff is silent). **Silent:**
hint change, knowledge, fact,
rumour and reputation, a new map room, a generic narrated event, saves, loading, errors, empty
states, senses, status ticks and expiry, and an NPC's background life.

**Haptics.** The kind for each event sits in the catalogue's tokens; refused and unavailable give
warning, a save error or fault gives error once. Never two within the shortest gap. A haptic due
during a curl is dropped, not held: its sound has already played, and a buzz after the curl reads as
a second event. Reduced motion leaves them on. Web uses the browser's vibration where supported, the
device build is a silent stub until mobile resumes, and no device proof is required before then.
A preview or Storybook build also marks each haptic with a pulse: a ring round the Book column,
outside the page turn, naming the kind, taking no touch or focus and hidden from screen readers. A
player's build never has it.

**Settings.** Sound, Music, Haptics and Flashes follow the Reading size and precede Start over, in
that row pattern, each on by default and kept on the device, not in the save. Sound and Haptics
preview themselves on change; Music and Flashes do not. Music governs every piece of music: the theme cut, fight music and exploration music. Sound governs every other sound, beds and weather included. Turning either off stops what it governs at once; turning Music on again during a fight starts the loop, nothing else. Reduced motion follows the system,
with no control of its own.

A Credits row after Flashes opens a read-only child page, one line for each distinct credit in the
sound manifest, with Back to Settings.

**Queue.** One chapter or death interrupts and clears the queue. One large cue plays with one
pending, and a third of the same key replaces the pending one. Small cues of one key coalesce into
one. A page turn cancels the leaving page's effects; the arriving page's start after its picture
deadline. A merged cue fires once.

**Storm.** On an exposed World page in a storm, at random 20 to 60 s apart and never within the Flash limit's gap of a wash, an under-ink layer of the light palette's paper rises and leaves; thunder follows 1 to 3 s after, with a heavy haptic only on a room entry's first. Reduced motion or Flashes off keep the thunder and draw no light. Indoors there is no light and the thunder and weather layer pass through `mix.muffle`, no haptic.

**Wind.** On an exposed World page, on the change to wind and once per room entry, the top outer corner's paper lifts twice; no ink moves, nothing under reduced motion.

**Lever and latch.** A lever's completion is one clunk and a medium haptic, without page motion. An exit newly shown dries in the Footer, with a latch and a light haptic only when the player's own action opened it. Both read the event, never a label. A lever is a cartridge's authored custom event with the key `lever`.

## Author mode (dev only)

The `?dev=1` dev-cartridge page only ([author preview](cartridge.md#author-preview)); no player
rule above changes, and nothing here is drawn by a component in `mobile/app/book/`: it is laid
over the Book from `mobile/app/author/`, with its words there too. The one exception is the
author seam (owner ruling 2, [builder mode §9](../rnd/in-game-builder-mode-2026-11-19.md)): `book/Text.tsx` exports
`authorSeam`, whose hook the author preview alone sets, to see each Book line and add to that
line's own text element (never a wrapper), and to draw around the footer's small map
(`aroundMap`: *The ways out*). Unset, every line and the footer render exactly as without it; a
release build holds none of the code that sets it, and the plain dev preview never sets it. No
other Book file names the seam or imports author code (lint `mobile-book-author-seam`). Looks: [author-mode marks](../BOOK-UI-COMPONENTS.md#component-catalogue);
reasons and limits: [prose in the Book rulings](../design/prose-in-the-book-rulings.md). Build's own words and their rules:
[builder words](../design/builder-words.md). A name in italics in this part is another bullet of it.

### The strip

- **Build** (the in-game builder, [builder mode §4.1, §5](../rnd/in-game-builder-mode-2026-11-19.md)).
  A strip a touch target tall sits above the Book, outside its page and chrome row, in the Book's
  current palette, night included, as do its sheets. It carries the Build switch (a switch named `Build`, its on state shown by more
  than colour) and a polite live status: `The page updates when you leave this box` while the server holds
  compiles and writes wait under the Hold (a Hold with none waiting says nothing), or `Updates paused` where leaving the box would not end it (*Hold*), else
  `Building…` from a Build write (any but a line's words, which show at once: *Confirming*),
  every Undo included (the strip's chip and Recent's), until
  the server's next message, else nothing. From that write to that message the Book under the strip
  stays drawn and pressable but dims, Held or not (audit F3.5). While Build is on its buttons follow, always in this order: `Add`, `Project`, `Map` and `Checks N`, then Undo at its right end, its name cut short where the phone
  has no room. In the strip over the page, or on a phone under it, stands the news line, always there while Build is on: a status, a
  replay note, `Previewing: …`, `Playing the last good build` or a refusal that cannot be seen beside its press comes and goes in it, so it moves nothing (loka-4ndk5) and covers
  nothing: the play line at its left end is cut short where a phone has no room for both, and only a long refusal, or on a phone a status beside a fight's `Next round`, takes a second line. A line left unsaved adds only its count in `Checks N`. The last compile's timing is the playtest page's, not
  the strip's (audit F2.1). Turning Build on or off changes no game state; leaving Build closes every sheet. A
  box, wherever it is (a line of the Book, the description Tab opens, a page's or a sheet's), holds compiles from the first letter
  typed in it until it is left or gone: saved, Esc, its sheet closed, the page left. The cursor alone holds nothing, but a press that
  makes or opens a new page with a box to write in does, from the press until the cursor leaves that page's box: its compile's reload would come between the letters. Going straight to another box hands the Hold to that one, with no gap
  (a search box saves nothing and is handed none; a new page drawn while the cursor is in one leaves it there); a press that leaves a box is over before the Hold ends; and only a Hold it
  took is released (`build/hold.ts`; loka-mgcff.24).
  With nothing held, a compile reloads the Book, but **never between two presses made close together** (`build/hold.ts`
  `oncePaused`; loka-mgcff.29): the reload waits until the author has pressed and typed nothing for a second, letters in a search
  box included, though not arrows, scrolling or the mouse moving. It waits five seconds at most, so someone who never pauses gets the
  compile too; a box typed in meanwhile keeps it out until that is left, and the five seconds then start again. A page
  that was too busy to hear a press, as while it takes the compile in, looks once more before it reloads. The page stands until the new one answers: a press that writes by then, or a
  letter in a box, keeps it, and the reload waits again. While it waits the strip says `Building…` still. Only the author preview waits: the plain dev preview reloads at once, and a release never does.
  Over the reload Build, the open sheet and its scroll are kept beside the place
  and come back. So does a box the reload still finds the cursor in, a line of the Book opened again, with its
  unsaved words and the caret where it was (`build/back.ts`), and what is being searched for in Project, the cursor in its field; and a box only
  just left has its caret where it was when the author comes back to it, unless coming to it selects its words (Tab). A second reload close behind the first keeps the same (loka-mgcff.29). Until the new page has drawn itself and the open page is read, eight seconds at most, the window shows the page as it was, which takes no
  press, never an empty window (`build/stay.ts`). The plain dev preview and a release draw no strip.
- **Safe areas** (phone). The page draws under the notch and home bar (`viewport-fit=cover`); the
  document behind the Book is painted the Book's current paper, night included, so no light band
  shows at an edge or in an overscroll. The Build strip pads its top and sides by the safe-area
  insets; a sheet risen from below pads its bottom by the home-bar inset.
- **Undo** (loka-hcnlh.132). After each saved Build write a button `Undo <what>` shows on the strip
  until the next write (which takes it over) or leaving Build; `<what>` names the write, on a phone only to who hears it
  ([builder words](../design/builder-words.md)). `New` in Project, and Add's `Rule` and `Cutscene`, show it too.
  It outlasts the reload a structural compile brings,
  but only while Build is on and the author server's journal still holds every write of it as its
  newest Build writes (journal ids never repeat across server restarts), so a kept chip never undoes
  another write; any other write (Recent's undo too) ends it, a refused one does not.
  A gesture of several writes (Add's make and place, `Join…`, a barrier) shows it as each
  write answers, naming every write so far, so a reload or a cut call before the next write lands
  leaves a chip that puts back what was written, whole. A cut write ends it when the journal shows
  it landed after all, as any other write does; a journal that cannot be read hides it on the open
  page, which cannot tell whether the cut write landed, and keeps it for the reload's journal check
  (loka-hcnlh.164, .167). A press hides it at once and undoes exactly that write; success
  says nothing (the line's old words return) and brings back the button for the write before it, as far as 30 back
  (loka-mgcff.14). An Undo, there or in `Recent changes`, that takes back what `New` made closes its page to the page
  before it, a fact's too, whose `facts.json` may stand for the rest; an Undo of `Move to area` closes none, nor does one
  whose answer does not say the thing is gone. In `Recent changes` a refused Undo says why under its own row. A refused or unsent undo shows, politely,
  `<name> changed since; not undone.` on the news line and `Open source` in Undo's place, until the next write. No redo.
- **Add** (audit F2.3, F7.1, F8.1, F10.1). While Build is on the strip carries a button `Add`
  before `Project`; it opens the Add sheet, or closes it when that is the top sheet. With another room's page open its room
  rows are of that room and name it (`Person in The Quay`; loka-mgcff.14). Its rows,
  each the path that already makes the thing: `Room next to this` over the Book's room's `＋` per
  open side (its page's `New room`); `Person here` and `Item here` (the page's Add, no templates);
  `Conversation` and `Shop` for the newest person's own page on the stack, else the one whose page the
  Book shows, else the one open in place
  (that page's `＋ Add conversation` and `＋ Add shop`),
  each saying `spoken by <name>` or `sold by <name>` under it; with no person open both are
  greyed (`open a person first`), since a dialogue needs a speaker and Project's New would bind
  the world's first person; then `Cutscene` and `Rule` (Project's New cutscene and
  New rule) and `More…`, which opens the Project panel at `＋ Add something`. With no room in the Book the
  room rows are greyed (`the Book shows no room yet`). The Add sheet stays under the sheet a row
  opens, so Back returns to it.
- **Checks.** While Build is on the strip carries a button `Checks N`, N the not
  saved, refused, to look at, not confirmed and unwritten counts together, plain `Checks` at none (audit F2.4,
  F13.1); it stands out while a line or a field is not saved ([author-mode marks](../BOOK-UI-COMPONENTS.md#component-catalogue)). It opens
  the Checks sheet, or closes it when open. The sheet's title is the badge: `Checks`, then
  ` · N not saved`, ` · N refused`, ` · N to look at`, ` · N not confirmed`, ` · N unwritten` for each nonzero count, in that order
  (never `~`, ruling 9; this and the page count replace §4.1's `~ 4 here · 41`).
  **Page count** (loka-hcnlh.147, the owner's writing gauge): after ` · N unwritten`, ` · M here`,
  M the unwritten text keys the drawn page holds, a choice's label and a line whose field is open
  included (so opening a field or Cancel never changes M; not the walk set, which leaves both
  out), counted by key as N is (the compile's unwritten keys).
  It shows only when M and N are both nonzero (`Checks · 41 unwritten · 5 here`; a page with
  none: `Checks · 41 unwritten`), and never above N (a redraw ahead of its compile shows N).
  A refused compile pushes no unwritten keys (N = 0), so a refused build shows only its refusal
  (`Checks · 1 refused`), on purpose: while a refusal stands the badge's one job is the refusal,
  though the last good page still walks its lines. N changes per compile; M per compile and when
  the page's drawn lines change (another page, a write's redraw, a reload), never per walk step
  or focus move: the landed line's focus is the walk's place (no `2 of 5`, unlike the Counts row
  of [prose in the Book rulings](../design/prose-in-the-book-rulings.md), which this replaces).
  It is the badge's own text, in no live region, and adds no press: the strip's `Checks N`
  opens Checks, whose rows open this page's unwritten fields, and `]` reaches the first.
  **The sheet** (`checks.tsx`, `checksaid.ts`; loka-mgcff.10) stands under three headings, each only with something under it. Every row is a sentence that begins with
  the thing's name, and the name is the press; no file, key or schema word is in one. Only where two things listed would read alike, each says its room
  (`an oilskin coat in The Fell Road: weight …`), or its number where the room is the same or there is none (`a rope (2 of 3)`), or its kind
  where that is all that differs (`Bell (person)`).
  `To fix`: a line per Book line whose field closed with its typed words unsaved (`<name>: … not saved.` over the words typed, so they can be read when no page draws the
  line any more; loka-hcnlh.178), then what the compile refused, all of one thing's together, then what is not confirmed. `Discard` on a line not saved drops its words and
  turns, in its place, into `Restore` (`discarded.`), until the line is next edited or the page reloads. A field left with
  words it or the compile refused is such a line too (`<name>: weight (grams) not saved.`; loka-mgcff.19): the name opens its page at the field, and `Discard` drops the words for good. A refusal of no file is `The world: …`, plain text.
  A description or room line with no word that leads to its thing says so (`Attic: No word of its description leads to “iron stove”, so the player cannot press it.`), and `Link a word` under it asks which:
  the line's own words stand there as presses, and the one chosen is linked, one write and one Undo (`linkword.tsx`; loka-mgcff.21). No markup is asked for.
  `Worth a look`: what the compile warns of, then what the reports find to mend (`mend.ts`, in `/story`; loka-mgcff.23), one sentence for each kind that has something:
  rooms the player cannot reach (never one that works from afar: a store, a vault, where a road or an arrest leads; nor one open from where a ride, a dive, an arrest or a death brings them), a price above the most the player can hold, a money that things cost and
  nothing gives, an item that sells back for more than it costs, an ending that no rule brings or whose every rule waits on something the player cannot get to, and a line that nothing says. It names the things rather than counting them; a name opens its page at the price or the line.
  These come with `/story`, after the compile; the badge counts each thing they name under `to look at` once they have, but not while a refusal stands; the tables stay on the [command line](cartridge.md). `Still to write`: a row a thing, its name, then the name of each field with words to write (GET `/todo`, asked again per
  compile), each a press. What the badge counts and the list does not hold has a row of its own, so the two never disagree.
  A row whose line this page draws as a field closes every open sheet (on a phone one left open would cover the line; beside the page the pane covers
  nothing, so it stays) and opens that field. Any other opens the thing's page with the cursor in the field, on top of Checks, so Back returns to the list; a refusal of a thing
  as a whole opens its page. A door or lid with no name of its own is called by where it is, here and in every list (`the door from Ash Lane to The Shed`, `the lid of a chest`).
  Only a file Build has no page for (one it cannot read, one of no kind, the map's layout) is a plain name, with `Open the file in the code editor` under it (loka-mgcff.30).
  A quest's name, and its journal's words as it begins and once its goal is met, open so on the quest's own page; its other
  lines, which that page may have no box for, on its fields.
  A line opened so, or by `Write both, one after another` (`Write all N, …` past two) at the foot, has a bar at the pane's foot, over a
  phone's keyboard: `1 of 6`, `Next` (`Done` on the last) and `Stop` (loka-hcnlh.184.17). `Next` saves the words typed and opens
  the next line still missing in the place of the last; not saved, it stays, the cursor back in the box. On all but the last line, Enter in a box of one line, and Tab in any, do as `Next`, and what is typed at once goes into the next line's box. After the last it goes back to Checks. The line's box
  always has the cursor, on the sheet even where the page beside it draws the same line, with any tray left open by the line before shut (loka-mgcff.24). The bar
  outlives a reload, and stands only under the open line's own sheet. With nothing under any heading: `Nothing to check.`
- **Keep-my-place notice.** While the replay of the recorded path stands refused, a second strip
  row reads, politely, `Couldn't keep your place: step N, <step>, was refused.` (`step N was
  refused.` when the step has no name), with Build on or off. `<step>` is in words: `go to <room>`,
  `talk to <name>`, else the action and its targets' names (`take Old Bram`), never a ref
  (loka-hcnlh.131). It offers `Discard the rest`, which drops the refused step and every step after it;
  `Back to checkpoint`, only once a checkpoint was replayed (the playtest's page), replays
  the last one; `Start in this room`, only after a Build write, starts over in the room of the
  last write. It goes when the game starts over or a later replay is not refused.
- **Hold** shows on the Build strip (`The page updates when you leave this box` while writes wait under a box's Hold,
  `Updates paused` while they wait under one Cmd-K's `Pause or resume updates` pinned or another window took, a box's too or not;
  nothing while none do; audit F2.6), never in the Book; Cmd-K's `Pause or resume updates` pins one; leaving the page releases a Hold it set, and the author server ends any Hold
  once no page listens to it (a tab killed with no word). A Hold that ends while a newer save still compiles waits for that
  compile, and a build the page already plays reloads nothing: a write refused and undone under the Hold brings no reload (loka-mgcff.29).

### Sheets, pages and the pane

- **Sheets.** A sheet has its title, a header that takes focus whenever a new sheet comes on top
  (but a `＋`'s new room, whose `name` field takes it: *The map*, and a new rule, whose words do), over a body that scrolls from its
  start. Over the title stands the one way back, `‹ <title of the sheet under it>` (a place, by its tab's name), read `Back to <title>`; a phone's
  last sheet goes back to `Page`. Sheets stack, at most four. A sheet opened
  from another as its child goes on top of it: All settings over a room's, person's or item's own page, a
  dialogue over its Person, a part, list item or mechanic sheet over its owner, a row of Project,
  the Map or Checks over that sheet. A jump to another definition (a `Referred to by` row) replaces
  the top sheet instead. Opening a fifth replaces the top one;
  opening or jumping to one already in the stack pops back to it, closing the sheets above it (but a place's tab: *Page and pane*), so
  no sheet shows twice. Back goes to
  the parent, closing only the top one, and shows the parent scrolled where it was left
  (a Flow walk first steps back along its trail, and Back names that step: *Flow walk*). On every sheet, the first too (loka-mgcff.27), `Close`, at
  the header's right, closes every sheet, back to the page. Closing the last, by either, returns focus to what opened the first, or beside the page,
  when that is no longer drawn, to the tab of the place left showing.
  The stack and each sheet's scroll survive a reload, an emptied stack staying empty; leaving
  Build closes every sheet. Beside the page, `Close` leaves the place that stands there. `Go to <room>` opens no sheet: it starts play in the room.
- **Sheet head** (loka-hcnlh.71, .184.2). Under a sheet's title, one read-only line, which stays with the title while the page scrolls: the kind of thing its
  definition is, then `N unwritten` and `N problems` where the last story counts any, by the definition's own
  file and the `text.json` keys it names (as Checks counts); then `unreachable from the start` when the story finds it so, dim
  as the rest: Checks says it as a thing worth a look. A sheet of no definition (a root file's) has none. A title or head never shows a ref, a
  path or `~` (ruling 9, loka-hcnlh.131). A title is the name alone: the page says the rest. A thing with no name of its own is titled as Project lists it: a spawn or a restock by what it
  places (`a goblin`), and its Delete says the same (loka-mgcff.11, .18). Anywhere else two things of one name are told apart by where they are, and by a
  number where they share that: `a goblin (Chief's Den)`, `a rat (2 of 5, Cellar)`; one a spawn brings is where it comes in, and a room is in its area. A key is never said. A rule's title, which its page draws as a line
  to change, stays over its page the same way while it is shut. What stands beside the page
  shows no title that only repeats its name on the strip: Map's says its level (loka-mgcff.16).
- **Sheet foot** (6.2b; loka-99hwt). Last among what is rare on the page of a thing one file holds (`Everything else`, `About this
  room`, the end of its fields) is `For a programmer: <that file's path>`, the one place a page shows
  a path (loka-hcnlh.131, loka-mgcff.19); a thing kept in its area's one file opens that file there, and nowhere else on its page; a page drawing no single file has none. Above it (6.3a, §4.9) every page of one
  deletable definition (any file under a folder, never a root file) ends with `Delete <name>`, as edits on a room's page run it.
- **Page and pane** (loka-hcnlh.184.25; [why](../design/builder-frame-2026-12-22.md)). `Project`, `Map` and `Checks`
  are places: each a tab on the strip, one chosen at a time, each keeping its scroll while another is open. A place
  shuts no page: on a phone it stands over the pages open, whose top one its Back names; beside the page it stands in the pane, and the page stays (loka-nj75c).
  Another place or a tool there gives way to it. Pressing the chosen tab shuts it.
  - **Beside the page** (from `WIDE`: the page column and the least pane, 320; loka-mgcff.4). The page stands alone in the
    middle of the window, as wide as in play, so Build turns none of its lines. A pane comes at its right only when one is asked
    for: a place, or a tool used with the page in sight (`Add`, the playtest). The same tab, or `Close`, shuts it. From 1440 it stands in the
    page's margin and opening it moves nothing; below that the page gives way to it. The pane is not modal and the page stays playable,
    links and walk keys included.
  - **A page of Build's** (loka-99hwt; owner 2026-12-24, paraphrased: open every page in the middle). Whatever is opened to be read or changed,
    a person, an item, a room, a quest, a rule, any file, stands in the Book's place, on its paper, its title centred as the Book's is and
    what kind of thing it is under it, wherever it was opened from; the place it was opened from stays beside it. One way back names the
    page under it, at last the Book's own by its name (`‹ Crossroads Inn`). Under it the Book is inert, and its walk keys walk no one. Going to a
    room, or asking for the page of the room the player is in, shuts it: that room's page is the Book's.
  - **The strip.** Build,
    `Add`, the news and Undo stand at the left, the tabs at the right end, where nothing that comes or goes moves them. A tab pressed keeps the focus.
  - **On a phone** (below `WIDE`) the page is alone, and a place, a tool or a page of Build's covers it whole, modal, under the strip. It
    slides up, and its title takes the focus without scrolling the window; under reduced motion it cuts in; closing never animates. Pressing the chosen tab, once at its
    place, closes it. A tool's title is drawn as a page's.
  - **Margins.** The pane's text starts at the page's margin and is at most a page column wide; the Map alone runs to the
    pane's edges. A place's title shows only when it says more than its tab (`Checks · 2 refused`, the Map's `Level 1`).
  - **Height.** Every control is a touch target, but a name in a sentence, as tall as its line; beside the page, where a mouse points (`pointer: fine`), a row is a line
    and its air (32) instead. A typed field's rule stops at the margin, the foot's Delete stands clear of `Referred to by`,
    and a long sheet scrolls to its last control, clear of the cues (audit F13.3, F13.4, F14.2).
  - **Crossing `WIDE`.** Narrowed, what is open covers the page.
- **Device size**. The builder follows the window: a
  window, or the browser's responsive device mode, at a phone's width is the phone layout (a sheet covers the page),
  so no control previews the Book at a phone's width inside a wide window, where it would sit
  beside a pane no phone shows (designer ruling 2026-11-26; the owner may overrule).
- **Edits on a room's page.** One runs at a time; a press while one runs does nothing. Each holds compiles
  (the Hold: *Build*) from before its first write to after its last, so its own compile never
  reloads the page part way; meanwhile the strip says `Building…`. A refusal (the
  server's words, or `<key>: no source file` for a room with none) is one alert. It stands beside what was pressed (at its page's top;
  a Delete's, or an ending with no name's, by its own button or box) when that place is drawn and all of it can be seen as the refusal is
  first drawn, not under a fixed title, the strip or a phone's bar; else on the news line. That is measured once and it is not
  moved after, but a page the builder itself scrolls back after a reload is measured again. An own place first scrolls into sight, up or down,
  if the author has pressed, typed and scrolled nothing since. The things it names are links to their pages. It goes with the next press
  elsewhere (by pointer, or Enter or Space on a button), Escape, a page left or a search typed. A reload within 10 seconds keeps it, a later one does not, as it
  may be untrue by then; a write the reload itself cut off is no refusal and is not kept (refused.tsx, loka-mgcff.27). When Delete would take other files, the foot reads `Also
  deletes <files>` with `Delete all` and `Cancel`; any other press on a sheet answers Cancel first,
  then does its own edit. The server's refusal names a deleted room's referrers. Once read (6.3a, §4.9), Delete reads
  `Delete <name> · used in N places` (`used in 1 place`; nothing where none), N counted by the same rule as the server's delete gate (find.ts
  `users()`, `extends` included); while N > 0 it is greyed, its reason the count, and still pressable,
  so the server's refusal names the referrers. A deleted room's sheet, and the sheet of each file `Delete all` also took, closes wherever it sits in the stack.

### The quiet page

- **The quiet page** (loka-mgcff.4; the owner's pick, [the mock-up](../design/build-quiet.html)). In Build a page reads as the player's.
  - **One pencil, one place.** Every line that can be changed has a faint pencil in the page's margin, level with its first line, and
    nothing else has one: the title, the description, each sentence that names people or items, an item's or a person's name and
    words on the game's own page of them, and what Build adds. For the Book's own line the pencil is a drawing and the line is the
    press; for a sentence, whose names play, the pencil is.
  - **Names lead somewhere.** In a sentence that is only read, each thing it names that has a page (a person, an item, a room, a quest, a
    conversation, what starts or ends a quest) is a dotted name, as on the player's page, whose press opens it; any other value is plain. The name is a link
    within its line, so it wraps with the words and Enter opens it. Being changed, every value is
    ruled and opens its picker. A sentence with nothing to change has no pencil (loka-99hwt).
    A value within a list opens the list, at its own row. The words of a rule's `When`, `Only if` and `Then` look the same while they are changed.
  - **Keys.** Enter in a one-line box and Escape in an open tray save what is typed, as a press outside does, and leave the focus on the line's pencil. Escape
    shuts the innermost: a picker, then its tray (loka-nj75c). A line opened on the page itself does the same: Enter that saves it, or Escape, leaves the focus on the line (loka-mgcff.27).
    A row of `Everything else` or of World settings, which has no pencil, does the same with its value: pressed by a key it puts the cursor in its card, and Enter
    and Escape in the card's box give the focus back to the value, Escape shutting the card (loka-mgcff.19).
  - **Where the cursor is** (`CURSOR` in `fieldstyle.ts`; loka-mgcff.26). A text box with the cursor has one thicker rule under it in the accent and no frame, pressed or
    reached by a key. Every other control has the frame when the keyboard reaches it, and none after a press.
  - **Things by name.** A box that names a thing shows its name and takes its name or its key; typed, a name comes before the key of another; its picks are names, each with where it is only where two share one.
    Every box is called by its caption, never by a key, to who hears it. A person or item with no name yet is titled `New person` or `New item`.
  - **Lengths of time** (`lasting.tsx`; loka-jh7pl). A field that holds game seconds shows and takes them in words: `2 days`, `1 hour 30 minutes`, `3h`, or a
    bare number of game seconds, by the calendar's own hour and day. Beside it, `About 2 minutes of real time.` where the world follows the real clock at a rate of its own
    (never of a moment, `Runs out at`, nor of the wait after dying, which takes no real time). What is no length is not written: it stays in the box, which says how to type one.
  - **Reading a file.** A page whose file is still being read says `Loading…`; that of a person or item no longer in the game says so, under its key. A list that could not be read at all
    (Project, Story, Facts, the lines on a page that come from the whole world) says the world could not be read, never `Loading…` for good (loka-mgcff.11).
  - **The end of a page.** `＋ Add to it` and `Everything else` open one at a time, and what opens is brought into view, never what was pressed out of it. What may be added stands in
    a tray, as a value's picker does.
  - **Behind this page.** Under the items paragraph, one line says how much the page does not: `Behind this page: 2 rules, 1 detail, 3 not
    shown now`, or `nothing yet`; `…` until the map is read. A press opens, in order: `Add a person or item`, the ghost lines, the room's
    other descriptions, what happens here, the day forecast and `About this room`. Each room's stays as it was left.
- **One press.** A press that leaves a box and lands on something else does both: the box saves and shuts once the press has come up, so nothing
  moves from under it, and what was pressed opens once the words are saved. Words refused keep their box, which says why, and the next press goes on. A press that opens a page or
  a list, or turns Build off, shuts the box as it does so: its words are sent first, and refused ones wait in Checks as not saved (loka-99hwt).
- **What a press writes** (loka-mgcff.15). No press in Build writes what the compiler refuses. A step that sets a fact offers, and starts on, none that only the engine sets (`position`, a skill, a rule's once).
  - **Whole at once.** An Add that can stand writes everything it needs in one gesture, one Undo: its field, the modules it needs on (`turns.ts`), the pools, the words or the settings beside it.
    Where the turn-on changes what the game plays by (fights), the press waits, dim, with `needs fights in this game. Turn on`.
  - **It asks first.** An Add that needs something only the author can say is drawn on its page at once and held (`held.ts`): `Not in the game yet. It still needs: <names>.` stands over its
    fields, nothing is written, and the pick or word that completes it writes it whole. One removed, or left by a reload, was never in the game. What is written always comes from the file on the disk, so other presses on the page never carry a held part with them. A held part is a new row at its list's end, or a change that is written in its own place. While a list holds one, `Move up`, `Copy` and `Remove` on its other rows are dim and say `Finish or remove the new <row> first.` (`changed` for a change), and one new row waits at a time; its own `Remove` always works. When an Undo or an edit made elsewhere moves the rows, it goes with its own row; when that row is not to be told (gone, or one of two alike), or the file was deleted and another has its name, it is written nowhere and its words stay on the page's head: `What this was in has changed, so it was not written: <words>.`, until `Remove`, on its own page and in its Fields. A thing moved to another area takes along what is held and typed in it. One that waits for something another part of the game must have first is
    dim and says it: `needs a person with Attack first`.
  - **A new thing's name is what the player types.** A thing just made is known to the player by its key alone (`item_1`). The first name written on it writes its `keywords` too
    (a door's and a pattern's as well; a transport detail's `aliases`): the name and its last word, lower case, no article, in the same write and Undo ([`known_by.ts`](../../kernel/ts/play/known_by.ts)). A word with a letter
    a keyword cannot hold (`straße`, `keeper’s`) is left out whole, and where none is left the key stays. Words
    the author gave are never changed, nor those of a thing whose name was written already, unless its key is a counted one. `New pool` or `New attribute` in a field takes what is typed there as the name.
  - **The last of a list.** Taking out the last of a list that needs one takes out the list; where the thing must have the list, it is refused in place: `At least one is needed here.` A list that needs two or more (the cases of a schedule's hour, a scene's choices) never goes while something is left in it: `At least 2 are needed here.`
  - **A thing is picked by name** (`refs.ts`, `fits.ts`). Each field that names a thing offers only those the compiler takes there, with `New <kind>` where one can be made there. A name of none is refused in its place. A shop's offer names what its keeper starts with (`stolen` goods, what anyone starts with) and nothing the shop sells already; when that leaves some out, a line under
    the field says so and how to add one, and `New item` there starts with the keeper; one of them typed is refused with why. While the world does not compile, a field leaves out nothing by the last build: an offer lists every item the shop does not sell already.
    An offer priced by how many are left starts that list with its own item and price and keeps them first, with a price for each number that can be left (`turns.ts` `leading`); its items are offered as an offer's is (loka-mgcff.30).
  - **A number, an hour or a word with a fixed shape** (a key, a spoken keyword, a version, a fact's start) says under its box why it does not take what was typed, before anything is sent: `Type a whole number.`, `It is 1 or more.`, `Type a whole hour, such as 20:00.` (`20` and `20:00` are the same hour), `Type three numbers with dots, such as 1.4.0.` Words the player reads may be anything, a cutscene's `Question` among them.
  - The tests `mobile/app/author/adds_*.test.ts` press every Add, `New …` and `Turn on` of every kind of page and compile what each wrote; what they cannot apply is listed there by name, with why.
- **The end of these pages.** `＋ Add to it` lists what the file does not have, what needs a module turned on last; what is added opens where the page says it. `Everything else` holds only what no
  line says, then the file and Delete. A Checks refusal opens the line it is at.
  A field opened on a page of sentences shows its name and its box, never the schema's paragraph about it, which only the plain form draws.
  Each field there is a row, `<name>: <what it holds>`, the thing by its name, the words as the player reads them, a length in days, hours or minutes (`rowsaid.ts`, `fieldrow.tsx`; loka-mgcff.19). What no short words say is said by the kind picked (`Kind of action: on a thing in a room`), by how many, or by the parts it has; an empty one says `none`. No row is a name alone. A shut row, in World settings too, says what is typed in its card and refused, `Not saved: “…”`. What was started in it and is still held says `Not in the game yet.` there. A press on the value opens its field under the row, with `Remove <name>` last in that card and nowhere else.
  What reads as sentences already (conditions, steps), what is still held, and the few that are the whole of their page (`FLAT`, `abilitycaptions.ts`: a conversation's answers) stand open. The plain form keeps its blocks.
- **Two clocks.** Where the world's time follows the real clock at a rate of its own, every length of time on these pages says both: `After 1 hour of game time, about 72 seconds of real time.` (owner
  2026-12-25, paraphrased: a status, a spell's wait and a rule's delay say it as a quest's limit does). The time an action takes is not waited for: `It takes 1 hour of game time, which passes at once.`
- **Text keys.** A name, description or part's words that the file gives as a text key show the key's words from
  `text.json` and are written there, a key it lacks as unwritten; while `text.json` cannot be read they show the key and take no
  writing. No page shows the key, `All settings` neither. Things that share a key share its words. A schema note that says no more than its
  field (`The words for its name.`; under `Name`, `The words for its short description.`) is not drawn.
- **A pattern's page** (`patterns.tsx`; loka-mgcff.9). A rule, action, skill, status, spawn, transport, building, liquid or bleed that is a pattern reads as its kind's page does, under a line that says it is one and
  `Made from it`, a line each. A sentence whose values it leaves to what is made from it is not said, and a value it asks for reads `the given <name>`. `Is a pattern` makes one of any of these from
  `＋ Add to it`; on a pattern it is under `Everything else`, where taking it away puts the thing back in the game. Project does not list patterns: one opens from what is made from it.
- **Where each thing lives** ([`home.ts`](../../kernel/ts/play/home.ts)). Each thing has one home, the one place it is changed; anywhere else it is a link.
  The first row that fits decides:

  | The thing | Its home |
  |---|---|
  | Room, person, item | its own page |
  | Conversation, schedule, shop, fight, drops, temper | the person |
  | Exit, and the barrier on it | the room; a barrier on an item, the item |
  | Rule | what its *when* names: a room, a person (who dies, attacks, is asked), an item, a quest, a cutscene, a barrier, a status, a fact; else the home of the action, check or answer it names; else its zone's area; else Project |
  | Rule that came from a behaviour | the behaviour; on the person or item it reads `from <behaviour>` |
  | Action | the room that lists it, or that holds the detail it acts on; else Project (a use names a tag or a liquid, never one item) |
  | Quest | its own page; a line on whoever offers it and in each conversation that starts or ends it |
  | Cutscene | its own page, with a line on what starts it |
  | Spawn (a population) | the room it calls home; the second room has it under `Referred to by` (not one kept in an area's one file) |
  | Service | the person who does it |
  | Transport | the room it boards in; the other end has it under `Referred to by` (as above) |
  | Restock (replenish) | the shop, holder or room it fills |
  | Building | Project; a line on each room it may be built from |
  | Skill, status, bleed, liquid, emote, topic, fact, pool, attribute, behaviour, named condition | Project |
  | Words with a key of their own | the line that shows them |
  | Map places | the Map |
  | Story parts | Project's Story |
  | What is true of the whole game | Project's World settings |

- **Open source** (6.5a). At every width, never only when wide, as
  the changed-on-disk notice's `Open source` already is:
  - The Sheet foot's path is a button named by the path; a press asks the owner's editor to
    open that file (`/open`). A refusal shows under it, politely, until the next press: `Not
    opened: <why>`; success says nothing.
  - Alt-click (Option-click) on a Book line, a fine pointer, Build on or off, opens its source
    once (one `/open` per click), with Sheet foot's refusal line on the strip.

### Writing words in place

- **Edit in place.** A click plays. Outside Build, on a fine pointer, a double-click on a line's
  words (not on a link or card in it, nor inside a text field) opens Build's own field on that line
  (decisions 1 and 5, [builder mode §9](../rnd/in-game-builder-mode-2026-11-19.md); there is one
  prose editor), in its place, nothing reflowing, captioned `Enter saves · Esc cancels` (`Click away to save` where Enter starts a new line); on a coarse pointer (touch) two acts a
  touch target tall, Save and Cancel, stand in that caption's place, and Return still saves a line of one line (owner
  2026-11-25, paraphrased). The field keeps the line's drawn height; the one caption or acts row
  under it is the only thing that moves the content below. Tab from the name of a room, an item or a person writes it and opens the description under it, with what is typed or pasted while the
  name is saved; if the description does not open, that is kept as its draft, listed as not saved, and the cursor goes back to a name that is refused; Esc before it opens cancels it, words and all (loka-mgcff.16, loka-mgcff.24). Enter does as Tab in a name still unwritten, on a new page or an old one;
  in a name that is changed it saves and leaves (loka-mgcff.29). It holds the source words unbound (slots
  and `~` as written; a speaker-joined line only its quoted words). A description or a speech written in a JSON file keeps
  its paragraphs (owner, 2026-12-22, [record](../decisions/owner-decision-build-redesign-answers-2026-12-22.md)): Enter starts
  a new line, leaving the field saves, its breaks are kept but for those at the ends and past one blank line, and it grows
  with its words. A press on any paragraph opens them all in the first one's place; where its line
  cannot be told (the pressed or the first paragraph has another line's words, or the description says one twice) none opens
  there, and the room's, person's or item's `Description` field writes it. Every other line, unless it holds a break already, is one line,
  soft-wrapped: Enter or leaving the field saves, and a pasted break or tab is a space. In both Esc cancels and returns focus
  to the line, unchanged words write nothing, an empty field stays
  open saying `Nothing is written here now.` over `Leave it unwritten` and `Put the words back`
  (the note stands in the caption's place), until words are typed again. While the author server is stopped, the news line and the
  field say so, with the command that starts it (`bin/author.sh` and the world's folder, where the server named one:
  [author preview](cartridge.md#author-preview)) as text to copy, and the field offers `Try again`.
  Where nothing answers at all (the whole of `bin/author.sh` stopped, or a phone that lost its network) they say only that
  the server did not answer, with the same command in case it has stopped.
  What is typed is kept by line until it is saved or cancelled (loka-hcnlh.178): a refused or unsent
  save, a tap on another line, a sheet and a reload (on web, for the browser session) lose none of it,
  and opening the line again shows it. A save, Esc, Cancel, Take theirs, the `Discard` on its row in
  Checks, or the line's own words, typed back or found in the file on the next message from the
  author server, clear it. If the line's words have changed since, opening it asks Changed on disk's
  question. Typed words, a sheet's too, belong to their world (its `cartridge.json` id): a switch
  neither clears them nor shows or writes them in the other world, and opening the world again shows them.
- **What is typed after a press is kept.** A press that makes or opens a new page with a box to write in keeps what is typed or
  pasted from that press on (`build/ahead.ts` `typeNew`; loka-mgcff.29): it goes, in order, into the page's first box, where the
  cursor then is: a room's, person's, item's or quest's name, a rule's text, a cutscene's Page 1, a new line's words. Enter or
  Tab after some words goes on to the page's next line to write in, which opens if it is closed. Where there is none (a rule, a
  quest, a cutscene of one page, the last line of Checks' walk) the words are saved and the cursor leaves the box: what is typed next goes nowhere,
  and never into the box just left. A new thing's page stands until a compile has it, so what the page hears in between never takes the
  cursor out of it, and a line of words stays open while its box has the cursor or words not saved. In a box of paragraphs Enter is a new line and only Tab goes on. Before the first letter
  Enter and Space write nothing; Escape stops it, the words typed so far kept for that box. A press made while the box it left is
  still being written waits for that write. So does everything added to a page with words to write in it, wherever it is added (a step of a rule, a behaviour or
  a quest's ending, a cutscene's page, an answer, a line of a list, a part from `Add to it`): what is typed is for its first box of words, whose
  folds open, and what has none leaves the cursor be (`build/newstep.ts` `setNew`; loka-mgcff.36). A new transport's page opens at its guess instead. Words left by a press elsewhere before their box is
  drawn are put in it once it is, and saved, with no reload before that; the cursor stays where the author went, and neither the words put in nor a page drawn again moves the caret, a number's too, or what is selected (`build/hold.ts` `redrawn`; loka-mgcff.32, .33, .37). A box pressed as its own save is answered is not made anew until the cursor is in it (`build/formwrite.ts` `still`; loka-mgcff.34). If the page is refused, what is typed is still taken until a pause, and the
  words come back, the cursor after them, at the next press of the same button. The same button pressed again before the
  first one's box has its words makes nothing and says so, and what is typed next goes in that box too; a double-tap, nothing
  typed between, says nothing.
- **A press behind a save waits for it.** A button pressed while the box it left is being saved is done after that save
  (`build/roomedit.tsx` `run`; loka-mgcff.29). If the save is refused, or nothing answers, the button is not done, and says so beside
  itself: `What was pressed after it was not done. Press it again.` A second button pressed meanwhile is told to wait. What
  this page wrote since it was drawn counts as the newest version of the file (`build/latest.ts`), so a press before the
  compile is not refused for it. A change from anywhere else (another tab, an editor) is still refused as changed on disk, and
  so is a button that would write back a list drawn before words just typed in it.
- **In-place field** ([builder mode §4](../rnd/in-game-builder-mode-2026-11-19.md);
  the unwritten look is owner ruling 9 in its §10). In Build a line that draws one description
  whole is a button named `<words>, edit` (`Unwritten <field>, edit` when unwritten; either adds
  `, unconfirmed`); a link in it keeps its own press, and Enter or Space on the focused line opens
  it. A **tap** (not a double-click) opens the field on that line, nothing reflowing, with Edit in
  place's caption under it. What it holds, save, Esc, Empty and the 409 notice with its two
  buttons are Edit in place's and Changed on disk's. Unwritten lines never show `~`
  (ruling 9): an unwritten line is a blank ruled line of its own height with its field name
  (`description`) on it; its field opens empty with the hint `Unwritten: <field>`, and leaving it
  empty keeps `~`. A line only a screen reader reads (a live copy) is never a field. A line the
  last compile refused carries Confirming's unconfirmed mark.
- **Confirming.** The new words show at once; nothing marks the line while the compile runs. A
  refused compile marks the line unconfirmed (accessible name adds `unconfirmed`) until a good
  compile.
- **Changed on disk (409).** The field keeps the draft; under it: `Changed on disk since you
  opened it.`, their words, and Keep mine (writes the draft over their line, found again) or Take
  theirs; only Open source when their line is not found exactly once. It opens unasked when a
  pushed change alters the field's line. A typed box on a page of Build's asks the same once it is left
  (`theirs.tsx`), whatever changed its words since it was drawn: another program, or Build open at another address, as on
  a phone. Until it is answered nothing is written and the words stay in the box, over a reload too; the
  box's own last save is not asked about. A cutscene's pages ask it too, each found by its place when its words
  changed. Words such a box could not save, once it is left, are said under it: `Not saved.`, with `Save` and `Discard` (loka-mgcff.32).
  Words refused because their file changed elsewhere ask Keep mine or Take theirs in the box typed in, once the page has
  read that change, never `Save`, which would write over it unasked (loka-mgcff.37). A field open on two pages, a thing's
  own and its Build page, has one draft: each shows it and asks the same.
- **Behind the compile** (a Checks row naming a line this page does not draw, whose words `/open`
  no longer finds, a 404: the page was drawn before the last compile). Under that row, in a row of
  its own (the No-field note's look and timing), read politely: `Changed since the last compile:
  this page is behind the cartridge.` Nothing opens.
- **No field.** A double-click on a line that is not words, or on words two keys draw alike
  (either key's field would write the other's line), opens nothing; a note under it, in a
  row of its own (the lines below move down by its height while it shows and back when it goes,
  with no motion; a note never covers a line, loka-wfrgk.39), until the next click or key, read politely: `A choice's words are edited in the scene card. Alt-click opens the scene.`,
  `The engine writes this line.`, else `Not a line of words. Alt-click opens its source.` While the author
  server has another world open than the page shows (one that does not compile keeps the page before it),
  the note says so, and nothing is read or written.
- **Walk keys** (Build, a hardware keyboard; [builder mode §5](../rnd/in-game-builder-mode-2026-11-19.md)).
  `]` and `[` walk the page's unwritten lines (wrapping), `}` and `{` every line Build draws as a
  field but a choice's label (a person's or item's title is its pencil's); the landed line scrolls into view and
  takes focus, and Enter or Space opens its field. The jump never leaves the page; elsewhere is the
  Checks sheet's still-to-write rows. No key fires in a text field (the say field too) or with a
  modifier.
- **Undo.** No key undoes a write: Build's Undo and Project's `Recent changes` do. Cmd-Z (Ctrl-Z) presses the strip's Undo while it shows (ruling 7); with no Undo
  showing it does nothing. Inside a field it is the field's own undo.
  A typed field left while another typed field saves is written after it; any other press meanwhile is refused and says so
  (loka-mgcff.14). A write of what the file already holds is no write: no Undo, no compile.
  `Recent changes` lists the journal newest first, each row `HH:MM · <name>: <what>` (loka-hcnlh.131, audit
  F11.3): the name of the thing its file defines (else the file's key in words; a row deleted from a list
  file, that row's key in words), then `<fields> changed` for a sheet's write (the fields its ops touch,
  as the journal records them), else `new`, `deleted`, `moved`, `undone`, `changed
  outside` or `changed`. Never a path.
- **Unwritten links.** In Build a link whose words are unwritten draws as an unwritten line
  does (*In-place field*): a blank ruled line with the caption `name`, never `~`, named
  `Unwritten name, open`. It keeps its own press. Out of Build such a link draws the same blank
  captioned line, named `Unwritten name, open`, and still plays: never `~`, never a key (F5.1, ruling 9).
- **Unwritten words.** No Book line ever shows `~` (owner 2026-12-10): wherever the owner's `~`
  stands as a word of its own (a whole line, or a word in one, such as a refusal's cause), the Book's
  line draws a short ruled gap in its place, named `unwritten`, in play and in Build alike.

### A room

- **Title.** In Build a press on a page's own title, the room's or that of a person or an item, writes it in place, in its own lettering; unwritten, it shows
  `Unwritten name`. While a talk waits, the title is its speaker's and takes the talk's own line instead.
- **The ways out** (`ways.tsx`). In Build the
  footer's small map, its drag and its tap unchanged, stands in a cross without its two hairlines: at each
  side the name of the room the exit leads to (two lines at most) over its door by name (`through the oak door`), `a door` for one unnamed, or `one way`, or the bare
  direction, dim and dashed. One side opens at a time, under the cross; a second press or `Close` shuts it,
  and it stays open over the reload its own edit brings. A way says where it leads, through which door, and whether there is a
  way back, and with a door on it, dim, `Go there passes the door, locked or not.` Then `Walk there`, on the Book's page only (the
  player's own move, the footer's: a shut door opens with its key or refuses in the Book's own words, on the page; greyed, `the player does not see this way`, while a way is hidden from them), `Go there` (the player is put in that room with all they hold, a recorded step; where the game refuses
  that, as in a fight, a cutscene or a rest, they stay and the news line says why: `Start again`, in the playtest, is its own press), `Door` and `Lock` (a new closed or locked barrier on both faces,
  under a generated `barrier_N` key; Lock also makes its key, an item `barrier_N_key`, every word unwritten, in whichever of the two rooms the player
  reaches without passing it, since a lock no reachable key opens stops the world; Lock is refused, nothing changed, where that cannot be
  told because the world does not run, and Door and Lock both on a way the game keeps open: a hidden one, or, while the world runs, one a spawn walks or a dive
  goes by, each with that reason beside the button), `One-way` (drops the way back) and `Remove` (both ways); Door and Lock
  are greyed with the reason (`one-way: no way back`) where there is no way back. With a door on it, its name (`The oak door`, or `A door`;
  its barrier's page) and `Remove` stand in place of the four. An empty side offers `New room` (keyed `room_N`, in this room's area, linked both ways, every word unwritten; not toward a cell another room holds on the map), the room the map has on that cell, and a field that finds a room
  by its title or key, five at most, each joined both ways by a press; one whose own side back is taken is
  greyed, with where that side leads. The field has the cursor as the side opens (not on a phone, whose keyboard would cover the cross), and Enter in it does what is offered
  where that is one thing (loka-mgcff.24); Escape shuts the side, as `Close` does, and leaves the focus on it. It names a room as well as finding one, so typing in it holds compiles. While a name no room has stands in the field, `New room “<name>”` is offered in place of `New room`: it makes the room called that, keyed by the name
  or `<key>_2` where that stands, as one Undo, and opens its page. A refusal shows there as in the sheet. A room the last `/story` does not know keeps the
  plain footer.
- **A room's own page** (`room.tsx`, `about.tsx`). Titled by the
  room's title, or its key while that is unwritten (wherever Build names a room; ruling 9), never `~`. From the top: the
  refusal line; its description as the player reads it, whose pencil opens its file's `Name` and `Description` (open while one is unwritten; no pencil for a
  room an area's one file holds; loka-vssri); its ways out, as the cross; who and what starts there, each name a way to its page; what happens here; then
  `＋ Add to it` (`Person`, `Item`, `Add rule`, `Add action`, made there) and `Everything else`, as every page ends; the room the player is in has the latter as `About this room`. It holds: `Area: <area>`, opening the area's page; an `Area` field holding the room's area and
  `Move to area`, a pick by name (`No area` is the root); the fields used rarely (its other descriptions, darkness, sound, tags and the
  like); `All settings`, its `def:` sheet; and the foot, `Referred to by` and `Delete <name>`.
  In Build the room page itself has the last two parts behind its one line (The quiet page). Another room's own page opens from the Map's `Edit`, a list, a search or a link.
- **What happens here** (`homes.tsx`). Every rule, action, spawns,
  restock and transport has one home, the server's answer (`homes` in `/story`, by *Where each thing lives*), and is listed there only. Under
  `Rules and actions here`, a line each: the rules of this room and of its doors, each called by its *when* (`When the player enters The Hall`, `Every hour`; two
  with the same *when* add what each does first), as its own page's title is, and a cutscene with no name by when it plays, a story
  point by the answer that brings it there (`When the player says “Burn it”`); the rules every room of the area runs, dim, `… · in every room of <area>`;
  then `Action:`, `Spawns:`, `Restock:`, `Transport:` and `Detail:` lines. More than five fold under `All N`. A line opens
  the one file its thing is written in; one a behaviour brought is dim and ends `· from <behaviour>`. `Add rule` makes a
  rule that waits for someone to enter this room (an action's own `Add` makes one that waits for that action, but not on
  a pattern or a built-in command) and `Add action` an action here, both in the room's area, unwritten, and
  open it. Any other thing's own page, and a door's, status's or fact's `def:` sheet, lists its own rules the same way
  under `Rules`, and what restocks it: under `Restock` on its own page, as `Restock:` lines there on a sheet. A rule that changes the game and tells the player nothing says so on its sheet, with `Quiet`, which marks it as meant.
- **Ghost lines** (Build only, Build's exception to the
  [room page anatomy](#room-page-anatomy)). Behind the page, each person, item, detail action or way into a dialogue
  that this room holds and the page does not show is one line: `<words> · <reason>`, the reason
  `hidden until …`, `not here now`, `too dark to see` or `here, but not seen` for who is in the
  room as the game stands, or
  `not offered now`. Each is cut to one line, the
  words giving way before the reason; a link in the words shows as its own word. Two or more people who are not here
  are one line, `N people not here now: <names>`, which opens to each one's line (owner, 2026-12-22, paraphrased,
  [record](../decisions/owner-decision-build-redesign-answers-2026-12-22.md); it replaces the 2026-11-23 ruling that
  every ghost line be visible); one alone, and one a condition hides, keeps a line. Unwritten
  words read as the thing's key and field (`npc_1 short`), never `~` (ruling 9). A press on the words
  opens its sheet (its person's, item's or room's, else its definition file's); words with no
  sheet are not pressable and their label does not say edit. A press on the reason opens *Why not*. Ghost lines are
  never in the log or the save, and leaving Build removes them.
- **Why not** (`whynot.tsx`, judged by `kernel/ts/play/now.ts` on the game the page runs, no server). Under the
  ghost's line, on a reason's press; and in every form, `Would it happen now?` under a condition, shut until pressed
  and absent where the playtest does not run that definition yet. It answers whether the **compiled** condition holds
  *now*, its named conditions and patterns filled in: one line for each of its lines, `yes: …`, `no: …`, or `depends on
  who it is about: …` where no target or event is chosen yet, then `Now: …`, what is so, where the line has not
  said it. At the top level each no and what it heads stand first. Only a no that keeps the whole from holding is in the
  danger tone and has a way on: not one in a group that holds without it, nor one under a `not` round a group, where a
  yes would be the wrong way.
  - `Set now` gives the playtest what the line asks, a recorded step as every cheat is, which `Undo step` takes back: a
    fact kept once for the player or the world, a level, an item, a status on the player. `Advance to H:00` for hours,
    `Go there` for a person who is elsewhere. A refusal is said on the refusal line.
  - Where no cheat can: `What sets it`, the fact's Trace; `Open`, the quest's file. Neither: no press (the sky, visits, a
    pool, a door).
  - A person or item on a ghost line first says where it is: `in <room>`, `<name> has it`, `the player has it`, `dead`,
    or `not in the world now`, with `Go there`.
- **Room lines** ([owner, 2026-12-24](../decisions/owner-decision-room-lines-2026-12-24.md)). A line of one's own is a line of the page, with its own pencil, written where it
  stands. One that is not on the page (blank, or its thing gathered now) stands under the sentence that names the thing once that
  sentence's pencil is pressed (*People and things in place*), and reads as Build's other unwritten lines (never `~`). A person
  away from where they start, with no line for this room, has `Add a line for this room` there instead: it adds a blank one, written where
  it then stands. A blank one is not in Checks. The rest of a person who stands on a line is at the end of their own page: a line for each part, then `Add…`.
- **Other descriptions** (loka-hcnlh.184.34). Behind the page. Two or more not in force are one line, `N other descriptions`, which opens to each one's; one alone is
  drawn at once. Each has its words, cut to one line, whose press opens the room's own page; under them its reason, `only when: …` (the
  condition in [the sentence](#the-sentence)'s words), never cut, whose press opens *Why not*; and `Preview as` beside them.
- **Preview as…** A press redraws the room's words with that variant's
  words, writing nothing, and the strip shows a chip, `Previewing: <reason> · Exit`, whose press
  ends it. A same-room act does not end it, nor do the clock's pulses. Any write, a hear (a live
  message), the Build toggle, a tap on a line, a new room, new words in force or a new game end
  it. A tap on a line while Preview as is on only ends it, so the true words show before any field
  opens. It never writes to the save.
- **Day forecast** (`day.tsx`, [`day.ts`](../../kernel/ts/play/day.ts)). One line under what happens here, shut until pressed, in the room the
  player is in: the hours of the next day when something they see or hear changes, headed `If nothing is changed and the player waits here.` Pressing an hour advances the playtest to it. An hour holds who
  comes in and who leaves, and for where (`Tam: leaves for The Mill`; several of a spawn once, with how many), the sky, the room's words when they change, and
  what the player is told; a person's line opens their page. It also says when a door or the season changes, when a sound starts, and who is there but can no longer be seen. With no clock (`time_policy`) an hour is only words. The engine plays the day an hour at a time on a world of its own, so chance falls as it
  would in this playtest, which is not touched. It stops, saying so, at a fight, when the player is taken elsewhere, or when they cannot wait. It is played when opened, and again once the game moves on.
- **An area's page** (`area.tsx`; loka-mgcff.9). Under its name, `area`. A sentence each for its rooms, people, items and quests (`Its rooms are <names>.`), every name a way there; past four, three and
  `<n> more`, which opens the whole list. Then its rules, a line each (one of every room listed once). Its `Add rule` makes a rule that every room of the area runs.

### People and items

Every edit here runs, refuses and answers a pending Delete question as *Edits on a room's page*
(*Sheets, pages and the pane*) says.

- **People and things in place** (`here.tsx`, `one.ts`; loka-mgcff.4). In Build each of the page's people and items sentences that names something the story defines (another player is not) has a
  pencil in the margin, `Edit who is here` or `Edit the items here`. A press opens, under the sentence, what the room says of each thing it
  names (`Words in the room`, written in place: a line written there is that thing's own from then on), and of several, each one's name to press. A thing stands open under the
  sentence that names it, or over `Behind this page` when the page does not name it (just made, or hidden now); a sentence that names one thing opens it at once; a second press or `Close` shuts it. A Checks row of a room line opens the sentence it stands under. One thing is open on the page at a time, a side of the ways out counted, and it stays
  open over the reload its own edit brings. It opens as its own page (*A person's or item's own page*); its name and `Close` stand only where no sentence names it. A thing an area's one file
  holds has no fields here: its name, and `All settings`, which opens that file. While its words are read again it keeps the room it had.
  What a press opens there, or on a person's or item's sheet, is scrolled into view, just far enough to show its end and never so far that what was pressed
  leaves the top (`arrive.ts`, `GROWS`; loka-mgcff.3); a refusal's own place is too (`settle` in refused.tsx; *Edits on a room's page*); a reload scrolls nothing.
- **Add.** Behind the page, `Add a person or item`: `Person`, `Item` and one button per template (abstract
  person or item), named by its key. Each makes a new thing placed in this room, keyed `npc_N`, `item_N` or
  `<template>_N`, every word unwritten, and leaves it open in place. It shuts when nothing of it is left: the make
  refused, cut or never sent (a cut make cannot be told from an unsent one), or a refused place putting it back; a
  refusal shows with Add's choices still there. Once the make answered ok, even with its body lost, it stays; while the world is refused it reads `<key> is not in the game yet: see
  Checks.` A room the author is not standing in has
  no Add: `Go there` first.
- **Name pencil.** In Build a page title that is exactly one person's or item's name, on a page that is not theirs or the room's, is followed by a pencil named `Edit <key>`, which opens its own page. The
  name is the one the page drew those words for (a new thing's unwritten name, a refused compile's
  old words), else the one name whose file words they are; two things drawn in the same words get
  none. A room's own title never takes one, both unwritten included.
- **A person reads as who they are** (`itempage.tsx`, `personsaid.ts`; loka-mgcff.3), as an item does: where they start, then a sentence for each
  part: `They have 1 conversation, 2 things to sell and 3 services.` `They have the behaviour walks out.` (each their file lists, or the pattern they follow where it lists none; its name opens its page, but one two areas each have) `Their day: The Mill from 6:00 and The Loft or The Hall from 20:00.` `They have 5 hit points and can fight: they hit 60% of the time and
  do 1 to 2 damage.` `They are hostile when …`, `They attack when they walk in.`, `They arrest the player and take them to The Cell.` An hour that depends names each room it may send them to, the usual one first. Another name says when: `If it is night, they are called “a hooded man”.`
  A condition is said when it is one line, counted when it is one plain list (`2 things are true`, `one of 3 things is true`), else `a longer condition holds`: a group in a group and a `not` over one have no true count.
  One who can never be fought says so (`They have 20 hit points and cannot be attacked.`), as does one with an attack and no hit points. What other files hold (a shop's
  wares, services, the spawn that brings them) is a value whose press opens that part under `Everything else`; a second press shuts it; their conversations open a page of their own. `＋ Add to it` holds `Conversation` and, for each they lack,
  `Schedule` (one hour, where they start; greyed with no room), `Combat` (hit points) and `Attitude` (the first two greyed for someone who leads a patrol), each opening its part, none for one that extends another; then `Add rule`, and `Shop` where they keep none.
- **A person's parts** (`person.tsx`, `captions.ts`). Every field of theirs that a part holds is named in plain words, on
  their page, their All settings sheet and in every Add. `Combat: 8 hit points, 1 to 3 damage`: hit points, attack, resistances,
  immunities and drops, an Add for each they lack, and `Simulate fights`; in a world with no combat it says to set that up first.
  `Attitude: can be hostile or friendly` (`wary` where neither) is a part of its own; `Coin and pools` names the pools. A hostile person with an attack is given `Words as they attack`, unwritten, in the
  same write, as the compile asks for it; unwritten, it goes with either. `Add case` stands a case to fill in before the last. `Shop` heads each ware `<item>: the player pays 4, gets 1`, and ends with
  what restocks it. `Services` is a line for each, `<name>, for 3 pennies` (at no price `for goods` where goods are handed over, else `free`; `<name>: the price is 1, in pennies`), opening its fields. An open
  part's required numbers stand side by side. *Why not* adds, for one where their schedule sent them, `by their schedule from 6:00`.
- **An item reads as what it is** (`itempage.tsx`, `itemsaid.ts`, the shared parts in `quiet.tsx`; loka-mgcff.2). Its page is its description,
  then a sentence for each thing it is (`Eating it restores 5 MV.` `It weighs 200 g.` `It has the behaviour hums.`, its pattern's too) and where it starts. A key says first what it is the key of, each a way to its page: `It is the key of the oak door and a lid.` (`a door` or `a lid`: one with no name.) Two folds stand at its foot, as on every page of Build, shut until pressed:
  `＋ Add to it` and `Everything else` (a line for each of its parts, `All settings`, Delete). A pencil in the margin, always there and faint, stands beside the words and
  beside the sentences. The words' pencil turns them into the `Name` and `Description` fields, which stand open by themselves while either is unwritten. The sentences'
  pencil marks each value its own file writes; a press on one opens its field below, one at a time. What a parent gives it is said and not marked,
  but for where it starts: a press there gives it a place of its own.
  The page is the same in the pane, open in the room, and at the end of the game's own page of the item while playing, which already says its words and what the player can do.
  A write there reloads the game back to that page, once; `Leave`, a start over or a jump opens on the room.
- **An item's parts** (`item.tsx`, `parts.ts`, `captions.ts`). Every field an item can have is in one part, named in plain words. A
  line stands for each thing the item is, with what counts most: `Equipment: held to fight`, `Weapon: 1 to 3 damage`, `Container: 1 item at most`. The last two,
  `Other text: 4` (its line in the room, the words typed for it, other names: how many are written) and `Weight and tags: 300 g, 2 tags`, are on every item's page, `none` where there is none. A part with nothing to count says which of its fields it has (`Food: statuses it gives`). `＋ Add to it` holds what it is not yet: first what can be added now, then, dim, what waits, with why (`Weapon`: `add Equipment first, worn on “wield”`;
  a module that is off, `Turn on`). A pick writes something that compiles and is fit to play, and opens that part. A new weapon hits a little harder than the player's
  own blow and at least 75% of the time; it and a bandage need the skill most others in the world do, else (a weapon) one an ancestry is born with, else the first; with none, `make a skill first`. A
  food restores 10 `mv` where standing restores it, else gives a status that does no harm, else cures one that does (harm: marked bad; or, unmarked, it frightens, stops the player acting or sensing, or lowers a pool, an attribute or a resistance). A person's new attack hits half the time for 1 to 2. A part with nothing to start from opens for the author to choose, and writes nothing until they do. The lines read the
  item's own file, so one that does not compile yet keeps them. An open part has an Add for each field it lacks, none before the field it goes with (`identified if` needs a bonus, a lid a container).
- **A person's or item's own page** (`thing.tsx`). A sheet titled by the name, else the key (loka-hcnlh.131): the
  same page as in place. Under `Everything else`, a line for each part, one open at a time, kept over a reload. Opened
  at a part, it is scrolled to that part once, and the page behind stands still. An open part shows
  its fields, unfolded but for a list's entries, and `Remove <part>` last where one field makes it. A part its file leaves to a parent says so. Where it starts is a value of its sentence (`Placement`),
  its parent's place when only the parent gives one. A person has a `Room` field; an item
  has `Room`, `Person` and `Item`, which pick the holder's kind, then a field named by that kind.
  The field shows the current holder while its kind is the current one, else empty. It is a long-list pick (*World block*; loka-hcnlh.128) of the keys of that kind this file may name, an item
  never offered as its own holder; there is no Move button: a pick, or an exact key typed and
  left, moves the thing at once, one write one Undo takes back. Emptied and left, the field
  shows the current holder again and writes nothing; a key no definition of that kind holds is
  refused at the field without a write; the sheet stays on the thing after the move. A thing a spawn places says `by its spawns`, with no field; a person, that they have no schedule, with a line to each spawn.
  Room-line words a write sets or changes (a `room_line`, or a `room_line_variants` entry's
  `description`; not a text key, not a bare `~`) that do not link the thing itself (`[words]`, or
  `[words](<its key>)`) are refused without a write, `needs a link to itself: put the words that name
  it in [brackets]` (the compiler would only warn, TOUCH_LINK_MISSING; loka-hcnlh.138).
  One its own file places also offers `Remove placement` (6.3a; removes where it starts). Last under `Everything else`:
  `All settings` (its `def:` sheet) and the Delete foot.

### Conversations

A conversation (`conversation.tsx`, `choices.tsx`) is read and written as a script, on a page of its own, `Talking to <person>` (loka-99hwt), which `N conversations` in the person's sentence opens; `Add conversation` at its end. A line is one dialogue; a conversation
is its opening line and the lines its answers lead to (`kernel/ts/play/script.ts`, over the engine's own order).

- **The list.** One row per conversation, in the order the engine tries them, under `The first that fits is used.` when
  there are more: its first words (at most 60 letters, cut at a word; `unwritten line`), after what opens it when that is
  not a talk (`opens on the word “ale”`, `always opens first`, `nothing opens it`). `N conversations` in the person's sentence counts these.
  One line stands open at a time, kept over a reload; a person's only conversation opens by itself. The conversation of the
  open line shows its other lines set in under the first, each after `after “<the answer that leads to it>”`; a line two
  conversations lead to is drawn under the first.
- **A line open reads as the talk** (`talkpage.tsx`, `talksaid.ts`, the shared parts in `quiet.tsx`; loka-mgcff.5): what they say, then each answer in the player's order (`order`, then
  key). A press on an answer plays it: its reply, set in, and one dim line for what it does, part by part, ending with where it leads (`It can be picked once. What happens: add 1 to
  Reputation. Then back to the answers.`). One is played at a time; `Show every answer` plays them all, `One answer at a time` ends that. A test's failed reply stands under
  `If failed:`, and all an answer does only once its test is passed says so (`If passed, it cannot be picked again.`). Each of the words, and the line for what it does, has its pencil in the margin: words turn into their box; in the line each value opens its field, or the ways it may
  lead, one at a time. Words still unwritten stand as their boxes, their answer played and its values ready to press.
  Where an answer has no link the line says what play does: the talk ends after a quest's answer, a story point, or a line's only answer. A line that extends another keeps its plain form, as its own file has only what it changes.
- **Under what an answer does**, while it is being changed: `＋ Add to it`, the parts the compiler takes for it by name, in the order a page says them (`Only if`, `Only once`, `Test`, `Starts a quest`; a part the compiler
  asks at play is revealed empty, never written, by its pick), and `Everything else`: its place in the list, `Flow` and `Remove answer`, which says why it
  refuses a line's last answer or its riddle's.
- **Under the answers**, `Add answer`, then when the conversation opens (`It opens when the player talks to them, whenever they like.`, `It opens on the word “ale”, only if …`), the quest it settles and that it is a
  riddle, with a pencil; a line only an answer opens says its condition alone. `Everything else` has its name, how it opens and `All settings` (its `def:` sheet, with the foot, which draws every
  field of the line and its answers as a form). One held in an area's file has `All settings` alone, which opens that file.
- **Words** are in the Book's face, in a box as tall as they are. Leaving it saves. Enter starts a new line and a blank
  line parts two paragraphs, kept as typed (owner, 2026-12-22, paraphrased: yes, paragraph breaks), but none at the ends and
  never more than one blank line. An answer's own words are one line: Enter saves them, and a pasted break is a space.
- **Where it leads**: this conversation's other lines by their first words, `A new line`, `Back to the answers` where an answer can
  (the last compiled story says), `The end`, and `Another conversation…`, a search. With a test, `On a failed test, goes
  to` too. The one it has is marked; `Show that line` opens it. `A new line` makes a dialogue of the same speaker and
  roles that only this answer opens (`entry: false`) and leads to it, one Undo, and leaves it open; refused, the line it
  was pressed on stays open. A way the compiler refuses says why and sends nothing.
- **Add answer** writes a least answer under a free key (`answer_N`). In a quest's conversation an answer's key is the
  ending it settles the quest with, so there it is typed (`Ending`): a refused key shows why and stays typed.
  The new answer comes into sight with the cursor in its words; it stands where the game will list it, which is by
  `Place in the list`, then by key.
- **Gate.** Every write is checked against the compiler's dialogue rules first: one that would add a refusal is not sent,
  and says why. A write the rules cannot judge goes to the server. A condition whose module the world has not turned on turns
  it on, in the same Undo.
- **`Conversation`**, under the person's `＋ Add to it`, makes `dialogue_N` spoken by the person and leaves it open there. In a world without
  conversations it also turns them on and says so once, `Turned on conversations for this world.`
- **`Shop`**, there too. A person with none gets one, all of it one Undo: it turns commerce on,
  makes a pool when the world has none a shop can be paid in, once the author has typed its name in `money name` (asked before anything is written: its key is the only name a pool has), and an item when the person holds none, then
  offers that item at 1. What the shop is paid in offers only what its keeper has that does not refill. A person that extends another opens at `Add…` instead (the shop may be the parent's).
- Not here: `Preview as…` on this page, ordering conversations by hand (the owner: not now), a `.scene`'s lines (*Rows*).
- **On the Book's page** ([builder mode §4.6](../rnd/in-game-builder-mode-2026-11-19.md)).
  In Build, a waiting talk on the Book page gains three things; outside Build it draws as without them.
  - **Words.** The talk's prompt and each choice label edit in place, as a description does. A JSON
    label saves through its line (`/line`, then `/edit`); a `.scene` label through one `/restructure`
    reword of its `- ` line (decision 11: `/set` takes no label). A label whose key repeats in the
    scene, or whose source is gone, opens no field; a label changed on disk shows the
    changed-on-disk notice with their words, or `Open source` when the choice is gone.
  - **The icon row.** Under each choice label, inside its card, one row: `✎ words`, `◇ when`,
    `↦ does`, `→ goes`. An icon is lit when the choice has that field, dim when it does not; words
    is always lit. words turns the label into its field in place (the row goes while it is open).
    when, does and goes open that answer on the person's own page. A `.scene` choice has words only.
  - **The card still plays.** A tap on the card plays the choice; the label takes no press of its
    own, and neither an icon nor the open field is the card's press.
  - **The header line.** Under the person's title, while their talk waits: `Offered when: <the
    policy in words, or always> · repeats` with `⚙→`, which opens the line on the person's own page; then
    `＋ Add answer` (JSON: the same; `.scene`: a least choice after the last top-level
    choice's block) and, for a `.scene`, `＋ Add line` (new words after the last line before the
    first choice). A refused add shows its reason.
  - **The reading page stays first.** Nothing here covers or reorders the conversation's lines:
    the header sits between the title and the first line, and the icon row inside its own card.
  - Not here: an authored label key (not `choices.<key>.label`) gets no row; `repeats` is constant.

### Quests, cutscenes, rules and the rest

- **A quest's own page** (`quest.tsx`, `questpage.tsx`, `questsaid.ts`, `questwalk.tsx`, `questjournal.tsx`, `questshown.tsx`; loka-mgcff.6, loka-mgcff.23). Every list, link and
  `New quests` opens it; its plain form is under `All settings`, and one kept in its area's one file has only that. At its head, one line says how
  it stands in the playtest: its state, the time left and, not started, where the person who offers it is, with `Go there`; then a sentence for
  whether it can be taken again, and what the journal calls it while its pencil is open or there is nothing else to say. Then a path, read downwards, as a player lives it: `Begins`, `Goal met`, and each ending and failure
  under its own name. A stop has the journal's words there, as the player reads them, and under them a sentence for what brings the player to it: the offer,
  answers, actions, rules and scenes that start or end it, the goal, the time limit, and its hints. A stop has one pencil: its words open in their box and its sentence to be changed, each value opening its field under it, or
  leads to the thing that brings it. Words two endings or more share stand once, over them all, with a pencil of their own; one such ending alone shows them. An ending's pencil can give it its own. Under the journal's words stand those the rules show the player as it ends that way, changed by the same pencil; with none, the pencil offers
  `Words when it ends this way`: a step that shows unwritten words, right after the one that ends the quest where a single rule does, else in a new rule that answers the ending. A rule `Add ending` or `Add way to fail` makes has that step already. A name they cannot take says why beside its box. Words a rule has from the one it follows are read, with no pencil; so are those of a rule kept in an area's one file, with a person or in a behaviour, under them `These words are in this rule: <rule>.`, a way to it. Where any words stand the pencil offers none. What the quest it extends writes is read there, with no pencil, merged map by map as the compiler does.
  A swap's goal is the swap, and a condition or a walk the goal does not use is said to be unused.
  At its foot: `Walkthrough`, shut until pressed: who or what starts it, what names it `While it runs`, its goal, each ending and failure
  with what brings it, and `What follows`, each line opening its home, the part the playtest stands at marked; past ten
  lines every other part folds to its first. `＋ Add to it`: only what the
  file can take, each starting as one that compiles, and opened under its stop: an offer by the first person on the page's room, else the first its
  file may name; a limit of whole game days, an hour or more of real play where time follows the real clock. Its sentence says a limit in game time and, there, in real time, a hint in real minutes, and that a hint comes after time has run out. A hint only in a world whose time follows the real clock, as the compiler refuses one elsewhere; a line says so. An ending is typed by name, and makes a rule that brings it `Only if the goal of <quest> is met`, read from the quest and never copied (the
  engine refuses one whose goal is not met, with the player's move), when the player enters the page's room (else one of the quest's area; one where no such rule waits yet, while one can be spared: the last is kept for the rule that starts it, or ends it, while it has none),
  and opens it to be changed. A rule that starts it and one that ends or fails it never begin on the same room: the engine
  refuses the move that would do both. With no other room, it says to add one; a patrol, an expedition and a swap end themselves, so have no such Add.
  `Everything else`: the words every ending has, those for one that fails or is given up, words for an ending nothing brings, the rules that answer it, `All settings` and Delete.
  A quest not in the game yet says so, and that what starts and ends it shows once it is. Whoever offers a
  quest has it under `Quests offered`, a room under `Rules and actions here`, and a conversation that starts or ends one
  has `Quest: <name>` on its open line.
- **A cutscene's own page** (`cutscene.tsx`, `cutsaid.ts`, `cutpages.tsx`; loka-mgcff.7). Its title, and its name in Project, is when it plays (`When the player enters <room>`) unless it has a name. First its
  pages, one at a time as the player gets them, each with `Continue`, the last with `Play again`, and a dot for each page, which turns to it; a dream's question has its answers as buttons. Turning them writes nothing, leaves the
  playtest be, and starts again once the page is closed. Their pencil opens them all to be written, one under another, each typed in a box and written on leaving it; while words are still to write, or not saved, they stand open. `Page N` opens what can be done to it: `Add a page after`, `Move up`, `Move down`,
  `Join with the next` (a `.cut`'s) and `Remove`, one that cannot greyed with why; Alt with an arrow moves it. `Add a page` follows the last. The pages are its `.cut`'s, where
  an empty line starts a new page, as a dim line says; or, when its own file has `steps`, the lines among those. With both, which does not compile, a line says so and `Keep the .cut file's`
  drops the `steps`. An act pressed straight from a box waits for its words to be written; while a page's words are unwritten (a refused save), every act is refused, saying so, as is one
  on pages that another editor changed. Unsaved words follow their page as others are written, split or moved (`cutdrafts.tsx`); a page another editor changed asks which words to keep
  (Changed on disk), and words whose page another editor took away are said under the pages, `Not saved: “…”`, with `Discard`. A dream has exactly three, then its question and
  each answer with what they read then. Under the pages, a sentence with its pencil: `It plays once, when <moment>. The player cannot skip it.` (a dream, which they can close, without the last), what follows (`Then <fact> becomes <value> and <point> reaches <ending>.`) and how it is drawn, each value opening its picks or its field.
  `Everything else`: its other fields, what it can still be given, Delete, and a folded `Advanced`: its kind (`Fills the page` or
  `Plays as the game goes on`, as picks: a switch writes the whole new branch), its raw `steps` and, when its sentence does not own all of it, its raw `on`. A Checks row aimed at one of these
  opens them. A pattern (abstract), or one that extends another, is the same page; one with no pages of its own says they are in the cutscene it extends
  and offers no first page, which would replace them all: its raw `steps` under Advanced can. Its sentence is said with what the other wrote, merged map by map as the compiler does;
  until the game holds it, when it plays is said to show once it does. A pattern's sentence says it is one. One kept in its area's one file (`areas/<a>.json`) is still the plain form.
- **When a cutscene plays** (`trigger.tsx`). A value in its page's sentence, by name: `a new game starts`, `the player enters <room>`,
  `the player enters the area <area>`, `<point> reaches <ending>` (where one answer alone brings it there, `the player says “<answer>”`), `the player does <action>`, `<quest> ends as <ending>`, or, a pattern with none, `It does not play yet:
  pick when.` (loka-hcnlh.136, .153). Pressed, it opens its kinds (`They enter a room` offers each room no other cutscene starts on, `They enter an area` each area
  none of whose rooms one starts on), then the room, story point, quest or action as a long-list pick, an area or a bed as picks, and the `Ending` where there is one.
  A quest's is typed and written on leaving the field; a refused one tells why. A switch
  writes the whole new `on`. When it leaves the starter's `<scene>_quest` and nothing else names
  that quest, a dim note reads `<quest> is now unused` (the author may delete it; it is never
  deleted for them), never `~` (ruling 9). A dream (a presentation_only scene on `rest`) reads
  `the player sleeps at <detail> in <room>`; its one kind is `They sleep in a paid bed`, and its value offers
  each bed whose entitlement a service gives, is a true-or-false player fact, is not the dream's
  credit and is no other dream's bed (loka-hcnlh.153). Any other scene that is not modal draws
  its raw `on` under Advanced.
- **Rows** ([scene-structure rulings](../design/scene-structure-rulings.md), [builder mode §4.6, §5](../rnd/in-game-builder-mode-2026-11-19.md)). On a `.scene`'s sheet each line of words is a row. It shows the line's words as written (case and quotes kept), indented by its
  depth. A tap, or Enter on the row, opens its acts beneath it; again closes them. A line still
  unwritten reads `Unwritten` (ruling 9).
- **Acts.** A `.scene` line: `Add after line N` (opens the kinds that line may be followed by),
  `Move up line N`, `Move down line N`, `Remove line N`. An act the shown bytes refuse is greyed with its reason and sends nothing.
  Each act is one `/restructure` and one Undo.
- **A line's value** (loka-hcnlh.142). An open `npc:`, `with:` or `then:` row draws, under its
  acts, one long-list pick (the generic sheet's World block, loka-hcnlh.128) of the keys `/set`
  takes that this file may name ([cartridge, Author preview](cartridge.md#author-preview)). For
  `npc:` and `with:`, people, named and ordered as that pick names and orders a person. For
  `then:`, the dialogues, each named by its story name, else its key, in name order, then `end`
  last. Captioned `Person, line N`, `With, line N`, `Then, line N` (never
  `Next scene`: a `then:` names a dialogue, a nested set's with no scene file, or `end`). Its
  current value is picked as the long-list pick shows the present one. A pick, or an exact key
  typed and left, is one `/set` and one Undo; a refused `/set` shows as other Build refusals. A
  closed row, or a line with no such value, draws none.
- **Keys** (rulings §5). With focus on a row or its acts, never inside an input: Alt-ArrowUp and
  Alt-ArrowDown move the line (or page), Alt-Enter opens Add (pressed again, Add stays open;
  loka-hcnlh.53). After a move the row keeps focus
  and its acts stay open at its new place; an added row takes focus at its `~` field.
- **A selected act.** Where acts are picks (a trigger's kind, value and outcome; an enum's
  values; a link's target; the parts of World settings), the current one is drawn selected and announced as
  selected; the others stay acts.
- **ScenePage.** In Build a `.cut` page is captioned `page P` and edits through the seam's field;
  each line of a many-line page is its own press, as an in-place field's line, and opens and
  saves only that line. The page stays one key: its unconfirmed mark is on every line, and its
  Checks row opens its first line (loka-hcnlh.51).
- A new cutscene from the starter is a `.cut` (one `~` page) beside its `on`/`control` JSON
  (loka-hcnlh.50). Project's New cutscene sends the room the player stands in, so it plays on
  entering that room; with that room taken by another scene, it starts on its own quest
  (loka-hcnlh.136).
- **A rule's own page** (`rulepage.tsx`, `madepage.tsx`; loka-mgcff.8). Its title is when it happens (`When the player enters <room>`), with a pencil of its own; then a path, `Only if` and
  `Then`. At rest a condition reads a line each, a step whose words the player reads as those words, and any other step as a sentence; a person, item, room or quest named there leads to its
  page. A pencil opens the one part it stands at, word by word (*The sentence*); a rule with words to write, or that does nothing yet, has its `Then` open. A sentence under the
  path says how often it happens, where that is said (`It happens only once.`, `It is for every room of <area>.`, `It follows the pattern <name>.`). A rule that follows a pattern says the
  pattern's parts with no pencil, `As in its pattern.` until the game holds it. A rule in its area's one file is still the plain form.
- **A spell's, an action's, a skill's and a status's own page** (`abilitypage.tsx`, `abilitysaid.ts`, `ability.tsx`; loka-mgcff.8). The words the player reads, a line each (as it is done, `When it
  cannot be done:`, `When the test fails:`; what a skill asks), then what it is in sentences whose values open their fields under them, as an item's. A status is a path, `It begins`, `While it
  lasts`, `It ends`, each its words and when that is; one that moves no pool never takes effect, so it has no `While it lasts` and those fields are under `Everything else`. One that follows a pattern says
  so, and `As in its pattern.` for what the game does not hold yet. Under the sentences, the `Rules` that wait for it (What happens here). What teaches a spell or a skill, and what gives or cures a status, is a sentence too, each name a way there; past four, three and `<n> more`,
  which opens the whole list; with none, a line says so and what can. `Learn it in the playtest` and `Apply to player` are recorded steps of the playtest, or a line says the player has it already.
  A skill has no such press: only an answer teaches one. A spell (an action cast by its word) is a kind of its own in Project; its `New spell` takes the word, letters alone, and makes the action
  with the fact that says it is learned. Nothing says a word to the player for a spell not yet learned: the game refuses it as any unknown word.
  The built-in action an action runs is picked from those the game has, and one that needs more than itself (a way to travel's, a service's) is offered no other.
- **A spawn's, a transport's, a building's, a liquid's and a bleed's own page** (`worldpage.tsx`, `worldsaid.ts`; loka-mgcff.9). The words the player reads there (a spawn's are its person's, whose
  page changes them; a building's other descriptions each under `If <condition>:`), then what it is in sentences whose values open their fields under them, as an item's. Each says what the engine
  does: a spawn fills up to its number by day and by night and none leaves at dawn; one with both at 0 comes only by a rule; a free transport names no money, and its page draws no field for who is paid until it has a fare, when only who can be paid is offered, and one paid in another money brings it with them, on its way back too, in the one press; a building's statuses are the one it has
  when raised or mended and the one mending cures. A bleed is a path, `It begins`, `When a hit starts it again`, `While it lasts`, `It ends`, and a sentence says whose hit gives it, each name a way there.
- **A service's, a door's or lid's and a topic's own page** (`servicepage.tsx`, `servicesaid.ts`; loka-mgcff.23). A service's words as it is used, then in sentences whose values open their fields under them:
  who sells it, in the same room, and for how much (a price of none is not said; a price of one has a sentence of its own, as a money is named for many of it); what the player gets, or the step it takes; what they hand over, where that is kept, and what they get for it, at once or after a time (work that hands over no thing says only when it is done); and the fact that says they
  have it, which they can have only once while that is true. That fact, a topic's, and one in any condition or step is said by what it means, where it has a meaning with no key in it; a topic's leads to it on the Facts page, which leaves out a service's own, as the engine writes it. A door says the rooms it stands between, a lid the item it is on, or a line says it is on neither yet; then how it starts, what locks it (with no
  key, nothing does), what the player must meet to open it, and what they call it. A topic says the fact the player knows it by. Each name is a way to its page. A person's services, a way's door, an item's lid and Project lead here.
- **A behaviour's own page** (`behaviourpage.tsx`; loka-mgcff.23). Its head counts the lines still to write, as any page's does. How many rules it has, each then under its own name as a rule's page has one: when it happens, only if, what it does, each its own pencil, and how often. A
  value the holder fills reads `the holder` or `the given <name>`, and so does a whole condition, event, step or list of steps the holder fills (a group whose list they fill is one line, `all of the given <name>`), over which no pick is offered (a condition is still joined, turned round or removed); what each holder is asked for is one sentence. `Edit its rules` adds, names and removes them: a new one says what it still needs, and nothing is written until it is whole. `Who has it` lists each person and item that has it, a way there.
- **A spawn's fields** (`spawn.tsx`, [`spawns.ts`](../../kernel/ts/play/spawns.ts)), each opened by its value in the page's sentences. Each pick offers only what compiles: who has hit points, an attack and is a spawn template placed where a way leads out; a room joined to
  another both ways with no door; a room next to where they come in, each other one saying why not (`Not The Cell: there is a door between.`).
  Picking who brings the rooms along; another room to come in at moves the person too, in one gesture, unless another spawn brings them there.
  A move brings the words a pack or one that flees lacks for its new ways, unwritten, and one with a nest keeps to the rooms on its way there. An item
  picked while it stands in a room is taken from there, made a template in the same gesture (one that anything else names is not offered); the page says so, and when only this spawn uses the one it has.
  Fields that would not compile together are refused with the rule they break (`Alive by day is at most alive by night`). One that extends
  another, names a thing by its full reference or is kept in its area's one file has plain fields.

### Project, Story, Facts and World settings

- **Project** (`contents.tsx`, `namelist.tsx`, `search.tsx`, `things.ts`; loka-mgcff.10). The strip's `Project` opens
  the panel, or closes it when that is the top sheet. At its top stands one search field, `Search names, words and commands`; under it, while nothing is searched
  for, `Story`, `Facts` and `World settings`, each a press to its page, `Lately: ` with the last five things opened, the latest first, then a row for each kind the world has things of, its name
  (`Loading…` until the world is first read; [`kinds.ts`](../../kernel/ts/play/kinds.ts)) and its count, the common ones first, three or more others under one row, `N more kinds`: shut, it fits a screen (loka-mgcff.17).
  At the foot, in sight however long the list, `＋ Add something` and `Recent changes` (the journal): either stands in the place of the kinds, and its press again, or making something, brings them back. What is open is kept over a reload.
  - **A kind** opens to the names of its things in the latest story, in name order, one a line, and shuts the one open before; more than twenty stand by area, those in none last. The list is one stop of Tab: Up and Down go along it. Two of one name have their
    room, speaker or area beside them, else their place among the alike (`(1 of 2)`); a conversation is its first words, a rule its *When*. A press opens the thing's own page,
    else its `def:<file>` sheet; a conversation, its line on its speaker's page. To play from a room is on the Map, on its page and among Search's commands, not here.
  - **New.** Under `＋ Add something` stands `New <kind>` for every kind that can be made. It makes the kind's
    starter under a free key, and turns on the modules it needs; a kind whose key is the author's (text, behaviours, a pool, an attribute: the last two have no other name) has a field for it once its New is pressed, the cursor in it, and Enter or New again makes it; the next New to ask takes an empty one away.
    What a starter guesses stands open to be picked: a new transport opens at where it goes, a new quest at its goal.
    What is made while the world does not compile is listed and has its page like any other (`newborn.ts`). A behaviour is listed before anyone has it.
    A person, item or quest opens its own page, a fact its line on Facts, any other the sheet of the file it wrote (its own, else the one it changed).
  - **Search.** Rows are ranked by [`palette.ts`](../../kernel/ts/play/palette.ts): what is called just that, by name or key, then a name or key that starts with it, one that
    holds it, then a row whose detail does (what it is and where). Things come before the story's beats, then the words the player reads (GET `/find`, asked once per
    typing pause and again when the world changes; at most twenty lines, one with a word that starts so first, each with whose words they are, and words of no kind (`reason.lux`) with the one thing of that key), then Build's commands. A key, a reference or an index file is
    no words, an unwritten line none, a script's direction (`sets: …`) none, and a thing's own name is not listed again as words. What a fact means leads to the fact, which is not listed twice. Each row is the name alone, with a dim word beside it for its kind and
    where it is, never a key. A press opens the thing's page, a fact its line on Facts, a line no thing owns its field among the texts, a beat Story;
    a command runs. Undo is offered only while the strip's shows; a room command with no room selected opens the Map to pick one.
    `Story`, `Facts`, `World settings`, `Map` and `Checks` are found too, each a `Page`; so are the parts of World settings, by name or by what they set, and each mechanic the world lacks (`Shops`, `Not turned on · World settings`): a press opens World settings at that card.
    `Worlds` is one of them, found by `open` and `copy` too, as another world is opened, started or copied there. Each kind Project has a row for is found by that row's name (`Services`, `Project`; `kindlist.ts`):
    a press opens Project with that row open. The row a press leads to comes to the top of what scrolls, however long its list, with the cursor on what it opened (`focus.ts` `arrives`).
    `Clear` empties the field; a refused `/find` says so; nothing found, `Nothing is called “…”.` and New for a room, a person and an item.
  - **Keys.** Cmd-K (Ctrl-K) opens Project with the cursor in the field. In it, Up and Down choose a row (the first at each new search, shown as the
    selected act), Enter opens it, Esc clears the search; anywhere else Esc is that place's.
    What refers to one attribute is not shown: all share one page (the old Find's list went with it).
- **Story** (`story.tsx`, `storytray.tsx`; loka-mgcff.10). A page: each part a heading (`Part 1. <title>`), its beats under it as a path. A beat is its title (`Beat N` with
  none), the names of the things linked to it, each a press to its page, and its state in words: `written`, `N lines to write`, `N things to fix`, `cannot be reached`,
  `linked, but not in the world: …` or `nothing linked yet`.
  - **A pencil** stands at each part and each beat. A part's opens its title with `Rename` (empty removes the title), `Remove` (its beats with it) and, with
    `Add a beat here`, a box for the new beat's number that says what the number does (left empty, the next). A beat's opens its title with `Rename`, `Remove` (no confirm: the Undo chip covers it), `Knowledge`, `Link…` (a fold of `Link <name>`)
    and each thing linked to it, with its own marks and acts: `Go there` (the room a placement edge, `.room` or an item's `.location.room`, joins it to; none, no Go there), `Edit`, `File` (only where Edit is its own
    page: its file's generic sheet), `Trace`, `Consequences` and, for one the Flow draws, `Flow` (the walk centred on it).
  - **The foot** has `＋ Add a beat` (to the last part, by the outline's highest number + 1) and `＋ Add a part` (an untitled part, or with no outline asks /new for the
    starter; hidden while the last compile refused outline.json). `Everything else` holds `Pacing`, the seeds with no payoff and the things not in the story yet, each with its acts once pressed.
  - Each edit is one gesture with one Undo. A typed title is kept as a sheet's typed values are until the story shows it or its Remove is written; removing a part drops every
    part's typed title, as each later part takes the number before its own.
  - **Trace, Consequences, Knowledge and Pacing** (`follow.tsx`) open as sheets of sentences by name: `Set by <name>`, `Nothing reads it.`, `If it fails, leads to <name>`,
    `Part 1`, `120 words`. A name leads to the thing's page.
  - **No story yet.** Until the world is first read the page says `Loading…`, as Facts and Project do; until a story arrives, or while the compile is refused, `No story yet.` (Facts: `No facts yet.`), never a blank page.
    A world read with no parts, whatever quests it has, says that and what to add: `No parts yet. Add a part, …`; over an `outline.json` that cannot be read, only why.
    With a story but no parts it says so over `＋ Add a part`, which writes the first.
- **Facts** (`facts.tsx`; loka-mgcff.10, loka-hcnlh.184.45). A page of its own, from Project: `What the game remembers.`, `Search facts` (by meaning, key words, and the names of what
  sets or reads one), then the facts `About the player` and `About the world`, a sentence each: what it means (its description, else its key in words), what it is before
  anything sets it (`Starts as no.`), `Set by <names>.` and `Read by <names>.`, each name a press to its page, or `Nothing sets it.` and `Nothing reads it.` Three names or more are `N things`, a press
  that names them. Two things of one name are told apart as in Checks. The world settings, a theft, a death and a sale are named where they set or read one. Its pencil opens its fields under it (what it means, its kind of value and what it starts as first, `Version` last), with `Remove this fact`. Taking out a fact, an attribute, a pool or money, and turning `Whose it is`, `One for each person or thing` or `One for each person toward another`, is tried on a copy first: where that would stop a world that runs, it writes nothing and says `Still used by …. Change those first.`, or `Something still needs it.` when the refusal names nothing (loka-mgcff.25). A fact an
  area's one file holds has that file's page instead, and one no file of this world holds has no pencil. `facts:<fact>` stands that one first, open. The foot has `＋ Add a fact`.
- **World settings** (`settings.tsx`, `settingssaid.ts`, `worldcaptions.ts`; loka-mgcff.10). `cartridge.json`'s page: six sections, `Beginning`, `Time`, `Weather and seasons`,
  `Carrying`, `Fights` and `Death`, each a heading with one pencil over sentences of its values (`The player can carry 40 kg.`);
  A seventh, `Ending`, is there once the world has one: the afterword's lines as the player reads them, each with its own pencil, one still to write open in its box. Added here, the ending starts with one such line, and one Undo takes back both (loka-325f8). From then its Add offers `Another afterword line`, unwritten, one Undo each (loka-mgcff.35).
  `Their attributes change how much.` stands where the attributes change that number and only there (carrying, the chance to hit, the damage).
  `Fights` or `Death`, added here, sets up all the engine asks for it, as `Turn on` beside `Fights` on a person's page does: the settings, their lines unwritten, two corpses and the pools. What the world has of them is kept.
  `Fights` and `New spawn` also start the clock (`real_elapsed`, 50 game seconds a second) where the world has none, for no round is due while no time passes. Not where an action has a `duration` or is a wait: the compiler refuses the two together, so in Build `How time passes` is dim beside such an action, `Takes` is dim beside a clock, and a built-in action takes no `wait` there.
  A clock takes the player's `Wait` away ([mechanics](mechanics.md)): where the world has one, `Fights`, its `Turn on` and `New spawn` say `Time then passes by itself, and the player can no longer wait.` before the press.
  A wait after dying needs the clock: `They wake after` is dim with its reason where the world has none, and so is refused what would take the clock from under one (`generic.tsx` `gate`). Added, it starts at three of the world's hours.
  Where what the player leaves behind lasts no longer than that wait, `Death` says it is gone when they wake.
  A value the file does not write is not said, but the one swing a round the engine then gives, which is no press. The pencil opens the section's fields under it. At the foot `＋ Add to it` lists the fields not written yet, and
  `Everything else` is one sentence a row, the values it names pressed to open their card under that row, one card at a time (loka-mgcff.19):
  - **The game.** `It is called <title>.`; `Also set: …` for what no other row says (the opening scene, the chapters), each its own value; `It keeps N facts, N pools, N attributes, N restocks and N ambient lines, and its own words for N lines.` (`no pools` where the file is there and empty; a restock or an ambient line of an area's one file leads to that file),
    only those there are: `N facts` opens the Facts page, any other its entries in the card, each with its fields; `It leaves out <mechanics in words>. Turn one on`, whose card has one press for each mechanic the world lacks, said once and in words, never by its module's key. One it already keeps things of is not left out: `It leaves out <mechanics>, and has not turned on the pools it keeps. Turn one on`.
    First those a kind of this world needs, or the latest compile's `UNDECLARED_CAPABILITY` names; then the rest, in registry order (loka-hcnlh.154, loka-hcnlh.170). Never `dev` (the host's own tooling, loka-hcnlh.65), nor one the kernel has no rules for yet, as it would refuse the whole world.
    A press writes `requires.capabilities` at the module's registry version, one write that one Undo takes back; a write sent from an old read is refused, never overwritten.
  - **The rest.** `Time and weather`, `Stats`, `Combat and death`, `Levels`, `Movement` and `Balance`, a value each; a part's card has its fields.
  - **Worlds**, below. Last, one dim row, `For a programmer: key …, version …, format …, file cartridge.json. Change`: its card has those fields, the mechanics turned on, `text.json`, each area kept in one file, and Delete. Nowhere else does a page of World settings show a key or a file, and nowhere else is a link to an area's one file as a file.
  It draws nothing with nothing to do in it: not the one clock there is, nor the pools the player wakes with once `Death` says both.
  A Checks row's field opens its section, or its part. The first field added to `world` makes it, the last removed takes it away. Every field of
  the settings, of a pool, an attribute, a liquid, a bleed, a transport and a structure has a plain name (`settings.test.ts` walks the schema for one without).
- **Balance**, a value of World settings' `The rest`: `Run`, which asks the watcher's balancing reports; while they run a plain
  line stands in its place. A failure, and a report older than the cartridge in the Book, each
  say so in the danger tone. Then the reports under `Pools`, `Levels` and `Fights` headings,
  each table row one line ([looks](../BOOK-UI-COMPONENTS.md#component-catalogue)); a section
  with nothing to measure says so in one plain line.
- **Worlds** ([`GET /world`](cartridge.md#author-preview)), the last rows but one of World settings: the refusal line; while a switch
  waits, one plain line naming the world opening; then `This is <title>. Open <another> or a sample, or start a blank world, a copy of this one or a copy of another.` The present world is plain, the others are pressed.
  `a sample` opens a card of the `*_sampler` worlds, `a copy of another` one of every world but this. Two worlds of one title have their folder beside it, `The Mill (the_mill_2)`, and only those. Then a field for the new world's name and `New world`; a copy
  takes its name from the same field. The name is the world's title, any words; its folder is made from it
  (`The Salt Road`: `the_salt_road`, `the_salt_road_2` where that stands). `New world` also ends Project's `＋ Add something`, which the search's `New world` opens; there the field stands once it is pressed.

### The map

While Build is on the strip carries `Map` between `Project` and `Checks`; it opens the map, a place (*Page and pane*; [builder mode §4.7](../rnd/in-game-builder-mode-2026-11-19.md)). The map is the builder's drawing of every placed room in the story's
layout, not the player's discovered [Map](#minimap-map-and-presentation-controls), which keeps
its rule against actions.

- **The drawing.** One level at a time, titled `Level N`: each room a box at its cell
  showing its title, or `<key> · unwritten` while the title is unwritten (loka-hcnlh.131, audit
  F3.2, F14.3; never `~`), cut with an ellipsis (no words when the box cannot hold any), each exit between
  two rooms on the level a line from centre to centre under the boxes, the current room ringed
  (told by shape as well as colour, as on Map). It opens on the current room's level, fitted, and
  follows the current room until a level step; Go there makes it follow again, refitted.
- **Controls.** On the title's row: `⌃` `⌄` step up or down a level; they show only
  when the placed rooms span levels, and at the top (bottom) level `⌃` (`⌄`) is disabled. `−` `+`
  zoom about the drawing's centre; `⤢` fits. Each is a touch target named `Level up`, `Level down`,
  `Zoom out`, `Zoom in`, `Fit`, and (audit F3.3) shows that name in dim label type at their
  left when it is held (a hold never presses it), hovered or focused; it clears when the hold
  ends, the pointer leaves or focus leaves; a press's release clears only a name its hold showed. A disabled control shows none. A one-finger drag on empty ground pans, two fingers
  pinch about their midpoint, and on the web the wheel zooms about the cursor. The view never
  leaves the level: at least one cell of it stays on screen.
- **Ground.** The drawing fills the pane, down to the selection's bar. A level opens with its rooms' names readable: fitted
  when that keeps a box at twice its least labelled size or more, else at that size, centred as a level too big to fit is (*Touch*). A box holds its room's whole title on as many lines as it has, and none below zoom 1. When the bar comes or
  goes, or the window grows, the rooms stay where they are, but a selection the bar would cover moves up above it.
- **Touch** (designer ruling, 2026-11-24, after Map's touch-sized dots; the PM may overrule).
  Every room box is a button at least a touch target in both axes: its target is its whole cell,
  centred on its box. The least zoom, `⤢` included, makes a cell a touch target
  wide, so no two targets overlap and fitting never shrinks a box below one. A fit leaves one
  cell round the level's rooms, so while the fit is shown the `＋` handles (*Edits*) are on the
  ground, whichever room has them after it. Nothing on the drawing, a box, line or `＋`, draws over
  the ground's rule (audit F3.1). A level that does not fit at that zoom, that cell
  included, is shown at it, centred on the selected room when it is on the level, else on the
  current room when that room is on the level, else on the level's middle, and the author pans. A press on a room that moves past a
  tap's slop pans and selects nothing.
- **Selection.** A tap selects a room and never plays. A bar under the drawing reads
  `<title> — selected` (the box's words), then `Go there` (the player is put in that room, as from a way out) and
  `Edit` (its own page opens on top). The bar shows without scrolling the sheet. A selected room that is renamed or deleted is no longer selected.
- **Unplaced.** Rooms with no cell are a row under the drawing: `Unplaced (n):`, then one button
  per room, in the box's words; a press selects that room as a tap on its box does.
- **Edits.** After `Edit` the bar carries `Join…` (when the room is on the level
  shown), `Move…` (when it is placed), `Area…`, and `＋ up` `＋ down` for each free side up or
  down. On the drawing a `＋` sits in each free cell north, east, south or west of the selected
  room, else (nothing selected, audit F3.1) of the current room when it is on the level shown; a side is free when the room has no exit that way and no room holds the cell. A tap on
  `＋` grows `room_<n>` there, in the room's area, with the exit and its way back, selects it,
  and opens its `def:` sheet on top with focus in its `name` field (audit F3.4); Back returns to
  the map. A side's `New room` (*The ways out*) opens its new room's `def:` sheet the same way, Back
  returning to the room's page.
  - `Join…` and `Move…` arm the map: the bar's words read `<title> — tap a room to join` or
    `<title> — tap an empty cell`, read politely when they change; its acts are `Cancel` alone and
    the `＋` hide. In Join… a tap on another room writes the exit toward it (the larger offset's
    side, east or west on a tie) and the way back; a tap on the room
    itself writes nothing and Join… stays armed. In Move… a tap on an empty cell writes the room's
    layout row; a tap on a room does nothing. A write ends the mode.
  - An unplaced room picked from its row reads `<title> — tap an empty cell`; a tap on an empty cell
    places it there (on a map with no placed room, every room is laid out, as
    `bin/loka new layout` lays it, the first by key at 0,0,0).
  - `Area…` shows About this room's Area row under the bar's words, then `Cancel`.
  - `Cancel`, Esc or the sheet closing ends a mode, writing nothing. Every act of the bar, `Cancel`
    included, shows without scrolling the sheet.
  - Each gesture is one step on the strip's Undo chip. The chip and the selection outlast the
    reload a structural compile brings. A refusal shows at the sheet's top; a refused undo on
    the strip.
  - A moved room's exits keep their directions: a line runs centre to centre even when the
    layout contradicts its direction ([E3a Exits](../design/editor-map-and-story-rulings.md)),
    so it may slant; a line shows through a box that is not one of its two rooms, but for its name, which it never strikes out.
- **Keys.** While focus is on the ground or a room in it and no mode is
  armed: an arrow selects the nearest room that way on the level shown (from the
  selection, else the current room, else the first), Enter selects, Shift-Enter is `Go there`,
  PageUp and PageDown step a level up or down (none past the last), `+` (`=`) and `-` zoom by one
  step, `0` fits. On a focused room Enter and Space are its press. A key with Cmd, Ctrl or Alt is
  the browser's. A click on the ground focuses it, drawing no ring (the focus rule); Tab draws it.
- Not here: a long-press drag (`Move…` stands in) and the minimap's open gesture.

### Playtest and Flow walk

- **Playtest** (`play.tsx`, `cheats.tsx`). While Build is on, the news line
  begins with the play line, `Playtest · 19:00 on day 2` (`Playtest` in a world with no calendar); a press opens the
  playtest's page, and another shuts it. On a phone it is a touch target tall, so a page there starts that much lower. While a fight is on, `Next round` stands beside the play line and goes on by the time of one round; in a world with no clock (`time_policy`) `No clock` stands there and opens the page, which says that time does not pass by itself, with the way to World settings, and its acts that move time on are greyed. From the top: the refusal line; `It is 19:00 on day 2, dusk.`; `Time stands still here until you move it on.`; `Advance an hour` and `Until <part>`
  for each part of the day the calendar names, to its next start; a field (60 by default) with `minutes to move on` beside it and `Advance`; `Undo step`, which plays
  the game again up to the step before the last, greyed with none. Then sections, each shut until pressed and
  drawn only while open; last, the last compile's timing: `<kind> <compile> + <publish> [+ <load>] = <total> ms`, marked over budget by
  colour and by its spoken name (`Last edit timing, within|over <budget> ms`), none on a Book opened with no compile since.
  With no game or no state yet, the readers show one plain line saying so.
  - **Checkpoints.** A name field and `Save checkpoint`, which saves this play's steps under the name; it is
    greyed until the name is valid and there is a step. An invalid name shows the name rule as a
    plain line under it. While any checkpoint fails, the row ends `N checkpoints fail` (`1 checkpoint fails`).
    One row per saved checkpoint, listed when the section first opens and after a save:
    `Play from <name>`, `Set as start` (selected for the pinned one) and its verdict. Play from replaces this
    play with the checkpoint's steps; a refused read or a file with no steps changes nothing and
    says so on the refusal line. Set as start marks the checkpoint a fresh Book (no steps yet) replays
    once on load; pressing the pinned one unpins it. With none saved, one plain line says how to make one, never a blank.
  - **Edit state.** `Go to room`, `Set a fact`, `Give the player an item` and `Apply a status` each search by name or
    key as it is typed and show up to six matches, or `No match`; a press on one sends it, and Enter the first. A fact then asks for a value
    its type takes: `yes` and `no`, its words, or a whole number. In a world with levelling, a level, an attribute key and
    points, and `Set level`, greyed until filled. Advance and each of these is one recorded step; a refusal says why
    on the refusal line, and an accepted one clears it (never repeating an older stop note).
  - **Game state**: the game as the view shows it now, each a heading over its lines: the room,
    people, held things, pools (`<name> <current>/<maximum> <the band's words>`, `HP 20/20 in good health`), statuses, the clock, a
    pending choice's prompt over its options; then `Search quests and facts`, the quests (`<name>: <state>`, the state as the quest's page says it) and the facts
    (`<what it means, else its key in words>: <value>`, still found by its key; `unset` when it has none; what play set first, a value still at its default dim and marked so), each
    folded past five; a quest opens its file or Flow, a fact what sets and reads it. A
    heading with nothing under it shows `none`, never a bare heading, and what has no words yet reads `Unwritten`.
  - **Last step**: what the last step did. Before the first step one plain line says to take
    one; past 400 steps one plain line says Step is off and to jump to a checkpoint, with no ask.
    Otherwise a heading `Step N` (with the step's command and outcome once told), the time the
    ask took (marked slow past 2 s, never hidden), then three headed lists, each with its count:
    the facts it changed (`<name>: <from> → <to>`, named as in Game state), the quests it changed (`<name>: <state>`, and
    of one that ended the ending's name: `The raider's bounty: failed, done`; a press opens its page), and every rule whose
    trigger matched, those that ran first, folded past five as Game state's lists: named as its page's title names it,
    never by its ref, a button opening that page when the last story names its file, then `Ran.` (`Ran 2 times.`) or, in
    the danger tone, `Not run:` and why in its page's words: `only if` the first condition that did not hold, or how often
    it may (`it happens only once.`). Where one of several ways was wanted, `Not run: its condition does not hold.`; with no
    condition that failed (it waits, say), `Not run.` An empty list shows `none`; the
    quests and rules show `Loading…` until the answer comes, then `none` and `none matched`. It asks once per step; a
    step taken with the Project panel shut still pairs with the state before it. A refused ask says
    why in the danger tone.
- **Flow walk** ([builder mode decision 9 as amended](../rnd/in-game-builder-mode-2026-11-19.md)).
  `flow:<ref>`, one sheet titled `Flow of <name>`. In order: the
  walk's trail, when it has more than one step (its names joined ` › `, under the header); a
  `Filters…` fold (expanded while open), followed while shut by each filter that is on, so a
  filter hiding nodes always shows and one press turns it off; open, every Flow filter as a
  toggle, on marked selected. A filter hides its lane's nodes from every band, never the centre.
  The filters on are kept from walk to walk until the Book reloads. Then `Leads here` (the nodes
  with an edge into the centre), the centre, `Unlocks` (the nodes it leads to); a band with no
  nodes is not drawn. For a fact the bands are its thread, as Trace's: `Set by`, then `Read by`.
  A band's node is its name with its kind dim beside it, never a key, a press re-centres the walk on it, with `Edit` when /story
  named its file. The centre has, for a conversation, its `Answers` in the player's words, each with what it leads to, and `N more with nothing after` (`N with nothing after` when none leads on); it offers `Edit`, each person and item an edge joins it to (opening
  their own sheets) and `Go to <room>` for each room. A press on a node already on the trail
  cuts the trail back to it (never a loop). Re-centring keeps the walk one sheet: the stack
  neither grows nor reorders, and the body starts at its top. Back steps
  back one trail step; on the first it closes it. Beside the page (Page and pane) the walk adds two hops: `2 steps away` above `Leads here`
  (what leads to those nodes) and below `Unlocks` (what those nodes lead to), each node a band
  node, the filters applied; the phone draws none. With no story the sheet says Nothing here.

### The sentence

Every condition, every event a rule waits for and every list of steps is drawn as sentences, on a page and in the plain form alike.
[`say.ts`](../../kernel/ts/play/say.ts) makes them from the patterns in
[`say_words.ts`](../../kernel/ts/play/say_words.ts); `sentence.tsx` draws them and `sentencepick.tsx` changes them. `say.test.ts` walks the schema and fails on a condition, event or step with no pattern, or with a field its pattern does not say.

- **A rule** reads `When`, `Only if`, `Then`, in that order, then `Once`, `Not again for`, `After`.
  `Only if` always stands; with no condition it reads `Always`. A definition that extends another and
  writes no part of its own reads `As in its pattern`.
- **Build's voice** (loka-mgcff.18; `voice.test.ts` reads every page of the sample world for it). A sentence never says its own page's kind or name (`A transport.`, `It is called …`
  only while its pencil is open), a key or `~`. Weight is in kg from 1000 g; a length of time in its largest whole unit, days too; `once` and `twice`; a range of one number is that number; a
  short pool is in capitals (`HP`). A light says how long it burns, a detail is called what the player reads. What begins a sentence has a capital, a value too.
- **Words.** A thing is said by its name; one with no name by its key, spaces for `_`. An open filter reads as
  the widest word (*anyone*, *any room*). A word that can change carries a faint rule and is an inline link; the
  sentence's first other words are its verb.
- **A press** on a word opens its picker under its line, one at a time; a second press shuts it. A pick is one write, and closes it. A field that may stay open offers its widest word too;
  a part the sentence does not say yet is `＋ <part>`. Of parts that exclude each other, writing one takes
  the others away in the same write.
- **The verb's picker** has a search field over groups, each entry as it would read. It offers only what the compiler takes
  in that place (`rules.ts` `offered`; after a wait or `After`, `waits`, with the reason above the list), plus
  the present one. A switch keeps the fields both take; a reference starts at the first the file may name. A
  rule's event that needs a room (`entity_entered_room`, `rested`) starts at the Book's room. The action a rule waits for
  is picked by its name from every area, a built-in command's left out, or is `anything` (loka-mgcff.35).
- **Conditions** join by `and…` and `or…` after the last line. A group reads `one of these:`, `all of these:`, `none of
  these:` or `not all of these:`, its lines set in; one two groups deep shows its first line and `+N more`. `Not` turns a
  line round, `Remove` takes it away, and a group left with one line is that line.
- **Steps** stand in the order they run, each with `Move up`, `Copy` and `Remove` while open; `Add step` asks which first.
  A `narrate` step's words are written under it, in `text.json` when it names a key. A `wait` reads *later, after …* under
  a dashed rule: the steps below it run then.
- **Other unions** (a check, an item's location) keep the plain form's *Picks*; a picked
  branch's fixed field is not drawn again under them (loka-hcnlh.57).
- **List items** (loka-hcnlh.158, audit F4.8). Another list's item is headed by its tag (`type`, `kind`), else its
  name or title, else the definition it names (an offer reads its item's key); only an item with none of these reads
  its place (`0`). A list's add button is `Add <one>`, the list's field made singular by its ending (`Add offer`), so
  a verb field reads as its stem (`modifies` → `Add modify`); a list under an author's key (a map entry, a schedule
  hour) reads `Add item`.
- **Check and failure.** On a scripted action a check and its failure outcome come and go
  together: the write that adds `check` also writes the failure outcome (its words `~`), the one
  that removes `check` removes it; one `/change`, one Undo. An action whose `extends` parent may
  hold either is left as written. A failure outcome added or removed by hand against its check is rewritten silently
  to match, with no reason shown.
- **One definition's fields.** Once an action has `command` or `outcomes`, its `Add…` offers
  only that definition's fields; a new action, with neither, is offered both.

### The plain form

`def:<file>` (`generic.tsx`; [builder mode §6.4](../rnd/in-game-builder-mode-2026-11-19.md)): any source file's fields, drawn from its kind's schema. It stands behind `All settings` on a page of its own, and is all there is for an area kept in one file. A restock, an emote, a pool and an attribute are cards in World settings, and `Text` stands in its `For a programmer` row. Every write runs and refuses
as edits on a room's page do; it is sent with the file as the
sheet read it, so a file changed since is refused, never overwritten.

- **Sheet.** Titled by the name of what the file defines, else the file's key (loka-hcnlh.131;
  its path is among what is rare at its end). Its root
  fields, each a block indented one step deeper than the field holding it. Open blocks and `Add…`
  lists, typed values not yet written and the field with the cursor come back after the reload a
  write causes (on web, for the browser session).
- **A block** shows the field's name, then its value. Every field of every kind has a plain
  name, never its schema's ([builder words](../design/builder-words.md); `captions.test.ts` walks the schemas for one
  without, loka-hcnlh.184.20), and so does each fixed choice, each kind a value can be (`A liquid`, `Empty`) and each amount in a cost or a condition.
  An author's own key stays as they wrote it, but a pool or an attribute reads by the short name the Book prints (`HP`), and typing finds it in capitals or not (loka-mgcff.19). A schema's note in the file's own words is not drawn. A root `name` or `title` field is named
  `Name` (loka-hcnlh.133, audit F4.4). A field that holds fields (an object or a
  list) is folded: its name is a button that opens or closes it, closed at first. A field the
  schema does not require, and every list item, has `Remove`, which deletes it. An optional
  constant (a flag such as `hidden`) is a switch instead: `On` writes it, `Off` deletes it, and
  the one that holds is picked; a required constant shows its value as plain text.
- **Objects.** The fields present in the order an author uses them (loka-hcnlh.133, audit F4.4):
  `name` or `title`, `description`, the other words (`room_line`, `keywords`, `words`,
  `dark_description`, each `*_variants`), the placement (`room`, `location`, `exits`), the rest,
  then the fields `Add…`'s Mechanics may offer, written or not; each group in the file's order. Only a
  definition's own fields move: an author-keyed map's keys (a `resource_starts` named `name`) keep the
  file's order. Then `Add…` while the schema has fields
  the file lacks (loka-hcnlh.157, audit F4.7); it opens or closes one list of their names, a field
  the schema requires named `<name> (required)`. At the root the list has two groups, each under
  its heading and drawn only when it has a name: `Settings`, then `Mechanics`; a nested
  `Add…` lists its fields with no heading. A pick, of either group, closes the list. A name whose first write would be refused before it is sent is greyed and
  disabled, with why (for example a capability `cartridge.json` lacks:
  `needs X in cartridge.json`); turning a capability on is Mechanics', root fields only. A
  pick writes that field's least valid value (a definition's own starter value where it has one);
  a field with none shows empty and is written when it is first entered. A number's least valid value is 0 when its range holds 0, else the bound nearest 0. A map ends with a `Key` field and `Add`, which
  adds an entry under that key; an empty key or one already present adds nothing.
- **Lists.** Each item, with `Remove`, then `Move up` (every item but the first) and `Copy`
  (a duplicate after it); a file that is itself a list has neither, and a shop's offers have no
  `Copy`, as a shop sells a thing once. Last, `Add item` appends a
  least valid item.
- **Picks.** An enum or a boolean is one button per option, a union one button per branch
  (named by its title, a `$ref` by its definition's; else its value of the key that is a distinct
  constant in every branch; else its one required key; else its type, when the branches differ
  only by type; else its own constant; a name two branches share, or none, is `option n`; an
  item's location `in` branches read `In a room`, `Carried by a person`, `Inside an item`, `Copy
  source only`, loka-hcnlh.131, audit F5.4), the
  present one picked (for a union whose branches carry a
  constant `type` or `in`, the branch its value names); a press writes it, and a union then
  shows the picked branch's own fields. A union offers only the branches the compiler takes in the file's kind, plus the one present; a switch is one write that sets the new tag
  and keeps the fields the two branches share. Conditions, events and steps are sentences (*The sentence*), not Picks. A union that only constrains (a missing or second
  subject) draws nothing; the compiler reports it.
- **Paragraphs.** A description's, a speech's and a longer text's box, and any whose words hold a break, keeps them, as a conversation's words do.
- **Typed fields** (a string, a number, a text's words, a definition's key) show the present
  value on a ruled line and write when they lose focus, only when changed; a number field that
  does not read as a number writes nothing and says why (*What a press writes*). One holding `~` opens empty with the hint
  `Unwritten: <field>`, never `~` (ruling 9); typing replaces it, and leaving it empty keeps `~`. Each fits the sheet's width, however deep its block; a name's box grows with its words. A write that goes through shows `Saved` after its block's name for 2 s, across the reload it
  causes; a refused one does not (audit F4.5). Focusing a number field selects its whole value,
  so typing replaces it, unless it holds a draft brought back by a reload (audit F4.6).
- **Mechanics** (root fields only, `Add…`'s second group). The fields that are
  mechanics are never under Settings; they are under Mechanics, except `abstract` (a template's
  mark, a Settings pick). An abstract definition (a template, which the compile never
  validates: cartridge.md `abstract`) of a kind with one shape (an npc, item, room and so on) draws
  the fields it has by its kind's schema, none required, and offers every field of its kind as a
  Settings pick, with no Mechanics group, as its children inherit its fields; Add…'s gate still
  applies to each pick (loka-hcnlh.168). An abstract scene, its kind a union of shapes (modal or
  presentation), still draws the bare sheet: its fields unschemaed and no Add…. First the absent mechanics this cartridge allows for the
  kind, a pick written as a Settings pick; then the absent ones it refuses, greyed, each with why:
  `needs X in cartridge.json` (several joined by ` + `) or `needs another field first`. A greyed
  row whose only lack is capabilities in the registry is pressable: it writes them on in
  `cartridge.json` (`requires.capabilities`, each at its registry version) and then the field,
  one gesture that one Undo takes back and a refusal undoes whole; it asks no confirm and, like a
  pick, closes the list. Its reason
  reads as an action. Any other greyed row is disabled, its reason greyed with it. A turned-on field with no least value shows empty, as an `Add…` pick's
  does, and stays shown through the page's reload after the write (on web, for the browser
  session) until it is written or removed. `Remove` on a mechanic takes only its field off; the
  capability stays on. `Remove` on a field shown empty and never written hides it, writing
  nothing.
- **Combat and Schedule blocks** (root fields only, chosen by the field's registry
  row). On a person's sheet `hp`, `attack` and `daily_schedule`, and on an item's sheet `weapon`,
  are each drawn by a block; every other field is drawn as above.
  - **Combat.** The field's block as above; `hp` has nothing more. Under a present `attack` or
    `weapon`, folded or open, `Simulate fights` asks the fight report: for an attack the person's own
    rows and those of the spawns that make them, for a weapon every target's (the weapon in the player's hand). While it runs,
    `Simulating…` stands in for the button and the last answer is gone. The answer is,
    per target, its name, its verdict, then its no-build table: a header row, then one row per
    level, each row one line of its cells joined by ` · `. Or one line saying why there are
    none: the report's own reason, `It has no attack, or no life at the start, and no spawn makes it.`, `Nobody in this world can be fought.`, or
    the request's error. The answer stays until the next write anywhere; an answer that arrives
    after a newer run or write is dropped. The table never scrolls sideways or clips: a row
    wider than the sheet wraps, so its cells are read in the header's order.
  - **Schedule.** The day's hours in hour order, each one line, folded: `From 13: Low Wardle Green, if warden knows is yes;
    otherwise: The Toll Gate`. Pressed, it opens to its number on a short ruled line with `Remove`, then where it sends
    them: `Goes to` or `Walks to` a room, picked as any room is, or `It depends`, a list of cases, each headed by its room
    and condition, the last a plain room for when none holds (`Otherwise`). The number moves the hour when it
    loses focus, only when changed, to a whole number below the cartridge's hours per day (24
    when it names none) that is not already an hour; it stays open where it went. A refused move shows its reason as any
    refused write does (`an hour is a whole number`, `an hour is below N`, `already N`), writes
    nothing and keeps the typed value, so leaving the field again refuses again. Last,
    `Add hour` writes the first free hour, open, sending the person to the room in their own file;
    with no room there, or every hour taken, it is a disabled greyed row with
    `place the NPC in a room first, or the day is full`. Under it, that they stay where they are between these hours.
- **World block** ([`world_card.ts`](../../kernel/ts/play/world_card.ts)). In
  `resources.json` and `attributes.json`, a root entry's `Add` writes the World card's new entry
  for that key instead of the least value. Elsewhere, a field that names a resource or an
  attribute gets one pick per key of the read root file under its typed field, the present one
  picked; a press writes it. A typed value naming no key is refused without a write
  (`no <kind> <key>`). While that root file is unread the field is free text.
  - **Long-list pick** (loka-hcnlh.66; its keys from
    [`world_card.ts`](../../kernel/ts/play/world_card.ts)). A field naming a room, an
    item, a person or a transport (`pickable` in `world_card.ts`; in a list such as `rooms` or
    `allies`, each item's field) offers the keys the latest good compile holds of that kind that
    this file may name: any room, and no other area's item, person or transport (`reachable`). An exit's `to`
    names a room. With none known (no compile yet) the field
    is free text and refuses nothing. Whatever the count, such a field refuses at the field, never at the
    sheet's top; only its picks differ. Pick order (loka-hcnlh.128): first what the room the
    player stands in holds (a person or item field: its people and items; a room field: that
    room), then the rest by name or title. Each pick is named by the thing's name or the room's
    title, with where it is, or its number, only where another has the same (loka-mgcff.18); a thing
    with no name, or an unwritten title, is named by its key as words. Untouched, the row under the field
    holds the first six picks in that order (the present one, if among them, picked), then `Type a name to find N more.` when there
    are more. From the first keystroke until a write, or until the
    field loses focus holding its present key, the row under the field holds, first, while the
    typed text is not empty and no key or name equals it, the refusal `no <kind> <text>` (`npc` for a
    person); then the matches by key or name, case ignored: those equal to the text,
    then those starting with it, then the others containing it, each group in the list's order,
    at most six; then, when more match, one plain line `Type a name to find N more.`, N the matches not shown. An emptied field matches every key.
  - A match press writes that key at once, one write that one Undo takes back: the field shows
    it and the row goes. Leaving the field writes the key the typed text is, or is the name of; any
    other text sends nothing and stays in the field with its refusal, so leaving again refuses
    again, until the next keystroke or a match press. A match pressed after typing (the press
    that takes the focus from the field) writes only that key: the typed text is not sent
    first, even when it is a key itself (`room_1`, then a press on `room_12`), and no refusal
    for it shows.
  - Focusing a long-list field scrolls it to the top of the body, so on a phone the field, the refusal
    and the first matches sit above the keyboard. Each match is named as above. The
    refusal is read (politely) when the field loses focus holding that text, never per
    keystroke.
  - Open items: nothing marks a picker `stale` while the last compile is refused (its keys are
    the last good compile's). A refusal at a sheet's top scrolls
    away with the body on any long sheet (a sheet-wide question; the long-list pick refuses at
    the field). A typed name two things share, or share but for case, is refused: a pick, or the name with what tells it apart, says which.

### Keys

- **Shortcuts** (`palette.tsx`; [builder mode §5, ruling 7](../rnd/in-game-builder-mode-2026-11-19.md)). Cmd-K (Ctrl-K) puts the cursor in
  Project's search; Cmd-Z presses Undo; Cmd-E (Ctrl-E) opens the source of the top sheet's definition (POST `/open`), and does nothing on a sheet with
  no file. They are Build's only while Build is on; off, the Book's and the browser's.
- Nothing here animates but a sheet coming in; the scroll to a landed line is instant under
  reduced motion.

### What Build reaches

- **Every field of every kind** is reached: on its page, or behind `All settings`. `captions.test.ts` and `ability.test.ts` hold that each has a plain name; `worldpage.test.ts`, `item.test.ts` and `settings.test.ts` that those pages draw or offer all of theirs.
- **Not reached** in Build: named conditions (`conditions/<key>.json`), and `extends` and `with` on a thing that exists already (loka-hcnlh.184.40). Conversations of one person, and
  rules on one event, are tried in the order of their file names: a page shows that order, and only a new name changes it. The content reports of
  [cartridge](cartridge.md) that are not named here (`roam`, `coverage`, the money ledger and the like) are run from the command line; what they find to mend is a sentence each in Checks.
- **Not in the engine**, so no page promises it: a wandering group over more than two rooms; a quest with several goals at once; a spell without an aim at someone who came
  by a spawn; a spell that uses up a thing (loka-kgd.83); a named item moved to a room outside its own rule; a schedule that reads one player; a cutscene that plays twice
  or can be skipped; a history of past steps.

## Future boundaries

Other-player presence requires a real projection and UI scope; no fabricated player rows.
Attack/skill controls wait until GameView offers them; there are no placeholders or invented
character data. Reading-time safety and interruption integration remains
future work under the [reading-time decision](../decisions/owner-decision-reading-time-2026-10-03.md).
A refusal reads as the kernel reports it: preserve genuine errors and meaningful history
rather than hiding errors or clearing same-room history. Whisper waits for loka-x6t.115 ([Word bar](#word-bar)).

## Combat interaction

The installed first-fight interaction follows [Live combat response](#live-combat-response-m6-a).
An NPC a [spell](mechanics.md#spell-effects-toolbox-row-29b) kills gets no "leaves" line in the Book log (Beads `loka-y6yg.44`).
A status-skipped blow tells one Combat line: the status's authored `narration.skipped`, else, proposed for the designer, "<Name> is too <label> to do anything." ("You are ..." for the player; Beads `loka-x6t.30`).

## Shared elapsed status/completion boundary

Game offers typed state updates (confirmed projection and elapsed/catch-up/save status) and
terminal completion of the retained invocation, with identity and settled pre-command view.
Immediate terminal calls are not repeated as completion notifications. Catching up means time
settlement; pending means an unknown save. The Book consumes one subscription per Game with cleanup/lifetime guards. Each confirmed
boundary processes ambient arrivals/departures and new narration once, including consecutive
boundaries in one React batch. Ordinary background updates redraw without a page flip, preserve
same-room detail/scroll and chapter acknowledgment, and clear action-only return routing.
They never fabricate an action result, pickup echo or journal narrated event.

Terminal completion must match the original retained invocation and bounded Button/detail/item
context. Compare with its settled pre-command projection. Synchronous invokes can emit
prerequisite states first; use that confirmed settled observer frame so ambient changes already
shown are not repeated. Consume each terminal result once, without retaining a World or growing
completion ledger. When an open thing matches the pending speaker and that NPC departs, retain
the route as Conversation with speaker-keyed history and the real targetless Leave the
conversation, which returns to World (the speaker is absent); unrelated
vanished things and player movement keep ordinary route removal. No NPC is invented.

The existing save-not-confirmed status reflects unknown save state, independently of a retained
clock attempt. A separate catching-up note describes time settlement. Errors keep the confirmed
view and existing recovery affordance. The Book reports confirmed recovery to the App through
its Shell callback; [App lifecycle](architecture.md#elapsed-session-driver) owns wakeups.

The session snapshots only validated bounded invocation data, including target_ids and input,
so caller mutation cannot change the retained attempt or its completion context. During
catching_up, a different identified intent returns conflict while the original attempt and
status remain retained; a matching retry uses its original identity/context.
A conflict, invalid or unauthorized reply logs one plain sentence, never the reply kind or a
code in brackets; [words](../../mobile/app/book/words.ts) owns the sentences. Pending unknown
save retries keep the existing original-attempt behavior for any subsequent press. A press
refused after a catch-up gets no "what changed" sentence: the catch-up's own lines (rounds, a
death, an expiry) already precede the refused line in order, and the refused line carries its
reason word. A refused line is plain log prose, ink italic, with no tag or chip (no chips in the
game-world pane, owner pick mvlyp3gphp2t, 2026-10-23); its reason word stays in its accessible
name, "<reason>, <sentence>", as [Announcements](#announcements) reads it. Built (loka-x6t.17, #447, owner Q13 option A): a refusal that
carries a `cause` (GameError or an exit's reason, `RefusalCause`) takes the cause's word as its
reason word and the cause's sentence before the code's ([words](../../mobile/app/book/words.ts)
`reason`, `refusedSentence`): a move while sitting reads **not standing**, "You are not
standing.", never "The way north is not standing." or "not now".

A timed hazard (submersion) shows its remaining time from the confirmed projection on every page
it covers; the authority owns the deadline and the presenter keeps no clock and never renews
time. The way out (Up) shows on each of those pages while it is offered, bound to the captured
offer under ordinary freshness; an old view never promises rescue, and expiry redraws the truth.

## Live combat response (M6-A)

An attackable present NPC offers deliberate Attack. An active encounter automatically opens
and foregrounds its own full Book page, like dialogue, including when another ordinary page
or menu was open and when reopening a saved encounter. The page shows
committed combat narration, and renders only currently available Stand and directionless Flee actions as complete typed
invocations. The kernel still permits Look and Scan in a fight; the page offers neither (Look:
owner 2026-11-04; the [hotbar](#combat-hotbar) holds skills and spell words, not Look). The combat restriction is applied after all
ordinary contributions, so no blocked action or alias is exposed by a hidden ordinary page.
Attack initiates combat from the NPC page. During an open encounter it is offered only where the cartridge opts into
[target choice](mechanics.md#target-choice-in-the-same-room-toolbox-row-6a): the combat page then draws one Action card
for each other foe the view offers it on, naming the foe ("Attack the goblin"), after Flee and the bandage and before
the spell lists. Never one for the foe being fought, and a foe that dies or leaves takes its card along. A press keeps
the page, which logs the turn. Two foes of one name read alike (known limit).
Flee lets the engine choose a random currently legal exit; success shows the actual resulting
room. Stand, Flee, a bandage, Attack on another foe and each foe's pick lists appear as a vertical dialogue-style list below the log inside
the same ScrollView; the player's skills and untargeted spell words are the page's one fixed strip, the
[Combat hotbar](#combat-hotbar) (owner 2026-11-05). No unavailable or future skill actions are invented. World time continues
while the combat page is open.

**Rounds.** The page follows its newest line as other growing pages do (Page: it follows the end
while the reader is there; a reader scrolled up to an earlier round stays put until they press), so a round's lines
land in view above the action cards. Each round's lines (one committed receipt: an elapsed round,
or one press's receipt) are one block at the log's line pitch with no gap between lines, and rounds stand apart by one
blank line (one log line height; owner 2026-11-04), as the prompt line parts rounds in a MUD log; no rule glyph, heading
or words mark a round.

Combat takes precedence over ordinary navigation until the encounter closes. **Opening.** The
receipt that opens an encounter (a move's or Sleep's `engage`, Attack, a cast's fight-back)
draws all of its narration in the combat log (and the World log), so the page opens with the engage line as its
first log line, which names the foe ("You attack a boar!" / "A boar attacks you!", loka-kgd.202). The
page title names who opened the fight, in the cartridge's words (`combat.title_you_attack` {target},
`combat.title_attacks_you` {attacker}, each bound to the foe's short name as the engage line binds it; owner 2026-11-02, loka-kgd.204 notes: "title like 'You attack
a boar!' / 'A boar attacks you!'"; loka-kgd.207). It is kept for the encounter, its closed page too, and
reads **Combat** when the opener is unknown (an old save, a fallen pack opener after a reload, a
cartridge without the keys or the foe's name words). Nothing else names the foe above the log: no foe
name, band phrase or target line (owner 2026-11-02, loka-kgd.204); the log opens the page, and each live foe's **Cast a spell on** list ("Cast a spell on the goblin…") comes last among the cards. Your own bleeding and condition lines draw nowhere on the Combat page: they stay
on the status icon row and Character, so a reader never takes your wound for the raider's
(pass-1 C2b, as loka-x6t.15). **Closure.** On
every committed closure (opponent death, player death and inn return, successful Flee, any
other end) the Combat page stays the shown page, as a one-reply conversation does: its log ending with the closing
lines (every line of the closing receipt, whatever its key), no action cards, and one foot Control
[**Back to World**](../BOOK-UI-COMPONENTS.md#component-catalogue), or **Let go** when the
receipt says the player died ([Falling](#effects-sound-and-haptics); owner-approved label 2026-11-02). The status line and its icons are hidden while Let go shows (owner 2026-11-04); after a fight you survived it stays locked as during the fight. The tap is local (no engine verb)
and shows the World page of the room the player is now in (the return room after death, in the
[spirit state](#effects-sound-and-haptics) when the view carries `revival`; the room fled to) through the existing room-change flow. Time runs meanwhile; later ambient and room lines go to
the World log. A new encounter replaces the ended page; nothing is stored, so reopening a save
after a closure shows the World. A pending save keeps the confirmed
encounter and existing retry behavior; a refusal remains visible on the combat page. The UI
never presents an unconfirmed hit, death, escape or encounter end as committed. Results
narrate once through the existing subscription and cartridge text. Combat narration draws on the
combat page and its retained history and also lands in the World room event log, the full record
(owner 2026-10-24), including the engage line, closure, death and Flee; a closure that changes room
leaves the fight's lines (including "You flee north." or "You fall.") in the fight room's log, and the room reached
opens with its own arrival line ("You run in from the south.", "You wake at the inn.") ([line placement](#line-placement)). Routing to the combat page uses
structured committed receipt metadata (an encounter present after the receipt that the settled
pre-command view lacked, or gone after it), never rendered prose; ordinary room events draw
only in the World log even when delivered in the same receipt as combat, except the closing receipt,
whose lines all draw on the ended page too (the arrival room's description after a Flee or inn
return reads there, once). This replaced the earlier
persistent action strip ([owner combat-page decision](../decisions/owner-decision-m6-a-combat-pane-2026-10-04.md));
the [Combat hotbar](#combat-hotbar) (owner 2026-11-05) brings back a strip for skills and spell words only, and the
cards stay in the scroll.

A committed dodge or block reads once from the structured attack result and authored text; a
miss has its own line. During an encounter a held item's legal combat use (a bandage on a bleed)
is one Action card beside Stand, Flee and Look, sending the exact item and current effect; other
item controls stay hidden and Flee is never displaced.

## Letter-bank riddle details

A pending riddle's clue, ordered tiles and answer controls follow the NPC description and
committed detail history. Tile selection is bounded by the projected bank, including repeated
letters, with Backspace, Clear and Submit. The unsent tile buffer is local, never saved.
Submit uses the ordinary Choose button and answer input. Refresh across elapsed-only redraw
requires the same continuation, speaker, choice and bank; a pending retry retains its original
invocation and answer. Wrong and correct narration stays in the bound speaker's detail.
Request committed narration by the sent invocation's command ID even when it has no events;
never borrow the latest unrelated receipt. Cold reopen restores the committed detail line
once, including after a successful answer removes the pending choice. Scene/combat precedence
and typed save-corrupt handling remain in force.

## Conditions details

GameView `conditions` lists every active [status](mechanics.md#status-effects-over-time-toolbox-row-1) on the body with its authored label, end, next tick and per-tick change; `bleeding` keeps its own field and lines. A condition label is authored lowercase, like a position word (`poisoned`, `blessed`); an icon's tooltip and name show it as authored and the Character page capitalises it as it does the position. A condition's line is the label, the time remaining and the signed per-tick amount with its pool key, joined by " · " ("poisoned · 4m remaining · -1 HP each 60s"); a permanent condition has no time part, one without a tick no amount, and the sign is always in the text. A duration or cadence under two minutes shows in seconds ("40s"), under two hours in whole minutes ("60m"), otherwise in whole hours ("12h", "24h"; never "1440m"; pass-1 UN). The bleeding line uses the same durations ("bleeding · 6m remaining · 1 HP each 60s"). The Character page lists each line, its label capitalised, after the bleeding line; the Combat page draws none of them ([combat rule](#live-combat-response-m6-a)). The status icon row shows one round icon per condition and one for bleeding, buffs and debuffs told apart by their look; a tap opens Character; the Character page keeps the full list. Bleeding is an icon, never text on the status line, with the debuff look; its tip is the label and time ("bleeding, 37s remaining"), its name the bleeding line's parts joined by ", " then the polarity and action ("bleeding, 37s remaining, 1 HP each 60s, debuff, opens Character"), and it has no ring until `bleeding` carries a duration (never back-computed). Up to six icons show; seven or more show five and a +N disc, on every width. The row sits below the status line and its experience rule, centred, and takes no height while no icon shows; bleeding first, then debuffs, neutral and buffs, each group in condition order, so the threats stay in view ([rulings](../design/status-line-rulings.md)); a hold (a hover or keyboard focus on web) shows the label and time joined by ", " ("fed, 48m remaining"), and an icon's name adds the polarity and the action ("fed, 48m remaining, buff, opens Character"; no polarity for a neutral condition; the disc's hold shows the hidden labels in row order and its name lists them, "+2 more, fed, refreshed, opens Character"). The row adds no announcement: a new condition is read once by its log narration. An arrival behind the disc gets no pop, an icon revealed from behind it appears without the pop, and an icon pushed behind it leaves without the expiry fade, which marks an ending only. While the status line is locked the icons are named pictures, not buttons, dim like the Contents button (the neutral look). A timed icon wears a countdown ring round its disc: a track and an arc for the share of its duration still to run ([look](../../mobile/app/book/StatusIcon.tsx)), clockwise from 12 o'clock, recomputed from projected time; between updates the arc drains linearly to its new share over the real time since the last update, at most 1 s (display only; presentation keeps no gameplay clock), and jumps without motion on first show and on a refresh; under reduced motion it steps; while locked the ring dims with its icon ([look](../../mobile/app/book/StatusIcon.tsx)) and still drains; at its end only the track shows, and a permanent condition has no ring. Each icon is a drawing of what the status is, keyed by its label, to the frame in StatusIcons' doc comment ([look](../../mobile/app/book/StatusIcon.tsx)); a label with no drawing shows its polarity's fallback ([rulings](../design/status-line-rulings.md#below-the-line-smaller-drawn-loka-x6t134)). The presenter reads projected state and never computes or writes an effect, tick or cure; applied, tick and expired lines come from their receipts' narration and appear once. No new control: a cure is the ordinary Eat of a held item whose `cures` lists the condition.

## Away recap

Built (`mobile/app/book/lines.tsx`, loka-kgd.59); its wording is still open (loka-x6t.14). When GameView carries `recap_after` ([away recap](mechanics.md#away-recap-toolbox-row-w27)), the presenter holds the World-log lines of each elapsed settlement (ambient arrivals and departures and receipt narration, each receipt line on its own) from its first background update until the elapsed status is no longer catching up. If the status is then ready, the held lines are not empty and the settlement spanned at least `recap_after` of logical time, they become the away recap; otherwise (a shorter settlement, or a pending, error, fault or replaced status) they go to the World log in order, as without the field. The recap is one entry in the room event log, written when the settlement settles, after the lines already logged; later lines follow it. It is collapsed to its heading "While you were away", whose accessible name adds ", show" or ", hide"; tapped open, it lists each distinct line once in first-seen order, with " (N times)" after a line seen more than once ("The poison burns in your veins. (11 times)", "Maud leaves. (6 times)"). The status line shows the present state. The entry stays in the log until the room changes; a press while time still catches up ends the settlement's holding, so its lines go to the World log in order before the press's own; a second long absence before any other line adds its lines to the same entry; when the player's room changes, held lines and the entry are dropped with the old room's log. Nothing is stored, so a recap shown before the app closed is gone after a reopen; on a cold reopen with the field authored, catch-up waits until the Book has subscribed, so that absence's settlement gives its recap. Lines routed to a detail, a conversation or the combat log keep those routes. Without `recap_after` (Chapter 1) nothing changes.

## Mechanic renderings

One row per mechanic whose Book rendering is a short rule: worn affects, displayed name, sense cues, Ask about a topic, storylet card and mount.

| Mechanic | Rendering |
|---|---|
| <a id="worn-affects-details"></a>Worn affects | GameView `attributes` carries each attribute's current value, which already includes the [affects](mechanics.md#item-slots-and-affects-toolbox-row-3) of worn items, and `worn`, their nonzero sum (absent at zero); `worn` sums identified items only, so an [unidentified](mechanics.md#unidentified-items-toolbox-row-27) worn item moves the value but adds no note. The Character page's attribute line appends it in parentheses with its sign: "PER 14 (+4 worn)", "STR 8 (-2 worn)"; without `worn` the line is unchanged ("PER 10"). The sign is always in the text. The presenter never adds or computes an affect; Wear and Remove are the ordinary equipment actions, and a second ring is worn on the finger slot like any item. |
| <a id="displayed-name-details"></a>Displayed name | When GameView carries actor_name, the Character page's first line is its authored text, uncapitalised, with no label; it suppresses the empty placeholder. A title or disguise change shows as the new name once its receipt is confirmed; the only log line is the receipt's authored narration. Without actor_name the page is unchanged. |
| <a id="sense-cues-details"></a>Sense cues | GameView `cues` reach the player as log lines ([room page anatomy](#room-page-anatomy), part 5): one plain line per cue, the authored text, then ' from the ' and the direction when it comes from another room, logged once the first time it shows during a room visit, after that update's narration and arrivals, in projected order; a room change starts a new visit. The sense is in the words, never an icon or colour. |
| <a id="fd7-ask-details"></a>Ask about a topic (FD7) | An NPC that the GameView lists an available `ask` on shows, after its other action cards and before services, one card per known topic (GameView `topics`, projected order) labelled "Ask about" and the topic's authored label. Pressing it sends `ask` with that topic; the answer or the person's knows-nothing line joins the page's history as narration, the page stays, no conversation opens. A topic granted by the answer adds its card at once. No known topics, no cards and no note; a hostile, absent or unlisted person shows none, as Talk. ([Ask about a topic](mechanics.md#ask-about-a-topic-toolbox-row-fd7)) |
| <a id="storylet-card-details"></a>Storylet card | Removed: storylets are retired ([storylet deck](mechanics.md#storylet-deck-toolbox-row-fd3)), so there is no storylet card and no pick to show. |
| <a id="mount-details"></a>Mount | Riding shows nowhere but the horse's saddled description variant and the mv fare; a non-road exit while mounted is the ordinary barred exit ("East: not now", no Go). No indicator, icon or status line text. |

## Levelling details

The level-up rush is ruled in [level-rush-rulings](../design/level-rush-rulings.md).

GameView `levelling` carries `{level, experience, from, next, unspent, level_up}` from [experience and levelling](mechanics.md#experience-and-levelling-toolbox-row-4) (`from` the threshold of the current level, `next` absent at the top level; the `gained` line is a Log line like the level-up line), and `attributes` values already include allocated points, so a spent point reads as the attribute itself ("STR 11"), with no separate line. Everything shows on the Character page, except the experience rule: a thin rule under the status row, no number and not read aloud (owner, 2026-10-31). It fills on a gain and falls with no flash on a loss. A level, one or more, runs it to full, holds it gilt, then returns it to the new fraction. Reduced motion cuts its width. A launch's first draw does not animate; returning from a page without the status line runs it from the value last drawn. After the ancestry line: "Level 2", or with unspent points "Level 2, 1 point to spend", "Level 2, 2 points to spend" (plural by count). Last line of the resource block, plain like pennies with no band: "xp  30 / 50" (the next threshold), "xp  120" at the top level. Last block before the foot: one Action card per authored attribute, "Raise STR", "Raise CON" and so on, each sending the one offered `raise_attribute` action with that attribute as its input; the cards show only while the action is offered (a point to spend) and go with the last point, never a disabled card. A Raise follows ordinary freshness, pending-save fencing and receipt replay; a pending save shows as the foot's **save not confirmed** line, so the page adds no note of its own. A level-up is the receipt's authored line once in the log, before a `level_reached` reaction's own line, else at the end of that step's lines, with no banner; the level line, xp line, attribute values and derived lines change together when the receipt is confirmed. The presenter never counts experience, levels or points.

## Lore details

The Journal page says "Nothing written yet." only when it has no quests, no known topics and no [Chronicle](#chronicle-details) day; after its quests, it shows **Lore** (a section title) when GameView `topics` is non-empty: each known topic's authored label, one per line, in projected order, then for each GameView `deduction` its topics' labels joined by " + " and its card. The card is the deduction's offered action when the current place offers it; when the place lists it unavailable, the [unavailable card](#unavailable-actions) with the action's own reason; otherwise the unavailable card with the reason "You can't do that here." Pressing the card performs the scripted action as any place action; the topic it grants then joins the list and the deduction disappears. Badges are topics and are listed with them. Nothing shows when no topic is known. ([Lore codex](mechanics.md#lore-codex-and-deduction-toolbox-row-46); wording proposed, designer to approve: Beads `loka-x6t.14`.)

## Chronicle details

The Journal's last section, **Chronicle**, shown when at least one entry exists ([Chronicle](mechanics.md#chronicle-toolbox-row-fd6)): one block per day in ascending order, headed "Day N" as the Away recap's Tap heading (name adds ", show" or ", hide"); the latest day open, earlier days collapsed; open, each distinct line once in first-seen order with " (N times)" after a repeated line (the recap's grouping), ordinary lines in the ordinary log look, a milestone's line in the page's prose look, one step larger, its accessible name the line followed by ", story point" (a line is a milestone when any of its occurrences that day is one). Lines are the receipts' narration less the engine's routine lines (the keys of
`mobile/packages/game-view/line_words.ts`) and a talk's opening prompt (`dialogue.<npc>.prompt`,
which the conversation page and the room log show; the Chronicle stays as before the narration
batch); the Book adds no words but the heading, the count and the accessible name. Opening the Journal reads the receipts once; the page is not live-updated while open (a press returns to World anyway). A Chronicle day counts as written for "Nothing written yet." ([Lore details](#lore-details)).

## Verbs the Book does not draw

The GameView may offer these; the Book draws no control for them, on any page:

- Say and Shout in single-player ([Word bar](#word-bar); owner, loka-evzt 2026-10-30).
- Close and Lock on doors in single-player (owner 2026-10-30, option C, paraphrased: doors you
  open stay open; Lock will matter later for property in the paid books, perhaps as a
  press-and-hold on the joystick, not built). Open and Unlock stay on the
  [joystick](#minimap-map-and-presentation-controls).
- Where (PM 2026-10-30): the Map rings the current room and a tapped dot names its room.

Any other World-level action (a door verb or an action with no target) with no control fails the
Book harness's stranded-verb check, which lists this section (`UNDRAWN_VERBS`).

## Combat hotbar

The Combat page's one fixed strip (owner 2026-11-05, paraphrased: Inked style, fixed at the page's bottom,
four slots, author order for v1, the list from the last slot, no captions). Its look is the
[Inked icon style guide](../design/icon-style-guide.md); this section is what it holds and does.

**Why a strip here and cards everywhere else.** The [combat-page decision](../decisions/owner-decision-m6-a-combat-pane-2026-10-04.md)
put every action in the scroll because a card carries a target and a reason sentence and belongs beside the line
it answers. A skill or an untargeted spell word has neither: it is the same press every round, and the player's hand
rests on it while the log grows. So the hotbar is fixed under the scroll on the Combat page only; Stand, Flee, a
bandage and each foe's **Cast a spell on…** list stay cards in the scroll ([Live combat response](#live-combat-response-m6-a)),
and no other page gets a strip. The scroll ends above the strip, so its last card and the newest line are never
under it.

**Slots.** Four, left to right, in the GameView's order (the cartridge's authoring order; configurable later,
loka-x6t.111). They fill from the player's offered untargeted scripted actions (the GameView `actions` with no
target that are not the page's own verbs: stand, flee, bandage, cast, look, scan, move), then the untargeted
learned words of `spell_words`, available or [unavailable](#unavailable-actions) alike (a barred skill keeps its
place; a vanished one gives it up). The first three take the first three slots; the fourth is the opener. A slot
with nothing to hold shows the style guide's empty form: not focusable, no name, so the row keeps its positions.
No skill and no word: no strip (the page is as before the hotbar). An aimed spell (cartridge `aimed`) is never a
slot: it stays in its target's **Cast a spell on…** list ([Word bar](#word-bar)).

**The opener.** The fourth slot opens the skill and spell list (loka-x6t.110) over the cards as a
[PickList](../BOOK-UI-COMPONENTS.md): every untargeted skill and spell word, slots included, each in its ActionCard
form (available, or unavailable with its reason sentence), in the same order. It shares the page's one-open-list
state, so opening it closes a foe's list and the reverse; it opens at the scroll's end and the page follows it.
The opener is never barred or cooling; with nothing beyond the three slots it still opens (the list is the
long form of the strip, with the words the strip omits). Escape or a second press closes it.

**A press.** Ready: sends the slot's invocation as its card would (the scripted action; or the GameView's
wordless twin of Cast with that word); the receipt's lines land in the log and the page keeps the strip. Barred:
exposed disabled, still focusable and pressable; the press sends nothing and shows the slot's `reasonSentence`
once, as an unavailable card does. Cooling: barred until the cooldown ends; the engine refuses an early press
(action `cooldown`), and the Book never lets one through to be refused.

**Cooldown timing.** The wedge shows the share of the cooldown already elapsed and reaches full ink at the end;
the presenter keeps no clock and projects from the confirmed view's `time`, as the condition ring does
(ConditionView `ends_at`, `duration`). The GameView gives the same pair on the slot's entry: an AdvertisedAction or
SpellWord refused `cooldown` carries `ends_at` and `duration` (kernel_api 1.159, [protocol](protocol.md#gameview);
the pair is together or absent, and absent when the end would overflow), and CombatView carries the round
`interval`. The wedge's share is `(time - (ends_at - duration)) / duration`, clamped to 0..1. A cooling entry with
no pair (the overflow case) shows the barred form with its reason word. The Book never estimates a cooldown from
the cartridge or from the last press.

**Rounds left (designer, 2026-11-05, loka-x6t.138).** No visible count anywhere: not in the glyph frame (no digit,
[icon style guide](../design/icon-style-guide.md#grid)), no caption or badge under the slot (owner 2026-11-05: no
captions), no count on the opener's list rows. The wedge is the slot's only visible clock, read as the condition
ring is: a share, not a number. The count exists only as the cooling slot's
`accessibilityValue`: `min` 0, `max` `ceil(duration / interval)`, `now` `ceil((ends_at - time) / interval)`, so a
screen reader says the slot's name, its reason word and "n of m". A ready slot, a barred slot and a cooling entry
with no pair carry no value.

**Keyboard and screen reader.** The strip is one group named by its label key (a `LABEL` key, proposed:
`LABEL.hotbar`), after the scroll's last card in the Tab order; slots left to right; empty slots skipped; Enter or
Space presses; the opener's list takes Tab, Shift-Tab, Enter, Space and Escape as a PickList does. Each slot is a
button named by its action's text (the key's words, no caption); a barred or cooling slot adds its reason word
to the name and exposes disabled, as [unavailable actions](#unavailable-actions) do. A cooldown ending is silent (no
announcement; the ink is back); a refused press reads its reason sentence once in the polite region, as cards do.

**Word bar and chips.** No chip row in the game-world pane (owner 2026-10-23); the hotbar is the only in-fight
place a spell word is cast from, and the Skills page's **Spells** section ([Word bar](#word-bar)) is unchanged
outside a fight. Spell words cast from the hotbar follow the Word bar's send rule; their lines land in the Combat log.
loka-x6t.69's engaged-state chips are superseded by the hotbar.

## Word bar

The World page has no Word block (owner, mvl9qy5ut2x2). Saying is never a chip row (owner,
wordbar1 2026-10-23). Single-player draws no say icon and no word field, on any page, even
while the GameView offers `say` or `shout` (owner, loka-evzt 2026-10-30, paraphrased: no
conversation icon until the online Realm). Whisper is hidden on every page until loka-x6t.115
(owner pick mvlrlvappy4w, 2026-10-23).

A spell word is cast from the Skills page. While `cast` is offered, its **Spells** section
(under that section title) lists each learned untargeted spell word of the GameView's
`spell_words` as an [ActionCard](../BOOK-UI-COMPONENTS.md) `word, cast` (`lux, cast`), the
castable ones first, then each refused one in its [unavailable](#unavailable-actions) form; an
unlearned word is never listed; no word, no Spells section. A press sends the GameView's wordless
twin of Cast with that word; an accepted cast turns to World, where its line lands
([Line placement](#line-placement)), as an aimed pick does; a refused press stays on Skills.
An aimed spell (cartridge `aimed`, loka-x6t.109) is never a Spells line: the GameView offers it
on each admitted target's entry (`command: cast`, `target_ids: [target]`) and the Book lists it in
that page's **Cast a spell…** pick list ([World](#world-and-status-entry), owner 2026-10-23).
In a fight the same untargeted words also fill the [Combat hotbar](#combat-hotbar)'s slots and its
opener's list, with the same send; the Skills page's section is unchanged.

The one-word field ([SayField](../../mobile/app/book/SayField.tsx)) is kept, with no opener, for
the Realm's room speech; its rules (sends, the bad-word Note, chips that only fill, closing) are
its doc comment's. Each send is the GameView's wordless twin of its action; a sent word that opens
a conversation turns to it.

An accepted `say`, `whisper` or `shout` whose receipt
carries no narration gets one log line from `words.ts`, the Book's own echo of what was sent:
**You say, "Ware."**, **You whisper to the jailer, "Ware."**, **You shout, "Ware!"** (pass-1 R5; prose form, [Line placement](#line-placement));
a receipt with narration draws that instead. Beyond this echo the Book never writes the typed
word anywhere; only its writer sees it.

## Skill tree details

On the Skills page, skills without a profession draw one line each: the label, then " — learned" with no requirement, or while its projected `qualified` is false " — learned, unqualified. <requirement>" (pass-1 H3). After them, each profession in first-listed order is a SectionTitle, then its listed boxes in GameView order: acquired as body text "Whittling, level 2 — learned" (", level N" only when projected; no requirement: a qualified learned box has nothing left to meet) or, while its projected `qualified` is false, "Whittling, level 2 — learned, unqualified. <requirement>" (pass-1 H3); an NPC's teach card for a learned skill is the GameView's unavailable action and draws as an [unavailable card](#unavailable-actions), never dropped (pass-1 R2); locked as a Note "Carving — locked. <requirement>"; any other unacquired box as a Note "Joinery — not learned. <requirement>" (the same Note). The Book draws only listed skills: a hidden box and an empty profession draw nothing. After the professions comes the [Spells](#word-bar) section, when the Word bar draws one. With no skill, profession or Spells section the page draws one Note, the same line Character draws when nothing is known. It opens from Contents, returns as Journal does and draws no status line; the status icon still opens Character.

A row with a projected `rank` reads "<label> — <rank label>" in place of ", level N". One skill says one line per reply. Taught: its `learned`, else its rank's `reached`, else "You learn X." A rise on a taught skill: its rank's `reached`, else "Your X improves." A rise on an untaught skill: its rank's `reached`, else nothing. A skill first shown untaught says nothing. The sound follows the line.

An NPC's lesson line names the teacher while the skill is open to learn: "Aldous teaches Blade." while its projected `qualified` is true, else "Aldous teaches Blade. <requirement>". A locked skill reads "You cannot learn Blade yet. <requirement>"; a learned one "You know Blade." with no requirement (nothing is left to meet, pass-2), or while unqualified "You know Blade but cannot use it yet. <requirement>"; the reply that taught it adds the narrated event "You learn Blade." in place (loka-x6t.24; second-person prose, never a colon label, loka-lsqi).

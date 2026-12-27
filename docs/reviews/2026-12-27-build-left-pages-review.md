# loka-mgcff.26: Add to it always there, true titles, named doors, one line under an open box, independent review (Build)

- PR #988, branch `builder/left-pages`, reviewed at `baddb005f5a057a6a6fc4a6f7a21aeae328bc599`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (Where the cursor is; One pencil, one place).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

1. A player with no Build sees and hears what they did before. Holds. Nothing outside `author/` loads Build but behind the
   dev-cartridge switch. The preview without `?dev=1`: no Build style, switch or foot, and the Book's ring on every control
   the key came to. The style does stay in the author preview with Build off, as the PR says; the Book draws no text box there.
2. The keyboard's focus is plain, day and night. Holds in Chrome at 1440. Tab was walked over up to 45 stops on each of three
   pages, by day, at 23:00 of the game and in forced colours: each control had a 2 px ring, and each box a 2 px rule in
   the accent, or in forced colours the ring. Its test does not hold it: S1.
3. Build off and on five times leaves one style sheet, never two. Holds.
4. `Add to it / Everything else` stands at the foot of an item, a room and a rule. Holds at 1440 and 390.
5. An event's title is its sentence, with every filter, the same in the list and on the page. Holds for all 30 kinds, but N1.
6. A key names what it opens, and a way its door. Holds; faults planted in each turn their tests red.
7. A new transport compiles with no free ride. Holds: `content_starters_fresh_test.exs`, 23 passed.

## Findings

- **S1 (should-fix)** `mobile/app/tests/build_tab.ts:19`, `mobile/app/author/focus.test.ts:103`: no check sees the one mark an open box has left.
  Cut `CURSOR` (`mobile/app/author/build/fieldstyle.ts:25`) down to `input:focus,textarea:focus{outline-color:transparent;}`:
  a focused box then has neither ring nor accent rule, and both tests stay green (both run). They ask only that the ring is clear.
  One line after `build_tab.ts:19` is enough, tried here: green at the head, red on that fault.
  `assert.notEqual(await p.evaluate(() => getComputedStyle(document.activeElement!).boxShadow), 'none', 'the rule');`
- **N1 (nit)** `kernel/ts/play/say.ts:62`: a pattern whose custom event is a `{param}` is titled `When “…” happens`, where a
  whole `on` that is a param reads `When the given event`.
- **N2 (nit)** `mobile/app/author/focus.test.ts:82`: the comment says the look must not stay over a game Build is not on; it
  does stay in the preview with Build off, as the PR says. The test proves only that it goes when the hooks stop.

S1 is one assertion line, so it needs no fix round ([small should-fixes](../WORKFLOW.md#small-should-fix)).

## Not checked

A real phone, Safari, Firefox; focus at 390; a person met in play and a very long door name at 390, in a browser; the
owner's own world.

Verdict: **APPROVE WITH NOTES**

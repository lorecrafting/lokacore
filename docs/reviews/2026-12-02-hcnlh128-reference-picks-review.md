# Review: reference picks, every DefinitionRef field picks by name, this room first (PR #854, loka-hcnlh.128)

- PR #854, branch `builder/128-reference-picks`. Reviewed at `80b3419de7a8b2818ada33e6b7a472f0d02ab381`.
- Governing:
  - [book-ui.md](../system/book-ui.md) "Person and Item sheets" (~1119) and "World block" with its "Long-list pick" (~1326-1350);
  - builder UX audit (`docs/design/builder-ux-audit-2026-12-02.md`) F6.1, F8.3.
- CI at the head (`gh run list --commit 80b3419de…`): graph-diff, ci and book-e2e all succeeded.
- `/code-review medium`: reported in the PR body, with its fixes.
- Verdict: **CHANGES REQUIRED** (one blocker: an untested core filter; two nits). The three spec departures wait for the designer (below).

## Must be true (written before the diff)

1. Every DefinitionRef field that names a story kind picks from a list: holder person, room or item; offer item; resource; exit `to`.
2. Order: what `known.here()` holds comes first, then the rest by name. A room field puts this room first.
3. A pick writes only a key of the field's kind that the file may name (`reachable`). A typed text that names no key is refused without a write.
4. Mapping `to` to `room` in the shared `PICK_NAMES` changes no `to` field that names another kind, in Build or in the panel.
5. A draft kept across a web reload loses no write and writes no stale text.
6. The import cycle (roomedit -> room -> thing -> world -> form) does not throw at load time.

## Checks run

- 1, 2 and 3 hold.
  - `refs.ts` ranks by `.room`/`.items` edges to the room `here` names, then by name.
  - `thing.tsx:115` takes its keys from `choices(holder, reachable(...))`. This is stricter than the panel's `choices(kind, nodes)` (Entity.tsx:108) and agrees with `area_rules.ex` (only a room crosses an area border).
  - Picks come from `pick.keys` only. A blur writes only when the text is empty, equals a key, or the list is empty (`world.tsx:272`; that last case is the spec's "with none known ... free text").
- 4 holds. In `schemas/source/defs.schema.json` exactly three DefinitionRef properties are named `to`: `Connection.to`, `disposition.arrest.to` and `expedition.route[].to`. All three are rooms.
  - Every other `to` (`ItemLocation` via consume and replenish, `BarrierState`, `Policy`, the emote `to`) is not a DefinitionRef. `pickKind` runs only on DefinitionRef fields (`fields.tsx:214`, `world.tsx:154`).
  - Kernel `story_card.test`/`card.test`: pass.
- 5 holds.
  - `write` drops the draft before it sends. It puts the draft back only when the send fails with a busy note. A reload follows only a compiled write.
  - A restored draft writes on its next blur only when it equals a key.
  - The kind an item picked (`chosen`) is not saved across a reload, so a refused holder draft under a picked kind can go missing. No write is lost, and this predates the slice.
- 6 holds. `inRow` now lives in `build.ts` and roomedit re-exports it (12 importers). world.tsx reads `drafts` only inside functions. `checks.test`, `roomwire.test`, `formkeep.test`: pass. Mobile `tsc`: 0.
- Item as its own holder: the compiler refuses it with `CONTAINMENT_CYCLE` (`cycle?/2`, `lib/loka/content/entities.ex:256`: a one-step self-loop halts true), which Checks names. Author-side, so a nit.

## Tests of the tests

- `bin/mutate_diff.sh origin/main` at the head: 40 mutants, 38 red-narrow, 1 SURVIVED and 1 BASELINE-RED.
  - SURVIVED: `world.tsx:151` (`typeof v === 'string'`). It is red with `bin/mutate.sh` against roomedit, world, generic, refs and dialogue, which backs the PR's claim.
  - BASELINE-RED: `thing.tsx:134` (an unmutated test in its one-hop set already failed in this env; the log names none, likely a browser-harness timeout as seen in the panel tests). The same mutant done by hand is red-narrow.
- Hand mutants against the same five tests:
  - `const now = at` (object holder): red.
  - `choices(holder, known.nodes)` (area filter dropped): **SURVIVED**. See the blocker.
- PR claims rerun:
  - "1 SURVIVED ... rerun ... red-narrow": backed.
  - "`checks.test.ts` ... 2 pass on 80b3419de": backed.
  - The mutate_diff table in the body is from `024046369`, not the head. The head adds rows 34 -> 40, and all of them are red or cleared above.
- Expected answers changed:
  - generic.test `mp` refused: matches the World-block clause.
  - world.test "first six" and phone.ts `Lantern Cellar`: these pin proposals 1 and 2 below, not the current spec.

## Findings

- **blocker**, `mobile/app/author/build/thing.tsx:115`: no test pins the `reachable` filter on holder picks, new in this slice and the only guard behind the brief's "a wrong key can't be committed via a pick". The hand mutant `choices(holder, known.nodes)` stayed green (WORKFLOW: a green suite is a blocker). Scenario: an item in `areas/a`, a person in `areas/b`; the person is offered, a press writes, the compile refuses with `area_crossing`. A tool defect, not an author error. Fix: one test where another area's person is absent from the holder picks.
- nit 1, `mobile/app/author/build/thing.tsx:115`: on the Item kind, the item is offered as its own holder. A press writes the item into itself, and the compile refuses it (`CONTAINMENT_CYCLE`). Fix: drop `key` from `keys` when `holder === 'item'`.
- nit 2, PR body "Runs": the mutate_diff table predates the head by two commits.
- Open items from the handback: the World card has no `refs` fallback, a typed name is refused on blur, and untrimmed text is written only when no keys exist. These are spec territory or author-side, so they are not findings.

## For the designer (flagged, not ruled)

The PR body proposes three book-ui.md changes. This code already ships them, and tests pin them:

1. Show the first six picks before any keystroke. The spec now says no picks until a keystroke (~1340).
2. Name each pick by its name or title, with the key beside it. The spec now says each pick is named by its key.
3. A pick moves the thing at once, and Move is gone (~1119-1126).

book-ui.md must agree before or with the merge (PM).

## Re-check at `17d05c2cc377fa628561eb4db824f8a9d645d3db` (fix round)

- Verdict: **APPROVE**. CI at the head (`gh run list --commit 17d05c2cc…`): ci, book-e2e and graph-diff succeeded.
- Blocker, `thing.tsx:114`: fixed. The new test is `roomedit.test.ts:384` ("an item in areas/a picks no other area's person, and not itself as its holder"). The hand mutant `choices(holder, known.nodes)` turns it red: actual `['cat','goat','hen']`, expected `['cat','hen']`.
- Nit 1, `thing.tsx:115`: fixed. The filter drops `key` when `holder === 'item'`. The hand mutant `(k) => true` turns the same test red (actual `['cup','jar']`). A typed own key is refused at the field, because `keys` no longer holds it.
- Nit 2: fixed. The body's "Runs" line is at 17d05c2cc. It reports 38 red-narrow, 1 SURVIVED (cleared by rerun) and 4 BASELINE-RED (each rerun by hand). I reran two of its claims, the `choices` mutant and the `(k) => true` mutant. Both are backed.
- Designer rules (docs PR #856, `design/128-pick-rules`) agree with the code:
  - Name, then the key beneath in small type, only when the two differ: `world.tsx:243` passes `name(k) === k ? undefined : k` as `act`'s `about`, which `sheet.tsx:84` renders as a `note` beneath the name.
  - A thing with no name, or an unwritten title, is named by its key: `refs.ts:34`.
  - Untouched, the first six show with `+N more`, the present one picked: `matches` with `''` puts every key in tier 1, in list order (`world.tsx:166-177`), and `k === value` marks it selected.
  - Matches go by key or name: `world.tsx:169-174`.
  - There is no Move. A pick or an exact key writes. An emptied field writes `value`, which `write` treats as no change (`world.tsx:198,272`).
  - An item is never its own holder: `thing.tsx:115`.
- Proposals 1-3 from the first round are now in #856. That PR must merge with or before #854 (PM).

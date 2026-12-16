# Review: Starters skip abstract definitions when picking a first NPC, room or item (PR #887, loka-hcnlh.156)

- PR #887, branch `builder/156-abstract-first`, reviewed at `fa534d06995a38f6b8c18b0d35c6b14494e7d6e4`. This is an engine change in `lib/`, so it gets this record (brief).
- Governing: the issue loka-hcnlh.156 ("New dialogues and other starters needing a first npc/room can bind an abstract template, which the compile drops"); [extends.ex:38](https://github.com/lorecrafting/lokacore/blob/fa534d06995a38f6b8c18b0d35c6b14494e7d6e4/lib/loka/content/extends.ex#L38) (an abstract definition is removed before compile); the `Starters` moduledoc ("writes a compiling starter").
- CI at the head (`gh run list --commit fa534d06…`): graph-diff success; ci and book-e2e in progress.
- Merge: `origin/main` (`79555f400`) is an ancestor of the head.
- `/code-review`: not listed in the PR body (nit, not numbered).
- Verdict: changes required (B1). The final verdict is at the end.

## Must be true (from the issue and the moduledoc)

1. Every starter that binds an existing definition (`needs`: npcs, rooms, entry, items) names one that survives `Extends.flatten`, so never an abstract one. This covers the root, `--area`, and area bundles.
2. When the only candidates are abstract, the starter refuses with "no <kind> yet", the same as when there are none.
3. An explicit choice still wins: the cartridge entry, `--from`, and `--extends <parent>`, which must name an abstract parent.
4. A broken JSON file is refused through the existing `{:bad_json, _}` catch, not raised.
5. A test fails when the abstract filter is dropped.

## Checks run

- Focused at the head: the five starter test files (`content_starters_{extends,_,fresh,copy}_test.exs`, `content_explain_followons_test.exs`) are green.
- Probes, written as a throwaway test file and not committed:
  - P2: when the only NPC is abstract, `new dialogues` refuses with `no npcs yet`. Requirement 2 holds.
  - P3: a broken `npcs/zzz.json` gives `… is not valid JSON: fix it first`. Requirement 4 holds. A side effect: an unrelated broken file of the needed kind now blocks the starter, which `rooms/1` (`starters.ex:225`) already did for rooms. Read cost is one decode per file per needed kind per starter, which is negligible. A non-map top level makes `match?` false, so it does not crash.
  - P4: with an abstract `items/aaa.json` and a concrete `lamp`, `new quests q` binds `lamp` and compiles. The fix covers items too.
- `--extends`: `Child.parent` resolves the named key through its own glob (`child.ex:115-125`) and never calls `first/4`, so it is unaffected. The existing test "a child of an abstract NPC…" stays green.
- `held` (`starters.ex:265`): the bundled rooms list may hold abstract rooms. `entry` comes from `Area.first_room`, and that function's bundle branch already skips abstract rooms, so `held` does not let one through on that path.

## Tests of the tests

- M1, the filter dropped (main's line 263): the new test fails (`Assertion with == failed`). The red control claimed in the PR holds.
- M2, the filter kept only for npcs (`kind != "npcs" or concrete?(p)`): all five files stay green (S1).

## Findings

**B1 (blocker): `--area` still binds an abstract room.** `Area.first_room/2` (`lib/loka/content/starters/area.ex:56-58`) returns the first file in `areas/<area>/rooms/*.json` without checking for abstract. Only the bundle branch at `:63` filters. With `--area`, that room becomes `start["entry"]`, and `first(dir, "entry", …)` (`starters.ex:259`) returns it unchecked.
- Scenario: `new areas cave`, then put an abstract `areas/cave/rooms/aaa.json`, then `new npcs bat --area cave`. The starter writes `"room": "aaa"`, and compile fails with `UNRESOLVED_REFERENCE` `mine@0.0.1:room/aaa` at `areas/cave/npcs/bat.room`. The world compiled before the starter ran. The same happens for items, layout and cutscene starters with `--area`.
- Not new: the PR does not touch `area.ex`. It is still inside the issue's "first npc/room" scope, and it contradicts the PR title ("a first NPC or room is never an abstract one").
- A side effect: `Area.pick` (`area.ex:47`) uses `first_room == nil` to refuse "no rooms in areas/<a> yet". An area folder holding only abstract rooms passes that check today.
- Fix: skip abstract files in that branch as well, with a test that goes red without it.

**S1 (should-fix): only the NPC kind is pinned.** M2 survives, although P4 shows that the items path depends on the filter. This is not a blocker: one shared line filters every kind, and a regression that applies it to one kind only is unlikely. A one-line assertion would kill M2: with an abstract `items/aaa.json` and `lamp`, `new quests q` binds `lamp`. The B1 test pins the room side.

Verdict at `fa534d06`: **CHANGES REQUIRED**

## Re-check at `01896b43732e030c9767aa1554c9d2ff02ca7247`

This re-check covers only the fix commit `01896b437`: `area.ex` `first_room/2` and the extended test. `origin/main` is an ancestor of the head. CI at the head (`gh run list --commit 01896b43…`): graph-diff, ci and book-e2e are queued.

- **B1, fixed.**
  - `first_room/2` now keeps only area room files that are not `abstract: true`. When all of them are abstract, it falls back to the bundle, whose branch already skips abstract rooms. When nothing is left it returns nil, so `Area.pick` (`area.ex:47`) refuses "no rooms in areas/<a> yet".
  - The function has two callers, `starters.ex:149` and `area.ex:47`. Both run inside `Starters.write/6`, so a broken room file gets the existing `{:bad_json, _}` refusal.
- **S1, fixed.** I ran the focused starter files (the four `content_starters_*` files plus `content_explain_followons_test.exs`) with `mix test --force`:
  - Baseline: green.
  - The `area.ex` filter replaced by `true`: red at `content_starters_extends_test.exs:154` (bat's room).
  - The `first/4` filter limited to npcs (M2): red at `:151` (the quest binds `lamp`).
  - The red controls the developer claimed are therefore confirmed.
- Nit: `content_starters_extends_test.exs:141`. The test is still named "a dialogue's first NPC is never an abstract one", but it now also pins items and area rooms. The header comment at `:148` names those breaks, so this is wording only.

Verdict at `01896b43`: **APPROVE WITH NOTES**

# loka-mgcff.35: a rule waits for one action picked by its name, and one more afterword line, independent review

- PR #1001, branch `builder/pick-the-action`, reviewed at `c0ab48e7af0b88482e430729e81cf5c52e5a8d7f` (merge base `5b79960c4`).
  The compiler half and the Build half.
- Governing: [Builders' Guide](../BUILDERS-GUIDE.md) ("The end of the story"), [mechanics](../system/mechanics.md) (`UNRESOLVED_REFERENCE` at
  `on.action`), [Book UI](../system/book-ui.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true (written before reading the code)

1. No sound world is refused by the new check. Holds.
2. A rule waiting for a key that can never complete is refused. Holds.
3. The pick offers every action that can complete and no other. **Fails: F1.**
4. One more afterword line is one Undo, whatever the count. Holds.
5. `Add rule` lands in the action's area, waits for it, and Undo removes it whole. Holds.
6. The guide's words are the page's words. Holds.

## Findings

- **F1 (should-fix)** `mobile/app/author/build/world.tsx:230`. `reachable` drops the actions of other areas, but the compiler lets a rule in one
  area wait for an action of another: `area_rules.ex` checks references, and `on.action` is a plain key. The public
  `toolbox_showcase` does it: `areas/fell_road/reactions/flamma_sparks.json` waits for `flamma`, of the area `magic`. In Build, open that
  rule, `Edit when it happens`, press `Flamma`, type `flamma`: the page says "No action is called “flamma”." Choose `anything`, and only Undo
  brings Flamma back. Before this PR the key could be typed. With `known.nodes` in place of `reachable(…)` on that line, Flamma was
  offered in another rule of that area, picked, compiled, and undone. Add one test row: a rule in one area, an action in another.
- **N1 (nit)** `lib/loka/content/reactions.ex:118`. A rule edited by hand to wait for a built-in command's action (`raise_hut`) is told "Nothing defines the
  action 'raise_hut'. Create it or fix the spelling.", though the file is there. No compiler test holds the case. The PR says so.
- **N2 (nit)** `mobile/app/author/build/settings.tsx:143`. Words typed at once after `＋ Another afterword line` are lost; the line stays unwritten. The older
  `The ending` and `Add afterword` lose them too, so it is no regression: a follow-up.

## Looked at hardest

1. **The refusal.** All 113 public cartridges compile. Scratch worlds, all sound and all accepted: a rule pattern with and without a parameter, a
   pattern waiting for no action that exists yet, an action from a pattern, one in a bundle, a behaviour with an action parameter, spells, skill
   actions, area actions, a rule that names none. A broken action file gives only its own error.
2. **The pick**, on `toolbox_showcase`. A root rule is offered all 53 scripted actions and none of the 13 commands. Same names carry
   `(1 of 2)`, `(2 of 2)`. `anything` and a second pick each go back with one Undo, byte for byte.
3. **Afterword lines** from none, one and several, pressed twice fast, one removed from the middle: each Undo takes one line with its text, and
   the folder ends byte-identical.
4. **`Add rule`** on an area's action, a root action and a spell: right folder, right action, cursor in `text`, one Undo, byte-identical.
   Not offered on a command's page. The Add of an item, a room, a quest and a person is in its old order.
5. **The guide**, from a blank world to a closed story and its afterword in the Book: no word differs.

## Run

- `fits`, `rulepage`, `sentence` and `settings` tests: 69 pass. `content_ending_test.exs`: 6 pass.
- Five planted breaks, all red: the refusal off, the command filter off, a pattern's blank picked as a name, `Add rule` on a command, the
  new line written over the first.

## Not checked

A phone; the rule of an action in a one-file area (the PR says it goes to the root); any full suite.

Verdict: **CHANGES REQUIRED** (F1, one line and its test; nothing else needs a fix round)

## Re-check at `d83657e06179a02b462f0ba793bf8796ce1816dc`

- Reviewed: the fix commit `98dfbb79b` and the merge of main. CI when read: `graph-diff` succeeded, `ci` running, `book-e2e` queued.
- **F1: fixed** (`mobile/app/author/build/world.tsx:230`). On `toolbox_showcase`, a rule of `fell_road` was offered Flamma, of `magic`: picked,
  written, compiled, and one Undo gave the folder back byte for byte. The changed test is red with `reachable(…)` put back.
- **The cutscene's `Action` pick had no such gap:** `trigger.tsx:190` reads every area's actions. A scene, and a rule, in one area on another
  area's action both compile.
- **N1: fixed** (`lib/loka/content/reactions.ex:118`). A rule on a built-in command's action is refused in words of its own; a missing one still reads
  "Nothing defines the action". The new test is red with the clause off. All 113 public cartridges compile.
- **N2:** not in this PR; filed as loka-mgcff.36.
- **The merge:** no conflict. It differs from git's own merge in one line, the size comment of `explain.ex` (421), which is the file's length.
- Run: the four Build test files (69 pass), `content_ending_test.exs` (7 pass). Not checked: a phone, any full suite.

Verdict: **APPROVE WITH NOTES** (N2 is a follow-up; nothing is left to fix here)

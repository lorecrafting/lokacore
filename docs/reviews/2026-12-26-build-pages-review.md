# loka-mgcff.23: services, doors, topics and behaviours as pages, and what Checks says to mend, independent review (Build)

- PR #982, branch `builder/final-13-pages`, reviewed at `acb7451c6668e8e0de276412462e1c6d6df0b9a4`, base `8ebc076e4`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (a service's, a door's or lid's and a topic's own page; a behaviour's own page; a quest's own page; Checks; what a press writes); [behaviour parameters](../system/cartridge.md); [builder words](../design/builder-words.md).
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

**Verdict: CHANGES REQUIRED**, for S1 to S4. No blocker: nothing seen loses or overwrites a file.

## Must be true

1. Each sentence on the four pages is what the compiler and the engine do with that file. Holds on the services, barriers, topics and behaviours of the sample worlds, but for S3; **does not hold** for a rule whose part is a parameter: S4.
2. What a page leaves out is still said somewhere on it. **Does not hold**: S3.
3. No press writes what the compiler refuses, and one Undo takes back a gesture. Holds for behaviours: a new rule wrote nothing until it was whole, and one Undo restored the file byte for byte. For a quest's ending see Q1.
4. A quest's words go to the ending they are pressed under, are shown once, and overwrite none. The first and the last hold; **shown once does not**: S1; and words kept elsewhere are neither shown nor pointed to: S2.
5. Checks says only true faults, each leading to its line. Holds over 105 sample worlds; the slowest took under 15 ms.
6. Each page is reached from its thing, Project, search and Checks, and Back returns. Holds.

## Findings

- **S1 (should-fix)** `mobile/app/author/build/questshown.tsx:23` (`rulesOf`): words that a zone rule shows are drawn once per room of the zone.
  The rules are told apart by `written(w.ref).ref`, which is a zone rule's copy, so one file counts as many.
  A zone rule over two rooms that resolves a quest and narrates `text` gives `As it ends, the player reads:` and then `text` twice, both under one React key.
  `wayRows` in `questways.ts` already tells such a rule once, by `written(w.ref).once`.
  With no words, the copies also count as several rules, so the press writes a new rule and not the step the clause promises.
- **S2 (should-fix)** `mobile/app/author/build/questshown.tsx:29`, `:45`, `:63`: words that stand in an area's one file or in a behaviour are not shown, the page does not say where they are, and it offers to write a second set.
  Put a rule in `areas/keep.json` that resolves quest `ring` as `kept` and narrates; open the quest and the pencil of that ending: no words, and `Words when it ends this way`.
  Pressed, it makes a second rule on `quest_resolved ring kept` with a narrate step, so the player reads two texts.
  The PR's known limits say such words "are read there, not changed", and the `ponytail:` note says they are "on its page alone"; nothing on the quest's page tells the author so.
  Least fix: where a way has no file of its own that can be read, say that its words are on its page, a way there, and offer no press.
- **S3 (should-fix, small)** `mobile/app/author/build/servicesaid.ts:18` (`traded`): a service with `ready_after` and no `output` never says its wait.
  The page of `cartridges/build_sampler/services/raise_hut.json` (`ready_after` 7200) does not say that the hut takes two hours, nor is it under `Everything else`.
  The clause asks for "at once or after a time", and the file's own header says a field left out is under `Everything else`.
- **S4 (should-fix, small; no world in the repository does this yet)** `mobile/app/author/build/madepage.tsx:60` (`filled`) with `rulepage.tsx:61` (`holdsThen`): a whole part given by a parameter reads as something untrue.
  In a behaviour's rule, `"when": {"param": "cond"}` reads `Only if` and `Always.`; inside an `any` it reads `or undefined`; `"on": {"param": "ev"}` heads the rule `Undefined.`; `"steps": {"param": "do"}` reads as no steps.
  cartridge.md allows each, and the clause wants `the given <name>`.
- **N1 (nit)** Service page at 390: a long fact's name wraps as a block and pushes its full stop alone to the far right (`After that this is yes:`). At 1440 it is right.
- **N2 (nit)** `mobile/app/author/build/behaviourpage.tsx`, `Edit its rules`: `Add…` with an empty Key does nothing and says nothing.
- **N3 (nit)** The same, a new rule not yet whole reads `Anyone enters any room.` beside `It still needs: When.`.
- **Q1 (question, not this change's code)** `kernel/ts/play/mapedit.ts:261` (`undo`), `mobile/app/author/build/Build.tsx:253` (`putBack`): a new rule is two writes, and its Undo posts one `/undo` for each.
  Once in seven tries, on `The Reeve's letter`, `Undo` of `Words when it ends this way` took back the second only: `reactions/rule_1.json` stayed as a rule on entering the present room, with a `~` narrate, and no Undo was offered. `Recent changes` could still take it back.
  Perhaps the compile after the first undo reloads the page before the second is sent. Not explained; worth an issue of its own.

## Evidence

- Eight planted faults, each red in its own test file: two in `mend.ts`, three in `questshown.tsx`, one each in `servicesaid.ts`, `servicepage.tsx` and `turns.ts`.
- 105 sample worlds compiled and their `Worth a look` lines read: all true.
- S1, S2 and S4 were seen by drawing the page over small worlds made for it; S3 on the sample itself.
- In a browser at 390 and 1440, on a copy of `toolbox_showcase` with a behaviour added: Checks to a service's price and back; a service from the smith; a door from its way; a lid from its item; a topic and a behaviour from Project; three quests; behaviour rules added, removed and undone.
- Not checked: an unnamed room beside a door; a one-sided door in a browser; a press over a parameter that stands for a whole part.

## Re-check, fix round 1

- Reviewed at `955ed780d3214ae0e4d2c18791df8b0cd1776d2c` (delta from `acb7451c6`, five commits). Only the delta; Q1 is on another branch.
- CI at that commit: `ci` and `graph-diff` succeeded, **`book-e2e` failed** ([run](https://github.com/lorecrafting/lokacore/actions/runs/52038449437)): 1 story failed, 272 passed. See R2.

| Finding | Disposition | Proof |
| --- | --- | --- |
| S1 | fixed | Told apart by `once`; its test goes red when the rules are keyed by `ref` again. |
| S2 | fixed, but for R1 | Words in an area's one file, with a person and in a behaviour (also one two people have) are read, with a way to their rule and no press. Red with `whereKept` dropped. |
| S3 | fixed | `Raise a hut` in a browser: `The work is done after 2 hours of game time, about 2 minutes of real time.`, with `2 hours` a value to press. |
| S4 | fixed | A parameter as the whole `when`, `on` or `steps`, in `not`, `all` and `any`, and as one step, is said by its name; no pencil posts anything unasked. Red with the guard off. |
| N1 | fixed | Pictures at 390 and 1440: the full stop follows the long name. Its side effect is R2. |
| N2, N3 | fixed | Their test passes, and goes red with `standsIn` off. |

New, both from the delta:

- **R1 (should-fix)** `mobile/app/author/build/questshown.tsx:35`: a rule in a file of its own at the world's root is taken for one that has none.
  `file.includes('/reactions/')` misses `reactions/<x>.json`, the common place in the sample worlds; `areas/<a>/reactions/<x>.json` is matched. It worked at `acb7451c6`.
  On a copy of `penalty_sampler`: Project, `Quests`, `Find the den`, `Edit "done"`, `Words when it ends this way` writes a new `reactions/rule_1.json`, not a step after `quest.resolve` in `reactions/den_found.json`, the single rule that ends it, as [the quest page's clause](../system/book-ui.md#author-mode-dev-only) asks.
  Type `You found it.` there and go back: the quest reads those words with `These words are in this rule: …`, and `Edit "done"` opens to nothing, so they cannot be changed where they were just added.
  Least fix: `/(^|\/)reactions\//.test(file)`, and a test with a rule at the root.
- **R2 (blocker: a red check)** `mobile/app/stories/QuietParts.stories.tsx:55`: the story expects the element under the point to be the value's button; since N1's change (`quiet.tsx:137`) it is the text inside that button.
  The page is right, as a press on that text reaches the button; the assertion is out of date.
  Least fix: assert that the button `contains` the element at that point, which still fails if a pencil's touch box covers it.

Six planted faults over the delta, each red. Not checked: words with a person or in an area's one file, S4, N2 and N3 in a browser (tests and drawn pages only); `Not`, `and…` and `or…` pressed over a parameter and written to disk; Storybook was read from CI's log, not run, and neither least fix was run.

**Verdict at `955ed780d3214ae0e4d2c18791df8b0cd1776d2c`: CHANGES REQUIRED**, for R1 and R2.

## Re-check, fix round 2

- Reviewed at `ee0904942523498f062e2232b58a2ea4330009ee` (delta from `955ed780d`, three commits). Only the delta.
- CI at that commit: `ci`, `graph-diff` and `book-e2e` ([run](https://github.com/lorecrafting/lokacore/actions/runs/52043734768)) succeeded.

| Finding | Disposition | Proof |
| --- | --- | --- |
| R1 | fixed | In a browser on a copy of `penalty_sampler`: with the ending's rule at the root, and in an area's folder, the words are a step after `quest.resolve` in that rule and no rule is made. In an area's one file they are a new rule and that file is untouched, as the clause asks. In all three the quest page reads the words and `Edit "done"` opens on them. Red with the old match back. |
| R2 | fixed | The story asks for the button around the element at the point, on a value its pencil's box can reach; `book-e2e` is green. |
| A condition that is a parameter | holds, but for R3 | In a browser, on disk: `Not`, `and…`, `or…` and `Remove` over a list the holder gives in an `all` and in an `any`, and `Not`, then `and…`, then `Remove` over a whole condition. Each write but `Remove` keeps the `{param}`, each compiled, and one Undo took each back. |
| Ordinary conditions | unchanged | The four presses in a browser; and old and new `say.ts` give the same lines, joins, turns and removals for all 1490 nodes with an `op` in the sample worlds. |

New, from the delta, a follow-up and no reason to hold the merge:

- **R3 (should-fix, small)** `kernel/ts/play/say.ts:123`: at rest, a behaviour's page does not say a group whose list the holder fills.
  `"when": {"op": "all", "items": {"param": "conds"}}` reads `Only if` and `Always.`, which is untrue; an `any` reads `One of these:.`. The [clause](../system/book-ui.md#author-mode-dev-only) this change adds wants `all of the given conds`, which only the open pencil shows.
  The page at rest draws a copy in which `filled` (`mobile/app/author/build/madepage.tsx:61`) has made the parameter a string, and `askedList` looks for the parameter. The test in `rulepage.test.ts` reads the line only once its pencil is open.
  Nothing is written wrong by it, and no world in the repo has such a group.
  Least fix: `askedList` takes `v.items` where it is a string already. Tried and taken back: the page then reads `All of the given conds.` and `One of the given conds.`, and `say.test.ts` and `rulepage.test.ts` pass. It needs a test of the page at rest.

Three planted faults over the delta (`takes`, `lacks`, `questshown`'s match), each red. Not checked: `or…` over a whole condition on disk; presses over a parameter inside a longer group; an abstract rule's own page; Storybook was read from CI's state, not run.

**Verdict at `ee0904942523498f062e2232b58a2ea4330009ee`: APPROVE WITH NOTES**, for R3.

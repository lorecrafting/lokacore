# loka-x6t.46, loka-cndg6: coming back, what is open and on your mind, independent review

- PR #1065, branch `book/reopen-card`, read and run at `f1f9296c73da0461ae2132dcee6feb35824d8fa3`.
- Governing: [Away recap](../system/book-ui.md#away-recap), Hooks in [mechanics](../system/mechanics.md),
  [design](../design/coming-back-2027-01-01.md) section 1.
- CI at that head, seen once: `ci`, `book-e2e` and `graph-diff` green.

Verdict: **CHANGES REQUIRED**. Three small fixes; the topic rule, the compiler and the saves are sound.

## Open

- **S1 (should-fix, regression, reproduced)** `mobile/app/book/recap.ts:65`: a fight that goes on through a long absence, against two or
  more. Every foe killed after the first is also told as gone: "The goblin falls." then "A goblin leaves." `comings` passes over only
  the foe of the view the absence began with; until now it ran at each update, with that update's foe. Seen with made receipts (the
  merge base says nothing of the second foe) and in `targets_sampler`'s den through the real authority. The same holds for someone
  present whose fight began during the settlement. Smallest fix, tried: `background` keeps each `was.combat.opponent_id` on `away`, and
  `settle` leaves them out of who was here (about three lines); a third person who left is still told.
- **S2 (should-fix, no test)** `mobile/app/book/lines.tsx:140`: with `notes={line.notes}` removed, the room page never shows either
  note, and the five recap, rounds and Journal test files stay green (42). `AwayRecap`'s stories pass the notes in directly, and the Room page's
  story has `notes: []`. Give that story one note and expect to see it.
- **S3 (should-fix, seen in the browser)** `kernel/ts/play/say.ts:166` with `servicepage.tsx:54`: Add to it, Used when writes
  `{"op":"all","items":[]}` at once. It holds, so a known topic leaves the Lore and can no longer be asked about until a condition is
  added; by the code, removing the last condition does the same. The page says "no longer listed, once …." over "Always", and Undo is at hand, so
  it is a trap only for an author who stops there. For other conditions "always" changes nothing; here it turns the topic off. Smallest
  cure: the source schema's `used_when` refuses an `all` with no items. `lacks` reads `not` already and answers "not yet" for it
  (tried on that function alone), so Build should hold the change back as it does any half-made thing, and the compiler refuses it in a file.
- **N1 (nit, the owner's words)** `mobile/app/book/labels.ts:53`: a title keeps its capital and stop inside the sentence: "You have The
  Reeve's letter still open."; "The bounty." would give "You have The bounty. still open." Two names have no "and".
- **N2 (nit)** Each absence after any press logs the same note again. In one room, after five absences, the page held "You have The
  Reeve's letter still open." five times.
- **N3 (nit)** `lib/loka/content/topics.ex:16`: a topic whose `used_when` names its own fact compiles without a word and is never listed.

## What a world with only `recap_after_minutes` shows that is new

1. After a long absence, "You have … still open." under the recap, always visible, when an open quest besides the running head's exists.
2. That line alone, without the heading, when nothing happened; before, nothing was logged.
3. Comings and goings once, last in the recap, for who is here now and was not, or the other way; nobody who is back where they were.
4. The live region reads the line; a fight closed over a recap keeps it.

No "on your mind" line, and no change to the Lore, asking or deductions, without `used_when`.

## Checked

- **Topics.** Unknown fact, room or named condition, a wrong type, a wrong shape and a circle are each refused with the topic's file and place.
  A used topic leaves the Lore, the Character page and asking together; the deduction stays. Nothing is saved, and the rule is read from the
  facts each time, so a topic returns when its condition turns false (read, not run). By save.md's rule no `kernel_api` step is due.
- **Hidden things.** Only quests already in the Journal's view are named; resolved and failed ones are not.
- **Absences.** Nothing due for an hour: the entry appears, and a second absence replaces the notes. Closing the app in the middle of the
  catching up starts the absence anew, as before (read, not run).
- **Browser, 390 wide.** The heading, its lines and both notes read well, before and after the tap; the note alone too. To keep two
  quests open past the threshold the showcase letter's deadline was taken out in a scratch copy.
- **Six breaks.** Used topics stay listed: `codex`, `ask`, `showcase_social`. Every topic open: `codex`. Conditions not checked:
  `content_refusals_test`. No comings: `recap`, `recap_notes`, `showcase_recap`. The head's quest named: `recap_notes` (4). Notes not handed on: nothing (S2).

Not checked: a phone, VoiceOver, Storybook, the full suites.

## Dispositions (the developer)

- **S1** fixed in `53c91632e`: the absence keeps every foe it met and leaves them out of the comings and goings.
  `rounds.test.ts` "a foe killed in an absence has not left", with two foes and a third who does leave.
- **S2** fixed in `53c91632e`: the Room page's story holds a note and expects it; it fails without `notes={line.notes}`.
- **S3** fixed in `3567a8993`: the source schema refuses a `used_when` with no condition, so Build holds the change until the
  first one is in, and the compiler refuses an empty list in a file. Seen in the browser: "Not in the game yet", no write, then the file with its first condition. Taking the last condition out removes the field.
  A condition whose name is not known is told twice: as unresolved, and as an empty list.
- **N1** fixed in `53c91632e` and `72c122215`, in the design reviewer's words: "The sisters' book is still open.", "and" before
  the last name, a capital first. A title's own stop ("The bounty.") is not taken off.
- **N2** fixed in `53c91632e`: only the newest recap says what is open; an older one keeps what happened. A note
  folded into a closed fight's entry stays there.
- **N3** fixed in `3567a8993`: refused as `topic_used_by_itself`. Only the plain case is: the same fact inside a longer
  condition still compiles.

## Second opinion

2027-01-02, head `d8f00a997`, by an agent that wrote and reviewed none of it; the contracts only. **FIX FIRST**, one line.

- **B1 (blocker, from the fix for S3)** `kernel/ts/test/editor_crud.test.ts:58`: "every field a card draws takes its add-menu value through
  /change and compiles" is red. The add menu's value for `used_when` is an `all` with no items, and the compiler now refuses it:
  "topics.used_when edit: compile: error: topics/cov_topics.json:8 `items` needs at least one entry." CI's `kernel (3)` failed so at
  `e51f6cdcb`; it fails the same here. The refusal is right and Build holds the change, so the cure is a row in `GAPS`, like its neighbours:
  `'topics.used_when edit': 'awaits its first condition'`. Tried: green with the row, red without. The push hook leaves this test out, so only CI says it.
- **Sides agree.** Schema, generated types, kernel, compiler, source schema and `docs/system` say the same. The kernel refuses a wrong shape,
  null, an unknown `op`, a `target` subject and `open` in a cartridge. Only the compiler refuses an empty list or the topic's own fact.
- **Old worlds.** Random play over 42 cartridges, 2,225 steps (107 with topics): the view is main's, byte for byte.
- **Old saves.** A save of main's showcase with the fire known, opened through a carry: the fire is open, play goes on and saves, and once used it is gone and
  stays gone after a reopen. Without a carry it is refused and kept, as `save.md` says for changed rules; `carries.json` carries release 1, not a build of main between releases.
- **With #1066** (`fedb84f9c`): one conflict, `docs/system-graph.gen.json`, which `bin/merge_resolve.py` settles; `bin/regen.sh` then changes nothing. The
  app typechecks and the topic, contract, dock, hotbar and recap tests pass on the merged tree.

Not checked: pages in a browser, a phone, the builder's tests, the whole suites.

**B1** fixed in `c26d0b2c8`: the row is in `GAPS`; the file is green (5).

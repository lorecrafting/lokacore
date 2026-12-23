# loka-kgd.227: a rule for the player alone entering a room, independent review

- PR #940, branch `kernel/player-enters`, reviewed at `d683828547acde2f9cb6c005f5c9d8da3d890d42`; re-checked at `ce059bce504b4d4f8b80d106038742accc459e1e`.
- Governing: [mechanics.md](../system/mechanics.md) (reaction triggers), [cartridge.md](../system/cartridge.md) (reactions), [book-ui.md](../system/book-ui.md) (quest page).
- CI at the first head, read once: `ci` and `graph-diff` green; `book-e2e` still running.

## Must be true

1. With `player: true` only the player's body sets the rule off, whichever mechanic moved it.
2. A rule without it behaves as before.
3. `npc` with `player` is refused, and `player` can only be `true`.
4. Every rule Build makes from a room, an area or a quest has it.
5. Two rules one quest gets by default neither clash nor shut a room.
6. Generated files match their generator; `kernel_api` is raised everywhere it is written.

## Findings

- **S1 (should-fix, already known to the PM, fix under way)** `mobile/app/author/build/quest.tsx:89-94`: giving each ending a room of its own can use up a small area, and the other sort of rule is then refused. Two rooms, a quest with no rules: `Add ending`, `Add way to fail`, then `Add rule that starts it` writes nothing and says to add a room. `main` writes all three. The same happens to an ending after two starts. Reproduced with throwaway tests against this file and `main`'s.
- **N1 (nit)** `mobile/app/author/build/sentencepick.tsx:216`: taking `the player` off a rule is labelled `Remove this part`, where taking a named person off is labelled `anyone`. The author is not told there that the rule widens to every villager; the sentence does say so afterwards. The label is looked up by field in the sentence without that part, whose open word now belongs to `npc`. The write itself is right (`on.player` deleted). Reproduced.
- **N2 (nit)** PR body: names no `/code-review` result.
- **Question** `mobile/app/author/build/sentencepick.tsx` (`start`): changing an existing rule's event to an entry writes no `player`, so it waits for anyone. The sentence reads `anyone enters`, and the ticket covers only new rules. Intended?

## Evidence

- **Ways in, by reading each emitter of `entity_entered_room`.** The player's body: walking (expedition travel included), transport, arrest to a cell, the dev move. An NPC's body: patrol, `npc.move`, daily schedule. The filter separates them. Start of play, return to the shrine on death and an escort following emit no such event, before or after this change. No reaction step that moves the player was found. Only walking and a scheduled NPC were run (`rumour.test.ts`); the rest is from the code.
- **Old rules:** a filter is consulted only when its key is in `on`, so a rule without `player` never reaches the new line.
- **Clashes:** a start and an ending of one quest never get the same room by default. With one room left, two endings share it, as on `main` and as `book-ui.md` says.
- **Planted breaks,** one at a time, each restored; every one failed at least one test in the PR:

| Break | Failed |
|---|---|
| `reaction.ts` filter always true; always false; inverted | `rumour.test.ts` (each) |
| `say_words.ts` sentence ignores `player` | `say.test.ts` |
| `say_words.ts` `npc`/`player` not exclusive | `sentence.test.ts` |
| `sentencepick.tsx` no name for the part | `sentence.test.ts` |
| `area.tsx` rule without `player` | `homes.test.ts` |
| `quest.tsx` rule without `player`; own room ignored; no fallback to a shared room; start and end rooms swapped; rules just made forgotten | `quest.test.ts` (each) |
| `reactions.ex` no refusal of both | `content_rumour_test.exs` |
| `templates.ex` starter without `player` | `content_starters_fresh_test.exs` |

- **Unbroken:** kernel `rumour` and `say` 12 pass; author `homes`, `sentence`, `quest` 45 pass; the two Elixir files 19 pass. Type checks of `kernel/ts` and `mobile/app` pass.
- **Generated files:** `sh bin/regen.sh` leaves the tree unchanged. The seven live story files differ only in `kernel_api`, 1.160 to 1.161.
- **Not checked:** browser suites, a phone, a screen reader.

First verdict, at `d68382854`: approve with notes, S1's fix to be re-checked.

## Re-check at `ce059bce504b4d4f8b80d106038742accc459e1e`

Only the two fix commits, `66adb0839` and `ce059bce5`, and what they touch.

| Finding | Disposition |
|---|---|
| S1 | **Fixed.** `mobile/app/author/build/quest.tsx` `ruleThat` keeps the last free room for the other sort of rule while the quest has none; a quest's only room is still used. The new test fails when the room is never kept, and when it is kept with no other room to share. `book-ui.md` says the same. |
| N1 | **Fixed.** `sentencepick.tsx` `wordField`: the way back from `the player` reads `anyone`. The new test fails without it. |
| N2 | **Fixed.** The PR body gives the `/code-review` result. |
| Question | **Answered by the change.** A rule changed to wait for an entry gets `player: true`, unless a person is kept from its old event. Tests fail when either half is broken. |

**The uncaught break** (`other` as `p?.offer` alone) needs no case to merge. Three narrower breaks also pass the tests: endings not counted for a start, starts not counted for an ending, and `!taken.length` dropped. Each can only make a new rule share a room while a free one exists. A throwaway engine test ran that outcome, two rules of one quest in one room and the player walking in: two endings of any mix are accepted and the first by key takes effect; two starts are accepted and the quest is active once. The control, a start with a way to fail, is refused (`conflicting_write`), and these breaks cannot produce it: rooms of the other sort are filtered out before `other` is read. So the cost is a second rule that adds nothing until its room is changed.

New, both nits:

- **N3** `mobile/app/author/build/quest.tsx:94` `ruleThat`: the breaks above pass. One case would cover the first two: a quest that a talk already starts or ends gives its next rules rooms of their own.
- **N4** `mobile/app/author/build/sentencepick.tsx:132` `offers`: with a person kept, the picker names the wrong one. On a rule for `spoken` with `npc: bram`, the choice reads `the player enters any room` and writes `npc: bram`. The write is as intended and the sentence then names him. Reproduced.

Evidence: author `homes`, `sentence` and `quest` 47 pass; the type check of `mobile/app` passes; `sh bin/regen.sh` leaves the tree unchanged. CI at this head, last read: `graph-diff` green, `ci` and `book-e2e` still running. Not checked: the full builder suite, browser suites, a phone, a screen reader.

## Verdict

**APPROVE WITH NOTES** at `ce059bce504b4d4f8b80d106038742accc459e1e`. No blocker or should-fix is open; N3 and N4 are optional.

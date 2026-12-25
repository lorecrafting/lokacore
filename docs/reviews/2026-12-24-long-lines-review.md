# loka-a3juf: a room shows each person's and thing's own line, independent review (engine, protocol, content)

- PR #959, branch `builder/long-lines`, reviewed at `2e9b3f8c3a1423e392fcc3716718722e39532363`. The page and Build have their own reviewer.
- Governing: [room lines decision](../decisions/owner-decision-room-lines-2026-12-24.md); `docs/system/mechanics.md`, "Where shown"; `docs/system/cartridge.md`, "Still to write".
- CI at that commit, looked at twice: `graph-diff` green, `ci` running, `book-e2e` red (B1).

## Must be true

1. A line shows only where its author put the entity, with its plain name, out of a fight; a spawned creature has it wherever it roams.
2. A variant shows in any room the author gives the person, an hour of a schedule included.
3. Only the view changes: no world, save or replay gives another result.
4. The view stays inside the policy step limit.
5. A blank `~` is allowed for a room line and for nothing else a player reads.
6. The tests hold these rules.

1, 2 and 3 hold. 4 holds but for N1. 5 fails (S1, S2). 6 fails in part (B2).

## Findings

- **B1 (blocker)** `mobile/app/walkthrough/toolbox_showcase.walk.ts:148`, `:215`: the required `book-e2e` check fails. Both walks stop: no `market clerk, open` (the page has `clerk, open`) and no `loft bucket, open`. The link in an own line takes its bracketed word (`A [bucket] of water stands by the hearth.`), and the walks still ask for the full name. The last scheduled runs on `main` are green. Update the walks, then run them to the end: each stopped at its first miss, so later steps are unproved.
- **B2 (blocker, test only)** `kernel/ts/src/mechanics/description_variant/rule.ts:79`, `:80`: nothing holds that a variant shows in a schedule's room. With the `daily_schedule` rooms dropped from `placed`, or the `schedule_cases` rooms, `variants`, `todo`, `containment` and `locks` stay green; `variants.test.ts` has only the refusal, a room that is no hour of his. This is the decision's own example. The head is right in both (probe). Add one positive case for each.
- **S1 (should-fix)** `lib/loka/content.ex:73`, `kernel/ts/play/todo.ts:111`: a text key shared by a room line and a name escapes the release check. In a `speech_sampler` copy with an NPC's `name` and `room_line` both on one key holding `~`, a release compile exits 0 with no diagnostic, `todo` says nothing is left to write, and the artifact's name is `~`. Exempt a key only when no other field uses it. No shipped cartridge shares one.
- **S2 (should-fix)** same lines: a partly blank room line escapes too. `Hob wipes the bar.\n~` compiles for release and `todo` is silent, but only a line that is wholly `~` counts as none (`mobile/app/book/people.tsx`, `ownLine`), so the player reads the `~` (drawing by reading, not rendered). Exempt only a wholly blank value.
- **N1 (nit)** `kernel/ts/src/mechanics/description_variant/rule.ts:96`: `lineIn` works out the name a second time, so name variants cost double. The limit is 32768 steps: 60 people with 16 name variants of 16 conditions go from 15431 to 30793, and pass it (`budget_exceeded`) if they have as many line variants. The showcase's busiest room takes 1172. Passing in the name already found would do.

## Evidence

- Four kernel test files, 34 pass; three Elixir test files, 48 pass.
- Fifteen breaks planted one at a time and restored: 13 caught, 2 not (B2).
- S1 and S2 run on scratch copies; N1 measured on synthetic crowds and on all 64 showcase rooms, at the opening state.
- Saves and replays: `lineIn` is called only from the view. Eight of 48 hash fixtures change, all of cartridges whose text changed. A cartridge with ordinary room lines keeps its results and gains the field (by reading).
- By reading: a dead or hidden entity has no view, and a thing carried elsewhere has no line. A follower or a mount shows its line again when back in its first room, as decided.
- Content: no malformed link is left, and the showcase's 59 blanks are all room lines.

Not checked: the private cartridge; the page and Build; a run of the walks here; a recompile at the merge base; a ridden mount in its first room; the whole suites.

Verdict: **CHANGES REQUIRED**. B1 and B2 are test files only; S1 and S2 are one rule in two places.

## Re-check at `65ff3be9a5a06738120b48cd18f0b00091d5e24b`

Read: fix commits `5bd8ea5e5` and `b1b2b8fc3`, engine, protocol and content side. CI at that commit, looked at once: `graph-diff` green, `ci` and `book-e2e` running.

- **B1 fixed by reading, to be proved by `book-e2e`.** The clerk, bucket, key and chest patterns take the short or the full name, and match the lines' links in the showcase's `text.json`. The walks were not run here.
- **B2 closed.** `variants.test.ts` has a positive case for an hour's room and one for a case's room; each fails with its rooms dropped from `placed`.
- **S1 closed.** A key that anything else names is refused again, by the release compile and by `todo`. Each new case fails with the rule taken out.
- **S2 closed.** Only a wholly blank line is free, in the compile, `todo` and Build's `needed`. Each new case fails with the rule taken out.
- **N1 declined, accepted.** The reason holds: the second look is only for an entity in its first room, and no shipped room comes near the limit.
- Nothing found broken: the showcase, with its 59 blank lines, still compiles for release, and `todo` finds nothing left to write in it. `variants`, `todo` and `given` tests: 11 pass; `content_placeholders_test.exs`: 18 pass.

Not checked: the page's and Build's other changes in these commits; the private cartridge; the whole suites.

Verdict: **APPROVE**, the merge waiting for green `ci` and `book-e2e`.

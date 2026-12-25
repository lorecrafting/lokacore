# loka-a3juf: a person's line for one room, independent review (engine, protocol, compiler)

- Branch `builder/stop-lines`, reviewed at `8ff1b0ee89cf0ef7609907d6fbe8b27a3abe7eda`, only the changes after `b557dc98b1388eca737659abfbde8088395a43a2` (#959). Build has its own reviewer.
- Governing: [room lines decision](../decisions/owner-decision-room-lines-2026-12-24.md); `docs/system/mechanics.md`, "Where shown"; `docs/system/cartridge.md`, "Entity variants"; `docs/system/save.md:19`.
- CI at that commit: no runs, the branch is local.

## Must be true

1. A line that names a room shows only there; the first line that holds, in the author's order, wins, and the plain line comes last.
2. #959's rules for fights, the dead, renamed people and spawned copies still apply.
3. The room checks moved out of `resolve.ex` give the same code, path and details.
4. The room is a tracked reference: a delete is refused while a line names it (a key is never renamed).
5. A cartridge that names no room in a line compiles to the same bytes.

All five hold.

## Findings

- **B1 (blocker, one line, test only)** `kernel/ts/test/showcase_economy.test.ts:381`: the typecheck fails. `describeEntity` no longer takes `'room_line'`, and this test still passes it. `tsc -p test` exits 2 with TS2345 here and 0 at the base, so `npm run typecheck`, which pre-push and `ci` run, is red. The suite passes because node strips types. The call now finds no variant list and returns the plain `room_line` whatever the guard's state, so the assertion proves nothing. Ask `lineIn`, or the GameView, for the guard's line in the room he stands in.
- **S1 (should-fix)** `kernel/ts/play/mapedit.ts:207`: the new `lineIn` gesture stops a world compiling when its `cartridge.json` does not declare `description_variant`. Run through the real write routes: exit 0 before, then exit 1 with `npcs/smith.json:16 This needs a capability the cartridge does not lock (description_variant)`. 46 of the 112 cartridges in the repo do not declare it. The generic Add… declares a missing capability (`turnOn`, `kernel/ts/play/allowed.ts:227`); do the same in this gesture, in one undo step. The gesture has no test in `author_mapedit.test.ts`; add this case.
- **S2 (should-fix)** `kernel/ts/src/runtime/world.ts:110`: `kernel_api` stays 1.164, though the entity contract gained a variant's `room` here and the GameView gained `room_line` in #959. `save.md:19` says a contract change bumps it. As it stands, a 1.164 kernel from before this change refuses a cartridge that uses `room` as SCHEMA_VIOLATION, not KERNEL_API_UNSUPPORTED; `at_least` cannot name the version that has the feature; and a save from the older kernel is not refused at the pin. One bump covers both slices. The review of #959 missed its half.
- **N1 (nit)** `kernel/ts/play/mapedit.ts:309`: the doc comment of `line` ("A new line of a conversation, after the answer that leads to it; resolves its file.") was deleted, it seems by accident.
- **N2 (nit)** `kernel/ts/src/mechanics/description_variant/rule.ts:99`: `calm` now looks up the name a second time for every person and thing in every room. #959's N1 was declined because only one in its first room paid that. Work it out only when needed, or pass in the name already found. By reading, not measured.
- **N3 (nit)** `kernel/ts/test/variants.test.ts:188`: no test holds a roomless line against a room's line in author order, or a spawned copy's line for a room. The head is right in both (probes).
- **N4 (nit)** `docs/system/cartridge.md:1504`: it says an entry with a `room` "then needs no `when`", but the schema makes `when` optional without a `room` too. Such a line shows in every room of that person while the name is plain. Say so, or require one of the two.

## Evidence

- `content_voices_test.exs` passes; `variants.test.ts` and `author_mapedit.test.ts`: 35 pass; `showcase_economy.test.ts`: 18 pass, B1 notwithstanding. `tsc` and `tsc -p play` are clean.
- Four breaks planted one at a time and restored, all caught: the line's room ignored, its line shown in every room, and the plain-name guard dropped (each fails `variants.test.ts`); `NpcFields.rooms/4` without the lines' rooms (fails `content_voices_test.exs:56`).
- Nine bad start rooms and stops give the same code, path and data at the base and here. Eight malformed `room_line_variants` are refused, none crashes the compiler.
- 33 shipped cartridges, the showcase and the variants and schedule samplers among them, compile to the same sha256 at both commits.
- Eleven order cases: the GameView and the text player agree in all. A line listed first wins even when a later one is more specific, so a bare room line above a conditional one for that room always wins.
- A blank `~` line for a room passes the release compile, and `todo` does not list it, as #959 rules for room lines.
- Deleting a room that only a line names is refused, with the file and line.
- `agent: false` in `author_mapedit.test.ts` changes only the test's client; by reading, it hides no product fault (a long compile outlasts the server's 5 s keep-alive).

By reading only: fights, death and sleep; saves and replays (`lineIn` serves only the view).

Not checked: Build's screens and the gesture in a browser (the other reviewer); the whole suites; the bytes of the other shipped cartridges; the private cartridge.

Verdict: **CHANGES REQUIRED**, for B1, S1 and S2.

## Re-check at `4aa074462`

Read: fix commit `e8b6e7fa1`, engine, protocol and compiler side, with the `lineIn` gesture. CI: no runs, the branch is local.

- **B1 closed.** `npm run typecheck` exits 0. The economy test now asserts the guard's description, and fails when that stays the wanted one after the fine is worked off.
- **S1 closed.** `lineIn` (`kernel/ts/play/homeedit.ts:42`) declares `description_variant` in the same gesture, so one undo takes back both. The new test fails with the declaration taken out.
- **New rules hold.** The blank goes before a line for every room, a second press adds none, and a person with a template's lines is refused. Each of four breaks fails `roomline_edit.test.ts`: always last, always first, a second blank, the refusal dropped.
- **S2 closed.** `kernel_api` is 1.165, and `main` is still at 1.164. The seven live saves differ from before only in that number.
- **N1, N4 closed. N2 declined, accepted**: neither side has measured a cost.
- **N3 still open (nit, no need to hold the merge)** `kernel/ts/test/variants.test.ts:188`: `roomline_edit.test.ts` holds the order the gesture writes, not the order the engine reads. With `lineIn` in `rule.ts` changed to try lines that name a room first, both files stay green. One assertion closes it: `room_line_variants` of `[{ description: 'at.all' }, { room: <tavern>, description: 'at.tavern' }]` gives `'at.all'` in the tavern. Tried here: it passes at the head and fails with that change. A spawned copy's line for a room is likewise untested; the head is right (first review's probe).

Ran: `roomline_edit`, `showcase_economy`, `variants` and `author_mapedit` tests, 54 pass; mobile `stories.test.ts`, 3 pass; `content_voices_test.exs` passes.

Not checked: Build's own changes in `given.ts`, `here.tsx` and `here.test.ts` (the other reviewer); the gesture in a browser; the whole suites.

Verdict: **APPROVE**, the merge waiting for green CI.

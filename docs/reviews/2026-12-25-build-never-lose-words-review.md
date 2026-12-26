# loka-mgcff.14: Build never blank, never lose words, never restart unasked, independent review (Build)

- PR #976, branch `builder/final-13`, reviewed at `09e5896b36a31a43ed21283d1e46347c30095273`, base `10b5c68c933c5893b9811a5e80d87fb6472aa2a5`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only); [builder words](../design/builder-words.md); the final review's findings F1, F2, F12, F13, F18, F20 to F24, F31, F35 to F37, and B1, B4.
- CI at that commit: `ci`, `book-e2e` and `graph-diff` succeeded.

## Must be true

1. A typed field's words reach disk once, on the field they were typed for, or stay in view with a reason. **Does not hold**: S1.
2. No write goes over words changed outside Build since they were read. Holds.
3. A write is skipped only when the file already holds what it would write. Holds.
4. The Undo chip names and takes back one whole gesture. Holds, in the cases run.
5. Go there is one recorded step that keeps the play, and never starts it again silently. Holds, but not as the documents say: S2.
6. The error boundary catches, recovers, and is absent from a release. Holds.
7. A refusal is true and has words. Holds.

## Findings

No blocker.

- **S1 (should-fix)** `mobile/app/author/build/roomedit.tsx:162`: a refusal is wiped by the field that waited behind it.
  Showcase, the oilskin, its Fields: change Weight from 500 to 640, and while that write is on its way change Description and leave it.
  Refuse the first write (409, 502 and 500 tried). The file keeps 500, the box shows 640, also after the reload, the
  second field is written, the chip says `Undo Description`, and nothing on the page says that Weight failed. `run` clears
  `said` at its start even for a gesture that waited. With the clear skipped for one that waited, the 409 is shown.
- **S2 (should-fix)** `mobile/app/author/panel.tsx:225`: Go there never starts the playtest again. `known` looks up a bare key
  (`loft`) in the compiled `rooms`, whose keys are whole refs (`toolbox_showcase@0.0.1:room/loft`), so it is always false.
  Take the waterskin, rest, then Up, `Go there`: the player stays in the inn and the refusal is said. The PR body and
  `docs/system/book-ui.md:1263` promise a restart and the news line for it. No test reaches the branch: three faults in it pass `play.test.ts`,
  whose comment claims the fight case.
  Mending only the lookup makes it worse: the same steps then start the play again and the waterskin is gone, because the engine
  refuses the move for a player who merely sits, rests, rides or leads (`kernel/ts/src/mechanics/dev/rule.ts:36`).
  Either delete the branch and say in the documents that Go there is refused with the reason (`Start again` is its own press), or
  restart only in a fight or a cutscene.
- **S3 (should-fix)** four guards of this slice have no test; the PR body says 23 planted faults were each caught. Each guard was
  taken out, and the node tests named below and `tests/build.ts`, `tests/phone.ts` and `tests/build_phone.ts` stayed green (what each would cost is by reading):
  - `mobile/app/author/build/latest.ts:10`, a delete stops the hash being carried on. Without it, a field typed for the third of a list is written to its old place after the first is taken out.
  - `mobile/app/author/build/roomedit.tsx:175`, `hold.write(waiting > 0)`. Without it, a compile may reload the page while a field still waits.
  - `mobile/app/author/build/undos.ts:63`, `before` leaving out gestures already taken back. Without it, Undo offers a write that Recent changes already took back.
  - `mobile/app/author/build/focus.ts:41`, `enterTray` only when the focus is in that line. Without it, a reload puts the cursor in a tray.
- **N1 (nit)** `mobile/app/author/build/latest.ts:13`: a value changed and changed back while a third field waits makes a ring of hashes. The third is refused with "Maximum call stack size exceeded"; its words stay in the box.
- **N2 (nit)** `docs/system/book-ui.md:1691`: the Map's Go there still "starts" the play in that room; it is now the same recorded step.
- **N3 (nit)** `docs/decisions/owner-decision-one-kernel-2026-12-25.md:18`: a change to another slice's decision record, not named in the PR body.

## Evidence

- In Chrome on the showcase at the head, through the author server: S1 with each of the three refusals; S2 by the steps above, and again with only the
  lookup mended; Go there while standing (one step, the waterskin kept); two fields typed during a slow act, both written;
  three writes taken back, over a reload; Undo refused after an outside edit, the file untouched; a part that throws, and `Try again`.
- `tests/build.ts` passes at the head, 8 of 8.
- Room keys: `toolbox_showcase` and `water_sampler` compiled; every key read is a whole ref.
- Single faults, each run against the tests named:

| Fault | Result |
|---|---|
| `latest` gives back the hash it was given | `queue` fails |
| the carried hashes never cleared | `queue` fails |
| acts queue as fields do | `queue` hangs |
| a delete no longer stops the carry | green: `queue`, `field`, `roomedit`, `formkeep`, `sentence`, browser |
| reloads let go while a field waits | green: `queue`, `field`, `roomedit`, `formkeep`, `sheets`, `page`, `build`, browser |
| `stands`: one op enough | `author_mapedit` hangs |
| `stands`: absent as null; a delete stands | no change in behavior, not a gap |
| `standing` forgets undo rows | `undos` fails |
| `before` keeps gestures taken back; or half of one is enough | green: `undos`, `build`, `here`, `page`, `sheets`, `roomedit`; the first also in the browser |
| the kept chip need not be the newest | `build` fails |
| Go there always starts again | `play` fails |
| Go there: restart unsaid; never; for an unknown room | green: `play` (S2) |
| `enterTray` from outside the line | green: `sentence`, `linedraft`, `sheets`, `page`, `wide`, browser |

Not checked: Go there in a fight, a cutscene or when dead, by running; more than 30 writes taken back; redo from Recent changes by running; a call cut
off without an answer; two tabs on one world (a later slice); the whole suites locally; the PR's own table of faults; `bin/mutate_diff.sh`; the private cartridge.

Verdict: **CHANGES REQUIRED**

## Re-check

- Commit `bd85b6e86ca05a45aa24a43c4b11f89fedaec0e1`; only the fix commit `9dd700e0f` and what it touches.
- CI at that commit when read: `graph-diff` succeeded; `ci` and `book-e2e` still running.

| Finding | Disposition | Proof |
|---|---|---|
| S1 | fixed | In Chrome, the same steps with a 502: Weight stays 500 on disk and 640 in the box, Description is written, and the refusal is shown, also after the compile. `queue` fails with the carry taken out, and with it kept past the next gesture. |
| S2 | fixed | The restart branch is gone. In Chrome, resting with the waterskin, `Go there`: the steps are `take`, `sit`, `rest` before and after, the player stays in the inn and the strip says why. `book-ui.md` (ways out, and the Map) and the PR body agree. `play` fails when the refusal is not said, when it is said to a player already there, and when the play starts again. |
| S3 | fixed | Each guard taken out again: the delete and the hold fail `queue`; `before` without its check, or with half a gesture enough, fails `undos`; `enterTray` from outside the line fails `focus`. |
| N1 | fixed | `moved` forgets the hash the file is back at; `queue` fails without it. |
| N2, N3 | fixed | `book-ui.md`, Map, Selection; the PR body names the count it corrects. |

`queue`, `undos`, `focus`, `play`, `field`, `roomedit` and `build` pass at that commit. No new finding.

Not checked: S1 with a 409 or 500 again; Go there in a fight or a cutscene, by running; the whole suites (CI runs them).

Verdict: **APPROVE**

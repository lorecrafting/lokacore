# loka-mgcff.5: a conversation reads as the talk, independent review (Build)

- Branch `builder/quiet-5`, PR #962, reviewed at `29a763b09a061c87fa5985e1282d4519c6bb1532`, base `c26c0026f`.
- Governing: `docs/system/book-ui.md` at that commit (`:1724` to `:1733`); `docs/system/mechanics.md` on dialogue (after an answer, a check, `asked`, and the plain-choices rule of row 14); the open page design (since retired); `docs/design/builder-words.md`; mock-up `docs/design/build-quiet.html`.
- CI at that commit: green (`ci`, `book-e2e`, `graph-diff`).

## Must be true

1. Every sentence is true of any dialogue the compiler accepts. **Fails: S1, S2.** Where an answer leads agrees with the kernel's `hub`.
2. Every field of an answer and of a dialogue can still be reached. Holds.
3. Words still unwritten stand as their boxes and are never filled in. **Fails for one kind: S3.**
4. One box open at a time, and it belongs to what was pressed. Holds on a conversation; N1 on the rest of a page.
5. What opens is scrolled into view, and what was pressed stays on screen. Holds, but no test keeps it: S4.
6. Each test fails on the break it names. **Fails in part: S4.**
7. Nothing reaches a player build. Holds.

## Findings

- **S1 (should-fix)** `mobile/app/author/build/talksaid.ts:36`, `:37`: an answer with a `check` and `once` or `asked` says something false. It reads "It can be picked once. It dims once picked. It tests charm against 30. If they pass: ...". A failed check applies no steps, and both marks are lowered to steps. So after a failed test the answer can be picked again and is not dimmed. Such an answer compiles with no diagnostics. Only `steps` (`:46`) looks at `c.check`. Fix: say both marks as part of passing when there is a check, and test that case.
  - Question: `story_point` (`:53`), "It reaches ...", is worded the same way. I did not establish whether it may stand beside a `check`, or what a failed one reaches.
- **S2 (should-fix, low)** `mobile/app/author/build/talkpage.tsx:221`, `:260`: a dialogue that `extends` another is read as if it stood alone. One that writes only one answer's reply compiles. Its page shows empty boxes for words its parent has written, "Then the talk ends.", and "It opens when the player talks to them, whenever they like.", whatever the parent says. The old page said `As in its pattern` for the condition. No shipped content does this. Smallest fix: keep the plain form when `doc.extends` is set.
- **S3 (should-fix, low)** `mobile/app/author/build/talkpage.tsx:206`: an unwritten line for a failed test (`check.failure` is `~`) shows nothing until its answer is pressed. An unwritten answer or reply stands open at once, as `book-ui.md:1733` asks. The author can take the line for finished. Fix: count it as `reply.blank` is counted at `:201`, and test it.
- **S4 (should-fix, tests)** These breaks, planted one at a time, left all seven test files below green:
  - `mobile/app/author/build/arrive.ts:34`: `GROWS` scrolling to the whole block's end again, which is the behaviour this PR changes. `mobile/app/tests/build_phone.ts:217` asks only that what opened is in view and what was pressed is not pushed out.
  - `talkpage.tsx:229` and `:226`: "It always opens first" and "It is a riddle" are in no test.
  - `mobile/app/author/build/tray.ts:10`: an open word picker left standing when another box opens.
  - `talkpage.tsx:177`: a refused write leaving its empty box open.
  - `mobile/app/author/talkpage.test.ts:154`: `!names().includes('Then')` cannot fail. With the filter it guards removed, the button carries another label.

  The breaks of the page's core (which answer plays, where it leads, whose box opens, the order of writing and opening) were all caught, so this is not a blocker.
- **N1 (nit)** `mobile/app/author/build/sentencepick.tsx:85`: `openOnly` no longer shuts the box of a page's own sentence. With one open on a person or an item, a press on a word of a rule lower down opens a second. By reading only.
- **N2 (nit)** Code for states the compiler refuses: the `end_talk` test at `talkpage.tsx:128` and the `luck` branch at `talksaid.ts:24` with its test case (an answer runs only `opposed` checks). `link === 'then_failed'` at `:129` changes nothing, as `closes` is already true for any check. `beside` (`:12`) is imported and unused. All can go.
- **N3 (nit)** `talkpage.tsx:202`: with `Show every answer` on, a press on an answer changes nothing on screen, yet is kept, and that answer alone stands open once it is turned off.
- **N4 (nit)** `talkpage.tsx:125`: an answer leading to a line with no words reads `It leads to “unwritten line”.`, a label in speech marks as if it were said.
- **N5 (nit)** PR body: no `/code-review` result.

## Evidence

- At the head the talkpage, talksaid, person, sheetuse, item, dialogue and parts tests pass.
- 20 breaks planted one at a time and undone. 12 caught, among them the three the PR says it had not planted. Of the other 8, S4 lists six; one changes nothing (N2); the last, `required` in `part()`, seems out of reach.
- S1's sentences and S2's page were drawn by the page's own code; both files were compiled for real, on a scratch copy of a sampler.
- `GROWS` driven in headless Chromium at 390 px, four cases: a second answer played with a tall one open above, one near the foot, and `Show every answer` turned on and off from below. What was pressed stayed on screen and what opened was in view.
- A mark or a check removed while its box is open leaves the empty field standing until the pencil is pressed, then nothing. An answer removed and another added under the same key opens played, with no wrong value.

By reading only: the player's app imports nothing new from `author/`, and the gate in `mobile/app/metro.config.js` is unchanged.

Not checked: the whole suites (CI's); a player bundle; a real phone; Safari and Firefox; a screen reader.

Verdict: **CHANGES REQUIRED**, for S1 to S4. S1 is the one that misleads; the rest are small.

## Re-check at `befc8e3220172b418bd257405be6f3b16a69697f`

Read: the two fix commits only. CI at that commit: green (`ci`, `book-e2e`, `graph-diff`).

- **S1 closed**, its question too. With a check, all an answer does except its policy, hours, check and other replies reads "If passed, ..." (`mobile/app/author/build/talksaid.ts:55`, `:86`). An answer without a check reads as before.
- **S2 closed.** A line that `extends` another keeps its plain form.
- **S3 closed.** An unwritten line for a failed test stands open at once.
- **S4 closed.** Each break it lists now fails a test. The old whole-block scroll, planted in `arrive.ts`, fails the phone test with "what was pressed moved".
- **N2, N3, N4 fixed. N1 and N5 not taken**; they do not hold the merge.
- **S5 (should-fix, docs only, new)** `docs/system/book-ui.md`, `docs/design/builder-words.md`: both files were reformatted whole, 108 lines replaced for about ten of this slice's wording. `.prettierignore:1` keeps Prettier off the docs. It also changed what the spec says: the separators at `docs/system/book-ui.md:1433`, `:1524` and `:1542` were ` › `, ` + ` and ` · ` with their spaces, and are now written without. A builder following them would join `a·b`, where the app joins `a · b` (`mobile/app/author/build/combat.tsx:40`). Fix: take both files from `29a763b09` and put back only this slice's lines.
- **N6 (nit)** `mobile/app/author/build/talkpage.tsx:208`: with `Show every answer` on, a press on a low answer shuts those above it. Chrome holds its place by scroll anchoring. With anchoring off, the pressed answer goes from 341 px to -63 px on a 390 by 560 page, out of sight. A minimal page in headless WebKit did not hold its place either, so a phone's Safari may do this; the app itself was not run there.
- **N7 (nit)** Three planted breaks no test catches: `availability` or `narration_variants` taken out of `ALWAYS` (`talksaid.ts:55`), so that hours read "If passed, offered only ..."; `press` playing the answer without asking whether every answer was shown; `lineWords` giving the label again (`conversation.tsx:56`), which brings N4 back.

Ran: the talkpage, talksaid, person, sheetuse, item, dialogue and parts tests, 68 pass. 17 breaks planted one at a time against the first three and dialogue, and undone: 13 caught, N7 has the other four. The old scroll was planted against the phone test in headless Chrome.

Not checked: the whole suites (CI's); the app in Safari or on a phone; a screen reader.

Verdict: **APPROVE WITH NOTES**. Undo S5's reformat before the merge; it touches no code.

## Second re-check at `e0bb912c334ff3308e88834a0cc3542468479460`

Read: the one commit since `befc8e322`, two docs and no code.

- **S5 closed.** The reformat is undone. Against `29a763b09` each of the two docs now differs by two lines, all this slice's wording, and that wording agrees with the code.
- N6 and N7 stay as nits; they do not hold the merge.

CI when read: `graph-diff` green, `ci` and `book-e2e` queued. No tests run again, as no code changed.

Verdict: **APPROVE WITH NOTES** (N6 and N7). Nothing is left to do before the merge but CI.

# loka-mgcff.29: what is typed straight after a press is never lost, independent review (Build)

- PR #991, branch `builder/walk-typing`, reviewed at `8509fc225fb8af30cb577a0ec9fcecc13c5c432d`.
- Governing: [book-ui.md, author mode](../system/book-ui.md#author-mode-dev-only) (What is typed after a press is kept).
- CI at that commit: `ci` and `graph-diff` succeeded; `book-e2e` failed (`world`, "an answer starts a quest"). At `7f94716f1`
  `world` failed too, on "a cutscene and a reaction are made"; at `bb4dbd66d` it passed.
- Tried by real key presses in Chrome, mostly at 1280, on a copy of the showcase world.

## Must be true

1. Letters typed from the press on end in that page's first box, whole, in order, once, or are kept and shown. Fails: B1, B2, S1, S2.
2. Nothing lands in a wrong box, and keys meant for a button, a shortcut or the browser still work. Fails for boxes: B1.
   Arrows, Shift+Tab, Cmd+Z, Cmd+Enter and Cmd+K are right.
3. The capture and the held reload both end, and no surface shows an old build without saying so. Holds: the capture ended after
   answers of 14 s and about 8 s after a page that never came. An empty Name left with the cursor in it holds the reload (none in
   20 s) and the strip then says so; Checks and Playtest let it come and show the new build.
4. Undo takes back exactly what was made. Holds for an item, person, rule, cutscene and a room on an empty side.
5. Checks' walk goes on by Enter and Tab. Holds at natural speed and with saves of 3 s; its last line and a refused line: N1, N2.
6. The changed old expectations are true consequences. Holds, but for `leave()` in `build_world.ts`: B2.
7. It extends #986's box off sight, no second machine. Holds; nothing in `ahead.ts` found that could go.
8. Each browser test of the split `builder` job runs once, and `ci-green` waits for both parts. Holds.

Faults planted: no wait on `busy()` in `land`, `stale` always false, no `await last` in `runNew`, no Hold at the press. Each turned a
test red; the last one only `build_world.ts`.

## Findings

- **B1 (blocker)** `mobile/app/author/build/ahead.ts:171`, `:175`: words after Enter or Tab are written into the name.
  Search or Project, New room, then without a pause `Old Cellar`, Enter, `Dust and barrels.`: the file's name is
  `Old CellarDust`, its description is `~`, and `barrels.` stays in the Name box. New quest, `Old debt`, Enter, `Pay the miller.`:
  the name is `Old debtPay t`, the rest is lost. Also at 390, and when the author pauses 1.5 s first. On these pages the next box
  is drawn as a closed button, so there is no later box and `?? on` goes back to the one just left. A rule's or cutscene's
  one box takes `alpha`, Tab, `beta gamma` as `alphabeta gamma` in the same way. The spec says Enter or Tab goes on to the next box.
  On main those words went nowhere, but no wrong name was written. No test types a second phrase on these pages.
- **B2 (blocker)** `mobile/app/author/build/hold.ts:18`, `mobile/app/tests/build_world.ts:43`: a press soon after leaving a new page can be
  lost to the reload that leaving lets go. The developer reports reproducing it and is fixing it. Seen here too: New quest,
  6 s, a name, `＋ Add to it`, then `Time limit`: no limit was written in 3 of 6 tries. Add an item, 5 s, close its page untouched,
  Add a person at once and type (compile slowed by 2 s): in 1 of 8 the person was made, its page did not open and all letters
  were lost. The added `quiet()` in `leave()` steps round this. Main loses presses and letters to a reload as well; the quest
  steps were not compared with main to the end. The red `world` job fits this cause, which is not proven.
- **S1 (should-fix)** `mobile/app/author/build/hold.ts:18`: New room from Search, 6 s, `alpha`, Tab, `beta gamma`: the name is right, but the
  reload comes as Name is left, and Description opens later with nothing, `g` or `gamma` (3 runs). With Enter instead of Tab
  all of `beta gamma` goes nowhere, for an item, room and quest: the PR's own "known and left". Main loses words here too.
- **S2 (should-fix, may follow)** `mobile/app/author/build/ahead.ts:98`: kept words come back with the cursor before them. Add an item, `alpha`, then
  Escape, a click elsewhere or another page before it comes: Name shows `alpha`, and typing on gives ` zetaalpha`.
- **S3 (should-fix, may follow)** `mobile/app/author/build/ahead.ts:143`: refused while the author types on, the letters after the refusal go nowhere or into
  Search, and a Space presses the button again: `a tin whistle dented and old` came back as `a tin whdented and old`. Main loses all of it.
- **S4 (should-fix, may follow; the same on main)** `mobile/app/author/build/roomedit.tsx:194`: Add an item, then a person while the item is still being
  made: the person is never made, nothing says so, and what is typed next goes nowhere.
- **N1 (nit)** The walk's last line, `oil lamp`, Enter, `more words`: the name becomes `oil lampmore words` (known and left).
- **N2 (nit)** A refused line in the walk while typing on: `tin`, Enter, `Cold and dented` gives a name such as `tinand dented`. Main is worse.

## Not checked

The map's way to make a room; paste, é, composition and the walk at 390 by own runs; another window or tab taking the focus; Safari,
Firefox, a real phone; the owner's own world. After Escape in an empty Name no reload was seen in 10 s: not explained.

Verdict: **CHANGES REQUIRED**

# Second look

Reviewed at `2c179992680f54eafed455aaa1995e391bffe095` (merge base `6ebcd2f24e186b03b3f53830c3b37e6193897a73`), the whole diff. CI at that
commit: `ci`, `book-e2e` and `graph-diff` succeeded, both `builder` parts included. Tried by real key and mouse presses in Chrome, on a
copy of the showcase world; main was run beside it where a finding turns on it.

## Open items

- **B1 fixed.** Room (1280, 390) and quest by Enter, a settled rule and cutscene by Tab: the name stays whole; with no next line the words go
  nowhere, as ruled.
- **B2 fixed.** With the processor slowed six times at 1280, all 9 presses that were tried hit their button and wrote once; 3 more
  runs stopped in the probe before the press. At 390 by the PR's own test only.
- **S1 fixed. S2 fixed** (`alpha zeta`, cursor at the end, both widths). **S3 fixed** (`a tin whistle dented and old`, whole).
  **S4 fixed**: the second Add is refused aloud, both widths.
- **N1, N2 fixed by the PR's own walk tests**, green in CI; not run again by hand.

## Looked at hardest

1. `latest.ts`: after an outside change each later save was refused (409) and nothing was overwritten, with and without a reload waiting.
2. A waiting button after a refused save, after leaving, after Undo and pressed twice: never on a wrong page, never twice.
3. An empty Name with the cursor in it holds the reload without end, by the ruling; the server compiles, Checks follow, and Playtest
   reloads into the new build. Without a cursor in a box, presses without pause let the reload come at 6.5 s from leaving the box. A mouse
   button held down holds it till let go.
4. No press and no letter lost with the slowed processor; the misses seen were the probe's.
5. The 32 px shift of the menu was not reproduced on either side, so it is not shown to be on main. Main's menu also moves after a
   reload (6 runs each); the branch was not seen to be worse.
6. By reading: only the dev cartridge's web branch calls the new `reload`. No release bundle was built.

Faults planted: the overlap check and the chain in `latest.ts`, `go = undone`, the 5 s limit, `hold.on()`: each turned a node test red.
`if (!busyNote) turn = press;` removed stayed green (N3).

## Findings, none holding the merge

- **S5 (should-fix, may follow)** `mobile/app/author/build/ahead.ts:107`: Add an item, `alpha tin`, Tab or Enter, `beta gamma delta`, then a
  click on a blank spot before the next box opens: the description stays an unsaved draft (typed at once, name and words stay as one
  draft). It shows in its box, Checks says `alpha tin (2 of 2): description not saved.`, and going into the box and out saves it. The PR
  text names this only for another Add. Main loses or cuts the words in the same steps.
- **S6 (should-fix, may follow; code not changed here)** `mobile/app/author/build/undos.ts:19`: Undo the last of two steps; when its compile reloads the
  page before the earlier step's chip shows, that chip is gone. Seen in 2 of 3 runs of one batch at 390, in none of the runs made
  for it. Recent can still undo the step. The cause is from reading; not run on main.
- **S7 (should-fix, may follow; the same on main)** A line changed outside while the author types in it: the page shows the outside words and the
  typed ones stay only in the draft, with no alert. From a second tab: refused aloud, but the second tab's words are gone.
- **N3 (nit)** `mobile/app/author/build/roomedit.tsx:229`: no node test fails without this line; the browser tests were not tried. A double-tap
  behind a saving field might then say `Not written` though the first press wrote. Question: `turn` is never cleared, so can a
  later press of the same button while busy be dropped without a word?
- **N4 (nit)** `mobile/app/author/build/Build.tsx:92`: `Saving paused while you type` also shows with the cursor in an empty box and nothing typed.
- **N5 (nit)** `mobile/app/author/build/fieldstyle.ts:67`: a doc comment left without its code.

## Not checked

Safari, Firefox, a real phone; paste and composition again; the map's way to make a room; the PR's "red once" counts; a release bundle.

Verdict: **APPROVE WITH NOTES**

# Last re-check

- Reviewed at `a5b04d6004ad4e9ddfd608abd0b82955d5bc101b`: only `2c1799926..a5b04d600`.
- CI when this was written: `graph-diff` succeeded; `ci` and `book-e2e` still running, no job failed. Pending jobs included both `builder` parts and `world`.
- Run here: the build, hold, queue and roomedit node tests (56 pass), the app's type check (clean), and throwaway probes, since deleted. No browser.

1. **The two sentences: neither untrue once messages settle.** 20,000 random runs of two windows sharing one Hold (type, leave,
   the command, an edit, late messages): the box sentence showed only with a box typed in, and leaving it always brought the update;
   `Updates paused` showed only while held, and leaving the box never ended it. By reading: while our own release is on its way
   the box sentence stays for that moment. Not simulated: a window killed without saying so; by reading, `Updates paused` then
   stays, truly, and only closing every window ends it (not changed here).
2. **`pinned`: nothing needs it.** `Pause or resume updates` switches both ways. It does not end another window's pause, as before.
3. **`turn`: a later press of the same button is not dropped.** In 1,500 random runs (2,388 presses) every same-button press dropped
   in silence came while that button was already waiting or running. Without `if (!busyNote) turn = press;` the new queue test
   goes red, and it alone. Four faults planted in `paused` and the choice of sentence each turned a test red.

N3, N4 and N5 are closed. S5, S6 and S7 stand as filed.

- **N6 (nit)** `mobile/app/author/build/roomedit.tsx:221`: a second, different press can be dropped with nothing said. Sure, by node
  probe. Two causes: behind two saving fields `next` runs twice, and the second time `pressing` is empty, so `Remove` then
  `Move up` on one list count as one button (behind one save the author is told); and `Remove` on two rows of one list has one
  name. The first press is done, the second is not. By reading, main says nothing in any of these cases.

Verdict: **APPROVE WITH NOTES**

# Re-check after the red CI

- Reviewed at `6b71449038aeb69487f713c733cd919d7a0e552b`: only `a5b04d600..6b7144903` (12 commits, 17 files).
- CI: `builder (build)` **failed** (run 52508807734): B2 below. The scripts chained after `build.ts` in that job, the changed
  `build_tab.ts` among them, did not run. `builder (typing)`, the job that was red before, had not finished. All other jobs passed.
- Run here: the press, queue, hold, build and roomedit node tests (62 pass), the kernel's `author.test.ts` (5 pass), both type
  checks (clean), six mutants, throwaway probes. No browser: the computer was on a low battery.

**B2 (blocker, a regression of `597cd70b9`)** `mobile/app/author/build/back.ts:44` (with `:23`, `:41`, `:54`): a box that was only
left is now stored over a reload too, and its old cursor is put back when it next takes the focus, also when its whole value was
just selected. What is typed then goes into the old value instead of replacing it. A replay of the failing CI case on the real
module: the box holds `700`, `800`, `-1` with the `back.ts` of `a5b04d600`, and `700`, `700800`, `700800-1` with this one, so
`It is 0 or more.` never shows. For the author: a number is saved and the page reloads; a number typed next is refused or not
saved, so its draft stays; Tab away and back, and type: 700 then 800 gives 700800, which is saved if the field allows it. Sure of
the logic (probe and CI); that Chrome's own Tab selects before `focusin` is from knowledge, not run. Not affected: a number with no
draft, and a mouse click.

The causes:

1. **Caret: real; mended for a box come back to, but the mend brings B2.** `d346a370e` and `b7c6c50f4` make the redraw certain, so
   the caret case is stricter. They also wait past another fault, N7.
2. **Search: real, mended by reading.** The press on a result is kept by the wait for a busy page (`hold.ts:32`); `9e6a4b1c0` and
   `6b7144903` keep only the words. The browser proof is in the unfinished job.
3. **Refused ending: real, mended.** `release` waits for the last save's compile. Without that the kernel test goes red.
4. **Second of two presses: real, mended in logic.** Its browser proof is in the unfinished job.

The hard looks:

- **Saving:** 20,000 random histories (writes, late reads, outside changes, files put back) against a model server that refuses a
  stale hash: no outside change overwritten, no file refused for good.
- **`2bdf416c3`:** by reading, no accepted write or outside change can miss its reload: every save ends in a compile, a failed one
  too, and the parked build is written then. Saves without a pause only put it off.
- **The waiting reload:** ends within about 6 s with every timer late or keys without end; at once when the page is hidden. Only a
  box typed in (the Hold) or a mouse button held down keeps it longer, as before.
- **Tests:** mutants of `anew`, `newest`, `release` and three of `oncePaused` each turned a test red.

- **N7 (note)** `mobile/app/tests/build_typing.ts:293`: the test's own comment says a key pressed as the page's update lands after Enter
  is taken with the box; the case now waits past that. Not compared with main.
- **N8 (question, from reading)** `mobile/app/author/build/latest.ts:26`: a write that clears a box is not recorded. Type a word, leave, clear
  it, leave, all before the file is read again: can the redrawn box show the word again for that moment?

S5, S6, S7 and N6 stand as filed.

Verdict: **CHANGES REQUIRED**

# Re-check of B2

- Reviewed at `ea6c07badf52b8a329cadc648c463a14ce810ada`: only `6b7144903..ea6c07bad` (2 commits, 3 files).
- CI (run 52515287407): `builder (typing)` passed. `builder (build)` **failed**: B3 below. `ci-green` is red with it; the rest passed.
- Run here: the back, press, queue, hold, build and roomedit node tests (63 pass), the type check (clean), three mutants, a
  throwaway probe. No browser: the computer was on a low battery.

**B2 is mended.** A box that takes the focus with words selected keeps that selection, and its older caret is forgotten. The replay
of 700, 800, -1 gives those three values, with nothing, a redraw or a reload between them. Tab, click, double click, a number with a
refused draft and a box with nothing selected are right, by reading and probe. Each of three faults planted in `taken` turns the new
`back.test.ts` red. In CI the case now passes the line where B2 stopped it.

**B3 (blocker, cause not found)** `mobile/app/tests/build.ts:165` (waiting at `:99`): the same case stops one step later. `900` is
sent, the test's route makes it `-1` on its way to the file, and `Checks 1` does not show within 30 s. The step passed at
`a5b04d600` and has not passed since: at `6b7144903` B2 stopped the case before it. No earlier `ci` failure looked at shows this
timeout. So a regression in `a5b04d600..ea6c07bad` is possible, not proved; two readings did not find it. For the author it could mean
that a compile which fails after a save is not counted on Checks. To settle it: run this case alone in a browser and print, at the
timeout, the Checks chip's text, the drafts kept and the server's last news. `build_phone.ts`, `build_rows.ts` and `build_tab.ts`
come after it in the job and did not run on this head.

**N7 does not hold the merge; a follow-up** (`mobile/app/author/build/hold.ts:28`). From the code, not measured: the author saves with
Enter or leaves a box, goes into another and types nothing in it until the compile lands. The page's update takes the cursor out;
letters typed from then until the reloaded page draws go nowhere. They do not appear, Build does not keep them or say so, and they
reach no wrong thing. A box with one letter typed already has the Hold and loses nothing. Main has the same gap; this PR adds its wait to
it: almost nothing for an author at rest, at most 5 s for one who types on. So it is somewhat worse than main for that one, and the
PR text says so. Smallest mend: in `oncePaused`, reload at once when the update has taken the cursor out of a box, as main does.

**N8: agreed**, by reading. The cleared word can show for a moment and is not saved again: a write needs a draft.

S5, S6, S7 and N6 stand as filed.

Verdict: **CHANGES REQUIRED**

# Re-check of B3

At `5b727665631a3ef9812aa9872fa4e7bc5dfc61fa`; only `git diff ea6c07bad..5b7276656` (the caret) was read.

**B3's cause: the account holds by reading.** The old caret was put back at `focusin`, before the browser showed the
selection it was about to make, so `900` over `-1` became `-1900`, refused in its box and never sent. This corrects the
last section, which took the selection to be readable at `focusin`. `builder (build)` has to prove it.

1. **Every box that keeps a caret:** yes. Form and picker boxes get it from the ref in `focusing()`'s props, once, as
   they are drawn (`formwrite.ts` `start`); the one box that takes those props one by one is the picker, now with the
   ref (`world.tsx:388`). The Book's line still gets it at the focus, and only after a reload. Search keeps no caret,
   before or after this change. Nothing moves a form's or picker's caret on a focus, click or selection.
2. **A box drawn anew under the typing:** right by reading. Each letter's `input` records the caret before the redraw,
   and the ref runs after the autofocus. A redraw that keeps the box does not run it again.
3. **`5b7276656`:** right, and needed: without the ref the picker's test goes red.
4. **Tests:** 24 pass in `back`, `world` and `formkeep`; the type check passes. Seven planted faults each turned one red:
   the caret set again at the focus (two ways), only the reload's or only the last caret kept, a letter not recorded,
   the caret always at the end, the picker without its ref.

No new finding. N7, S5, S6, S7 and N6 stand as filed. No browser was run (battery at 1 %).

Verdict: **APPROVE WITH NOTES**, if CI is green on this head: `builder (build)` through `build_phone.ts`,
`build_rows.ts` and `build_tab.ts`, `builder (typing)`, and `ci-green`. They were pending when this was written.

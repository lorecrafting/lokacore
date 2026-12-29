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

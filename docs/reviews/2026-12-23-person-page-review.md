# loka-hcnlh.184.14: a person's own page, independent review

- PR #939, branch `builder/person-14`, reviewed at `683c89839cffd1bf44c0d955ba6a2edf82dfa1cf`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Schedule; Combat; Shop and service; What opens where), [builder-words.md](../design/builder-words.md), [book-ui.md](../system/book-ui.md) (person bullets).
- CI at the head: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. Each Add does what its label says, and what it writes compiles or the page says what is still missing.
2. An hour reads as a room, a walk or cases ending in one plain `Otherwise` room; only its rooms are picks.
3. `by their schedule from 6:00` names the hour the engine last acted on, the hour itself included.
4. The compiler's refusals (a spawned person with a day or an attitude, a child whose parent may hold the part) are never offered.
5. Other kinds' sheets and quests' pages draw and write as before.
6. No Add writes a word a player reads but `~`; labels are plain tool words.

## Findings

- **B1 (blocker, test only)** `kernel/ts/test/now.test.ts:152-156`, for `scheduledAt` in `kernel/ts/play/now.ts`: with `h <= hour` broken to `h < hour`, `now.test.ts` and every builder unit test stay green. The cases ask at 10, 15 and 3, never at a listed hour. So broken, someone moved at 14:00 has no schedule line, or the wrong hour, until 15:00. The code is right today; one case at exactly 9 or 14 holds it. The PR body says every new rule was broken once and caught, but for one layout choice.
- **S1 (should-fix, before merge)** `mobile/app/author/build/form.tsx:233-234`, labelled by `mobile/app/author/build/order.ts:105`: `Add case` adds no case. On hour 20 with `[{loft, if fog}, hall]` it writes `""` at index 2, after the `Otherwise` room. The hall becomes a plain room in the middle, the new blank one the `Otherwise`, and the compiler refuses the file (`6[2]` is not valid here, on the compiled sampler). Picking a room for the blank one does not mend it, since `ordered?` in the compiler wants every entry but the last to be a case; the author must also turn the old `Otherwise` into `A room, with more`. The append is older than this PR, which gives it the label and the page. Put a case (`{room}`) before the last entry. `generic.test.ts:602-606` checks the label and never presses it.
- **S2 (should-fix)** `mobile/app/author/build/person.tsx` (`under`, `partAdds`), `mobile/app/author/build/generic.tsx:161` (`pair`): `Hostile if` on someone with an attack, or `＋ Add attack` on someone already hostile, writes a file the compiler refuses until `Words as they attack` is added too (`bad?` in `lib/loka/content/standing.ex`). The diagnostic is "`disposition` is not valid here", and nothing on the page names the missing field. Reproduced on a compiled sampler. `person.test.ts:210` holds that very state and checks the Add is offered. Bring `engage: ~` in the same write through `pair`, or say on the page what is missing.
- **N1 (nit)** `mobile/app/author/build/world.tsx:105`, `mobile/app/author/build/rules.tsx:41`, `mobile/app/author/build/order.ts:105`: these test `path[0]`, not the path inside the entry as `captions.ts` does. A person in an area's one file reads `From 6: inn`, then opens to `room key`, `walk`, `cases`, a typed room and `Add item`. Drawn. No committed cartridge has one.
- **N2 (nit)** no unit test fails when: an hour's `Remove` drops the whole schedule (`schedule.tsx`, untested before this PR too); captions ignore `at.entry` (`sentence.tsx` `headed`, `mechanic.tsx` `called`); `shop` sends a person in an area's one file to a page of their own (`person.tsx`, `!own`); the no-combat line shows before hit points are there (`person.tsx`, `under`); or a list's entries in an open part no longer fold (`formwrite.ts` `folds`). The code is right in each. The first would lose the author's work.
- **N3 (nit)** `Words while hostile` or `Arrests instead of attacking` added before `Hostile if`, and an empty `Drops` or `Immunities`, are refused until the next pick. An unfinished part, with the last two's message clear.

## Evidence

- `person`, `shop`, `here`, `generic`, `add`, `about`, `whynot` and `quest` tests 871 of 871; `now` and `allowed` 14 of 14.
- 24 breaks planted from green: 16 caught by the files concerned, one more (`(required)` on an Add) by the other builder unit tests. Seven pass every builder unit test: B1's, and N2's six (the captions are two).
- Every Add and schedule control on the page pressed in a throwaway test and its write read; the shapes compiled on a copy of `standing_sampler`. Compile: `Add attitude`, `Add resistances`, `Add schedule`, `It depends`. Refused: S1, S2, N3. Only `~` reaches a player.
- A write is not gated on compiling (`kernel/ts/play/write.ts` `change`): S1 and S2 leave the world not compiling until mended or undone; nothing written is lost.
- `scheduledAt` read against `kernel/ts/src/mechanics/schedule/daily.ts`; `npcs.disposition` against `standing.ex`: both agree.
- Not run: browser suites, the live page, screenshots. Quests' pages and other kinds' sheets: their unit tests and the diff, not looked at.

Verdict of the first round: **CHANGES REQUIRED**

## Re-check at `e23f283c2bba310a500f395c5220a8ab0e132e32`

One commit since the first round. The branch then moved to `ef79469ff35e014751cff44f0da136a00cf17e2b`, a merge of main (#940) only; B2 and N4 stand there by reading, its tests not run here. CI at the head: `ci`, `book-e2e` and `graph-diff` green.

| Finding | Disposition |
| --- | --- |
| B1 | Fixed. `now.test.ts:153` asks at 9; `h < hour` now fails it. |
| S1 | Fixed. `addCase` puts a case before the last; the shapes it writes compile on the sampler. Appending, or leaving out `when`, fails a test. |
| S2 | Fixed. The compiler refuses hostile with an attack and accepts it with `engage: ~`. The line comes and goes in the same write. |
| N1 | Fixed in `form.tsx`, `rules.tsx`, `world.tsx`. |
| N2 | The hour's Remove and the entry captions are now tested; the other three are named untested in the PR body. |
| N3 | Left, and said so. A nit. |

### New findings

- **B2 (blocker, test only)** `kernel/ts/play/seed.ts:121` (`engaging`): with `d.engage == null` broken to always true, every author and `blocks` test stays green. So broken, any write to a hostile fighter (their room, say) replaces the words the author wrote for `Words as they attack` with `~`. The code is right today. The comment over the test in `person.test.ts` names this break ("dropped or overwritten"), but only the drop is held, and the PR body lists four untested rules, not this one. One more row in the list in `blocks.test.ts` "only a hostile person who fights is given words as they attack" holds it: `{ attack, disposition: { hostile, engage: { prose: 'Ha!' } } }`. Tried: green on the code, red on the break.
- **N4 (nit)** `mobile/app/author/build/world.tsx:104`: with `at.entry` ignored again, every author test stays green, and the `Otherwise` room of a person in an area's one file is typed, not picked. Asserting that `The Loft` is offered after `Otherwise: The Hall` in the area part of `person.test.ts` would hold it.

### Do other writes change?

- `engaging` against the compiler's rule (`bad?` in `standing.ex`), 512 shapes: written words never changed, no accepted shape made refused, a person who extends another never touched. It drops `~` from an unattackable person, whose line the compiler refuses anyway.
- Through the page's own `pair`: an edit to another field of a fighter with the line, a hostile person with no attack, a person who extends another, an abstract person or one with no attitude goes out as it was. Writing the words, or removing the attitude, goes out as it was.
- `paired` and `engaging` no longer both run; `paired` only acts on an action's `outcomes`, which no person has.
- `Add case` is the only list `addCase` reaches; a case's condition is drawn as sentences. Breaking that length check, the kind check, or the one in `singular` changes nothing a test or the page shows.
- `[walk]` alone is refused by the compiler before and after `Add case`; not new.

### Evidence

- `blocks`, `now`, `allowed` 22 of 22; `person`, `generic`, `shop`, `add`, `quest`, `order`, `sentence` 854 of 854; every author unit test green.
- 19 breaks planted: 14 caught; B2 and N4 survive, and three that change nothing reachable.
- Not run: browser suites, the live page, screenshots.

Verdict of the second round: **CHANGES REQUIRED**

## Second re-check at `4280beb01b0aa7ba895f5370b29d0bdd0331f7dc`

Only `e23f283c2..4280beb01`, outside what #940 brought: the merge `ef79469ff` and one commit of five test lines. No code of this PR changed.

| Finding | Disposition |
| --- | --- |
| B2 | Fixed. The row is in `blocks.test.ts`; `d.engage == null` broken to always true now fails "only a hostile person who fights is given words as they attack". |
| N4 | Fixed. `person.test.ts` asserts `The Loft` in the `Otherwise` room's own picker; `at.entry` ignored in `world.tsx` now fails "an added case is one to fill in, and Remove takes one hour". |

- **The merge** is git's own result, with nothing edited by hand. `sentencepick.tsx` is main's, unchanged by this PR. `quest.tsx` and `book-ui.md` hold every line both sides changed.
- **Tests:** `blocks`, `now`, `allowed` 22 of 22; `person` 8 of 8; `quest`, `sentence`, `order` 38 of 38; the app type-checks.
- **CI at this head**, when read: `graph-diff` green, `ci` and `book-e2e` still running.
- Not run: browser suites, the live page, screenshots, the other author unit tests on the merged code.

No new findings. N3 and the untested rules of N2 stay as the PR body states them.

Final verdict: **APPROVED**

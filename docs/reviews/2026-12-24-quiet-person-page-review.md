# loka-mgcff.3: a person's own page in sentences, independent review (Build)

- Branch `builder/quiet-3`, PR #961, reviewed at `982084ddd9f4ddf4a295eb5e00a1b26f1ddb6676`, base `5aa75d077`.
- Governing: `docs/system/book-ui.md`, the paragraphs on a person's or item's own page (`:1245`, `:1246`, `:1282`); the open page design (since retired); `docs/design/builder-words.md`; mock-up `docs/design/build-quiet.html`.
- CI at that commit: green (`ci`, `book-e2e`, `graph-diff`).

## Must be true

1. Every sentence is true of any file the compiler accepts; what it cannot say in short, it does not say wrongly. **Fails: B1, S2, S4.**
2. Every value can be read at 390 px, and its press opens its own field or part. **Reading fails: S1.** The presses are right, one of them untested: S3.
3. Whatever the old page let an author do can still be reached. Holds.
4. Only a press scrolls, and never a reload; what is open belongs to the thing it was opened on. Holds.
5. Nothing reaches a player build. Holds.

## Findings

- **B1 (blocker)** `mobile/app/author/build/itempage.tsx:58`: a counted condition can say something false, even the opposite. `inWords` counts the single lines and looks only at the outermost group; it ignores `not` and nesting. Items use it too.
  - The shipped warden (`cartridges/toolbox_showcase/areas/low_wardle/npcs/warden.json`) is hostile when `any[all[A, B], all[C, D]]`. The page says "hostile when one of 4 things is true". One alone is never enough.
  - `not any[A, B]` says "one of 2 things is true", and `not all[A, B]` says "2 things are true": each the opposite. `not any[A]` drops its "not".
  - `all[A, any[B, C]]` says "3 things are true"; two are enough.
  - No test sees it: with the "one of" and "all" wordings swapped, the person, here, item, dialogue and add tests stay green. "Every person of the sample world is said" (`mobile/app/author/person.test.ts:336`) passes a stub in place of the condition's words.
  - Fix: count only a flat `all` or `any` of single lines with no `not` around it; give the rest a neutral wording. Test one nested and one negated case through the real wording.
- **S1 (should-fix)** `mobile/app/author/build/quiet.tsx:153` (used at `:88`): with the pencil off, a long value is cut off at a phone's width. The value sits on one line that may not wrap; only the pencil's style lets it. A name variant of 72 characters ("Hob the innkeeper, fast asleep over the bar with his cheek on the ledger") ends at 487 px of 390, its end unreadable, and its opening quote and full stop stand on lines of their own. With the pencil on it wraps. Shipped values fit. Join the punctuation to the value's last word only, or let the value wrap.
- **S2 (should-fix)** `mobile/app/author/build/personsaid.ts:40`: a person with `unattackable: true`, `hp` and `attack` compiles, and is said to have "20 hit points and can fight". They can never be fought (`docs/system/mechanics.md:897`). `unattackable` is not read at all. Likewise an `attack` without `hp` is not said.
- **S3 (should-fix, test only)** `mobile/app/author/build/thing.tsx:124`: with `|| spawned(...)` taken out of `reach`, the same tests stay green, yet pressing "a spawn" would no longer open `Everything else`, where that part is for a spawned person. The PR body lists "a spawned one" as seen failing; this half is not covered.
- **S4 (should-fix)** `mobile/app/author/build/personsaid.ts:18`: an inherited hour that depends loses its other rooms, against `book-ui.md:1245`. The compiler moves an hour's cases to `schedule_cases`, which the sentence never reads. A person holding only `extends: warden`, a name and keywords, compiled for real, gives "The Toll Gate from 13:00"; the warden's own page gives "The Toll Gate or Low Wardle Green from 13:00".
- **N1 (nit)** `mobile/app/author/build/personsaid.ts:41`: a maximum of 1 reads "1 hit points"; `times` in the same file handles it.
- **N2 (nit)** `mobile/app/author/build/here.tsx:2`: the header still describes the old page, "a line for each part".
- **N3 (nit)** `mobile/app/author/build/add.tsx:12`: two imports from `./person.tsx`; one will do.
- **N4 (nit)** `mobile/app/tests/build_phone.ts`: the check that a sheet opened at a part shows it while the page behind stands still (`book-ui.md:1282`) went with the old test. `parts.test.ts:57` still holds the scroll itself, not the page behind.
- **N5 (nit)** PR body: no `/code-review` result.

## Evidence

- At the head, the person, here, item and dialogue tests: 64 pass.
- Seven breaks planted one at a time and undone. Caught: an hour's rooms reversed; the add list left open after a pick; a second press that does not shut; punctuation said twice; the words shown twice on their own page. Not caught: B1's and S3's.
- B1's sentences come from the page's own code; the negated and the nested case were also seen on the real page at 390 px in Chrome, on a temporary copy of the showcase, as was S1. S2 and S4 come from the sentence code, S4 on a real compile.
- A newly opened sheet stays at its top at 800 and 480 px high, even with a part left open; pressing `Everything else` or `Combat` scrolls as meant.

By reading only: what the old page offered (remove placement, add a rule, `Fields`, delete, restock, quests offered) is all still reachable; the press listener is added once, on the web only, and does not touch the Book's own follow-to-end; `mobile/app/metro.config.js` keeps author code out of a production build, and this diff touches only author code, tests and docs.

Not checked: the whole suites (CI's); a real phone; a screen reader; Safari and Firefox.

Verdict: **CHANGES REQUIRED**, for B1 and S1 to S4.

## Re-check at `d591f2286`

Read: the fix commit only. CI: no run yet, the push was still going.

- **B1 still open in one shape (blocker, one line)** `mobile/app/author/build/itempage.tsx:59`: `all[any[A, B], C]` says "one of 3 things is true", though C must always hold; `all[any[A], C]` says "one of 2 things is true". `lines` gives a plain `all` at the root no line of its own (`kernel/ts/play/say.ts:110`), so an `any` that comes first in it looks like the root. Build's own `joined` (`say.ts:143`) writes this shape when an "and" is added to an `any`. No shipped public cartridge has it. Fix: `list.some((l) => !l.pieces || l.depth !== +any)`. Tried here: this shape then reads "a longer condition holds", `all[any[A, B]]` still "one of 2 things is true", and the tests pass. Add both as cases; the first fails without the fix. The other shapes tried, the shipped warden's and every negated one of the first review among them, are right.
- **S1 closed.** At rest the sentence is plain text with nothing held on one line. By the code and its test, not seen again in a browser.
- **S2 closed.** The three sentences are true. "They have no hit points, so nobody can fight them" agrees with the engine: `attackRefused` refuses such a person as `cannot_be_hurt`, and a hostile one without hit points never engages (`docs/system/mechanics.md`, combat). Correction to the first review: an `attack` without `hp` does not compile (`lib/loka/content/combat.ex:161`), so this sentence is only seen on a file the compiler refuses. "cannot be attacked" opens its own yes or no, with and without hit points.
- **S3, S4 closed.** N1, N2 and N3 fixed; N4 closed by the unit test.
- **N5 stays a nit, declined.** `AGENTS.md`, `docs/WORKFLOW.md` and `docs/PM.md` do not ask for it; `.claude/agents/developer.md:34` and `:38` do. It does not hold the merge.

Ran: the person, parts, here, item, dialogue and add tests, 72 pass. Seven breaks planted one at a time and undone, all caught: `reach` without the spawned case; the cases of an hour not read; `unattackable` ignored; values joined at rest; the `not` ignored; groups counted as things; the page behind scrolled too.

Not checked: a browser; the whole suites.

Verdict: **CHANGES REQUIRED**, for B1's one line.

## Second re-check at `6263b974561c41a069076abdda7db20540c02381`

Read: the one commit since `d591f2286`, two files.

- **B1 closed.** `mobile/app/author/build/itempage.tsx:60` has the proposed condition, and `mobile/app/author/person.test.ts:417` and `:418` hold the two shapes that read wrongly.
- Nothing else changed. N5 stays declined; it does not hold the merge.

Ran: the person, parts, here, item, dialogue and add tests, 72 pass. With the new condition taken out, "a condition is counted only where the count says it truly" fails; undone.

Not checked: a browser; the whole suites (CI's).

Verdict: **APPROVE WITH NOTES**.

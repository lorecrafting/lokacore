# Review: + Add here opens the new sheet before its writes, so the reload keeps it (PR #888, loka-hcnlh.161)

- PR #888, branch `builder/161-add-here-sheet`, reviewed at `feafbf9648d0645bcb164f63ef3dad29e8c8e6bc`. This is a Build behavior change: when a sheet opens, relative to a gesture's writes. The PM asked for a record.
- Governing: [book-ui.md, Author mode](../system/book-ui.md). Line 979: "a compile reloads the Book as usual: Build, the open sheet and its scroll are kept". Lines 1064-1067: sheets stack at most four, a fifth replaces the top, and "the stack and the top sheet's scroll survive a reload".
- CI at the head, reported once (`gh run list --commit feafbf96…`): graph-diff success; ci queued; book-e2e (the phone test) in progress, not yet green.
- Merge: `origin/main` is an ancestor of the head.
- `/code-review`: the developer ran it at medium. Findings 1, 2 and 4 are fixed. The dispute of finding 3 is upheld as N2 below.
- Verdict: **APPROVE WITH NOTES**.

## Must be true

These were drawn from the cited lines. I wrote them after a first read of the diff, not before it.

1. Once a person or item is made, its sheet is on the stack in `localStorage` before any reload that write's compile can bring. This must not depend on timing.
2. A gesture that made nothing leaves no sheet open for a thing that does not exist. Its refusal still shows.
3. Undo still names exactly the gesture's journal ids. A refusal fires no Undo chip.
4. The Book does not restore a sheet stack it did not have before, apart from the new sheet.

## Checks run

- **Root cause, not a wider window.** `open(sheet)` runs `set` → `keep(localStorage, …)` synchronously. The first `fetch` (`/new`) is then sent in the same task (`roomedit.tsx:235-236`, through `gesture` → `call` → `io.post` → `api`, with no `await` before the `fetch`). No reload can land between the two. The only reload is `App.tsx:79`, which waits for a new chapter hash, so for a compile and a Metro bundle. So requirement 1 holds deterministically, not "more often".
- **Other two-write gestures:**
  - `talk`, the Person sheet's Add dialogue (`thing.tsx:119-123`, `mapedit.ts:198-210`), runs `/new` then `/change` and opens `def:<file>` only after both. That is the same race. The PR names it as a follow-up, but I found no bead for it (open item).
  - Contents' New and the cutscene starter (`contents.tsx:46-63`), and `＋` room (`map.tsx:224-229`, `roomedit.tsx:191`), each make one `/new` write and open the sheet after its answer. `write.ts:183-217` answers once `mix loka.new` exits. The reload needs a compile and a bundle after that, so these sheets open first.
  - Join… (`link`) and barrier write more than once but open no sheet. A reload in the middle of either leaves half the gesture and no Undo chip. That predates this PR and is out of scope.
- **Undo.** `run`'s `was` and `saved(ed.last(), …)` are unchanged (`roomedit.tsx:113-119`). The new catch rethrows. A mutant without the rethrow goes red, so a refusal still returns false and fires no chip. `open` touches neither `undo` nor `KEPT`.
- **Tests.** `node --test author/build.test.ts`: 19 pass. The new test is deterministic: the mocked `/new` reads the persisted stack at the moment it is sent, which is what `install` → `restored(localStorage)` reads after a reload. Its expected values are literals.

| Mutant (`author/build.test.ts`) | Result |
|---|---|
| `open` after `ed.made` (main's order): the red control | red, "the reload keeps the new sheet" |
| no `close` | red, "the refused sheet closes" |
| always `close` | red, "a cut call keeps it" |
| `===` → `>=` | red |
| `close` with the wrong id | red |
| no rethrow in the catch | red |
| `mapedit.ts` `if (lost) done.push` (no `ids.length`) | red, "an unsent one closes" |
| `mapedit.ts` never pushes a lost gesture | red |

## Findings

- **N1 (nit): "kept nothing" can close a made person's sheet.** At `roomedit.tsx:237`, `ed.undoable() === was` reads "no answered call" as "unsent". Scenario: `/new` returns status 200 with a lost body (`api` gives `[200, null]`). `gesture` then sets `lost`, but `ids` is empty, so nothing is pushed. The sheet closes although the server made the person. I probed this by swapping the test's `cut` `/new` for `[200, null]`: the sheet closed and the test stayed green. A `/new` that throws a `TypeError` after reaching the server behaves the same. Reaching it needs another write's reload to cut `/new`'s body while the old page's JS still runs, so it is rare. Fix: soften the comment and the test's "unsent" label, or keep the sheet whenever `lost`.
- **N2 (nit; author-side edge, dispute of /code-review finding 3 upheld): a refused Add here on a full stack loses the Room sheet.** The stack `[a, b, c, room:hall]` becomes `[a, b, c, npc:npc_5]` when the sheet opens first. The refusal then closes it, leaving `[a, b, c]`. On main, a refusal left `room:hall` in place. That is also where the refusal would show.

## Open items (PM)

- File the `talk` follow-up (`thing.tsx:121`): it has the same shape, and the PR body names it but no bead exists.
- The unplaced-person case: a reload before `/change` is sent. It predates this PR, and I found no bead for it.
- book-e2e had not finished at this head when I reviewed it.

Verdict: **APPROVE WITH NOTES**

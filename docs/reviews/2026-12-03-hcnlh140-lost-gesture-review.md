# Review: an unanswered gesture write puts back nothing (PR #857, loka-hcnlh.140)

- PR #857, branch `builder/140-stale-palette`. Reviewed at `b5293272cbfb68251e29dd7caa992dd300191223`.
- Governing: [book-ui.md](../system/book-ui.md) Build: Undo (:995-998), Add mechanic "one gesture that one Undo takes back and a refusal undoes whole" (:1301), the map bar "each gesture is one step on the strip's Undo chip" (:1444).
- CI at the head (`gh run list --commit b5293272c…`): graph-diff, ci and book-e2e all succeeded.
- `/code-review medium`: reported in the PR body, with dispositions.
- Verdict: **CHANGES REQUIRED** (one blocker: a test gap; one should-fix; two nits).

## Must be true (written before the diff)

1. A refusal (the server answered not-ok) still undoes the whole gesture.
2. A write whose answer never came can't trigger a put-back that deletes what it may have kept.
3. What the gesture's answered calls wrote can still be undone.
4. Classifying a call as lost never hides a refusal, so a refused gesture never stays half written.

## Checks run

- Root cause confirmed in the code. The NPC starter takes the entry room (`starters.ex:7`), so `made` in the entry room writes `/change` bytes equal to the starter's. Undo's freshness check (`write.ts:176`) then passes for `undo 5` and deletes the file. In any other room, the landed `/change` makes `undo 5` a 409, so the bug needs the entry room.
- Callers: Book `roomedit.tsx` `run` (via `ed.*`), panel `mapwire.ts` `edit`/`map-undo`/`mapNewest`. No step catches a `call` rejection (no try/catch in mapedit or outlineedit steps), so `lost` can't leak into a later refusal.
- `bin/mutate_diff.sh origin/main` at the head (in a worktree with deps and `_build` installed): 3 red-narrow, the same as the handback's table.
- Red control: the new tests against main's `mapedit.ts` give fail 2, pass 1, as claimed. The `page.ts:11` cite holds.
- Hand mutants (kernel, mobile and panel tests that import mapedit):
  - `lost = e instanceof Error`: red (author_gesture_lost :56).
  - `if (!r.ok) { lost = true; no(...) }`: red (author_mapedit placement test).
  - **Swap :235/:236** (`if (!r.told) lost = true` before `if (!r.ok)`): **green everywhere**.
- `npm run -s test:world` on #855's head `3f89713b8` with this head merged locally: inconclusive. The first test timed out at 300 s before any Build step (a throwaway worktree with symlinked node_modules; simctl absent), and the other 10 failed on its missing page. This is not evidence either way; the PR body reports 10/10.

## Findings

1. **Blocker (test gap).** `kernel/ts/play/mapedit.ts:235-236`. Nothing pins the order of these two lines. Under the swap, a refusal without a JSON body is read as lost. Example: a route crash at `live.ts:259` answers `500` with a text body, which the Book's `api` (`page.ts:11`) turns into `[500, null]`. The earlier calls then stay on disk and are not put back, which breaks "a refusal undoes whole" (book-ui.md:1301), and every suite stays green. Fix: add a `{ ok: false, told: null }` case to `author_gesture_lost.test.ts:56` that expects `['new', 'change', 'undo']`.
2. **Should-fix.** `mapedit.ts:242-245` and `:260`. The same compile reload can land during `change`'s `GET /source`, which runs between `/new` and `/change`. The Book's `source` then rejects with a fetch `TypeError`. `read` never sets `lost`, so `undo([5])` deletes `npcs/npc_1.json`, which is the reported symptom in the next window over. The gesture stays whole, so no authored words are lost. Test `:56` pins this behaviour on purpose; the fix is the developer's choice.
3. **Nit (author-side).** `mapedit.ts:257`. In a room other than the entry room, a lost `/change` that lands leaves `done = [[5]]`. The panel's `map-undo` then gets a 409 on `undo 5`, `done` is never popped, and older map gestures can't be reached from the panel (Recent still can). In the Book, a lost gesture never shows the chip (`roomedit.tsx:99-105` calls `saved` only on success), so "leaves the gesture to Undo" (test :43) holds for the editor stack only.
4. **Nit.** `mapedit.ts:232`. A `TypeError` raised before the send, such as from `JSON.stringify` in `ask`/`api`, is also read as lost: nothing was written, but the earlier calls are kept, not put back. They stay on Undo, so this is not data loss.

`instanceof TypeError`: it matches fetch's network-error contract in every browser when navigation aborts a fetch. An `AbortError` is a `DOMException`, so it still puts the gesture back. Accepted.

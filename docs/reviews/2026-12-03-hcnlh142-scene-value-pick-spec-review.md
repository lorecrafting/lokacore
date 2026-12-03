# Review: Book UI ruling, a `.scene` line's value pick in Build (PR #859, loka-hcnlh.142)

- PR #859, branch `design/142-scene-value-pick`. Reviewed at `cfa2f1493be97e4da4dc16971eb32500b91e97d8`. Docs only; checked against #858 at `2f8b7c20031a713d0f1e6aa3e179cdd073a476d8`.
- Governing: [book-ui.md Long-list pick](../system/book-ui.md) (loka-hcnlh.66/.128), "A selected act", [cartridge.md Author preview](../system/cartridge.md#author-preview) `/set`.
- CI at the head: graph-diff succeeded; ci and book-e2e in progress when read.
- `/code-review`: not reported in the PR body (N3).
- Verdict: **APPROVE WITH NOTES** (no blockers, no should-fix, three nits).

## Must be true (written before the diff)

1. The bullet describes what #858 draws: which rows, where, the keys offered, their names and order, the caption, the present value, the write and its refusal, when nothing is drawn.
2. It defers to the loka-hcnlh.128 long-list pick and does not contradict it or "A selected act".
3. The keys match what `/set` takes (cartridge.md), and every cite resolves.

## Checks run

- 1 holds. `value.tsx` `valued` is drawn only when `open` (`scene.tsx` `{open && valued(...)}`), after the acts. It returns null when `VALUE` does not match. It calls `field` with the line's value, so the present value is picked. Writes go through `run(ed.call('set', ...))`. Person order is `ordered('npc', …)`, room first. For `then:` the order is `ordered('dialogue', …)`. `PLACED` is `.room`/`.items`, so no dialogue ranks near: the result is name order, with `end` named by its key. Only difference: the caption `Next scene`, which #858 changes to `Then`.
- 2 holds. The ruling defers names, order, the present value and the type-and-leave write to the long-list pick. "A selected act" (book-ui.md:1538) is met through that pick.
- 3 holds, but see N1. Cites checked: book-ui.md:1526-1534; `cartridge.md#author-preview` (`## Author preview`, cartridge.md:962; `/set` at :1048-1052); PR body `value.tsx:13` (`then: 'Next scene'`). The builder-words entry is at builder-words.md:164-166, not 155-157 as the brief says. "A nested set's has no scene file" holds: a nested set is a JSON dialogue (book-ui.md:1480).

## Findings

- **N1 nit**, book-ui.md:1527 "of the keys `/set` takes". #858 narrows these to `reachable(...)` (no other area's person or dialogue). `/set` itself has no area check: `scene_card.ts` `ids()` → `picks()`, and `write.ts:281` does not filter by area. A reader of the ruling would expect another area's dialogue under `then:`, but #858 leaves it out. Fix: "the keys `/set` takes that this file may name". Separately, #858's comment "/set refuses another area's key" (`value.tsx:21`, `scene.test.ts:452`) is wrong; that belongs to #858's review.
- **N2 nit**, book-ui.md:1529 "in name order". `end` sorts among the dialogues by its key. The JSON Links fold (book-ui.md:1477-1478) lists `end` after the dialogues. This is the designer's call; it is consistent with #858 as written.
- **N3 nit**, PR body: no `/code-review` result is reported. Add it in the fix round.

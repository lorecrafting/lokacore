# loka-kgd.225: a told line in another wording, second independent review

- PR #937, branch `kernel/varied-receipts`, reviewed at `77043b33c67d2e75906ca6d547693f47cab81cbb` against `7f57c5c49`.
- Governing: [Narration variety](../system/mechanics.md#narration-variety-and-visit-tiers-toolbox-row-w7), [dialogue skill checks](../system/mechanics.md#dialogue-skill-checks-toolbox-row-14), [save.md](../system/save.md).
- CI at the head: green (`ci`, `book-e2e`, `graph-diff`).
- Verdict: **APPROVED** (one nit, no change needed to merge).

## Must be true

1. Every accepted receipt the kernel can write for a meal, a bandage and an answer reads back, whichever wording was told.
2. The check picks the wording by the same rule the kernel told it by, once, also when an alternate has alternates of its own.
3. An older receipt is never read against another release's `alternates`.
4. The same command id returns the stored line.
5. A line the command did not tell is refused; nothing else is looser.

## A release whose `alternates` changed after a line was told

- A save is pinned to its release's content hash (`mobile/authority/local-story/authority.ts:97-102`). The game opens it with the one release it ships (`mobile/authority/local-story/session.ts:110`).
- Played: a meal told in another wording, then opened with a release where the list was dropped, grown by one, or only a text edited, and dropped again in dev mode. Each is refused as `pinned_release_missing` with a new game offered. The save's rows are unchanged, and it opens on its own release with the same line.
- So the told line never meets a changed list. This is no worse than before: main gives the same refusal at the pin, and on its own release main then refuses the save as corrupt, where this head opens it.
- If a build ever ships an older release beside the new one, the save opens on its own cartridge, so on its own list (`saves.test.ts`, "an app update reopens a save on its pinned release").

## Findings

- **N1 (nit)** `mobile/authority/local-story/varied_line.test.ts:20`: the comment says the test "refuses any other line there", but it forges only the key's own wording. A meal check that takes any listed alternate except the key itself leaves this file and four related ones green (24 of 24). The natural slip, the key or any alternate, turns `eaten` red, so the gap is small. Forging a second listed wording would close it.

## Played through SQLite and opened again

| Play | Main | This head |
|---|---|---|
| Meal, a status speaking after; alternates that have alternates | refused | opens |
| Riddle with a limit: wrong, wrong, right; and out of tries | refused | opens |
| Riddle without a limit: four wrong, then right | refused | opens |
| Riddle answer by a narration variant with alternates | refused | opens |
| Lesson, plain and by a variant, with alternates | refused, and still after a later command | opens |
| Bandage | refused | opens |
| Received item, with alternates; failed check's line, with alternates | not run | opens |
| The same without alternates: meal, lesson | opens | opens |

- Replay: the meal's invocation sent again after reopening returns `replay: true`, the same decision, and no new receipt.
- Chronicle: holds the told key for the meal, the riddle, the lesson and the received item. A bandage in a fight goes to the fight's log, with or without alternates.
- Forged newest receipt, on a meal, a right answer, a wrong answer and a bandage: another listed wording, an unrelated key, no line, another outcome and wrong participants are all refused. An extra line is refused on a bandage and a wrong answer. It opens on a meal and a right answer, where rules may speak; the diff does not touch that allowance.

## Evidence

- `varied_line.test.ts` and the related food, riddle, bleed, narration, pin, saves, shop and dialogue files: 62 pass, 0 fail.
- Planted breaks: the bare key for a meal, no line check for a bandage, the bare key also accepted for an answer, and the key or any alternate for a meal each turn their own test red.
- Looked at and dropped: a failed check on a choice that teaches a skill refuses its save, on main too. The compiler refuses such a choice (`OUTCOME_MISMATCH`), so no built world reaches it.
- Not run: the whole save suite (the author reports 672 pass), a rule's line after a meal or answer beyond the PR's own tests, a quest answer with a time limit, a swap, a phone save.

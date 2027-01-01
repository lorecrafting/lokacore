# loka-tf2yw.22 slice 1: a save opens when only words changed, independent review (save)

- PR #1038, branch `engine/save-survives`, read and run at `a8af3ba7be254174fe41977358493215ba283647`.
- Governing: [when only words changed](../system/save.md#when-only-words-changed),
  [design](../design/save-across-updates-2026-12-31.md),
  [way to release](../decisions/owner-decision-way-to-release-2026-12-30.md) item 3.
- CI at that head, seen once: `graph-diff` green, `ci` and `book-e2e` still running.

No wrong acceptance was found, and no save that opened before is refused. No blocker. S1 and S2 are small and should go in before the merge.

## Open

- **S1 (should-fix, reproduced)** `docs/system/save.md` "When only words changed", `lib/loka/content/scene_lines.ex:81`: some words are
  also keys. A hand-written choice with no ` #<key>` suffix is keyed by the slug of its label. In `identity_sampler`, correcting
  `- Ask their name` to `- Ask their names` turns the key `ask_their_name` into `ask_their_names` and changes the rules hash, so every
  save is refused over one typo. The safe side, but the section does not say it. Written as `- Ask their names #ask_their_name` the
  rules hash stays (run). By reading, Build's card writes that suffix itself; a hand edit does not. Say so in the section.
- **S2 (should-fix, reproduced)** `mobile/authority/local-story/authority.ts:107-111`: two things the spec says of the move have no test.
  With `repin` moved before `load`, the four test files stay green, and a damaged save in a release with new words is then written to
  before it is refused. With the result of `repin` not kept in `s.meta`, they stay green too, and the trace and the reports name the old
  release until the next open. Two assertions in `words.test.ts` hold both. The code is right today.
- **N1 (nit)** `docs/system/cartridge.md:98` lists words that "no rule does" read, but `kernel/ts/src/mechanics/commerce/rule.ts:63` reads
  one: a blank sale line picks the general line. Name the exception there.
- **N2 (nit, read)** same function: the blank path counts query steps and the written one does not, so a sale at the very limit of the
  budget could fault with `~` and pass with words. Not run. A release compile refuses `~`, so only a preview could meet it.
- **N3 (nit, reproduced)** `authority.ts:121`: with the words match tried before the exact one, the four files stay green. It matters
  only once an app bundles two releases that differ in words; today it bundles one.

## Checked

1. **Trust.** The release's `rules_hash` is computed from the cartridge whose `content_hash` the loader checked. The save's own is
   trusted as far as its `content_hash` already was. A pin without one matches nothing.
2. **Words.** With `text`, `title` and `meaning` given types of their own, `tsc` over the kernel shows one typed read in a rule, the sale
   line; a search for untyped reads found no other. Showcase play on 3 seeds with the words shuffled, all alike, very long, and all `~`:
   the saved rows compared are equal in all 12 runs, and the decisions differ only in the receipts of the 3 sales under `~`. Only one
   of the seeds reached a sale.
3. **The move.** One `UPDATE` in one transaction, after every check of `load`. The failed and the lost COMMIT tests pass.
4. **Refusals.** The author's refusal tests pass. With the text keys left out of the hash, 10 tests fail. Nothing is deleted.
5. **No code for older saves.**
6. **`c5_bleed_fixture.ts`** still tests what it did: its one reader takes an absent key as it took `undefined`. The test files that
   import it pass (43 tests).
7. **The seven `stories/live/*.sql`** equal main's but for `rules_hash`, and each hash equals one computed apart in Python, as does the
   literal in `saves.test.ts`.
8. **Preview and Build**, by reading: typed words go in as an overlay with no reload. When a build with new words does load, the save
   opens and the place replays as before.

Run here: `words`, `saves`, `release_pin` and `cartridge` tests (67 pass). `rulesHash` takes about 25 ms on the showcase under Node.

Not checked: Hermes or a phone, a process killed inside the COMMIT, the preview in a browser.

Verdict: APPROVE WITH NOTES

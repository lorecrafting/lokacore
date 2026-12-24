# loka-hcnlh.184.13: actions, spells, skills and statuses, independent review

- PR #948, branch `builder/spells-13`, reviewed at `e5357093fb7a6a70e69b5baaef62f3549345aea5`.
- Governing: [build-open-page.md](../design/build-open-page.md) (Spell, Skill, Status; step 13), [builder-words.md](../design/builder-words.md), [book-ui.md](../system/book-ui.md) (ability bullet), `lib/loka/content/spells.ex`.
- CI at that head: `ci`, `book-e2e` and `graph-diff` green.

## Must be true

1. A new spell compiles as written; a word the compile would refuse is refused with nothing written; a rerun changes nothing.
2. Add writes only `~` where a player reads.
3. Every field of the four kinds is reachable, and its caption says what the engine does with it.
4. Editing words writes to the text key's own entry, never over the key.
5. `Learned from`, `Given by` and `Cured by` name every source the engine honours and no other.
6. A spell is classed as a spell everywhere, an action never.
7. Other kinds' pages draw and write as before.

2, 6 and 7 hold as far as checked. 1 fails in S1 and N1, 4 in S2, 5 in S3; 3 holds but for N2.

## Findings

- **S1 (should-fix)** `lib/loka/content/starters/spell.ex:38`: the exemption for a spell's own file goes by file name, and `actions/1` lists an area's one file under the area's name. With `areas/lux.json` holding an action `nox` cast by `lux`, `New spell lux` is accepted and writes `actions/lux.json` and `facts.json`; the compile then refuses both actions, DUPLICATE_DEFINITION on `target.word`. Run. Build's `newRefused` lets it through too; Undo puts it back. Exempt by the action's own key, and add a test row whose area is named as the word (the present one uses only `areas/fen.json`).
- **S2 (should-fix)** `mobile/app/author/build/generic.tsx:279`: `words` is given by the file's kind, so an action, skill or status inside an area's one file gets none. With `"name": "k.name"` in `areas/fen.json`, the page shows `k.name`, and typing `Typed` writes `Typed` over the key in `areas/fen.json`; the words in `text.json` are left unused. In `actions/lux.json` the same gesture is right. Both run. The base does the same by reading, so no regression, but it is against book-ui.md's "words kept under a text key are shown and written there" and the PR body's "never replaced". Give the entry's own kind its words, or name the exception in book-ui.md.
- **S3 (should-fix)** `mobile/app/author/build/ability.tsx:47`: a source in the world's settings is dropped. A spell whose learned fact is set by `world.death_credit` (`kernel/ts/src/mechanics/combat/credit.ts:26-46` sets it true on the credited kill) reads "Nothing teaches this yet", against book-ui.md's "every thing that sets that fact to true". Such a cartridge compiles (a showcase copy); the page was drawn with a hand-made edge of the shape `reach.ts` gives. A line without a link is enough.
- **N1 (nit)** `lib/loka/content/starters/spell.ex:13`: with a fact `nox_known` already there of scope `realm`, `New spell nox` adds `player` to its scopes and the compile then refuses the spell, FACT_SCOPE_UNSUPPORTED. Run. An author's clash of names; Undo puts it back.
- **N2 (nit)** `mobile/app/author/build/abilitycaptions.ts:67`: an action outcome's `cues` is captioned `Noticed from rooms nearby`. The schema says they come from the actor's own room, only a `cue_perceived` condition reads them, and they are never shown.
- **N3 (nit)** `mobile/app/author/build/ability.tsx:33`: "A rule, an action, food or drink can." Of actions only a spell may hold `status.apply` (`spells.ex`), so an author who follows it on an ordinary action is refused.
- **N4 (nit, test only)** no test fails when `weathering` is dropped from what gives a status (`ability.tsx:107`), or when the guard that keeps a key from being typed over while `text.json` is unread is removed (`form.tsx`, `typed`). Tried against the ability, generic, project and whynot tests. The code is right in both by reading.

## Evidence

- At the head: the starter tests 31 of 31, `author/*.test.ts` 1329 of 1329, `tsc` clean.
- Nine breaks planted from green and restored, seven caught: a fact set to false counted as teaching; `cures` dropped; `words` not given; a spell classed always by its node; the command check, the `areas/*/actions/` search and the own-file exemption each dropped. The other two are N4.
- Starter on scratch cartridges: a fresh `lux` compiles with no warning. A taken key, an int `lux_known` and a `nox_known` that starts true are refused with nothing written. A rerun writes nothing for a spell in its own file in an area; for one inside an area's one file it is refused, nothing written. 13 words tried (`cast`, `say`, `look`, `take` refused; `north`, `get`, `wave`, `n`, `all` and others accepted): each accepted one compiles.
- Not checked: a browser, phone or screen reader; making, learning and casting a spell in one sitting; the kernel's own tests. Captions were read against schema and engine, not each played.

Verdict: **CHANGES REQUIRED** (S1 to S3, each small; no blocker).

## Re-check at `2be2d13c1` (the one fix commit)

- **S1 fixed.** `areas/lux.json` holding key `old` cast by `lux` is refused, nothing written (run).
- **S2 fixed**, and `words` on every entry of an area's one file writes nothing wrong. A copy of
  `speech_sampler`'s village (rooms, npcs, dialogues), half its words moved under text keys, plus items with a
  shared key and a key missing from `text.json`: each of the 26 words boxes was typed in. A key's words went to
  `text.json` under that key, `{prose}` words to the area file at their own path, one write each. An item, room or
  npc in its own file still shows the key on its Fields sheet: a difference between two pages, not a wrong write.
- **S3 fixed.** `world.death_credit` is the only place in the world's settings that sets a fact (`reach.ts:35`).
- **N2, N3 reworded; N4 tested; N1 left**, agreed.
- **N5 (nit, new), `spell.ex:41`.** `key != word` also exempts a spell in an area's one file. With
  `areas/fen.json` holding `lux` cast by `lux`, `mix loka.new spell lux` writes a second `actions/lux.json` and the
  compile refuses with DUPLICATE_DEFINITION (run); at `e5357093f` it was refused. Build refuses it first (run), and
  the `skills` starter does the same for a skill in an area's one file (run), so it is how starters behave already.
  If wanted: exempt only an action in its own file.

Evidence: `author/*.test.ts` 1330 of 1330, `tsc` clean, the two starter test files 31 of 31. Five breaks planted
from green, all red: the area file's `words`, the unread guard in `form.tsx`, the world row, `weathering`, and the
key in `holder`.

CI: none for this commit; it was not on the remote branch when checked (that was at `e5357093f`).

Not checked: a browser, phone or screen reader; making, learning and casting a spell in one sitting; the kernel's
suite.

Verdict: **APPROVE WITH NOTES**

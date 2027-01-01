# loka-v1wne.3 and .5: Skills keeps every learned word, independent review (GameView schema)

- PR #1046, branch `book/skills-words`, read and run at `68d4b9aa53eb4e976d01449a979f0274785560dc`; the fix commit
  `890b3e74de34fabe2e2917dc137ea1a5a87c6268` re-checked.
- Governing: [spell cast admission](../system/mechanics.md#spell-cast-admission-toolbox-row-29a),
  [word bar](../system/book-ui.md#word-bar), [skill tree details](../system/book-ui.md#skill-tree-details).
- CI at both heads: `ci`, `book-e2e` and `graph-diff` green.

## Findings

- **S1 (should-fix, reproduced; fixed)** `mobile/app/book/skills.tsx`: a fall from the ledge in Withy End raises climb to level 1 while it
  is untaught and locked. Skills read "Climb, level 1 — learned", Quill's page "You cannot learn Climb yet" with the need. Skills now
  reads "Climb, level 1 — locked." and the same need.
- **S2 (should-fix; fixed)** `docs/system/mechanics.md`, Admission, said an aimed spell is never in `spell_words`.
- **S3 (should-fix, by mutant; fixed)** `skills.tsx`, `ELSEWHERE`: nothing failed without `unsupported_capability`, the code the kernel
  gives a word in a room with no Cast.
- **N1 (nit; left by the PM)** `skills.tsx`, `Spells`: "one list open at a time" across two aimed spells has no test there; the rule is
  tested for the Combat page's lists.
- **Q1 (by reading; loka-v1wne.7)** lux with only a non-lamp at hand says "You can't do that here.", not its authored reason.

## Checked

1. **Contract.** `aimed` is an optional view field, allowed only on an unavailable entry. No command, rule or saved row changes, so
   `kernel_api` rightly stays as it is.
2. **Readers of `spell_words`** in kernel, Book and play tools: none offers, casts or speaks an aimed entry.
3. **Gates.** Use, lessons and policies still need `acquired`; only the page's words changed.
4. **Locked, practised and taught** reads as learned (unqualified, with its need, while `qualified` is false), as the teacher's page
   does; a test row pins that learned outranks locked.
5. **Mutants by hand.** At the first head five red, and three green: S3, N1, and the pick list's `pending` left out. At the fix three, all red: S3's, the locked
   branch off, and the locked branch taking a taught skill too.
6. **Browser at 390 px**, first head, also with text doubled by style: no sideways overflow, spell cards 342 by 48 at normal size,
   unavailable ones exposed as disabled; a press sends nothing and shows the reason.

Not checked: a phone, a screen reader, a Skills page already open when a fight starts, and cooldown, low mana, two targets, talk and
scene on screen.

Verdict: APPROVE WITH NOTES

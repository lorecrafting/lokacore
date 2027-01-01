# loka-zdq12.10: one spare copy of the save a day, independent review (save)

- PR #1041, branch `engine/spare-copy`, read and run at `149827cdce0b76c3f5eebb967ac58d93d34a1b1a`.
- Governing: [the spare copy](../system/save.md#the-spare-copy), [design](../design/spare-copy-2026-12-31.md),
  [way to release](../decisions/owner-decision-way-to-release-2026-12-30.md) item 6.
- CI at that head, seen once: `ci`, `book-e2e` and `graph-diff` green.

No kill, full disk or error was found that by itself leaves neither a good save nor a good copy, and no sound save was offered a copy
or Start over because something else failed. One finding must be fixed: a good copy can go without the player hearing of it.

## Open

- **S1 (should-fix, reproduced)** `mobile/authority/local-story/spare.ts:107-113`, `session.ts:280` and `:303`: the save is damaged or
  lost, and the good copy cannot be opened just now (disk full, I/O error, locked). `find` takes any failure for a refusal, so the page
  has Start over alone and no word of a copy; that press deletes the good copy. Met in play it is one confirm: Start over deletes the
  save and the copy at once. Seen with the three errors injected at the copy's first write, with SQLite's own full error
  (`PRAGMA max_page_count` on the copy), and with the copy held by a second connection's `BEGIN EXCLUSIVE`.
  Smallest fix: `find` passes over a copy only if it is `corrupt(e)` or the game refused it (`cause.kind`), and throws the rest;
  `reopen` and `startOver` then show that message without Start over, as for a full disk on the save itself. Tried in scratch (about 15
  lines more): the injected and `max_page_count` cases keep the copy, and the `spare` and `session` tests pass (20).
- **N1 (nit, reproduced)** `docs/system/save.md`, New game, "Where the damage is first met here … the page offers the copy": not when
  the file's header, the `save` table's page or the schema page is what broke. Then `replaceable` (`authority.ts:223`, not changed here)
  answers `pending`, and each Start over shows `start_over_pending` with no copy until the app is opened again; then it is offered.
  Nothing is lost. Say so in that sentence.
- **N2 (nit)** `docs/system/DIFFERENCES.md` row 5 cites `session.ts:307`, a closing brace; the delete is `:312`, as save.md has it.
- **N3 (nit, reproduced)** `spare.ts:54`: the clock set back a day and the app killed between the mark and the removal of the older copy
  leave two copies, and the older one, with the later date, is offered (1 receipt of 3). Too rare for code.
- **N4 (nit, reproduced)** `spare.ts:26`: with `fullfsync = ON` taken out of `write`, `spare.test.ts` stays green. Only a power cut
  could show it.

## Checked

1. **Kills.** 200 runs with a real SIGKILL at spread moments (168 landed before the step ended) in a copy, a restore (about half also
   killed in a second restore) and Start over, on a 6.5 MB save: always the old game, the offer, or the new game the player had asked for. The damaged save's bytes were in `.kept` after
   every restore.
2. **Errors.** An error injected once, and from then on, before each step of a first copy, a copy, a restore (three kinds of damage),
   a second restore and Start over (35 to 78 steps each), then a new start: a confirmed Start over aside, the old game or its copy
   was always there.
3. **Full disk.** A 24 MB volume filled to six levels, copying and restoring: the save whole, the copy offered again, and played on from
   once there was room.
4. **Passing faults on a sound save.** Nine error texts at each of 53 steps of an open: no offer, no Start over. By reading, the
   worker patch lets SQLite's own message through and relabels no passing fault.
5. **Journals.** Hot journals left beside `.b`, `.kept` and a missing save were not applied to the new files (`integrity_check` ok).
6. **Clock, hides, first install.** Clock back and forward a day; a hide with a COMMIT unsettled (no copy, the next hide makes it); no
   file, an empty file and an unmarked copy alone each start a new game.
7. **Speed** (M1, Node): the first hide of the day costs about 150 ms at 6.5 MB and 280 ms at 68 MB; later hides 1 ms. The copy is made
   only at a hide.
8. **Preview**, by reading and its test: it is passed no files, so it makes, offers and moves nothing.
9. **Mutants.** 12 by hand, as the tests name them: 11 red, N4 green.
10. **Packages.** `expo-file-system` is the `~57.0.7` expo already asks for; the lockfile moves that one entry up and adds the line.
11. **The two accepted differences** are true: `presenter.ts:262` covers the fight, the scene and the ancestry choice, and the closed
    book has its own Start over; damage met in play asks twice.

Run here: `spare`, `session` and the seven touched `mobile/app` test files, all green. Nothing to delete was found.

Not checked: a phone (expo's move and delete were read only), a power cut, a real browser, Safari.

Verdict: CHANGES REQUIRED

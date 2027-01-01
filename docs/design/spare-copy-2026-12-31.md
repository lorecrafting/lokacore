# One spare copy of the save a day (loka-zdq12.10, loka-oehox)

Design, approved by the PM 2026-12-31; [save](../system/save.md#the-spare-copy) is what is built. Owner: one spare copy a day, offered when the save is damaged
([record](../decisions/owner-decision-way-to-release-2026-12-30.md), item 6). "Mac" below is Node on an M1 with a
public save of 4,000 random showcase presses: 9.8 MB, 1,344 receipts. Nothing here ran on a phone.

**In short.** When the app is hidden for the first time in a day, SQLite writes a second file beside the save. The game
opens that file once; only then is it marked good, and only then does the old copy go. A damaged, empty or missing save
offers the copy on the page that today offers only Start over.

## 1. The phone's database settings

Nothing sets them today (no `PRAGMA` in `App.tsx`, `store.ts` or expo-sqlite 57.0.7's module). expo's own SQLite source
(3.50.3), compiled on the Mac with three of its flags, answers `journal_mode=delete`, `synchronous=2` (FULL), `fullfsync=0`.
So a killed app is safe. A power cut is not fully: iOS's plain `fsync` does not empty the drive's own cache.

| Setting, 150 commits of 6 KB (Mac) | Median | p99 | For |
|---|---|---|---|
| DELETE, FULL (today) | 0.6 ms | 10 ms | a killed app |
| DELETE, FULL, `fullfsync` | 15 ms | 21 ms | a power cut too |
| WAL, FULL, `fullfsync` | 5 ms | 11 ms | the same |
| WAL, NORMAL, `fullfsync` | 0.06 ms | 0.2 ms | never torn, but a power cut loses the last presses |

The game writes about 4 times a press and 4.5 times a second while idle. With `fullfsync` a press went from 3 to 62 ms.
**Set DELETE and FULL by name at open, and `fullfsync` only while the copy is written.** A power cut can then tear the save, and
the copy answers that. Not WAL now: it adds a second file to every delete and copy, and the web's file layer has no
shared memory for it. Only a phone can say what a commit and a full sync cost there.

## 2. How and when the copy is made

- **How:** `VACUUM INTO`, one SQL statement through the `Db` the store already has, the same on phone, web and in
  tests. It reads the save inside SQLite's own lock and refuses a malformed page. Killed at 60 moments in expo's SQLite, it
  left a whole copy or an empty one, never half.
- **When:** on the first hide of a day, after the pause is saved (`App.tsx:178`). No first page or press waits for it.
  It is one blocking call, so a player who returns at that moment waits for the rest.
- **Cost (Mac):** 46 to 63 ms to write with `fullfsync`, 130 to 175 ms to open it. In Chrome, on expo's web SQLite: 70 ms to write.
- iOS may suspend the app partway. The unfinished file is not marked and the next hide starts again.

Alternative: right after open, which needs no second opening. But an app that stays alive for days would make no copy.

## 3. A bad save never replaces a good copy

Two names, `<save>.a` and `<save>.b`. `PRAGMA user_version` holds the day of a good copy; 0 means not good.

| Step | If it stops here |
|---|---|
| 1. Remove the file under the name that is not good; set the save's own mark to 0 | the old copy is there |
| 2. `VACUUM INTO` that name | the same; the new file is unmarked |
| 3. Open it with `openGame`, the check every start makes | the same |
| 4. Mark it with today's number | two good copies; the newer is used |
| 5. Remove the old copy | one good copy |

A failure at 2 or 3 removes the new file without a word to the player; the next hide tries again. In a prototype,
a receipt that does not parse stopped at step 3 and a zeroed page at step 2; the old copy stayed both times. Step 3 matters: SQLite
finds no fault in the first of these.

Not caught: a wrong value that still parses and passes every check at open.

## 4. Updates

The copy has its own pin and opens like any save. Only words changed: its pin moves when it is opened. Rules changed: it is
refused as the save is, so it is not offered, and it stays. Opening a copy writes to it (its pin, the time away).
So the fit of loka-tf2yw.22 ([save.md](../system/save.md#when-the-rules-changed)) takes these steps before it changes a save. Step 3 first runs
SQLite's `integrity_check`, and its open tries the fit but does not write it: a fitted copy would already be changed. That copy keeps the old save until the next day's.

## 5. When it is offered

| At open | Copy offered |
|---|---|
| `save_corrupt`, or a file SQLite cannot read | yes, if the copy opens |
| No save in the file, or no file, and a good copy beside it | yes. Today this starts a new game without a word (`store.ts:108`); it will read as damaged |
| Another tab, worker timeout, full disk, I/O error, newer format, different rules, cartridge error, unconfirmed Start over | no |
| A kernel fault | no: the save is good (below) |

**Choosing it:** open the copy; keep the damaged file as `<save>.kept`; remove the save; `VACUUM INTO` the save's name;
open. Stopped anywhere, the copy is still there, and the page offers it again. `.kept` stays until another damaged save takes its
place or the player starts over. So a sound save that a check of ours refused by mistake is not lost.

**Setting it aside (PM, 2026-12-31):** expo-sqlite cannot rename a file. On the phone `expo-file-system` 57.0.7 does; expo 57 already
depends on it and builds it in, so it is no new native code. In the browser SQLite's backup call copied every save with a
zeroed inner page, but not one with a zeroed first page or one cut in half: there those two are lost.

**A kernel fault of ours (loka-oehox).** The story opens and the foot shows `Time stopped: <code>` with Start over under it
(`presenter.ts:69`, `lines.tsx:282`). For status `fault` it will show the approved "Your save is kept. Please don't
delete the app." and no Start over there; Settings keeps it, behind its confirm. The unbuilt effect outbox (`delivery.ts:102`)
throws without offering Start over unless its text says "malformed"; nothing to do until a rule emits effects.

## 6. What the player sees

The SaveError page with one more Control above Start over, and its line. Words for the owner:

1. **The button:** play on from the spare copy.
2. **The line under the headline:** the copy is from {day}, and what was played after it is lost.

No confirm: the line says what is lost before the press. An empty or missing save reuses "The save is damaged and cannot be read."
Start over keeps its confirm, which stays true.

## 7. Space, Start over, the author's preview

- Normally twice the save, three times while copying, one more while `.kept` exists. The worst save measured so far is 93 MB
  ([lessons](../lessons/mobile.md#performance)). Safari allows a file about 32 MB of growth per visit, so a larger copy should fail there
  and the old one stays.
- Names come from the save's name, so a second story has its own copy.
- **Start over removes the copies and `.kept`.** Otherwise a damaged new game would offer the old one. In place: after
  the new game is saved. Where the file is deleted: the copies go first, or the empty save would offer them.
- **The preview** (`devCartridge`) passes no spare to the session: it makes none, looks for none and offers none.

## 8. Build: one PR, about 120 lines of code and 220 of tests

New `mobile/authority/local-story/spare.ts` (copy, find, restore) and `mobile/app/spare-files.ts` (the files of each platform); `session.ts` (empty save, offer, restore, Start over);
`App.tsx` (names, settings, the hide); `SaveError.tsx`; `lines.tsx` and `Passing.tsx`; `save.md` and `book-ui.md`. Independent review, as it is an engine change.

| Test, on real files | Break it catches |
|---|---|
| A receipt that does not parse, then a zeroed page, on a new day | a bad save replaces the good copy |
| `SQLITE_FULL` while copying | the old copy is removed first |
| A process killed at each step of copying and of restoring, then opened | a moment without a good copy; a restore that cannot be repeated |
| Zero bytes, and no file, beside a copy; then with no copy | a silent new game; a first install refused |
| Restore, play on, reopen; `.kept` holds the damaged pages | the wrong run, or the damaged save lost |
| Each refusal in section 5 with a good copy beside it | an offer over a good save |
| A copy with other words, and one with other rules | an old copy never offered, or offered and then refused |
| Start over both ways, then damage | the old run offered in the new game |
| A fault status in the Book | Start over pressed on a good save |

Then the browser once (copy, damage, restore) and, with the phone build (loka-zdq12.1): commit and full-sync times, copy time
on hide, whether iOS lets it finish, and SQLite's damage messages there.

**Left out:** more than one day of copies, a list to choose from, going back to `.kept`, a word when a copy fails, export or
cloud, repair of a damaged file.

## Answers (PM, 2026-12-31)

1. On the phone no damaged save is deleted (section 5). The browser's loss of two kinds is accepted.
2. Start over removes the copies and `.kept`, behind its confirm.
3. A kernel fault shows the approved sentence and no Start over at the foot; Settings keeps it. Built with one exception: in a fight, a
   scene or the ancestry choice no Settings opens, so a rule that always fails would leave no way out; the foot has Start over there too.

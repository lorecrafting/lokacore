# The local Story authority and the save

`mobile/authority/local-story/` decides Story play on the phone and saves it in one SQLite
file per story. The world lives in memory; a rule only proposes; the host commits the changed
rows plus a receipt in one transaction, then adopts the result, then replies (ADR-072;
`authority.ts:1`). `invoke` is synchronous on one connection, so commands run one at a time.

## Opening a story

`openStory(db, releases, host)` (`authority.ts:76`) takes the bundled releases newest first
(each a content hash and a fresh world) and the host: its `kernel_version`, a random UUID per
call (`newId`), an optional account binding read once when a run starts, an optional clock
for latency, and an optional random source shaped like `getRandomValues` (`:57`). It opens the
save on the release its pin names, on one that differs from it [in words only](#when-only-words-changed), or on one that
[carries it](#when-the-rules-changed), under the
kernel_api the pin names (`INSTALLED.kernel_api`,
`kernel/ts/src/runtime/world.ts`, written into every new pin; loka-daha), or saves a fresh world of the newest release at revision 0 as
a new save: with a random source, under a world context and RNG seed drawn for the new lineage
(below), else the release's own fresh world.

A kernel contract change bumps `kernel_api`, so a save made under any other kernel_api (older,
newer, or a pin without one, from before loka-daha) is refused at the pin, and kept, unless the release
[carries](#when-the-rules-changed) it, on every cartridge, whether or not the cartridge's `at_least` changed; equality, not a range, as
[pre-production](../decisions/owner-decision-forward-development-2026-10-05.md) keeps no save
compatibility. A change bumps when an older save would no longer open in the new build, or its
saved rows would be read differently. A finished job leaving no row (loka-tf2yw.18) did not bump:
an older save opens and plays the same (one crow boundary aside,
[D8](mechanics.md#d8-crow-scavenging-selected-planning-contract)), so a bump would refuse every
existing save for nothing. Only an older build opening a newer save can refuse it, and it deletes
nothing by itself. Otherwise `save_corrupt` is only a damaged save. The
[dialogue hub decision](../decisions/owner-decision-dialogue-hub-2026-10-09.md) (item 2: pre-change
saves open as save corrupt) describes the behavior before loka-daha.

Saved quest rows require valid `DefinitionRef` quest and `StateScope` scope fields before
receipt recovery. Malformed fields are `save_corrupt` (in dev, `cartridge_error`, below); no quest is silently skipped. An optional `started_at` (toolbox row W23) must be a LogicalTime not after the saved clock, else `save_corrupt`; a row without it (an older save) loads and shows no hint.

Refusals, nothing written:

| Reply | When | New game offered |
|---|---|---|
| `unsupported_save_format` | the `save` row's format is `loka-save-vN` with N above 2 (a newer app's; checked first) | no: the player updates the app |
| `save_corrupt` | the head, a state row, the identity or the RNG does not parse; half a save (rows or receipts without their tables); whichever release the save is of (`fit.ts` `broken`) | yes, in place; reports and the trace survive |
| `save_corrupt` | SQLite says the file is not a database or a page is malformed (`store.ts:178`) | yes, but `newGame` throws: the host deletes the file (below) |
| `save_corrupt` | a file without any table, or no file, beside a good [spare copy](#the-spare-copy); without a copy it is a first install, and a new game | yes: the host deletes the file |
| `pinned_release_missing` | the app carries neither the release the pin names nor one with the same `rules_hash`, or the pin's kernel_api is not the installed one; and the save does not [fit](#when-the-rules-changed) a release that lists it | no: the save is sound and waits for a release that opens it, so the page says it is kept; a development build (the web and author previews, `renews`) still offers it, on the newest release |
| `cartridge_error` | dev only (`host.dev`: `?dev=1`, `bin/loka check`): the bundled cartridge does not load, its genesis or first screen throws (drawn before the save is opened, so nothing is written), or a save whose rows parse does not restore under it or fails one of its checks (`session.ts` `built`, `store.ts` `restored`); the reply's message is the error's own text, naming the file when the error does (a failed check drops the shared `malformed JSON: ` tag); a release reports these as above | for a save that does not restore, yes, in place: a fresh save of the same files, which it never touches; for a cartridge that does not load, build or draw, no: the author fixes the files; the Build strip stays above it |

### When only words changed

A save opens in a release whose words changed and nothing else ([way to release](../decisions/owner-decision-way-to-release-2026-12-30.md), item 3).
The pin keeps two hashes of the cartridge: `content_hash`, over all of it, and `rules_hash`
(`rulesHash`, `kernel/ts/src/content/cartridge.ts`), over all of it but its words. The words are three places, listed in
that function only: each `text` value (its key stays), `manifest.title` and each fact's `meaning`. Whatever is not listed
counts as rules, a new field or a new text key too, so a mistake there refuses a save and never lets one in.

Some words are also a key. A scene's choice with no ` #<key>` suffix is keyed by its own words
(`choice_key`, `lib/loka/content/scene_lines.ex`), so correcting a typo in it changes the key, and with it the rules, and
refuses every save. Keep the old key when you correct one: `- Ask their name` becomes `- Ask their names #ask_their_name`.

The artifact claims no `rules_hash`. The app works it out itself, from the cartridge whose `content_hash` the loader has
checked, when it writes a new pin and when no bundled release has the pinned `content_hash`.

1. With the same `rules_hash` and the same kernel_api the save loads under the new release, every check of the load included.
   Only the first screen's check (`checked`, below) runs after step 2: a save it refuses has its pin moved already, and is
   refused the same under either release.
2. Then one transaction sets the pin's `content_hash` to the new release's (`repin`, `store.ts`), so the trace and the
   story point reports name the release that runs. No row, receipt or head changes.
3. If that COMMIT fails or its outcome is unknown, the open throws and offers no Start over. The save holds the old pin
   or the new one, and either opens next time.

A press from before the change, sent again, gets its stored answer: a receipt is found by ids and digest, never by the
cartridge. Saved rows and receipts hold text keys, so an old line is drawn in the new words. A change of anything else is
refused, unless the release carries the save (below). Tests: `words.test.ts`, and
"a field nobody listed as a word" in `kernel/ts/test/cartridge.test.ts`.

### When the rules changed

A save opens in a release with other rules, or another kernel_api, only when that release **carries** it and the save
fits ([design](../design/save-across-updates-2026-12-31.md), section 4; `fit.ts`). So far only the showcase carries one.

**The list** is `releases/carries.json` in the cartridge's folder, written by [the release check](#the-release-check);
`App.tsx` bundles it with the cartridge. Each entry names an older
release's `rules_hash` and `kernel_api`, and `into`, the `rules_hash` of the release the kept saves were played in. It is
not in the cartridge, since it would change the content hash. The app works out its own `rules_hash` and ignores an
entry whose `into` is another, so a list left from an earlier release carries nothing. An entry says only that the pair
was tested: every check below still runs. The cartridge id and version must be the pin's.
`carriedInto` (`fit.ts`) reads the list, for the app and for the check alike. One wrong entry (not exactly those three
strings in their form, there twice, or of another `into`) makes it an empty list: no throw, and the save is refused and kept.

**The names.** The pin's `names` are the world's starting names in the order of their
[ids](../spec/conformance/numeric-profile.md): a name's place is its ordinal. In another release a saved name keeps its
place, and a new one goes to the end. So a new room cannot move the player.

1. **Try it in memory.** The release's world is built with the saved names and the new ones. The save gets the starting
   rows it lacks, as they are at its own clock, so no job is in the past. A container, a created thing and a job come
   with a new name only: play removes such rows, and an old one stays gone. A pool, a fuel, a liquid and a population's
   plan or slot is added wherever the release has one and the save has none. A new population starts with its first
   members; a new place in an old one fills in play. Then the old rows a changed number forbids are corrected (below).
2. **Check it.** Every check of an ordinary load, custody and `damaged()` always on, and the first screen; and no row of a
   job, an open choice or a population that the release no longer has. Then the time away owed now is settled, by the
   [clock](#durable-elapsed-sessions) every open uses, on a database that keeps nothing, and the checks run again.
3. **Copy it.** A [copy](#the-spare-copy) of its own is made of the save as it is, and read whole. Without one nothing is
   written and the open throws: the page says the save is kept, and offers no Start over.
4. **Write it.** The added and corrected rows and the pin (the release's hashes, kernel_api, lock and the longer `names`)
   go in one transaction. No other row, receipt or head changes. Then the save opens as any does.

A save that does not fit is `pinned_release_missing`, with nothing written. So is one without `names`, from before they
were kept. Damage SQLite finds while reading is still `save_corrupt`. A failed or unknown COMMIT throws and offers no
Start over: the save is the old one or the fitted one, and either opens next time.

So the author adds and changes, and never removes or renames. A removed room nobody is in opens; a removed thing, a
lowered population cap or a changed cartridge `version` refuses.

**A changed number** corrects what it makes impossible in an old row, and nothing else. A pool, an NPC's health, a fuel or
a liquid above its new maximum becomes that maximum. No value is raised, and one within its bounds stays. When the player's
pool recovers at another rate in the position he is in, or begins or stops to recover, the new pace starts at the save's
clock from the stored value. What it earned since the row was written is lost: the old interval, and so the amount, is
not in the save. A changed interval (`every`) at the same rate cannot be seen in the save: the time since the row was
written counts at the new one.

Still refused: a value below a raised minimum, a new thing in a container the player's save has filled, an NPC's hour
moved while its old one waits, `sight` given to a population that had none, and a first use of `knowledge`; while a
fight is open with moves lined up, a lined-up move taken out of the cartridge, or a queue made shorter than that list.
Opened as it stands: a player above a lowered carrying limit, who only cannot take more; a new thing on an NPC who is
dead in the save stays with him, out of reach, so a needed one goes elsewhere.

Tests: `fit.test.ts`, `fit_numbers.test.ts`, `fit_list.test.ts`.

### The release check

`bin/loka release <cartridge dir>` is run before each release, on the author's computer. It proves that the saves of
older releases open in this one and play on, and only then writes the list (`kernel/ts/play/release.ts`).

**What it keeps** is in `<cartridge dir>/releases/`, which is not content and is not copied into a new world: one folder a
release, numbered from 1 (the last is the last released), with the built cartridge and three saves of 0, 50 and 200
random presses made by that release, each gzipped; and `carries.json`. A private cartridge's lie beside its source, and
are as private. The showcase's are in git: `releases/1` was built from commit `fe2ec358a` by that commit's own engine.

1. **Names.** It stops on a name the last release had and this one has not: the cartridge's id or version, a definition, a
   choice, detail, outcome or role inside one, a value of a fact, or a text key. It prints names, never prose.
2. **Saves.** Each kept save must be of the release in its folder. It is opened in the new build with the list that would
   be written. Every old name must stand in its place, and every old row be there as it was, except for an amount whose own limit changed and that did not grow
   (`release_diff.ts`). Then the first page is drawn, and one wait passes the time of every job the save holds; then
   it is opened again. From the same save 200 random presses are played, as by [`bin/loka roam`](cartridge.md),
   opened again every 25.
3. **The list.** When all pass it writes an entry for each kept release, and keeps this release and new saves of it. A
   release with the rules and the kernel_api of the last one (words only, or a second run) keeps nothing new.

Anything else leaves the list as it was, names the save and the reason, and exits 1: the release waits. For a save that
does not open, the reason is the fewest changed definitions that must go back for it to open, by name and field. To stop carrying an old release, or to
forget a trial that never went out, delete its folder; its players' saves are then refused, and kept. A wait ends at a hundred game days: a job later than that, as authors
write for "never", is not met. Kept saves show only what they hold: a fact's smaller range, say, passes when none of
them holds a value outside it. The app reads the list beside the cartridge it is built with, so build it from the files this command
left: after any later change of the rules the list carries nothing, and older saves wait, until the command is run again.

CI runs it on the showcase and throws away what it writes. Tests: `kernel/ts/test/release.test.ts`.

### What reopen proves

Opening reads the head, the rows and the newest receipt, not the receipts before it (owner decision, [fast cold open](../decisions/owner-decision-fast-cold-open-2026-11-01.md)).
It refuses a row that does not parse or validate, a newest receipt whose id, actor or revision does
not bind to the head, a head clock behind the newest receipt, and a row that a listed check knows the
kernel would throw or hang on at the next command ([reopen principle](../lessons/storage.md)). A check asks whether a
row is damaged, never whether the rules may have made it so: a population's member and a patrol's leader stand in a room of
this world, whichever that is, because a hunt, a flight, a ferry, an arrest or a rule moves them (loka-t8yic). Not
checked: a damaged population row or job time, which opens and then faults. Each row check
(`mobile/authority/local-story/*-save.ts`, listed in `receiptRecovery`, `receipt-save.ts`) reads rows and the cartridge,
never a receipt. A `TypeError` at a row a loader reads is never a bad save: a bug of ours must not
offer to wipe one, so a malformed shape only edits reach is a plain fault with the save kept. The
first screen is read before the Book draws (`checked`), and a throw there says nothing of the save by itself: the
rows do. When one of them is damaged (`damaged`, `mobile/authority/local-story/shape-save.ts`: a row not of its
section's contract, a level below its pool's floor or written after the head clock, a quest, a status, a bound thing or
a met NPC that this world does not have, a holder that leads nowhere, a body in no room) the save is `save_corrupt` and Start over is the way
forward (`start_over.test.ts`, "a save with no body row"). It asks whether what a row names exists, never whether it may
be where it is: that is the rules' to say. When every row is sound, a limit or a bug of ours stopped the
page: a plain failure, the save kept and no Start over (`__tests__/cartridge-error.test.ts`).

Any other state row or older receipt that parses opens, whoever wrote it: a hand edit, a purse or a
shop's stock that no trade explains, wrong rows from a kernel or writer bug (they now persist and
later saves build on them), and a stale page from a bad restore (the next action saves on the wrong
state). Old receipts [do not all stay](#which-receipts-stay). `receiptHistory` (`receipt-history.ts`) still replays every accepted
receipt and compares the result to the rows, in tests only (`coldReopen`), on a save short enough to have
them all: that is the one check of rows against receipts, and it runs before ship. The numbers in it are held by the kernel's own tests.

Three reads at open or just after it touch older receipts:

- One text search over the commands for a cheat, on a release host: nothing but its receipt says a save
  used one, and such a save opens only on a dev host. It parses the matches alone (under 1 ms per
  1,000 receipts on the M1).
- The last shown narration: receipts newest first, until one has lines the Book can show.
- The [game trace](#the-game-trace) catch-up, bounded by its own cap.

Once open, the Combat page looks up the receipt that opened its fight, once a fight. One it cannot read (bad JSON
or a damaged page) counts as no known opener: a throw there would leave the player no page and so no start over
(`combat_opener.test.ts`, "a fight whose opening receipt is damaged").

The newest receipt is found by its rowid and then read by its command id, and the next invocation id is one
step on the receipts' other key: a few steps on each index however many receipts there are, and an index
damaged on that path refuses here, with start over, not at every press (`smoke.test.ts`, "a damaged receipt index").

This section wins over the sections below. They say what a save holds and what each COMMIT keeps
together; where one still calls receipt evidence `save_corrupt`, that is `receiptHistory`'s
comparison in tests, or the check of the one narration shown.

The session controller adds `save_corrupt` causes with the new game in place after a story
opens: a damaged row that stops the first screen
(`checked`, `mobile/authority/local-story/session.ts`), or a receipt response in the story's scope
that is not valid JSON or has a narration line without a key. A stored Read command
that is invalid JSON or has no valid target also follows this corruption path. A
successful readable-scripted action receipt also requires a valid committed Command bound to
`receipt.command_id`, the pinned scripted action's action, and exactly one root-caused
`action_completed` naming that action and its canonical detail subject. Missing or mismatched
evidence follows the same corruption path. This structured receipt derives detail identity for
replay and reopen, without a new row or transcript. Unrelated receipts retain ordinary routing.
Riddle Choose narration also derives its original speaker from the committed command's
continuation and the saved ChoiceRow, which persists after resolution. Command identity,
choice ID, row source/beat/roles, outcome and root resolution evidence must agree; riddle
wrong receipts instead prove a bank-valid wrong answer with no root mutation/event. Conflict
or missing evidence is `save_corrupt`, even if the pending choice is already gone. No new
save table, format or transcript is introduced.
SQLite read failures such as locks and I/O errors retain their storage-error handling. Any other
valid-JSON response of the wrong shape still opens; its replay is a `conflict`
([receipts](#receipts)). Tests: `saves.test.ts` ("an app update reopens a save on its pinned release; new games pin the
newest", "a save of an unknown format is refused with nothing written and no new game"),
`recovery.test.ts`, `start_over.test.ts`, `release_pin.test.ts` (the kernel_api pin), `open_catch_up.test.ts`.

During [pre-production development](../decisions/owner-decision-preproduction-compatibility-2026-10-04.md), old release/save
compatibility is not required. A save opens only when its release pin (content hash and kernel_api) is available or differs
[in words only](#when-only-words-changed); any other mismatch is explicitly refused, never silently migrated, retargeted or deleted.

The [active chapter cutover](../decisions/owner-decision-actual-chapter-cutover-2026-10-05.md)
uses a distinct save file from the old sampler preview. It does not migrate or delete that
preview; active-save mismatches still use the refusal and confirmed Start over above.

## Receipts

Scope `story/<lineage_id>/<character>` (`save.ts:121`). A receipt (`store.ts:36`) stores
the invocation id, the CommandId, actor, `intent_digest_version` (`loka-intent-v1`) and intent
digest, the resolved Command (null for a rejection before one existed), the revision (unchanged
for a rejection) and the DecisionResult. Replay (`mobile/authority/local-story/invocation.ts:50`): a known invocation id
with the same digest version, a response that validates as a DecisionResult and the same
intent digest replays `{saved, replay: true}` at its revision without deciding again; any
other known id is `conflict`. A fault gets no receipt (`:174`). A receipt leaves the save in two ways: when it is
[old and no reader needs it](#which-receipts-stay), and as a [coalesced tick](#durable-elapsed-sessions)'s clock-only row, which the next such tick replaces: the
absorbed id stops being known, so retrying that original span decides anew and stores a refused
receipt, not a replay. No production caller repeats a driver span (`elapsed.ts:142` starts each
at the current clock). Known answers: `kernel/ts/test/lantern_proof.test.ts`, `mobile/authority/local-story/lantern.test.ts` (the frozen
Lantern traces and the 11 adverse cases). The latter projects kernel values onto the traces'
vocabulary by the R6P P4b mapping ([archived ROADMAP](../archive/ROADMAP.md), R6P row) as
changed by Quest from dialogue: action `activate` is gone; action `talk` with no target is the
talk Bram's GameView offers now (`bram_offer` before the quest, then `bram`); continuations
`offer-choice:offer` and `proof-choice:talk` are the minted ContinuationIds of Bram's `bram_offer`
and `bram` choices, and narration ids follow them; outcome `accept` is the kernel's.

### Which receipts stay

The newest 1,000 stay whole (`WINDOW`, `receipt-keep.ts`: room to debug a player's report, not derived). Each
commit that adds a receipt judges, in its own transaction, the one receipt it pushed out of those, and deletes it unless
a reader still needs it. It stays when it:

- told a line the [Chronicle](mechanics.md#chronicle-toolbox-row-fd6) shows. The engine's routine lines (take, move,
  doors, the talk prompt) and a fight's own lines are not shown, so they do not keep it;
- moved the clock into another day. The Chronicle dates an entry by the last `time.advance` it has read, whose `to` is the
  clock itself and not a sum, so an advance that is gone crossed no day and changes no date;
- opened a fight that is still on (the Combat page's opener);
- is an accepted `dev_*` command (the release host's cheat search);
- is the newest press, the newest accepted receipt, or the newest with narration (what opening reads).

Each receipt is judged as it leaves the newest 1,000 (again while coalesced ticks replace the newest one), and never later, so one kept as then the newest of its kind, or as an open fight's opener, stays for good: a
small leak. Nothing dropped is needed later: a newer press, accepted receipt or narration only replaces an older one, a
closed fight does not open again, and what a receipt told, which day it crossed and whether it was a cheat are
fixed when it is written. A bleed's or bandage's line counts as told even during a fight, because the Chronicle shows
it once the fight is over.

**A command is never decided twice.** The session numbers its presses, going on from the newest one in the save, and that one always
stays. So a new press numbered at or below it with no receipt is one whose receipt is gone, and answers `stale_view`
with nothing decided. A trusted elapsed span whose receipt is gone starts behind the clock and is refused (`invalid_state`).

The file stops growing at the old rate, but it does not shrink: SQLite reuses the freed pages. It still grows
with what the story tells. A save written before this rule opens as it is and keeps its surplus; only the receipts pushed out from
then on are judged. What is lost: past the newest 1,000, the full response of a silent or routine press; its command and
outcome stay in the [trace](#the-game-trace) up to the trace's own cap. Tests: `receipt_keep.test.ts` (each rule),
`old_receipts.test.ts` (retries, kills and COMMIT faults at the edge), `many_due.test.ts` (days after a long absence).

## Replies

`Reply` (`authority.ts:31`): `invalid`, `unauthorized`, `conflict`, `fault {code}`,
`pending` (a COMMIT whose outcome is unknown; retry the same invocation), `stale_view` (a NEW
invocation whose `view_freshness_token` starts with `view:` and is not the current
`view:<run_id>:<revision>`, `save.ts:120`; any other token is not checked; or a press whose [receipt is gone](#which-receipts-stay)), or `saved {replay, revision, decision}`. Accepted invocation replies also identify their committed
`command_id` for exact narration recovery, including eventless wrong answers. A failed commit throws with memory and
storage unchanged.

## Commit, fence, reconcile

`commit` (`commit.ts:27`) writes in one transaction: pending story point reports, and for an
accepted decision the head (revision, clock, RNG) and the state rows its delta targets wrote,
then always the receipt, first deleting the row a coalesced tick replaces (`commit.ts:50`) and last
[an old receipt no reader needs](#which-receipts-stay). Before `BEGIN` it validates the receipt's response as a DecisionResult,
the same schema check reopen applies, and throws with nothing written when it is not one
(loka-kgd.191). `transaction` (`transaction.ts:21`) is `BEGIN IMMEDIATE` … `COMMIT`: true once
committed; a failed write rolls back and throws; a failed COMMIT, or a ROLLBACK that leaves the
transaction open, returns false: the outcome is unknown. Then the story is **fenced**
(`save.ts:65`): every call answers `pending` until `reconcile` (`transaction.ts:10`) rolls back and
reads the receipt (committed: memory adopts the saved head; not there: the attempt failed).
Memory never serves a state the store did not confirm. Tests: `faults.test.ts` (every fault
leaves the prior or next revision), `saves.test.ts` ("a new game whose COMMIT is unknown is
fenced; settling it moves play to the new run").

The browser SQLite bridge uses a five-second elapsed deadline for each synchronous worker
reply, checking a monotonic clock periodically while preserving the SDK's pause/fallback
loop. Its deadline must not shrink with CPU speed. A missing reply throws the existing
timeout into the save boundary above; the bridge never retries uncertain SQL or resets
the save. The version- and source-guarded install patch and delayed/silent-worker checks
live in `mobile/app/patch-sqlite-web.cjs` and `mobile/app/sqlite-web-worker.test.ts`.

The [M20-B1 reward and Put](mechanics.md#dialogue1-mechanicsdialoguerulets-kerneltssrcmechanicsdialoguesharedts)
use these same changed containers/facts/quests/choices/head/receipt rows, with no new table or format.

## The save file (`loka-save-v1`)

`store.ts:50`, STRICT tables:

| Table | Rows |
|---|---|
| `head` | one row: `revision`, `clock`, `rng` |
| `state_row` | `(section, key) → value`, the State sections as canonical JSON |
| `receipt` | the receipts above; unique `(scope, invocation_id)` and `(scope, command_id)` |
| `save` | one row: `format`, `lineage_id`, `run_id`, `parent` (null: every save is a new game), `seed` (the run's initial RNG), `pin` (cartridge id, version, content hash, rules hash, kernel_api, capability lock, rule_ir, `world_context_id`, `names`; numeric and RNG profile null), `binding` (account or null) |
| `report` | story point reports: `report_id`, `lineage_id`, `binding`, `report`, `disposition` (pending, accepted, rejected, needs_attention), `acceptance`, `tried` |
| `trace` | the game trace, `(ordinal, command_id, commit_state, record)` |
| `observation` | capped diagnostics and operations records |

The seed and the pin's `world_context_id` are the lineage's initial RngState and world
context: every id of the initial world is minted from the context and the name's place in the pin's `names` ([ADR-075](../archive/decisions/adr-075-observability-proposal.md) §3 `seed`, §4
amendment A4; [10 §32](../archive/spec/10-mobile-commerce-release.md), a run pins its release). A
save from before c1-host has no `world_context_id`; it is never rewritten. The format stays
`loka-save-v1`, so a build from before c1-host opens a c1-host save under the release's own
context and rebuilds wrong ids (dev reinstalls only; no app is released).

Loading (`store.ts:99`) rebuilds the world from the release's cartridge under the pinned
`world_context_id`, or from the release's own fresh world when the pin has none (a save from
before c1-host) and its `names`, plus the rows: the head restores the saved RNG ([10 §31](../archive/spec/10-mobile-commerce-release.md)),
so a reopen replays the same luck. Reopen refuses a head clock behind the newest committed receipt as `save_corrupt`, bytes unchanged: the check compares the head with the newest row only, for every cartridge (`receipt-save.ts`, `head_rollback.test.ts`; [no replay at open](#what-reopen-proves)). A `world_context_id` that is not a WorldContextId is
`save_corrupt`, and so are `names` that are no list of distinct names or lack one of the release's. Only sections with rows exist, so the state hash matches a headless run
(`smoke.test.ts`, the Gate R6 reference). Opted recovery player-body rows are required
and checked at this load boundary against the saved clock and the player's saved/default
position, using [resource@1's row contract](mechanics.md#resource1-kerneltssrcmechanicsresourcets).
Missing rows, malformed value/time/rate/remainder, full pools with fractional credit,
or an authored rate that disagrees with that position are `save_corrupt`; storage is
not repaired or rewritten. Reconciled adoption calls the same load path, before adopting
any committed candidate into memory. The existing no-read-open-transaction fence and
unknown-COMMIT handling remain required. Opted metadata is JSON in existing changed
rows and needs no format beyond the reviewed `loka-save-v2` elapsed format.

Explicit NPC HP overrides also require their exact legacy-shaped rows on load, validated
against each entity's pinned effective bounds and saved clock, as specified in
[resource@1](mechanics.md#resource1-kerneltssrcmechanicsresourcets). Missing or malformed rows
are `save_corrupt`, without fallback repair. Reopen derives the immutable spec map from
the pinned cartridge and context before loading rows; reconciled adoption uses this same
validation. HP writes persist complete resulting row JSON through the existing changed-row
transaction with head and receipt; no new table, save format or migration is introduced.


An app update that reopens an old save writes a new
trace segment header, its kernel version differing ([ADR-075](../archive/decisions/adr-075-observability-proposal.md) §4 amendment R6 S2).

## New game

`newGame` (`authority.ts:231`): after settling any fenced attempt, one transaction replaces the
save with a fresh world of the newest release at revision 0 under a new lineage and run (no
parent) pinned to it, with its own drawn world context and seed as in a new save, drops every receipt (old invocation ids are new again) and recreates the `save`
and `head` tables whatever shape a corrupt save left them in; `report` rows and the trace stay
(`start_over.test.ts` "an intact report table survives Start over in place"). If SQLite reports
the file, or the report table or its index, corrupt, `replace` throws (`store.ts:186`) and the
host's Start over deletes the whole file (`mobile/authority/local-story/session.ts:321`), so pending reports and the trace are
lost (`start_over.test.ts` "a corrupt … page: Start over gives a working save"; a PM decision in
the [R6P plan](../archive/decisions/owner-decision-r6p-plan-2026-10-01.md); index-only damage is carried
to [R12](future.md#production-story-app)). Memory adopts only after the commit; an
unknown COMMIT fences like an invocation's. The host confirms with the player first. Start over also removes the
[spare copies](#the-spare-copy) and the damaged save set aside: after the new game is saved, or before the file is deleted. A new game
that is refused removes nothing. Where the damage is first met here, in a game that was open, the page offers the copy before anything
is deleted; damage to the file's header, its schema page or the `save` table's page shows `start_over_pending` instead, deletes
nothing, and the next open offers the copy.

## The spare copy

One copy of the save a day, and one from before the last update, offered when the save is damaged ([way to release](../decisions/owner-decision-way-to-release-2026-12-30.md),
item 6; [design](../design/spare-copy-2026-12-31.md)). `mobile/authority/local-story/spare.ts` does it through a port
(`Files`) that the app passes in (`mobile/app/spare-files.ts`). The author preview passes none, so it neither makes nor offers a copy.

**Settings.** Each open names SQLite's own defaults, `journal_mode = DELETE` and `synchronous = FULL`: a killed app keeps every
saved press. `fullfsync` is on only while a copy is written, since it makes every commit many times slower. So a power cut can still
tear the save; the copy is the answer to that.

**Making it.** On the first hide of a local day, after the pause is saved (`App.tsx` `transition`). `<save>.a` and
`<save>.b` take turns. `PRAGMA user_version` is the day (yyyymmdd) the copy was made and marks it good; 0 is not good.

1. Remove the file under the name that is not good, and set the save's own mark to 0 (a save played on from a copy has one).
2. `VACUUM INTO` that name. It refuses a malformed page; killed, it leaves a whole file or an empty one.
3. Open the copy with `openGame`, the open every start makes.
4. Mark it with the day.
5. Remove the older copy.

A copy of another run (`run_id`) is one that a killed Start over left: today's is made, and only then it and `.kept` are removed,
since a save whose own `run_id` was damaged in play looks the same. A save emptied in play is not copied.

Before a [fit](#when-the-rules-changed) the same five steps make one under a name of its own, `<save>.before`. Step 3 first
runs a full `integrity_check`, and its open tries the fit without writing it. It stays until the next fit, whatever the daily copies do, so
a release found broken days later still leaves the save as it was at the update. A daily copy made earlier that day is
removed, so the fitted save gets one the same day. The cost is one more file the size of the save: three in all, and a fourth while a copy is
being made (a showcase save is 0.1 MB new and 1.6 MB after 200 presses).

Stopped anywhere, a good copy is there, or the good save alone on the first day. A failure removes the new file and says
nothing; the next hide tries again. A wrong value that still parses and passes every check at open is copied too.

**Offering it.** Only when the save is `save_corrupt`, unreadable to SQLite, empty or gone, and only a copy that `openGame` has just
opened, the newest first, and of one day the daily one; a name that cannot be read hides no good copy under another. A copy the game refuses (other rules) stays and is not offered.
One that cannot be opened just now (a full disk, a lock, an I/O error) may be good: the page shows that error without Start over, which
would delete it, and the next open looks again. Opening a copy may move its pin to
[other words](#when-only-words-changed) and adds the time away, each in one transaction of its own, so it still opens after a kill there.
A copy that would need a [fit](#when-the-rules-changed) is offered as it is, unwritten: the fit runs when the player plays on from it. No other refusal offers
one: another tab, a full disk, an I/O error, a newer format, other rules, a cartridge error and an unconfirmed Start over
have nothing wrong with the save.

**Playing on from it.** The damaged save is set aside as `<save>.kept`, over an earlier one; an empty file is removed.
Then `VACUUM INTO` writes the copy to the save's name, and the game opens it. The copy stays. Whatever fails, the same page
offers it again, or after a full disk the next open does. `.kept` is not opened again; it is there so that a sound save which a check of ours refused is not lost.

- **Phone:** expo-file-system moves the file, so every kind of damage is kept. Its journal moves with it, to
  `<save>.kept-journal`: it belongs to those bytes, and is never left beside the new save.
- **Browser:** no file can be renamed there. SQLite's backup copies a save with a damaged page, but not one whose first page is
  gone or that is cut short: that one is lost when the player plays on from the copy. A full disk or another failure leaves it in place.

Tests: `spare.test.ts` (a process killed before each step included), `mobile/app/spare-files.test.ts`,
`dev-save.test.ts` (the preview), `chapter.test.ts` (the hide).

## Narration on reopen

The latest committed narration is read from the receipts, never memory, so a crash before
display shows it again; no acknowledgement is stored (`narration.ts:23`;
`start_over.test.ts` "the latest committed narration is read again on reopen, from the
receipts").
The Journal's [Chronicle](mechanics.md#chronicle-toolbox-row-fd6) reads the same receipts,
never memory, and stores nothing.

## Story points

An accepted decision's `story_point_reached` events become pending `report` rows committed
with the decision, each with a host id, the run, lineage, release and the run's binding
(`delivery.ts:116`); a replay adds none; a malformed report throws before anything is stored.
`deliver(db, submit, limit)` (`progress.ts:22`) sends pending reports with a binding (a
guest's wait), least tried first; the answer must be a StoryPointAcceptance of this report for
this account; `accepted` or `rejected` with a matching payload digest is stored as itself, else
`needs_attention`; an unreachable platform leaves the rest pending; an acknowledgement that
does not commit stops the batch. Tests: `story_points.test.ts`.

## The game trace

ADR-075 §4, derived, never authority (`trace.ts:1`): a `trace.run` header per run (ordinal 0)
and one `trace.command` entry per committed command (decision compacted to outcome, delta
digest and RNG state; the commit outcome and committed events), written after the gameplay
transaction in its own; a write failure is swallowed and caught up later from the receipts
(`:124`). A coalesced tick's entry replaces the one it absorbed, in the trace transaction; after a
death between the two commits, catch-up removes the run's last entry if its receipt is gone and a kept receipt of the run starts at
the same second (the merge of an absorbed tick); any other entry without a receipt is one the save [no longer keeps](#which-receipts-stay),
and stays. A trace more than 1,000 commits behind lacks the dropped ones it had not written and replays up to the gap. Cap 5000 rows (`:81`): the oldest whole runs other than the current one are deleted;
a run alone at the cap writes no more and keeps its replayable prefix. `observation` keeps the
newest 1000 records (`:76`): `evaluation.budget_exceeded` (`budget` in `save.ts`), `evaluation.delivery_dropped` (`drops` there, after the
commit; [Budgets](protocol.md#budgets)) and, when the
host supplies a clock, each NEW decision's `kernel.decision_latency` (`mobile/authority/local-story/invocation.ts:177`).

## The session controller and the phone

`session.ts` and `mobile/app/book/presenter.ts` are the controller under the book UI: the GameView, its text, the offered actions
as buttons carrying the view token they were drawn from, and a log of the last 200 lines
(`presenter.ts:175`); a press that throws is retried unchanged by the next press (`presenter.ts:132`, 03 §14). The host gives
`kernel_version` and the random source: the app passes expo-crypto's `getRandomValues` and
`loka-kernel@<commit>`, the commit stamped by `mobile/app/metro.config.js` when Metro starts, with
`-dirty` when the tree had changes ([ADR-075](../archive/decisions/adr-075-observability-proposal.md) §3, a dirty tree is never the bare commit) and always
in a development build (its bundle can change after the stamp); with no stamp, the all-zero
commit `-dirty`. CI checks the exported bundles of a clean tree carry the bare commit, not `-dirty`
(`.github/workflows/mobile-bundle.yml`). The stamp keys Metro's transform cache, so a cached
bundle never keeps an older one. Refusal and
outcome words live in `mobile/app/book/words.ts`
([owner rule](owner-rules.md#architecture-and-engine)).

<a id="planned-combatdeath-persistence-m4m5"></a>

## Combat/death persistence (M4/M5)

Entity-specific NPC HP, dynamic corpse identity and initial custody are installed. Their
changed rows commit atomically with the command receipt before memory adoption/reply;
uncertain commits reconcile before further input. [Created corpse rows](#created-corpse-rows-m5-b)
define persisted provenance and reopen validation; a transient `World.entities` mutation
is insufficient. The [first-encounter packet](../spec/conformance/first-encounter.md#actual-foundation-gaps-to-resolve-in-m5)
retains the historical M4 planning boundary.

## M1-A trusted elapsed receipts

The open authority also exposes trusted `elapsed({expected_run_id, from, until})` and `runId()`, for an authority driver, never a player invocation. No timer or anchor storage is installed in A. After settling the existing fence, compare expected_run_id with the current durable save run before receipt lookup: mismatch returns `stale_view` without writes.

For a matching run, build its actor/world-bound elapsed Command and deterministic domain CommandId. That UUID is the receipt invocation key in the existing save scope. `loka-elapsed-intent-v1` hashes the full canonical Command. Matching receipt/version/digest validates and replays the original response/revision before current-clock admission; altered or malformed stored receipts conflict. Malformed JSON in a stored command or response returns `conflict`; only JSON `SyntaxError` is classified this way, while genuine SQLite read failures remain storage errors. The existing receipt-integrity limitation remains in [known differences](DIFFERENCES.md). A new command passes `stepElapsed` (which refuses `invalid_state` before [D11 selection](mechanics.md#d11-character-choice-selected-contract), matching Step), then the same changed-row/receipt transaction, adoption, reports and trace. Faults have no receipt; failed/unknown COMMIT keeps existing rollback/fence/reconcile behavior for both trusted and player delivery. New-game replacement keeps old callbacks stale even if the release template world context is reused. See [contract decision](../decisions/pm-decision-m1-a-elapsed-contract-2026-10-04.md).

## Durable elapsed sessions

[B1 adoption](../decisions/pm-decision-m1-b1-durable-elapsed-2026-10-04.md).
The local session requires wall/monotonic sampling for an elapsed profile. A STRICT singleton
`elapsed` checkpoint stores run, accounted wall milliseconds, remainder in 0..999 and target
at least confirmed head; debt is derived. Driver-managed saves use v2, legacy play-time v1. Low-level explicit-target authority
conformance may remain v1 without OS clocks. An explicit trusted v2 advance raises its target
atomically to at least the accepted head, preserving wall/remainder.
Before D11 selection a capture re-anchors wall and monotonic evidence with zero credit; the
target stays at the confirmed head, so no elapsed command is delivered.
A same-pin elapsed v1 upgrade initializes at its saved clock without prior credit. Missing
pins stay refused; no save is retargeted, but for [a change of words](#when-only-words-changed). A managed elapsed session without clock functions refuses
`elapsed_clock_missing`, before writing an invented anchor. Missing/malformed v2 checkpoints are corrupt.

Accounting uses exact checked integer arithmetic, retaining fractions and existing target debt.
Active monotonic samples are floored absolute milliseconds; resume credits positive wall gaps
once and durably rebases negative gaps without rewind.

**Coalesced ticks.** A driver tick whose decision only moved the clock (accepted `elapsed`, one
`time.advance` op, no events, effects or narration) replaces the newest receipt in the same transaction
when this process wrote that receipt from such a tick too, for the same run and context, ending where the
tick starts, with the same RNG (`coalesced` in `delivery.ts`). Anything else in between, a reopen, a
fault or a failed COMMIT, inserts as before, so a save gains at most one such row per launch or event. The stored row is what one tick over the whole span decides: its span,
its `elapsedCommandId`, its digest and op, so an hour of idle costs a row per due job or command, not
per tick. Rows that carry anything are never touched, so the Chronicle and the narration read the same
receipts. The head revision still moves per tick (`opened_revision`, view tokens and redraws depend on
it), so accepted receipts may skip revisions, only before a clock-only row. A trusted `story.elapsed`
receipt is never absorbed, so its retry replays while the receipt is [kept](#which-receipts-stay). An absorbed tick is one write transaction: it writes
no trace entry, and the next trace write, author `trace()` read or reopen catches up (`traceAfter`,
`trace`, `catchUp`), which drops the absorbed entry and writes the merged one in commit order. Until
then the stored trace is a replayable prefix.

**Away cap ([owner ruling](../decisions/owner-decision-away-catch-up-cap-2026-11-01.md)).** A wall-gap
credit (the first capture after open, and every resume) is at most `manifest.time_policy.away_cap_hours`
in-game hours of world time (absent: one in-game day of the cartridge's calendar), that many logical
seconds converted to real milliseconds at `rate`, rounded down (`ClockDriver.capture`, `awayCap` in
`mechanics/calendar.ts`). The rest of the span is skipped: the logical clock never passes through it, so
no job comes due and no receipt or job row exists for it. The capture records it only by moving `wall_ms`
to the sampled wall clock while `target` rises by the capped credit, in the same checkpoint write as any
other capture. So a crash or failed COMMIT recomputes at most one capped credit from the durable row, and
replay, which reads receipts and samples no clock, is unchanged. The credit tops retained target debt up
to the cap, so debt from gaps never exceeds it and repeated returns before a drain ends add nothing; it
never trims debt.

**Waking later ([mechanics](mechanics.md#waking-later-loka-czoln)).** While a `wake` job is pending the driver's
target is at least that job's due time (`ClockDriver.target`), whatever the wall clock says: the hours a dead
player lies are owed at once and drained in the usual steps, 16 to a turn, before any press is taken. The job is
in the fatal commit, so a save closed there, or between two steps, goes on from the same clock when it opens. The
away cap limits a wall-gap credit, never this debt; the checkpoint row's own target only keeps up with the
clock through the wait, so an absence, even one that starts midway, overlaps the hours left rather than adding
to them. These steps carry `away: true`. A press that meets the wait, sent during it or held through the catch-up
that kills the player, is dropped with `stale_view` and never played (`ClockDriver.lain`).

**The story's end ([mechanics](mechanics.md#the-storys-end-loka-325f8)).** Once the story has ended the driver credits
no wall time (`ClockDriver.capture`), so the save opens ready however long it was shut, with no receipt added. Nothing
is owed at the press either: owed hours and a death's wake pass before any press, and no job runs in the closing commit.

Opening a save with an authored `recap_after_minutes` and a checkpoint row does not pulse: the gap is
captured and drained by the first pulse, after the Book has subscribed, so the away recap holds every line
of the capped stretch. Without a recap threshold, opening drains one turn as before. The recap's span is
the logical time caught up, at most the cap, and its threshold is clamped to the credit (`view/time.ts`),
so any absence past the cap shows one recap of the capped stretch, whatever the real length. A delivery
refused on that first pulse reads as `save_corrupt`, as it would at open.

An elapsed step settling any time from a wall gap carries `away: true` (`ClockDriver.away`), and so does every
step until that debt is settled, also when a pause captures more on top; a step of session time carries none,
unless its COMMIT never landed and a reopen settles it.
A [coalesced](#durable-elapsed-sessions) receipt takes its last tick's flag: such ticks only moved the clock, so either decides the same.
The kernel starts no [attack on arrival](mechanics.md#standing-and-disposition-toolbox-rows-15-and-g11) in it.
The flag is in the receipt's command, so replay decides the same.

Active monotonic samples are never capped: a long open session is unaffected and a save grows with time
actually played. Closed app or hidden tab: a capped wall gap on open or resume. A timer stalled for over
a minute with the tab still visible (a sleeping laptop, a suspended tab with no visibility event): the
App's next tick pulses `resume`, so it is a capped wall gap too (`mobile/app/clock-tick.ts`). Device clock
jump: forward during open play is ignored, since active credit reads the monotonic clock; forward while
closed is a capped gap; backward credits nothing and rebases. Time-based authoring (`after`, hunger, the
away recap) sees the capped span only. The dev clock's active pulses are session time.

Each captured horizon settles at the
earliest pending job boundary, yielding after 16 commits. Already-due jobs/faults surface
recovery and retain debt; a rule's answer to a due job that faults is dropped instead ([Budgets](protocol.md#budgets)). At load, a changed job row no handler can run (`local-story/job-save.ts`: unknown definition, or an NPC job off its schedule's hours) is `save_corrupt` with the same route. A number canonical JSON refuses is judged by the same rule, not refused for itself: a fractional due time is a refused delivery; past safe integers, a runnable kind never comes due and the save plays. At open, an already-due job or a refused catch-up delivery is `save_corrupt` with the new game in place; the refused step writes nothing, and steps settled before it stay committed. A kernel fault stays a fault with its debt, and a storage failure during catch-up offers no Start over (`open_catch_up.test.ts`). Sampling never extends a reserved input’s finite horizon.

The existing managed resume pulse arms a private driver obligation synchronously before a
retained player attempt can consume that call. Arming samples no clock or storage. A new
reservation keeps receipt/identity/freshness preflight before sampling; after prerequisite
candidate settlement it captures resume wall evidence while that obligation remains, otherwise
active evidence. Consume the obligation only on actual resume candidate capture, retaining that
exact evidence through uncertainty. Reconciling an older candidate never consumes it.
When a prerequisite candidate/horizon consumes the turn, the new reservation stays unresolved
until its own horizon is captured; it cannot adopt the old horizon as its fixed target. Each
host turn still commits at most sixteen elapsed segments. An admitted A keeps its original
identity/horizon while resume remains outstanding; a different B cannot steal it.

Each accepted segment atomically saves checkpoint/head/changed rows/receipt before adoption.
Fraction-only accounting, initialization and wall rebases use metadata-only transactions:
no command, receipt, revision or trace. These run only after gameplay fences settle. Unknown
outcomes fence input/time; closed-transaction exact prior/candidate plus run witnesses resolve
metadata outcomes. Reconciliation reloads checkpoint and world together; no failed candidate
is resampled. New-game replacement cancels the old run’s driver/reservation.

A current input replays receipts before sampling and checks initial freshness, then privately
retains its identified intent/digest/run. Once its horizon settles, resolution uses the same
targets against confirmed state without checking its own prerequisite revisions as stale.
Preexisting stale input still refuses. Departed speaker answers refuse presence while existing
actor-owned continuation close remains valid. The session retains one attempt until terminal
completion; catching_up is distinct from pending unknown COMMIT. The retained session intent
is a private bounded snapshot. Different identified intent during catching_up conflicts without
releasing it; unknown-save pending retains the existing original-attempt retry behavior
([shared boundary](book-ui.md#shared-elapsed-statuscompletion-boundary)).

Supported local elapsed replay follows the [trusted replay contract](protocol.md#trusted-local-elapsed-replay).

Both gameplay and administrative reconciliation check durable run before receipt access.
After a transaction is proved closed, malformed/missing/unexpected same-run checkpoint
evidence, including missing elapsed-table columns, is terminal host `save_corrupt`, not permanent
pending. The managed Game pauses
clock/input continuation, retains the last confirmed projection as blocked, surfaces typed
recovery status/reply, and permits only explicitly confirmed Start over after closing the
transaction. Low-level explicit authority entry may propagate the one local typed recovery
error. Actual SQLite read/rollback failures retain pending/unknown semantics. A valid different
durable run invalidates the old session as stale/replaced; it never corrupts or overwrites
that replacement or accesses its receipts through the old continuation.

An elapsed session or refused opening binds explicit Start over to its observed durable header:
retain the original format/run-id scalar witness and distinguish no row from a row, without
inventing a valid run id. After transaction closure is proved, re-read that witness before any
destructive recovery. An unchanged witness permits recovery of that same refused save; a newly
present valid differing run returns `stale_view` and stays intact. A changed malformed witness
returns `save_corrupt` without writing: reopen to obtain a fresh recovery offer. Header read or
rollback failure remains `pending`; the old authorization never silently adopts a new witness.
This guard applies to elapsed saves and preserves explicit v1 authority behavior.

A loaded managed elapsed session binds its valid known run even while upgrading v1 before
its first checkpoint. That run comparison permits its own v1→v2 format transition; refused
openings instead use the raw header witness above. Explicit v1 authority without clocks keeps
its existing behavior.

Round-two recovery clarification: genuinely proven SQLite NOTADB/page corruption during opening
is distinct from an operational header-read error. No loaded metadata or header/run witness is
invented for that refusal. Explicit Start over first proves transaction closure. If SQLite still
proves the file corrupt, the existing confirmed host file-removal path applies; failed closure or
operational reads remain pending. If the header has become readable, the old corrupt-file offer
cannot destructively recover it or silently adopt a new witness: a valid supported run is stale,
a malformed header is corrupt, and a newer unsupported format stays refused, all without writes.

Loaded managed recovery accepts only its unchanged supported format or its own v1→v2 upgrade
under the same known run. Arbitrary same-run format drift does not grant replacement permission:
a higher loka-save-vN returns unsupported_save_format without writes/new game; malformed drift
returns save_corrupt. For changed refused-opening witnesses, malformed format is classified
before valid differing run/pin; a valid differing supported run remains stale. This is a bounded
recovery-header check, not a general save validator. Explicit v1 authority behavior stays intact.

## Created corpse rows (M5-B)

State `created` identity rows and containment use the existing changed-row transaction
with head, RNG and receipt. No corpse table or separate commit exists. Receipt replay
allocates nothing; subsequent genuine fatal occurrences preserve previous corpses.
Load/reconciliation validates identity shape, pinned corpse template, known victim and
owner, ID collisions, room custody and reachable acyclic custody before hydrating derived
entities. Invalid rows are `save_corrupt`, without repairs or skipped possessions.
Forced death custody does not apply a voluntary carrying ceiling. Unknown COMMIT
continues fencing input and elapsed work until the existing reconciliation confirms
all prior or all next rows. The exact release pin refuses a missing or mismatched release;
this addition uses existing save-v2 rows without a format bump or old-save migration. So does the identity's optional
`worn` and a `wake` job's `corpse_id` (loka-dsq9y.3): a save without them opens, its corpse gives everything in hand, and its waking
names the room of a body of theirs still lying in one.

## Built rooms

Built rooms S2 ([mechanics.md](mechanics.md#built-rooms-toolbox-row-s2-foundation)). A raised
room's only saved trace is its `created` identity row (origin `built {site, direction, owner}`,
definition the structure). No room row, exit row or containment row is saved: every hydrate
derives the room and its two exits from the identity row and the pinned cartridge, so reopen
gives the same room id and exits, and receipt replay mints the same id. It uses the existing
changed-row transaction and save-v2 rows, with no format bump.

Built rooms S3: a build commission's order job row carries `actor_id`, the owner the completion
reads (compose and invariants allow `actor_id` on `order` jobs as on `reaction` jobs). The room
is minted at completion under the job's command id, so a reopen between order and completion
mints the same id (`mobile/authority/local-story/built.test.ts`). No new load refusal: a job
`actor_id` forged to another actor is not detected at open ([no replay at open](#what-reopen-proves)).

Built rooms S4 ([mechanics.md](mechanics.md#built-rooms-s4-weather-and-mend)): `weathering` and
`ruin` on a built room are ordinary status rows whose holder is the room id, saved and loaded as
every status row is. Hydrate does not read statuses: a ruined room hydrates with the same id,
exits and locks. Compose admits a status row on a room created earlier in the same delta (kind
from the identity row, as hydrate derives it). No new row kind, no new load refusal and no format
bump. Cold reopen with weathering or ruin active, and weathering expiring after a reopen, are
pinned through the real loader (`mobile/authority/local-story/built.test.ts`).

| Layer | Where | Refusal |
| --- | --- | --- |
| Compose (apply a delta) | `creationValid` and `initialPair` (`kernel/ts/src/foundation/creation.ts`) | fault `precondition_failed`: the definition is not a structure, the owner is no body's owner, or an `entity.transfer` places the room |
| Hydrate on apply | `raise`, `builtValid` (`kernel/ts/src/runtime/created.ts`) | `precondition_failed`, the same checks as on load |
| Hydrate on load | the same, `loading` true | `save_corrupt` |

Load refuses `save_corrupt`, with no repair and no skipped row, when a built row:

- names a structure the pinned cartridge lacks, or a site that is not one of its rooms;
- has a direction the site's `site.directions` does not list, or a structure its `site.structures` does not list;
- shares its site and direction with another built row;
- makes the built rows more than `world.construction.max_total`;
- has an owner that no body's `owner_id` names;
- has an `id` other than its row key.

Invariant `exits_resolve` ranges over the hydrated rooms: a save whose built rows did not
hydrate leaves the site's exit unresolved, so it can never load silently.

Built rooms S5 ([mechanics.md](mechanics.md#built-rooms-s5-raze-and-tombstone)): a raze saves
a `built` row `{razed_at}` keyed by the room id (op `built.set`) next to the unchanged identity
row, plus the moved contents' `containers` rows and the cleared status rows, in one changed-row
transaction. Hydrate derives a razed room with no exits and, while the site's exit leads to it,
removes that exit; a new room may then be raised at the same site and direction. The raze
receipt uses the generic service-fee path, with no new receipt validator and no format bump.
Load refuses `save_corrupt` when a `built` row is not a `BuiltRow`, has `razed_at` later than
the clock, names an entity that is not a built created row, or when any `containers` row puts an
entity inside a razed room. Cold reopen, receipt replay, a failed or lost COMMIT at the raze, the
forged rows (file unchanged) and a raise after the raze are pinned through the real loader
(`mobile/authority/local-story/built.test.ts`).

## Live encounter persistence (M6-A)

Encounter rows and combat job binding/cancellation commit in the existing changed-row
transaction with HP, RNG, corpse identities/custody, credit facts, head and receipt.
Reopen validates participants, authored profile/room, round/current job relationship
and row shape before exposing play. A saved open encounter resumes its saved due time
and initiative. A living NPC may have lawfully left the encounter room through its daily
schedule while the current combat job remains pending. Reopen accepts that intermediate
state when the NPC is in a valid room; the player body must still occupy the encounter room.
The due round revalidates presence and closes the encounter without attacks or RNG when
the NPC remains absent. A closed encounter still names its last job, whose row is
[gone](protocol.md#composition); an open one without its pending job is `save_corrupt`. Unknown COMMIT
fences both input and elapsed work until complete prior/next state is reconciled;
replay allocates and credits nothing. This uses save-v2 without a table/format migration;
exact release-pin refusal prevents opening a mismatched save, without promising old development
save compatibility.


## Bound message return recovery

Non-riddle receive and hand_over narration recovers its original speaker from the
committed Choose command and retained bound row, with matching choice/outcome, original
item transfer, fact consequences and quest resolution when declared. Unrelated latest
receipts cannot supply authority. Load validates each choice row's shape, source and role
identities against the authored dialogue (`dialogue-save.ts`): a malformed row, or an item
held in a loop, is `save_corrupt`. Who holds the message, and how its quest ended, is evidence of nothing.
No repair, transcript or save table is added; rollback and either unknown-COMMIT
outcome retain the existing confirmed-disk adoption fence.


## Escort and alternate return recovery

The existing state_row table persists actor-keyed escorts through the ordinary changed-row
transaction. Load validates each typed row against its actor/body, original start ChoiceRow
and original NPC, whose container must still be a room. It does not read the NPC's life or
co-location or a repeatable quest's row, nor prove a status from a receipt: each is reachable by accepted commands (a repeatable quest's next acceptance deletes the row), and the kernel separates a following escort that loses one
([escort@1](mechanics.md#escort1)). The check is the kernel's own (`original`, `retired`), since any other row faults at every
move. Separated permits player departure or later co-location before explicit Rejoin; the speaker may die and the
NPC may move after Completed.

## Bell choice return recovery

In the Q3-B release, the bell, allegiance, Q3 terminal and scene line change together. An accepted Q3
requires its eligible Q2 row, even before Ring. The Ring receipt assigns the bell and allegiance,
resolves that actor's Q3 instance and starts the `bell_rung` scene. A failed Q2/lost has the same
Ring receipt fail that Q2 instance and assign lost child status. A completed stays/rescued Q2 or an
active Q2 after the accepted child meeting remains legal after Ring.

The Q3-F release adds a silent bell. Resolved Q3/fox has resolved
Q2/rescued or Q2/stays with the corresponding retained child status, bell false,
allegiance fox, `scene_bell_rung` still 0 and `scene_bell_silenced` started or
ended. An exact receipt replay cannot start a second scene or reverse the terminal choice. Both
choice receipts and every scene continuation use the existing changed-row transaction and unknown
COMMIT fence.

A bound return has mutually exclusive alternatives: no branch keeps the message
with its original source; stays requires its original receive and optional stays handoff;
rescue keeps the message with the original source and requires its original escort path. Malformed
roles or escort rows are typed `save_corrupt` without repair. Existing rollback,
unknown-COMMIT fence, exact retries and explicit old-pin refusal remain unchanged.

<a id="green-finale-recovery-planned-a3"></a>

## Quests, topics and reactions

### Green finale recovery

The five [Green outcomes](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#a3-green-finale) extend the same
receipt-backed return proof. A begun epilogue requires its own committed Begin
receipt with the selected scripted action, actor at Green and exact `market_cross` event
subject; an unrelated action cannot evidence its scene start. Load admits every
lawful intermediate: terminal Q2/Q3,
acknowledged bell, eligible Green, begun epilogue at each shown line, acknowledged
end with one pending or later delivered report. It rejects lost/fox, mismatched
bell/allegiance or scene pair, two active epilogues, unacknowledged bell with begun
epilogue, and any early or inconsistent completion memory, marker or report. A final
marker must agree with the ended scene, three memories, exact pair and outcome;
the original Q2/Q3 evidence remains required. Contradictions use typed
`save_corrupt` and Start over, never silent repair.

Only an accepted bound final Continue produces the three player memory assignments,
reserved story-point marker and `story_point_reached` event. Changed rows, scene end,
marker, report and receipt commit in one transaction before memory adoption and UI
confirmation. Exact replay keeps its original receipt and cannot allocate a second
report. Failed or uncertain COMMIT follows the existing fence and reconciliation;
uncommitted effects never present as completion. Offline delivery leaves the one
report pending and does not undo completion. Reopen observes saved state and never
starts the epilogue by itself.

<a id="selected-s2-recovery-pending-implementation"></a>

### Chandler's debt quest recovery

The B2 S2 occurrence, bound actor/Peg/Aldric/ledger, expiry job and any explicit
participating penny rows are saved as ordinary changed rows with the same receipt as
their accepted decision. Reopen checks the [expiry job row](#quest-deadline-recovery) and
no balance or outcome. Unknown COMMIT stays fenced; receipt replay
cannot duplicate the ledger, payout or penalty. The deadline keeps running through
death and reopen. See the [selected S2 mechanic](mechanics.md#s2-chandlers-debt-selected-contract).
S2 recovery is installed in the [current chapter](cartridge.md#current-bundled-chapter).

### Discovery, sitting and ward recovery

[B6](mechanics.md#s4-all-hours-wisp-b6-selected-contract) retains discovery,
S4 state and topic knowledge in ordinary typed player facts/quest rows; only an
opted riddle adds its typed continuation count. Persist changed rows and receipt
atomically. Cold reopen at zero/one/two mistakes restores the exact continuation,
opening revision, actor, original wisp, dialogue/choice/quest references and count;
a third mistake restores a closed sitting and immediate Ask again, never an active
count-at-limit pending row. Unsent tiles are not saved. After correct answer,
restore resolved S4, both narrative truth and known ward, and the original bound
success line once; repeated receipt replay adds no grants or attempts.

Load checks a bounded row's count against its dialogue's limit (`validAttempts`), its actor, source and
roles. A lower or higher count within the limit opens. Reopen does not reconcile topic truth with
grants: a fact has other lawful writers, so its current value is no evidence of who wrote it
([principle](../lessons/storage.md)).
Missing/null/corrupt bounded counts or bindings and
pending-at-limit states refuse `save_corrupt` without repair/deletion.
No defaulting a missing counter to zero on load.

Light changes, location changes and death may make the pending answer unavailable;
Close stays usable. Death preserves discovery, knowledge and active/resolved S4;
after ordinary same-body recovery, Close if needed and Talk to the same reachable
wisp immediately. This adds no item requirement or new danger. From the shrine,
all new walking routes and the owned-corpse exception remain gear-free. Failed
COMMIT, both uncertain-COMMIT outcomes and lost acknowledgement retain the existing
fence/reconciliation rules; prove them with real SQLite at attempt, final wrong
and correct transitions. Current-release mismatch remains explicit; no adapters,
silent counter repair or save deletion is authorized.

### Village consequence recovery

**Selected D9 contract.** The accepted bell receipt and causal
event bind exact actor, room, time and one cue occurrence. A normal scripted action
invocation omits `target_id`: recover its exact detail from the pinned scripted action,
as ordinary action-scripted action admission does. If an explicit target is present,
it must be that same detail; malformed or foreign explicit targets remain corrupt. Cold reopen can
reproduce its retained past narration without emitting a new cue or reapplying
consequences. Persist the hound suppression generation/deadline, resume job,
actual encounter cancellation and population state with the ordinary changed
rows plus receipt. Reopen validates them against the committed bell cause,
release pin and hound plan; malformed or mismatched rows are typed
`save_corrupt`, with in-place Start over and no repair or item deletion.

The Study gate is derived from fox history and current corpse rows/containment,
not a second saved door state or recovery ledger. Use a controlled valid world
or isolated seeded save to produce the Study corpse; ordinary chapter play has
no Study death producer. Validate each legal intermediate: owner corpse
created in Study with roots, owner entrance, each
ordinary physical Take, emptied corpse, egress and later re-entry refusal.
Receipt replay cannot create a second root transfer or reopen the gate from
historical custody. D6 underwater recovery remains location-specific. Prove
real SQLite cold reopen, failed COMMIT, both uncertain COMMIT outcomes, lost
acknowledgement and same-invocation replay at bell suppression/resume and
Study recovery boundaries; input/elapsed stays fenced until reconciliation. The current regular population
job and its suppression resume job may share one writer group when one advance
runs both (Beads `loka-dto9`); cold-load must distinguish this bound pair from deer sight
handoff reuse.

## Commerce and services

### Shop recovery

The selected [B3 exchange](mechanics.md#pegs-immediate-shop-b3-selected-contract)
changes the exact item's containment row and both penny rows with one receipt.
Failed or unknown COMMIT follows the existing fence and reconciliation path. Receipt replay
cannot pay or move the item again. Opening re-counts no coin and follows no ware: any balance and
holder that parse are taken as they are, because every list of lawful causes refused honest play as
a mechanic was added (loka-kgd.224). What a trade moves is held by the kernel's tests, and that rows
follow receipts by `coldReopen` in tests.

### Service recovery

[B8](mechanics.md#b8-mauds-immediate-services-selected-contract)
stores only changed balances, entitlement, meal stock, ale row and settled MV
plus head/receipt in the existing transaction. No service ledger/table, save
migration or reset-on-open exists. Reopen checks the liquid rows ([liquid](#liquid-recovery)) and
re-derives no payment, stock or entitlement.
A [bank](mechanics.md#property-and-bank-toolbox-rows-24-and-25) receipt carries
a second money pair, body to vault for a deposit (after the fee) and vault to
body for a withdraw (before the fee).

Never grant, refill, delete, heal or repin to repair a save.

Real failed COMMIT and uncertain-not-committed reopen all prior state; uncertain
committed/lost acknowledgement reopen all next state. Input and elapsed remain
fenced while unknown; exact invocation replay charges/consumes/grants nothing
again. Reopen unpaid, paid-before-Rest, meal-used, ale-partial/empty and actual
same-body death/recovered states, then invoke their next consumer. Confirmed
service narration is retained once at the original Maud detail through the
committed command identity, never inferred from an unrelated latest receipt.

## Character, skills and lessons

### Character choice recovery

The `characters[CharacterId]` row is one immutable `character.select` value holding ancestry and all six textual-ref attribute values. D11's once-only selection belongs to the character identity, not the body returned from death. The selected ancestry, six values, initial acquired skill and initial Priory/Fen value commit with one command receipt through the existing changed-row transaction. No partially selected state may be adopted or rendered. Initial no-choice is legal only before that command and admits no ordinary gameplay. Reopen and reconciliation validate the pinned declaration against the exact character and selected effects; missing/null/malformed or contradictory rows and accepted receipt evidence return typed `save_corrupt` without repair or deletion. The existing explicit Start over remains available. A mismatch with a release not carried still refuses by pin, never reinterprets a previous character choice.

Failed COMMIT leaves no selected state. For an uncertain COMMIT, fence input until receipt reconciliation proves either the full choice or its absence. Lost acknowledgement and same-invocation retry replay the one committed result; a new invocation with a different choice refuses without changing attribute, skill or faction rows. Cold reopen is required before and after choice, after later training, after death and owned-corpse recovery, and after a refused incompatible pin. The installed row and receipt validators enforce this shape; the [D11 source review](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/reviews/2026-10-06-d11-character-choice-primary-review.md) records real SQLite fault/replay/reopen proof. Adoption keeps structural sharing.

### Learned-skill and lesson recovery

**API1.18 recovery contract.** [C1 acquisition](mechanics.md#c1-training-and-armed-defense-selected-contract)
uses changed fact, resource, containment and choice rows with the same head/receipt
transaction. No table or save-format change is required. Derive current qualification
again from the pinned cartridge policy on every open/use; do not save or repair it.
Cold reopen must accept every legal state after Talk, each lesson, Wear/Remove,
Attack, defended round, opponent death, player death and possession recovery.

A saved skill fact is a fact row like any other: load checks its type and target
([facts](#entity-and-pair-fact-recovery)), not which lesson granted it or what was paid.
Closed/replaced encounter jobs leave no row; one in an older save stays harmless after reopen. Do not cache weapon
or defense eligibility in an encounter: the later due consumer re-reads saved custody,
membership, qualification, life and posture.

Real failed COMMIT and both uncertain-COMMIT outcomes prove all prior or all next
cost/membership/custody/choice/HP/RNG/job/head/receipt state. Fence input and elapsed
work until reconciliation. Lost acknowledgement and exact receipt replay charge,
grant, draw and narrate no second time. Existing pin refusal and explicit confirmed
Start over remain; C1 supplies no old-save migration or silent deletion.

### Lesson, careful Harvest and discount recovery

[D12](mechanics.md#d12-practical-skill-consumers-selected-contract) uses C1 reserved acquired facts and dialogue choice/history, B3 participating balances and B5 ordinary item custody. Each lesson, careful Harvest or Buy commits its complete changed rows, head and one receipt before memory adoption/reply; no skill table, saved qualification, quote row, stock count or extra money ledger is introduced.

A learned skill, a harvested herb or a purse opens as its row says; no lesson, harvest or price is worked out again.

Cold reopen covers each legal Talk/Choose, learned-but-unqualified, careful two-item transfer, ordinary stock-one Harvest, shop exchange, storage/drop/death/recovery and later S9 state. Prove real failed COMMIT, uncertain absent/committed outcomes, lost acknowledgement and same-invocation replay at all three new boundaries: all prior or all next truth, fenced input/elapsed until reconciliation, no second fee, transfer, grant or narration. Pin mismatch remains explicit refusal with no silent reset; frozen fixture histories remain unchanged.

<a id="d7-deer-recovery-planning-contract"></a>

## Harvest, fuel, liquids and food

### Stock and repeat recovery

[B5](mechanics.md#s9-infirmary-herbs-b5-selected-contract) stores ordinary authored
item custody, the latest bound S9 occurrence and its bounded contribution fact.
Stock is derived from custody; there is no persisted harvest count or reward mint.
Every changed custody/fact/quest/choice row and its receipt use the existing single
transaction, failed-COMMIT fence and unknown-COMMIT reconciliation. Exact retry
returns the committed result without transferring stock or adjusting faction again.

Reopen accepts lawful empty patches, partial harvests, storage/drop/death custody,
active S9 with temporarily missing herbs, every resolved occurrence and the next
explicitly accepted occurrence. Validate exact eligible/reward identity sets,
latest actor/Wick binding and occurrence transitions, distinct exchange IDs,
receipt-bound transfers and actual S9 contribution. Reconcile S9 contributions
and B2/unrelated lawful faction adjustments at their own saved revision; do not
compare an old faction result or item holder with only today's rows. Ordinary
Take/Drop/Put/Give/death transfers can lawfully change post-exchange custody and
must not be classified as corruption. The actual current rows must agree with the
receipt-evidenced sequence; a resolved exchange requires its whole transfer and
quest evidence, and an old completion cannot justify a later active occurrence.

Malformed/out-of-range contribution, reused occurrence, missing/duplicate item,
forged transfer or contradictory current rows yields typed save_corrupt without
repair or deletion. B3's penny/S2 reconciliation remains intact: S9 never changes
pennies. Lost acknowledgement, both uncertain COMMIT outcomes and reopen must
produce all prior or all next truth. No migration, save reset, fresh replacement
item or receipt-derived second ledger is introduced.

For API1.17 explicit repeats, a committed `quest.retire` removes the prior
resolved quest row in the same changed-row transaction as the new activation.
Only that typed operation deletes a row; receipts retain prior occurrence proof.

### Fuel and dark recovery

[B4 fuel](protocol.md#fuel-composition) rows initialize once from the
pinned current release (authored charge, unlit, at the fresh-world clock), then
persist independently of custody. Source/supply
changes and their bound receipt commit together before memory adoption or success
narration. The loader validates required exact authored instance rows, safe bounded
charge, valid source/supply binding, boolean lit, supply unlit and timestamps not
later than the saved clock. Missing/wrong-item rows, charge overflow or impossible
metadata yield typed `save_corrupt` without repair, refill, deletion or repinning.
A stored lit source whose confirmed fuel has exhausted is lawful; its effective
state is unlit, and reopening does not restart its interval.

The dev replay reconciles accepted fuel-changing receipts in saved revision/clock order from the
authored initial rows, binding command ID, actor, exact source/supply IDs and their
historical custody. Each full prior row and settled replacement must match that
command's burn/ignite/douse/refill semantics; the resulting stored rows must match
the current save. It rejects a missing debit, fabricated refill, wrong participant,
reordered receipt or unexplained bounded charge as `save_corrupt`. Read historical
fuel at its commit, not at today's clock; time/custody receipts do not refill rows.
`receiptHistory` proves this through the kernel's pure fuel transition in tests and dev tooling;
opening does not run it ([no replay at open](#what-reopen-proves)). No second replay writer or
additional event ledger is created.

Real SQLite proof covers fresh/unlit, lit, doused, partially refueled, exhausted,
sold/bought-back, nested and corpse-held states. Failed COMMIT retains all prior
rows; both unknown-COMMIT branches reconcile all prior or all next rows, including
supply debit. Lost acknowledgement and exact receipt retry never consume oil or
fuel twice. B3/S2 receipt and balance reconciliation remains intact.

Prove a real controlled lethal combat occurrence in an opted dark room with the
only light and a nested bag among the actual corpse roots. Reopen before recovery,
walk the shrine's equipment-free route, inspect only the owned corpse and Take the
same roots/descendants through existing carrying and lid checks. Repeated death
retains previous corpses and exact fuel custody. This is fixture-driven combat,
not a new production Well Shaft danger or public death command. Keep the existing
production cellar recovery proof green; darkness adds no dependency on lost gear.

### Liquid recovery

[B7](mechanics.md#b7-well-and-waterskin-selected-contract)
uses the existing state_row transaction for exact vessel liquid rows, head and
receipt. No liquid table, second ledger, save-format migration or automatic
refill/reset is added. Initialize empty rows only when creating the pinned fresh
world. Every opted authored instance requires its row even while ground, nested,
Peg-held, sold back or corpse-held. Load rejects missing/extra/wrong-item rows,
unknown kinds, noninteger/negative/over-capacity quantities and null/positive
mismatch as typed `save_corrupt`, keeping the file intact.

Bounded revision-ordered validation starts from authored initial rows and checks
each accepted liquid-changing receipt's exact command ID, actor, source/vessel
identities, historical custody and full prior/replacement quantities. Fill must
prove the declared current-room source, compatible free capacity and resulting
carrying admission at that commit; Pour must prove eligible custody and both
equal debit/credit; Drink must prove the exact kind and serving debit. Reuse pure
transition validation, not a second gameplay writer. Ordinary transfers preserve
liquid and may lawfully change historical holders. The final validated quantities
must agree with current saved rows; an unrelated latest receipt or merely
bounded current quantity is not provenance. Preserve B3/S2 penny reconciliation
and any merged B4/C1/B5 consumers without imposing today's custody on their old
receipts. Do not invent receipt fields; extend the actual bounded verifier as
needed to reconstruct relevant historical rows.

Real failed COMMIT retains all prior liquid/custody/head/receipt state. Both
uncertain-COMMIT branches fence input and elapsed work until reconciliation proves
all prior or all next truth. No committed Fill/Pour/Drink is narrated before
adoption. Lost acknowledgement and exact receipt replay return the original
result without another Fill, debit, item allocation or benefit. Real SQLite
reopen covers fresh, filled, partially poured, drunk-empty, nested, sold/bought
back and death/recovered states; explicit release mismatch refusal and Start
over authorization remain unchanged. Unknown successor pins stay unknown until
the final integration release is compiled and independently re-pinned.
### Water and owned-corpse recovery

Accepted descent atomically
commits entry MV debit, bottom custody, occupancy generation/absolute deadline/
one due job, room-entry evidence, head and receipt before memory adopts/replies.
Ordinary resource recovery continues; no periodic MV drain is stored. Current
expiry commits positive-to-zero HP loss, drowning event, corpse roots and
same-body Chapel return together and invalidates occupancy. Surface commits
free movement/entry evidence and generation invalidation together.

Cold reopen preserves the original deadline/current occurrence and settles
trusted elapsed debt. At/past expiry, death settles before any subsequent action;
reopen never renews the deadline. Canceled jobs cannot kill a surfaced or later
re-entered body. Unknown COMMIT fences later input/elapsed delivery until the
committed or absent branch is reconciled. A captured underwater Up reservation
binds the original occupancy generation: expiration during elapsed preflight
returns `stale_view` at Chapel with one corpse, without executing Chapel Up.
Ordinary same-generation clock settlement preserves the reserved Surface.

Recovery receipt binds original actor/actual corpse, its eligible underwater
room location (or the actor's own room) at acceptance, existing roots and their source/destination custody. Replay transfers nothing twice. Later movement or
another death cannot invalidate valid historical custody; emptied corpse remains.
Malformed occupancy/deadline/job/cause/ownership yields typed `save_corrupt` with
in-place Start over, no reset/repair/deletion. Prove cold reopen at every committed
entry/surface/expiry/recovery intermediate, genuinely failed COMMIT, uncertain
committed/absent COMMIT, lost acknowledgment and replay using real SQLite;
browser refresh is separate proof.

### Finite food and terminal custody recovery

**D4 source recovery contract.** [D4 food](mechanics.md#d4-homes-finite-apples-and-eat-selected-contract)
persists ordinary item containment and the adjusted recovery row with the Eat
receipt in the existing changed-row transaction. The immutable consumed-holder
ID/kind is reconstructed from the current cartridge and independent allocation;
no mutable food-count or new persistence table is selected. Loader validation
admits only opted edible identities in that holder, with terminal entry justified
by the revision-ordered exact actor/item/source/destination/benefit Eat receipt.
Reconstruction rejects transfer out, forged entry, mismatched holder or benefit,
a consumed item restored into circulation, and unsupported pins as typed corruption
or explicit mismatch, without silent repair/deletion.

Narration reconstruction classifies an accepted Eat (`consume` of an edible item, loka-kgd.209) as a World result, never a
consumed-item detail. Its saved command must match the receipt command ID and
actor, typed `eaten` item, same-item body-to-consumed transfer, recovery adjustment
and that item's authored narration key at the accepted history prefix. Return the
existing narration record with this exact `command_id` and lines, omitting
`detail_id`; do not infer routing from current item presence or unrelated latest
narration. Live recovery requests the sent Eat command; ordinary cold reopen
selects the latest saved narratable receipt and preserves its validated identity.
No new history table is selected. Forged command/item/narration linkage yields
typed `save_corrupt`, not a fallback success sentence.

Prove real SQLite reopen at fresh stock, each harvest, stored/dropped/given food,
owned-corpse custody, consumed food, each NPC schedule departure and each child
variant (including following/separated escort). Exercise later actual Eat after
retrieval/reopen. A genuinely failed COMMIT leaves both custody and MV unchanged;
uncertain COMMIT must reconcile committed and absent branches. Lost acknowledgement
and same-invocation replay return one confirmed Eat, never another benefit; a new
invocation on that spent ID refuses. Preserve pending-save input refusal, exact
current-release mismatch handling and in-place explicit Start over for corruption.

## NPCs, combat and bleeding

### Patrol attempt recovery

The [typed patrol](mechanics.md#s3-finite-watch-patrol-c2-selected-contract)
uses existing changed-row state storage and receipts. Load/reconcile validate its
original actor/body/Tobin, exact S3 instance/activation choice, attempt start or
restart command identity, bounded route cursor/status/credit and revision-ordered
transition evidence. Each credited checkpoint must trace to that attempt's accepted
player movement, expected edge and co-present original leader; the leader's own
entry alone is insufficient. Rejoin never retroactively supplies missing entry proof.

Together starts with co-location; awaiting starts with the leader at the cursor destination
and the player at the preceding source. A load does not check where the two stand, nor does it refuse a leader off the
cursor: a ferry, an arrest or a rule moves either, and every patrol press checks the rooms itself. Paused/failed permit lawful later player travel,
including co-location before explicit recovery. The patrol leaves its leader at the saved route
cursor in all states. Completed requires all four proven distinct entries, S3's
own resolved `completed` receipt and matching reserved trust. Historical final
co-location must not reject later player travel, gear loss, lesson payments or death.
No patrol row exists before activation; failed attempts keep S3 active and credit
empty, with a same-body fatal event/return receipt. Restart has its own new attempt
identity and cannot reuse historical credit. Completed trust and retained rows must
agree in both directions; current co-location/trust is never terminal proof.

Cold reopen each boundary: start, leader ahead/player behind, joined checkpoint,
pause, arrival before Rejoin, failed death, player return, Restart and completion.
Cross-check full definition refs/scopes, choice/command IDs, event cause/correlation,
transfer source/destination and complete prior/result rows. Malformed/missing rows,
unknown or duplicate credit, impossible cursor, swapped leader/actor/quest,
forged terminal or old-attempt credit return typed `save_corrupt` without repair or
file rewriting. Existing storage-error and pin-mismatch distinctions remain.

Failed COMMIT, unknown-not-committed, unknown-committed and lost acknowledgement
prove all-old/all-new movement/attempt/quest/trust/head/receipt. Exact receipt retry
moves, credits, restarts and rewards nothing twice. Reconcile lawful intermediate
states with the later consumer, including concurrent child following/separation;
no new snapshot, periodic checkpoint, migration or receipt ledger is introduced.

### Living population recovery

[C3 composition](protocol.md#spawned-bundles-and-population-composition)
saves immutable spawned identities, containment, HP, separately keyed slot rows
and plan control/current job, RNG, encounter/death changes, head and receipt through
the existing changed-row
transaction. Genesis binds the same checked initialization to revision0; later
origins bind their exact accepted creation command/job occurrence. No loader
reconciliation spawns an animal, heals HP, replaces an identity or repairs a slot.

Validate full pinned plan/bundle/template refs, slot/generation/member/role and
creation occurrence, paired initial parent, actual HP rows and current job/due
binding. Require exactly the declared ordinal slot keys; control stores no duplicate
membership index. A fatal receipt changes only its bound slot, while a plan-job
receipt advances control and actual birth/replacement slots. Cold reopen
and uncertain-COMMIT reconciliation accept a fight and a plan job of one time with the same conserved
fatal slot/corpse/pelt and one current plan successor. No-op rewrites of other slots
are not valid transition evidence. Later ordinary pelt custody may be its hound,
public corpse, room, player, bag or other legal owner; validate revision-ordered transfer/death evidence rather
than requiring its original parent forever. Old HP0 hound identities remain valid
corpse victims after their slot advances. A due time must trace to that member's
positive-to-zero fatal event at fatal clock + declared delay. Fresh/never-used,
living and replacement-eligible slots have the mechanics' distinct row shapes.

Require matching causal command IDs, full refs/scopes, writer groups, event cause/
correlation and complete prior/result slot rows for creation, fatal eligibility
and replacement. Reopen accepts every lawful complete intermediate state, including
live members in either area room, partially injured or engaged members, retained
dawn surplus, dead slots before/at due and old pelts already taken after replacement.
Invalid/missing HP, orphan bundle, swapped plan/parent/generation, impossible member
or job/receipt proof is typed `save_corrupt`, with no rewriting or skipped rows.

Real failed COMMIT, unknown-not-committed, unknown-committed and lost acknowledgement
must reconcile all-prior/all-next identities, slot/generation/due, custody, HP,
RNG, jobs, encounters, head and receipt. Fence input and elapsed until resolved;
receipt replay allocates/transfers/schedules nothing twice. Exact unavailable or
mismatched release pins refuse explicitly; only explicit Start over replaces the
save. No save migration, periodic checkpoint or second population receipt ledger
is selected. Browser reload/Book evidence is distinct from real SQLite faults.

### Pack and flight recovery

[C4](protocol.md#pack-encounter-and-flight-composition)
persists the encounter's exact active roster/primary/cursor/job, selected attacks,
HP/RNG/death, enemy movement and per-slot last-flight clock with ordinary changed
rows, head and receipt in one transaction. Reopen validates current pin, complete
prior/result transitions and causal Attack/run_job/flight/death evidence; replay
never re-admits helpers, rotates again, transfers a pelt or rolls again.

Validate bounded unique same-plan current-generation IDs, original attacked
primary/admission evidence, current primary/cursor membership and exact current
job/round/due relation. Bind flight to the selected living hound, actual departure
room/legal edge, threshold, slot generation and occurrence clock; later legitimate
wandering, death, replacement and pelt Take do not invalidate historical flight.
`last_flight_at` is null or a proven flight clock not greater than the saved clock,
not a freely forgeable timestamp. Old HP0 victims remain valid historical corpse
identities after C3 replacement; no loader heals, moves, deletes or repairs them.

Accept lawful partial states after Attack, each helper's turn, primary death/
reselection, successful or blocked flight, final withdrawal and whole-pack player
Flee/death. A member may lawfully be absent before a pending round through another
registered movement consumer; as in installed combat, validate its actual legal
custody and evidence rather than require historical co-presence forever. The next
round prunes it without remote attack, repairs selection and closes when empty.
Unknown/malformed membership, forged flight/primary/cursor/slot/job or missing
receipt linkage is typed `save_corrupt` without rewriting bytes.

At equal flight/population deadlines the flight runs first, whatever the job ids
([order of one instant](protocol.md#order-of-one-instant)), including the same-clock
wander suppression. Real failed COMMIT,
unknown-not-committed, unknown-committed and lost acknowledgement reconcile the
complete prior or next encounter, flight clock, custody, slots/control, HP/RNG,
jobs, head and receipt. Fence input and elapsed until resolved. Pin mismatch is
explicit refusal, with no silent deletion or compatibility adapter. Browser Book
reload remains separate from real SQLite transaction/fault evidence.

### Deer recovery

Persist each of the three plan controls and one-slot rows, immutable deer/hide origins, current sight binding/job, ordinary location/HP/encounter/corpse/custody, last-flight clock, head and receipt with changed rows in one transaction. The kernel checks the current generation, role, parent and sight job against each other (`kernel/ts/src/mechanics/population/saved.ts`); do not require a historically fled deer to remain in its departure room. Reopen every lawful committed prefix, including pending sight while combat is open, an expired sight job's successor still pending, a flight at the very time of a survived round, death canceling sight, a living fled member, dead slot before/at replacement and old owned hides after replacement.

Row checks that do not need history stay `save_corrupt` without rewriting bytes; evidence only a replay could compare is [not checked at open](#what-reopen-proves). Genuine failed COMMIT, unknown committed and absent COMMIT, lost acknowledgement and same-invocation replay resolve the complete prior or next state with no duplicate animal, hide, transfer or job. Preserve explicit release-pin refusal and in-place Start over; do not migrate or delete an owner save silently. Browser refresh is separate evidence from real SQLite fault proof.

Cross-mechanic writer-group authorization is not proved at open
([no replay at open](#what-reopen-proves)). A decreasing group number is
not itself damage: a job may resume its group after another job ran.
[Reproduction and developer evidence](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/evidence/2026-10-06-deer-bleed-recovery/README.md).

### Bleed and bandage recovery

Persist the typed C5 status row, HP, current job, exact item custody, skill fact and receipt with the normal changed-row transaction before memory adoption/reply. Reconstruct the current release's inactive generation tombstone or active instance from revision-ordered accepted producers, refreshes, ticks, cure, expiry and deaths. Require actual positive nonfatal C3 hound loss for an application, monotone generation, preserved next due on refresh, one matching live job, ordered tick/expiry and same-body death cleanup. An old hound may have died or fled after applying a valid bleed. Null/malformed fields, impossible time/job/producer/body, unexplained HP loss or active postdeath bleed are typed `save_corrupt`; no silent repair.

Extend D4 terminal-holder recovery for the exact C5 bandage path. A historical accepted `bandaged` must bind its saved command ID/actor, the directly held opted item at that revision, acquired and then-current qualification, active matching effect generation, same-item transfer to the existing consumed holder, status/job removal and authored narration. Later qualifications, HP or item custody do not retroactively invalidate that accepted history. No unrelated item can enter or leave the holder. Cold reopen routes the confirmed bandage line once to Combat if the same encounter remains open, otherwise the World log; neither an inaccessible item page nor unrelated latest receipt may supply success. Pending/refused/faulted commands add none.

Cold reopen after application, refresh, each tick, expiry, cure and fatal return, then exercise a later real consumer. Reopen both canonical same-due bleed/round orders after Flee and re-engagement, including round-first refresh of a former expiry and tick-first fatal cleanup. A forged paired occurrence, second bleed successor or missing current round/bleed job is corrupt; a foreign same-target job retains ordinary conflict refusal. Real SQLite failed COMMIT leaves all prior HP/status/job/item/encounter truth; uncertain absent/committed COMMIT fences input and elapsed until reconciliation. Lost acknowledgment and exact invocation replay consume the bandage once and never rerun cure. Unsupported release/API/hash refuses explicitly; preserve bytes and in-place Start over. Browser refresh and headless simulation supplement, not replace, this durability proof. Owner-save access and native testing remain paused.

## Travel and expeditions

### Ferry and lesson recovery

One accepted crossing commits changed actor/Sedge penny balances when positive,
body and eligible follower custody, normal room-entry evidence, head and receipt
together before memory adoption/reply. Free return and owned-corpse recovery
crossings have no penny write. Reopen and reconciliation validate the original
endpoint/route/quote/recipient, prior/result balances, corpse ownership and
nonempty isle custody at the original accepted revision, and exact body/follower
transfer from one source room to one destination. Later corpse retrieval, death,
Child separation or other payments cannot invalidate a valid prior crossing.
Missing charge, charge without move, extra charge, wrong-owner waiver, forged
recipient/endpoint, or fabricated room entry yields typed `save_corrupt` with
in-place Start over; no repair or silent deletion.

Sedge's free lesson uses C1's skill/dialogue receipt and reserved acquired fact
validation. A replay cannot teach twice; an unlearned or learned fact cannot be
inferred from dialogue prose. Check a real failed COMMIT and both uncertain
COMMIT branches at paid outbound, free return, recovery and lesson boundaries.
Until resolution, input remains fenced and the visible Book claims no success.
Cold-open every legal committed stage, including death at the isle and actual
owned-item recovery from the current Chapel Nave shrine route.

### Route and Read recovery

[D5](mechanics.md#d5-dry-deep-fen-exploration-selected-contract) adds no state
schema or new writer. Ordinary current-room custody, original Q2 message/escort
rows and exact Read receipts remain authoritative under the new source pin.
Reopen must retain every new location, the original separated child at its actual
location, and original message custody without granting knowledge or Q2 credit.
A failed/uncertain movement or Read COMMIT and exact invocation replay use the
existing receipt rules; no source-change migration or repair is selected.

### Crow coin and nest recovery (selected contract)

The ordinary changed-row transaction commits Drop intent, each acquired/leg/deposit or fallback job, Shoo/Attack release, corpse transfer, nest custody, head and receipt before memory adopts or replies. A bound crow job stores the closed acquisition/leg/return phase that created it; replay checks that phase and prevents a completed stale acquisition from masquerading as a completed return at a same-time wander boundary. Reconciliation binds the real D6 coin definition and one exact EntityId through direct room→crow→nest custody, or room/corpse fallback. The occurrence has the exact item only during acquisition/transport and a null item during return. Its phase, crow member generation and current pending job or paused encounter trace to revision-ordered committed Drop/job/combat evidence. Historical lawful custody stays lawful after later player Take, nest movement, death or replacement. A new Drop may bind a crow only after its return ends at authored home; a different crow may take a later Drop while the first returns. No save-time job repair, coin mint, deletion or guessed provenance.

Cold reopen accepts each complete intermediate: dropped before acquisition with job-bound intent, crow-held at every corridor room, original nest taken/closed/full, delivered, each return leg, ordinary recovered, Shoo/Attack release, paused combat and resumed return, fatal corpse custody and replacement. Missing/duplicate custody, forged job generation or cause, a coin held by two crows, a crow in no room of this world, missing/extra return job, live return during combat, ninth direct nest root or postdeath live transport is typed `save_corrupt`, preserving bytes and in-place Start over. Actual failed COMMIT leaves all old state; both uncertain COMMIT branches and lost acknowledgement reconcile whole old or new state while input/elapsed are fenced; exact invocation/job replay transfers once. Real SQLite fault/reopen proof is separate from browser refresh. Unsupported predecessor/release/API/hash refuses explicitly with no silent migration or owner-save access.

### Expedition recovery

Save the exact S27 quest occurrence, `ExpeditionAttempt` row, player location/body/life, optional C4 encounter, terminal fact/faction changes and one receipt through the existing changed-row transaction. Load checks that the one row is an attempt of its own quest's instance (`expedition-save.ts`); how it came to its cursor, shelter or result is not proved. A lawful later exit, death, faction change or Sedge conversation cannot invalidate historical completion.

Cold reopen at Start with/without an eligible hound, each cursor, wrong in-footprint travel, outside-footprint failure, fatal return, immediate Restart and final completion. A corpse remains reachable by ordinary routes; S27 never changes D6 underwater or D1 isle recovery. Real SQLite failed COMMIT, uncertain absent/committed outcomes, lost acknowledgement and exact-invocation replay prove all-old/all-new attempt, movement, combat, quest, fact, faction, head and receipt; fence input/elapsed until reconciliation. A new invocation cannot spend a historical receipt to grant credit again. Unsupported release/API/hash refuses explicitly with in-place Start over. Headless simulation and isolated browser refresh supplement the real save proof; native/owner-save access remains paused.

<a id="d8-crow-coin-and-nest-recovery-selected-planning-contract"></a>

## Knowledge, reading and rest

### Book knowledge and Read recovery

Installed [D2](mechanics.md#d2-held-books-and-public-priory-selected-contract) stores
ordinary custody, schedule locations and B6 typed knowledge facts; it adds no book
cursor, transcript, topic ledger or snapshot. A topic fact has other lawful writers
(B6, ward, a reaction), so reopen does not reconcile it with a historical Read
([principle](../lessons/storage.md)). Already-known Read supplies narration without a
new grant. Later Drop, Put, lid closure, travel, schedule movement or death cannot
invalidate historical Read.

Real SQLite reopen must accept every legal committed intermediate: ground books,
directly held, open nested holding, closed nested holding, each learned topic,
already-known reread and later stored/dropped/dead states. Reopen the novice overlap
and departure, then exercise the next ordinary Read/Talk/move consumer. Missing or
malformed topic mapping/fact row returns typed `save_corrupt`, with existing in-place Start over and no silent repair/deletion.
Operational read failures keep their existing storage-error handling.

Failed COMMIT, both committed and absent uncertain-COMMIT outcomes, and lost
acknowledgement preserve all-prior or all-next knowledge/receipt state. Exact retry
replays the original response and grants nothing twice, including after later
custody changes. Retained Read narration routes once to that exact book detail;
restore its currently reachable parent chain only when projected, with normal
scene/chapter precedence. An unavailable book yields no invented visible route or
World/other-book narration fallback. Current-release pin refusal remains explicit.

### Discovered-place and observation recovery

A fresh save records its entry-room visit for the starting character. Each new visit
and visible NPC observation commits changed knowledge rows with the body-entry or accepted
Look receipt, before memory adopts the proposal. Reopen derives immutable map positions
from the pinned release, never from saved coordinates. An unvisited current room,
malformed rows, wrong actor ownership, impossible room/NPC references, duplicate IDs and
invalid logical times are typed `save_corrupt` with in-place Start over; no row is
silently repaired. Failed COMMIT keeps prior knowledge, both uncertain COMMIT outcomes
reconcile to exactly prior or next knowledge, and lost acknowledgement/retry creates no
second visit or newer invented observation. Pinned-release mismatch remains explicit
refusal with no silent deletion or migration.

### Dream recovery

The [S10 Rest/dream](mechanics.md#s10-lantern-rest-and-dream-b9-selected-contract)
uses existing fact, quest, choice and receipt tables. There is no snapshot, new
save format, dream ledger or save-on-display. First-Rest credit, S10 activation
and scene beat1 start commit together even when presentation is deferred.
Each Continue/branch writes its checkpoint/choice with its receipt.
Final end, `dream_seen=true`, S10 `resolved/acknowledged` and receipt commit in one
transaction before adoption and confirmed narration. No dream completion report
is allocated. Closing or resuming presentation never manufactures an end.

Cold reopen and reconciliation validate the exact revision-ordered chain: B8
paid entitlement/payment before the qualifying Rest; stored root Rest command,
actor/body/prior position/actual Inn Rooms, full refs/scopes and causal event;
first-Rest fact and unique S10 instance; scene start and each bound beat/choice;
final acknowledged scene end and its sole memory/quest resolution. Bounded
current facts alone do not prove history. Choice source/beat/anchor/actor,
continuation id, root cause/correlation and branch must agree with receipts;
a swapped unrelated Continue cannot justify the memory. Check evidence in both
directions so a terminal receipt cannot justify today's active S10 or vice versa.
Lawful later payment, travel, elapsed, body death/return and other modal scenes
must not invalidate original anchor/body proof. Ending preserves the chosen
branch; neither reopening nor death changes it or resets entitlement/credit.

Admit unseen/unpaid, paid-before-Rest, started/deferred, each shown narration,
pending choice, each selected final line, closed/away/combat/returned and ended
states, then exercise their next actual consumer. Wrong/null rows, impossible
cursor/branch, duplicate S10/start/end, forged paid/Rest/memory, missing/wrong
receipt event, early memory or mismatched terminal quest yield typed
`save_corrupt`, preserve the file and offer existing recovery; never silently
repair, export, delete or repin. Explicit missing-release refusal still applies.

For qualifying Rest, choice and final acknowledgement, real
failed COMMIT and unknown-not-committed reopen all old; unknown-committed/lost
reply reopen all new. Fence both input and elapsed until reconciliation. Exact
invocation replay preserves the original result and adds no credit/branch/memory.
Confirmed narration restores to the actual bed/dream nesting by committed command
identity; when away, retain honest history and Resume availability on legal return,
never an invented Inn Rooms backdrop or unconfirmed completion.

Ordinary dialogue/finale validators select dialogue-owned choices and do not check the
scene-owned row. Continue/Choose narration
recovers to the UI-only `dream:<actual bed id>` detail owner from the retained
scene binding; this is local history routing, not a saved row or invented entity.
After the ordinary chapter Continue, cold launch stays at World. Resume is offered
only at the projected safe bed, and retained history appears in its dream child.
## Status recovery

Persist the `statuses` row, the resource, the job and the receipt with the normal changed-row transaction before adoption and reply; the row key is the canonical status target text. Since [row G3](mechanics.md#statuses-on-npcs-and-things-toolbox-row-g3) the holder in that key may be an NPC or item, and since [status reader 9](mechanics.md#a-room-as-a-status-holder-status-reader-9) a room; the row and job shapes are unchanged, so an older save's rows load as before, and the due job finds its row, and so its holder, by job id on reopen as in play. A [permanent](mechanics.md#permanent-statuses-toolbox-row-w8) row has no job and reopens as stored, unless it ticks: then its job is found by id on reopen as a timed row's is, and elapsed catch-up runs its ticks as play would; load does not check status rows against their definitions, and the reopen tests are `mobile/authority/local-story/scars.test.ts` and, for a ticking one, `mobile/authority/local-story/permanent_tick.test.ts`. Cold reopen re-decides the accepted application, ticks, expiry, cure and fatal return like any other receipt. A pending status job after a cure or death is lawful and completes without change on delivery.

## Quest deadline recovery

A [generic quest deadline](mechanics.md#quest-deadlines-toolbox-row-w24-engine-half) persists its job row, the instance row and the receipt with the normal changed-row transaction before adoption and reply; the countdown is derived from the job on reopen, nothing else is stored. Load checks each job row with a quest instance (`mobile/authority/local-story/job-save.ts`): its quest must declare a deadline and the row must belong to the save's character and, while its instance row exists, to that instance's quest and player scope. A generic deadline's row may outlive a retired instance; a legacy one's (it has a `fact`) needs its instance and the authored due time. Any other row is typed `save_corrupt` (Start over), not a load whose next elapsed run faults. A failed expiry COMMIT adopts nothing; a lost acknowledgement replays the committed failure once (`mobile/authority/local-story/quest_deadline.test.ts`).

## Levelling recovery

[Experience and levelling](mechanics.md#experience-and-levelling-toolbox-row-4) persist the `levelling` row, keyed by its canonical target text, with the kill, reaction or Raise that wrote it, the head and the receipt, in the normal changed-row transaction before adoption and reply. Level and unspent points are derived on reopen from the row and the cartridge's thresholds; a [death penalty](mechanics.md#death-penalties-toolbox-row-47)'s loss is the same row write; nothing else is stored. Cold reopen re-decides the accepted kill, `experience.grant` and Raise like any other receipt, and replay of a Raise returns the original receipt without spending a second point.

## Entity and pair fact recovery

[Entity and pair facts](mechanics.md#entity-and-pair-facts-toolbox-row-w2) persist in the existing `facts` section with the normal changed-row transaction before adoption and reply; a row's key is the canonical fact target text, which for a `per_subject` fact includes the subject's `subject_id`. Rows of older saves have no subject and load as before. Load checks every fact row (`mobile/authority/local-story/facts-save.ts`): its key must decode to a valid fact `MutationTarget` in canonical text, at this save's character (player) or world context (instance), of a declared fact at its scope, with a subject exactly when the fact is `per_subject` and that subject an NPC, item or detail of the world, and a value of the fact's type (invariant `facts_typed`). Any other row is typed `save_corrupt` (Start over), never a load that later reads a shared row or faults. Cold reopen re-decides the talk, choose, scripted action and reaction receipts like any other (`mobile/authority/local-story/scoped_facts.test.ts`).

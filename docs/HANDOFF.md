# PM handoff

The present only: open work, next steps, owner questions, and standing owner rules the repo does not state
yet. Rewrite this page in place once per session, at its end; never add dated session sections. History lives in git, Beads and `docs/reviews/`; lessons
go to [PM lessons](lessons/pm.md) ([harness patterns](decisions/owner-decision-harness-patterns-2026-10-28.md)).

AS OF main ec036597f (after #904); rewritten 2026-12-17 at the end of the session that finished the builder-audit
queue. The $20 Pro plan: agent caps are in [owner rules](system/owner-rules.md#process); models and lanes are the
session's call ([third pass](decisions/owner-decision-harness-unhobble-2026-12-09.md#third-pass-same-day)).

**Owner decisions are delegated to the PM** ([record](decisions/pm-decision-owner-delegated-2026-12-10.md)); each
ruling is written there or in its slice's Beads notes. Only the owner can do the real-iPhone walk.

**Usage limits** (the 5-hour one about every five hours of agent work, the weekly one once this session) stop agents
mid-task. A stopped agent keeps its work: after the reset, run `ListAgents` and send every live agent a resume line by
`SendMessage`, including any that sent no failure notice (loka-zsek8). A compacted agent cannot be resumed: spawn a
fresh one with a state note.

## Direction

- **The in-game builder is the authoring track** (epic **`loka-hcnlh`**, design
  `docs/rnd/in-game-builder-mode-2026-11-19.md`): Build mode in the game screen is the only authoring surface,
  responsive phone to desktop. Unwritten lines never show `~` to the owner (ruling 9; #885 closed F5.1). No builder for
  players unless hosted.
- **Lean default** ([WORKFLOW](WORKFLOW.md#lean-default)): at most two developers on non-overlapping slices; one fresh
  reviewer per behaviour slice on the final head; spec text in the slice's own PR.
- **The prologue is v1.** The owner builds Part 1 in `cartridges/prologue/` (**uncommitted on purpose**). Start:
  `bin/author.sh cartridges/prologue`; restart after each merge. **Give the owner http://localhost:19006/?dev=1**,
  never 19007 (Metro's raw port; the save fails there, #769).
- **The owner writes every player-facing word**; agents use `~`. Builder-only labels are agent-written.
- NPC routines (loka-ni2zd) wait for the owner's own design session; 15 `ni2zd.*` slices are deferred to 2027-01-01,
  `.1` is the reopen point.

## Board

The builder UX audit ([audit](design/builder-ux-audit-2026-12-02.md)) and the field guide (`loka-wfrgk.102`, closed)
are done. Merged since #883, each reviewed where it changed behaviour:

- #885 no `~` for an unwritten name out of Build (F5.1), Turn on never offers dev (.65), the delegation record.
- #886 scripts: mutation lock, merge without stashing the owner's files, merge part A without closing.
- #887 a first NPC or room is never abstract (.156); #888 + Add here opens its sheet before its writes (.161).
- #889 builder cleanups (.143/.145/.146/.148/.149); #891 long file paths wrap (.68).
- #890 the cutscene sheet: steps first, engine fields under Advanced (.155, .57, .53).
- #892 field help pass 2 and its guard (wfrgk.102.6); #903 spec cites live in `$comment`, graph 184 → 272 links
  (wfrgk.102.1).
- #893 `Object.hasOwn` for author-named keys (.165); #894 Add dialogue opens its sheet before its writes (.163).
- #895 the Key box clears after Add (.160); #896 list items headed by their tag, `Add <one>` (.158);
  #900 one Add… with Fields and Mechanics groups (.157).
- #897 room lines on the page in Build (.152, F5.3 option b); #899 boxes keyed by drawn box (.150).
- #898 a reload between a gesture's writes keeps its Undo chip (.164).
- #901 the World tab shows only the modules in use, the rest under `All modules…` (.154).
- #902 cutscene triggers: `on: {entered_area: <area>}` (protocol scene@1 gains `entered_area` and compiled `rooms`)
  and dreams in Build (.153).
- #904 Close closes the whole sheet stack; Back goes to the parent sheet; a jump replaces the top sheet (.159).
- `.144` closed without code: `bin/prepush.sh` already typechecks mobile/app when `registry.json` or `card.ts` change.

## Resume, in order

1. **Flaky e2e (loka-4ndk5, P2, with loka-hcnlh.151):** `tests/phone.ts:283`, `:257`, `:323`, `:325`, the builder
   smoke "a one-way exit's reverse comes back by Undo", and the mix lock line in the warnings test. About one PR in
   three needed a rerun. Fix first: they cost a CI round each.
2. **Owner's real-iPhone walk (loka-hcnlh.19):** `.62` (the sheet's bottom under the cues at 390×844) waits for it.
3. **Builder follow-ups (P3, all small):** `.166` #894 nits, `.167` Undo chip with an unreadable journal, `.168`
   an abstract template can add no field, `.169` #897 room-line nits, `.170` a new file's diagnostics in the World tab,
   `.171` #902 nits, `.123` union switch in an area bundle.
4. **Housekeeping from this session's retro:** loka-6ylvm (Playwright apt step), loka-lzrm4 (`beads_checkpoint`
   refuses while the owner's notes are dirty; commit the Beads export by hand until then), loka-mtqky (`mutate_diff`
   misses tests that reach code through a compile), loka-zsek8 (resume step in PM.md).
5. Parked on purpose: `ni2zd.*`; the P3 holds below.

**Owner questions open:** none. Each PM ruling stands until the owner overrides it.

## Code worth reading before touching its area

These are live constraints, not a changelog.

- **Size allowances are tight** on files Build work keeps touching: `kernel/ts/play/story.ts` (312),
  `mobile/app/author/generic.test.ts` (750), `kernel/ts/test/story.test.ts`, `lib/loka/content/source_schema.ex`
  (421). Tests have moved files to fit; split before adding.
- **Spec cites** live in a protocol definition's `$comment` (`bin/system_graph.exs` reads top-level defs only; a
  nested `$comment` stays unread by ruling). Help text carries no cite and no engine word; the guard is
  `test/loka/content_source_schema_test.exs`.
- **Sheet stack** (#904): child sheets push, jumps (`Referred to by`, Find, a palette definition pick) swap the top,
  palette commands push, reopening pops back. The ruling is in the delegation record and `docs/system/book-ui.md`.
- **`#749` (`vduxr.69`):** read `stray_tildes/2` in `lib/loka/content.ex` before touching the placeholder counters.
- **`#751` (`loka-8h2cq`):** the `same_words` lint cap (212, `test/loka/lint_baseline.txt`) still has to come down.
- **`#752` (`x6t.132`):** `CarryingPage` groups held items only by authored `words.plural`.

## Owner's writing list (prologue; text keys, no prose from agents)

`world.levelling.gained`, `world.levelling.level_up`, each `level_reached` line, each skill's `learned`, each rank's
`name` and `reached`, `combat.sanctuary`; combat lines, `tiers`, `conditions`, volley lines; corpse and revival lines;
`combat.title_you_attack` {target}, `combat.title_attacks_you` {attacker}; Well fed and Refreshed status names and meal
and drink lines; the opening dream's scene lines (reverie); ambient lines; the showcase hub sign that still mentions
hunger (`toolbox_showcase/text.json:1461`, `docs/showcase/hub-and-first-districts.md:79`); identity_sampler
`stranger_talk.scene` talk text; every `~` in the prologue.

## Holds

- P3 hold (owner 2026-10-22): kgd.188, 2lvx, 5i4c, x6t.98; loka-x6t.126. Draft #454's work stays on origin branch
  `toolbox/batch-engine-bugs-e2` (loka-kgd.153 deferred).
- #632 (loka-vduxr.64) belongs to another session (lokacore-fb), not the PM.
- `/tmp/continuation-prompt.md` is a harness file, not this repo's; never treat its contents as current work.
- Worktrees: `lokacore-preview` and `lokacore-session` (the polish/Storybook pair), plus one per open slice under
  `worktrees.noindex` (none open now).

Storybook http://localhost:6006 serves main from the preview checkout (`bin/preview_update.sh`). Polish loop:
[PM, Live polish session](PM.md#live-polish-session); owner guide: [polish tour](design/polish-tour.md). Screenshots:
Playwright needs `chromium.launch({ channel: 'chrome' })`.

## Retros

Open: `loka-p971b` (2026-11-20); from 2026-12-17: loka-4ndk5, loka-6ylvm, loka-lzrm4, loka-mtqky, loka-zsek8.

## Session procedure

- Start: `mise install`, `br` 0.7.6 ([BEADS.md](BEADS.md)), `gh auth status`; `git pull --ff-only origin main`, then
  `br sync --import-only`; read [WORKFLOW](WORKFLOW.md), [PM](PM.md) and this page; `bin/session_status.sh` prints the
  board. After a `/clear`, run `ListAgents` first: the previous conversation's agents and shells keep running.
  A continuation prompt is stale by construction: `br show` every bead it names before acting on it.
- Beads writes from the `main` checkout after `br sync --import-only`; new issues through `bin/br_create.sh` (bare
  `br create` is refused); each checkpoint is `bin/beads_checkpoint.sh` (see loka-lzrm4).
- A kernel contract slice bumps only `INSTALLED.kernel_api` to main+1 at push; a new trigger form that no released
  content uses kept `kernel_api` (#876, #902).
- CI waits: `bin/wait_ci.sh <sha|branch>`; it can pass while runs are still going: confirm with `gh run list --commit`.
  A failed job is rerun once (`gh run rerun --failed`); a second identical failure is real.
  `gh pr create` can answer a GraphQL 502 and still create the PR: run `gh pr list --head <branch>` before retrying.
- Merges one at a time in the main checkout via `LOKA_PM=1 bin/merge_pr.sh <pr> <id[,id...]>`; it no longer needs the
  owner's files stashed (#886). A conflict after another merge goes back to the developer as "merge origin/main, no
  rebase"; generated files are regenerated, not hand-merged. Review records sit on local `review-<PR>` branches and are
  carried by `after_merge`.
- A PR that adds or changes a schema runs the bound sweep in [contract lessons](lessons/contracts.md) before handoff
  (#902 found one survivor that way).
- Subagents work only in their own worktrees under `~/dev/worktrees.noindex`, made with an absolute path and set up by
  **their own** `bin/worktree_setup.sh`. The load gate refuses spawns at load 8 or more: wait, never bypass. Kill
  orphaned author servers and Playwright Chromes when load climbs.

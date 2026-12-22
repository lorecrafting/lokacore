# PM handoff

The present only: open work, next steps, owner questions, and standing owner rules the repo does not state
yet. Rewrite this page in place once per session, at its end; never add dated session sections. History lives in git, Beads and `docs/reviews/`; lessons
go to [PM lessons](lessons/pm.md) ([harness patterns](decisions/owner-decision-harness-patterns-2026-10-28.md)).

AS OF main (after #924); rewritten 2026-12-22 at the end of the session that audited the builder, the docs, the tests
and the architecture, and began Build's redesign. Agent caps are in [owner rules](system/owner-rules.md#process); models
and lanes are the session's call ([third pass](decisions/owner-decision-harness-unhobble-2026-12-09.md#third-pass-same-day)).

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

**Build's redesign** (epic `loka-hcnlh.184`, design [the open page](design/build-open-page.md), owner's
[answers](decisions/owner-decision-build-redesign-answers-2026-12-22.md)): 20 slices, each with its ticket `.184.N`.
Order: 1 to 9, 14, 15, 16, 10, then the rest. Merged: 1 and 2 (#921), 3 with the plain tool words (#924).

- **Slice 4** (people and things open on the page) works on local branch `builder/open-page-4` (313fc4ec5, worktree
  `worktrees.noindex/open4`, not pushed) and is not finished. What is left, in order, and the PM's rulings are in the last
  comment on `loka-hcnlh.184.4`.
- **Labels are plain tool words** ([builder words](design/builder-words.md)): Undo, Edit, Project, Preview as. The design's
  pictures still show older, bookish words; the text wins.
- The toolset must edit everything the engine can do; the design's coverage table is the list.

The four audits (saves, docs, tests, architecture) are done; what they found is fixed or has a ticket. Also merged on
2026-12-21 and 22: #911 the harness for Opus 5.6, #912 the lock and reload fix, #913 the old panel's leftovers, #914 the false
"open in another tab", #915 the first Build fixes, #916 and #919 stale docs and reviews, #917 lost presses, #918 lost
words, #920 the designs, #922 Build agrees with the compiler, #923 unused tools.

## Resume, in order

1. **Slice 4:** read the ticket's last comment, finish what it lists, PR, one independent reviewer.
   Then 5, the sentence editor, which most later slices stand on: read design section *The sentence* first.
2. **Ask the owner once** about the 54 or so documents the audit was unsure of (`loka-vw3rm`), as one short list.
3. Smaller, any time: `loka-846ge` (legacy quest deadline), `loka-54xez` (CI time), `loka-xoi8b` (missing tests),
   `loka-hcnlh.185`, `.186`, `.191`, `.192`, `loka-4ndk5` (flakes).
4. **Owner's real-iPhone walk (loka-hcnlh.19):** `.62` waits for it. Emulated phones do not close it.
5. Parked on purpose: `ni2zd.*`; the P3 holds below.

**Owner questions open:** item 2; and whether two or more absent people fold into one line on a room's page (the design)
or each stays shown (owner, 2026-11-23). Until answered, each stays shown.

This repository is public: never push the prologue here.

## Code worth reading before touching its area

These are live constraints, not a changelog.

- **Size allowances are tight** on files Build work keeps touching: `kernel/ts/play/story.ts` (312),
  `mobile/app/author/generic.test.ts` (750), `kernel/ts/test/story.test.ts`, `lib/loka/content/source_schema.ex`
  (421). Tests have moved files to fit; split before adding.
- **Spec cites** live in a protocol definition's `$comment` (`bin/system_graph.exs` reads top-level defs only; a
  nested `$comment` stays unread by ruling). Help text carries no cite and no engine word; the guard is
  `test/loka/content_source_schema_test.exs`.
- **Load order:** 19 files in `mobile/app/author/build` import each other in a cycle. A module constant that spreads an
  import at load can crash; read it at render (`load.test.ts`).
- **Nothing that arrives late may take room above, or cover, something that can be pressed** (#917, #921).
- **Browser tests one file at a time:** `tests/build.ts`, `build_world.ts` and `build_phone.ts` in one worktree share
  `.dev-cartridge`; two at once fail in ways that look real.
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
  `worktrees.noindex` (`open4` now).

Storybook http://localhost:6006 serves main from the preview checkout (`bin/preview_update.sh`). Polish loop:
[PM, Live polish session](PM.md#live-polish-session); owner guide: [polish tour](design/polish-tour.md). Screenshots:
Playwright needs `chromium.launch({ channel: 'chrome' })`.

## Retros

Open: `loka-p971b` (2026-11-20); `loka-4ndk5` (flaky tests).

## Session procedure

- Start: `mise install`, `br` 0.7.6 ([BEADS.md](BEADS.md)), `gh auth status`; `git pull --ff-only origin main`, then
  `br sync --import-only`; read [WORKFLOW](WORKFLOW.md), [PM](PM.md) and this page; `bin/session_status.sh` prints the
  board. After a `/clear`, run `ListAgents` first: the previous conversation's agents and shells keep running.
  A continuation prompt is stale by construction: `br show` every bead it names before acting on it.
- Beads writes from the `main` checkout after `br sync --import-only`; new issues through `bin/br_create.sh` (bare
  `br create` is refused); each checkpoint is `bin/beads_checkpoint.sh`, which leaves the owner's dirty notes alone
  (#905). `br update --external-ref` must be unique: a second id on one PR takes `…/pull/N#<id>`.
- A kernel contract slice bumps only `INSTALLED.kernel_api` to main+1 at push; a new trigger form that no released
  content uses kept `kernel_api` (#876, #902).
- CI waits: `bin/wait_ci.sh <sha|branch>`; it can pass while runs are still going: confirm with `gh run list --commit`.
  A failed job is rerun once (`gh run rerun --failed`); a second identical failure is real.
  `gh pr create` can answer a GraphQL 502 and still create the PR: run `gh pr list --head <branch>` before retrying.
- Merges one at a time in the main checkout via `LOKA_PM=1 bin/merge_pr.sh <pr> <id[,id...]>`; it no longer needs the
  owner's files stashed (#886). A conflict after another merge goes back to the developer as "merge origin/main, no
  rebase"; generated files are regenerated, not hand-merged. Review records sit on local `review-<PR>` branches and are
  carried by `after_merge`.
- Mutation runs (`bin/mutate_diff.sh origin/main`) in a throwaway worktree need node_modules (root, `kernel/ts`) and
  `deps` linked and `_build` copied, else every row is BASELINE-RED. A test that reaches code only through a compile
  declares it with `mutate-covers: <path>` (#907).
- A PR that adds or changes a schema runs the bound sweep in [contract lessons](lessons/contracts.md) before handoff
  (#902 found one survivor that way).
- Subagents work only in their own worktrees under `~/dev/worktrees.noindex`, made with an absolute path and set up by
  **their own** `bin/worktree_setup.sh`. The load gate refuses spawns at load 8 or more: wait, never bypass. Kill
  orphaned author servers and Playwright Chromes when load climbs.

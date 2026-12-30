# PM handoff

The present only: open work, next steps, owner questions, and standing owner rules the repo does not state
yet. Rewrite this page in place once per session, at its end; never add dated session sections. History lives in git, Beads and `docs/reviews/`; lessons
go to [PM lessons](lessons/pm.md) ([harness patterns](decisions/owner-decision-harness-patterns-2026-10-28.md)).

AS OF main (after #1001, 2026-12-30); the quiet Build, its final review and the short walk after it are finished, and the prologue's death (#993) and ending (#996, #998) are merged. Agent caps are
in [owner rules](system/owner-rules.md#process); models and lanes are the session's call
([third pass](decisions/owner-decision-harness-unhobble-2026-12-09.md#third-pass-same-day)).

**Owner decisions are delegated to the PM** ([record](decisions/pm-decision-owner-delegated-2026-12-10.md)); each
ruling is written there or in its slice's Beads notes. Only the owner can do the real-iPhone walk.

**Usage limits** (the 5-hour one about every five hours of agent work, the weekly one once this session) stop agents
mid-task. A stopped agent keeps its work: after the reset, run `ListAgents` and send every live agent a resume line by
`SendMessage`, including any that sent no failure notice (loka-zsek8). A compacted agent can be
resumed the same way.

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
- NPC routines (loka-ni2zd) wait for the owner's own design session; its `ni2zd.*` slices are parked with no date,
  `.1` is the reopen point.

## Board

**The quiet Build** (epic `loka-mgcff`, the drawing [build-quiet.html](design/build-quiet.html)) is done: steps 1 to 11 (#968 to #975) and the final review
(`loka-mgcff.13`: a game made with Build alone, every option by script, a design audit and a last look by a designer that built none of it; #976 to #987), and the last look's later list and the short walk
(`loka-mgcff.26` to `.30`, #988 to #991; the last check on merged main found nothing to fix now).
Left: `loka-mgcff.36` and `.37` (P2, in work), `loka-mgcff.31` (P2), and the small things in `loka-mgcff.22` (P3): batch
them when the owner says so. `loka-9vpcj` (P2, the money's name the player reads) needs the owner's words. The PM is the design reviewer, not the owner.
The owner's own writing in Build is the best next input.

- **A new kind of page** starts at `mobile/app/author/build/ownpage.tsx`; what such pages share is `madepage.tsx`, `saidline.tsx` and `quiet.tsx`.
- **Two clocks:** a length of game time in Build says real time too (`madepage.tsx` `clocked`). The prologue follows the real clock at 50.
- **Labels are plain tool words** ([builder words](design/builder-words.md)), and `captions.test.ts` fails for a field
  with no plain name: an engine change that adds a field names it there.
- **What Add starts a thing with is fit to play**, not the schema's least (`kernel/ts/play/seed.ts`, #952).
- **Paragraph breaks** in speeches and descriptions are kept (owner, 2026-12-22): Enter is a new line, leaving saves.
- Also merged for the owner: `the player enters` as a rule's When (#940), `Attacks when they walk in` (#943) and for a
  spawn's creatures (#946), saves that shops and food broke.

## Resume, in order

**Now (2026-12-30):** the computer restarted and every agent stopped. Two pull requests are open and their exact state is in the last note of each bead; start a fresh
agent for each, as the old ones cannot be resumed from a new session.
- **#1003** (`loka-mgcff.36`, `.37`, `loka-tf2yw.25`; worktree `lines`): words typed after an Add. The review's two fixes are written but **not committed**, with debug lines to take out.
- **#1002** (`loka-tf2yw.21`; worktree `skip`): time never stops for good. Five commits are **not pushed**; both reviews are in, three small points are left, then a re-check of both halves.

The owner writes the prologue's death and ending in Build; what gets in the way is fixed first. After each merge, tell the owner to restart Build and what is new
(last told after #1000). Next for the owner: the real-iPhone walk, with a short list.

**Asked of the owner, not answered** (the PM recommends yes to each; do none before a yes): 1. build the phone app again, free on GitHub (`loka-zdq12.1`); 2. release on iPhone first, five
strangers by web link before it, Apple's yearly fee as an exception to "nothing paid" (`.2`); 3. saves survive an update, always for changes of words (`loka-tf2yw.22`); 4. the online
server waits until the release; 5. a setting to hold the page light or dark (`loka-zdq12.6`); 6. a daily spare copy of the save (`.10`); 7. the prologue's source stays private at release,
built on the owner's computer (`.13`); 8. new commits use GitHub's private address. An outside disk for Time Machine is the owner's to get.

**The way to a release** is epic `loka-zdq12` (Fable's wide scan, 2026-12-29; its notes and `loka-ilzby` place every finding; report in `tmp/scan/`), and `br list -l release`.
It waits first for the owner: lift the phone pause for one build (`.1`; the last native build was on 2026-10-05), and where the release goes (`.2`). Nothing for a phone is built before the yes.
The tracker was cleaned on 2026-12-29: 153 issues closed with the label `archived` and a reason each; reopen one when its fault is met again.
The audit goes on beside it, never delaying the owner's writing: epic `loka-tf2yw`, whose notes give each of the 36 findings, and the engine audit's 20, its place. In it now:
`.21` (#1002), then `.1` (book-ui.md's Author mode), `.24`, `.16`, and `.17`, `.18`, `.19` before the iPhone walk.
Close the epic only when every line is done or has a written reason.
**A change to save or reconciliation behaviour, a protocol contract or `runtime/proposal.ts` gets a second fresh opinion before the merge**
([Independence](WORKFLOW.md)); #993 and #994 got theirs late.

1. Ask the owner what writing in Build showed; fixes come first.
2. The prologue's blockers come before online work ([record](decisions/owner-decision-rules-in-elixir-2026-12-26.md)).
3. Online work is another session's: the rules run as Elixir, compared by CI on every change (#985). Never edit a rule in Elixir.
4. Smaller, any time: `loka-hcnlh.186` (a checkpoint saved into the wrong world), `loka-846ge` (legacy quest deadline),
   `loka-kgd.226`, `loka-xoi8b` (missing tests), `loka-54xez` (CI time), `loka-l7oxw` (a taken port stalls the browser tests), `loka-hcnlh.185`, `.191`, `.192`,
   `loka-4ndk5` (flakes), `loka-mgcff.38` (old ways a write could go wrong).
5. **Owner's real-iPhone walk (loka-hcnlh.19):** `.62` waits for it. Emulated phones do not close it.
6. Parked on purpose: `ni2zd.*`; the P3 holds below.

**Answered 2026-12-24 (left to the PM):** no one who walks in while the app is closed starts a fight (#953,
[decision](decisions/pm-decision-no-attack-while-away-2026-12-24.md)); a stall edge case is loka-hcnlh.185.1.

This repository is public: never push the prologue here.

## Code worth reading before touching its area

These are live constraints, not a changelog.

- **Size allowances are tight** on files Build work keeps touching: `kernel/ts/play/story.ts` (312),
  `mobile/app/author/generic.test.ts` (750), `kernel/ts/test/story.test.ts`, `lib/loka/content/source_schema.ex`
  (421). Tests have moved files to fit; split before adding.
- **Spec cites** live in a protocol definition's `$comment` (`bin/system_graph.exs` reads top-level defs only; a
  nested `$comment` stays unread by ruling). Help text carries no cite and no engine word; the guard is
  `test/loka/content_source_schema_test.exs`.
- **Load order:** 82 files in `mobile/app/author/build` import each other in a cycle (`cycle.test.ts` refuses growth). A module constant that spreads an
  import at load can crash; read it at render (`load.test.ts`).
- **The compile's reload waits while the cursor is in a box**, and for a one-second pause after a press (`hold.ts`, `back.ts`, `press.ts`, #986, #991): one
  rule for every box. Words typed after Enter or Tab go to the page's next line (`ahead.ts`, `onward.tsx`), never into the box just left. A new kind of box is tested by typing in it at speed (`tests/build_tab.ts`, `tests/build_typing.ts`).
- **A write that takes out a fact, pool or attribute is tried on a copy first** (`kernel/ts/play/trial.ts`, #987): the compiler decides, never a guess from names.
- **What Add writes must leave the world running** (`adds_*.test.ts`, `held.ts`): a part that is not whole is held on the page, not written.
- **Nothing that arrives late may take room above, or cover, something that can be pressed** (#917, #921).
- **Browser tests one file at a time** on this machine, for its CPU. Since loka-mgcff.11 each run of `tests/build*.ts` has
  a preview file of its own; two runs of `tests/phone.ts` in one worktree still share `.dev-cartridge/phone`.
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

- P3 hold (owner 2026-10-22): 5i4c, x6t.98; loka-x6t.126. Draft #454's work stays on origin branch
  `toolbox/batch-engine-bugs-e2` (loka-kgd.153 deferred).
- #632 (loka-vduxr.64) belongs to another session (lokacore-fb), not the PM.
- `/tmp/continuation-prompt.md` is a harness file, not this repo's; never treat its contents as current work.
- Worktrees: `lokacore-preview` and `lokacore-session` (the polish/Storybook pair), plus one per open slice under
  `worktrees.noindex` (now `lines`, `skip`, and `audit`, kept for its probe scripts until `loka-tf2yw.16`).

Storybook http://localhost:6006 serves main from the preview checkout (`bin/preview_update.sh`). Polish loop:
[PM, Live polish session](PM.md#live-polish-session); owner guide: [polish tour](design/polish-tour.md). Screenshots:
Playwright needs `chromium.launch({ channel: 'chrome' })`.

## Retros

Open: `loka-4ndk5` (flaky tests).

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

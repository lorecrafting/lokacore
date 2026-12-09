# PM handoff

The present only: open work, next steps, owner questions, and standing owner rules the repo does not state
yet. Rewrite this page in place once per session, at its end; never add dated session sections. History lives in git, Beads and `docs/reviews/`; lessons
go to [PM lessons](lessons/pm.md) ([harness patterns](decisions/owner-decision-harness-patterns-2026-10-28.md)).

AS OF main 332a3d58f (after #871); header and live state updated 2026-12-09 (harness pass 3, repo audit). The $20 Pro
plan: agent caps are in [owner rules](system/owner-rules.md#process); models and lanes are the session's call
([third pass](decisions/owner-decision-harness-unhobble-2026-12-09.md#third-pass-same-day)). Usage
limits hit about every five hours: resume each agent with SendMessage after the reset; a compacted agent
cannot be resumed, so spawn a fresh one with a state note.

**Owner rulings 2026-11-27 (paraphrased):** the stray gist is deleted; device-size = the builder follows the
window (no Tools-tab preview unless the walk shows a need); the wording pass happens once, right before the 6.7
walk (labels listed on `loka-hcnlh.19`).

**Owner check open:** the iPhone check of #803 (leave and Back, app switch, reload). The owner's server was
restarted from main 99fcc3165 on 2026-11-27 (`bin/author.sh cartridges/prologue --lan`, ports 19005-19008).

## Direction

- **The in-game builder is the authoring track** (owner-approved 2026-11-19, epic **`loka-hcnlh`**,
  design `docs/rnd/in-game-builder-mode-2026-11-19.md`): every panel function moves into the game
  screen (Build mode), responsive phone to desktop, **100% parity**; the author panel was deleted in
  slice 6.8 (`loka-hcnlh.35`), so Build is the only authoring surface. Unwritten lines never show `~` to the owner (ruling 9).
  No builder for players unless hosted.
- **Pro low-token workflow** (owner 2026-11-07, cap raised 2026-11-25): at most two
  developers at a time, on non-overlapping slices; a fresh reviewer per slice (docs/WORKFLOW.md).
- **The prologue is v1.** The owner builds Part 1 in `cartridges/prologue/` (**uncommitted on purpose**;
  three rooms and a test item so far). Start: `bin/author.sh cartridges/prologue`; restart after each merge.
  **Give the owner http://localhost:19006/?dev=1 (the Book with Build).**
  Never 19007: that is Metro's raw port, with no isolation headers, so the save fails there (#769).
- **The owner writes every player-facing word**; agents use `~`. Polish feedback goes to Beads under
  loka-wfrgk; fixes batch on the owner's go; blockers are fixed at once.
- NPC routines (loka-ni2zd) wait for the owner's own design session.

## Board

Updated 2026-12-09. Phase 6 of the builder is done: 6.7 closed through the build-only world gate
(`mobile/app/tests/build_world.ts`, #855) and 6.8 retired the old author panel (#860); Build is the only
authoring surface. Also shipped 2026-12-03: #857 (a lost save reply no longer makes Undo delete a just-made
file), #858 (scene line value picks), #862 (`· M here` unwritten count), #863 (Build map: ＋, names,
`Building…`). Process changed 2026-12-09: [harness record](decisions/owner-decision-harness-unhobble-2026-12-09.md).

## Story patterns (loka-vduxr.57, shipped 2026-11-17)

`docs/BUILDERS-GUIDE.md` has a **Story patterns** section: ten recipes from the
[2026-11-04 adoption shortlist](rnd/prologue-adoption-shortlist-2026-11-04.md), each verified against a running
sampler file. Read it before writing prologue beats.

**Three shortlist claims did not survive and the page carries the corrections:** row 3 is a fact read back by a
reaction, not a delayed write; `barrier.set` takes `{"barrier", "to": "open"}`; row 2 already has **four** working
actions on one barrier (`barrier_sampler`). **Row 1's `then_failed` is the one gap** — it exists in
`protocol/dialogue.schema.json` and no cartridge or sampler uses it, so the page states it as blocked.

**Do not "verify" a mechanic by grepping one schema file.** `then_failed` was declared absent after a grep of
`protocol/cartridge.schema.json` alone; it lives in `protocol/dialogue.schema.json`. Two written examples had to be
corrected the same way (`village_regard`, `mill_gate` did not exist). Grep the repo, then read the sampler.

## Resume, in order

Read the [lean default](WORKFLOW.md#lean-default) first: Build behavior slices get one reviewer on the final
head, no designer chain, spec text in the slice's own PR. Check weekly usage before spawning.

1. **`loka-hcnlh.132` (Undo chip), paused mid-fix.** Worktree `worktrees.noindex/hcnlh132`, branch
   `builder/132-undo`, one commit plus an uncommitted `Build.tsx` change (over its 300-line limit, so the
   hook refused a WIP commit). Open finding: the server journal restarts at id 1, so a chip that never expires
   can undo the wrong write; check against `/journal` before keeping the chip. Not yet pushed or reviewed.
2. **#865 `loka-hcnlh.135` (dialogue in Build)**, head `0414c6e85`, CI green, touches `kernel/ts/play/`.
   Needs one reviewer. Its spec text (six differences listed in the PR body) goes into #865 itself; settle
   where `end` sits in the `then:` pick (spec says last, PR puts it first because a field shows six picks).
3. Builder audit slices left: `loka-hcnlh.130`, `.131`, `.133`, `.136`, `.137`, `.138`, `.139`
   ([audit](design/builder-ux-audit-2026-12-02.md)); then the field guide `loka-wfrgk.102`.
4. Small follow-ups (P2-P3): `.151` phone e2e flake, `.140`-`.150` nits under `loka-hcnlh`.
5. Parked on purpose: `ni2zd.*` and #454.

## Code worth reading before touching its area

History lives in git and `docs/reviews/`; these four are live constraints, not a changelog.

- **`#749` (`vduxr.69`):** a line beginning `~` with words after it draws one `placeholder_tilde` warning naming its
  file and line; the words ship unchanged. Only a line that trims to `~` alone is a placeholder. **Read
  `stray_tildes/2` in `lib/loka/content.ex` before touching the placeholder counters** — it binds the source index
  only when there is a stray tilde to place, which is most of a preview compile's cost.
- **`#751` (`loka-8h2cq`):** `Lint.same_words/1` in `mix loka.lint` names two items drawing the same words in one
  room. The showcase's 12 are the variety fixtures, pinned in `test/loka/lint_baseline.txt`; the cap moved 204 → 212
  with the reason beside it and **still has to come down**.
- **`#752` (`x6t.132`):** `CarryingPage` collapses held items by their authored `words.plural` into one row
  (`holding()` in `mobile/app/book/sections.tsx`). The count is what keeps a grouped item reachable, and an item with
  no `plural` never groups — its kind would be its name alone, and two items can share a name and differ in state.
  A row-level consume control was declined; the item page's offered action is the same verb with the existing
  confirmation/refusal/narration routing.
- **`#750` (`wfrgk.100.8`):** measured **12** same-room shared wordings, all item variant families.
  The measuring script drove the retired panel and was deleted with it (6.8).

**15 `loka-ni2zd.*` slices deferred to 2027-01-01**; `.1` (plan runner) stays open as the reopen point.

## Owner's writing list (prologue; text keys, no prose from agents)

`world.levelling.gained`, `world.levelling.level_up`, each `level_reached` line, each skill's `learned`, each rank's
`name` and `reached`, `combat.sanctuary`; combat lines, `tiers`, `conditions`, volley lines; corpse and revival lines;
`combat.title_you_attack` {target}, `combat.title_attacks_you` {attacker}; Well fed and Refreshed status names and meal
and drink lines; the opening dream's scene lines (reverie); ambient lines; the showcase hub sign that still mentions
hunger (`toolbox_showcase/text.json:1461`, `docs/showcase/hub-and-first-districts.md:79`); identity_sampler
`stranger_talk.scene` talk text; every `~` in the prologue.

## Holds

- P3 hold (owner 2026-10-22): draft #454, kgd.188, 2lvx, 5i4c, x6t.98. loka-x6t.126 skill-gated room depth.
- #632 (loka-vduxr.64) belongs to another session (lokacore-fb), not the PM.
- **Both stashes are dropped** (2026-11-16): each was a stale `.beads/issues.jsonl` snapshot from a `br`-era
  workflow; Beads is the live store, so neither could be applied meaningfully. `git stash list` is now empty.
- `/tmp/continuation-prompt.md` is a harness file, not this repo's. The session it described is finished;
  do not treat its contents as current work.
- Worktrees: what is left is `loka-preview` and `lokacore-session` (the polish/Storybook pair),
  `loka-vduxr.10-second` (three untracked probe tests: `kernel/ts/test/zz_dead.test.ts`,
  `mobile/authority/local-story/zz_esc.test.ts`, `zz_probe.test.ts`), `playtest-sweep` (untracked logs, a report and
  shots), and the two open-PR worktrees (`tools-ts-lsp` is #632, `toolbox-batch-engine-bugs-e2` is #454). Read the
  untracked files before removing either of the two probe worktrees.

Storybook http://localhost:6006 serves main from the preview checkout (`bin/preview_update.sh`); a PR's stories need a
Storybook run from its own worktree. The owner sends polish prompts in the conversation; loop: [PM, Live polish session](PM.md#live-polish-session),
owner guide: [polish tour](design/polish-tour.md). Screenshots: Playwright needs `chromium.launch({ channel: 'chrome' })`.

## Retros

`loka-p971b` (2026-11-20) awaits the owner. Before asking about a retro, `br show` it first.

## Session procedure

- Start: `mise install`, `br` 0.7.6 ([BEADS.md](BEADS.md)), `gh auth status`; `git pull --ff-only origin main`, then `br sync --import-only`;
  read [WORKFLOW](WORKFLOW.md), [PM](PM.md) and this page; `bin/session_status.sh` prints the board (`--full` for everything).
  After a `/clear`, run `ListAgents` first: the previous conversation's agents and shells keep running.
  A continuation prompt (a harness file, not this repo's) is stale by construction: `br show <id>` every bead it
  names as awaiting the owner before asking, and drop the question if the status is terminal.
- Beads writes from the `main` checkout after `br sync --import-only`; new issues through `bin/br_create.sh`; each checkpoint is
  `bin/beads_checkpoint.sh`. Never commit `beads.db`. A child slice of an open issue gets its own child id to merge with.
- A kernel contract slice bumps only `INSTALLED.kernel_api` to main+1 at push; parallel claims rebump on the later merge.
- CI waits: `bin/wait_ci.sh <sha|branch>`; it can time out or pass while runs are still going: confirm with `gh run list --commit`.
  Merges one at a time in the main checkout via `bin/merge_pr.sh <pr> <id[,id...]>`. When `br` refuses a parent with open
  follow-up children, `br close <id> --force --reason "Merged #N"` and rerun `bin/after_merge.sh`; an untracked PR body
  draft in the worktree also stops it (remove it, rerun). A conflict after another merge goes back to the developer as
  "merge origin/main, no rebase" (force-push is forbidden). Review records sit on local `review-<PR>` branches and are
  carried by `after_merge`; a second record for the same PR is cherry-picked onto `review-<PR>` first.
- Mutation runs in a throwaway worktree need node_modules (root, `kernel/ts`) and `deps` linked and
  `_build` copied, else every row is BASELINE-RED.
- Subagents work only in their own worktrees under `~/dev/worktrees.noindex`. A fresh worktree runs **its own**
  `bin/worktree_setup.sh`, from inside it: main's copy sets up main.
  The load gate refuses spawns at load 8 or more: wait with a background until-loop, never bypass. Kill orphaned
  author servers and Playwright Chromes when load climbs (`ps` for `worktrees.noindex` and `--disable-field-trial-config`).

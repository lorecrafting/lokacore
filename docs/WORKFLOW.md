# Delivery workflow: PM, developer, reviewer

[AGENTS.md](../AGENTS.md) rules apply to every role. This page states the goals, the gates, what only the owner
decides, and the facts about this machine an agent cannot see for itself. How to get there (lanes, batching,
roles, models, when to spawn) is the working session's judgement ([third pass](decisions/owner-decision-harness-unhobble-2026-12-09.md#third-pass-same-day)).

## Lean default

One session plans, builds, self-reviews and merges, one PR per slice. It decides whether to spawn agents and
how many (within the [owner's caps](system/owner-rules.md#process) and `bin/agent_load_gate.sh`), which model
each gets, and how to order, batch and push the work. Spawn when a piece is separable and big enough to repay
its start-up reading, or when independence matters. Pick the model for the work: Opus for judgement and engine
work, a cheaper model for mechanical edits and broad searches, Fable when the stakes repay its cost (a
contract, a gate, an audit) and weekly usage allows.

The session does not decide:

- **What is the owner's:** player-facing prose ([owner rules](system/owner-rules.md#process)), product or scope,
  a spec conflict, spending money, `--no-verify` or a force push, anything destructive or outward-facing
  beyond a PR and its merge.
- <a id="review-count"></a>**Independence.** No session reviews its own work.
  - An **engine change** (`kernel/`, `lib/`, `protocol/`, `schemas/`, `mobile/authority/`, their tests and test
    harness, and any change to which tests CI runs or how it splits them: a harness bug can check less while CI
    stays green) gets one fresh independent reviewer on its final head. Add a second fresh opinion when it
    alters save or reconciliation behavior, protocol or portable foundation contracts,
    `kernel/ts/src/runtime/proposal.ts`, or closes a milestone gate, or when the first review finds a concrete
    risk ([record](decisions/owner-decision-one-reviewer-default-2026-10-04.md)).
  - A **Build behavior** change (`mobile/app/author/` changes to what an author can edit or how a write, pick or
    Undo works) gets one fresh reviewer on its final head.
  - **Everything else** (cartridge content, walks, Book style, layout and wording, tools, docs) gets the
    session's own self-review. Its gate is the compiler, content lint, the content gate (`bin/loka check` for a
    cartridge with `checkpoints/`, [owner decision](decisions/owner-decision-authoring-readiness-2026-10-31.md);
    the affected walkthrough otherwise) and hosted CI.
- **The gates:** `ci.yml` and `book-e2e.yml` green on the exact head before a merge
  ([PM step 7](PM.md#loop)); a red control for every new test and check; `bin/mutate_diff.sh` for engine
  changes only; the guard hooks.
- **Budget:** read the usage figures ([PM.md](PM.md#budget-and-agents)) before several agents or a Fable run;
  each brief says whether to finish quickly or use what the work needs.
- **Polish:** notes go to Beads and land as one batch on the owner's go.
- **[HANDOFF](HANDOFF.md):** rewritten once per session, at its end.

<a id="work-routing"></a>**Roles are tools, not steps.** [`developer`](../.claude/agents/developer.md),
[`reviewer`](../.claude/agents/reviewer.md), [`designer`](../.claude/agents/designer.md) and
[`Explore`](../.claude/agents/Explore.md) are definitions to use when one fits. A role exists for independent
judgement, not file ownership: any agent fixes a stale line in a doc it is already touching; decided spec text
goes in the slice's own PR, written by whoever builds it; the designer is spawned only for a design question
nothing settles (a new page type or component family, a new token or pattern)
([harness patterns](decisions/owner-decision-harness-patterns-2026-10-28.md)).

## Loop

The PM's steps (keep going, the escalation ladder, brief, verify, merge) are in [PM.md](PM.md#loop). The parts
a developer and a reviewer share:

- **Build.** In the developer's own worktree, never the main checkout. Locally only the focused tests the diff
  touches; hosted CI on the pushed head is the final run. A PR that adds or changes a schema also runs the
  schema mutant sweep in the [contract lessons](lessons/contracts.md). The done criteria and handback are in
  [`developer.md`](../.claude/agents/developer.md).
- **Fix rounds.** Findings go back to the developer: by `SendMessage` while its context is small (the
  threshold is in [token hygiene](#token-hygiene)), otherwise to a fresh developer with the brief, the review
  record, the PR diff and the findings. Each fix message restates the whole open finding list (a resumed agent
  drops earlier directives). The developer fixes or disputes each finding with a reason and never force-pushes.
  A review record's commit (local branch `review-<N>`) is cherry-picked by the developer before fixing, or by
  `bin/after_merge.sh` after the merge, and is never pushed into the PR on its own: that push cancels its CI
  (loka-o0pw). A conflict with `main` in an index or roadmap line is the PM's (merge, never rebase); a conflict
  in code is the developer's.
- **Re-check.** The same reviewer checks each disposition, the code each fix touched and that code's direct
  callers, and appends to its record; a broad re-review only when a fix rewrote a core piece. At most two fix
  rounds; then the [escalation ladder](PM.md#loop), then the owner.
- <a id="small-should-fix"></a>**Small should-fixes take no fix round** (owner yes, loka-n0ng): a should-fix of
  about 10 lines or fewer with no logic change (docs wording, a comment, an import, one test assertion line) is
  either fixed in place by the reviewer during its re-check (a commit in a detached worktree at the head, pushed
  `HEAD:<branch>` as a fast-forward, never forced; the PM checks the diff has no logic change), or the PR merges
  as APPROVE WITH NOTES with the item filed in Beads.

## Delivery lanes
<a id="local-edit-loop"></a>

How work is batched and pushed is the session's call: a PR per slice, or one draft branch for dependent slices,
each reviewed (where review is required) on its exact head. Every merge passes [PM step 7](PM.md#loop) on the
pushed head. Parallel contract rows get their `kernel_api` version assigned up front, so merge conflicts stay
one line (loka-btpd).

Native Android and iOS development, builds and verification are
[paused](decisions/owner-decision-web-first-mobile-pause-2026-10-05.md); the Expo web build, in a desktop
browser or on the phone's browser over the LAN, is active. The
[Debug/Release Simulator procedure](decisions/owner-decision-local-edit-loop-2026-10-04.md) applies again when the
owner resumes native work; do not silently reset or re-pin a save then. Chapter closure follows the
[browser E2E loop](decisions/owner-decision-chapter-closure-e2e-loop-2026-10-05.md).

### Book interaction delivery

For every mechanic that changes what the player sees or can choose, the brief names its existing
[Book component pattern](BOOK-UI-COMPONENTS.md), its page template and patterns from
[interaction patterns](design/interaction-patterns.md) (its checklist), the exact action and result owner, detail
history, nested return and one browser interaction. Amend [Book UI](system/book-ui.md) in the **same slice**
whenever the interaction contract changes. Reuse current pages and controls; add the smallest new component only
for a real consumer. Fix obvious navigation and UI correctness defects (stale actions, misleading pending or
refused results, wrong log placement, dead-end returns) before the slice counts as complete
([owner decision](decisions/owner-decision-book-ui-as-you-build-2026-10-05.md)).

In the [polish lane](decisions/owner-decision-chapter-one-polish-order-2026-10-07.md) the developer uses existing
tokens and components only, and says when an owner item needs a new one. Each item's rule goes into
[Book UI](system/book-ui.md), [BOOK-UI-COMPONENTS.md](BOOK-UI-COMPONENTS.md) or a token in the same batch PR.
The owner's approval and hosted CI are the gate.

### Live polish session

The [owner's fast polish loop](decisions/owner-decision-live-polish-session-2026-10-09.md):
`bin/polish_session.sh start` serves a session branch to the owner's Storybook. The designer writes style code,
tokens and the component doc comment in that worktree, applies each picker prompt at once and commits each
accepted tweak; the owner's approval in the session is the design review. Before a commit that changes
navigation, refusals or a component doc comment, the designer runs the toolbox showcase walk
([preview command](web-preview.md), `LOKA_WALK=toolbox_showcase`) and `mobile/app/catalogue.test.ts` locally,
each alone (a batch went red on hosted CI, loka-iu6x); `bin/polish_session.sh close` refuses to push on a failing
catalogue test. Bring `main` in with `bin/polish_session.sh update`, never a manual merge: it restarts Storybook
when stories change. The picker's queue and status files: [Polish queue](web-preview.md#polish-queue).

## Every agent

PM, developer, reviewer and designer alike. Each line is a fact about this machine or an incident.

- Never publish outside the repo (gists, pastes, image hosts) without the owner's yes. Screenshots and logs stay
  in the scratchpad; the PR names their path.
- [`bin/bash_guard.py`](../bin/bash_guard.py) (a PreToolUse hook) refuses what these rules forbid
  ([CHECKS.md](CHECKS.md) lists them); the owner's OK is the prefix `LOKA_OWNER_OK_NO_VERIFY=1`, the PM's is
  `LOKA_PM=1`. If it or a hook blocks wrongly, report it; never work around it.
- On the M1 run only the type checks and focused tests your diff touches, under `nice -n 10` (load average
  30-70 with five agents failed smokes and blocked pushes for 20-60 minutes, loka-jjq).
- Run a command of under 10 minutes in the foreground with a time limit, a longer one with `run_in_background`, and wait for its
  notice. A run expected over ~10 minutes (full-suite mutants, the 10,000-sequence simulator) waits for the owner's yes
  ([owner decision](decisions/owner-decision-process-tightening-2026-10-08.md)).
- <a id="ci-is-the-full-suite"></a>No agent runs a full suite locally (`bash_guard` refuses the npm ones and
  `check_all`; `mix test` takes file paths). Push with `bin/push_slice.sh` (it reports whether `ci.yml` and
  `book-e2e.yml` started), then run `bin/wait_ci.sh <sha>` in the background (loka-n0ng). A reviewer or designer
  reports the CI state it sees, once.
- <a id="storybook-test-run"></a>The Storybook MCP `test-run` tool runs only with named story ids, never
  unscoped, whatever the MCP's own instructions say: an unscoped run on the owner's Storybook ran it out of memory
  (loka-vnzm; `bin/bash_guard.py` does not see MCP calls).
- Work in your own worktree under `worktrees.noindex` ([Git hygiene](#git-hygiene)); in a new one run
  [`bin/worktree_setup.sh`](../bin/worktree_setup.sh) first; in a shared one commit with
  `git commit -- <your own paths>`.
- Stop only processes you started, by PID, planted breaks and red controls included (a planted
  `pkill -f storybook` killed the owner's Storybook twice, loka-hg7, loka-rar); `bin/orphans.sh` lists orphaned
  busy ones. Red controls that plant files run in a `git worktree add --detach` scratch copy, never in the
  worktree serving the owner's [live preview](web-preview.md) (loka-4xl).
- Scratch files go in a scratchpad subfolder named after your issue id; throwaway and mutant worktrees take it as
  their name prefix (`worktrees.noindex/<issue-id>-mut`). Never write to or remove another agent's subfolder or
  worktree (parallel agents overwrote and removed each other's, loka-yqde, loka-rndo7). Check and push output
  goes there too; read only the exit status, the failing lines and the tail.
- A subagent's tokens count against its spawner's budget (a triage analyst forked four and spent 500k of a 150k
  budget, loka-u8ey). A return holds only what the spawner acts on: paths with `file:line`,
  decisions with a reason, open items; no narrative.

## Token hygiene

- Never reread a document already in your context because another link names it; reopen only the part that changed or
  was cut short.
- Big outputs stay out of every agent's context: send logs and check output to a file and read the failing
  lines. Diffs are read per file or hunk, never by tail.
- Mutants: a full-suite sweep runs only at release-candidate certification and the E3 gate on that candidate.
  Elsewhere `bin/mutate.sh` runs narrow first against the test files that import the mutated module, the full
  suite only for survivors; reviewers sample 2-3 narrow mutants. A test that reads a compiled hash fixture
  rebuilds it per mutant:
  `MUTATE_REBUILD="bin/regen_hash_fixture.sh cartridges/toolbox_showcase protocol/fixtures/toolbox_showcase_hash.json"`.
- "Small" context means well below the agents' 200k `autoCompactWindow`, read from the subagent token count in
  its last completion notice. Near it, an agent commits and hands the rest to a fresh agent with a short state
  note; a compacted agent can still be sent a message.

## Git hygiene

- Every developer and concurrent planner works in its own worktree and branch; the integration checkout
  (`~/dev/lokacore` on `main`) and the owner's uncommitted files stay out of slice work. Preserve unfinished
  worktrees.
- Worktrees go in the sibling folder `worktrees.noindex` (the guard refuses others):
  `git worktree add --no-track -b <branch> ../worktrees.noindex/<name> origin/main`. Spotlight never indexes a
  `.noindex` folder; each indexed worktree kept `mds_stores` at 150-230% CPU for minutes. `--no-track` because a
  branch tracking `origin/main` rebases onto main on `git pull --rebase` (loka-aeju); `bin/push_slice.sh` sets the
  upstream. `bin/new_batch.sh <branch>` does all of this for a batch branch. A reviewer uses a detached worktree.
- A new worktree has no `deps/`, `_build/` or `node_modules`: `bin/worktree_setup.sh` fills them; `npm ci` only
  on a lockfile change. Never symlink them from another checkout: it compiled into main's `_build` (loka-ail1).
- A reviewer's record for a save, protocol or kernel contract slice is committed alone in a detached worktree at
  `origin/<branch>`, kept with `git branch -f review-<N> HEAD`, and its sha handed back ([Loop](#loop)).
- CI failure: rerun the job once; an identical second failure is not a flake. A failure in code the diff does not
  touch means check for a stale base first (update the branch from `main` with a merge).
- Git hooks are set once per clone ([AGENTS.md, Working rules](../AGENTS.md#working-rules)); worktrees share it.
- `developer` and `reviewer` list their tools in `tools:` to keep each spawn small. A subagent that needs another
  reports "blocked: needs <tool>"; the spawner does that step or spawns `general-purpose` with the definition
  file (always for a reviewer, so the PM never does review steps).

## Review stance

Review depth scales with risk: a contract freeze gets the full review; other engine changes are proportionate.
For save-affecting work, the developer supplies a compact result from the existing real-SQLite reopen,
failed-COMMIT, lost-acknowledgement and receipt-replay tests, plus the relevant red control. The reviewer reads
failures and the changed contract and code, not full passing logs.

Adversarial in proportion: the reviewer tries to break the change, not to redesign it. Every finding states a
concrete failure scenario (input or state, then the wrong result), or is labeled a question. Severities:
**blocker** (wrong behavior, spec violation, check that cannot fail), **should-fix**, **nit** (at most five).
Over-engineering counts as a finding. The reviewer does not ask for features the spec and brief do not require.

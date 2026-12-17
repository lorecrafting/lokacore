# PM workflow

The working session's part of the [delivery workflow](WORKFLOW.md), whether it builds directly or runs agents:
read it after that shared core. Developers, reviewers and designers do not read this file.

## Spawning agents

A spawn gets a self-contained brief (worktree, exact base and head, governing sections, acceptance checks,
open findings), no inherited chat history; it names the files to touch, never pastes them. Run independent
agents in the background and in parallel. Resume an agent with `SendMessage` only for its own scoped fix or
re-check while its context is small; otherwise spawn fresh. After a usage-limit reset, run `ListAgents` and
send every live agent a one-line resume with `SendMessage`, including any that sent no failure notice: a
resumed agent keeps its work (loka-zsek8). Before spawning for a handed-off branch, check its
worktree's last commit (`git -C <worktree> log -1 --format=%cr`), its remote and PR
(`gh pr list --head <branch>`) and `ListAgents` for a live agent on it (a second developer was spawned beside a
live one in the same worktree, loka-mlok). Agent types in `.claude/agents/` register only when a session
starts; if one is missing, spawn `general-purpose` and tell it to follow the definition file.

## Loop

**Keep going.** Once the owner has approved the plan, the PM runs it to the merge without asking at each step
and settles judgement calls itself. When a decision is hard, escalate in order: the `advisor` tool; then a Fable
subagent; only if both fail to settle it, or it is critical, stop for the owner
([owner decision](archive/decisions/owner-decision-autonomy-2026-09-30.md)). A ladder answer is advice: it never
changes a reviewer's finding or verdict and is never the owner's OK. Critical means what
[AGENTS.md](../AGENTS.md) and the owner decisions reserve to the owner ([lean default](WORKFLOW.md#lean-default)).
Report at the end of the slice, not at every step.

1. **Plan.** Split the work into PR-sized slices, each citing its `docs/system` sections. Mark slices that
   share no files; those may run in parallel within the [owner's caps](system/owner-rules.md#process). Get the
   owner's OK on the plan and on any decision that is theirs.
2. **Brief.** Every brief, whoever runs it: goal, governing `docs/system` sections (the clause for each
   behavior), files in and out of scope, acceptance (checks, literal expected values, red controls), the
   relevant `docs/lessons/` file, what the owner decided, a scope trigger (what makes the developer stop and
   ask), the budget (finish quickly, or use what the work needs), and a link to the
   [brief kit](guides/brief-kit.md) instead of a copy. Name the branch; the developer checks it out in its own
   worktree.
   - Each acceptance row cites the engine `file:line` that makes it possible, and each Book-visible promise the
     `docs/system` clause that allows it (loka-d89z, loka-3a96). Mechanic briefs include the
     [composition record](system/architecture.md#building-mechanics-by-composition).
   - Store the brief before the spawn, in the slice's Beads notes (`br update <id> --append-notes`): a developer
     lost to a usage limit left its brief only in a scratchpad (loka-ydy). `docs/briefs/` holds only plans that
     several slices link to. Beads text uses repo-relative paths, never absolute or home paths.
   - Before ruling on an owner-approved item, cite the owner's approval note, not the proposal text. A later
     ruling edits the brief's body in place; its date and source go in the Beads notes
     ([harness patterns](decisions/owner-decision-harness-patterns-2026-10-28.md)). Obsolete development fixtures
     may be updated under the [forward-development decision](decisions/owner-decision-forward-development-2026-10-05.md).

Build, fix rounds and re-check are in [WORKFLOW](WORKFLOW.md#loop).

4. **Verify and review.** Do not relay claims: confirm the push started `ci.yml` and `book-e2e.yml` on the head
   (`gh run list --branch <branch>`) and, where [review is required](WORKFLOW.md#review-count), spawn a *fresh*
   `reviewer` right away with the PR number, the brief and the cited sections. A slice that changes save,
   protocol or kernel contracts gets a review record (`docs/reviews/<date>-<slice>-review.md`, index by
   `bin/review_index.sh`); any other review is PR comments only
   ([two-lane CI](decisions/owner-decision-two-lane-ci-2026-10-09.md)). A second opinion runs on the head after
   the main review's fix round, never in parallel on a head the main review already failed.

7. **Merge.** `bin/merge_pr.sh <PR> <beads-id[,...]> ["ROADMAP status: ..."]` waits on `bin/wait_ci.sh`, merges
   with `--match-head-commit`, then runs `bin/after_merge.sh` (pull, cherry-pick a records-only `review-<N>`,
   close the issue, remove the worktree, branch and `review-<N>`, commit, push). A beads id of `-` closes
   nothing (part A of a stacked pair). The owner's dirty files need no stash: only one the PR or main
   changes refuses. Merge when the verdict, if a
   review ran, is APPROVE or APPROVE WITH NOTES with nothing open on the exact pushed head
   ([small should-fixes](WORKFLOW.md#small-should-fix) need no round) and `ci.yml` and `book-e2e.yml` are green on
   it.
   - A job cancelled at its timeout is red; a superseded run is not. `bin/merge_pr.sh` prints `bin/ci_timing.sh`
     for the head: judge a sim leg's time against the median of the last 5 `main` runs, never one run (runners
     are two-speed, 280 s and 540 s on the same code, loka-9nd4).
   - An E-gate closure or the release candidate also needs E1 coverage complete for the real chapter
     ([owner rules](system/owner-rules.md)). A red nightly on `main` is the next session's first job.
   - After several close merges, run `bin/sync_pr.sh <branch>` once for every open PR (merges `origin/main`,
     regenerates the review index on a conflict, docs check, push).
   - Code never goes to `main` directly: `bin/main_guard.py` (`.githooks/pre-push`) refuses a push to `main`
     unless every changed file is status-only or documentation, because `ci.yml` does not run on `main`. Status
     lines (ROADMAP status, Beads export, decisions index, [HANDOFF](HANDOFF.md)) may be pushed there; the
     ROADMAP status edit is left uncommitted and its subject passed to `bin/merge_pr.sh`.
   - Then tell the owner: PR link, verdict, notes; cite every PR as #N (Beads id, short description). A lesson
     the slice taught goes where [AGENTS.md, Hard-won lessons](../AGENTS.md#hard-won-lessons) says, only if it
     changes a future decision; if a check could enforce it, write the check instead.

### Review knowledge trail

At each reviewed merge, retain the finding, fix disposition and exact source head in the review record. Link a
lasting interaction rule from its owning spec (including [Book UI](system/book-ui.md)), a recurring hazard from
the relevant [area lesson](../AGENTS.md#hard-won-lessons), and an enforceable invariant from its red-controlled
check; unfinished work becomes a linked Beads issue. The review record stays the evidence; other records state
only the reusable rule or next action ([owner decision](decisions/owner-decision-review-knowledge-trail-2026-10-05.md)).
Once the work closes, fold any recurring class into its lesson; the record may then be deleted and linked by
permalink ([move forward](decisions/owner-decision-move-forward-2026-10-07.md)).

### Beads Rust

Beads Rust ([adopted](decisions/owner-decision-beads-rust-pilot-2026-10-06.md), made permanent by the
[owner](decisions/owner-decision-claude-only-auto-merge-2026-10-07.md)) tracks slices and evidence-linked
follow-ups ([owner's extension](decisions/owner-decision-beads-audit-followups-2026-10-06.md)); the
[export check](CHECKS.md) guards the JSONL. Install, sync, path hygiene, the board view and hooks:
[Beads operations](BEADS.md).

- The PM owns tracker writes; builders and reviewers report through the handback and review record. Beads holds
  short current status, links and dependencies only; briefs own scope, reviews own findings.
- Mark an issue `in_progress` when its work starts; it stays so until the reviewed merge to `main`, its notes
  saying where the slice is (no stage labels). At approval, collapse its notes to two lines (head, record, open
  follow-ups). After the merge, `br close <id> --reason "Merged #N"` and check `br ready` for unblocked work.
- A batch's run order lives in a `batch-order` label and a notes line, never `br dep add`: a blocked issue cannot
  be marked `in_progress`, so the owner's PROG view would miss it (loka-gfgr).
- `br` from any worktree uses the integration checkout's database: commit tracker changes from that checkout,
  never a slice branch. No source merge or CI gate depends on `br`.
- A session starts with `bin/session_status.sh` (only what the next action depends on; `--full` for everything).

### Live polish session

The routing for the [shared polish loop](WORKFLOW.md#live-polish-session): every picker prompt goes to the
designer on Opus; the owner forces Fable with a `fable:` prefix, and the PM may choose it for something without
precedent. The owner's "Close batch", or a PM suggestion, ends the batch: `bin/polish_session.sh close` pushes and
opens the PR, and the PM merges on green hosted runs. Batches stay open liberally; close early only for a critical
item or too much complexity. Mechanics, save, protocol or engine items leave the session as Beads issues.

## Budget and agents

- Caps on concurrent agents are in [owner rules](system/owner-rules.md#process); `bin/agent_load_gate.sh`
  refuses a spawn while the 5-minute load is 8 or more, or the 1-minute load 12 or more (loka-zzgsf).
- At session start and before several agents or a Fable run, read `~/.claude/usage-cache.json` (`five_hour` and
  `seven_day` `used_percentage`, `resets_at`, `written_at`; the owner's status line writes it; stale when
  `written_at` is old, loka-8zqg). Above about 80% weekly, show the owner the remaining-work matrix before a Fable
  run (loka-wdkt).
- At each handback and review completion, append a Beads note `COST <role> <model> <tokens>` from the completion
  notice; the batch merge note sums them.
- Wait for CI with `bin/wait_ci.sh <sha|branch>` in the background; on red, `bin/ci_fail.sh <sha|branch>` prints
  only the failing lines, which go back as the finding.
- Before clearing or starting a new session, write the [handoff](HANDOFF.md) (exact heads, open findings, any
  agent still running) and the [retro](#retro-and-housekeeping-queue). The handoff is labeled "AS OF" a commit,
  cites every PR as #N (Beads id, short description), quotes the owner verbatim or marks "(paraphrased)", keeps
  `file:line` pointers and exact errors, and drops spent exploration. On takeover, read it once.
- No `CLAUDE.md` changes mid-session (they bust the prompt cache). Plugin changes are allowed.

## Milestone gate

A gate is slim ([owner decision](decisions/owner-decision-slim-gates-2026-10-02.md)): the owner's play or test
when the stage has something touchable; one fresh Opus audit (Fable for E2–E3) of the stage's riskiest code; and a
short checklist, checked by one reviewer without narrative (no second review of a docs-only gate PR). The
checklist: every spec proof linked, every carry in a stage row, and the docs tidy pass over the docs changed
during the milestone (not `docs/archive/`, nor review or decision records, which are history): a fact stated in
two places (keep one, link to it), a lesson that is stale or now enforced by a check, a doc turning into a
catch-all. Findings are fixed in the gate PR. The checklist also records the pattern retro done (link; see
[Retro](#retro-and-housekeeping-queue)).

## Retro and housekeeping queue

A retro item is an improvement candidate backed by evidence (run id, token count or `file:line`) and an expected
saving; at most 5 per retro ([owner decision](decisions/owner-decision-process-tightening-2026-10-08.md)).
- **When:** at every handoff, including an early clear the owner asks for. At each milestone gate (E3,
  release-candidate certification, release) a pattern retro: a subagent reads the housekeeping issues, review
  records and `gh` CI timings since the last gate and proposes at most 5 cross-session items.
- **Beads:** `bin/br_create.sh -l housekeeping --description-file <file>`; `br list -l housekeeping` shows the
  queue. The owner approves: approved items go to the next housekeeping PR, rejected ones to `br close` with the
  reason.
- **Reminders:** `bin/session_status.sh` counts open housekeeping issues, prints "Before you clear: ask the PM for
  handoff + retro", and notes a missed retro when no housekeeping issue is newer than the last merge on
  `origin/main`.
- If a step keeps finding nothing across slices, propose dropping it to the owner.

## Merge bookkeeping

`.gitattributes` merges `docs/decisions/README.md` (an append-only list) with `merge=union`. GitHub may still
report a conflict, so the PM merges `main` locally and checks the merged index for order, newest first
(`bin/check_docs.exs` fails a duplicate, twice-edited or missing line). `docs/reviews/README.md` is generated by
`bin/review_index.sh`: a conflict there is resolved by rerunning it (`bin/sync_pr.sh` and `bin/after_merge.sh`
do).

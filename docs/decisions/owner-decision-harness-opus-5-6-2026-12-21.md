# Owner decision: fit the harness to Opus 5.6 — 2026-12-21

The owner asked (paraphrased) to audit the workflows, roles and processes for the new model and remove the
steps it does not need; and, if it is true that models work better without code comments, to sweep the
codebase. The PM audited both against Anthropic's Opus 5.6 guidance and this repo's own record.

## Removed

| Step | Why |
|---|---|
| A retro at every handoff, and the reminder that one is missing | Filed to a schedule, about a third of recent items were already fixed or not actionable. An item is now filed when something costs time, after the current code is checked |
| `COST` notes at every handback | Nothing reads them: the token measurement (loka-7u5rf) reads the transcripts |
| Word caps on agent returns (250 and 300) | The model reads a cap literally and drops content to meet it; the rule now says what a return holds |
| "Read documents once per agent" | The model does this unprompted |
| The graph-diff PR comment when nothing changed | It said "No node or edge changes." on nearly every PR |
| Four rules for finished one-time work in owner-rules (PRs #200-#204, PR #255, the Chapter 1 audits, read-once) | The first told agents to merge into local `main`, which the current gate refuses |
| The compaction probe in `session_status.sh --full` | It reported on `send_guard.py`, removed in #868 |

## Kept, on the evidence

- **`/code-review` and the independent reviewer, both.** On #890 to #910 each found real faults the other
  missed: the self-review found important bugs in seven PRs, and the reviewer then still asked for changes on
  five (#890, #896, #897, #898, #901).
- The guard hooks, the load gate, red controls and CI gates: they stop things that happened, and are code.
- The 200k compaction window on the roles: a cost choice, not a model limit.

Interim measurement for loka-7u5rf: about 103k output tokens per merged PR in 2026-W51, against 112k in
W47 to W49.

## Code comments

The claim is not supported, so there is no sweep that deletes comments.

- [Comment ablation on SWE-bench Verified](https://antimemetics.institute/comment-ablation): removal helped
  GPT-5-mini a little; for GPT-5.2 there was no significant effect, with a trend toward comments helping. No
  Claude model was tested.
- [Comments in automated bug fixing](https://arxiv.org/abs/2601.23059): comments raised accuracy up to
  threefold when present in training and use; comments generated from buggy code could mislead.
- Anthropic's guidance for coding agents is to comment only a constraint the code cannot show, never where the
  code came from or what the next line does.

So wrong comments are the harm. The rule is in [AGENTS.md](../../AGENTS.md#simplicity-every-change-every-agent),
and a separate slice removes the code and comments left over from the author panel (retired in #860):
exports only its own tests still use, and comments that point at files that are gone.
Existing issue ids stay: they lead to the reason, and removing them is churn.

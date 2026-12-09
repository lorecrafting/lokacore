# Owner decision: less harness structure, real budget signals — 2026-12-09

The owner asked the PM to audit the process against Anthropic's "Unhobbling agent harnesses" playbook
(2026-12-08): remove structure that patches gaps current models no longer have, prefer goals and completion
criteria to fixed steps, avoid redundant review and verification, and show agents real resource limits.
After the PM's audit the owner said, quoted: "okay please go ahead and implement teh changes".

## Findings that drove it

On 2026-12-03 the PM ran each Build slice as developer, designer, separate spec PR, reviewer with a record,
and re-check, against the [lean default](owner-decision-lean-workflow-2026-10-31.md); the weekly limit was
reached and three agents stopped mid-task. Developers stacked self-review, diff mutants, hand mutants, red
controls, a local world run and CI, and reviewers reran the mutants. The docs check scanned untracked
files, so every merge stashed the owner's notes around it.

## Effect

- [Lean default](../WORKFLOW.md#lean-default): a Build or Book UI slice is one developer; decided spec text
  goes in the same PR; the designer only for an undecided design question; one reviewer on the final head
  only when engine code changes; a docs-only PR gets no reviewer.
- `bin/mutate_diff.sh` is required for engine changes only; reviewers rerun it only when the handback's
  table looks wrong, and keep two or three narrow mutants of their own.
- [developer.md](../../.claude/agents/developer.md) states scope, boundaries and done criteria instead of
  fixed steps; its token hard stop is gone (automatic compaction handles context; a large context still
  routes fix rounds to a fresh agent, [token hygiene](../WORKFLOW.md#token-hygiene)).
- Briefs state the budget (finish quickly, or use what the work needs); the PM reads weekly usage before spawning.
- `bin/check_docs.exs` checks tracked files only.

Amended the same day (owner asked the PM to decide): Build slices that change what an author can edit or how a
write, pick or Undo works keep one reviewer on the final head. On 2026-12-03 such a review of #858 (no engine
code) caught a pick caption that existed only for screen readers and an untested `then:` pick; Build's write
paths are where #857's file deletion lived. Pure style, layout, wording and docs stay unreviewed.

Kept, because each caught real defects on 2026-12-03: one independent review of engine changes, the
build-only world gate, green CI on the exact head before merge, red controls on new tests and checks, and
the guard hooks.

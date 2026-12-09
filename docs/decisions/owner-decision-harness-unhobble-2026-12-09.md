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

## Second pass, same day

The owner asked for a fuller audit of the instructions, hooks, CI and checks, and chose the PM's recommendation
on each of four questions (paraphrased: drop the reviewer's claim rerun; make delegation optional; align the
polish path with the lean default; limit the Realm checklist to engine rows).

- Reviewers no longer rerun two PR-body claims; an unbacked claim they meet is still a finding, and developers
  still cite only runs they made.
- Delegation is the session's call: the routing table gives model defaults when work is delegated; searches
  (`Explore`, Haiku) and brief drafting (Opus, Fable for contract briefs) are no longer mandatory; briefs no
  longer paste `ast-grep outline` signatures.
- Polish batches: the owner's in-session approval and hosted CI are the gate. The second designer pass, the
  Opus skim and the batch-close reviewer are gone; the designer runs for undecided design questions and asked-for
  audits only.
- The Realm checklist is answered by engine rows only.
- Drift fixed to match the first pass: AGENTS.md's mutation rule is now one red control per test (diff mutants
  for engine changes), the review rule names Build behavior, brief-kit's mutants line points at the current
  developer.md, the context threshold sits below the agents' 200k compaction window, and owner rules no longer
  say "no local pre-push checks" (the hook came back with loka-j945).
- Developers report harness problems (a hook, script, check or doc that blocked or misled them) in their
  handback; the PM files them as `housekeeping` issues.

Hooks, CI and checks were audited and kept: they are deterministic checks on finished work, which this
playbook says to keep. In the last 100 `ci.yml` runs, 12 failed, 9 of them in `mobile` (Build tests); the
critical path is about 10 minutes (`mobile`).

Leftovers, same day (owner: "go with all your suggestions"): `bin/send_guard.py` and its SendMessage hook are
gone (it refused resumes only after the disabled `fast-jev-compaction` plugin's compactions); PM.md now matches
the newer lesson that a compacted subagent cannot be resumed; `bin/check_beads_export.py` no longer pins the 33
archived Chapter 1 plan slices (unique, non-reserved ids and dependency targets stay). The cuts are measured
against W47-W49 in `loka-7u5rf`. The disabled mobile workflows stay for the mobile resume.

## Third pass, same day

After a repo audit the owner asked whether lanes and subagent roles still need declaring for Opus 5.5, or
whether that structure gets in its way (paraphrased), and said, quoted: "for all that needs my decision, please
go ahead and decide for me keeping in mind that opus 5.5 is now a lot smarter". The PM decided:

- **The session's judgement now:** delivery lanes, batching, which role definitions to use, whether to spawn,
  and each agent's model. The WORKFLOW routing table, lane table, provisional local lane and E1 routing rows are
  gone; [WORKFLOW](../WORKFLOW.md) states goals, gates and the machine's hazards, and [PM.md](../PM.md) the PM's
  loop and merge mechanics, with no sections that repeat WORKFLOW's. Brief sizing rules written for older models
  (split L rows, one M item per run) are gone.
- **Still fixed, because a model cannot supply them itself:** decisions reserved to the owner; independence (no
  session reviews its own engine or Build behavior change); the gates kept above; the M1, Storybook, Spotlight and
  shared-scratchpad hazards in [Every agent](../WORKFLOW.md#every-agent); the budget figures, which an agent
  cannot see unless shown.
- **One home per fact:** agent caps live in [owner rules](../system/owner-rules.md#process) only; model routing
  lines there are folded into the judgement line.
- Native mobile stays paused; the Expo web build on the phone's browser is active (wording only).

`loka-7u5rf` measures this pass together with the first two.

# AGENTS.md — Loka v3

Instructions for every coding agent and LLM. `CLAUDE.md` points here; no separate policy.

Loka v3: offline-first story/MUD engine: TypeScript kernel on Hermes/React Native (Expo),
Elixir cartridge compiler, Elixir/OTP server later. R2 foundation; R1 history/spec/evidence: [archive](https://github.com/lorecrafting/lokacore-v2-legacy),
commit `997a7a8` (`docs/rewrite-v3/`, `r1-spike/`).

## Specification (source of truth)

- [docs/system/](docs/system/README.md), [Book UI](docs/system/book-ui.md),
  [protocol/](protocol/README.md) and conformance fixtures define the system.
  Amend `docs/system` before code, in one PR citing the governing section or archived plan.
  If they disagree, stop and ask ([known differences](docs/system/DIFFERENCES.md)).
- [Owner rules in force](docs/system/owner-rules.md): a new decision adds its record to
  [docs/decisions/](docs/decisions/README.md) and a line there.
- [docs/archive/](docs/archive/README.md): cited spec packet, in-force older decisions.
  Closed work keeps only lessons and permalinks ([move forward](docs/decisions/owner-decision-move-forward-2026-10-07.md)).

## Architecture decisions already made (do not reopen silently)

- **Pre-production:** no backward API/release/save compatibility or older adapters. Replace obsolete
  fixture and doc pins with independent current answers. Keep current-behavior checks, save integrity,
  explicit pin refusal and no silent save deletion
  ([owner decision](docs/decisions/owner-decision-forward-development-2026-10-05.md)).

- **One engine, in TypeScript** ([owner decision](docs/decisions/owner-decision-one-kernel-2026-12-25.md)): the
  portable semantic foundation (canonical encoding and hash, numbers, RNG, IdSource, delta
  algebra, invariant registry) and the story rules, held to the reviewed fixtures. Elixir keeps
  the cartridge compiler, with its own canonical encoding and contract validation. The online
  server runs them [translated](docs/decisions/owner-decision-rules-in-elixir-2026-12-26.md): never
  edit a rule in Elixir. A host adapter on a `portable_capability`
  needs a declared differential (`bin/contracts.exs`).
  [ADR-071](docs/archive/decisions/adr-071-072-proposal.md),
  [ADR-074](docs/archive/decisions/adr-074-ts-first-proposal.md).
- **Persistence shape (ADR-072):** the world lives in memory; rules are pure
  (`decide(state, command) → proposal`) and never write memory or storage; the host
  commits only the changed rows plus the receipt in one transaction, then adopts the
  proposal into memory, then replies. Kernels use structural sharing. No periodic or
  rest-point snapshots; a full checkpoint exists only for export/backup.
- **Databases (ADR-006, reconfirmed 2026-09-24):** PostgreSQL online, SQLite offline on
  the phone. Server code uses Ecto with Ecto-managed migrations.
- **Mechanics vs numbers ([owner decision](docs/decisions/owner-decision-world-parameters-2026-10-02.md)):**
  the engine owns mechanics; cartridges own numbers and world settings (costs, durations,
  rates, odds, maximums, default stats, calendar lengths, thresholds). Never add a world value
  as an engine or presenter literal; [World parameters](docs/world-parameters.md) lists the
  ones still to move. Safety budgets and protocol constants stay in the engine.
- **Distribution (PREP-03):** the first release will bundle the real game's chapter in the app;
  until then the app bundles the toolbox showcase. Downloadable story content waits for a
  pre-launch store-policy review.

## Hard-won lessons

Keep lessons in area files; link here only when relevant to all work.
- Before touching `mobile/` or running on a phone, read [mobile lessons](docs/lessons/mobile.md).
- For engine mechanics, read [mechanics lessons](docs/lessons/mechanics.md).
- Before touching SQLite or persistence, read [storage lessons](docs/lessons/storage.md).
- Before capturing or committing evidence, read [evidence lessons](docs/lessons/evidence.md).
- Before touching `protocol/`, its fixtures or canonical encoding, read [contract lessons](docs/lessons/contracts.md).
- For CI, hooks, skip rules or randomized tests, read [check lessons](docs/lessons/checks.md).
- For PM work, read [PM lessons](docs/lessons/pm.md).
- Before drafting or reviewing a district or area plan, read the [area authoring checklist](docs/guides/area-authoring.md).
- Read the [toolbox page](docs/TOOLBOX.gen.md) before requesting a mechanic, the
  [Builders' Guide](docs/BUILDERS-GUIDE.md#cartridge-layout) before writing, reviewing or moving cartridge source:
  shortcuts, not repeated JSON; verify via `coverage.ts`/`why.ts`.

**All work**
- Never print or commit home, scratch or worktree paths; device identifiers: [mobile lessons](docs/lessons/mobile.md).
- Nothing invented; unknowns stay null.
- zsh does not word-split `$VAR`: wrap repeated commands in `function name { ...; }`.

**Performance** ([measurements](docs/lessons/mobile.md#performance))
- Never deep-clone or re-encode the whole state per action: BEAM maps share structure;
  plain JS objects do not. Per-action commits write only changed rows; the disk is not the
  bottleneck, work per action is. Keep full checkpoints off the player-action path.
- Declare any performance variant before tuning it, and keep failing results.

## Conventions

- Elixir: [docs/ELIXIR-CONVENTIONS.md](docs/ELIXIR-CONVENTIONS.md), built on Phoenix's
  vendored usage rules (`docs/conventions/phoenix/`, refreshed by
  `elixir bin/sync_phoenix_rules.exs`). Upstream rules win unless that page overrides them.
- Phoenix is used only at the edges: Realm transport, sessions, PubSub and the admin and
  builder web apps (spec documents 01 and 07). Domain, runtime, content and store code never
  depend on it.

## Simplicity (every change, every agent)

Follow the installed Ponytail skill: the least code that correctly does the job. It never
simplifies away validation at trust boundaries, data-loss handling, security or anything the
spec requires. Self-review once, as [developer.md](.claude/agents/developer.md) says, and put
the result in the PR. Comment only what code cannot show (a constraint, hazard, test's break, tool marker),
never a change's origin or the next line's effect
([why](docs/decisions/owner-decision-harness-opus-5-6-2026-12-21.md#code-comments)). [Mechanic composition](docs/system/architecture.md#building-mechanics-by-composition).

## Writing tests (every change, every agent)

A test exists to catch a specific break. Adapted from
[obra/superpowers `writing-good-tests.md`](https://github.com/obra/superpowers/blob/main/skills/test-driven-development/writing-good-tests.md) (MIT).
- **Name the break.** Before the body, name the realistic bug that makes it fail. If the
  only thing that fails it is a deliberate decision (a constant, a message's wording, a
  registry's size), it is a change detector: test the behavior that depends on it instead.
- **Expected values never come from the code under test.** Use current conformance
  fixtures, hand-checked literals, or table rows with literal answers. Never compute the
  answer with the implementation, its helpers, or the other language's copy (what the compiler and the
  kernel both implement is compared to the fixtures, then to each other, never only to each other).
- **Behavior, not text.** Run scripts and checks on controlled input and assert output or
  exit status; do not grep source.
- **Test our contract, not the library.** No tests for trivial structs, getters or
  forwarding; no tests of Elixir, Node or `boundary` mechanics. A test never checks logic it
  defines itself.
- **Real over mocks.** Mock only what is slow or external (the network, a device); storage
  faults are real (see [storage lessons](docs/lessons/storage.md));
  never assert on the mock itself. Production modules carry no test-only functions.
  Inject storage faults by operation (a table read, the n-th COMMIT), never by SQL text.
- **Nothing extra.** No fixture, helper or validation the test does not need; no test
  written for coverage alone.
- **One test per break per layer.** Apply a new test's mutant to the old suite first;
  if a focused test in the same layer (one kernel's unit files, one authority file)
  fails, add nothing. Broad runs (simulator, transcripts, traces) do not count: they do not
  name it.
- **Red control.** Break the code once the way each new test's header names, and watch the test fail;
  a test passing with its header's break is wrong: fix or delete it. Engine changes also run the
  diff mutants in [developer.md](.claude/agents/developer.md).
  Mix compares mtimes to the second, so run Elixir mutants with `mix test --force`.

## Searching code (use precise tools first)

- Elixir callers, dependencies, cycles: `mix xref callers <Module>`, `mix xref graph --format cycles` (exact).
- TypeScript definitions, references, callers: `LSP` tool ([quirk, fallback](docs/guides/code-search.md#typescript)).
- Syntax: `ast-grep --lang elixir -p '<pattern>' --json` (`tsx` for TS); `outline` skips Elixir.
- Architecture: [generated answers](docs/guides/code-search.md#generated-answers) via `jq` or text search, never read whole.
- Plain text: strings, docs, config.

## Checks

[Current gates](docs/CHECKS.md). Locally only the tests your diff touches; hosted CI on the pushed head is the
full suite ([Every agent](docs/WORKFLOW.md#ci-is-the-full-suite)).

## Working rules

- First reads per role:
  - developer, reviewer, designer: its `.claude/agents/` file and the [workflow core](docs/WORKFLOW.md) sections it names;
  - one session working directly ([lean default](docs/WORKFLOW.md#lean-default)) or a PM: the workflow, [PM.md](docs/PM.md) (Beads, merge per step 7) and [the PM handoff](docs/HANDOFF.md), which each session starts and ends with: next steps, owner rules, open questions.
- Book UI code follows the [agent rules](docs/BOOK-UI-COMPONENTS.md#agent-rules-for-book-ui-code).
- The World page holds only the [room page anatomy](docs/system/book-ui.md#room-page-anatomy): title, description, people, items, log; exceptions: the `+ item` pop and Build's ghost lines and room lines.
- A new screen or action names its template and patterns from the [interaction patterns](docs/design/interaction-patterns.md) first; what fits none goes to the owner.
- Update [Book UI](docs/system/book-ui.md) per mechanic ([designer](docs/decisions/owner-decision-designer-role-2026-10-07.md)-approved); fix UI defects now ([workflow](docs/WORKFLOW.md#book-interaction-delivery)).
- Toolchain: pinned in `mise.toml`; run `mise exec -- <cmd>`.
- After cloning, run `git config core.hooksPath .githooks`; `--no-verify` only with the owner's OK; fix the cause instead.
- Reviews are independent ([records](docs/reviews/README.md)): a fresh agent that authored
  none of the work ([owner ruling](docs/system/owner-rules.md#process));
  only an engine change or a Build behavior change gets one: [lean default](docs/WORKFLOW.md#lean-default).
- Each fact lives in one place; other docs link to it rather than restate it.
- Follow [token hygiene](docs/WORKFLOW.md#token-hygiene).
- The owner wants nothing paid (no EAS); headless work runs on GitHub Actions, iPhone
  and UI work on the owner's M1.

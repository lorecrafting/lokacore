# AGENTS.md — Loka v3

Rules for every coding agent. `CLAUDE.md` imports this file.

Loka v3 is an offline-first story/MUD engine: a TypeScript kernel on Hermes/React Native (Expo), an Elixir cartridge
compiler, an Elixir/OTP server later. Older history: [archive](https://github.com/lorecrafting/lokacore-v2-legacy),
commit `997a7a8`.

## Never

- `cartridges/prologue/` is the owner's private game and this repository is public: do not read, stage, commit, push
  or quote it (`.gitignore` hides it, the pre-commit hook refuses it).
- Do not print or commit home, scratch or worktree paths, or device identifiers.
- Nothing invented: an unknown stays null.

## Specification (source of truth)

- [docs/system/](docs/system/README.md), [protocol/](protocol/README.md) and the conformance fixtures define the system.
  Amend `docs/system` in the same PR as the code, citing the section. If two of them disagree, stop and ask
  ([known differences](docs/system/DIFFERENCES.md)).
- [Owner rules](docs/system/owner-rules.md) bind. A new decision adds a record in
  [docs/decisions/](docs/decisions/README.md) and a line there.
- [docs/archive/](docs/archive/README.md) holds cited older records only.

## Architecture decisions already made (do not reopen silently)

- **Pre-production:** no backward compatibility for API, release or saves. Replace obsolete fixtures and doc pins with
  current answers. Keep save integrity, explicit pin refusal and no silent save deletion
  ([record](docs/decisions/owner-decision-forward-development-2026-10-05.md)).
- **One engine, in TypeScript** ([record](docs/decisions/owner-decision-one-kernel-2026-12-25.md)): the portable
  foundation and the story rules, held to the reviewed fixtures. Elixir keeps the cartridge compiler. The online server
  runs the rules [translated](docs/decisions/owner-decision-rules-in-elixir-2026-12-26.md): never edit a rule in Elixir.
  A host adapter on a `portable_capability` needs a declared differential (`bin/contracts.exs`).
- **Persistence (ADR-072):** the world lives in memory; rules are pure (`decide(state, command) → proposal`); the host
  commits the changed rows and the receipt in one transaction, then adopts the proposal, then replies. No periodic
  snapshots.
- **Databases:** PostgreSQL online, SQLite on the phone; server code uses Ecto migrations.
- **Mechanics and numbers** ([record](docs/decisions/owner-decision-world-parameters-2026-10-02.md)): the engine owns
  mechanics, cartridges own every number and world setting. Never add a world value as a literal
  ([still to move](docs/world-parameters.md)).
- **Phoenix** only at the edges (transport, sessions, PubSub, admin and builder web apps).
- **Performance:** never deep-clone or re-encode the whole state per action; commit only changed rows; declare a
  performance variant before tuning it ([measurements](docs/lessons/mobile.md#performance)).

## Read before you touch

| Area | Read |
|------|------|
| `mobile/`, a phone | [mobile lessons](docs/lessons/mobile.md) |
| engine mechanics | [engine map](docs/system/engine-map.md), [mechanics lessons](docs/lessons/mechanics.md), [composition](docs/system/architecture.md#building-mechanics-by-composition) |
| SQLite, persistence | [storage lessons](docs/lessons/storage.md) |
| `protocol/`, fixtures, encoding | [contract lessons](docs/lessons/contracts.md) |
| CI, hooks, randomized tests | [check lessons](docs/lessons/checks.md), [current gates](docs/CHECKS.md) |
| evidence | [evidence lessons](docs/lessons/evidence.md) |
| cartridge source | [Builders' Guide](docs/BUILDERS-GUIDE.md#cartridge-layout), [toolbox](docs/TOOLBOX.gen.md), [area checklist](docs/guides/area-authoring.md) |
| Book UI code | [agent rules](docs/BOOK-UI-COMPONENTS.md#agent-rules-for-book-ui-code), [interaction patterns](docs/design/interaction-patterns.md), [room page anatomy](docs/system/book-ui.md#room-page-anatomy) |
| Elixir | [conventions](docs/ELIXIR-CONVENTIONS.md) |
| PM work | [workflow](docs/WORKFLOW.md), [PM.md](docs/PM.md), [handoff](docs/HANDOFF.md), [PM lessons](docs/lessons/pm.md) |

## Simplicity (every change, every agent)

The least code that correctly does the job (the Ponytail skill). It never removes validation at a trust boundary,
data-loss handling, security or anything the spec requires. Comment only what the code cannot show.

## Writing tests (every change, every agent)

A test exists to catch a specific break.
- **Name the break** before the body. If only a deliberate decision can fail it (a constant, a wording, a count), test
  the behavior that depends on it instead.
- **Expected values never come from the code under test:** fixtures, hand-checked literals or table rows. What the
  compiler and the kernel both implement is compared to the fixtures, then to each other.
- **Behavior, not text:** run the script on controlled input; do not grep source.
- **Our contract, not the library.** No tests of getters, forwarding, Elixir, Node or `boundary`.
- **Real over mocks.** Mock only the slow or external. Storage faults are real, injected by operation, never by SQL text.
  No test-only functions in production modules.
- **Nothing extra.** One test per break per layer: apply the new test's break to the old suite first, and add nothing
  if a focused test already fails.
- **Red control.** Break the code once the way the test names and watch it fail. Engine changes, and Build changes to
  what an author can edit or how a write, pick or Undo works, also run `bin/mutate_diff.sh origin/main`
  (`mix test --force` for Elixir mutants).

## Working rules

- Locally run only the tests your diff touches, under `nice`; hosted CI on the pushed head is the full suite.
- Toolchain: `mise exec -- <cmd>`. Hooks: `git config core.hooksPath .githooks`; `--no-verify` needs the owner's yes.
- Search: `ast-grep --lang elixir|tsx -p '<pattern>'` for syntax, `mix xref` for Elixir callers and cycles,
  [generated answers](docs/guides/code-search.md#generated-answers) by `jq`, never read whole.
- zsh does not word-split `$VAR`: wrap repeated commands in `function name { ...; }`.
- Your context compacts by itself and you keep working. Before a long step, write your state (branch, head, done, next)
  to your scratch folder.
- Reviews are independent: a fresh agent that wrote none of the work, for an engine change or a Build behavior change
  only ([lean default](docs/WORKFLOW.md#lean-default)).
- A new screen or action names its template and patterns first; what fits none goes to the owner. The World page
  holds only the room page anatomy. Update [Book UI](docs/system/book-ui.md) in the slice that changes it.
- Each fact lives in one place; link to it. Follow [token hygiene](docs/WORKFLOW.md#token-hygiene).
- Nothing paid (no EAS). Headless work runs on GitHub Actions; iPhone and UI work on the owner's M1.

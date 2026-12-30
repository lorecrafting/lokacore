# Architecture

Offline-first story engine: one Elixir application `:loka` (the online server, today only the
cartridge compiler) and a TypeScript kernel that runs on Node and
on Hermes inside one React Native (Expo) app. Story play is decided and saved on the phone by a
local authority; the online Realm authority (BEAM, Phoenix transport) is not built yet.

## Layout

| Path | What | Status |
|---|---|---|
| `lib/loka/core/` | what the compiler shares with the kernel's contracts: canonical encoding and hash, contract validation | built |
| `lib/loka/content/` | the cartridge compiler (`mix loka.compile`) | built |
| `lib/loka/rules.ex`, `lib/loka/rules/` | what the rules need when they run as Elixir ([below](#rules-in-elixir)) | built |
| `lib/loka/{store,platform,runtime,builder}.ex`, `lib/loka_web.ex` | declared boundaries, no code yet (each file is its `use Boundary` line) | empty |
| `kernel/ts/src/` | the TypeScript kernel: the portable foundation plus every story rule | built |
| `kernel/ts/elixir/` | writes the kernel as Elixir modules, and records its calls to compare them | built |
| `kernel/ts/play/` | `loka play`, a MUD-style terminal over the kernel on Node | built |
| `kernel/ts/test/` | kernel tests, the deterministic simulator (`sim.ts`), the loader peer the compiler tests call | built |
| `mobile/authority/local-story/` | the local Story authority: admission, receipts, the SQLite save, recovery, the trace, story point delivery, the session controller | built |
| `mobile/app/` | the Expo shell (`App.tsx`) and the book-style touch UI (`book/`) | built |
| `mobile/authority/remote-realm/`, `mobile/features/*` | Realm transport and Story/Realm UX | empty |
| `mobile/packages/game-view/session.ts` | host-neutral renderer/session boundary used by the local authority | built |
| `mobile/packages/ui/` | shared UI package | empty |
| `protocol/` | the current contracts, registries and fixtures the compiler and the kernel validate against ([map](../../protocol/README.md)) | active |
| `cartridges/` | development cartridge sources and their replayable transcripts | content |
| `bin/` | checks and generators; `bin/check_all.sh` runs them all; `bin/loka` the CLI | tooling |

## Elixir boundaries (compile-checked)

`boundary` in strict mode; a planted violation must fail (`bin/red_controls.exs:23`). The
declared dependencies, from each boundary's top module:

| Boundary | Depends on | Exports | Source |
|---|---|---|---|
| `Loka.Core` | nothing | `Canonical`, `Contracts` | `lib/loka/core.ex:7` |
| `Loka.Content` | Core | none | `lib/loka/content.ex:21` |
| `Loka.Rules` | Core | every module of `lib/loka/rules/` | `lib/loka/rules.ex:14` |
| `Loka.Store` | Core | none | `lib/loka/store.ex:7` |
| `Loka.Platform` | Core, Store | none | `lib/loka/platform.ex:7` |
| `Loka.Runtime` | Core, Content | none | `lib/loka/runtime.ex:7` |
| `Loka.Builder` | Core, Content, Runtime | none | `lib/loka/builder.ex:7` |
| `LokaWeb` | Core, Platform, Runtime, Builder | none | `lib/loka_web.ex:7` |
| `Mix.Tasks.Loka.Compile` | Content, Mix (top level) | | `lib/mix/tasks/loka.compile.ex:9` |

Core never depends on Phoenix, Ecto, the filesystem, the network or processes; Content owns
compile-time definitions, never runtime authority; Web is a transport adapter only. Zero
dependency cycles and zero compile-connected edges (`mix xref`, [checks](../CHECKS.md)).

## TypeScript kernel

First read: [the engine on one page](engine-map.md).

Pure: no I/O, clock, randomness, locale or Node API (`kernel/ts/src/index.ts:1`;
`lint/rules/ts-kernel-pure.yml`; `bin/kernel_red_controls.sh` plants each escape and requires
`tsc` to fail). The [owner-approved layout](../decisions/owner-decision-kernel-layout-2026-10-03.md)
gives existing code clear homes; the public entry remains `src/index.ts` and generated
contracts remain `src/contracts.gen.ts`.

| Under `kernel/ts/src/` | Role |
|---|---|
| `foundation/` | canonical encoding/hash, integers, RNG, IdSource, delta composition, validation and errors; imports only its own modules and generated contracts |
| `runtime/` | `runtime/decision.ts` state and typed Rule ABI; `runtime/world.ts` routing and installed capabilities; `runtime/proposal.ts` admission, composition and adoption; `runtime/apply.ts`, `runtime/fresh.ts`, the mixed conformance invariant registry and known-answer runner |
| `content/` | `cartridge*.ts`, the artifact loader and validation stages |
| `mechanics/<capability>/rule.ts` | one pure rule per capability that owns commands; quest lifecycle, dialogue/position/scene queries and schedule behavior live beside their rule |
| `mechanics/{fact,policy,lookups,resource,reaction}.ts` | shared mechanic queries and deliveries |
| `commands/` | `commands/actions.ts` admission, `commands/invocation.ts` identify/resolve and `commands/target.ts` targeting |
| `view/` | GameView projection, action lists and the view/admission conformance check |
| `contracts.gen.ts` | generated from `protocol/` by `bin/contracts.exs`; never hand-edited |

Rules are registered in `runtime/world.ts` only as `<module>.decide`. The typed `Rule<C>`
contract (`runtime/decision.ts:192`) limits each rule to its capability's commands and events;
admission re-checks event ownership (`runtime/proposal_admit.ts:13`). The `ts-rule-*` lint rules
keep rule exports in `mechanics/<capability>/rule.ts`, ban mutation and type escapes there,
and permit only kernel helpers, never another rule. The foundation import rule enforces its
narrow dependency boundary; actual-path plants prove these guards in [CHECKS](../CHECKS.md).

The other folders describe responsibilities, with these existing dependency directions:

| Folder | Other kernel dependencies |
|---|---|
| `runtime` | foundation, content types, commands, mechanics, view and generated contracts |
| `content` | foundation, runtime definitions, fact helpers and generated contracts |
| `mechanics` | foundation, runtime, commands and generated contracts |
| `commands` | foundation, runtime, mechanics and generated contracts |
| `view` | foundation, runtime, commands, mechanics and generated contracts |

`runtime/world.ts` remains the composition root. `runtime/proposal.ts` calls quest lifecycle
`earned`, reaction delivery and the schedule rule; commands and mechanics have reciprocal
query dependencies, and action/view queries consume RPG mechanics. The conformance invariant
registry in runtime includes the view/admission check. This move preserves these couplings,
the static capability registry and pure Rule ABI; loading and executing rules stays static.

## Building mechanics by composition

A mechanic reads shared typed facts, properties, relations, containment, resources,
jobs, perception and events, then requests registered typed consequences in the normal
proposal. Cartridge NPC and item definitions supply concrete NPCs and items; its other
definitions supply places, numbers and story combinations. Capability code does not
special-case a chapter or NPC or call another mechanic's player verb; existing spec-required
dependencies remain named exceptions.
The [shared Story/Realm and replaceable-content direction](../decisions/owner-decision-story-realm-shared-mechanics-2026-10-04.md) applies at this boundary.

Reuse the smallest existing primitive that preserves the required behavior. When a real
consumer needs semantics or an invariant the vocabulary cannot express, create or extend
its smallest reusable primitive with that consumer, under the [owner clarification](../decisions/owner-decision-consumer-primitives-2026-10-04.md).
Do not weaken the mechanic, duplicate a writer or use untyped facts to evade a contract.
A primitive has a semantic contract, an owner and an invariant; it need not be a separate
package, framework, registry or public interface. Existing reserved fact-backed engine
state and documented quest/dialogue/scene hooks retain their current contracts.

The brief records the real consumer, shared reads, typed writes/consequences and writer
ownership, reused primitives, each missing invariant, what composes without extra code,
and justified named-mechanic/content exceptions with their governing clauses. Review that
record against the actual consumer: ordering and causal credit, conflict/atomic rollback,
trust-boundary validation, bounded traversal before work, shared projection/admission,
and changed-row save/reopen when state is added. Reuse unchanged proofs; add focused
controlled-input checks and red controls only for distinct plausible regressions.

The portable foundation owns generic arithmetic, identity and delta/precondition/invariant
semantics; RPG helpers interpret posture, life, skill and content. Shared foundation changes
retain the [fixture obligations](#one-kernel-one-semantic-contract).
New story capabilities stay TypeScript-only until the established server-consumption trigger.
The authority owns clock input, receipts, transactions and adoption; the presenter consumes
GameView and emits ActionInvocation. Neither is an additional gameplay writer.

Prefer a derived query where no history is needed, typed facts for durable narrative truth,
an immediate sequence for a bounded decision, a reaction for typed event consequences,
and a job/quest/scene/state machine for the required durable continuation. Add only the
actual subset; existing writer conflicts, budgets and ordering remain governed by
[protocol](protocol.md) and [mechanics](mechanics.md). The [emergence decision](../archive/decisions/owner-decision-emergence-2026-09-25.md)
and [primitive graduation rules](../archive/spec/21-composable-world-primitives.md#24-primitive-graduation-rule)
supply the historical direction, without making the whole catalog an implementation queue.

The controlled M20-B1 consumer composes five typed rat-death credits with a current-state
quest, a live/present bound NPC, incoming item custody, carrying capacity and bounded trust.
Dialogue owns incoming transfer and adjustment lowering; containment owns Put; proposal owns
acquisition quests/reactions; authority owns atomic save/receipt/adoption. No named Maud or
chest rule belongs in the kernel. See [PM adoption](../decisions/pm-decision-m20-b1-reward-storage-2026-10-04.md).

A typed write may name an entity that an earlier `entity.create` in the same proposal made.
Compose takes that entity's kind from the created identity by the rule hydrate uses
(`createdKind`, `foundation/creation.ts`), never from a mechanic's
name. An entity created later in the delta stays unknown. The Built rooms S4 consumer is a status
on a room raised in the same proposal ([mechanics](mechanics.md#built-rooms-s4-weather-and-mend)).

## One kernel, one semantic contract

The engine is TypeScript only ([owner decision](../decisions/owner-decision-one-kernel-2026-12-25.md)). Its foundation
(encoding, hash, integers, RNG, ids, composition, validation, the invariants) is held to
independent fixtures (`numeric-vectors.json`, `adverse-cases.json`, `composition.json` and the
other composition fixtures) by the tests in `kernel/ts/test/`. A foundation change adds its
hand-checked fixture rows; no second implementation catches what they miss (the Elixir rules are
made from this one).

Two things exist in both languages, because the Elixir compiler writes what the kernel loads:
canonical encoding and hash, and contract validation. Both sides answer `numeric-vectors.json`
and `invalid.json`, and the compiler and the loader are checked against each other
([cartridge.md](cartridge.md#artifact-and-loader)).

A server that runs stories runs these rules as Elixir ([below](#rules-in-elixir)). `bin/contracts.exs`
still fails on an Elixir host adapter for a `portable_capability` without a declared differential
(`:10`, `:125`).

The Node simulator splits its fresh contiguous seed range across two workers, sampling the
first seed once in the parent. It combines sequence counts, step-length buckets, outcomes
and command/cartridge coverage before applying the existing assertions. A worker failure
fails the run; invariant failures retain the simulator's reproducer and trace report.
The [acceptance envelope §3](../archive/spec/r1-acceptance-envelope.md#3-corpus-command-mix-and-sampling)
still governs the seed count, determinism and regression controls. The default demo
catalogue is the explicit `CARTRIDGES` list in `kernel/ts/test/sim.ts`, so a new fixture moves
no seed; a new entry there is a generator bump (loka-seqb). It preserves its curated
generator16 regression seeds. The [toolbox showcase](../SHOWCASE.md) runs as its own pass on
fixed seeds of its fixture, with the same per-step checks.
The active [chapter release](cartridge.md#source-layout) has a separate controlled
corpus run through the same generator and per-step invariant checks; its versioned
release pin does not silently retarget the historical demo regression corpus.
Simulator composition consumes the runtime's complete immutable world input projection.
Its independent adoption check applies composed row changes, including removal of a
retired quest's [null change](protocol.md#harvest-and-exchange-composition).

## Rules in Elixir

The online server will run the kernel's own rules as Elixir ([owner decision](../decisions/owner-decision-rules-in-elixir-2026-12-26.md)).
No server uses them yet.

- **Made, not written.** `node kernel/ts/elixir/main.ts OUT_DIR` writes a module of `Loka.Rules.Gen` for
  each file `kernel/ts/src/index.ts` reaches. Nothing in OUT_DIR is edited or committed. It reads the
  types TypeScript knows to pick each operation, and exits 1 naming the line for JavaScript it has no
  Elixir for: extend the translator, or write the rule with what it has.
- **The runtime** is `lib/loka/rules/`: JavaScript's values, key order and in-place changes. `Loka.Rules.run/2`
  calls a rule and returns plain values, or the code of the `KernelError`. Only an array or object that an
  expression just made gets a cell (`fresh.ts`). A change to any other raises, so a write the translator
  missed stops the rule instead of being lost: sort or change a copy (`[...list].sort()`).
- **Not translated** (`NATIVE` in `program.ts`): the canonical encoding and SHA-256, which the compiler
  already has in Elixir, and `cmp`.
- **The comparison.** Each shard of CI's `kernel` job records what its tests ask the rules, and
  `bin/rules_elixir.sh` asks the Elixir rules the same and fails on any difference, so a rule's own tests compare
  it. `record.ts` keeps every distinct question to the kernel's outer functions (`DOORS`), but of moves and names
  only the first 20 of each command, outcome and kinds of write in a test file. Locally:
  `TESTS="test/doors.test.ts" bin/rules_elixir.sh`.
- **Limits.** These answer otherwise than JavaScript. Two objects are one by where they are in memory, so compare
  ids: a copy with nothing changed (`{...o} === o`), two empty arrays and two equal literals count as one, and an
  object reached through two constants as two. Text sorts by code point, not UTF-16 unit. A function that
  outlives its turn of a `for (let …)` loop sees the last value. `.` in a pattern without the flag `u` takes a
  whole emoji, not half. A loop over `.entries()`, `.keys()` or `.values()`, and `.forEach`, do not reach what their
  body adds (a loop over the collection itself does). A whole number past 2^53 stays exact, and the value of `x++` on
  a fraction may be off in its last digit. A WeakMap keeps its last 32 keys,
  and an array it gives back is another one than was put in. A match read by `const { index }`, `m['index']` or a
  spread lacks its index and the last groups that took no part. A module constant nothing reads is never worked out.
  An error class made from another error class is not an instance of that one. `a.length = n` does not lengthen, and
  `Math.abs` or `Math.floor` of undefined is not NaN.

## E1 exact candidate proof policy

<a id="e1-policy-branch-evidence"></a>
E1 certification retired with the first chapter and is rebuilt with the real chapter
([E1 certification](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/e1-certification.md)).

## Mobile import rules

`lint/rules/mobile-*.yml`: only `mobile/authority/local-story` imports the kernel; shared
packages never import an authority or a feature; Story and Realm code never import each other.
One exception: the dev-only builder (`mobile/app/author/build/`) imports `kernel/ts/play/`, and only
that (lint `mobile-builder-kernel-play`), to share the author server's card and map logic rather than
fork it ([builder design](../rnd/in-game-builder-mode-2026-11-19.md#1-decisions-at-a-glance), "Where the code lives", §6.3). A
release never holds it: `panel.tsx`'s gated require and the `mobile/app/author/seam.test.ts` sentinel keep it out.
The app shell imports the local authority's session controller
(`localSession`, `mobile/app/App.tsx:16`); it implements `GameSession`
([owner rule](owner-rules.md#architecture-and-engine)).

## Hosts

- **`loka play`** (`bin/loka` → `kernel/ts/play/main.ts`): loads an artifact, takes typed or
  scripted commands, prints the GameView, writes a transcript and the game trace; `--replay`
  re-decides the trace's Commands and requires a byte-identical transcript (`:2`, `:287`).
- **The phone app** (`mobile/app/App.tsx`): opens the bundled story and its expo-sqlite
  save under the current [chapter binding](cartridge.md#current-bundled-chapter), plays through
  `localSession`, supplies separate wall (`Date.now`) and monotonic (`performance.now`) clocks, and draws
  the book UI or the save-error screen. Elapsed accounting follows
  [durable elapsed sessions](save.md#durable-elapsed-sessions); latency remains separate.
- **The local browser preview** (`mobile/app/`): Expo serves the same App, Book presenter,
  bundled chapter and local Story authority through React Native Web. Metro watches that
  source worktree; Book UI edits use Fast Refresh, while an existing game retains its
  loaded rules and cartridge until a page reload or a fresh game. The browser uses its
  own origin-scoped SQLite/OPFS save and first-run hints; it never opens or changes a
  native app save. The Web host opens SQLite asynchronously, then reads multi-row results
  through synchronous SELECT pages of at most 64 rows so growing save/receipt recovery does
  not send an entire result through the worker's fixed response buffer. Authority queries, row order
  and validation remain unchanged; the native host keeps its existing connection methods.
  A current-build game survives a page reload and a closed/reopened tab.
  The preview is for development;
  browser saves have no compatibility promise across chapter builds. The local run and
  worktree-switch procedure is in [web preview](../web-preview.md).
  The [Web recovery evidence](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/evidence/2026-10-05-web-sqlite-stream/README.md)
  records cold-open verification and the remaining transport limits.
- **The simulator** (`kernel/ts/test/sim.ts`): seeded random command sequences against the
  demo cartridges, every registered invariant checked per step, failures shrunk to a minimal
  case (`:167`); the regression seeds plus fresh sequences (10,000 in CI, 500 locally) run in every `npm test`
  (`kernel/ts/test/sim.test.ts:30`).
- **Fault simulation** (`mobile/authority/local-story/faults.test.ts`): the simulator's
  sequences through the local authority on real SQLite with real faults (SQLITE_FULL, a failed
  COMMIT, SIGKILL just before or after COMMIT; `:4`).

## Book presenter

The phone book consumes the host-neutral [GameSession](../decisions/owner-decision-presenter-split-2026-10-02.md)
boundary and [GameView](protocol.md#gameview); it sends only the actions offered by that
view, retaining its drawn action/context under [Book live action freshness](book-ui.md#live-action-freshness). Cartridge text supplies
resource-band phrases (`band.<key>`), journal text, chapter titles and scene lines; projected
resource tones map to the paper palette without presenter thresholds.

Views, controls, history, return destinations and modal priority are specified once in
[Book UI](book-ui.md).

## Observability

One record format `loka-obs-v1` with a registered event name and store
(`protocol/observation.schema.json`, `protocol/event_registry.json`: `trace.run`,
`trace.command`, `content.diagnostic`, `simulation.invariant_failed`, `target.unresolved`,
`evaluation.budget_exceeded`, `evaluation.delivery_dropped`, `kernel.decision_latency`, `agent.work`). Producers: `loka play`
and the simulator (`kernel/ts/play/obs.ts`, player words redacted, `:60`), the local authority
(the save's `trace` and `observation` tables, [save.md](save.md#the-game-trace)), and the PM's
`docs/dev-evidence.jsonl` (one `agent.work` line per role per PR; checked in
`test/loka/core/registries_test.exs` "docs/dev-evidence.jsonl holds only unique canonical
agent.work records"). Observation is never authority: a trace or observation write failure
never changes a decision, a commit or a retry (`mobile/authority/local-story/trace.ts:59`).

## Checks and CI

Every check, its planted violation and the CI workflows: [CHECKS.md](../CHECKS.md).
During the [mobile verification pause](../decisions/owner-decision-web-first-mobile-pause-2026-10-05.md),
automated gates cover the Elixir compiler and the TypeScript kernel, including the Node game simulator,
and documentation. Native builds, Hermes mobile bundles and mobile source checks are deferred.
Hosted CI on every pushed head is the gate ([two-lane CI](../decisions/owner-decision-two-lane-ci-2026-10-09.md));
`bin/check_all.sh` mirrors it for an occasional full local run.

## Elapsed session driver

The local authority/session owns elapsed accounting and one retained player reservation
([save](save.md#durable-elapsed-sessions)). Its shared session notifications follow the
[Book boundary](book-ui.md#shared-elapsed-statuscompletion-boundary). The renderer receives no
World, SQLite handle or elapsed entry.

The App owns one AppState listener and one `setTimeout` chain per current Game, registered
before the font-loading return. Active entry requests resume; catching-up debt yields to the
next host turn, and ready active sampling uses a 250ms host responsiveness cadence; a tick that
only moves the clock [extends the newest receipt](save.md#durable-elapsed-sessions). The first
inactive transition cancels wakeups and requests pause once, without unbounded draining.
There is no background-execution promise: resume accounts absence from the durable wall anchor.
Cleanup and Game/session identity invalidate old callbacks; the authority additionally checks
the durable run. Fast Refresh cleans the previous global chain before installing its owner.

The AppState listener requests one synchronous resume pulse on active entry, before another
player press can arrive, then schedules the single chain. The private driver obligation follows
[durable reservation accounting](save.md#durable-elapsed-sessions): a retained player or clock
candidate can consume the pulse without consuming resume. Existing active/reservation entry
captures the remaining wall evidence only after receipt/freshness preflight and prerequisite
settlement. A press never performs a pre-pulse plus invoke. Catching-up debt yields to the next
host turn. Unknown-save, fault, error or replacement stops wakeups. Active re-entry and Game
replacement are retry entries; a confirmed user retry or matched terminal completion may
re-arm the same chain. A healthy confirmed catching_up retry also re-arms to finish retained
debt. Conflict, invalid, stale or fault replies alone never certify recovery. The same Shell
callback cancels already queued wakeups on observed blocked status; it schedules recovery on
a host turn, never recursively pulses from a completion or creates a Book-owned chain.

The consumer composes with confirmed subscriptions, fixed input horizons, ordered schedule
recurrence and changed-row saves. [B2 policy](../decisions/pm-decision-m1-b2-lifecycle-2026-10-04.md)
records bounded parallel authoring and the separate controlled native proof requirement.

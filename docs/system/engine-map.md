# The engine on one page

A first read before engine work: where a thing lives, and what a press and a tick go through. The rules themselves are in
[architecture](architecture.md), [protocol](protocol.md), [mechanics](mechanics.md) and [save](save.md); this page only points.

```
author's JSON ── mix loka.compile ──▶ cartridge artifact {canonical, sha256}
  lib/loka/content/ (Elixir, all the checking)      protocol/*.schema.json (the contract)
                                                    bin/contracts.exs ──▶ kernel/ts/src/contracts.gen.ts

kernel/ts/src/            pure: no I/O, clock or randomness of its own, no npm package
  foundation/             canonical JSON and hash, rng, ids, validation, and compose.ts: where a delta op becomes a row
  runtime/decision.ts     State, World, the Rule type, bodyOf and actorOf; everyone imports it
  mechanics/<capability>/rule.ts    decide(world, command, mint) → ops and events; it only reads
  mechanics/<capability>/shared.ts  queries that other mechanics and the view may call
  commands/               actions.ts: what the actor may do now; invocation.ts: a button → a Command
  runtime/world.ts        step(): a Command to its rule; the RULES registry and kernel_api
  runtime/proposal.ts     the composer: the rule's ops, then reactions until quiet, due jobs, closing lines
  runtime/proposal_adopt.ts   the last budget check, then a new World; the old one is never written into
  view/                   gameView(world): all the Book draws, from the queries the rules use

mobile/authority/local-story/   the host: the only code that touches SQLite or a clock
  session.ts    openGame(): the game a screen holds
  invocation.ts one press            elapsed.ts   real time to game time (ClockDriver)
  delivery.ts   one tick             commit.ts    one transaction
  save.ts       commit, adopt, reply store.ts     the tables, and loading
  *-save.ts                          a loaded save's rows checked, no receipt read
  *-receipt*.ts                      the last shown answer read back from its receipt
  trace.ts      a derived copy of each command and decision
```

## The path of a press

`invocation.ts` `invoke`: look the receipt up (a press sent twice gets its first answer) → bring the clock up to now →
`commands/invocation.ts` turns the button into a Command → `world.ts` `step` calls its rule → `proposal.ts` composes →
`save.ts` commits the changed rows and the receipt in one transaction, then adopts the new World, then replies.

## The path of a tick

`elapsed.ts` `ClockDriver` stops at each time a job is due → `delivery.ts` `elapsed` → `world.ts` `stepElapsed` → the same
composer → the same save. A tick that faults is met again by the next one, for good, so each due job has its own budget
(`proposal_spent.ts`), and a rule whose answer passes one, or faults, is taken back alone and noted (`proposal_spared.ts`)
([Budgets](protocol.md#budgets)).

## Adding things

**A state change:** a rule returns ops. Use one of `protocol/delta.schema.json`, or add it there and in `foundation/compose*.ts`.
**An available action:** the view and the rule ask the same function, else a button is offered and refused.
**A mechanic:** `mechanics/<capability>/rule.ts`, registered in `world.ts`; first read
[composition](architecture.md#building-mechanics-by-composition).
**An event:** its schema and `protocol/event_registry.json`, then `bin/regen.sh`.

**A field an author writes** touches, in this order:

1. `protocol/`: what the compiler emits and the kernel reads
2. the compiler module in `lib/loka/content/`, its source contract and its explanation
3. the rule; `kernel_api` in `world.ts`, and the same number in `mobile/app/stories/live/*.sql`
4. the host's check of that mechanic's saved rows, if it has one
5. Build: the field's plain name and form; `kernel/ts/play/` where it is told to the author
6. `mechanics.md`, `cartridge.md`; then `bin/regen.sh` writes every generated file (`contracts.gen.ts`, `schemas/source/`)

## Names that mislead

- `foundation/compose_<mechanic>.ts` are rules of one mechanic's ops. They live there because of who may import whom.
- `kernel/ts/play/` is not the game's play code: it is `bin/loka play` and the author's tools, on Node.
- `runtime/invariants*.ts` check a world in tests and conformance; a press does not run them.
- `lib/loka/{store,platform,runtime,builder}.ex` hold no code yet.

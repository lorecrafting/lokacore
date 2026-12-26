# Contract lessons

Hard-won lessons for `protocol/` schemas, fixtures and canonical encoding (R3). What each
file covers: [the protocol map](../../protocol/README.md).

- Every `required` entry and every bound (`minItems`, `maximum`, `pattern`, `const`, ...)
  needs a fixture that fails when it is removed. A scripted sweep that drops one entry or
  bound at a time and reruns the fixtures found survivors in three R3 PRs (6a, 3, 4b); run
  it on every new or changed schema before handoff. Expected errors come from the schema
  text or a separate oracle, never from the validator.
- Elixir maps with 32 keys or fewer iterate in sorted key order, so a key-order test with
  fewer keys passes even when the encoder never sorts. Use more than 32 keys.
- Elixir's type checker rejects a wrong id tag only where inference reaches a literal tag
  pattern; an `@spec` alone, `Enum`/`Map` pipelines, decoded JSON and runtime-chosen unions
  are unchecked (`test/loka/core/nominal_ids_test.exs` records which shapes warn). Build
  ids with the `Loka.Core.Contracts` constructors at the boundary and match the tag
  explicitly (`{:character_id, id}`) in every domain function head.
- Rules take the actor from the command (`payload.actor_id`), never from `world.character`;
  only the admission boundary and hosts should name the player. An actor's body comes from
  `bodyOf(world, actor)` in `kernel/ts/src/runtime/decision.ts`, the one place that still assumes one
  body per world; `event()` takes the actor from the command. Before admission accepts a
  second actor, `bodyOf` must change, as must `give` accepting only an NPC as recipient
  (`mechanics/containment/rule.ts`) and the invariant `player_in_one_room`, which checks the one body. A rule that assumes "the actor is the player" blocks puppeting and NPC-issued
  commands
  ([owner decision](../archive/decisions/owner-decision-puppeting-2026-09-25.md)).
- Cartridge source accepts a short reference (a Key) at every DefinitionRef, but only the
  fields `Loka.Content.Resolve.expand/2` lists, and `Loka.Content.Construction.expand/2` for a
  room's `site.structures`, get expanded. A new source reference field
  needs an entry there and a short-ref test; otherwise the compiler emits an artifact the
  loader rejects
  ([owner decision](../archive/decisions/owner-decision-short-refs-2026-09-25.md)).
- A command reaches its rule only if an action of the actor's ActionSet resolves to it and
  accepts its target and input (`refusal` in `kernel/ts/src/commands/actions.ts`; an engine verb's rule
  is its own contract): a new player verb needs its entry in `VERBS` (`kernel/ts/src/commands/verbs.ts`), or `step` rejects
  it `unsupported_capability`. A cartridge action that overrides an engine verb narrows that
  verb to exactly its own spec: overriding `look` with a no-target spec also disables examine.
  A rule that emits events after a `fact.assign` leaves that assign's causal position free; the
  host puts its `fact_changed` there (`factChanged` in `kernel/ts/src/mechanics/fact.ts`).
- A check kept in two copies (the compiler's and the kernel's contract validation) needs a red
  control in each copy's own suite. Comparing the two on accepted inputs misses it: a fuel-guard bypass
  in one copy survived all 159 core tests (B4-S1)
  ([B4 save review](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/reviews/2026-10-05-b4-light-save-second-review.md)).
- A new cartridge definition map (keyed `id@version:kind/key`) joins `DEFINITION_MAPS` in
  `kernel/ts/src/content/cartridge.ts`, or its key mismatches load; `cartridge.test.ts` fails on a
  missing one whose schema `propertyNames` pattern is that ref, so give a new map that pattern (emotes
  and populations, loka-e69q).

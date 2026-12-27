# Owner decision: the online server runs the TypeScript rules as Elixir — 2026-12-26

Written 2026-12-26 in Claude Code, from the owner's messages of 2026-12-25 and 2026-12-26.

Owner (paraphrased): the online game's server is written in Elixir, for its safety and crash
isolation, and without Node packages on it, which are bloated and open to supply-chain attacks. The
owner agreed to the whole plan and all its recommendations, once the unused Elixir copy was deleted
([one engine](owner-decision-one-kernel-2026-12-25.md)).

## Effect

1. **The rules are still written once, in TypeScript.** `kernel/ts/elixir` writes them as Elixir modules.
   Nobody edits those, and they are not committed: they are made from the source each time. This
   replaces item 4 of [one engine](owner-decision-one-kernel-2026-12-25.md): the engine is not written again by
   hand.
2. **Both versions are compared on every change.** CI records what the kernel's tests ask the rules and
   asks the Elixir rules the same ([architecture.md](../system/architecture.md#rules-in-elixir)).
3. **What exists only online** (sign-in, trading posts, chat) is written in Elixir, not in the kernel.
4. **Node stays a build tool.** Neither Node nor an npm package runs on the server.
5. **One rule set for one player and for several.** The rules learn to handle several players; a story
   for one runs the same rules.
6. **Order of work:** the translator and its comparison; speed, with the very long wait; rules for several
   players; the server, first for a private party with no strangers and no chat; shared places; scale.
   The prologue's blockers come first: online work takes about 40% of the time. No server is rented yet.
7. **Stop after speed** if the two versions disagree in a way that cannot be fixed, or if a page takes
   more than twice as long in Elixir as in TypeScript.

This is the route that [ADR-074](../archive/decisions/adr-074-ts-first-proposal.md) §5 left to the owner. The check in
`bin/contracts.exs` that an Elixir host adapter declares a differential stays.

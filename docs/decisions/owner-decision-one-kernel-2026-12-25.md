# Owner decision: one engine, in TypeScript — 2026-12-25

Written 2026-12-25 in Claude Code (PM), from the owner's messages of that day (Beads `loka-yljkh`).

Owner (paraphrased): yes, delete the Elixir copy of the engine that nothing uses, knowing that the
comparison between the two copies goes with it, and that a server running stories would need it
written again.

## Effect

1. **One engine.** The foundation (integers, RNG, ids, delta composition, invariants) and every story
   rule exist only in TypeScript (`kernel/ts`), the engine that the app and the authoring tools run.
2. **The compiler stays in Elixir**, with its canonical encoding, hash and contract validation
   (`lib/loka/core/canonical.ex`, `contracts.ex`, `contracts/schema.ex`). Every cartridge compiles to
   the same bytes as before.
3. **The comparison goes.** The seeded comparison of the two copies is deleted. The conformance fixtures
   and the TypeScript tests hold the foundation; what only an Elixir test caught was first
   added to them.
4. **A server that runs stories** needs the engine written again, the foundation included. The trigger
   and the choice of route in ADR-074 §5 stay, and so does the check in `bin/contracts.exs` that an Elixir
   host adapter declares a differential. Git keeps the old copy (last present at `7ae3dceba`).

This amends [ADR-071](../archive/decisions/adr-071-072-proposal.md) (candidate C's Elixir half is not kept
ready) and [ADR-074](../archive/decisions/adr-074-ts-first-proposal.md) §3 (the foundation no longer stays in
both kernels).

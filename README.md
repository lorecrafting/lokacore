# Loka v3

Offline-first story engine: TypeScript kernel on Hermes (React Native), cartridge compiler in Elixir.

This repository starts at R2. History, the R1 spike and its evidence: [lorecrafting/lokacore-v2-legacy](https://github.com/lorecrafting/lokacore-v2-legacy) (archived, commit `997a7a8`).

Agents: start with [AGENTS.md](AGENTS.md).

## Where things are

- [docs/ROADMAP.md](docs/ROADMAP.md): pointers; live status is in Beads and GitHub.
- [docs/system/](docs/system/README.md): what the code does now, checked against the code and tests (the source of truth with `protocol/` and the fixtures); [owner decisions](docs/decisions/README.md).
- [Builder's guide](docs/BUILDERS-GUIDE.md): today's cartridge authoring workflow, examples and installed limits.
- [docs/spec/](docs/spec/README.md): frozen fixtures, release scope, the import record. [docs/archive/](docs/archive/README.md): the cited specification packet and in-force older decisions.
- [docs/WORKFLOW.md](docs/WORKFLOW.md): how a slice is built and reviewed; [review records](docs/reviews/README.md).
- [protocol/](protocol/README.md): the frozen contracts the compiler and the kernel validate against.
- `lib/`: the Elixir application (the cartridge compiler; `lib/loka/core` is its canonical encoding and contract validation); `test/`.
- `kernel/ts/`: the TypeScript kernel.
- `mobile/`: the Expo app (`app/`), authorities, features and shared packages.
- `bin/`: checks and generators; `bin/check_all.sh` runs them all.
- [docs/design/](docs/design/README.md): design rulings, audits and the Book mocks (informative).
- [docs/rnd/](docs/rnd/README.md): R&D studies for future directions (informative).

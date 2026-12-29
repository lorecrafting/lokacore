# Code search

Detail for [AGENTS.md, Searching code](../../AGENTS.md#working-rules).

## TypeScript

Call sites: `ast-grep --lang tsx -p 'name($$$A)'` (`sgconfig.yml` parses `.ts` as `tsx`, so `--lang typescript` finds nothing).
A symbol by name: plain text search, `git grep -w`. The `LSP` plugin is off here: in five weeks no agent called it (2026-12-29).

## Generated answers

`bin/regen.sh` rewrites these from their inputs, and the pre-push check and CI fail on a stale one, so they
match the checked-out tree. Query the large ones (`system-graph.gen.json` is about 580 KB) with `jq` (JSON)
or text search plus a heading range (Markdown); never read them whole.

| File | Answers |
|---|---|
| [system-graph.gen.json](../system-graph.gen.json) | `capabilities`: each capability's commands, events, definitions, policies and residency. `nodes`: every protocol type with its file and line. `edges`: which type refers to which. `files`, `layers`, `saveTables`. |
| [contracts.gen.md](../contracts.gen.md) | The protocol contracts, from `protocol/`. |
| [features.gen.md](../features.gen.md) | Whether each capability is implemented, and where. |
| [TOOLBOX.gen.md](../TOOLBOX.gen.md), [toolbox.gen.json](../toolbox.gen.json) | The builder's toolbox, before requesting a mechanic; the JSON has each row's `id`, `section`, `state`, `status` and `depends`. |
| [checks.gen.json](../checks.gen.json) | Each named check and its rule. |
| [residency.gen.json](../residency.gen.json) | Which capabilities sit in which residency class. |
| [state-sections.gen.json](../state-sections.gen.json) | The state sections each kind and op touches. |
| [source kinds](../reference/source-kinds.gen.md), [vocabulary](../reference/vocabulary.gen.md) | Authoring source kinds and steps, from `schemas/source/`. |

Examples:

```sh
jq '.capabilities[] | select(.commands | index("unlock")) | .id' docs/system-graph.gen.json
jq '.nodes[] | select(.name == "AccountId") | {file, line}' docs/system-graph.gen.json
jq '[.edges[] | select(.to == "AccountId") | .from] | unique' docs/system-graph.gen.json
```

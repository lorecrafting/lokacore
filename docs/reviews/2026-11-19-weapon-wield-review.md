# Review: a weapon under test answers for every target (loka-wfrgk.42.2, PR #759)

Written 2026-11-19 21:12 UTC in the Pi harness by deploy/deepseek-ai/deepseek-v4.1-flash-1017.
- Branch `weapon-wield-branch`, head `2c7c0682296ad2e1735335193a6c851e82a3dd89`, base
  `fab594e3e1267f26d8b7d441d7fff7b77a16812e`. 10 files, +296/−58.
- Governing: [design §4.2](../rnd/gui-editor-design-2026-11-04.md) (`weapon` → Combat numbers block
  "numbers beside the fight matrix"), [cartridge.md:823-831](../system/cartridge.md) "A weapon under
  test", [cartridge.md:778-830](../system/cartridge.md) "Fight matrix and encounter rating",
  `kernel/ts/src/mechanics/skills.ts:34`, `kernel/ts/src/mechanics/combat/round_attack.ts:219-229`,
  `kernel/ts/src/runtime/fresh.ts:81,292-297`.
- CI at this head: `graph-diff` success (44603678531), `ci` success (44603662836),
  `book-e2e` success (44603662923), branch `weapon-wield-branch`. Not waited on.
- `/code-review` result is in the PR body (self-review section present). `bin/mutate_diff.sh` not
  run; five targeted mutants below, plus two rewrite probes.

## Must be true (written before reading the diff)

1. The item card's Combat block, on an item carrying `weapon`, gets fight rows for **that item**, and
   the rows change when the weapon changes the player's odds — i.e. the weapon really is the one in
   hand for every fight, not a matrix axis labelled by it.
2. The route that carries the item key actually answers with the key it was given (panel → watcher).
3. Wielding cannot conjure a skill the player could not otherwise have: the override is an override
   of the *fight's* state, and either it honours `prerequisite`/`qualification`, or the spec states
   that it deliberately does not (a balance tool's premise, stated as such).
4. A key naming no weapon, or nothing, leaves the bare report byte-identical (the card must never
   forge a weapon).
5. The move into the slot does not lose the fight's other container writes (the foe's room, §the
   developer-reported bug).
6. Expected values in the tests are hand-derived, not read back from the code under test.

## Findings

### Blocker 1: `GET /fights?wield=<key>` 404s — the card's rows never arrive

`kernel/ts/play/live.ts:225`. `column()` matches `request.url === '/fights'` by **exact equality**,
then parses `searchParams.get('wield')` off that same URL. Any query string makes the comparison
false, so the request falls through `column` to `live.ts:269`'s `404`. Probed against a real compiled
artifact and a live `serve()`:

```
/fights                        -> 200 {"hash":"b0b02c7b…"
/fights?wield=broadsword       -> 404
/numbers                       -> 200 {"hash":"b0b02c7b…"
```

So `tools/author-panel/src/edit/blocks/Combat.tsx:70` (`<Fights who={key} wield={key} />`) asks
`/__author/fights?wield=<key>` (`author.ts:89`), Vite rewrites `/__author` away, and the watcher
answers 404. `author.ts:90` then throws `Error('')` on the empty body, and the block paints an empty
red paragraph. **The slice's entire user-visible half is dead on the shipped path**: the item card
shows nothing where design §4.2 asks for the weapon's rows. The bare NPC path works only because it
uses `report('fights')` with no query.

Why the tests missed it: `editor_routes.test.ts` reads route literals out of the source by syntax
(`pathOf` strips `?...`), so it asserts `GET /fights` *has* a caller and cannot see that the caller's
URL can never match. `live.test.ts:297` fetches `/fights` with no query only. No test issues
`/fights?wield=`.

Fix (verified in this worktree): match the path, then read the query —

```ts
if (request.url?.split('?')[0] === '/fights')
```

That keeps `editor_routes.test.ts` green (2/2, checked) and turns the probe into
`/fights?wield=broadsword -> 200`. The `?.startsWith('/fights')` shape also works but would admit
`/fightsfoo`.

### Should-fix 2: the acquisition override can grant a skill the player is locked out of

`kernel/ts/play/wield.ts:23-29`. The override writes `skill_<key> = true` at player scope directly
into `state.facts`, with no read of the skill's `prerequisite` (`skills.ts:44-49`, `learnable`) or
`qualification` (`skills.ts:31-34`, `status().qualified`). `documented at cartridge.md:828-830` as
deliberate for `usable`, but the doc says only *that* the fact is written, not that a locked skill is
written anyway. Answering brief question 2 directly: the mechanism is **correct and minimal for the
`usable` half** (a weapon with `acquired` true and `qualified` false falls back to
`player_attack` at `round_attack.ts:229`, so without the fact the sword does nothing — verified: M2
below fails), but it is **not** minimal *or* safe as written for a gated skill. Two distinct gates
are collapsed:

- `prerequisite` (hs-11): the player genuinely may not learn this skill. `skill.acquire` refuses
  while it fails; `wield.ts` does not consult it at all. A weapon whose skill sits behind a
  `fact_compare`/`policy` therefore shows the player odds they can never have, with no note.
- `qualification`: a balance premise, arguably fine to assume — but the same argument applies to
  `prerequisite`, and the slice silently assumes one and not the other.

There is no cartridge in the tree today with a gated weapon skill, so this is not currently
misleading any author; it is the first gated weapon that will be. Minimum: state in
`cartridge.md:823-831` that the override ignores `prerequisite` and `qualification` (a "what if I
were trained" tool), and rename the block's claim from "what does this weapon do to my odds" to that.
Better, and one line of code: skip the wielding when `learnable`/`concealed` says the player may not
learn it, so a locked weapon shows the bare report — which is honest, since the player cannot wield
it. Either way the doc sentence must not read as though the override is free of gates.

### Should-fix 3: `--wield` with no value is accepted, and the usage line claims otherwise

`kernel/ts/play/fight.ts:265`. `rest[rest.indexOf('--wield') + 1]` is `undefined` when `--wield` is
the last argument, which flows into `fights({wield: undefined})` and silently prints the bare report
with **exit 0**. `--seeds` with no value exits 2 with the usage line. Probed:

```
--wield        (no value) -> exit 0, full bare report
--seeds        (no value) -> exit 2, usage
```

Worse, `--wield` at the end is a plausible typo for a shell-escaped key, and the answer (the bare
report) is indistinguishable from "this weapon changes nothing" — exactly the ambiguity
`cartridge.md:827-828` promises cannot happen ("a key naming no weapon, or no item, changes
nothing, so the bare report is the answer"). Fix: include `--wield`'s value in the one validation
the CLI already has, e.g. reject when `rest.includes('--wield') && rest.at(-1) === '--wield'`, exit
2 with the same usage line.

### Nit 4: two `SECONDS = 90` literals, one of them now dead

`kernel/ts/play/live.ts:188` keeps `const SECONDS = 90` after `numbers()` moved to `reports.ts`;
the only remaining reader is `reports.ts:13`, which re-declares the same value with the comment
"matches live.ts's". `live.ts`'s copy now has no reader (`grep -c SECONDS kernel/ts/play/live.ts`
= 1, the declaration). Two constants kept in sync by a comment is the duplication `AGENTS.md`
"Each fact lives in one place" forbids. Fix: export `SECONDS` from `live.ts` (it is already the
module `reports.ts` imports `limited` from) or move both to `reports.ts` and have `live.ts` import
it — either way, one literal.

### Nit 5: the import direction `live.ts ⇄ reports.ts` is a module cycle

`kernel/ts/play/reports.ts:8` imports `limited` from `./live.ts`; `live.ts:24` imports `numbers`
from `./reports.ts`. ESM tolerates it here because both uses are inside function bodies, but it is
a cycle, and `docs/CHECKS.md` names zero cycles as a gate for the Elixir graph — there is no
equivalent check for TS, so nothing will catch the day one of these becomes a top-level use. The
extraction the size guard forced (`fight.ts` 282, `live.ts` 289, both under 300) did not need to be
mutual: `limited` is a child-process runner with no dependency on `live.ts`'s routes, so it belongs
in `reports.ts` (or a third file), with `live.ts` importing from there. One direction, no cycle.

### Nit 6 (question): the doc's column says "beside the item", the card draws every target

`docs/system/cartridge.md:824-825` says the report answers "what does this weapon do to my odds"
and cites "§4.2's Combat numbers block, beside the item". The card (`Combat.tsx:66-70`) renders
**every** target in the world, unfiltered — goblins, wolves, bandits, in world order. Design §4.2
asks for "numbers beside the fight matrix, so a change is read against the sampler"; a list of
every target is a reading of that, and the PM's design call (brief 1) is defensible on cost — but
the block gives the author no way to pick the target they are balancing against, and on the showcase
that is ~10 rows re-run per click at 90 s. Not a defect against the spec (the spec does not say
"one target"), so a question, not a finding: should the item card filter to the targets whose
`intended_level` sits near the item's, or offer a target picker? If the answer is "no", the doc
sentence should stop implying a single comparison.

## The brief's five questions

1. **Run option vs matrix axis.** The run option is the right *shape* — a build-per-weapon would
   multiply 84 cells per weapon, and §4.2 asks for the weapon's effect, not a new axis. But the
   reading is only right if the card can actually run it, which blocker 1 says it cannot. Approve
   the shape, reject the wiring.
2. **The acquisition override.** Correct for `usable`, minimal for that purpose (M2 proves the
   weapon is inert without it), but it bypasses `prerequisite`/`qualification` without saying so —
   should-fix 2. It does **not** bypass a level requirement, because no level requirement exists:
   `intended_level` is documented "for balancing only… does not change play"
   (`protocol/entity.schema.json` `ItemDefinition`), and nothing in `round_attack.ts` reads it.
3. **The three claimed breaks.** All three reproduce, each failing alone, on `node --test
   kernel/ts/test/fight.test.ts` (9 tests, 7 pass 2 fail in every mutant):
   | Mutant | Result |
   |---|---|
   | M1 `wield: undefined` in the matrix (bar-flag ignored end to end) | red: `a wielded weapon replaces the base attack`, `the CLI: …` |
   | M2 `facts: w.state.facts` (skill left unacquired) | red: same two |
   | M3 `cartridge.items?.[itemKey]` (bare-key lookup, the reported bug class) | red: same two |
   | M4 `entityIds[itemKey]` (ref not resolved to its entity) | red: same two |
   | M5 weapon move onto `w.state.containers` (the reported `containers` bug class) | red: same two |
   So the claim holds, and M3/M5 confirm both self-reported bug classes are genuinely pinned.
   What no mutant covers is blocker 1 — the route — because no test exercises the query.
4. **The two self-reported bug classes, remaining instances.** M3 and M4 both fail, so the
   full-ref/bare-key class is fixed in `wield.ts`. I reread the final code for both classes and
   found none left in `wield.ts`, `fight.ts`, `reports.ts`, `author.ts`, `Combat.tsx`: the only
   other ref-keyed map touched is `w.slots[item.slot]` (a `SlotKey`, not a ref) and `w.entityIds[ref]`
   (the full ref, correct). The one place the class survives in a *different* form is `author.ts:89`
   — not a key mismatch but a URL that cannot match (blocker 1), which is the same "looked up under
   a name the lookup does not use" mistake one level up the stack.
5. **Files.** Judged above; test 3 (the difficulty) — `fight.test.ts` hand-derives `rounds`/`hp_left`
   from the clone's own numbers (X: hp 2, damage 1, player sure 1 → round 2; sword sure 2 → round 1),
   which is a real derived expectation, not a change detector. The `armed` fixture duplicates the
   `encounter_sampler` sword shape deliberately (its own `skills/swords.json` with neither
   `prerequisite` nor `qualification`) — which is also why no test can catch should-fix 2.

## Over-engineering / simplicity

`wield.ts` (30 lines) and `reports.ts` (38) were extracted only to satisfy the 300-line guard; both
are small and single-purpose, so that is acceptable. `author.ts:87-93` duplicates `report()`'s
fetch/`!r.ok`/`json` shape inline instead of passing a query through `report`; the clean one-liner is
`report(\`fights?wield=${encodeURIComponent(wield)}\`)` — I tried it, `tsc` is clean, and only
`editor_routes.test.ts` objects, because that scanner reads a bare `report('fights')` literal and
would then see `fights?…` — i.e. the test's own limitation, not a real caller gap. Not worth a
finding while blocker 1 stands; fold it into blocker 1's fix if the fix touches this line.

## Verdict

CHANGES REQUIRED — blocker 1 (the card's route 404s; the feature does not work from the UI), then
should-fix 2 (gated skills) and should-fix 3 (`--wield` with no value). The engine mechanism itself
is right and its three claimed breaks are real.

---

# Fix round 1 (RECHECK)

Written 2026-11-19 21:24 UTC in the Pi harness by deploy/deepseek-ai/deepseek-v4.1-flash-1017.
- Fix commit `31624b50532dc37a2dee04868e9096856a45628c` (parent `2c7c06822`, the head above);
  6 files, +54/−29. Only that commit, the code it touched and direct callers rechecked.
- CI at the fix head: `graph-diff` success (44615628584); `book-e2e` success (44615617525); `ci`
  **cancelled** (44615617331) — not green, not waited on.
- Scratch worktree at the fix head, removed; probes were scratch-only and never committed.

## Dispositions

| # | Claim | Verified |
|---|---|---|
| 1 blocker | `live.ts:207` now `request.url?.split('?')[0] === '/fights'` | **FIXED**, mutant red |
| 2 should-fix | gated skill: gate removed as dead code | **PARTLY RIGHT** — qualification dead, prerequisite not |
| 3 should-fix | `--wield` with no value exits 2 (`fight.ts:269-272`) | **FIXED**, but untested |
| 4 nit | dead `SECONDS` gone from `live.ts` | **FIXED** |
| 5 nit | `limited` moved to `reports.ts`; `live.ts` imports and re-exports | **FIXED**, one direction |
| 6 question | `cartridge.md:829-834` says every target; acquisition only | **FIXED** |

### 1 — blocker, fixed, and the mutant is real

M1 `split('?')[0] === '/fights'` → `=== '/fights'`, `node --test test/live.test.ts`: **1 fail,
7 pass**, failing alone at `live.test.ts:303` with `404 !== 200`. The claim reproduces exactly.
`editor_routes.test.ts` stays 2/2. `GET /fights?wield=` on a real artifact answers 200 with the bare
report. The card's path (`Combat.tsx:70` → `author.ts:89`) is now live.

Note, not a finding: the new assertion cannot see the query's *value* — M2, `wield` forced to
`undefined` at `live.ts:212`, leaves all 8 `live.test.ts` tests **green**. The fixture has no items,
so the bare report is the only answer either way. The route is pinned; the handoff is not. A fixture
with one wieldable item would pin both. Deferred: the route was the blocker and a wielding fixture
is `fight.test.ts`'s job, which it already does (`a wielded weapon replaces the base attack`).

### 2 — should-fix, half right: the gate is dead for `qualification`, and NOT for `prerequisite`

The disposition argues one gate covers both. It does not, and I measured the difference on the
fix head with two compiled probes on `encounter_sampler` (sword: `slot: wield`, sure 2, in the
player's own room; `fights(c, {seeds: 3, rounds: 30})` bare vs `{wield: 'broadsword'}`):

| Gate on `skills/swords.json` | bare vs armed |
|---|---|
| none | **differs** (weapon in hand, as intended) |
| `qualification: stat_compare might at_least 10` (unreachable: `might` starts 0, level 2 gives 1) | **identical** — gate dead, developer right |
| `prerequisite: fact_compare never_set equals true` | **differs** — rounds `{min:3,median:3,max:3}` → `{min:2,median:2,max:2}` |

So `round_attack.ts:220` (`usable = acquired && qualified`) catches `qualified` and nothing else;
`prerequisite` is never read there. `wielded` writes `skill_<key> = true` at player scope
(`wield.ts:28-35`) and `membership` (`skill_level.ts:29-34`) reads that fact and nothing else, so a
weapon behind an unmet `prerequisite` — the hs-11 case `skill.acquire` refuses
(`skills.ts:57-63`) — is handed to the player by the balance tool and fights with its full attack.
That is the failure scenario from should-fix 2, unfixed under a comment that says no gate is needed.

- **Question 2(a) answered:** the gate is genuinely redundant *for `qualification` only*. There
  **is** a path where the unacquired-but-unqualified skill still wins: `prerequisite`, measured above.
- **Question 2(b) — deleting the test was right in form, wrong in scope.** The developer's
  `qualification` test could only have been a change detector, and deleting it is correct
  ([AGENTS.md](../../AGENTS.md) "Writing tests"). But the break is nameable one gate over: a
  `prerequisite` fixture in the `armed` pattern asserts the sword does **not** appear in the
  report, which fails the moment `wielded` writes the fact anyway. `wield.ts:23-26`'s comment
  ("combat re-reads `usable` itself... Do not add a qualification gate here") is true of
  `qualification` and false of `prerequisite`, and will talk the next author out of the fix.

Fix, smallest and in the file the fix already edits — refuse the wielding when the skill is not
`learnable` for the character, so a locked weapon shows the bare report: pass
`learnable(w, w.character, skill, { n: 0 })` as a further guard on `wield.ts:27`. `learnable`
(`skills.ts:52-56`) already returns
`membership === false && (!prerequisite || holds(...))` — false exactly when a `prerequisite`
blocks learning. It needs a `Steps` context; `{ n: 0 }` is what `fight.ts` supplies elsewhere
(`holds`'s default). A `prerequisite` inside a `policy`-scoped fact therefore reads at n = 0, which
is the honest answer for a "before the fight" question. `wield.ts` would then import
`learnable` from `../src/mechanics/skills.ts` beside the `acquisition` it already imports.

**Measured, not proposed.** I applied exactly that guard in the scratch worktree: the `prerequisite`
and `qualification` probes both become IDENTICAL to bare (refused), an ungated sword still DIFFERS
(the weapon is wielded), `tsc -p play` is clean, and `fight.test.ts` stays 9/9. One import, one
line, three directions checked.

Severity: **should-fix**, not blocker — no cartridge in the tree today has a weapon skill with a
`prerequisite` (only `craft_sampler`'s `joinery`/`carving`/`carpentry` carry one, and no weapon
uses them), so nothing is misleading an author yet; the first gated weapon will be.

### 3 — should-fix, fixed, and the fix has no test

`fight.ts:269-272` refuses `--wield` with no value or with whitespace, exit 2. Probed directly at
the fix head: `--wield` alone → exit 2, `--wield ''` → exit 2, both with the usage line. Correct.

M3, the two guards deleted: `node --test test/fight.test.ts` **9/9 green**. The fix is unpinned —
`fight.test.ts:343` tests the usage line for a *missing artifact* only. Per [AGENTS.md](../../AGENTS.md)
"Mutation check before handoff" a should-fix arriving without its test is a nit, not a blocker; it
is also cheap: the armed artifact is already in scope at `fight.test.ts:361`, so
`spawnSync('node', [CLI, armedArtifact, '--wield'])` → `status 2` is two lines beside it. Fix:
add it (or the reviewer's one small should-fix push covers it — I did not push, this is the PM's
call on scope).

### 4-5 — nits, fixed

`live.ts` has zero `SECONDS` readers (`reports.ts:33` keeps the sole literal and its comment);
the cycle is gone, `live.ts:24-26` imports and re-exports `limited` one way. `reports.ts` still
carries the same measurement comment twice (line 12 above `OPTS`, line 33 on `SECONDS`) — the
developer moved the line without collapsing the duplicate. Cosmetic, not worth a finding.

### 6 — question, fixed

`cartridge.md:829-834` now states the card draws every target's rows, and that the override
"grants only the acquisition" with `qualified` re-read in combat. Accurate for `qualified`;
it now reads as a complete account of the gates and is not one (disposition 2).

## Verdict

**APPROVE WITH NOTES.** The blocker is fixed and its mutant is red; dispositions 1, 3, 4, 5 and 6
are correct as claimed. Should-fix 2 stands for `prerequisite` only: `wield.ts:23-26`'s comment
claims a gate is never needed, and a `prerequisite` fixture proves one is (rounds 3 → 2 with the
weapon vs without). Untested `--wield` guard is a nit. Both open items are small and in files
this commit already touched; neither makes the shipped panel wrong today.

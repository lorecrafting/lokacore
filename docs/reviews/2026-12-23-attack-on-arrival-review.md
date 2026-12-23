# loka-hcnlh.184.35: a hostile person attacks when they walk in on the player, independent review

- PR #943, branch `builder/walk-in-attack`, reviewed at `e29c00fd6d7fe4346f13a8c0e9841ad2ea839007`; re-checked at `013fec269aca7cabc97598181c8f05a3bb290f42`.
- Governing: [mechanics.md](../system/mechanics.md#standing-and-disposition-toolbox-rows-15-and-g11) (disposition, On arrival), [cartridge.md](../system/cartridge.md) (NPC fields), [book-ui.md](../system/book-ui.md) (Build).
- CI at the first head, read once: `graph-diff` and `book-e2e` green; `ci` red (run 51441072120: `lint`, and `ci-green` with it).

## Must be true

Written before the diff was read.

1. A fight opens only for an NPC that this decision moved and left in the player's room.
2. The checks are those of the player's own entry.
3. The first round comes after the time that passed.
4. No decision becomes a fault or a refusal because of it.
5. A cartridge without the field is untouched, hashes included.
6. A save made after such a fight opens reopens; replayed and recovered receipts agree.
7. Compiler, Build and the Day forecast agree on the field.

All seven held in what was run or read.

## Findings

- **B1 (blocker: a required check is red)** `kernel/ts/test/standing.test.ts:270,272,286,293,303` and `kernel/ts/test/sneak.test.ts:93`: new `as never` casts. `sh bin/check_as_never.sh` exits 1, here and in CI: `sneak.test.ts: 5 as never, baseline 4`; `standing.test.ts: 6 as never, baseline 1`. Type them (`cmd`, `eid` and `ctx` are in `kernel/ts/test/harness.ts`) and leave the baseline alone. Tests only; the behavior is not in question.
- **N1 (nit)** `docs/system/mechanics.md:2614`: "Any of the four fields is optional", where the declaration at line 2610 now lists six. A reader checking whether `attacks_on_arrival` may be left out finds a count that excludes it.
- **N2 (nit)** `docs/system/cartridge.md:1540`: the `disposition` field list and its refusals omit `attacks_on_arrival` and `arrival_never_attacks`. An author with the flag and no `engage` gets a refusal this section does not list. (`arrest` was already missing.)
- **Question** `mobile/authority/local-story/combat-receipt.ts:52` (`came`): it asks only whether the NPC was moved in the opening receipt, not whether the cartridge has the field. If the player attacks someone and a rule moves that same person in the same decision, the Combat page would name the NPC as the opener, also in a cartridge without the field. Display only; from reading, not reproduced.
- **Question** `mobile/authority/local-story/deadline-save.ts:192`: the older quest deadline (with `fact`) allows exactly one `job.schedule` in the accepting receipt, and a fight that opens there adds one, so the save would not reopen. No cartridge in the tree uses that form, and any other job scheduled there already does the same. From reading, not run.
- **Question** `kernel/ts/src/mechanics/disposition.ts:125` (`metBy`): escort and mount are read from the final state. A flagged escort whose bond ends in the decision that moved them would count as walking in. Intended? Not run.

## Evidence

- **Ways in, run in the kernel, all accepted:** the schedule; a rule's `npc.move`, set off by a choice, by the player's entry and by a flight (the old fight closes and the new one opens); a move to the room he is already in (no fight); one arriving while a talk is open, and after sleep, rest and sit; two flagged NPCs, by the hour and in one rule (one fight each time); a death, the wake at the shrine and a new attacker in one decision.
- **Time:** elapsed 1, 5, 10, 24 and 40 hours and a 400-step soak: nothing refused or faulted.
- **Saves, on real SQLite:** after each step a cold reopen with the same state, the receipt history, and a replay of each invocation. Cases: a choice that brings him, then a flight; schedule arrivals over gaps up to 48 hours, two with the COMMIT acknowledgement lost and recovered; one arriving during a talk; one following each flight. All agree, and the opener is never the player.
- **Without the field:** `met` returns before composing anything. No file under `protocol/fixtures` or `cartridges` is in the diff; the seven live story files differ only in `kernel_api`, 1.161 to 1.162.
- **Compiler:** an NPC that could never attack is refused with the flag, by this check or by the older ones on `engage` and `arrest`.
- **Planted breaks,** one at a time, each restored:

| Break | Failed |
|---|---|
| `metBy`: no escort check; no mount check; no "player came last" check; that order reversed; no open-fight check; no hp check | `standing.test.ts` (each) |
| any hostile NPC in the room may attack; the flag not read | `standing.test.ts` (each) |
| first round due from the start clock; engage line not said | `standing.test.ts` (each) |
| always a writer group of its own | `sneak.test.ts` |
| Day forecast runs on past the fight; lists barred exits | `standing.test.ts` (each) |
| Build's `engaging` keeps the flag | `blocks.test.ts` |
| Combat page ignores the arrival | `combat_opener.test.ts` |
| compiler check never matches | `content_standing_test.exs` |
| arrests on arrival | none: the compiler refuses the flag with `arrest` |
| `p.group` not advanced after `met` | none: only `parting` follows, on other targets |
| `met` before `farewell` | none: no wrong result found |

- **Unbroken:** those six files and `combat_schedule.test.ts` pass at this head.
- **Not checked:** an arrival together with a crow, a transport, water, an expedition or a sight handoff; a second attacker brought by a kill; full suites and browser suites on this machine; a phone; a screen reader.

First verdict, at `e29c00fd6`: changes required, for B1 alone.

## Re-check at `013fec269aca7cabc97598181c8f05a3bb290f42`

Only the fix commit and what it touches, and the arrivals the first round did not try.

| Finding | Disposition |
|---|---|
| B1 | **Fixed.** The fixtures are typed; `sh bin/check_as_never.sh` exits 0 and its baseline is not in the diff. |
| N1, N2 | **Fixed.** Both sections name the field, and `cartridge.md` its refusal. |
| Question, `came` | **Fixed.** `mobile/authority/local-story/combat-receipt.ts:50` leaves out an NPC the command targets. The new case in `combat_opener.test.ts` fails without that clause. |
| Question, deadline save | **Deferred** to loka-hcnlh.184.37, by the author's account. |
| Question, escort | **Changed**, with a side effect: N3. |

New:

- **N3 (nit)** `kernel/ts/src/mechanics/disposition.ts:107` (`attackers`: `!escorting(prior, id)`): someone who was following when the decision began never counts as walking in, however long ago in it the bond ended. Reproduced on the escort fixture, with the escort flagged and hostile once `separated`, his schedule bringing him to the shrine at 20:00, and the shrine no sanctuary. The player dies in a fight at about 18:00. One elapsed step to 20:00: he walks in and does not attack. The same time in two steps, the death in the first: he attacks. With the bond read from the final world, as before the fix, he attacks both ways. The case the fix was meant for was not found: a bond ends by a talk beside him, where nothing moves him, or by the player's death or arrest, where the player is moved last. No test tells the two reads apart: `standing`, `sneak`, `blocks` and the escort tests pass with either. It takes a hostile escort, an open shrine and a long catch-up, and the cost is one missed attack, so it need not hold the merge.

**Arrivals tried,** by a throwaway kernel test (deleted) that adds a flagged NPC to each fixture:

- **Crow:** arriving at each leg's time, and with all legs in one gap: the fight opens; its round and a flight are accepted. No fight without the flag.
- **Transport:** the ride is accepted. It takes no time, so no schedule arrival falls inside it.
- **Water:** arriving at the bottom during a dive: the fight opens, `up` is refused as in any fight, and a flight up works. Staying until he drowns is accepted. Arriving at the shrine after the drowning, in the same decision, opens the fight; at the same moment, none.
- **Expedition:** arriving on the route: the fight, its round, a flight and a 40-hour gap are accepted.
- **Sight:** arriving at or before the end of the sight, with no other fight open: the fight opens and the deer's later flight is accepted.
- **Faults seen, not from this change:** one long elapsed step fails with `precondition_failed` or `conflicting_write` when a fight with the expedition's hound, or with the deer, is already open. The same step fails with the flag off and with no added NPC. Shorter steps are accepted.

**Planted breaks on the fix,** each restored: no escort check, no mount check, no order check, the flag not read, `came` ignored in `metBy`: `standing.test.ts` fails for each. The bond read from the final world: none fails (N3).

`standing`, `sneak`, `blocks`, `combat_opener` and `combat_schedule` pass, run singly. CI at this head, last read: `graph-diff` green, `ci` and `book-e2e` still running. Not checked: a transport ride with a rule that moves the NPC; a second attacker brought by a kill; full suites and browser suites on this machine; a phone; a screen reader.

## Verdict

**APPROVE WITH NOTES** at `013fec269aca7cabc97598181c8f05a3bb290f42`, once `ci-green` is green. No blocker or should-fix is open; N3 is optional.

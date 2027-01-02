# Mechanics: the rules of each installed capability

Every rule is a pure function `decide(world, command, mint, steps)` returning a
DecisionResult (`kernel/ts/src/runtime/decision.ts:192`). Admission, budgets and composition are in
[protocol.md](protocol.md). Refusal codes are gameplay rejections (`protocol/error_registry.json`).
Which capability owns which command, event and policy op: `CAPABILITY_OWNERS`
(`kernel/ts/src/contracts.gen.ts:367`), summarised in the [feature map](../features.gen.md).

The clauses below describe installed behavior. Future character, resource, skill, magic and combat
planning follows the [LegendMUD baseline direction](../decisions/owner-decision-legendmud-baseline-2026-10-03.md)
and [current PM reconciliation](../decisions/pm-decision-legend-mechanics-reconciliation-2026-10-04.md).
Planned selections do not change these installed clauses; each consumer amends them before code.

## A fresh world

`newWorld(cartridge, context, seed)` (`kernel/ts/src/runtime/fresh.ts`) mints ids under the nil
CommandId, each under a [starting name](../spec/conformance/numeric-profile.md) that a save keeps, in a fixed order: the player's CharacterId, its body, each room (DefinitionRefString
order), each room's details, one instance from each ordinary NPC definition,
one from each ordinarily placed item definition, then one job per NPC with a daily schedule,
then one slot holder per distinct `slot` some item declares, in slot-key order (UTF-8 bytes;
[equipment@1](#equipment1-kerneltssrcmechanicsequipmentrulets)). NPCs marked `spawn_template`
and items at `location.in: template` are definitions only at this stage; they receive no
ordinary instance or placement. A slot holder is an entity inside the body with capacity1;
it is not in `entities`, so no command targets it and no view lists it; the `finger` holder has capacity 2. A food-enabled world
then mints its single roomless terminal [consumed holder](#d4-homes-finite-apples-and-eat-selected-contract).
Bounded population initialization follows using the same mint sequence: each authored plan
creates its admitted initial slots/members and optional held loot, then its control job.
Population state, origins, HP and custody are composed before play; template definitions
never appear as extra ordinary NPCs or items. The [current allocation oracle](cartridge.md#current-bundled-chapter)
pins this complete order.
The body starts in `entry`, each ordinary NPC in its room, each ordinary item at its location; the clock is
`calendar.start` or 0; each scheduled NPC's first job is due at its schedule's first
hour strictly after the start; facts hold their defaults, with no record until the first change
(so the [position](#position1-kerneltssrcmechanicspositionrulets) fact adds nothing to a fresh state); a world starting after time 0 stores
the body's legacy resources at their start values, and one starting at 0 still stores the rows of
the [wage](#hireling-wages-toolbox-row-22b) resource, a shop's currency, the service and transport currencies and a dialogue
`lesson_payment` or `payment` currency (`started`, `kernel/ts/src/runtime/fresh.ts`), since `transfer` needs a real row. Every opted recovery pool has a required
player-body row at the birth clock, including zero, with its authored start, standing rate
and zero remainder ([resource@1](#resource1-kerneltssrcmechanicsresourcets)). One body per world;
rules read the actor from the
command and its body from `bodyOf` (`runtime/decision.ts`). When `knowledge@1` is opted in,
fresh creation records the entry room for that character and observations of exactly the
visible co-present NPCs at the birth clock, after population initialization. This grants
no remote map knowledge. A chapter declaring ancestries starts without a selected character
row; [D11 selection](#d11-character-choice-selected-contract) precedes ordinary player commands
and trusted elapsed updates; world time starts at selection.

## dev@1 (`kernel/ts/src/mechanics/dev/rule.ts`)

The author preview's `dev_go_to_room`, `dev_set_fact`, `dev_set_level`, `dev_hold_item` and `dev_apply_status`, with their refusals, in
[cartridge.md](cartridge.md#author-preview). `stepDev` alone reaches the rule; `step` answers
`permission_denied`, and only a host with `dev` set calls `stepDev`. Accepted: `dev_moved`
(`entity.transfer`, `entity_entered_room`, no line, no entry sight), `dev_fact_set` (the fact's
ordinary assignment) or `dev_level_set` (one `levelling.set`, after the resource maxima settle;
no levelling line, no `level_reached`), `dev_item_held` (`entity.transfer`, `item_acquired`) or `dev_status_applied`
(as a rule's `status.apply` on the actor's body, `status_applied` included, but no line). Composes `movement` for the
room event, `levelling` for the row, `containment` for the item's event and `status` for the status.

## movement@1 (`kernel/ts/src/mechanics/movement/rule.ts`)

`move {direction}`: a direction outside the six compass directions is `invalid_target`
(`:33`); no exit here, or one [hidden](#hidden-passages-and-search-toolbox-row-11) from the actor, `not_found`; an exit through a closed or locked barrier, `exit_closed`
or `exit_locked` (`passage`, `:62`); under [position@1](#position1-kerneltssrcmechanicspositionrulets), an
actor not standing, `invalid_state` with `cause` `not_standing` (`kernel/ts/src/mechanics/position/shared.ts` `standing` and `notStanding`, a water edge too;
the step's GameError and the exit's `UnavailableReason` carry the same cause, owner Q13 option A); the move costs the body
the cartridge's `world.movement.cost {resource, amount}`, else (the engine default) 1 mv when the cartridge
declares `mv`, else nothing, and an unpayable move is `insufficient_resource` (`fare`, `:73`).
The destination room's terrain scales the fare ([row 43a](#terrain-movement-costs-toolbox-row-43a)); a ridden [mount](#mounts-toolbox-row-43b) bars rooms off its terrain and scales the fare last; per-exit costs have no consumer. Accepted
`moved`: the `resource.adjust` (none without a cost), one `entity.transfer` of the body, a [climb](#rope-and-climb-toolbox-row-30)'s fall when it has one, and
`entity_entered_room`. `scan` is accepted `scanned` with nothing to change and no event
(`:31`). The GameView carries `sight` (`:88`) per exit: nothing through a barrier that bars the
way (`passage`), else the destination room and the NPCs and items directly in it. Invariants `player_in_one_room`, `exits_resolve` (`:100`).

<a id="barrier1-kerneltssrcrulesbarrierts"></a>

## barrier@1 (`kernel/ts/src/mechanics/barrier/rule.ts`)

`open`, `close`, `lock`, `unlock` name exactly one of `direction` (the barrier on that exit of the
actor's room) or `target_id` (the barrier on that item, a container's lid; c1-locks), else
`invalid_target`. Direction: outside the compass `invalid_target`, no exit the player sees `not_found`, an exit
without a barrier `invalid_target`. Target: no entity `not_found`, not an item
`invalid_target`, out of reach (containment@1's custody walk, below) `not_present`, an item
without a barrier `invalid_target`. Then, for both: legal transitions only (`MOVES`, `:39`):
open needs closed (a locked one is `exit_locked`), close needs open, lock needs closed, unlock
needs locked, else `invalid_state`; lock and unlock need the barrier's `key_item` held by the
body, directly or nested, else `not_owned` (`:84`). `has_item` climbs every held container, a
locked one included, so a key locked inside a held chest still opens it (a `ponytail:` limit).
The compiler rejects keys that can never be reached at load time, but play can still lock a
container whose key is inside it and drop it out of reach (a runtime lockout), and the later `put`
would add more ways to cause it, so a lockout rule is the eventual fix. These checks are one read-only function the rule and the GameView's door and
container verbs share (`transition`, `:64`). Accepted: one `barrier.transition` and
`barrier_changed`. Both faces of a door name one state; a barrier an item names is named by no
exit and no other item (the compiler's `BARRIER_MISMATCH`). Policy leaf `barrier_state`. An optional `opens_when` gates `open` and its twin `closes_when` gates `close`, each with an optional line for its refusal ([row 10](#time-windows-hour-and-moon-gates-toolbox-row-10)). An `opens_when` is the barrier's open lock; [access locks](#access-locks-toolbox-row-g7) add no second spelling of it. A reaction's `barrier.set` ([row W22](#fire-toolbox-row-w22)) moves a barrier with none of these checks. Keys that
break on a failed force are LATER (owner descope, [plan](../decisions/owner-decision-chapter-one-plan-2026-10-02.md)).

<a id="containment1-kerneltssrcrulescontainmentts"></a>

## containment@1 (`kernel/ts/src/mechanics/containment/rule.ts`)

An entity's one container is `State.containers`; inventory is what the body contains, never
stored. `take {item_id}`: no entity `not_found`, not an item `invalid_target`, already held
`invalid_state`, out of reach `not_present`; accepted `taken`, `item_acquired`, one transfer
from its container to the body. Take honours the `get` [access locks](#access-locks-toolbox-row-g7) of the item and of each container item above it, after custody and before carrying. Custody (c1-locks; `reach`, `kernel/ts/src/mechanics/lookups.ts:33`): walking up `State.containers`
from the item, every container before the body's room or the body is an item without a barrier
or with an open one; an NPC, a slot holder or a closed or locked lid on the way fails it. A
container without a barrier is open: its contents are in reach (a sack can be emptied).
Custody leaves `has_item` and target resolution's `target_present` unchanged. `drop`: not
held `not_owned` (`:49`); accepted `dropped`, `item_dropped`. `give {item_id, recipient_id}`:
not held `not_owned`; authored item `give_allowed: false` refuses `invalid_state`
through the shared projection/admission predicate, including Give of any container
with a protected descendant (absence means allowed for items without protected contents); recipient missing `not_found`, not an NPC `invalid_target`, not here
`not_present`, at its declared capacity `invalid_state` (`:58`, undeclared is unlimited);
accepted `given`, `item_acquired` with the NPC as holder. Composition re-checks custody, cycles
and capacity. Policy leaf `has_item`; invariants `one_container_per_item`
(`:104`) and `containment_acyclic` (`kernel/ts/src/runtime/invariants_world.ts:10`, tests only).
A worn item ([equipment@1](#equipment1-kerneltssrcmechanicsequipmentrulets)) is in a slot holder,
not directly in the body: `drop` and `give` of it are `not_owned`, `take` is `not_present`
(the rule is unchanged; remove it first).

With authored [`world.carry`](cartridge.md#carrying-settings-and-item-mass), a voluntary
positive-load Take or dialogue receive has a carrying ceiling. After the existing target, directly-held and reach
checks, a candidate whose custody already reaches the actor's body is neutral. Otherwise its
subtree includes its own shell and every nested item, even behind closed or locked lids. A
zero-mass subtree is neutral; for a positive subtree, Take refuses exactly when current load
plus that subtree exceeds `carry.max_grams` (equality fits): `too_heavy` when the subtree alone
exceeds it, else `over_load` (pass-1 R3; exchange and receive compare their net or added grams
the same way). Current load counts
every item EntityId whose custody reaches the body once, including worn items under slot
holders; body, rooms, NPCs and slot holders have no mass. Definitions supply mass, not reach or
barrier state. Distinct instances of one definition count separately.

The shared reach prerequisite charges each custody edge to the same query counter and
terminates on a repeated ancestor with `containment_cycle` or exhaustion with `budget_exceeded`.
A closed lid or non-item holder still refuses `not_present` before inspecting ancestry beyond it.
Take propagates reach failures as evaluation faults; projected Take offers expose the same code.
Item-barrier admission also propagates these faults instead of treating an error as reachable.

The shared carrying predicate uses one ephemeral context per decision or `lists()` projection,
and derives a parent-to-children map from custody rows only when an external subtree must be measured.
Iterative traversal memoizes subtree totals by EntityId. Every inspected custody row/node and
slot-holder entry charges the existing `Steps` counter before inspection and accumulation; cache hits do not
traverse again. Decision admission and carrying share that counter. Relevant malformed mass
faults `precondition_failed`; a relevant custody cycle faults `containment_cycle`. Exceeding
`query_steps` faults `budget_exceeded` before allocating any event or transfer. At its frozen
32768 limit and the 2147483647 item-mass bound, a successful combined traversal sums at most
70368744144896 grams, below the safe-integer bound; totals use checked addition.

Drop, Give, Wear/Remove and conserved forced transfers retain their existing admission rules.
There is no global overload invariant: an overloaded body can take a zero-mass subtree,
extract its own reachable child and rearrange worn gear, then Remove and Drop to shed load.
Without a carry setting, legacy carrying behavior is unchanged. This mechanic composes custody, equipment,
cartridge definitions and the existing conserved transfer; it introduces no persisted load.

`put {item_id, container_id}` moves an existing directly body-held item into a reachable
item explicitly authored with `container: true` (omitted capacity is unlimited only for
such receptacles). Missing eligibility refuses `invalid_target`; keys, clothes and ordinary
items cannot hold children. Reject missing/non-item targets, a worn or
otherwise non-body-held source (`not_owned`), an inaccessible destination (`not_present`),
a locked/closed lid (`exit_locked`/`exit_closed`), full immediate capacity (`invalid_state`),
and self/descendant destinations (`containment_cycle`). Put honours the `put` [access locks](#access-locks-toolbox-row-g7) of the destination and of each container item above it (`permission_denied`), after the lid and before capacity. Check custody, lid, cycles and capacity
before transfer/event allocation, charging each inspected row/edge to the decision query counter.
Accepted `put` is one conserved transfer and `item_acquired` with the destination item as holder.
Put has no positive acquisition ceiling: overloaded deposits and body-to-own-bag rearrangements work.
Projection and admission share this pair legality query, and in the dark neither lists nor admits a destination the
player cannot see (`not_present`; [visibility](#b4-light-and-darkness-selected-contract)).

<a id="equipment1-kerneltssrcrulesequipmentts"></a>

## equipment@1 (`kernel/ts/src/mechanics/equipment/rule.ts`)

An item may declare one `slot` (`SlotKey`: `head`, `neck`, `body`, `cloak`, `arms`, `hands`,
`finger`, `waist`, `legs`, `feet`, `wield`, `off_hand`, `light`). Worn means inside the body's holder for
that slot ([A fresh world](#a-fresh-world)); wearing and removing reuse `entity.transfer`, with
no new op and no event. The actor's holders are those whose container is its body.
`wear {item_id}`: no entity `not_found`, not an item `invalid_target`, already in one of the
actor's holders `invalid_state`, not directly in the body `not_owned`, no `slot` or no holder
for it `invalid_target`, the holder full (two items for `finger`, one otherwise) `invalid_state`; accepted `worn`, one transfer
body → holder. `remove {item_id}`: no entity `not_found`, not an item `invalid_target`, directly
in the body `invalid_state` (not worn), anywhere but one of the actor's holders `not_owned`, worn
but barred by its own statuses ([cursed items](#cursed-items-and-blessing-toolbox-row-28)) `invalid_state`;
accepted `removed`, one transfer holder → body. These checks are one read-only function the
rule and the GameView share. Composition re-checks custody, cycles and the holder's capacity.
`has_item` climbs containers, so a worn item still counts. A worn item's affects move its
wearer's attributes ([toolbox row 3](#item-slots-and-affects-toolbox-row-3)); when the hp maximum
is derived, wearing or removing an item with affects first settles hp, as every attribute writer does ([resource@1](#resource1-kerneltssrcmechanicsresourcets)). An item with
[equip words](cartridge.md#item-affect-declarations) is offered under its own `equip.wear` and
`equip.remove` labels, else `action.wear` and `action.remove`, and an accepted `worn` or `removed`
tells its `equip.worn` or `equip.removed` line; without them the decision has no narration. Slot compatibility
and dual wield are LATER ([ROADMAP](../ROADMAP.md)).

<a id="position1-kerneltssrcrulespositionts"></a>

## position@1 (`kernel/ts/src/mechanics/position/rule.ts`)

Shared position queries and the verb mapping live in `kernel/ts/src/mechanics/position/shared.ts`; rule modules
use that kernel helper without importing another rule module.

The actor's position is the engine fact `position` (enum `standing`, `sitting`, `resting`,
`sleeping`, default `standing`, scope player), which the compiler adds when the lock holds
`position` ([cartridge.md](cartridge.md#compiler)). `stand`, `sit`, `rest`, `sleep` (no
target): the command's position equal to the current one is `invalid_state`; else accepted
`stood`, `sat`, `rested` or `slept`. Resolve the actor's body through `bodyOf`; for each
opted recovery pool in DefinitionRef order, emit an exact zero-amount `resource.adjust` with
the destination position's `next_rate`, including when `from == to`. These operations settle
the old rate first, then one `fact.assign` at the actor's player scope has `expected` the
current position. All operations share one writer group; the host adds `fact_changed` at
the assignment's causal position. Legacy pools receive no position adjustment.
Every change between two positions is legal (twelve). `move` needs standing
([movement@1](#movement1-kerneltssrcmechanicsmovementrulets); refused `invalid_state`, cause `not_standing`); a sleeping actor may only use the
position verbs, move, look, wait and answer a modal ([Sleep](#sleep-toolbox-row-w9)); every other
verb works in any position. Content may read the fact
(`fact_compare`, a reaction's `on.fact`) but never write it (`RESERVED_FACT`). The GameView
shows `position` and lists the verbs but the current position's with the place's actions
([protocol.md](protocol.md#gameview)). Position affects opted resource recovery as
specified below ([PM adoption](../decisions/pm-decision-m2-a-position-recovery-2026-10-04.md)),
what a sleeper may do and a Sleep's provocation ([Sleep](#sleep-toolbox-row-w9)); a combat hit
doubles on and wakes a sleeper ([combat@1 rounds](#combat1--first-live-encounter-m6-a)).
`meditating` is LATER ([ROADMAP](../ROADMAP.md)).

## description_variant@1 and inspectable_detail@1 (`mechanics/description_variant/rule.ts`)

`look` with no target: accepted `looked`, nothing changes; the host shows the GameView, whose
room description is the first variant whose `when` holds, else the base (`describe`, `:26`).
`look {target_id}` at a detail of the room, an entity in it, or a held item: unknown id
`not_found`, elsewhere `not_present`; accepted `examined`. A detail's own description is
chosen the same way. Details are named through their aliases ([target resolution](protocol.md#target-resolution)).

A scripted action whose target is a detail is offered only on that detail's NoticeView `actions` (loka-x6t.120); `view.actions`
never lists it. A detail some scripted action of the actor's set or quest offer targets is projected as a NoticeView while visible in the
actor's room, titled by its authored `title` (room.schema.json) or, without one, its description.
Engine verbs stay in `view.actions` for the Book's chrome. A targeted quest offer draws on its fixture's NoticeView or its NPC's
entity entry, never in `view.actions`; only an untargeted offer (loader-level, compiler-refused) stays there. The invariant
`world_lists_no_fixture_action` holds it.

## readable@1 (`mechanics/readable/rule.ts`)

A room detail may declare `readable {label, text}`, both catalog TextKeys.
`read {actor_id, target_id}` reads exactly that detail in the actor body's current room.
An unknown ID, entity, room or non-readable detail is `invalid_target`; a declared
readable in another room is `not_present`. Accepted `read` returns exactly one narration
Text with the authored `text` key, empty delta operations/events and unchanged RNG.
Reading and re-reading grant no facts, quests or topics and consume no logical duration.
Normal authority elapsed preflight still advances the clock. Scene/combat admission wins.

The real consumers are the chapter landing notice and the Drowned Lantern board’s two
readable notices. [Board metadata](cartridge.md#notice-board-metadata) and
[local navigation](book-ui.md#notice-board-details) add no Read rule or gameplay write.
This composes existing detail identity/presence, ActionSet admission and authored narration
with receipt replay and Book’s notice detail history; there is no gameplay writer or saved
reading state.
Projection offers each exact present readable target with its authored label and shares
command eligibility. The selected [D2 held-book extension](#d2-held-books-and-public-priory-selected-contract)
adds item Read and declared grants; pagination remains deferred. Ordinary room
notices retain the eventless/no-topic contract above.
The [PM adoption](../decisions/pm-decision-m12-a-readable-2026-10-05.md) records scope.

## target_resolution@1, policy@1, fact@1

Ruleless. `target_present` is true when the action's target is in reach (the `target_present` case in `mechanics/policy.ts`,
`present` in `commands/target.ts`). `policy@1` is `all`, `any`, `not` (`holds` in `mechanics/policy.ts`). A fact is read and set at
its one declared scope: the actor's for `player`, the world's for `instance`
(`mechanics/fact.ts`); a `per_subject` fact also at its subject ([row W2](#entity-and-pair-facts-toolbox-row-w2)); unset means its default; `fact_compare` compares equality. `fact_at_least {fact, at_least}` holds when an int fact is at least the number (`FACT_TYPE_MISMATCH` on another type). The host appends a
`fact_changed {fact, old, new}` for each `fact.assign` that changes its value, at the assign's
causal position (`mechanics/fact.ts:108`); an unchanged assign emits nothing. Invariant `facts_typed`.
A dialogue choice's `fact.adjust {fact, amount}` requires a declared bounded integer fact and a safe
integer amount. Read the current value (including the choice's earlier steps), check its type and
bounds, use checked safe addition, then clamp to the authored bounds. Lower to the existing
`fact.assign` in writer group 0; unchanged values emit no event. Corrupt values, unsafe sums
and reserved engine-fact writes fault, never repair. This adds no foundation delta operation.
The leaves `stat_compare`, `resource_compare` and `level_compare` ([row 29a](#spell-cast-admission-toolbox-row-29a)) are [attribute@1](#attribute1-kerneltssrcmechanicspolicyts60)'s.
How a leaf is named, dispatched and checked by the compiler and the kernel: [the policy leaf set](#property-tags-and-the-policy-leaf-set-toolbox-row-g1).

**Instance facts on main** ([Realm seams 5 and 9](../decisions/owner-decision-realm-seams-2026-10-13.md)). Each is world state or once-per-world content; the Realm audience is the instance (one shared world; none is per-player, and instancing is not built).

| Fact | Kind | Realm audience |
| --- | --- | --- |
| `cellar_sampler`: `inn_cellar_cleared` | once-per-world content (the cellar quest is done) | instance |
| `facts_sampler`: `village.child_status` | once-per-world content (the search for the child) | instance |
| `toolbox_showcase`: `wardle_standing` | world state (a faction's standing) | instance |
| `toolbox_showcase`: `store_unbarred`, `knows_fire`, `knows_ash` | world state (a door; what an NPC has heard, per NPC) | instance |
| `toolbox_showcase`: `warden_knows`, `letter_burnt` | world state read by an NPC schedule case ([W10](#conditional-schedules-toolbox-row-w10)) | instance |

The audit's 13 Chapter 1 instance facts are not all on main: its facts file declares three instance facts, and the rest are player scope.

## resource@1 (`kernel/ts/src/mechanics/resource.ts`)

An explicit NPC `hp` definition resolves once at birth into an immutable World
`entityResourceSpecs` map, keyed by the canonical resource MutationTarget (resource
DefinitionRef plus EntityId). Effective spec precedence is exact entity-resource override,
then pool DefinitionRef spec. The override is a complete HP spec with no position recovery;
lookup, adjustment, ordered costs and composition and its precondition checks use it.
Among NPC resources, only explicit overrides get required `{value: start, at: birth_clock}` rows, including
clock zero. Required rows contain exactly `value` and `at`: bounded integer value and safe
integer `0 <= at <= committed clock`. Missing or invalid rows fail queries/preconditions,
never falling back to start. A zero-gain NPC stays wounded or at zero as time advances;
zero HP alone has no death behavior. No NPC rows are initialized for other pools.

Ruleless. A body's current value is derived from the stored row and the clock: `gain` per
authored `gain_every` boundary crossed, capped at `maximum` (`foundation/resource.ts:59`),
for legacy pools; historical pools without that field retain their installed hour boundary.
An optional `regen {every, by_position}` instead uses a required stored
`{value, at, rate, remainder}` row. At `now`, settle the **old stored rate** over `now-at`:
conceptually divide `remainder + (now-at)*rate` by `every`, adding the quotient and retaining
the residual. `gain` is ignored for opted recovery. At maximum discard all credit, including
the fraction; an explicit adjustment to maximum does the same. Spending below full preserves
the fraction; a zero rate preserves it while below maximum. Queries are pure and never write
metadata. Split elapsed time into whole intervals and residual before multiplying: a positive
rate caps immediately when whole intervals suffice, otherwise their gain is bounded by the
resource span and the residual multiplication is exact under the authored bound in
[cartridge.md](cartridge.md#compiler). No per-unit loop or unsafe full elapsed product.
Opted rows require bounded integer value, safe integer `0 <= at <= committed clock`, an
authored rate, and integer `0 <= remainder < every`; full rows require zero remainder.
Missing or malformed opted rows fail preconditions rather than falling back to time zero.
Costs are paid in order as exact
`resource.adjust` ops; one that would go below `minimum` refuses the whole command
`insufficient_resource` (`pay`, `:73`). A scripted action step `resource.adjust` saturates at the bounds
and is dropped when it changes nothing (`adjust`, `:45`; `mechanics/scripted_action/rule.ts:146`). No
events. The engine pools are hp, ma, mv ([cartridge.md](cartridge.md#compiler)); the GameView
shows each with a condition band and its tone from the pool's own `bands`, else the
cartridge's `world.bands`, else the engine default table ([protocol.md](protocol.md#gameview)).

The player body's hp maximum moves with the derived `hp_max` table
([row 2](#stats-derived-from-attributes-toolbox-row-2); [PM decision](../decisions/pm-decision-derived-pool-max-2026-10-09.md)):
its effective maximum is the authored `maximum` plus the bonus, saturated to the ResourceInt range and never below `minimum`, read on
each use and never stored. Every bound above uses it: queries, saturation, costs, regeneration
(which stops there), the GameView maximum and band, the status tick and the death restore (capped
at it). The start value is unchanged, so a raised maximum is reached by regeneration. Every writer
of an attribute change that can move it first settles hp with a zero-amount `resource.adjust` under
the old maximum, as position@1 does: wear and remove of an item with affects ([equipment@1](#equipment1-kerneltssrcmechanicsequipmentrulets)),
`raise_attribute` ([row 4](#experience-and-levelling-toolbox-row-4)) and `choose_ancestry`
([D11](#d11-character-choice-selected-contract)), and any later attribute writer (PM ruling 2026-10-09, `loka-kgd.11`), so credit banked while capped is discarded and never granted by the new
maximum. Composition
carries it as the non-saved `resource_maxima` map, keyed by the exact canonical resource target,
in composition and its independent replay; an entry replaces the spec's `maximum` for
that target, and a row stored at or above it (the maximum fell since) reads as the maximum with
a zero remainder, so the next write starts there. Without an entry, a row above `maximum` still fails.
NPC bodies, other pools and cartridges without `hp_max` are unchanged.

<a id="attributes1"></a>

## attribute@1 (`kernel/ts/src/mechanics/policy.ts:60`)

An attribute starts from the definition `AttributeSpec {key, start}` in the cartridge's
`attributes` map (source `attributes.json`, [cartridge.md](cartridge.md#source-layout));
the engine declares no world stats. The installed [D11 writer](#d11-character-choice-selected-contract)
commits `character.select` with the chosen ancestry and complete attribute values in
`state.characters[CharacterId]`. These values belong to the character, never its replaceable
body. `attributeValue` reads that character row when present, otherwise the definition start;
policy, scripted action thresholds and skill qualification share this lookup, which adds the affects of the
actor's worn items ([row 3](#item-slots-and-affects-toolbox-row-3)) and the modifiers of the statuses
active on its body ([row 2c](#status-modifiers-toolbox-row-2c)). Actors and cartridges
without a selected row retain definition starts. No training attribute writer is installed.
`attribute@1` owns two 06 §21 leaves, each `{<ref>, at_least}` (a ResourceInt; "below" is
`not`, a range `all`): `stat_compare {attribute, at_least}` holds when the actor's value is at
least `at_least`; `resource_compare {resource, at_least}` when the current value of the pool
on the actor's body, as [resource@1](#resource1-kerneltssrcmechanicsresourcets) derives it and before the action's costs, is.
Both fail closed: an actor without a body reads no pool, and the compiler rejects an
unresolved reference or a leaf whose owner the lock lacks (`UNDECLARED_CAPABILITY`). Not
`resource@1`'s: a new op would take `resource@2`, re-deriving every v2 lock and hash. A third leaf, `level_compare {at_least}` ([row 29a](#spell-cast-admission-toolbox-row-29a)), holds when the actor's level is at least `at_least`.

## D11 character choice (selected contract)

The [D11 decision](../decisions/pm-decision-d11-character-choice-2026-10-06.md) selects four immutable, once-only character ancestries before ordinary play. [Chapter declarations](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#d11-ancestry-declarations-selected-contract) own the six starting values, four modifiers and ancestry effects; [save](save.md#character-choice-recovery) owns durable choice identity; [Book](book-ui.md#chapters-scenes-and-recovery) owns the initial control. This extends `attribute@1` from definition-only starts to per-character values. Both policy `stat_compare` and the B6 Seek scripted action's direct `attribute_threshold` check must read the selected actor's value; C1/D12 skill qualification, B4 darkness and B2 Priory/Fen axis also consume the selected state. No world number is hardcoded in the engine.

Fresh play requires one selected key from the pinned chapter's four declarations. No elapsed timer, default choice, preview render or browser refresh selects one. One accepted authority command commits that exact character's choice, its six values, starting acquired skill where declared and initial faction adjustment in one proposal, after a zero-amount hp settle when the hp maximum is derived ([resource@1](#resource1-kerneltssrcmechanicsresourcets)). A different later choice refuses without change; replay of the same invocation returns its original receipt. No training or equipment writer is added. Death moves the body/custody as already specified but retains character identity, attributes, skill and faction. New game uses the existing explicit Start over boundary.

Under the [owner's world-time ruling](../decisions/owner-decision-world-time-starts-at-entry-2026-10-08.md), world time starts when the player first enters the world: the accepted selection. Before selection, `stepElapsed` refuses trusted elapsed updates as `invalid_state`, as Step refuses ordinary commands, so the clock and due jobs stay at the birth clock. The local driver credits no wall time before selection; credited time starts at the selection invocation's reservation. This supersedes the [2026-10-06 pre-choice elapsed ruling](../decisions/owner-decision-d11-prechoice-elapsed-2026-10-06.md).

`stat_compare` and `attribute_threshold` read the selected character value after choice on each check; neither caches qualification. STR, DEX, INT and PER have installed check consumers. CON and SPI are saved/displayed but have no Chapter 1 stat-check consumer. Hill-folk's dark-sight exempts only the selected character from B4's missing-light visibility gate, both in their current room and when ordinary Scan projects a legal adjacent dark destination. It does not create a lit source or change `illuminated`; B6 `light_off` therefore retains its physical-light answer, including Seek and Talk for a hill-folk character. Barred passages still stop Scan, and hidden-exit, closed-door, custody and other perception checks still apply. No spell/mining/Crown track, derived resource or generic vision framework is selected. D6 swimming still requires real acquired and currently qualified Swim under its own no-CON rule; D12 Haggle follows its DEX/MV rule. B6 difficulty5 must remain immediately passable for all four selected ancestries.

Compiler, command admission and composition reject unknown choices, partial or
contradictory effects, malformed values and attempts to change identity. The [D11 source review](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/reviews/2026-10-06-d11-character-choice-primary-review.md)
records the independent checks and fixed findings. Preproduction pin mismatch refuses
explicitly without deleting or retargeting a save. Obsolete development compatibility follows
[forward-development policy](../decisions/owner-decision-forward-development-2026-10-05.md).

The source shape is `choose_ancestry {actor_id, ancestry}` under `attribute@1`. An authored, closed `ancestries` map gives each key its label, one attribute modifier, optional acquired skill, optional faction starting value and optional dark sight. The accepted decision writes one `character.select` row keyed by CharacterId containing the ancestry key and complete attribute values, with any acquired-skill and faction facts in the same decision and receipt. Composition admits this row only when absent. No ordinary player command is admitted before selection. The saved row is immutable and survives body replacement; the selected attribute lookup reads it for the player and falls back to definition starts for actors without a selected character row.

## check@1 (`mechanics/scripted_action/check.ts`)

Ruleless, resolved inside `perform`: a `luck` check draws one uniform integer in [0, 100) from
the world's RNG (at most 8 draws, `:103`) and passes below `chance`; a `threshold` check draws
nothing and passes when the body's value of `resource` at admission (before costs) is at least
`difficulty`. B6's `attribute_threshold` arm also draws nothing and compares the commanded
actor's attribute to its authored difficulty; D11 selects the saved character value as its
source after creation. An `opposed` check compares the actor's skill level or attribute with the target detail's rating ([rows 5 and G5](#skill-growth-and-opposed-checks-toolbox-rows-5-and-g5)). It emits `check_passed` or `check_failed` at position 1 and selects the
`success` or `failure` outcome. A rejected command draws no RNG.

One `Check` (`protocol/step.schema.json`) serves scripted actions and dialogue choices: a dialogue choice runs only `opposed` and needs `failure` ([row 14](#dialogue-skill-checks-toolbox-row-14)); a scripted action refuses `failure` and `rating`; check keys are unique across both.

## scripted_action@1 (`mechanics/scripted_action/rule.ts:49`)

`perform {action, target_id?}`: no scripted action by that key in the actor's set `not_found`; a target
other than the scripted action's detail `invalid_target`; the detail outside the room `not_present`;
then `cooldown` (time since the actor's last admitted attempt below the scripted action's cooldown) and
`insufficient_resource` (`commands/actions.ts:223`). Accepted, in one decision: the costs' adjusts;
the check and its event; the chosen outcome's `steps` in order (`fact.assign` with the
expected value as the steps before left it, saturating `resource.adjust`, `event.emit` as
`custom_event`); `action_completed` unless the outcome is `failure`; a `cooldown.start` when
the scripted action has a cooldown (`:73`); a `time.advance` by `duration` after the steps (`:77`),
which is an explicit advance that runs due jobs. A failure commits its costs, draw, cooldown
and time exactly like success. The outcome is `success`, `failure` or `performed` (no check).
The narration is the outcome's `narration.actor` key with its participants pinned to EntityIds
(`:90`). Scripted actions are offered by the cartridge and by room contributions (ActionSet).
A `perform` of a [move](#moves-loka-yv6fu2) only lines it up; the fight's round runs it the same way.

<a id="quest1-rulesquestts-kerneltssrcquestts"></a>

## quest@1 (`mechanics/quest/rule.ts`, `kernel/ts/src/mechanics/quest/lifecycle.ts`)

A quest starts through its offer, which is optional, a quest-resolution reaction, or a dialogue choice's `accept`
(dialogue@1 below; [owner decision](../decisions/owner-decision-quest-from-dialogue-2026-10-02.md)).
`accept_quest {quest}` is admitted only through the quest's offer (a quest without one has no
accept action), withdrawn once the actor has an instance (`commands/quest_offers.ts:40`), so a second accept
and an undeclared quest are refused before the rule. An offer with a target is admitted only while that target is in the actor's
room and alive (else `unsupported_capability`) and seen (else `invalid_state`); a dialogue choice's `accept` reads no offer target, so an offer policy on `target_present` holds on the offer's card and fails that accept with `invalid_state`. Accepted: `quest.activate` at player scope and `quest_activated`; the outcome is
`activated_with_possession` when a `current_state` objective already holds, else `activated`
(nothing is stored for it). Objectives: `current_state` (a policy evaluated when needed, never
stored) or `post_activation_event` (met by an `item_acquired` of the named item into the
instance's actor's body, placed after activation; `earned`, `kernel/ts/src/mechanics/quest/lifecycle.ts:75`), which the proposal
completes to `objectives_complete` as its own writer group. Resolution (`:111`) happens in the
rule that resolves it (a dialogue choice or typed reaction): no open instance `invalid_state`; `active` with an
unmet `current_state` objective `quest_requirement`; else `quest.transition` to
`objectives_complete` (if needed) and `resolved` with the choice as outcome, and
`quest_resolved`. A typed reaction may instead fail an active or
objectives_complete instance (whose: Attribution below) with a declared outcome. Failure never reopens a terminal
instance and emits no event. Policy leaf `quest_state` (false while the actor has no instance); the GameView journal lists the player's instances.
A quest may declare `journal` texts: `active`, `objectives_met`, `resolved`, `failed`,
`abandoned`, and optional `outcomes` keyed by outcome. The view selects one TextKey without
persisting it: `active` shows `objectives_met` while `holdsNow` holds, else `active`;
`objectives_complete` shows `objectives_met` (event-earned credit survives dropping the item);
`resolved`, `failed` and `abandoned` show `outcomes[outcome]` when declared, else their state's
text. Without `journal`, the entry has only quest, state and title. Outcome keys need not name
a dialogue choice: an unknown key falls back to the state's text. Revisit that check when a
rule other than a dialogue choice resolves or fails a quest with an outcome.

## dialogue@1 (`mechanics/dialogue/rule.ts`, `kernel/ts/src/mechanics/dialogue/shared.ts`)

`talk {target_id}`: a target that speaks no dialogue `not_found`. A speaker may have several
dialogues; the talk opens the first, in key order, whose own policy holds: none holding, or the
actor already in conversation with that speaker, `invalid_state`. A talk to another speaker
while a conversation is open ends that one first, as Leave would: the same decision's
`choice.close` of the open row precedes the new `choice.open` (owner ruling 2026-10-09 in Beads
loka-x6t.5, paraphrased: an open conversation must not block the world;
`mechanics/dialogue/selection.ts:152`). Accepted
`choice_opened`: one `choice.open` of a new continuation (ordinal 0 of this command), the
dialogue's roles bound to EntityIds in role-name order, the choice ids by `order`, then key,
`choice_opened`, and the prompt line with the actor and the talk target as `speaker`. `choose {continuation_id, choice_id}`: a continuation not pending, not the
actor's or not offering the choice `invalid_state`; the pinned dialogue policy is
re-evaluated for that actor at Choose and pending-option projection, refusing
`invalid_state` when no longer true; a bound NPC not in the room `not_present`;
a bound item not held `not_owned`; a `hand_over` to an NPC already at its declared `capacity`
`invalid_state`, as Give refuses it (`blocked`, `kernel/ts/src/mechanics/dialogue/shared.ts`; the GameView shows the same); then the
dialogue's quest resolves (above), or the choice's `accept` activates its quest as
`accept_quest` does, `invalid_state` when `accept_quest` would be: the actor already has an
instance, or the quest's offer, if declared, has a policy that fails (the talk-time policy may be
stale; `mechanics/quest/lifecycle.ts` `acceptRefused`). The GameView shows such an accept unavailable with the same
code. Accepted, outcome the choice id, in one decision: the
`hand_over` (an `entity.transfer` of the bound item to the bound NPC and `item_acquired`),
the choice's `steps` (the ops its [column](cartridge.md#steps-and-checks) runs), the quest's transitions and `quest_resolved` (or the accepted
quest's `quest.activate` and `quest_activated`), `choice.resolve`
at the continuation's `opened_revision`, `choice_resolved`, one narration line with the actor,
every bound role and, when the row binds the dialogue's npc role, `speaker` (that binding, never
re-resolved; bound after the roles) as participants (a riddle's wrong line and a check's failure line bind the same; the Book words a line
that is wholly one quotation as the speaker's, loka-548k), and the `story_point_reached` of a story point outcome
whose trigger is this dialogue and choice (`mechanics/dialogue/rule.ts:225`). The conversation then
(unless the choice is [checked](#dialogue-skill-checks-toolbox-row-14), which ends it, or names `then`, [below](#branching-dialogue)) returns to its hub (owner OK 2026-10-09 in Beads loka-x6t.5, paraphrased: after every answer return
to the person's topics; the conversation stays open until Leave the conversation): the same
decision appends a `choice.open` of a fresh continuation (the next minted id) with the resolved row's
source, beat, roles and choice ids, and its `choice_opened` after `choice_resolved`. The answer
ends the conversation instead, opening nothing, when its dialogue resolves a quest or declares a
riddle, when the answer reaches a story point (so a scene it starts never runs over an open talk; the compiler refuses a `then` on such an answer, `story_point_then`), when the answer has a `patrol`
transition (the speaker sets off on a leg), or when the dialogue has a single choice (one-shot
offers, lessons, escort starts and single-choice farewells such as "Take your leave";
`mechanics/dialogue/behavior.ts:72`). A farewell choice in a dialogue with other choices, such as Aldric's "Leave
Aldric.", returns to the hub like any other answer. The reopened options keep their
declared availability: an answer whose effects make the dialogue's policy or an option fail shows
those options unavailable with the usual codes, and Leave the conversation stays offered. A
riddle's wrong answer keeps its row, as below. `close_choice {continuation_id}`: the
actor's pending continuation closes, nothing else (`choice.close`), else `invalid_state`; it is
Leave the conversation, offered while any dialogue row is pending (`modal`, `closable: true`), but not while
a scene plays over the talk, which admits neither it nor an answer (`closable: false`).
A hub conversation (a dialogue that returns to its hub, above) also ends as Leave would, with no
event, once its actor and speaker no longer share a room or the speaker dies: the player moves
away or the speaker leaves. The proposal, once composed with its due jobs, appends the
`choice.close` of each such row in id order (`kernel/ts/src/runtime/proposal.ts:102`,
`mechanics/dialogue/selection.ts:162`). A one-shot dialogue's row stays pending when either
leaves, its options `not_present`
([adverse case](../spec/conformance/adverse-cases.json) `walked-away-rejects-new-choice`).
While a choice is pending, `choose` and `close_choice` are the actor's answers and no room
contribution removes them (`kernel/ts/src/mechanics/dialogue/shared.ts:264`). Only a dialogue's speaker, present in the room,
offers its talk (`mechanics/dialogue/selection.ts:80`), one per dialogue under the dialogue's key, available while that
dialogue's policy holds. The GameView lists one unnamed Talk per speaker while one is available, the first available; with none available, each dialogue keeps its refused row. The compiler rejects an `accept` in a dialogue that has a `quest`
(accepting would resolve it) or on a choice with a `hand_over` (activation and acquisition in one
decision conflict), both `OUTCOME_MISMATCH`. In a dialogue that returns to its hub, an answer
that could repeat must not reach a once-per-lineage save proof: the compiler
rejects, `OUTCOME_MISMATCH` at the field, a `receive`, a `topic.grant` step, a `fact.assign` step
of a fact the save proves by one receipt (a topic's fact, a perception `discovered` fact or a
bounded riddle's answer fact; [save](save.md)) or an escort `start` on a choice with neither an `accept` (refused once accepted) nor a `patrol` (which ends the
conversation) (`lib/loka/content/hub.ex`). A `hand_over` cannot repeat: the bound NPC keeps the item.

#### Branching dialogue

A `DialogueChoice` may carry `policy`, `then`, `then_failed`, `narration_variants` and `narrate` steps (`loka-vduxr.10`; `mechanics/dialogue/behavior.ts`, `selection.ts`).

- **`order`.** Options show lowest `order` first, then by key; one with none follows (`choiceIds`, `selection.ts`). Only the compiler writes it, for a scene set in an unsorted order; ids stay the words.
- **`sitting`.** A plain answer with `sitting: true` stays out of the row the hub reopens, so it is gone until the conversation next opens; the row is the only memory of it, so a save or a walk away needs nothing else, and a fresh Talk shows it again. With nothing left to show the answer closes the conversation as any spent hub does. `openable` accepts a row that omits it, in order; every other id must stay (loka-vduxr.11). The compiler refuses it (`sitting_no_return`) where no reopen would honour it: a `then`, `then_failed`, `check` or `patrol`, a quest or riddle dialogue, the only choice, or a dialogue a `then` leads to. A set of only `sitting` and `once` answers warns `SITTING_SPENT`. `.scene`: `once: sitting`.
- **`policy`.** The option is not drawn while it fails (`shown`, `selection.ts`), and the row keeps every choice id, so a save holds no list of what was shown. A `choose` of a hidden option is `invalid_state`. A view reads the current world. The decision whether anything is left after an answer reads the world that answer leaves, so an answer that sets a fact or moves an item changes what is drawn at once.
- **`then`.** Instead of reopening, the same decision appends a `choice.open` of the named dialogue (its own minted id, roles and choice ids) and `choice_opened` after `choice_resolved`. The compiler refuses a target that does not exist or has a `keyword`, `quest` or `riddle`, and `then` on a `patrol` choice or in a dialogue with a `quest` or `riddle` (`lib/loka/content/dialogue_links.ex`). `then: end` closes the talk after the answer, and is refused where a dialogue is keyed `end`.
- **Links.** A dialogue some `then` names is not offered by Talk unless it starts its chain; a loop nothing outside leads to enters at its member leading to the most other dialogues (`end`, repeats and itself not counted), first by key on a tie, so every chain plays and exactly one member of such a loop is an entry, and a loop member whose speaker has no entry of their own is only reached through the loop and draws the compile warning `LOOP_SPEAKER`. **`entry: true`** on a dialogue overrides this for its speaker: Talk opens that dialogue, even one a `then` names, and none of the speaker's others except keyword ones. **`entry: false`** makes a dialogue no candidate: only a `then` opens it, as a `.scene`'s nested sets lower; falling through never opens it but follows its free choices on. **Falling through:** when no entry of the speaker opens for the default Talk (its `policy` fails or it shows no choice), marked or not, Talk tries the speaker's dialogues those entries lead to, from an unnamed entry only (a named one never falls through), by the same test and then what those lead to, in choice key order, and is refused only when none opens (`spokenBy`, `selection.ts`). A link counts only through a `then` on a choice the actor could take for nothing: its `policy` holds and it has no `check`, `payment`, `lesson_payment`, `availability`, `hand_over`, `receive`, `exchange`, `escort`, `patrol` or `accept`, and its steps, if any, are only `narrate`, `topic.grant` or `fact.assign`. A failed intro that freely leads to a hub therefore opens the hub unless another entry opens first. A Talk that selects one dialogue (its own `name`, or a `dialogue` ref) opens that one or is refused, and a keyword dialogue does not fall through. Two for one speaker, or one on a keyword dialogue, is the compile error `ENTRY_INVALID`. The compile warning `ENTRY_GUESSED` names an unmarked entry that ties another member of its loop for most links, or one with no `policy` ahead of another of its speaker's in key order (a dialogue with its own `name` does not count for that order), and names the fall-through targets Talk can open where the unnamed entries with a `policy` of one speaker, together, have more than one free link to the speaker's other dialogues, or a single free link down a line of dialogues with a `policy` to one that has: each in link order up to the first that always opens (its link's choice and the dialogue have no `policy`, and it offers a choice with no `policy` that teaches no hidden skill), and where none does, on through what those without a `name` lead to the same way, joined by ` or `; `ENTRY_UNUSED` names a dialogue a marker shuts out; and `HUB_SHUT` names a plain answer of a hub (a dialogue with a `policy`, more than one choice, no quest or riddle, that no `then` names) whose steps make that `policy` fail, with no `then`, `check` or `patrol`: the hub reopens without reading its own `policy`, so every choice shows refused and only closing works (loka-vduxr.35); `then: end` on the answer ends the talk instead. Installed kernel 1.140. A `then` target never reopens itself: an answer there without `then` ends the talk. A return to a parent is `then: <parent>`. When the target's own `policy` fails or it shows no option the talk ends after the answer, opening nothing.
- **After an answer.** An answer with a `then` opens that dialogue, or ends the talk with no line if the target's policy fails, it shows no option or its speaker is hostile (`leadOn`); a dead or absent speaker's new row the farewell closes in the same decision. An answer with a `check` or `patrol` and no `then` ends the talk. An answer that reaches a story point ends the talk. A plain answer in a dialogue some `then` names ends the talk. A plain answer in any other reopening dialogue reopens it unless no option would be drawn, and then ends the talk; its policy is not read again, so past a failed policy its options show unavailable, with their codes, beside Leave the conversation (`hub`, `behavior.ts`, pinned by `kernel/ts/test/dialogue_branching.test.ts:81`). No state of a talk lacks a way out.
- **A check.** On a pass the choice's `then` applies; on a failure the row closes as before, the failure line stays and `then_failed` opens, if any. `then_failed` without a `check` is refused.
- **Hand-off.** `then` may name another speaker's dialogue: the new row binds its own roles and `speaker_id`. A speaker in another room draws the compile warning `SPEAKER_ELSEWHERE`, because the proposal's farewell closes the new row in the same decision and the talk ends after the reply.
- **`narration_variants`.** `TextVariants` on the reply: the first whose `when` holds replaces `narration`, read before the answer's effects. The narration key on the receipt is one of the choice's declared words (`dialogue-receipt.ts`).
- **`narrate` steps.** A choice step that adds its `text` line after the reply, in step order; the key must be in the catalog.
- **`asked`.** A source choice's `asked: true` marks it once taken without a fact of the author's: it lowers to the player fact `<dialogue>_<choice>_asked` (a name already taken or over 64 bytes, or a riddle's typed answer, is `SCHEMA_VIOLATION`; `asked_when` itself is not a source field), a `fact.assign` on its steps and the compiled `asked_when` policy. While that holds, an available option's view carries `asked: true`; it never refuses, so the Book [dims](book-ui.md) the option and it stays usable. A failed check applies no steps, so it leaves the option unasked. The save holds only the fact.
- **Composition record, `asked`** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: the [dialogue cookbook](../guides/dialogue-cookbook.md) and the Book's option list. Later: the first authored conversation that sets it.
  - Reads: `holds` on the player fact, for each available option.
  - Writes: `fact.assign` through the choice's steps. Events, jobs and save rows: none new.
  - Reused: choice steps, the `Policy` schema, `fact_compare`, the engine-fact lowering in the compiler.
  - New: source key `asked`, compiled `asked_when`, GameView `asked`.
  - Missing invariant: none. Named exceptions: none.
- **Repeats.** A linked dialogue can run again, so the [hub's repeat refusal](#dialogue-skill-checks-toolbox-row-14) applies to it however many choices it has, except a choice whose own `policy` negates a fact its own steps set (`lib/loka/content/hub.ex`).
- **Composition record.** Consumer: the dialogue rule and the GameView. Reads: dialogue definitions, facts through `holds`, the row's roles and ids, the world the decision's own writes leave. Writes, save rows and fields: none new; `choice.open` of another dialogue. Events: `choice_opened` after `choice_resolved` or `check_failed`. Reused: `holds`, `opening`, `bind`, `offered`, `openable`, `blocked`, the hub, `parted`. New: optional fields, `shown`, `linked`, `leadOn`, `replies`, the `fact_at_least` leaf, the `narrate` choice step. Invariants: none new. Exceptions: none.

API1.9 adds an optional authored `riddle {choice_id, answer, bank, wrong}` to a dialogue.
The answer is 1–32 lowercase ASCII letters; the displayed bank is 1–32 uppercase ASCII
letter tiles, including duplicates. Its answer choice must exist and its answer's letter
multiset must fit the bank. `choose` accepts optional `answer` (1–32 ASCII letters) only
for that choice, and requires it there. After the ordinary bound-role revalidation,
ASCII case-folding and bank-multiplicity validation precede comparison. An absent, malformed,
extra or impossible-bank answer refuses without narration or mutation. A bank-valid wrong
answer accepts with outcome `riddle_wrong`, one authored wrong line and no operations or
events: the same pending continuation remains immediately retryable. Correct input follows
the ordinary atomic choice path, including its authored fact consequences and resolution.
No duration, cooldown or new continuation is created for an answer. Close stays available
when a participant leaves or dies. The invocation digest includes the answer.

A choice may declare `receive {item, from}` (without a resolving quest from API1.10) with bound item/NPC role names,
excluding `accept` and `hand_over`. Only that choice's incoming item role substitutes direct
custody by its named NPC for actor-held custody. Every other item role retains its contract.
Choose and its projected availability recheck the same bound live/present NPC, direct reward
custody, current quest objective and terminal state, and shared positive acquisition carry with
one query counter before event allocation. Transfer the saved item identity to the actor body,
emitting `item_acquired` with that body as holder; lower receive, bounded adjustments,
assignments, quest resolution and choice resolution together in writer group 0. The ordinary
proposal joins acquisition quests and reactions. Close remains usable when reward admission fails.

<a id="chapters-kerneltssrcviewts"></a>

## Chapters (`kernel/ts/src/view/view.ts`)

A cartridge may declare an ordered, non-empty `chapters` list of titles. The opening
chapter (index 0) has neither `story_point` nor `outcome`; every later chapter names a
story point and may select one of its outcomes. The current chapter is the highest
reached index, else 0. GameView carries its `index` and `title` TextKey exactly when
chapters are declared; the presenter can compare consecutive indices to show a title page.

A chapter selecting outcome O of story point P is reached when the player's instance of
the quest of O's trigger dialogue D is `resolved` with outcome C, where O's trigger is
`{dialogue: D, choice: C}`. The story point outcome key and the dialogue choice id are
different keys: the projection maps through the trigger. Without an `outcome`, any
outcome of P reaching its trigger counts. An active or `objectives_complete` quest does
not reach a chapter, even when its objective holds; another player's quest does not count.

Dialogue-triggered points derive from existing quest state
([chapter-one plan](../decisions/owner-decision-chapter-one-plan-2026-10-02.md),
§3 slice 9 and §6; the owner's chapter-marker addition). Scene-end points use the
persisted marker described below. To keep this derivation unambiguous, a counted
trigger is rejected if another dialogue resolves the same quest with the same choice id;
[the compiler check](cartridge.md#compiler) fails closed with the existing
`OUTCOME_MISMATCH` code. This narrow check is the PM's continuing-workflow choice,
not an explicit owner response to the chapter brief's Q4.

**A3 completion:** a story point reached by acknowledgement of an exact
`scene_ended` outcome uses its engine-owned player fact marker, including the selected
outcome, for chapter projection. It does not infer completion from a pending or delivered
report. Dialogue-triggered points keep the quest derivation above. Only the matching
final Continue may reach this point; a running scene, screen render and reopen cannot.

## narration@1

Ruleless: a committed narration line binds its participants' EntityIds at commit (scripted action
narration and dialogue choices above); no `narration.emit` consequence, no acknowledgement.

## scene@1 (`mechanics/scene/rule.ts`)

Shared fact/reference, running-line, modal action and start-delivery queries live in
`kernel/ts/src/mechanics/scene/shared.ts`, used by the pure rule, reaction delivery, admission and view,
following position@1's existing helper pattern. The rule retains typed ownership and
never casts schema values or imports I/O.

The installed subset of archived 06 §33–§37 and 21 §3.6 has two closed control modes.
A `modal` SceneDefinition starts from a declared story-point, quest outcome or bound
accepted action, or at world creation (an opening scene), and has n≥1 `narrate {text}` steps followed by `await_ack`, then `end`.
It is not skippable or restartable. Its optional `treatment` (`reverie`) names a [Book treatment](book-ui.md#book-treatments): presentation only, it changes no rule and SceneView carries it. Its optional validated `on_end` atomically assigns
declared player facts and reaches one story point; [A3](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#a3-green-finale)
consumes this completion. B9 adds the anchored, resumable `presentation_only` Rest dream,
with its bounded choice/branch and final quest acknowledgement; its exact step and
availability rules live in [S10](#s10-lantern-rest-and-dream-b9-selected-contract).
Arbitrary overlays, scripts, role bindings, checkpoints and consequence beats remain later.

For modal scene key k, the compiler adds `<id>@<ver>:fact/scene_<k>` exactly as follows
(only `<k>` and `<n>` substitute; `1..n` is literal, n counts narrates):

```json
{"key": "scene_<k>", "version": 1, "value_type": {"type": "int", "minimum": -1, "maximum": <n>, "default": 0}, "scopes": ["player"], "meaning": "Scene <k>'s line (scene@1): 0 not started, 1..n shown, -1 ended; only scene@1 writes it."}
```

The fact is absent until changed: 0 means not started, 1..n the line shown, −1 ended.
Content may read it but cannot author or assign it ([compiler](cartridge.md#compiler)).
At `story_point_reached` or an evidenced actor-owned `quest_resolved` matching `on`, the proposal's reaction delivery appends a
scene start after authored reactions, in scene-key order: `when` fact equals 0,
`steps` fact := 1. This reuses the existing delivery budgets, FIFO and writer groups;
scene starts require scene@1 alone, never reaction@1. There is no `scene_started`.
The guarded start is part of the triggering command's atomic proposal, after its
choice closes. Duplicate delivery or receipt retry never restarts an ended scene.

A room scene (`on: {entered: <room>}`, no `outcome`; one scene per room) starts the same way at an
`entity_entered_room` whose entity is the delivery actor's own body and whose room is that room: an
NPC walking in starts nothing (loka-hcnlh.136). Play beginning in the entry room is not entering it:
an opening scene is `start`.

An area scene (`on: {entered_area: <area>}`, no `outcome`) starts the same way at the first such
entry into any room of that [area](cartridge.md#area-folders) (loka-hcnlh.153). Areas do not reach
the artifact, so the compiler writes the area's rooms into `on.rooms` and the TypeScript kernel
matches the entered room against them; Elixir only compiles it. A room starts at most one scene: an
area scene beside a room scene of one of its rooms, or two scenes of one area, are refused. The
room play begins in is not entered, but the first move from it into another of the area's rooms is.

An opening scene (`on: {start: true}`, no `outcome`; at most one per cartridge) starts at world
creation instead: `newWorld` applies `steps` fact := 1 through the same fact.assign path as the
initial knowledge, so play opens on line 1 before any room page, with no
event, receipt or story point. A save rebuilds that initial world under its rows, so a reopen
before the first Continue shows line 1, a later one the persisted line, and an ended (−1) scene
never replays.

While the actor's modal scene fact is in 1..n, the resolved ActionSet is replaced by only
`continue` (target none, exact input `{scene, line}`, `action.continue`). Normal admission refuses
all other commands with `unsupported_capability`, through invocation or direct
Command alike, before effects or clock changes. Every exit advertises the same
refusal. The GameView includes `scene {scene, line, index, count}` exactly while
running; line is the current narrate TextKey, index is one-based and count is n.

`continue` at i < n returns `continued`, one fact.assign `expected: i, value: i+1`,
no rule event. At n it returns `ended` with the cursor assign `expected: n, value: -1`,
any declared `on_end` fact/story-point assignments, then `scene_ended {scene}` and,
when declared, `story_point_reached`. Event positions follow all changed facts, leaving
their causal positions for the host's `fact_changed`; without final consequences,
`scene_ended` is at position2.
The final continue acknowledges the last line and runs end: await_ack adds no wait.
All continuation uses the command's actor. No running scene is the rule's defensive
`invalid_state`; ordinary admission refuses continue as `unsupported_capability`.
SCENE-01 has headless line-2 reopen and actual Release Simulator terminate/relaunch
proof in the [touch review](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/reviews/2026-10-03-c1-touch-review.md) and its
[native evidence](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/evidence/c1-touch/README.md). SCENE-03 and QUESTSCENE-01's
start-once half are covered by the [scene review](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/reviews/2026-10-03-c1-scenes-modal-review.md).
Every Continue binds the scene identity and the line actually shown
when the control was drawn. Admission and the scene rule require both to equal the current
durable scene and line, including for a fresh invocation id or direct Command. An exact
accepted id replays its original receipt before current-state admission. A scene may start
from one exact accepted `action_completed` scripted action at the Village Green, with a validated
actor, `market_cross` detail subject and pair-specific once-only condition. Its
acknowledged final end may make
only declared player fact assignments and one typed story-point reach within the same
proposal and shared budgets. No display callback, movement, elapsed settlement or reopen
starts a scene or writes its consequences.

## reaction@1 (`kernel/ts/src/mechanics/reaction.ts`)

Ruleless, run by the proposal: a ReactionRule triggers on `fact_changed` of its fact,
`entity_entered_room` into its room, exact `quest_resolved {quest, outcome}`, `rested` in its
room, or (toolbox row W1) any other registered event kind with optional filters, in rule-key order.
Rules run one after another: each rule's `when` reads the writes of the rules and deliveries before it in the same command, and a later rule may rewrite a fact an earlier one wrote (the write joins the earlier write's writer group, `assignment` in `kernel/ts/src/mechanics/reaction.ts`, loka-j2mo), so the last write wins, deterministically by rule-key and delivery order. Archived 04 §5.3 calls repeated independent assignments a conflict; this rule governs ([difference 11](DIFFERENCES.md)).
A rule that writes state (`status.apply`, `status.cure`, `fact.assign`, `fact.adjust`, `fact.stamp`, `resource.adjust`) carries a `narrate` step, or `"silent": true` when the write is meant to pass unseen; the compiler drops `silent`, so a compiled cartridge never carries it, and `mix loka.lint` ([CHECKS.md](../CHECKS.md)) reports a rule with neither.

Every filter present must equal its payload field; a filter means the same field in every kind:

| Trigger `on.event`                                                                                                   | Optional filters (payload field)                                                                                      | Subject (status.apply target)                  | Actor (delivery runs for) |
| -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | --- |
| `item_acquired`                                                                                                      | `item` (item_id), `witness` ([row FD5](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22))                                                                                                      | holder_id                                      | the subject's character, else actor_id |
| `item_dropped`, `shooed`                                                                                             | `item` (item_id), `room` (room_id), `witness` (`item_dropped` only; [row FD5](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22))                                                                                    | the actor's body                               | the event's actor_id |
| `quest_activated`                                                                                                    | `quest`                                                                                                               | the actor's body                               | the event's actor_id |
| `choice_opened`                                                                                                      | none                                                                                                                  | the actor's body                               | the event's actor_id |
| `choice_resolved`                                                                                                    | `choice` (choice_id)                                                                                                  | the actor's body                               | the event's actor_id |
| `story_point_reached`                                                                                                | `story_point`, `outcome`                                                                                              | the actor's body                               | the event's actor_id |
| `custom_event`                                                                                                       | `custom` (the event's key)                                                                                            | the actor's body                               | the event's actor_id |
| `action_completed`                                                                                                   | `action`, `witness` ([row FD5](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22))                                                                                                              | the actor's body                               | the event's actor_id |
| `check_passed`, `check_failed`                                                                                       | `check` (the check's key), `witness` ([row FD5](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22))                                                                                             | the actor's body (subject_id is the target)    | the event's actor_id |
| `barrier_changed`                                                                                                    | `barrier`, `to`                                                                                                       | the actor's body                               | the event's actor_id |
| `scene_ended`                                                                                                        | `scene`                                                                                                               | the actor's body                               | the event's actor_id |
| `entity_died`                                                                                                        | `victim` (victim_definition), `room` (room_id), `witness` ([row FD5](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22))                                                                        | victim_id                                      | the subject's character, else actor_id |
| `attack_result`                                                                                                      | `hit`, `attacker` (attacker_id is that NPC's authored instance; [loka-kgd.79](#attacker-filter-loka-kgd79)), `target` (target_id, likewise; [row 39](#boss-phases-toolbox-row-39)), `witness` ([row FD5](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22))           | target_id                                      | the subject's character, else actor_id |
| `filled`, `poured`, `drank`                                                                                          | `kind`                                                                                                                | the actor's body                               | the event's actor_id |
| `entity_entered_room`                                                                                                | `room` (required), `npc` (entity_id is that NPC's authored instance; [row W3](#rumour-by-co-presence-toolbox-row-w3)), `player` (true: entity_id is an admitted player body) | entity_id                                      | the subject's character, else actor_id |
| `rested`                                                                                                             | `room` (required)                                                                                                     | body_id                                        | the subject's character, else actor_id |
| `clock_hour` ([row W25](#exposure-cold-hot-damp-and-windy-toolbox-row-w25))                                          | none                                                                                                                  | the actor's body                               | the event's actor_id |
| `fact_changed`                                                                                                       | `fact` (required)                                                                                                     | subject_id when present, else the actor's body | the subject's character, else actor_id |
| `status_applied` ([status readers](#status-readers-toolbox-rows-sr1-sr2-and-sr3)), `status_ticked`, `status_expired` | `status`                                                                                                              | body_id (the status's holder)                  | the subject's character, else actor_id |
| `quest_resolved`                                                                                                     | `quest`, `outcome` (both required)                                                                                    | the actor's body                               | the resolved instance's actor |
| `level_reached` ([row 4](#experience-and-levelling-toolbox-row-4))                                                    | `level`                                                                                                               | none                                           | the event's actor_id, the levelled character |
| `player_woke` ([Waking later](#waking-later-loka-czoln))                                                              | none                                                                                                                  | body_id                                        | the player's character                       |
| `asked` ([row FD7](#ask-about-a-topic-toolbox-row-fd7))                                                              | `npc` (entity_id is that NPC's authored instance), `topic`, `answered`                                                | entity_id                                      | the subject's character, else actor_id|

Attribution (Beads `loka-kgd.150.2`): a delivery runs for the Actor column's character. When
the trigger's subject is an admitted player body, that body's character owns the delivery;
otherwise the event's own `actor_id` does, so an event whose subject is an NPC or a thing (a
hound's death, a hit on a guard, a crow taking an item) reads the doer's `when` and writes the
doer's facts, quests and experience. An event the host makes without an `actor_id` (a
delivery's `fact_changed`, a due job's events) falls back to the root command's actor, so a
job-caused trigger runs for the elapsed command's actor; the Realm delivers per character (R14).
`quest.resolve` and `quest.fail` end only the trigger's own character's instance when the trigger
names one (a player-body subject; the `actor_id` of an event whose Subject is the actor's body; a
`quest_resolved` owner; a player-scoped `fact_changed`'s character), else (an NPC or thing subject, a `clock_hour` or
host event without `actor_id`, a non-player fact) every holder's.
Only `status.apply`, ([status reader 3](#status-readers-toolbox-rows-sr1-sr2-and-sr3)) `status.cure` and `status_active {subject: "subject"}` follow the subject, which may be the actor's body, an NPC or an
item ([row G3](#statuses-on-npcs-and-things-toolbox-row-g3)), unless the step names an `item`, ([row 42](#potions-and-songs-toolbox-rows-18-and-42)) an `npc` or ([status reader 9](#a-room-as-a-status-holder-status-reader-9)) a `room`; any other subject (a detail) takes nothing, and since status reader 9 a room subject takes it; ([row W22](#fire-toolbox-row-w22)) `barrier.set` names its barrier or acts on the event's room; ([row 41](#decay-toolbox-row-41)) `item.move` moves the subject when it is an item. A check, action or custom event's subject_id
names its target, so its status lands on the doer: a failed disarm poisons the actor. A filter naming a definition (`item`,
`room`, `quest`, `story_point`, `barrier`, `scene`, `kind`, `victim`, `npc`, `attacker` and `target` as an NPC, `status`) must name one of
this cartridge (`item` matches its authored instance only, never a created one such as a
harvested pelt). `action` must name a scripted action of this cartridge (`UNRESOLVED_REFERENCE` at `on.action`,
loka-mgcff.35; a built-in command's action is `OUTCOME_MISMATCH` there, `command_action`), of any area. The other key filters (`custom`, `check`, `choice`, `outcome`) are not resolved
and a key no event carries never matches.
For quest resolution, the source instance must exist at player scope, be resolved with the
event's quest/outcome, and agree with its actor and scope; inconsistent evidence faults
`precondition_failed`. The instance's actor owns the delivery. Its `when` is read on the proposal so far at the event's logical time.
`steps` assigns facts at that actor's scope, activates a declared quest through
`quest.activate {quest}`, or requests typed `quest.resolve {quest, outcome}` and
`quest.fail {quest, outcome}` transitions, or ([row 41](#decay-toolbox-row-41)) moves the subject item to a room through `item.move {room}`, or ([row FD5](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22)) moves an NPC (or, [Settle S4-1](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22), every living member of a population plan) through `npc.move {npc?, room?, plan?}`, or ([row 37a](#phased-world-events-toolbox-row-37a)) births one bundle of a population plan through `population.spawn {plan}`, or ([Homestead hs-1](#replenish-on-an-event-homestead-hs-1)) runs one move of a replenish entry through `replenish.run {replenish}`, or ([Settle S3-1](#settle-s3-1-narrate-n1)) says an authored line through `narrate {text}`, or ([G9](#npc-emotes-g9)) has an NPC play an authored emote through `emote {emote, npc?, to?}`, or (C3 D7) emits a `custom_event` about the delivery's subject through `event.emit {event}` (no subject, or a bodiless actor: the step emits nothing; an emit cascade is bounded by the `reaction_depth` budget; a [delayed rule](#delayed-reactions-toolbox-row-fd1) refuses the step, SCHEMA_VIOLATION `invalid_value` at its `op`). Resolve and fail are legal on
any trigger and act for each of the quest's holders: every player-scope instance of the quest
that is active or objectives_complete, in character order; with no holder the step writes
nothing. Resolve checks the quest objective per holder (an unmet objective faults
`precondition_failed`). Neither changes a terminal instance. Activation is legal on a
quest-resolution, `rested` or `entity_entered_room` trigger, for the delivery's actor (the
Actor column); a subject that is not an admitted player body (an NPC entering) activates
nothing, and the rule's actor-relative `when` leaves (facts, `npc_present`, `self`) still read
as the event's actor, else the root command's actor, not the entrant; only `subject` leaves read
the entrant. Any prior instance for that character, including terminal instances, skips activation. The delivery uses
one writer group and causal allocator; its quest-owned `quest_activated` is admitted through
reaction's quest composition, caused by the source event and correlated with the root command.
The resulting events trigger further rules, FIFO, to quiescence, within the deliveries,
`reaction_depth` and `query_steps` budgets. Matching [scene starts](#scene1-mechanicsscenerulets)
follow authored rules in scene-key order, using the same delivery machinery.
A delivery's narration lines (today only a `status.apply` first application says a line: on the
player's own body its applied line, [row 1](#status-effects-over-time-toolbox-row-1), on a seen NPC
in the player's room its opt-in observed line, [row G3](#statuses-on-npcs-and-things-toolbox-row-g3);
a refresh while active is silent) join the receipt's narration as the delivery is admitted (`runtime/proposal.ts` `react`):
the root command's own lines first, then its reactions' lines in delivery order, cascades
included; then each due job's line, followed by its reactions' lines; the
[level-up](#experience-and-levelling-toolbox-row-4) line last. Fixed in Beads `loka-kgd.13`
(2026-10-10): before it, the proposal dropped reaction lines. The dev replay of
a save holding such an unvoiced first application re-decides differently and fails; opening does not
replay ([save.md](save.md)); no Chapter 1 reaction says a line, so Chapter 1 receipts are unchanged.

<a id="schedule1-behavior1-calendar1-mechanicsschedulerulets-kernelts-srcmechanicsschedulebehaviorts"></a>

## schedule@1, calendar@1 (`mechanics/schedule/rule.ts`, `kernel/ts/src/mechanics/schedule/daily.ts`)

A spawn template carries no schedule: the compiler refuses one (`SCHEMA_VIOLATION`, why `template_schedule`), as a template has no authored instance for the schedule to move.

`wait {until}`: not later than now `invalid_state` (`:113`); accepted `waited`, one
`time.advance`, no event. Any explicit advance (a wait or a scripted action's duration) runs every
pending job due at or before its target, in the [order of one instant](protocol.md#order-of-one-instant), each as a `run_job` the
host builds with the job's CommandId; one that is not accepted is the advance's result, but a rule's answer to its
events that passes a limit is [dropped alone](protocol.md#budgets)
(`runtime/proposal.ts:253`). `run_job` is authority-internal: a cartridge action may not name it. It
runs one job of an NPC's `daily_schedule` (hour of day → room): a job not pending
`invalid_state` (`:72`); the NPC moves to the room listed for the job's hour (or the room of its
first holding case, [row W10](#conditional-schedules-toolbox-row-w10)) unless already
there (an `entity_entered_room` at the job's time), the job completes, and the next job is
scheduled at the schedule's next listed hour, strictly later (`mechanics/calendar.ts:20`).
A next listed hour the same advance also crosses (loka-qi0r) runs as a sub-step of that row's one
`run_job` instead: the row runs and completes once, and its occurrence stays its due time, so this
is no change to the job CommandId clause ([numeric-profile.md](../spec/conformance/numeric-profile.md)).
Each sub-step sits in that same order among the other due jobs, in the job's writer
group, under the CommandId derived from the job and that hour (`jobCommandId(job_id, hour)`): the
move, the `entity_entered_room` at that hour and its reactions, as hour-by-hour play gives them;
only the last sub-step schedules the next job, after the target. Job rows and ids differ from
hour-by-hour play (one row completes, no row per crossed hour). A reaction's write to a fact row
an earlier reaction of the same advance wrote joins that write's writer group, so a reaction firing
on two sub-steps of one wait, or for two NPCs in one advance, writes the row in order
(`mechanics/reaction.ts` assignment, loka-j2mo). Every drain step counts toward
`due_jobs_per_advance`, and a wait crossing more steps faults `budget_exceeded`; while hours are
crossed, the count also includes due jobs the drain skips, so that fault can come early. A job a
drain step schedules due by the target runs in the same advance at its own due time, as steps would
run it (`runtime/proposal.ts` jobs, loka-kgd.152). A due job's own next run takes its place and does
not count toward `created_jobs`, which bounds the jobs a proposal adds beyond those it completes
([decision](../decisions/pm-decision-due-jobs-always-run-2026-12-29.md)): as many jobs as are due at
one instant run, up to `due_jobs_per_advance` and `pending_jobs` (1,024 each). Each due job
has [its own budget](protocol.md#budgets), so unrelated timers of one instant never add up to a fault
([decision](../decisions/pm-decision-each-due-job-its-own-budget-2026-12-29.md)): the compiler refuses a world that
starts with more than `pending_jobs` timers and warns past half of it ([Timers](cartridge.md#timers)). _Known limit:_ no
total bounds one instant, only the world's size: 1,023 hourly restocks of 7 items take about a second. A long wait
through a fight is one drain step a round, so it faults `budget_exceeded` past 1,024 steps where shorter
waits pass; the host ends each elapsed step at the next pending job, except the calendar job and a folding
[ticking permanent](#permanent-statuses-toolbox-row-w8) (`mobile/authority/local-story/elapsed.ts` boundary), so an offline catch-up stays under it. _Known
limit:_ a root command's own reactions schedule against the advance's target, so a delayed (`after`)
reaction to a root event inside a duration advance is due no earlier than the target + 1; only jobs
that job runs inside the wait schedule run inside it. One unit of
logical time is defined by the cartridge calendar: positive exact units per hour, hours per day
and displayed subdivisions per hour. Time 0 begins day 1 at midnight. Daily schedules and
policy leaf `time_window {from, to}` use calendar hours, including half-open windows that wrap
midnight; jobs schedule strictly after the current time. The compiler rejects hours
outside the authored day, unsafe day products and malformed periods. Optional ordered solar and
lunar phase cuts classify confirmed time; absent sky data produces no sky claim. Legacy
cartridges without the expanded calendar retain their installed fixed-hour meaning.
Invariant `job_complete_owned_by_run`: each completion belongs to its job's own `run_job`,
outside the root command's writer group 0, and the job is due by the advance's target.
Equal-due combat round/bleed pairs and a plan's current and resume jobs run by one advance (protocol.md, D9) may share a writer group, and a
combat round joins the status writer group of its body and every roster member in the advance
(row 2c; [row 6b](#npc-vs-npc-damage-allies-and-kill-credit-toolbox-row-6b)); a bleed tick joins
its body's group too, which is how an equal-due round/bleed pair shares one; a replenish run, its first or a crossed hour's, joins the group an earlier status, `item.move` or replenish write of the advance gave an item it moves, as a reaction's `item.move` joins the group of an earlier write to its item ([row 41](#decay-toolbox-row-41)). When those are
different groups, the lowest is kept and the proposal's earlier writes in
the others take its number, so every write to those rows composes in order (loka-x2gv); the group
does not identify a unique job completion. A job's ops `at` its due time hydrate
from the advance's base clock, as the whole proposal composes (`now` in `runtime/proposal.ts`).

## Engine-wide behaviours

- **Ids are deterministic**: every entity, event, instance, continuation and job id comes
  from the IdSource under its command, so a replay mints the same ids.
- **Composes-with**: a choice composes quest, containment and check, a scripted action composes check, a job
  composes movement (`runtime/decision.ts:204`); facts, containment, barriers, resources and the clock
  are the shared vocabulary every mechanic reads through the same policy leaves.
  Scene starts read story_point_reached and write only their own facts; modal ActionSet
  replacement restricts position, equipment and door verbs without edits to those rules.
  Policies/reactions may read scene facts. Reactions compose quest activation and the existing
  scene event-start hook; both use the proposal's single delivery queue.

## M1-A elapsed authority time

[Contract decision](../decisions/pm-decision-m1-a-elapsed-contract-2026-10-04.md). `manifest.time_policy.profile = real_elapsed` disables player Wait and scripted action time skips; omitted policy retains legacy behavior. `stepElapsed(world, command, revision)` admits only schedule-owned `elapsed {actor_id, run_id, from, until}`. It validates schema and derived CommandId, rejects nil ID (`permission_denied`), wrong world/actor (`not_found`), and refuses wrong derived ID (`permission_denied`), wrong profile or interval, or any elapsed before [D11 selection](#d11-character-choice-selected-contract) (`invalid_state`). A valid interval has `from == world.state.clock`, `until > from`. Accepted outcome `elapsed` contains one root `time.advance`, no own narration/event/RNG; the existing proposal supplies due jobs, reactions, owned events and all budgets. Faults adopt nothing. Normal `step` refuses elapsed (`permission_denied`) even if supplied a forged ActionSet action. Scenes retain Continue-only player admission while this trusted path advances time.

A single advance still faults when a job it schedules would be due at or before its target; M1-B must segment at earliest due boundaries. M1-A does not implement a clock source, background driver or recurring catch-up. Realm ([seam 4](../decisions/owner-decision-realm-seams-2026-10-13.md)): the Realm authority issues `elapsed`; the client clock is display only; `elapsed` carrying a player `actor_id` is the Story shape.

## death@1 — corpse custody and same-body return (M5-B foundation)

The pure fatal sequence consumes a validated positive-to-zero HP transition. It creates
a distinct corpse identity and initial room custody, then transfers sorted direct held
item roots and roots in the victim body's worn slot holders. Nested descendants remain
in their bags; holders remain on the body; unrelated items stay put. Death custody
transfers emit no item_acquired and bypass voluntary carrying limits. Corpses persist
when empty; without a decay setting they never leave play.

Decay ([owner decision](../decisions/owner-decision-corpses-respawn-2026-11-02.md)). When
`world.death.npc_corpse_decay` (NPC victim) or `world.death.player_corpse_decay` (player
victim) is set, the sequence also writes one `job.schedule` in its writer group: job ref
kind `decay`, key `corpse`, due at the death clock plus that many units, bound by
`corpse_id`; its JobId is minted after the corpse EntityId. The due run, inside
`time.advance` like every job (so the away catch-up settles it, also for a corpse created
earlier in the same advance), completes the job, then transfers each direct child of the
corpse to the corpse's room in EntityId order, then transfers the corpse to D4's terminal
[consumed holder](#d4-homes-finite-apples-and-eat-selected-contract): no event, no line, nothing destroyed; nested items stay in their
bags. A spilled player corpse's items are public room items. A corpse not in a room at the
due time only completes the job. A decay setting requires food@1 (the consumed holder);
none set means no job and identical bytes. The terminal holder then holds three kinds and
both world invariants (`one_container_per_item`, `containment_acyclic`) admit each: an eaten
or spent item (edible or bandage) and a decayed death-created corpse.

Victim words. An NPC's death-created corpse's GameView entry carries `victim`, the victim's
`short` TextKey as the viewer sees it; the corpse's authored text may bind `{victim}`
and the Book fills it. No new state: the victim comes from the corpse's
`origin.victim_id`, which a reopen keeps.

`entity_died` names victim, optional victim definition (none for a player body), death
room, killer and credited character where known, and corpse. The producer allocates
attack-result EventId before death EventId before corpse EntityId, with no death RNG
unless the victim declares [drops](#loot-tables-and-random-drops-toolbox-row-8).
The actual M6 producer owns lethal loss and encounter/job closure in the same writer
group before this sequence; no public death/damage command or test-only engine verb
exists. The installed combat producer below provides live Attack/round/death/escape integration.

A player returns as the same body and character directly to `world.death.shrine`, with
no fare, gate traversal, clock jump or lineage/story reset; only a cartridge's
`wake_after` lets hours pass before the player acts again ([Waking later](#waking-later-loka-czoln)). Position recovery settles
the old rate through the fatal clock, then switches to standing. HP/MV restore to the
authored amounts (full pools discard remainder); MA and unrelated story state persist.

Revival (loka-kgd.206): the optional `world.death.revival {lines, seconds}` is presentation
only. The kernel restores the body at once, as above; the GameView carries the cartridge's
revival as `revival`, present exactly when it is authored, and nothing is stored. A client
plays the lines in order over `seconds` of wall-clock time when a receipt carries the
player's own `entity_died`. Composition record: consumer the GameView; reads
`world.death.revival`; writes, events, jobs and save rows: none; reused the death return
above; new: the field and its view. A cartridge greets a return with existing reactions on
`entity_died` (the showcase's shrine keeper: a player-scope fact tallies deaths, a
`resource_compare` on the subject's hp skips NPC deaths, an `npc_present` keeper keeps him
silent when the body wakes elsewhere); their lines follow the [waking line](#death-lines-outside-a-combat-round-loka-3w3q). Installed kernel 1.153.

Corpses are fixed room containers: Take/Drop/Give/Wear refuse the whole corpse even
by raw ID. Contents of a player corpse are available only to its owner; NPC corpse
contents are public. The shared custody walk and projection enforce the same boundary,
including nested locked bags and ordinary positive-load Take admission. NPCs with
explicit HP0 retain identity and resource provenance but disappear from living room,
scan, targeting, dialogue and Give paths; malformed explicit HP remains corruption.

## combat@1 — first live encounter (M6-A)

Attack admits a living standing character/body and one living explicitly attackable NPC
in the same nonsanctuary room, with no modal scene or open encounter for either participant.
An attackable NPC has hp of its own: Attack on one without refuses `invalid_target` with
cause `cannot_be_hurt` ([RefusalCause](../../protocol/error.schema.json)), and the GameView offers
that Attack unavailable with the same reason (one query, `attackRefused`). A hostile NPC
without hp never engages (`hostileAt`), so no round ever targets a body with no hp
(loka-xyyd, after the #515 ruling "no hp, no band"). Composition record: consumer Attack
and the GameView Attack offer; reads the NPC definition's `hp`; writes, events, jobs and save
rows: none new; reused `attackRefused`, `hostileAt` and the RefusalCause route; new: the
`cannot_be_hurt` cause. Installed
kernel 1.126.

An NPC with `unattackable: true` (loka-w9id) can never be fought, whatever else it carries. One
query, `attackable` in `kernel/ts/src/mechanics/combat/shared.ts` (an NPC with an `attack`, not
`unattackable`, not an ally or group member), decides it for three readers: Attack's admission
(`attackRefused`: resolved command `attack`, action key `attack`, target ids `[npc]`, refused
`invalid_target` with no cause), the GameView (`combatOffered`: the Attack offer is absent), and
the entry engage (`hostileAt`: neither a flagged NPC nor a companion opens a fight; an arrest is
not a fight and still applies). `attackRefused` also guards the spell fight-back and the expedition, unchanged. A player's spell
reads the flag itself, not `attackable`, because an NPC with hp and no `attack` stays hittable: no damage
and no hp-draining status on a flagged NPC (`spell.ts`). A reaction's status still lands: the flag stops
the player, not the writer. The
kernel adds no refusal words. A peaceful room is the existing room `sanctuary: true`, not a second
key: it refuses Attack `invalid_state` with cause `sanctuary`, ahead of the refusals the player could change (loka-g5hh.2.9), its offer stays listed unavailable with that reason and the message `combat.sanctuary` (the Book [grays the card](book-ui.md#unavailable-actions)), and nothing engages on
entry. Composition record: consumer the owner's prologue NPCs and companions; reads the NPC
definition's `unattackable`, an optional key that is absent from existing content; writes, events, jobs and save rows: none new; reused `ally`,
`attackRefused`, `combatOffered`, `hostileAt`, `sanctuary`; new: the key and the `attackable`
query. An aimed damage spell (`damage` in `scripted_action/spell.ts`) still reads only `hp`. An
`unattackable` NPC with `disposition.engage`, as a population's member or as a death credit's NPC is a
compile error. Installed kernel 1.136.

A round's blow stops at the target's authored hp floor, and at a floor of 0 death
fires; a floored foe stays alive and the fight goes on, as under a spell's damage (`aboveFloor`,
loka-2lvx). The compiler refuses an hp floor or start below 0 (`BODY_BELOW_ZERO`, loka-vduxr.21): a body below 0 could not die by a blow.
It creates an encounter and its first round job at now + the authored interval; it does
not attack immediately, advance time or draw RNG. The encounter pins character, body,
NPC, room, round and current job. While the encounter is open, the final shared
[ActionSet](protocol.md#actionset-and-admission) allows Flee, Stand, Look and Scan by
resolved command, after all ordinary contributions; [C5](#c5-hound-bleeding-and-bandage-selected-contract)
later adds only its exact bandage treatment, and a cartridge with [moves](#moves-loka-yv6fu2) its moves and Clear. This blocks repeated Attack, directional
Move, dialogue/choices, other inventory/equipment/doors, Wait, other scripted actions and Sit/Rest/Sleep, including
aliases and raw commands. Closure restores ordinary actions from state; reopening derives the
same restriction. This focused mode leaves actor-free scheduled rounds and their existing
nonstanding/wake semantics intact.

Rounds follow the frozen [first-encounter oracles](../spec/conformance/first-encounter.md).
Odd rounds give the player the first opportunity; even rounds give the NPC the first.
[Diku rounds](#diku-rounds-loka-kgd197) (opt-in) replace this rule with an initiative draw and resolve round 1 at Attack.
[Row 17](#ranged-first-strike-toolbox-row-17) makes the player's round-1 opportunity a shot that takes the foe's.
Revalidate life, room, current occurrence and position before each opportunity. A
nonstanding player skips without a draw. Every eligible attack draws uniform(100), with
strict roll < chance; only a hit with variable damage draws for its inclusive interval.
Fixed damage draws nothing further. Positive damage to a sleeping player is multiplied
and wakes a survivor through ordinary position/recovery settlement. Resting/sitting do
not wake. Checked arithmetic and an eight-raw-draw round budget (more with [swings](#swings-loka-kgd200)) fault atomically.
Recovery remains active. Successors use the prior due time plus the content interval.

An attack_result names encounter, attacker, target, hit and actual clamped HP loss.
Allocate its event before a fatal entity_died and corpse. The fatal sequence's one writer
group loses HP, closes encounter/completes its current job, then invokes the installed
[death sequence](#death1--corpse-custody-and-same-body-return-m5-b-foundation) exactly once.
The revived body has no remaining opportunity in the closed round. Actor-free run_job
uses the encounter's validated character/body and NPC for owner, killer and credit.

Flee is one directionless action. After prerequisite due work settles, enumerate exits in
canonical direction-key order and retain only those admitted by composed ordinary movement
policy, standing, destination, gate and the authored flee-multiplied fare. Zero candidates
refuses invalid_state without RNG, payment or change; one is deterministic without RNG.
Two or more use one logical uniform selection with the existing rejection sampler and an
eight-raw-draw safety budget. Revalidate the chosen move at that same state. Success pays
once, transfers once, closes once and cancels the pending round, without retaliation; RNG
and destination commit/replay together. Failure discards all changes. During an encounter,
raw directional Move refuses invalid_state; excluded invocation keys and aliases use the
ActionSet boundary refusal and are unavailable in projection,
so they cannot choose an escape direction. Ordinary movement outside combat is unchanged.
Stand retains ordinary piecewise recovery. This supersedes the earlier directional escape
clause under the [owner random-Flee decision](../decisions/owner-decision-m6-a-random-flee-2026-10-04.md).

The content death-credit mapper consumes entity_died at its hydrated proposal prefix,
before adoption, in the fatal writer group. It matches exact authored NPC instance and
definition, required death room, and encounter-validated credited character/body. It
requires that this proposal lost positive HP to zero and created the event's corpse with
matching event/victim/owner origin, configured NPC corpse definition and room custody.
Only then does it assign that player's mapped Boolean fact. Order is attack_result,
entity_died, fact_changed. Corpse Take, forged events, duplicate instances and replay do
not earn credit. Quest acceptance/rewards are later consumers of these facts.

## escort@1

A following escort skips its schedule hour and any plan or NPC move (`escorting`, loka-ynfo): it stays with the player and follows the next Move, unless a decision parted it (below).

API1.11 adds one actor-keyed typed escort relation. Its immutable identity is
`{kind: escort, actor_id, body_id, npc_id, quest_instance_id, continuation_id, choice_id}`
and its status is following/separated/completed. The continuation and choice name the
original accepted start and bind the same authored NPC. No duplicate start or identity
swap is legal. `escort.transition {actor_id, expected, value}` compares the complete prior
row (null at start); the only transitions are null→following, following→separated,
separated→following and following→completed, retaining every identity field. The one exception is
a start on a new quest instance, which replaces a separated or completed row with a fresh identity.

An authored dialogue choice may declare `escort {npc, quest, transition}` where npc is
a bound NPC role, quest is a local quest reference and transition is start/rejoin/complete.
Start requires no existing relation (or one whose quest instance a repeatable quest's acceptance
retired: that escort has ended and the start replaces it), active actor quest, original living co-located NPC
and ordinary dialogue policy/role admission. Rejoin requires the same separated binding,
active quest and physical presence; complete requires following, active quest and physical
presence. Complete must resolve that dialogue's same quest. The shared predicate guards
pending-option availability and Choose. `escort_state {quest, state}` reads only the
actor's typed relation for that quest instance and supports policy and journal selection.

Shared Move/Flee sequence appends the bound living NPC's transfer from the player's
actual source to the same actual destination when following. Ordinary stance, exit,
gate, fare and Flee choice/RNG remain authoritative. Refused/composition-failed movement changes
neither. Fatal player death writes following→separated in death's existing writer group
beside shrine return, leaving NPC custody unchanged. Whatever else ends the bond (the NPC dies or
no longer shares the player's room, or the quest ends: resolved, failed or abandoned) writes the same
following→separated after the decision's other writes, in its own writer group, with no event or line of
its own; a parted NPC is never moved or teleported, and Rejoin stays the only way back. A decision that itself starts or rejoins leaves that row to the next decision's sweep. A separated row whose NPC is dead or whose quest has ended stays final until a retirement: Rejoin refuses it, and the sweep says nothing, so a quest line that should fail or change when the NPC dies is the author's to react to. Installed kernel 1.139. No independent fare, roll, pathfinding
or after-commit write exists. Completed relations never follow subsequent movement.

<a id="s2-chandlers-debt-selected-contract-pending-implementation"></a>

## S2 Chandler's Debt selected contract

This was written as the B2 source contract for a chapter since deleted, adopted in the
[PM decision](../decisions/pm-decision-b2-chandlers-debt-2026-10-05.md). Reuse quest, dialogue,
containment, resource, fact, reaction and schedule composition; add only the missing
typed binding and expiry operation required by this consumer.

Peg is always reachable at the chandler. Before logical time 237601 and only while the
actor has never held S2, her accepted offer atomically activates one actor-owned S2,
binds the original Peg, Aldric and ledger EntityIds, transfers that ledger from Peg
directly into the actor's body, and schedules one expiry for that occurrence at 237601.
Activation precedes `item_acquired` credit. A carrying refusal leaves every row and the
pending choice unchanged. No second acceptance or substitute ledger is allowed. At or
after 237601, a never-accepted player may hear that the offer elapsed, without S2,
transfer, job or penalty. The offer before or at 151200 states the on-time cutoff;
between 151201 and 237600 it states that only late delivery remains. The clock continues
through conversation; an offered option is rechecked when chosen.

The turn-in requires the bound living Aldric, present with the actor in the public Chapel
Nave, the actor-owned active S2, and that exact ledger directly in the actor's body.
Ground, bag, corpse, historical possession and an item with the same definition are not
delivery. A command settled at 151200 resolves `on_time`; one at 151201 through 237600
resolves `late`. It transfers the original item to Aldric, records the matching
`priory.tithe_delivered` fact and adjusts the Priory/Fen axis exactly once. On time it
also pays exactly 10 pennies from Aldric's explicit balance to the player; late pays
none. A missing or insufficient funding row refuses the whole outcome without a partial
handoff. Bell allegiance, study closure and unrelated scenes do not change Aldric's
public S2 eligibility. A held modal choice can be closed and the public route remains
available.

At 237601 the actor-bound expiry job runs before input at that clock. If its exact S2
occurrence is still active, it fails with outcome `never`, writes the matching fact and
adjusts Peg trust by −5 once. It leaves the ledger wherever ordinary custody or death
placed it. If the occurrence resolved, was already failed, or the job is stale, it has
no quest, fact, trust or payment effect. Completion cancels or otherwise makes its
pending job inert; a replay cannot act on another occurrence. While S2 is active,
ordinary Give/sale of the ledger or an ancestor container is refused, while Drop,
legal Put/Take and owned-corpse recovery remain available. Expiry removes that active
restriction without restoring custody or extending the deadline.

Pennies use a content-declared, zero-gain ResourceSpec with exact nonnegative balances
on the player body and the bound funding NPC. The chapter declares their starts and
bounds. Payment and later commerce use checked debit/credit in one proposal; neither
saturating `resource.adjust` nor `fact.adjust` counts as a conserved transfer. Missing,
malformed, out-of-range or insufficient participating rows refuse or fault before any
adoption, as appropriate to the trust boundary. Death preserves the same body's balance.
The Priory/Fen axis and Peg trust are separately bounded typed facts, with clamped
adjustments. Resource, fact, quest, binding, job and custody changes commit as changed
rows with one receipt before the host adopts or replies. Reopen validates the occurrence,
participants, item, job, status, facts and participating balances; inconsistent saved
truth is `save_corrupt`, never repaired in place.

The four deadline answers are literal: 151200 on_time, 151201 late, 237600 late,
237601 never for an accepted still-active obligation. These use the B1 chapter calendar
and existing due-before-input order; player Wait and clock skips remain unavailable.

## Peg's immediate shop (B3 selected contract)

At the chandler, the original living Peg offers the finite, authored
[B3 shelf](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#pegs-b3-shelf). Buy and Sell bind Peg, one exact item EntityId and
the displayed price. The offer is rechecked against current co-location, direct custody,
catalog eligibility, price, balances and carrying load when executed; a stale view or
forged command has no authority. Reading the shop does not pause the clock. No hours gate
or restock job applies.

The shelf consists of the exact authored items initially held by Peg. An item is in
stock precisely while Peg directly holds it; its identity survives purchase, sale,
death and reopen. Only those authored IDs are saleable, and only while directly held
in the actor's body; worn, nested, ground, corpse-held and other IDs require ordinary
custody actions first or are ineligible. The S2 ledger and any active S2 ancestor remain
protected by the existing Give restriction. There is no mint, stock-count row, abstract
quantity, replacement or automatic restock. Peg's custody is the stock count.

A successful Buy transfers the exact item Peg→actor and its exact price actor→Peg in
one proposal. A successful Sell transfers that item actor→Peg and its declared sale
price Peg→actor. Use B2's checked conserved penny transfer, not saturating resource
adjustment. Reject absent/malformed/out-of-range balance, insufficient payer funds,
recipient overflow, unavailable custody, ineligible item, changed quote, absent Peg,
or positive-load carrying overflow before any effect or RNG consumption. A Buy that
exactly reaches the ceiling succeeds; a neutral transfer keeps the ordinary carrying
rules. The existing query budget covers the custody and carrying checks. Accepted
changes, receipt and narration commit together before adoption or reply; exact retry
returns the same receipt without another item or payment. Saved custody and both
participating balances must reopen as valid current-build truth.

Insufficient payer funds and recipient overflow both refuse `insufficient_resource`. A payer who
can pay while the payee's balance plus the price passes its maximum also carries cause `purse_full`
([RefusalCause](../../protocol/error.schema.json); loka-hcnlh.107), on the error and on the shelf's
ShopAction, so a client does not blame the buyer for a shopkeeper's full purse (or the seller for
their own); a short payer stays plain `insufficient_resource` (`unpaid`,
`kernel/ts/src/mechanics/commerce/shared.ts`).

A row is available only while the viewer may buy or sell at all. While their action set holds no
`buy` or `sell` (they sleep, or a scene is showing), each row carries the code the bare command is
refused with, `invalid_state` (`shop`, `kernel/ts/src/view/services.ts`); a press on it is refused by
the host with `unsupported_capability`, as any action out of the set (`resolve`,
`kernel/ts/src/commands/invocation.ts`). A [closed story](#the-storys-end-loka-325f8)
has no shop.

## C1 training and armed defense (selected contract)

[PM adoption](../decisions/pm-decision-c1-tobin-training-2026-10-05.md)
adds the first skills and armed/defense consumer to the installed combat above.
The [cartridge](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#c1-tobin-and-equipment) owns every threshold, price,
profile and chance. Qualification is current policy truth, never stored mastery.

`skill@1` owns acquired membership by CharacterId and declared skill reference.
Each skill has one compiler-generated, reserved player Boolean fact, default false;
true means acquired permanently. The skill reference deterministically owns its
fact named `skill_<key>`; duplicates, collisions and non-skill writes to it are rejected. A typed
`skill.acquire` dialogue consequence checks declared identity and false membership,
then lowers to the existing `fact.assign` in the choice's writer group. It is not
a new foundation delta operation. Already acquired refuses before any lesson cost,
gift or result; replay returns the accepted receipt without running this check again.
The shared skills query returns acquired, current qualification and usable
(`acquired && qualified`) separately, using the ordinary Policy evaluator
and the command/projection query budget. Failed qualification never clears acquisition.

Tobin's ordered swords, then dodge conversations bind the original living,
co-located teacher. Each completed Choose composes the skill acquisition, exact
conserved actor-to-teacher penny payment, ordinary choice resolution and authored
narration. The swords choice also receives the exact Tobin-held rusty sword through
the installed receive/carry predicate. Subsequent dodge teaching binds no sword.
Both lessons are immediate at every hour; opening Talk grants and charges nothing.
Learning is permitted independently of qualification for use. Recheck teacher,
membership, payment, bound custody and carrying before allocation. An unavailable
gift, insufficient balance, overflow or carrying failure refuses the whole choice;
Close stays available. No replacement sword, extra fee, cooldown or scheduled lesson
is introduced. Reserved acquisition facts cannot be assigned by ordinary scripted actions,
dialogue assignments or reactions to bypass the skills owner.

At each existing combat opportunity, re-read actual wield/off-hand custody and
usable skill state from its hydrated World. A directly equipped usable sword in
the actor body's `wield` holder selects that item's authored AttackProfile only
with acquired and currently qualified swords; otherwise use the existing unarmed
profile. A held, nested, foreign, removed or undeclared weapon gives no benefit.
No chapter/name/string matching belongs in the resolver.

Resolve accuracy → eligible dodge → eligible shield block → damage. Dodge requires
usable dodge and a living standing defender able to react. Block requires a living
standing defender and a usable actual shield in its body's `off_hand` holder;
it is equipment-based and needs no block skill. An absent/ineligible defense draws
nothing. Each eligible check uses uniform(100), strict roll < authored chance.
Stop after an accuracy miss or successful defense: no later defense, damage,
wake or HP operation. Variable damage draws once; fixed damage draws nothing.
Share the existing eight-raw-draw budget, including rejection draws, across the
whole round and discard the whole proposal on exhaustion or validation fault.

Existing initiative, due-time scheduling, absence/life rechecks, Flee, recovery,
sleep damage/wake and death credit stay in force. A sleeping survivor cannot defend
against the hit that wakes it; a later eligible opportunity may use standing defense.
The old untrained/unarmed no-defense A/B/C behavior remains a current regression
contract. NPCs without defense metadata use their ordinary attack profile; C1 adds
no NPC defense catalog. Learn/Wear/Remove stay unavailable during an open encounter
under the final shared combat ActionSet. Combat owns the attack/defense sequence,
reads skills through its shared query, and composes existing HP/job/death writes;
the authority remains the sole transaction/adoption owner.

## S9 Infirmary Herbs (B5 selected contract)

This consumer is adopted in the [PM decision](../decisions/pm-decision-b5-infirmary-herbs-2026-10-05.md).
It composes containment, carrying, dialogue, quest,
bounded fact adjustment and receipts. [Cartridge stock](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#b5-herb-and-bandage-stock)
contains the exact quantities; no engine literal identifies Wick, fenwort or S9.

Chapel Nave north↔Cloister south and Cloister east↔Infirmary west are
public reciprocal exits. The original Wick is living,
present and reachable there at all hours, regardless of bell, child or faction
outcomes. Willow Shade has an inspectable fenwort patch with an explicit finite
set of authored item IDs initially directly in that room. Harvest selects the
lowest eligible EntityId in lexicographic order still directly in the patch's
room, and transfers that one real item into the actor's body. The patch is a
detail, not a new holder or portable container. Its remaining stock is derived
from these IDs' actual room custody. Ordinary Take of those same items is lawful
and consumes the same stock. A dropped eligible item in that room restores its
availability; no elapsed time refills it. Empty stock refuses before any effect.
Positive-load carrying admission, reach and query budgets are the existing Take
rules. No random roll, herbalism prerequisite, mint, count row or regrowth job
exists. Harvest neither deletes nor recreates an item.

Wick offers an explicit S9 acceptance only when the actor directly holds the
required eligible herbs and Wick directly holds the required funded bandages.
The offer creates one actor-owned occurrence bound to Wick; a later explicit
acceptance may replace that actor's resolved S9 with a fresh occurrence identity.
Active occurrences cannot be replaced, and no acceptance or replacement is
implicit in Talk or turn-in. Reacceptance has no time gate and does not reset the
separate player-scoped cumulative S9 contribution. Keep the latest quest row,
not a second quest history store; committed receipts retain older evidence.

Turn-in binds the active occurrence, Wick, the lexicographically lowest required
eligible herb IDs directly in the actor's body, and the lowest required funded
bandage IDs directly held by Wick. Choose rechecks those exact IDs and the living,
co-located participants; a stale binding cannot silently substitute other items.
Ground, worn, nested, corpse-held, foreign-definition and other-NPC herbs are
ineligible until ordinary custody actions restore direct body holding. Current
custody, not historical item_acquired credit, determines readiness.

One accepted exchange transfers all bound herbs actor→Wick and all bound bandages
Wick→actor, resolves that occurrence and applies its permitted S9 contribution
once. Herbs stay at Wick with their original IDs; no deletion/consumed-item sink
is introduced. The three-for-three numbers and faction increment/cap are content.
Check the final actor load after outgoing herbs and incoming bandages using the
shared carry query: equality fits; a positive net acquisition over the ceiling
refuses, while a neutral or load-reducing exchange follows ordinary carrying
semantics. The NPC's items leave first, so an even exchange fits an NPC at its
capacity. Check recipient capacity, custody, distinct IDs and all participating
facts before effects. Every transfer, fact, quest, choice, event and narration
commits together or none does; no partial herbs-first delivery is possible.

The S9 contribution fact measures only cumulative gain actually awarded by S9,
independently of the global Priory/Fen axis. Requested gain is the smaller of the
authored increment and remaining S9 allowance. Apply B2's global bounds; record
the actual positive axis increase as contribution, so a globally saturated axis
cannot spend unawarded allowance. Never lower contribution on unrelated faction
loss. At the contribution cap, a lawful exchange still gives all its bandages.
An old receipt or continuation cannot resolve or reward a new occurrence.

S9 and all repetitions are optional and never gate the finale, required travel,
C5 learning or possession recovery. Drop, Put, Take and the existing owned-corpse
recovery preserve herbs/bandages and occurrence identity. Retrieval is required
before turn-in; death does not cancel or refill S9. Giving away an herb or bandage
may exhaust this optional supply; explain the unavailable exchange rather than
minting replacements or making the player wait. Any later required consumer of
bandages must adopt an immediate recovery/supply route before it is exposed.

## B4 light and darkness (selected contract)

Selected under the [B4 PM adoption](../decisions/pm-decision-b4-light-2026-10-05.md),
the first consumer is the optional Well Shaft detail,
using the real B3 torch and oil; no chapter-required route gains a light gate.
The torch is a reusable oil-soaked wick on a handle, with unchanged B3 identity,
prices, mass and light slot. [Cartridge tuning](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#b4-well-and-fuel)
owns every fuel value. Light adds only per-item fuel history and one effective
illumination query; it composes equipment, custody, confirmed time and details.

Each authored source or supply has a required exact-instance fuel row
`{remaining, at, lit}`. Supply is always unlit; a source may be lit. At confirmed
clock `now`, effective source fuel is stored remaining minus elapsed logical units
multiplied by its authored burn rate, clamped at zero. Unlit rows and supplies do
not burn. Arithmetic must remain exact and bounded, including very large elapsed
intervals; compare exhaustion before multiplying an unsafe interval. A query writes
nothing. Effective `lit` requires stored lit and positive effective fuel.
Ignite, Douse and Refuel first settle the old interval to now, then write the new
row. There is no expiry job, per-second write, UI timer or automatic ignition.

The compiler requires `light@1` for any fuel declaration. Initial charge never exceeds
capacity, and a template item cannot carry fuel. A source's `supply` names a supply item with
the same unit.

Ignite requires a fueled source directly body-held or in the actor's light slot,
and refuses an already effectively lit source. Douse requires that same custody
and stored lit, including an exhausted source. Refuel binds such a source and an
exact compatible supply directly body-held by the actor. Transfer the lesser of
source headroom and supply remaining; preserve excess supply. Empty supply and a
full source refuse unchanged. Refuel preserves effective lit status; exhaustion
stays unlit. Source settlement and supply debit are one atomic writer group.
No refuel can consume foreign, nested, worn or corpse-held supply. Ordinary Take/
Remove must make it directly held first. Custody changes, death, Sell/Buy and reopen
preserve stored fuel and lit history; a lost lit source continues burning.

In a dark room the player has illumination only from an effectively lit source
directly body-held or in their own light slot. Nested, ground, NPC and corpse-held
sources do not illuminate, even when burning. The same bounded query governs
GameView, Look/Scan, detail links, target resolution and direct-command admission;
it charges the existing query budget. Without illumination expose the authored dark
room text and ordinary known traversable exits, inventory, posture and escape controls.
A dark room is one with an authored `dark_description` or, the
room flag `dark: true` (`unlit`, `kernel/ts/src/mechanics/light/shared.ts`; loka-x6t.36,
owner decision 2026-10-22, LegendMUD style). Where no `dark_description` is authored,
the GameView place reads the engine key `place.dark` (`placeView`,
`kernel/ts/src/view/view.ts`); the Book and the text player word it "It's too dark to
see..." unless the cartridge texts that key. Only the place line changes: an item's short
and the player's name keep their own text. Exits stay usable, as above.
Hide other room details, items and NPC identities and adjacent sight descriptions
unless opted into the later [B6 narrow glow exception](#s4-all-hours-wisp-b6-selected-contract);
raw IDs or guessed keywords cannot bypass this gate. Existing combat restrictions
still win. A visible Exit into a dark room remains traversable; a hidden object is
not an equipment gate on movement.

The [selected D11 hill-folk effect](#d11-character-choice-selected-contract) permits that
character to perceive ordinary current-room and legal adjacent-room dark content
without a physical source. This changes darkness visibility, including Look/Scan
and direct-command admission, while `illuminated` remains false. B6 `light_off`
continues to test actual carried/worn lit fuel; hill sight neither douses a source
nor makes one lit. A barred exit, hidden passage or separate perception policy
still wins over sight into darkness.

Darkness exempts the actor's own actual corpses and their ordinary accessible
contents. The ownership/custody walk, locked bag rules and positive-load Take checks
remain authoritative; foreign corpses gain no exemption. Every known route back
from the shrine remains equipment-free. Well Shaft has no new enemy, water hazard,
barrier, required clue or deadline. Exhausted, sold, stored or lost light therefore
cannot strand chapter progress, egress or possession recovery. No free replacement,
shrine teleport or forced-overload recovery operation is added.

## B7 well and waterskin selected contract

B7 supplies the first `liquid@1` consumer:
Fill at Well Lane's authored well detail, Pour between two real obtainable
waterskins, and Drink water. [Tuning](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#b7-water-and-vessels) supplies
units, capacity, density and drink amount. [Composition](protocol.md#liquid-composition),
[recovery](save.md#liquid-recovery) and [Book](book-ui.md#item-details-and-takedrop)
govern their shared boundary. No hunger/thirst clock, HP/MV benefit, spill, oil
conversion or finite environmental reservoir is selected. B8 must amend this
contract before adding its actual consumption benefit or ale consumer.

Each opted vessel has one exact-instance row `{kind, quantity}`. Empty is exactly
`{kind: null, quantity: 0}`; positive integer quantity names one declared liquid
kind and never exceeds authored capacity. Liquid capability does not imply an
item receptacle: waterskins cannot accept Put of keys or other item entities.
The empty shell persists after drinking; no item is deleted, minted or replaced.

All three verbs require a living actor and usable vessels whose custody reaches
that actor's body, including reachable open nested bags and their own worn
holders. Use the existing bounded custody/lid checks with one query budget;
reach alone also admits room items and therefore does not establish ownership.
Ground, NPC, corpse-held and closed/locked-bag vessels are unavailable until
ordinary Take/open/recovery puts them into eligible custody. Ordinary transfer,
Wear/Remove, Drop, death and shop Buy/Sell preserve the same vessel row and liquid.
No liquid verb transfers ownership, moves the actor or advances logical time.

Fill binds the exact well detail in the actor's current room and one compatible
vessel. It adds exactly its free capacity of the authored source kind. A full
vessel or nonempty different kind refuses unchanged. This source is explicitly
inexhaustible: an admitted Fill introduces water, and is not a closed-system
conservation claim. There is no other liquid issuance path in B7.

Pour binds distinct eligible source and receiver. Transfer exactly the lesser of
source quantity and receiver free capacity, only into an empty or same-kind
receiver. Source empty, receiver full, self-pour or different kinds refuse before
any write. Debit and credit commit atomically; exhausting the source resets its
kind to null. No arbitrary amount input or discard verb is added. Drink requires
at least the liquid's authored positive integer drink amount, consumes exactly
that amount and narrates the committed kind/amount. A smaller remainder refuses
unchanged; there is no partial last serving. Emptying resets kind to null. B7
water drinking changes no HP, MV, needs, faction, money, RNG or clock (since row G13, now [retired](#hunger-thirst-and-dry-days-toolbox-rows-g13-and-w25-dry), a liquid's `cures` may end statuses, and since [Consume](#consume-loka-kgd209) Drink is `consume` on a vessel and a liquid may declare the restore pair and `applies`).
Each Fill, Pour and Drink verb line (not a service's served drink) binds participant
`vessel` (Fill and Drink: the vessel; Pour: the receiver) with `remaining`, that vessel's
committed quantity, and its `capacity` (loka-tc2e).

Effective item mass is shell mass plus quantity times the liquid's grams/unit,
in the existing carrying calculation, not a second stored load. The compiler
validates safe integer products and bound each maximum effective item mass by the
existing item-mass limit; runtime checked arithmetic faults atomically on
malformed relevant data. Fill is positive acquisition and requires resulting
load at or below the authored ceiling; it never partially fills to evade that
ceiling. Pour within actor custody is neutral even when overloaded, and Drink
reduces load. Take, Buy and incoming transfer must include current liquid mass;
Drop and recovery move the same contents without refilling them.

Any liquid declaration, vessel or source requires `liquid@1`.
A vessel's initial row is empty (`kind` null, quantity 0) or names a declared liquid with
positive quantity, and never exceeds capacity. A template item cannot be a vessel: no writer
creates liquid rows for newly instantiated items. A vessel item declares an integer
`mass_grams`. `liquid_source` exists only on a room detail and names a declared liquid. Liquid
`name` and `unit_label` and a vessel's `unit_label` are declared text keys.

## S3 finite watch patrol (C2 selected contract)

[PM adoption](../decisions/pm-decision-c2-watchmans-rounds-2026-10-05.md)
selects an all-hours, player-started patrol led by the original noncombatant Tobin.
The [cartridge route](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#c2-watch-route-and-trust) supplies its finite
walk and checkpoints. This is player-follow-leader behavior; it does not change
[escort@1](#escort1)'s NPC-follow-player relation or occupy its actor-keyed row.

The patrol owner retains one typed row per actor's S3 quest instance: original
actor/body/leader, accepted activation choice, current attempt identity, route
cursor, bounded unique checkpoint credit and status together/awaiting/paused/
failed/completed. Start and Restart use their accepted command identity as the
attempt identity; a restart never allocates another quest instance. Every mutation
compares the complete prior row. The leader identity and activation binding never
change; cursor/attempt/status/credit changes obey the transitions below. Authoring
cannot assign patrol state or forge checkpoint credit through ordinary facts.

Start requires standing living co-located participants and activates S3 once, status
together, credit empty, at the authored initial route cursor. Continue rounds, from together, moves
Tobin alone along exactly the next adjacent legal edge and changes to awaiting.
It rechecks the original participants, current cursor, standing living actor and
ordinary passage admission. It invokes shared movement queries, never another
mechanic's player command. Tobin has no scheduled movement. Continue emits only
Tobin's actual movement occurrence; it never transfers the player, skips time,
spends RNG or fabricates a player entry.

While awaiting, the actor's accepted Move/Flee over that exact pending edge joins
Tobin, changes to together and credits the entered checkpoint at most once. Credit
requires the same attempt, living original participants, expected source/destination
and their co-location at the hydrated proposal prefix. Leader departure, starting
co-presence, pre-activation visits, repeated checkpoints and foreign/replayed events
earn nothing. Ordinary stance, passage, movement cost, combat and Flee remain
owned by their existing mechanics. A refusal/fault changes neither movement nor credit.

Any other accepted player departure while together/awaiting pauses the attempt,
retaining its credit and Tobin's actual location/cursor. Walking while paused grants
no credit, including arrival beside Tobin. Explicit standing, living co-located Rejoin changes paused
to together without credit; the next legal leg proceeds from that actual cursor.
An uncredited checkpoint is earned only by a later qualifying entry, at most one
more circuit away. No player inactivity or reading duration fails an attempt.

A real fatal event for the bound player body in together/awaiting/paused changes
the attempt to failed and clears all credit in the same death writer group as corpse
custody and shrine return. Tobin stays where he was. S3 remains active with a failed
attempt, rather than terminally failing and reopening generic quests. Immediate
standing, living co-located Restart replaces the attempt identity, clears credit and sets together
at Tobin's current cursor; the cyclic walk needs at most one circuit for four new
checkpoints. Old-attempt commands/events cannot resume or credit it. Failed-state
walking/revival grants no credit. Existing child death separation composes independently.

The fourth distinct qualifying checkpoint atomically marks completed, resolves S3
as `completed` and assigns its reserved player trust fact true, with committed
narration. Completed patrols never move Tobin again or offer restart/rewards.
Trust is recognition only; it opens no required gate and grants no skill, sword,
pennies or item. C1 remains the sole swords/gift lesson consumer. Both resolved
trust and nonterminal attempt failure have retained causal evidence, not room-count
inference. Scheduled hounds, arrest, NPC mortality/replacement and daily patrol AI
are outside this selected consumer.

The compiler validates a patrol quest. It requires `patrol@1`, `movement@1`, `quest@1`,
`dialogue@1`, `fact@1` and `death@1`; its objective evidence is `patrol` (that evidence requires a
`patrol` declaration), and it has no offer, repeat, deadline or exchange. The initial cursor lies
within the route, and each leg, including the last back to the first, is an exit to a different
room with no hidden or climb face. Checkpoints are unique route rooms, and the required count is
at most their number. The leader has no HP, attack or daily schedule and starts in the initial
cursor's room. The trust fact is a player-scoped Boolean defaulting to false, and the narration
is a declared text key. Two patrols cannot share a leader or trust fact, and no escort choice
binds the leader. No dialogue `quest`, reaction `steps` step or choice without a `start`
transition may accept, activate or resolve the patrol quest. A patrol choice names a patrol quest
led by its dialogue role's NPC, in a dialogue with no `quest` of its own; a `start` transition
accepts exactly that quest, any other accepts nothing, and the choice carries no escort,
`steps`, payment, lesson payment, receive or hand-over.

## S4 all-hours wisp (B6 selected contract)

Installed under the [B6 PM adoption](../decisions/pm-decision-b6-wisp-2026-10-05.md),
using the selected contract. [Cartridge](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#b6-marsh-route-and-tuning)
owns the route, attribute, answer, limit and topic. S4 is optional and one-shot;
no night, tide, purchase, fuel, herb, bell, faction or Q2-completion gate applies.

At Marsh Light an authored self-luminous marker exposes **Seek Wisp**, even when
ordinary room details are dark. This narrow perception metadata exposes only the
marker and, after discovery, the original live co-located wisp; it illuminates
neither other objects nor adjacent rooms. It uses B4's shared visibility/admission
query, not a Book exception or a global bypass. Seek, Talk acceptance and answers
require `light_off`: the actor has no effectively lit directly held or light-slot
source. Nested, dropped, stored and corpse-held lights follow B4 unchanged.
Known exits and the actor's actual corpse remain accessible under B4 recovery.

Seek uses a deterministic `check@1` attribute-threshold arm. Read the commanded
actor's selected character attribute after D11 choice (otherwise its definition start), pass
at equality, draw no RNG, and emit the owned `check_passed/check_failed` with the
scripted action reference. Its success `steps` alone assign the player discovery Boolean;
failure leaves it false and offers immediate Seek again. Neither result grants S4
or ward. This extends checks, not attributes, ancestry, skills or progression.
After discovery a bound live/present wisp offers explicit S4 acceptance, followed
by its riddle while that actor's occurrence remains active. These policies are
rechecked at pending-option projection and Choose. Close always remains available.

The riddle retains the installed ASCII case/bank/multiplicity rules. Only this
opted dialogue declares a wrong limit. Its typed continuation count starts at zero;
each bank-valid wrong answer atomically commits one count increment, bound wrong
line and receipt. Below the limit the same continuation remains. At the limit,
close that sitting in the same decision and offer **Ask Wisp again** through the
ordinary bound Talk path, opening a fresh continuation with count zero. S4 stays
active; no terminal failure, cooldown, spawn, departure, job or time advance occurs.
Close/reopen Talk also starts a new sitting; the limit is a conversational pause,
not an anti-cheating quota. No-limit dialogues, including Q2, keep unlimited retry.
Malformed/impossible-bank input and exact invocation replay consume no attempt.

Correct input resolves the original actor-owned S4, assigns `fen_wisp_answered`,
grants the declared ward topic and resolves the choice in one atomic writer group.
A previously known ward never prevents S4 completion or duplicates knowledge.
Topics use a declared player-scoped Boolean mapping: typed `topic.grant` lowers to
existing `fact.assign` only when false; the fact writer owns the mutation. Known
labels derive in key order from those facts. The immediate ward consumer is the
public original Aldric's **Ask about ward** dialogue; it remains independently
selectable even when debt/bell dialogues are eligible. Its informational reply
requires known ward and a live/present Aldric; it changes no spells, resources,
faction, quest or chapter ending. This is one real topic consumer, not a full
conversation graph or a promise of all historical topics.

## C3 bounded living hounds (selected contract)

[PM adoption](../decisions/pm-decision-c3-living-hounds-2026-10-05.md)
selects the first dynamic population consumer; [cartridge](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#c3-hound-population-and-loot)
owns its bounds, periods, area and profiles. C3 hounds engage only on deliberate
Attack using C1's single-opponent resolver. C4 owns aggression, pack assistance and
enemy flight; C5 owns actual bleeding. No hound is a required quest objective.

One instance-scoped plan owns a fixed ordered set of separately targeted slot rows,
numbered1 through its declared cap. A slot retains its generation, exact current
hound identity and optional death-to-replacement due time.
Never-used slots have generation0, null member and null due time. Occupied slots
start at generation1; a living member has null replacement due. A proven fatal HP
transition retains the dead member identity and sets due = fatal clock + declared
replacement delay in the same fatal writer group. Only then may a slot replace it
at or after due, incrementing generation and allocating a fresh hound and pelt.
Old identities, HP0, corpses and taken loot remain; they are not active membership.

The first daytime-target slots can fill at every hour; extra nighttime-target
slots can fill only in the authored night window. Existing live extra members
remain at dawn. Count all plan-owned living members across both allowed rooms,
not only the home room; never count authored rats or another plan's animals.
An eligible never-used slot fills immediately; a dead slot respects its due time
even when night raises the target. No silent live retirement or
population-disable consumer is selected; corpses decay only by death@1 settings. This bounds live membership and scheduled
work, not total historical corpse/identity/save size.

Fresh worlds initialize the same checked bundle/state transition used by live
replacement, under the existing genesis allocator. One current plan-owned job
handles all slots, in slot order. Its successor is due at the earliest next wander
boundary, day/night target boundary or eligible replacement time, strictly after
this occurrence. Ignore past due times for night-only slots while ineligible;
the next night boundary reconsideration prevents a zero-time loop. Require wander
interval <= replacement delay. The night window wraps midnight: `night_end < night_start`,
and `night_start` falls within the day's hours. The current plan job is no later than the next
wander boundary, hence no later than a newly fatal member's replacement due. Death
writes only that slot's eligibility; it never reschedules or writes plan control.
Existing due ordering, segmentation and shared command budgets apply; plan work
cannot scan historical created rows to find its six current members.
A successor the same advance also crosses (loka-6ql4) runs as a sub-step of the plan job's
one `run_job`, as a crossed schedule hour does (loka-qi0r, [schedule@1](#schedule1-calendar1-mechanicsschedulerulets-kerneltssrcmechanicsscheduledailyts)):
births, wanders and the target read that hour, and the wander boundary is the one hour-by-hour
play would hold; plan control is written once, by the last sub-step, which schedules the next
plan job after the target (`kernel/ts/src/mechanics/population/shared.ts` `runPopulation`).

At an equal time the fight comes before the plan ([order of one instant](protocol.md#order-of-one-instant)).
Population dispatch changes only actual birth/replacement
slots, never unchanged living or not-yet-eligible dead slots: a fatal round leaves a dead slot, which the plan
skips. The plan advances its separate control once and the fatal slot/corpse/pelt stay.

<a id="slot-written"></a>**A birth never fills a slot its own decision wrote** at that same instant
or in the root command (loka-kgd.229; `open`, `kernel/ts/src/mechanics/population/open.ts`): the
plan's births, an encounter's and `population.spawn` alike pass it over, whatever its
`replacement_due`. The plan's next occurrence that may birth fills it. So a member that dies at the very instant of an occurrence is replaced at a later one, and
so is one killed by an action whose own duration reaches the replacement. A slot an earlier due job
of the same advance wrote is open, so one long wait equals the same wait in steps.

No whole-plan slot rewrite or cross-writer exception is permitted; see
[targets](protocol.md#spawned-bundles-and-population-composition).

At a wander boundary each living, unengaged member alternates between the two
adjacent declared rooms through ordinary legal movement. A blocked edge leaves it
in place; it spends no RNG or player MV. An [encounter plan](#random-encounters-toolbox-row-9) departs from this RNG-free rule: it draws once per wander-boundary opportunity. A newly spawned member stays at home for
that occurrence. An open encounter suppresses its voluntary wander; dead members
never move. No hound enters the required rescue/shrine corridor. Replacement and
wandering grant no quest, skill, kill credit or money. Immutable template metadata
never stores instance HP or location; every query and combat job uses the actual
runtime EntityId. The created hound's lethal producer uses its declared hound corpse
and transfers its same directly held pelt through ordinary death custody once.

Combat loss leaves an immediate safe return/recovery route; surviving hounds can
be deliberately retried now, and defeated hounds' loot is immediately available.
No required chapter path or Book proof waits for a replacement or night.

## C4 hound response, pack assistance and flight (selected contract)

[PM adoption](../decisions/pm-decision-c4-hound-behavior-2026-10-05.md)
extends C3's deliberate fight with bounded pack help and wounded flight. Entry,
reading, elapsed time and night never initiate hostility. This selects response
to player aggression and defers the provisional night-auto-aggression proposal
and archived population's aggressive20–6 behavior. No required route, loss retry,
owned-corpse recovery or first proof depends on night or replacement.

Attack keeps installed standing/life/co-location/sanctuary/modal admission and
binds the exact attacked EntityId as primary. For a proven C3 hound whose plan
declares pack assistance, admit that hound plus all currently living, co-present,
unengaged members of that exact plan, in canonical EntityId order. Inspect its
fixed slots before traversal; the roster cannot exceed the plan cap. Members in
another room/plan, retired generations, corpses and authored NPCs cannot join.
Admission occurs once in Attack's writer group with one encounter/round job, no
damage/RNG and narration naming actual helpers. There is no later join, pursuit,
remote assistance or helper job. Other opponents retain single-member encounters.

The encounter owns an ordered unique active roster, primary and next-opponent ID.
Initially primary and next opponent are the attacked hound, even when it is not
the lowest ID. At each round, prune absent/dead members and repair removed primary
to the lowest remaining ID; repair a removed cursor to its next greater remaining
ID, wrapping to the lowest. Lock that round's selected opponent before either
opportunity. Retain exactly two opportunities: player against current primary,
and the selected opponent against the body. Odd rounds are player-first, even
rounds opponent-first. If the selected opponent dies/departs during the first
opportunity, skip its slot without replacement or RNG; another helper does not
inherit the lost opportunity. At round end set the next opponent to the next
greater remaining ID after the selected ID, wrapping. Primary stays until it
leaves or, in a cartridge that opts into [target choice](#target-choice-in-the-same-room-toolbox-row-6a), the player picks another member. Revalidate exact life/presence/job immediately before each opportunity.
Thus assistance supplies a real rotating opponent attack, never one attack per
helper. Share C1's attack/defense resolver and the eight-raw-draw round budget.

Immediately before its selected opponent opportunity, a living co-present hound
strictly below its cartridge HP-fraction threshold (or holding a [fear status](#fear-and-morale-for-npcs-toolbox-row-w21)) attempts flight before attack.
Compare with checked integer arithmetic; do not round a percentage. Enumerate
ordinary legal adjacent NPC transfers inside the declared population area in
canonical direction order, using shared policy/work budgets. Choose the first
legal exit deterministically, with the declared zero animal fare, no player MV,
key use, RNG or clock advance. If none is legal, perform at most that ordinary
opponent attack. Flight transfers the same hound once, preserving injury and its
same held pelt, removes it from the encounter and records its slot's last-flight
clock in the same group. It creates no corpse, kill credit, loot or replacement.
Nonselected injured members wait only for their bounded rotating opportunity;
no extra timer or player Wait is introduced. Voluntary wandering stays suppressed
for active members and at the exact last-flight boundary; see
[composition](protocol.md#pack-encounter-and-flight-composition).

After departure/death, repair primary/cursor as above and narrate the new exact
primary. With no remaining members close once and cancel/complete the current job.
A hound's fatal sequence still writes only its own C3 slot and transfers its actual
pelt to its own public corpse. Player death closes the entire encounter before
same-body shrine return; no helper strikes the revived body. Player Flee retains
its existing standing, legal-exit, fare, RNG and budget checks, moves once and
closes the entire roster without retaliation. It is an immediate action when its
ordinary prerequisites hold, not an unconditional free escape. Outside combat,
all hounds are passive, so gear-free corpse recovery and immediate deliberate
retry of a surviving hound need no time gate. No behavior framework is required.

## D1 paid ferry and Sedge lesson (selected contract)

The first chapter ferry is an unattended rope ferry operated from an inspectable
boarding detail at the Boathouse and Fen Isle Landing. A successful outbound
crossing moves the living standing actor body from Boathouse to Fen Isle Landing
once, charges **2 pennies** to Mother Sedge's declared balance, and carries a
valid co-present following the child at no extra charge. The return moves body and
eligible follower from Fen Isle Landing to Boathouse for **0 pennies**. This is a
transport action, not an ordinary compass exit or a B8 `service@1` benefit:
that published command requires a co-located living NPC and its closed benefit
union has no movement case. The transport admission binds the exact endpoint,
destination, quoted fare and declared recipient. It reuses B3's exact two-party
resource transfer for the positive fare and the existing movement/escort transfer
consequences in one writer group. No MV charge or time jump is added; normal
authority elapsed preflight still applies. Crossing is not rescue credit.

The outbound fare is waived only when the actor owns an actual nonempty corpse
on the isle. Its current room custody and contained roots, including nested
descendants, are checked through the existing corpse/containment owner. An empty
corpse, someone else's corpse, a mainland corpse or client assertion cannot waive
payment. The recovery passage remains available at zero balance and with no
gear. A refused, stale or blocked crossing moves and charges nothing. Exact
receipt replay moves and charges once; unknown commits fence input until resolved.
Known exits and owned-corpse visibility in a dark Hut Loft obey B4; the isle
route must permit gear-free recovery of actual belongings from the Chapel Nave
death return. D1 does not move the shrine destination to Isle Shrine.

Mother Sedge stays reachable in Isle Hut at every hour. Her co-located, free
**Learn swim** dialogue choice uses C1's reserved `skill@1` acquisition owner.
It grants learned swim once, refuses an already learned new choice without
grant or charge, and survives death/reopen. Learning does not itself assert
current water qualification or open D6 bottom rooms. S27 may acknowledge this
existing lesson; it cannot gate it. No quest, discount, herbalism lesson, token,
schedule or island enemy is part of D1.

## Fast travel (toolbox row 32)

Fast travel is a [D1](#d1-paid-ferry-and-sedge-lesson-selected-contract) transport
route pair whose actions gate on the destination having been visited: each route's
`action` declares the policy `visited_count {room: <destination>, at_least: 1}`.
Transport admission already runs the action policy (the `use_transport` refusal),
so an unvisited destination refuses the trip with `invalid_state` and the boarding
detail's transport offer shows `available: false` with the same reason. The
departure waypoint needs no gate: the player stands there, and the start room
counts as one visit. Content declares `transport@1`, `knowledge@1` (visits are
recorded only with it; without it the compiler warns `VISITS_UNRECORDED`) and
`alternates@1` (owns `visited_count`). Nothing new in
schema, loader, compiler or kernel.

The trip is instant: it is the D1 transition (fare transferred to the recipient
NPC, body transfer, `entity_entered_room`, route narration) and the clock does
not move; it is never a clock skip. A trip as a job over real elapsed time is not
part of row 32 and needs an engine row. Fare, currency and waypoints come from the
cartridge; fares are per route. A stale quote refuses `invalid_target` and a short
purse `insufficient_resource`, moving and charging nothing. The Book adds no
element: the boarding detail shows the existing transport offer and its refusal.

Known limits: an unvisited route is shown as an unavailable offer with the
generic `invalid_state` reason, not hidden, and with no "you have not been there"
line. There is no map travel (picking a destination on the D10 map) and no route
list: one route pair per boarding detail. The compiler still refuses a route
between rooms joined by an exit, so waypoints are never neighbours. A trip is
refused while engaged, not standing or at hp 0, as the ferry is. The sampler is
`cartridges/fast_travel_sampler` (North Post and South Post, a lane between,
3 coins a ride to the carter).

## B8 Maud's immediate services (selected contract)

The [PM adoption](../decisions/pm-decision-b8-mauds-services-2026-10-05.md)
selects three all-hours services from the original living, co-located Maud at the
Drowned Lantern. Each accepted service immediately exchanges the exact quoted
pennies for its declared benefit in one proposal. A meal is eaten and a serving
of ale is drunk as part of that transaction; neither purchase creates an item
waiting for a later Eat/Drink. This deliberately replaces the provisional
purchase-then-consume recommendation and the historical hunger/drunk formulas.

Room grants one durable actor-scoped Boolean `lantern_bed_paid` for the current
save lineage. Its immediate consumer is the actual bed detail in Inn Rooms,
whose paid description and ordinary Rest offer become available. Renting changes
no position, rate, clock, HP/MV, slept fact, quest or dream state. A new rental
when already entitled refuses without payment. Only service writes its opted
entitlement fact; ordinary authored assignments cannot grant or revoke paid truth.
Ordinary unpaid Rest and all
upstairs, attic, cellar and corpse routes remain legal. Entitlement survives
death/reopen and has no night expiry or automatic renewal. B9 alone owns the
first qualifying actual accepted Rest at Inn Rooms after payment; earlier unpaid
Rest and rental are not retrospective dream credit. Already resting must Stand
then Rest for a new accepted transition; B8 adds no Rest event/dream writer.

Meal consumes one unit of Maud's finite nonregenerating meal-stock ResourceSpec
and grants its authored capped MV increment on the actor body. Drink consumes
one complete authored serving from the exact Maud-owned ale vessel's B7 liquid
row and grants its authored capped MV increment. Strict B7 last-serving refusal
applies: insufficient quantity never buys a partial drink. Exhaustion preserves
the same empty vessel shell. The shared service query proves original provider,
living actor/provider, co-location, exact service reference/quote, unowned room
entitlement or available stock and exact conserved funding. Positive MV headroom
is required only for meal/drink; room rental remains available at full MV.
Meal/drink at full MV refuse before charging or consuming. Near the maximum the
benefit caps; the displayed offer declares that cap. No HP/MA recovery, passive
hunger/thirst, intoxication, carrying acquisition, food issuance or restock job
is added. B7 water remains benefit-free and refill cannot introduce ale.

Service owns admission and lowering: payment uses B3's exact debit/credit query,
room uses existing fact assignment, meal stock uses exact resource debit, and
MV uses existing resource settlement/capped adjustment. Liquid owns the shared
pure exact-serving query/transition used for the provider-bound ale consequence;
service never calls another rule or fabricates an actor-owned Drink. All writes
share one writer group and query budget. Normal authority elapsed preflight,
scene/combat admission, freshness and receipt replay precede this work. S1 Talk,
accept/turn-in and earned chest/key remain reachable in every quest state;
services are separate direct offers, not a first-eligible dialogue replacement.

## Escrow custody (toolbox row 20a)

[Toolbox row 20a](../MECHANICS-TOOLBOX.md#ranked-toolbox): "inputs leave the player exactly once"; its sampler: "smith takes two ore once; a retry takes none". The archived seam is C3-M02 ([LATER-MECHANICS](../archive/LATER-MECHANICS.md)): two ore leave the player exactly once, and a crash or retry never leaves both the player's ore and the order. [Declarations](cartridge.md#escrow-declarations) govern it; the PM brief is in Beads `loka-kgd.124` (2026-10-13). Row 20a extends a [B8 entitlement](#b8-mauds-immediate-services-selected-contract): the order is the service-owned entitlement fact, and the accepted use also moves the authored inputs from the player's body to an authored custody room. Row 20b adds the timer, claim and cancel. The cartridge owns every number.

- **Declaration.** An `entitlement` benefit may declare `escrow {items, quantity, custody}`: `items` an identity set of 1 to 16 authored item refs (as the quest exchange's `outgoing`); `quantity` 1 to 16 and at most the number of `items`; `custody` a room.
- **Admission.** `transition` (`kernel/ts/src/mechanics/service/shared.ts`), after the quoted-price check, in this order: (1) the entitlement fact is not false: `invalid_state`, message `service.order_open` (`service.already_paid` stays for an entitlement without escrow); (2) the first `quantity` of `items` directly in the actor's body, in EntityId order (`selected`, `kernel/ts/src/mechanics/containment/stock.ts`); fewer: `not_owned`, message `service.missing_inputs`; (3) each selected item passes Give's protection check (`giveRefused`, `kernel/ts/src/mechanics/containment/shared.ts`): a protected item, or a container holding one, refuses `invalid_state`; a budget or cycle fault stays a fault; (4) payment as for every service (`insufficient_resource`, `service.unaffordable`). No step writes before all four pass.
- **Transition.** One proposal, one writer group: the payment, then one `entity.transfer` per selected item from the body to the custody room's EntityId, then the entitlement `fact.assign` true. A crash leaves all old or all new; a replayed invocation returns its stored receipt; a new invocation finds the order open and refuses before any payment or transfer.
- **Writer.** service@1 alone writes the entitlement fact (the existing B8 rule) and the escrow transfer.
- **Offer.** The GameView service offer calls the same `transition`, so it shows `not_owned`/`service.missing_inputs` and `invalid_state`/`service.order_open` exactly as an invocation refuses.
- **Silent.** No event beyond an entitlement's (outcome `service_used`, the service narration and the fact's existing `fact_changed`); no `item_dropped` or `item_acquired` for the inputs.
- **Known limits.** Inputs are only items directly in the body (not in a held bag, not worn); a container input carries its contents. The custody room is an authoring rule (sealed, no exits); nothing checks it. A [decay](#decay-toolbox-row-41) reaction `item.move` or a [replenish](#replenish-toolbox-row-19b) entry that names the custody room can move escrowed items. Nothing completes or cancels an order until row 20b: an order stays open. The marker is per character: one open order per service.
- **Opt-in.** `escrow` is optional. A cartridge without it keeps its bytes, hash, receipts and GameView; Chapter 1 declares none.
- **Book.** No new element: the offer reads as an entitlement ("label — 3p"); refusals use the existing service message path.
- **Traps.** None applies: no new job, event, op or save row (the containers and facts sections hold the result).
- **Sampler.** `cartridges/escrow_sampler`: a forge (entry) and a sealed vault (no exits); start clock 28800. The player has 10 pennies; the smith (0 pennies) offers `commission` for 3 pennies: `{kind: entitlement, fact: ordered, escrow {items [ore_a, ore_b, ore_c, ore_d], quantity 2, custody vault}}`. The four ore lie in the forge. With no ore, or one, the offer and a use refuse `not_owned`. Holding three, a use pays 3 and moves exactly two to the vault; one stays held; `ordered` is true. A retry, holding two again, refuses `invalid_state` and moves nothing. Broke (2 pennies), a use refuses `insufficient_resource` and moves nothing; a protected input (`give_allowed: false`) refuses `invalid_state`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: `escrow_sampler`; next row 20b (timer, claim, cancel), C3-M03 forge, row 24 bank deposits. Reads: the entitlement fact, body custody of the authored identity set, Give protection, the payer's balance. Writes: B3's resource transfer, `entity.transfer` body to custody room, `fact.assign` (existing ops). Writer ownership: service@1 owns the fact and the escrow transfer. Events, jobs, save rows: none new. Reused: B8 entitlement admission and its already-open refusal, B3 exact payment, the quest exchange's `selected`, Give's `giveRefused`, the conserved `entity.transfer` and its compose checks, the sealed-room sink of rows 19b and 41. New: the `escrow` field, two message keys, the transfers in `transition`, the shop-offer compiler check. Missing invariant: none (`one_container_per_item` and `containment_acyclic` cover the transfer). Atomicity: one proposal.

## Timed job claim and cancel (toolbox row 20b)

[Toolbox row 20b](../MECHANICS-TOOLBOX.md#ranked-toolbox); its sampler: the sword is claimable once the work job is done (3600 seconds in `escrow_sampler`), and a cancel before then returns the ore. The archived seam is C3-M02 ([LATER-MECHANICS](../archive/LATER-MECHANICS.md)): one job holds the inputs, and the player never ends with both the ore and the output. [Declarations](cartridge.md#claim-and-cancel-declarations) govern it. The PM brief is in Beads `loka-kgd.126` (2026-10-13). Row 20b adds a work timer, a claim and a cancel to an [escrow](#escrow-custody-toolbox-row-20a) order. The cartridge owns every number: the duration and the output.

- **Declaration.** An `escrow` may declare `ready_after` (integer seconds, 1 to 31536000) together with `output` (an item authored lying in the custody room). An escrow without them behaves as row 20a. Two new service benefit ops, `{op: "claim", service}` and `{op: "cancel", service}`, name a commission service whose escrow declares `ready_after`. Each sits on its own service definition with its own action, provider, price and texts.
- **Job.** An accepted commission (row 20a's transition) whose escrow declares `ready_after` also schedules one engine job in the same proposal. The job is `job {kind: "order", key: <commission service key>}`, due at now + `ready_after`, with its id taken from the first IdSource ordinal (service@1's rule, `kernel/ts/src/mechanics/service/rule.ts`). It runs on the logical clock like every engine job: real elapsed delivery or Wait reaches it. Nothing new skips time ([owner decision](../decisions/owner-decision-background-time-2026-10-03.md)). When due, schedule@1's `run_job` completes it and writes nothing else (`kernel/ts/src/mechanics/schedule/rule.ts`).
- **Commission.** A commission whose escrow declares `output` also refuses, after its order-open check and before its inputs, when the output is not directly in the custody room: `not_found`, `service.no_output`. No order opens that could never be claimed.
- **Ready.** An order is open while the commission's entitlement fact is true. It is ready when it is open and no `order` job of that service is pending. There is no third marker value and no new fact.
- **Claim.** `transition` (`kernel/ts/src/mechanics/service/shared.ts`), after the quoted-price check, checks in this order:
  1. The commission's fact is false: `invalid_state`, `service.no_order`.
  2. An `order` job of the service is pending: `invalid_state`, `service.not_ready`.
  3. The output is not directly in the custody room: `not_found`, `service.no_output`.
  4. The claim's own payment, as for every service.

  Accepted ops: the payment, then `entity.transfer` of the output from the custody room to the body, then `fact.assign` of the commission's fact to false. The inputs stay in custody: they are spent.
- **Cancel.** The checks, in order:
  1. The commission's fact is false: `invalid_state`, `service.no_order`.
  2. No `order` job of the service is pending (the order is ready): `invalid_state`, `service.ready`. Claim instead.
  3. The cancel's own payment.

  Accepted ops: the payment, then one `entity.transfer` from the custody room to the body for each of the first `quantity` escrow `items` directly in custody, in EntityId order (`selected`), then `fact.assign` false. The commission's fee is never returned. The job stays pending. When due it completes and writes nothing, so a re-order can never be ready before its own job: any job left by a cancelled order was scheduled earlier with the same `ready_after`, so it falls due first.
- **Offer.** The GameView offers of commission, claim and cancel call the same `transition`, so each shows the refusal its use would get.
- **Atomicity.** One proposal each. A crash leaves all old or all new. A replayed invocation returns its stored receipt; a new claim after a claim finds the order closed (`service.no_order`).
- **Writer.** service@1 writes the entitlement fact, the transfers and the job schedule; schedule@1 completes the job.
- **Silent.** No event beyond a service's own: outcome `service_used`, its narration and the fact's `fact_changed`. No `item_acquired` for the output or the returned inputs.
- **Known limits.**
  - Jobs carry no actor, so there is one open order per service in the world. Local story has one character.
  - A cancelled order leaves one inert job row until its due time.
  - The output is one authored item. After a claim, the commission refuses `not_found`, `service.no_output` until the output lies in custody again, so the sampler's commission completes once per world.
  - Cancel returns `quantity` of the authored inputs lying in custody, in EntityId order. After an earlier claim, those may be the spent instances rather than the ones this order took; the items are identical. If some were moved out of custody, cancel returns fewer and still closes the order.
  - Cancel never returns the commission's fee: a refund would adjust the currency twice in one use (loka-wxnpc).
  - No quality from a check (C3-M03 forge, later).
  - A reaction or replenish naming the custody room can still move the items (row 20a limit).
  - The output moves to the body without a carry check.
  - Claim and cancel cost at least 1. The schema price minimum is 0 since the barter (row kgd.70), but the compiler refuses price 0 at `.price` for every benefit except an escrowed entitlement.
- **Opt-in.** `ready_after`, `output`, `claim` and `cancel` are optional. A cartridge without them keeps its bytes, hash, ids, receipts and GameView. Chapter 1 declares none.
- **Book.** No new element: two more service offers.
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) holds: due times are on the logical clock. One new job kind; no new save section, op, event or command.
- **Sampler.** `cartridges/escrow_sampler` gains `schedule` and `real_elapsed`, and the smith's commission gains `ready_after 3600, output sword`. The sword lies in the vault. The smith also offers `claim` and `cancel` at 1 penny each. Write C0 for the fresh clock 28800.
  - Commissioned at C0 (3 of 10 pennies): the ore is in the vault, `ordered` is true, and one `order` job is due at C0+3600.
  - At C0+3599, claim refuses `invalid_state`/`service.not_ready`.
  - At C0+3600, claim pays 1: the sword is held, the ore stays in the vault, `ordered` is false. A second claim refuses `service.no_order`; a second commission refuses `not_found`/`service.no_output`.
  - In a second world, cancel at C0+1800 returns the two ore and keeps the fee (6 held: 10 - 3 - 1). A second cancel refuses `service.no_order`; a cancel after ready refuses `service.ready`.
  - Re-ordered at once after a cancel at C0+1800, the order is not ready at C0+3600 (the cancelled job's due time) and is ready at C0+5400.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `escrow_sampler` (one smith: commission, claim, cancel). Later: C3-M03 forge, W11 trade jobs, G10 letters.
  - Reads: the entitlement fact, pending job rows, custody contents.
  - Writes: B3's resource transfer, `entity.transfer`, `fact.assign`, `job.schedule`, `job.complete`. All are existing ops.
  - Writer ownership: service@1 owns the fact, the transfers and the schedule; schedule@1 completes the job.
  - Events and save rows: none new beyond the job row in the existing jobs section.
  - Reused: the row 20a transition and escrow, service offers, engine job scheduling and the wage job's dispatch shape, `selected`.
  - New: the `order` job kind, two benefit ops, two escrow fields, five message keys.
  - Missing invariant: none (`one_container_per_item` and `containment_acyclic` cover the transfers).

## D2 held books and public Priory (selected contract)

Installed under [PM adoption](../decisions/pm-decision-d2-priory-books-2026-10-05.md),
D2 completes the ten public Priory rooms through the reciprocal
[authored route](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#d2-public-priory-and-book-authoring). Movement retains
its ordinary cost and position rules; no key, light, topic, bell/faction outcome,
NPC schedule, fare, water skill or time window gates this extension. These are
safe walking rooms, not a new hazard. Aldric remains public in Chapel Nave;
S2/S4/Q3 and Wick's S9 stay independently usable. Study's ledger is descriptive,
never a second Peg ledger. Future private gate/crypt and far Scan are excluded.

A readable item declares one authored text and at most one declared topic. The
existing actor-bound Read command accepts the exact original book only while
it is directly held by that actor's body or reachable inside an open chain of
held containers. Reuse the bounded custody walk and actor/body lookup, sharing
one command query budget. A closed or locked ancestor, ground/room custody,
foreign holding, worn-only custody or corpse custody does not qualify; a declared
book outside this held reach refuses `not_present` before narration or grant.
Unknown/non-readable targets remain `invalid_target`. Projection and raw admission
use the same eligibility. Take, Look/Examine, opening details, text rendering and
ordinary notice Read grant nothing. No keyword or same-key object substitutes
for the original target identity and pinned definition.

Accepted book Read narrates its one declared text and lowers the optional topic
grant through [B6's declared Boolean mapping](#s4-all-hours-wisp-b6-selected-contract).
Readable owns the text; topic lowering owns idempotence; facts owns the knowledge
write. Already-known Read still narrates, but adds no second grant/write. RNG and
logical duration remain unchanged; authority elapsed preflight and schedules keep
running. Ward from either lawful source enables the same public Aldric ward
conversation; Bell is a real known-topic entry, not Q3 activation, permission,
resolution or spell acquisition. No quest, faction, resource or skill is awarded.

Dropping/storing/giving a book moves its real identity and never unlearns a topic.
Death preserves knowledge and puts the actual held books in ordinary owned-corpse
custody; gear-free shrine routes permit recovery, then ordinary Take/Read. Optional
books given away need no replacement or mint and cannot strand a required path.

## S10 Lantern Rest and dream (B9 selected contract)

The [PM adoption](../decisions/pm-decision-b9-lantern-dream-2026-10-05.md)
extends position/scene/quest at this first consumer. The first accepted actor-owned
`rest` transition at actual `inn_rooms`, with B8 `lantern_bed_paid=true` and
`slept_at_lantern=false`, sets that declared player fact true and activates the
actor's sole S10 instance in the same proposal. This is causal post-payment
credit: unpaid earlier Rest, rental, Sleep, menu/display, elapsed time, reopen,
refused already-resting Rest and another actor's transition never count. Payment
while already resting requires a new accepted Stand→Rest. No wait for night,
MV deficit, elapsed sleep duration or chapter/quest prerequisite is required.

Position emits typed `rested {body_id, room_id}` only after the actual accepted
transition and old-rate settlement; actor/scope/root cause identify that exact
occurrence. The consequence reads the causal hydrated prefix, including paid
eligibility, actual body/room and prior position, not today's unrelated last
receipt. Reaction owns the guarded first-Rest fact/quest activation; scene owns
its checkpoint start. Shared delivery ordering, query/output budgets and one
writer per target apply. No named Lantern switch or second Rest writer belongs
in position. The room/fact/quest/scene binding is cartridge data.

S10 has no failure/repeat/abandon reward path. Its current-state objective is
`dream_seen=true`, but only the exact acknowledged dream end may set it and
resolve S10 with outcome `acknowledged`. First Rest starts one durable dream
checkpoint at beat1 in that same proposal. Confirmed presentation opens only
when safe; another interaction defers presentation, never the saved start.
Resume at the actual bed reads this checkpoint. No second Start command, armed
fact, queue or timer is required.

Extend scene@1 only with this bounded `presentation_only`, room-anchored subset:
three narration beats, one two-option scene-owned choice, one selected final
narration and final acknowledgement/end. Reuse reserved scene cursor facts and
existing choice rows, adding the exact scene source/beat/actor/anchor binding.
Continue at beat3 atomically advances to choice4 and opens its one ChoiceRow;
Choose atomically resolves that row and advances to the selected final beat5.
The choice persists `follow_fox` or `wake`; both reach the same memory consequence.
Neither is movement or sleep. No ambience entity, map, body, inventory copy,
spatial SceneSpace instance or arbitrary consequence/script interpreter is built.

A presentation-only checkpoint does not replace the ordinary ActionSet or count
as a running modal scene. Its choice is offered only through its dream detail,
not as an ordinary pending dialogue choice; it neither blocks another dialogue
nor overwrites one (its Choose and Continue close an open one first). Close returns to the real bed/World without a gameplay write.
A saved checkpoint is resumable only by a living actor at its exact room anchor,
with no encounter or modal. An open ordinary conversation does not block Continue: Continue
ends it first, as Leave would, in the same decision (owner ruling 2026-10-09, loka-x6t.5;
`mechanics/scene/sequence.ts:42`); the dream's own choice ends it first the same way (owner
approval of loka-x6t.10, 2026-10-22).
Travel, damage/return or
another modal makes presentation unavailable, preserves the beat/branch, and
leaves normal Stand/Flee/movement/recovery available. Return legally and Resume;
no teleport, immunity, time pause, rerun of first Rest or mandatory dream screen.

Every fresh Continue/choice binds the shown scene, beat and exact choice occurrence
where applicable; direct Command and projected admission agree. Final Continue
requires the selected final line in the safe anchor context. It atomically ends
this scene, assigns `dream_seen=true` and resolves only the bound S10 once. This
Boolean is the durable local memory `player.dream_seen`; no second export marker,
`prologue_completed` point/report, account transfer or numerical reward is added.
Exact accepted replay retains its receipt before current-state admission; new
stale controls cannot skip a beat, change the branch or repeat the consequence.

The compiler validates the dream scene. It requires `position@1`, `scene@1`, `quest@1`,
`dialogue@1`, `reaction@1`, `fact@1`, `resource@1`, `death@1` and `service@1`. Its Rest trigger names a room detail whose bed entitlement is the trigger's
entitlement, which a service benefit produces; entitlement and credit are distinct player-scoped
Booleans defaulting to false. Its steps are exactly three narrations, a choice of two distinct
options, a branch, an acknowledgement and an end. The end resolves the trigger's quest and
assigns exactly one player Boolean true, neither the credit nor the entitlement. The quest's
objective is that fact's current state equal to true, and the quest has no offer, repeat,
deadline, exchange or patrol. No other presentation-only scene owns the same credit, quest or
memory fact, and no dialogue or reaction activates or resolves the quest. Its title,
description, narrations, prompt and choice texts are declared text keys.

## D4 homes, finite apples and Eat (selected contract)

**D4 source contract.** [PM adoption](../decisions/pm-decision-d4-homes-orchard-2026-10-05.md)
selects the [chapter declarations](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#d4-homes-and-orchard-declarations).
The orchard detail reuses B5 Harvest over three actual authored item identities.
Stock is their direct orchard custody, including lawful Drop/Take; no stock row,
resource node, random roll, regrowth job or seasonal availability gate is added.
Gareth and Ada use ordinary schedules and flavor dialogue, with no repair service
or required waiting. The mother remains at Ferry Landing. Cottage and Green variants
read the exact committed child enum; they do not move or create the child, complete
an escort, write a child outcome or claim that the child is in the cottage.

D4 is the first held-food consumer. B8 supplies resource recovery semantics;
`food@1` owns `consume
{actor_id, item_id}` (formerly `eat`, [Consume](#consume-loka-kgd209)) and accepted `eaten {item_id}`. Admission requires the exact
opted edible item directly in the living actor's body and positive headroom in
its declared recovery pool. An unknown item is `not_found`, a nonfood target is
`invalid_target`, indirect/foreign/room/spent custody is `not_owned`, and no
headroom is `invalid_state`. Existing scene/combat admission wins. At the admitted
clock, settle recovery and use checked arithmetic to cap the authored positive
increment at the current maximum; atomically transfer the same item to terminal consumed custody and
adjust the pool in one writer group. D4 adds no currency, time skip, RNG, hunger, HP
healing, acquisition event or new consumable issuance.

The compiler requires `food@1`, `containment@1` and `resource@1` for an edible item. Its recovery pool is
the MV resource with a positive standing regeneration rate. An edible item is never a container
and declares no capacity, slot, weapon, block chance, fuel or vessel. Its `label` and
`narration` are declared text keys.

Ordinary transfer alone cannot express consumption: existing destinations retain
recoverable custody and permit a later transfer back. There is no installed item
removal or spent-item pattern; erasing an authored identity would also weaken
identity/receipt validation. Add terminal custody rather than weakening the
existing one-container invariant. The missing primitive is one reserved
roomless consumed holder per food-enabled world, minted after existing slot
holders in the fresh allocation order and recorded as known kind `consumed`.
It has no body/room parent, capacity limit, public entity definition or actions.
Existing `entity.transfer` retains each food identity and one-container invariant;
food alone admits direct-body to consumed transfer. No transfer out is lawful,
and nonedible items cannot enter. Containment queries terminate there, deriving
no inventory, room presence, reach or carried mass. Do not implement this as an
invisible room, NPC, mutable narrative fact, deleted item or second stock ledger.
Immutable known-entity metadata tags the holder `consumed` and each opted item
`edible=true`. Generic transfer composition rejects any consumed source and admits
consumed destinations only for an opted item directly transferred from a known body.
The food rule alone admits that transition for its command actor and capped recovery.
The foundation validator and independent precondition checks enforce the terminal subset;
literal fixtures cover it.
Projection and execution share one budgeted pure admission query, including exact
keyed-action admission. Ordinary uneaten food custody and death remain unchanged.

## Consume (loka-kgd.209)

One command, `consume {actor_id, item_id}`, owned by `food@1`, replaces Eat and Drink; brief and decisions in Beads `loka-kgd.209`. The verb a player sees (Eat, Drink, Quaff, Apply) is only the item's authored `label` and narration line.

- **Effect block.** Any consumable declares the same optional effects, at least one present: the restore (`resource` and `amount`, both or neither, the existing flat pair, so the hash tag stays), `cures: [status]` and `applies: [entry]`. An edible item declares them in `edible` ([D4](#d4-homes-finite-apples-and-eat-selected-contract)); a liquid kind declares them in its `LiquidDefinition` ([B7](#b7-well-and-waterskin-selected-contract)). One runtime function applies the block for both: settle and cap the restore, end each active cured status, then land each applied status through `statusStep` (row 1), in one writer group with the custody or vessel change.
- **Targets.** An edible item moves to terminal consumed custody, as Eat did; receipt `eaten {item_id}`. A vessel item is drunk by liquid@1's own admission (held vessel, one serving, no partial last serving); receipt and event `drank {vessel_id, kind, quantity}`, so a reaction on `drank` keeps working. `consume` on a vessel needs `liquid@1` as well (UNDECLARED_CAPABILITY otherwise); a cartridge with `liquid@1` and Drink adds `food@1`.
- **Admission.** Refusal codes are D4's. At the pool maximum eating an edible is admitted only when a cure ends or an applied status lands or refreshes (not `immune`); otherwise `invalid_state`; a vessel is drunk whenever liquid@1 admits it. This replaces hs-5's "newly land" rule, so a second meal while Well fed refreshes it.
- **Buffs.** status@1 stays the only home of temporary effects. One row per holder and status: a repeat refreshes to the later of its current end and now plus this application's duration, never stacks. No percent or hp-maximum modifier (loka-kgd.50; hs-5's gate holds). **Fork F2 (PM):** an `applies` entry is a status ref or `{status, duration}`, the duration overriding the status's own, so a cooked meal lasts longer than bread with the same status. **Fork F1 (PM):** a status may tick more than one resource (`ticks: [{resource, per_tick}]` in place of the single pair), so Well fed speeds both hp and mv.
- **Bandage.** Not folded: it treats a bleed, not a status, and is skill-gated (C5).
- **Spell reagents (loka-kgd.83).** Not covered by consume: a reagent is spent by a cast, not consumed by its holder. What remains is the craft path: TS already runs `crafted()` for a cast (`kernel/ts/src/mechanics/scripted_action/rule.ts`); the Elixir compiler refuses craft on a spell (`lib/loka/content/replenish.ex` `misplaced/2`). Lifting that gate for a consume-only craft is a small separate slice.
- **Book.** No new component: the inventory line's action shows the item's label. Same-kind items are one line each today (`CarryingPage`); grouping with a count is a designer item, not built here.
- **Opt-in.** Every field is optional; Chapter 1 declares none.
- **Sampler.** `cartridges/fed_sampler` (Beads `loka-vduxr.61`; text `~`): hp 5 of 20 and mv 50 of 100, no regen. Bread applies `well_fed` (hp +1 and mv +5 every 1200 for 3600), the stew `{status: well_fed, duration: 7200}`, the waterskin's water `refreshed` (mv +5 every 600 for 1800); a tick lands strictly before the end, so bread gives 2 ticks and the stew 5.
- **Composition record.** Consumer: the showcase (meals give Well fed, drinks give Refreshed; numbers are cartridge settings). Reads: the effect block, status definitions and rows, liquid rows, the restore pool. Writes: `entity.transfer` to the consumed holder or the vessel's liquid change, the resource adjust, `status.transition`. Events: `drank` (existing). Jobs and save rows: none new. Reused: D4 custody, B7 serving rules, row 1 `statusStep`, hs-5's hp-max gate. New: the `consume` command, the liquid effect fields, the forks' fields if chosen. Missing invariant: none. Installed kernel 1.154.

## D5 dry Deep Fen exploration (selected contract)

Selected under the [D5 PM adoption](../decisions/pm-decision-d5-deep-fen-2026-10-05.md).
Five optional rooms reuse ordinary reciprocal movement, detail Read and Q2 escort.
[Cartridge authoring](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#d5-deep-fen-route-and-details) declares the exact
route. Every new room is dry traversable ground and naturally lit at all hours,
including the shallow fox den; none declares `dark_description`. No swim, tide,
light, time, topic, bell, faction or quest gate applies. The existing B4 dark-room
rules and B6 glow exception remain unchanged elsewhere.

A following original child travels on these ordinary edges. Fatal player death
leaves that same child separated in the actual death room; the gear-free shrine
route must expose ordinary Talk/Rejoin there, then permit the existing
rescue. A reachable owned corpse alone does not prove a reachable child: darkness
would conceal the ordinary NPC even though B4 reveals the corpse. No new NPC
visibility exception, escort teleport, replacement or schedule is selected.

The ward stone is a fixed ordinary readable detail: Read narrates its authored
inscription only and Examine describes the stone. Neither grants a Ward/Bell
topic, Q2 credit, branch choice, relationship or item. The original protected
`vesper_message` remains the sole Q2 message with its existing custody, transfer
and mother admission. No D5 operation changes Q2 facts or evidence. Landscape
prose adds no far Scan, fish interaction, crow holder, drift or bottom-room access.

<a id="d6-water-depths-and-owned-corpse-recovery-selected-pending-implementation"></a>

## D6 water depths and owned-corpse recovery (selected contract)

The [PM decision](../decisions/pm-decision-d6-water-depths-2026-10-06.md)
selects optional `well_bottom` and `pool_bottom` below Well Shaft and the dry
Black Pool bank. Rescue/bell stays dry and open all hours. Sedge's free D1 lesson
provides acquired swim before S27. Descending requires currently usable learned
swim, load≤6000g with nested/worn mass counted once, living/standing/out of
encounter and MV≥10. Refuse a bound following child without moving or separating
either actor. D1 retains vacuous skill qualification; no CON/DEX gate,
roll, percentage, tide or new lesson. Entry debits 10 MV instead of ordinary fare.
Living actors below surface for 0 MV regardless of current skill/load/MV/posture/
light. Both directions use existing `move` and normal room-entry evidence.

One water occupancy generation binds one absolute submersion deadline and one
due job. The selected chapter duration is in [cartridge](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#d6-bottom-rooms-and-water-tuning-selected-contract).
There is no periodic drain: MV 0 alone never drowns, and ordinary fractional
resource recovery remains unchanged. Surface and every death invalidate water
occupancy; stale/canceled/re-entry jobs cannot affect a later occupancy.
At or past the deadline, before admitting an action at equal logical time,
the current water producer lowers positive HP to 0 and invokes the existing
same-body fatal sequence atomically. Death carries typed drowning, null killer/
credit, one actual corpse/held-worn roots/descendants and Chapel return. Ordinary
elapsed settlement and cold reopen cannot grant a fresh deadline or skip expiry.
A captured underwater Up reservation binds its original occupancy generation.
If elapsed preflight expires or invalidates that generation, return `stale_view`
with the body at Chapel and one corpse; never reinterpret it as a Chapel exit.
Ordinary time settlement that retains the same occupancy does not block Surface.
No second clock, wetness, drift, ghost mode or global movement rewrite.

At Chapel, `recover_corpse` reaches only an actual nonempty actor-owned corpse
currently in `well_bottom` or `pool_bottom`. Transfer its actual direct corpse roots to
held body custody in one proposal; preserve descendants and empty corpse
identity, allow forced overload, never auto-equip/copy or restore rewards/
deadlines. Foreign/forged/empty/non-underwater corpses cannot yield belongings at Chapel.
Where the corpse lies, the same command [takes everything back](#taking-your-things-back-loka-dsq9y3). Ordinary physical corpse recovery remains available, including D1's fare-waived
isle return. No general remote Take or replacement-gear system.

The compiler validates `world.water`. It requires `water@1`, `skill@1`, `resource@1`,
`schedule@1`, `death@1`, `containment@1`, `movement@1` and `position@1`, the `real_elapsed`
time policy, the world's death and carry settings and an `hp` resource whose minimum is 0 (drowning lowers
HP to 0; loka-kgd.219). Each route's surface room has a down exit
to its bottom and the bottom an up exit back, neither through a barrier, and a bottom has no
other exit. No room belongs to two routes. The swim skill is a declared skill, and the warning
and drowned texts are declared text keys.

<a id="d9-village-consequences-and-prior-study-access-selected-pending-implementation"></a>

## D9 village consequences and Prior Study access (selected contract)

**Selected D9 contract.** The five valid terminal pairs are
`rescued/prior`, `rescued/fox`, `stays/prior`, `stays/fox` and `lost/prior`.
`lost/fox` remains invalid. Child and bell quest owners alone write their
terminal facts. The mother, Maud, the Green, Aldric, Vesper and Sedge read
those committed facts for distinct authored responses; reading or rendering
never changes them, reopens an ending or pays a reward. A missing child or
unknown allegiance retains truthful search/base text.

The actual accepted bell occurrence emits one committed cue for the actor's
observer frame only when it is in the chapter's declared audible area. In the
installed single-body chapter this frame is Belfry; other room eligibility is
proved with controlled projection frames over that occurrence. The
cue retains its event/command cause, actor, room and logical time; a later
Look, Read, reopen or travel cannot generate another sound. The ordinary bell
scene remains the initiating actor's immediate narration. Reed Path and Mire
may describe flood after the bell, but their dry exits, rescue and corpse routes
stay passable.

The bell suppresses Fen hound spawning and aggression for the cartridge's
172800 game seconds from the accepted occurrence. Existing hounds remain
living, present and loot-free; any open hound encounter closes without an
attack/reward and cancels its current round. Suppressed population jobs
advance harmlessly. At the exact deadline normal bounded population resumes
from actual living count and current generation, with no accumulated spawn
debt or duplicate job. Sedge's hostile/warm response never disables her
existing lessons or recovery route.

Fox allegiance restricts only **Nave west → Prior Study** ingress. The shared
barrier state remains unchanged and no door Open/Unlock bypass is invented.
Ordinary ingress refuses `exit_closed`. The owning living actor may enter when
an actual actor-owned corpse is still in the Study with at least one direct
item root. The opposite **Study east → Nave** exit always admits ordinary
movement (subject to unrelated normal life/posture rules); taking the corpse's
last root removes the ingress exception on the next decision. There is no
remote Study recovery, duplicate item, item teleport or resurrection. The
public Nave and Aldric's S2 turn-in remain accessible. The gate does not close
Bell Tower, Belfry or any mandatory route. See the [D9 decision](../decisions/pm-decision-d9-village-reactions-2026-10-06.md).

## D12 practical skill consumers (selected contract)

The [D12 decision](../decisions/pm-decision-d12-practical-skills-2026-10-06.md) selects the first herbalism and haggle consumers; [chapter declarations](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#d12-practical-skill-declarations) own all fees, starts, qualification thresholds, yields and price tuning. This extends C1 acquisition/qualification, B5 finite custody and B3 conserved exchange, without a new skills framework.

Original living, co-located Sedge and Peg teach their respective skills through bound Talk/Choose, typed `skill.acquire` and conserved `lesson_payment` in one proposal. Acquisition is independent of current qualification. Already acquired refuses before any new fee or grant; exact invocation replay returns the existing accepted receipt. Lessons are optional and all-hours; neither learning nor either benefit gates ferry, recovery, ordinary Harvest, S9 or chapter completion. Sedge's existing free swim choice remains separate and available.

The existing Willow Shade patch opts into careful Harvest. Read current acquired/qualified/usable through the skills query; only usable herbalism permits the careful method. Select the authored number of distinct lowest lexicographic eligible EntityIds still directly held by the patch's room. Reject too few eligible IDs or combined carrying overflow before any transfer, event or allocation. Reuse the shared finite selection and `carryingExchange` query/budget, not independent checks against the original load for each incoming item. On success, transfer every selected identity room→actor body in one writer group and emit exactly one `item_acquired` event per transfer. Drop, storage, ordinary Take, S9 and death retain those same IDs. An omitted method retains ordinary one-item Harvest with no skill prerequisite; careful refusal cannot remove that legal ordinary route. No stock row, mint, regrowth or Herb Garden node is introduced.

Peg's opted Buy quote uses current usable haggle after normal elapsed settlement. The effective quote is `max(minimum, floor(base_buy × numerator / denominator))` when usable, otherwise the authored base; Sell stays authored. The existing shared shelf/admission query supplies the effective price for display, exact invocation and execution. `quoted_price` must equal that current effective price before conserved currency/item transfer; stale cheap or dear quotes refuse without silently changing the charge. Recheck all B3 provider, item, custody, balance/overflow and carrying admission. No RNG, daily counter, reserved price, token, extra ledger or stock replacement is added. Qualification is derived at use and never stored; failed qualification never erases acquired membership.

<a id="d7-bounded-deer-and-delayed-sight-flight-planning-contract"></a>

## D7 bounded deer and delayed sight flight

[D7 decision](../decisions/pm-decision-d7-deer-2026-10-06.md) composes three one-slot C3-style populations, not a new ecology. The [cartridge declarations](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#d7-deer-declarations) own all numbers and allowed rooms. Each living member is the original saved identity of its current slot generation; death alone makes that slot eligible for replacement and transfers its one held hide to its actual corpse. No sight, flight, arrival or render path births a deer, grants rat credit or produces loot.

The first sight of a living deer on player entry binds one current one-shot job to that exact member and generation, due at sight clock plus the declared delay. A population due job that checks and transfers a deer into the player's current room binds or resets that sight job in the same writer group, using the exact transfer and population-job occurrence as cause; it needs no new generic arrival event. A later sight before dispatch replaces the pending occurrence and its deadline. At dispatch, revalidate current job, generation, life, player/deer co-location and legal adjacent destination in the plan's two-room area. Transfer the original deer once, preserving HP and hide. While an encounter is open, sight closes it and cancels its pending round. A round due at the same clock runs first; if the deer survives it, sight closes the encounter that round advanced ([sight flight](protocol.md#sight-flight-composition)). A missing legal exit, stale sight or departure completes sight harmlessly and leaves any live successor round pending; a fatal round cancels its bound sight job. No damage, corpse, loot, credit, clock jump or RNG accompanies flight. Combat begun before the deadline remains legal; the pending job does not make a present deer untargetable.

The plan's ordinary wander still skips engaged members and the member transferred by sight flight at that same clock, using C4's last-flight guard. At equal deadlines the round runs, then sight, then the plan ([order of one instant](protocol.md#order-of-one-instant)): a fatal round cancels its bound sight job, and a deer that fled is skipped. No global sight scan or per-hound job is added.

## C5 hound bleeding and bandage (selected contract)

[C5 decision](../decisions/pm-decision-c5-bleeding-bandage-2026-10-06.md), [chapter values](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#c5-bleed-and-bandage-declarations), [composition](protocol.md#bleed-and-bandage-composition), [recovery](save.md#bleed-and-bandage-recovery) and [Book](book-ui.md#live-combat-response-m6-a) govern this one real effect. C3/C4's existing hound damage, C1's acquired/current qualification, B5's real finite bandages and D4's terminal consumed holder are the producers and primitives. The generic status interpreter of [toolbox row 1](#status-effects-over-time-toolbox-row-1) runs beside C5 and does not replace it.

Only an actual C3 hound's positive HP loss to the surviving player body during its combat opportunity applies bleeding. Miss, successful defense, clamped zero loss, fatal hit, other opponents and forged event/name matches do not. The existing combat writer group adds one typed body/effect instance with source hound identity, generation, `ends_at`, `next_tick_at` and current owned job. A second qualifying hit while active refreshes `ends_at = now + authored duration` but retains the generation and pending next tick; it neither stacks nor postpones that tick. A new application after cure/expiry uses a fresh generation. The hound's later death or flight does not cancel its already inflicted effect.

At a current tick strictly before `ends_at`, lose the authored fixed HP amount, clamped by current HP, through the existing resource/death sequence. Schedule the next tick if it is strictly before end, otherwise schedule one expiry delivery at end; expiry removes the active instance without damage. Every due job rechecks body, generation, current job, life and time. Cure/expiry/death inactivate the instance and cancel or complete its work in the same writer group; the retained generation makes stale jobs harmless. Player death clears this bleed before same-body Chapel return and closes the entire pack encounter. Equal-time jobs run in the [order of one instant](protocol.md#order-of-one-instant), the [round before the bleed](protocol.md#bleed-and-bandage-composition). Each delivery revalidates the hydrated prefix. Already-due work settles before player treatment at the same clock.

Wick's optional all-hours bound lesson uses C1 `skill.acquire`; acquisition is permanent, while use requires current qualification. Exact held bandage treatment is immediate, costs no HP/MA/MV or clock, spends no combat round/opportunity and gives no HP. It atomically transfers that one item to D4's terminal consumed holder, removes the current bleed and cancels its job, then returns a typed result. Refuse without any change if the actor is dead, unlearned/unqualified, another body/effect/generation is targeted, the bandage is not directly held and opted in, or the selected bleed is absent. Normal prerequisite due settlement can cause that last refusal. No remote, nested, worn or corpse-held treatment; retrieve the bandage through ordinary custody first.

Amend the focused combat ActionSet for this exact bandage command after shared ordinary action composition. It may be offered and admitted during an open encounter together with Flee, Stand, Look and Scan. Other item actions, scripted actions, movement and equipment remain excluded; a raw command or alias cannot widen the exception. Treatment leaves the encounter and pending initiative intact. Flee remains immediate under its existing prerequisites. No required story path, death recovery or owner save depends on teaching, stock, waiting or UI polish.

<a id="d10-discovered-places-observations-and-knock-selected-pending-implementation"></a>

## D10 discovered places, observations and Knock (selected contract)

D10 is installed in the [current bundled chapter](cartridge.md#current-bundled-chapter).

Map knowledge belongs to the character. A new character knows only the entry room. An
accepted body entry adds the destination room once, in the same proposal as its real
transfer (with `alternates@1` locked each later entry also counts it, [visit tiers](#narration-variety-and-visit-tiers-toolbox-row-w7)); this includes a paid ferry, a water surface move and a death respawn. Looking,
adjacent sight, a refused or stale move and opening Map do not visit a room. The visited
relation is monotone for that character and never grants an exit, changes a barrier or
teleports an actor. The view joins visited room identities with static cartridge map
positions and actual exits; it shows a connection only when both ends are visited. A
visited connection outside the actor's current room is only a known static link, not a
promise of current traversal. Only exits from the actor's current room show live
availability from ordinary Move admission, including the D9 Study ingress rule. No
remote admission simulation or automatic travel is selected.
Each visited room also lists its unexplored stubs: every exit toward a placed room that
`sight`'s `hidden` rule leaves visible to that actor and whose destination the actor has not
visited, as `{from, direction}` with no destination
id, title or coordinates, so the map draws a line to an open dot and leaks no hidden face
(loka-6bmd). Composition record: consumer the GameView map; reads the visited relation,
room exits and `hidden`; writes, events, jobs and save rows: none new; reused the
`sight` visibility rule (`hidden`) and the link scan; new: the `UnexploredExitView`
def. Installed kernel 1.127.

`where {target_id}` resolves an exact currently **visible and present** NPC or a previously
observed exact NPC ID belonging to this character. `Here` requires the same current
visibility gate as Look and direct target admission, whether the request arrived as a
raw ID, alias or touch selection. A co-located NPC hidden by darkness or another
visibility rule is not `here`: use the actor's saved last observation, or `unknown`
when there is none. A prior observation reports its **last observed** room and logical
time, never its live location. The observation is recorded only at a successful body
entry or an accepted `look` in the actor's current room, for NPCs actually visible
to that actor at that point; `look {target_id}` also observes its actual visible target.
Recording an unchanged observation need not write a row. An unobserved, ambiguous or
unresolvable name reveals no remote identity or location. Observation does not imply
current presence, route availability or room visitation beyond the actor's own entry.
An NPC hidden by darkness or another visibility rule cannot be observed.
`where` itself is read only. It uses existing exact keyword/alias and ambiguity rules,
extended to the actor's remembered IDs without leaking unknown candidates; touch passes
the chosen ID. No schedule prediction or global tracker is selected.

`knock {direction}` is offered only for a physical barrier on an exit from the actor's
current room whose content declares a response. It resolves the same exact exit/barrier
identity as the existing door verbs. A knock produces the authored local response as
an accepted, receipt-bound narration with no barrier transition, actor movement,
payment, quest or fact mutation. It remains usable whether the physical door is open
or closed. A missing, remote or undeclared door refuses. The response cannot bypass
the D9 Prior Study ingress predicate, which is not a physical barrier. The chapter's
first selected door is the Chapel Steps north / Chapel Nave south pair, initially open;
Knock is declared on the Steps north face only. Its response comes from the Nave
only while the actual Aldric is present there.
An absent Aldric yields the authored no-answer response, without asserting his location.

<a id="c6-s27-night-in-the-marsh-selected-planning-contract"></a>

## C6 S27 Night in the Marsh (selected contract)

The [C6 decision](../decisions/pm-decision-c6-night-marsh-2026-10-06.md), [chapter route](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/system/cartridge.md#c6-s27-expedition-declarations), [composition](protocol.md#expedition-composition), [recovery](save.md#expedition-recovery) and [Book](https://github.com/lorecrafting/lokacore/blob/c88762e38eb9c3747f1de0b87e6536d58424c24e/docs/system/book-ui.md#c6-marsh-expedition) select one optional survival expedition. The owner's [no-wait rule](../decisions/owner-decision-no-wait-opening-2026-10-05.md) supersedes the archived night-window trigger: the title and historical `fen.night_survived` fact do not impose a clock condition.

At any hour a standing living player at Hound Run deliberately starts S27 once. Starting binds an actor-owned quest occurrence and a five-entry ordered route attempt with cursor zero. Each later **accepted actual player Move or Flee** along the next authored edge advances that cursor exactly once. Starting co-location, NPC movement, replayed/refused movement, revisiting a room without the next edge, transport and pre-start visits earn nothing. The fifth accepted entry resolves the same quest and awards its selected consequences atomically. There is no idle survival timer, night boundary, arbitrary room-tag counter or new global objective interpreter.

The headless invariant check accepts that legal Start and compares each expedition transition's expected attempt with the prior row. Composition checks the allowed lifecycle step; adopted-state checks compare the final changed row. An invalid old row, attempt step or final row fails the corresponding check.

The opt-in Start also provokes the lowest-ID currently living co-present unengaged C3 hound, if one exists, through C4's bounded encounter admission in that same proposal; the player may fight, use C5's legal bandage or Flee under existing combat rules. This is the sole all-hours S27 hostility exception. An absent, dead, engaged or wandered-away hound does not block Start or cause a replacement wait. Outside an active Start, C4's passive hounds and ordinary safe corpse retrieval remain unchanged. No extra opponent opportunity, free strike, hound spawn or forced damage is granted. A real qualifying hound hit may cause C5 bleeding; S27 never writes a bleed directly.

An accepted departure from the declared expedition footprint before completion fails only this attempt, retaining the quest active. A fatal event for the bound player body invalidates the attempt before Chapel return; death does not erase other quest progress. Either failure allows an immediate explicit Restart at Hound Run with a new attempt identity, cursor zero and the same quest occurrence. Old attempts cannot grant credit or rewards. A route whose quest is no longer active (a rule's `quest.fail` on the way) fails like a departure at the player's next accepted Move or Flee, wherever it leads: they stand in the room they walked to, `narration.failed` is told, nothing is paid and, the quest being over, no Restart follows. Until then the journal names no next room, and it keeps the words of the quest's own outcome. A quest failed by the winning step's own reactions is already won and stays won. No hound kill, item, swim qualification, clock, bell or faction state is a start/route gate. Completion is once only; Start/Restart disappear after resolution. At Drowned Oak after the third entry, one optional Use shelter action records a bound sheltered flag and narration; it is neither a completion gate nor Rest, healing or a time skip. The fifth entry returns to safe Reed Bank.

<a id="d8-crow-scavenging-selected-planning-contract"></a>

## D8 crow scavenging (selected contract)

[D8's PM decision](../decisions/pm-decision-d8-crow-scavenge-2026-10-06.md) selects one bounded consumer of C3 population, D5's real canopy, ordinary containment and scheduled jobs. Only a directly room-held `old_coin` dropped by the player in Village Green or Drowned Oak is eligible. It must be the exact D6 item, not a keyword match; no quest item, corpse, descendant, worn or nested item, container, or NPC-held item is eligible. A committed `item_dropped` can bind one living, co-located, idle crow (lowest EntityId) and that item to one acquisition job. The player can Take the coin before the job; the job then completes harmlessly. An idle crow carries at most one acquired root. There is no reservation or new ownership ledger.

At the authored acquisition deadline, revalidate the exact drop cause, item custody, crow identity, life, room and idle job. Transfer that same item room→crow, emit `item_acquired` with the crow as actual holder and `run_job` cause, and schedule one transport leg. Never credit the player with Take, a quest acquisition or a reward. Each subsequent job revalidates current custody, member generation, life, location and original nest identity, then moves the crow by one legal adjacent exit along the authored Green-to-Branches corridor. That transport excursion, or a rule's `npc.move`, is the only reason a live crow may be outside its plan's two-room ordinary wander pair; the plan retains its slot and ordinary wander skips that member while the transport or return occurrence is active. Deposit transfers crow→the open original nest in Oak Branches only while the nest is there and below its direct-root capacity. Successful deposit starts a bounded return to that crow's authored home, even if the player later Takes and drops the coin again. A return job moves the same living crow one checked adjacent corridor edge toward home every authored interval, with no item transfer; it ends at home and ordinary two-room wander resumes on a later boundary. A leg cancelled while the crow is at home (Shoo there, or Attack there and then Flee) leaves it idle and is no longer active, so a wander due at that leg's own instant moves the crow. From any corridor room, at most seven return legs are needed. The crow may be observed holding the coin between committed legs. No teleport, remote Take, pathfinder, item mint or clock skip is added.

If a leg or deposit becomes impossible because the original nest is absent, closed or full, or the next edge is blocked, transfer the held coin to the crow's present dry room and start its return. A stale job after Take, Shoo, combat, death or generation replacement moves nothing. Shoo is a living co-located player action only on a crow currently carrying the eligible root; it moves that exact root to the present room and changes the current transport to a return, atomically. Accepted Attack on a carrying or returning crow releases any held coin to the present room, cancels its due job and pauses return while the encounter is open; a refused Attack changes neither. At encounter close, a surviving crow resumes return with one new job unless already home, when it becomes idle; actual death clears return and uses C3's ordinary same-ID corpse transfer for any still held property. The crow cannot acquire another drop while carrying, returning or paused. Ordinary population work skips a member that had a due transport/return job at the same clock even if that job ran first and reached home; writer groups stay distinct. Return never silently teleports or retires a live crow. A crow that `npc.move` took off its corridor flies back onto it when the corridor's first room is one open exit away; otherwise it drops the coin where it is, and there its return ends and it is idle (loka-t8yic). This is one crow-item transport state, bounded by the four live population slots; no general scavenger system is selected.

## Status effects over time (toolbox row 1)

[Toolbox row 1](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations), [composition](protocol.md#status-composition), [recovery](save.md#status-recovery) and [Book](book-ui.md#conditions-details) govern it. A cartridge declares statuses; each has a duration, a tick cadence, one resource of this cartridge and a signed per-tick amount. The engine owns the mechanic; the cartridge owns every number.

A reaction step `status.apply` applies the status at the cause's logical time to the event's subject ([reaction@1](#reaction1-kerneltssrcmechanicsreactionts) table); on an `entity_entered_room` cause that is the entering entity, which since [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) may be an NPC. A holder whose `entity_died` comes after the cause in the same proposal takes no status step (Beads `loka-kgd.105`): the killing blow's `attack_result` never lands on the player's body returned by the death (`react`, `kernel/ts/src/runtime/proposal.ts`), while a reaction on `entity_died` itself still does, and a permanent status (row W8) still lands, as it survives the return. A rule applies each status at most once per holder per delivery; a later step naming the same status on the same holder is skipped (since [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) one rule may burn two items). The first application opens generation 1 with `ends_at = now + duration`, `next_tick_at = now + tick_every` and one pending unbound job of kind `status` due at the earlier of the two; a later application after cure or expiry opens the next generation. An application while active refreshes `ends_at` only: it keeps the generation, the pending tick and the job. The sampler's dart corridor applies `poison` on entry and its shrine applies `blessing`.

A due job whose holder is an item in the consumed holder ends the row with no tick, no line and no event, so nothing reacts to food already eaten (loka-pyez).

At a due job strictly before `ends_at` and not before `next_tick_at`, add `per_tick` to the resource, saturating at the pool's authored bounds (the op itself is exact; a saturated zero writes nothing; nor does a tick on the `hp` of a person whose definition has none), then schedule the successor job at the earlier of the next tick and the end. A job at or after `ends_at` expires the status without a tick. A successor the same advance also crosses (Beads `loka-6ztc`) runs as a sub-step of that job's one `run_job`, as a crossed schedule hour does ([schedule@1](#schedule1-calendar1-mechanicsschedulerulets-kerneltssrcmechanicsscheduledailyts)): at that time, in the [order of one instant](protocol.md#order-of-one-instant) under the first job's id and in the holder's writer group, it ticks, expires or kills as job-by-job play would (only a tie with another holder of the same status may order differently, as job-by-job play would use the successor's new id); the drain carries each sub-step's next tick, and the last sub-step writes the row and schedules the successor after the target (`runStatus`, `kernel/ts/src/mechanics/status/job.ts`). A refresh between sub-steps (a reaction re-applying the status) writes its new end as the row's `next_tick_at`, since the row's own tick is stale (the drain carries the true one); the next sub-step overwrites it, so job-by-job semantics hold: no tick at the old end, the new end honoured. A status applied or refreshed inside an advance may end before the advance end: the composer checks a status row's `ends_at` and `next_tick_at` against the due time of the last completed job, not the advance end, and the drain runs the status's job like any other job the advance crosses, so one long wait equals hourly steps (Beads `loka-j958`). Job rows and ids differ from job-by-job play (one job completes, no row per crossed tick). A saturated tick of a [ticking permanent status](#permanent-statuses-toolbox-row-w8) folds: see its Catch-up clause. A negative tick that brings `hp` to 0 closes the body's encounter, inactivates the status and runs the ordinary death sequence with no killer; the same-body return clears every status but a [permanent](#permanent-statuses-toolbox-row-w8) one. An edible item whose `cures` lists the status ends it when eaten; such an item is edible at the pool maximum while a listed status is active, and then restores nothing. Expiry, cure and death leave the inactive generation in place and do not cancel the pending job: a due job whose row is inactive or owned by another job completes with no change. Statuses on NPCs and things follow [row G3](#statuses-on-npcs-and-things-toolbox-row-g3). A rate modifier (changing a pool's regen rate for a time) is not in this row. A status's icon polarity (GameView `ConditionView.kind`, loka-x6t.64) is its authored `kind` when it has one (the variants sampler's bruised and notched, the showcase's gored and the scars sampler's scar are authored debuffs); otherwise it is derived from the effect fields: debuff on any harm, buff on a gain alone (fed is a buff from its modifier alone), and no kind for a status with no effect. A timed status's `ConditionView` also carries its authored `duration` (loka-x6t.65), present exactly when `ends_at` is: a reapplication refreshes `ends_at` to now plus `duration`, so the Book's countdown ring fraction `(ends_at - time) / duration` stays in [0, 1]; a permanent status shows neither, and a [ticking permanent](#permanent-statuses-toolbox-row-w8) one shows its `next_tick_at` alone.

## Stats derived from attributes (toolbox row 2)

[Toolbox row 2](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#derived-stat-declarations) govern it; the formula and its limits are the PM decisions in Beads `loka-kgd.3` (2026-10-09). A cartridge may declare a table per derived stat; each table's bonus is `floor(Σ per_point × (value − pivot) / divisor)`, where `value` is the player character's attribute as [attribute@1](#attribute1-kerneltssrcmechanicspolicyts60) reads it on each use (the selected D11 value, otherwise the definition start), each term `per_point × (value − pivot)` and then their sum saturate to the ResourceInt range (−2³¹ to 2³¹−1, `protocol/resource.schema.json`), so no read faults, in an action or the GameView (PM ruling in Beads `loka-kgd.8`), and the division rounds toward minus infinity (−5 / 2 is −3). The engine owns the formula; the cartridge owns every number. A term of `hit_chance` or `damage` may name a `skill` with `growth` in place of the attribute: `value` is then the skill's [level](#skill-growth-and-opposed-checks-toolbox-rows-5-and-g5), and the term counts only in a blow struck with that skill ([A win](#a-win-loka-kgd201)). The bonus is added to the authored number it modifies, then clamped:

- `hit_chance`: the player's attack chance (the usable wielded weapon's, otherwise `combat.player_attack`), clamped to 0..100.
- `damage`: both `damage_min` and `damage_max` of that profile, each clamped at 0, so the interval keeps its order; a hit whose damage is 0 deals no loss.
- `carry_grams`: `carry.max_grams` for the player's body, clamped at 0, on every carry path (Take, purchase and dialogue receipt, exchange and harvest, Fill).
- `hp_max`: the hp pool's `maximum` for the player's body, clamped at the pool's `minimum` ([resource@1](#resource1-kerneltssrcmechanicsresourcets); Beads `loka-kgd.8`).

Nothing is stored: the stats are read at use, so a later attribute writer changes them at once. An NPC's attack takes the `hit_chance` and `damage` tables only when its definition declares `attributes`, read from its own values ([row G3](#statuses-on-npcs-and-things-toolbox-row-g3)); other NPC attack profiles, NPC hit points and any other body's carrying are unchanged. A cartridge without `world.derived` behaves as before. The sampler's ancestries give strength 15 (strong), 5 (nimble) and constitution 16 (hardy): with the base chance 75, damage 4, carry 10000 g and hp maximum 10, the strong character hits at 100 for 6 and lifts the 8000 g anvil; the nimble one hits at 50 for 1 and cannot lift it; the hardy one starts at hp 10 of 16 and regenerates to 16. The player sees no new Book line: the Character page already shows the attributes and each pool's current and maximum.

## Item slots and affects (toolbox row 3)

[Toolbox row 3](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#item-affect-declarations) and [Book](book-ui.md#worn-affects-details) govern it; the PM decision is in Beads `loka-kgd.10` (2026-10-09). The `finger` slot holds two items; every other slot holds one ([equipment@1](#equipment1-kerneltssrcmechanicsequipmentrulets)). An item with a slot may declare `affects`, each `{attribute, modifier}`: while the item is worn by the player's body, [attribute@1](#attribute1-kerneltssrcmechanicspolicyts60) reads the attribute as its selected (else starting) value plus the sum of `modifier` over the worn affects naming it; the sum and then the value saturate to the ResourceInt range, as in row 2. Nothing is stored: the D11 selection row stays immutable, the value is derived on each read, and removing the item restores it at once. Every reader sees it: `stat_compare`, scripted action `attribute_threshold`, skill qualification and the [derived stats](#stats-derived-from-attributes-toolbox-row-2), including the hp maximum, whose fall on removal follows [resource@1](#resource1-kerneltssrcmechanicsresourcets). The engine owns the mechanic and the two fingers; the cartridge owns every amount. Items worn by NPCs, carried but unworn, or inside a worn container grant nothing. The sampler's copper, silver and tin rings each give PER +2, so two worn rings read PER 14 and reveal the hall's `stat_compare` variant, a third is refused, and its belt gives STR +2 and CON +4: with carry 1000 g at STR 10 and 1000 g per point, the 2500 g stone lifts only while it is worn, and the hp maximum reads 14 instead of 10.

## Experience and levelling (toolbox row 4)

[Toolbox row 4](../MECHANICS-TOOLBOX.md#ranked-toolbox); the PM decision is in Beads `loka-kgd.11` (2026-10-09): class-free (owner 2026-10-08), a new per-character row, the D11 selection row stays immutable. Draft by the developer (`loka-kgd.11` notes); items marked _completion_ fill places where the decision was silent.

- **Declaration.** A cartridge may declare `world.levelling`: `thresholds`, the strictly increasing positive experience totals that reach levels 2, 3 and so on; `points_per_level`, the attribute points each level grants (at least 1); `kills`, a list of `{npc, experience}`, the experience a credited kill of that NPC definition grants ([A win](#a-win-loka-kgd201) names the one that grants none); `level_up`, the TextKey of the level-up line; `gained`, the optional TextKey of the [experience line](#experience-and-levelling-toolbox-row-4). Every number is the cartridge's. It needs attribute@1.
- **Row.** One `levelling` row per character, `{experience, allocated}`, `allocated` mapping an attribute's DefinitionRefString to the points spent on it; absent reads as zero experience and nothing allocated. _Completion:_ level and unspent points are derived on read, never stored: level is 1 plus the count of thresholds at or below the experience; unspent is `points_per_level × (level − 1) − Σ allocated`.
- **Write.** The delta op `levelling.set {character_id, expected, value}` composes only when the stored row equals `expected` (null when absent) and no allocated count falls; experience may fall, by a [death penalty](#death-penalties-toolbox-row-47) only. The story rule keeps Σ allocated within the granted points.
- **Experience.** Each death the combat credit names for the player character, whose victim definition matches a `kills` entry, adds its experience. The reaction step `experience.grant {amount}` adds `amount` for the acting character, so a quest's `quest_resolved` reaction rewards it. Every experience source in one proposal (each credited kill and each `experience.grant`) adds to one levelling write per character, since the composer refuses a row written by two writer groups. Experience saturates at the ResourceInt maximum.
- **Spending.** One `raise_attribute` action with an `attribute` input (an authored attribute's DefinitionRef) is offered while unspent points remain; the Book shows one Raise card per authored attribute. It first settles a derived hp maximum ([resource@1](#resource1-kerneltssrcmechanicsresourcets)), then adds one allocated point; with none left nothing is offered, and a forged invocation is refused by keyed admission (the rule also refuses it, `invalid_state`). Replay returns the original receipt.
- **Reading.** [attribute@1](#attribute1-kerneltssrcmechanicspolicyts60) reads selected (else starting) value plus allocated points plus worn affects (row 3), saturated as in row 2, so every derived stat follows. The GameView carries `{level, experience, from, next, unspent, level_up}` (`level_up` the key of the level-up line, by which the Book gilds it; `from` the threshold that reached the current level, 0 at level 1, always present; `next` absent at the top level); reaching a level adds one receipt narration line, the `level_up` text: _completion:_ after the whole proposal (root, reactions and jobs) is composed, the last `levelling.set` of the player character in it is compared with the stored row before the step, and the line is added once when its level is higher: before the first line a reaction to that character's `level_reached` says, which it explains, else at the end (a rule whose `when` fails or that says nothing does not move it) (book-ui.md, A level is never dropped), so a step that crosses two thresholds still adds one line.
- **Level event.** One `level_reached {character_id, level}` per threshold a sequence's folded levelling write crosses, ascending, positioned after that sequence's events, caused by the sequence's cause and queued at its depth, so a rule on it fires within the same proposal, for the character who levelled (the event's `actor_id`). The compiler refuses a direct `experience.grant` in a level rule; a grant reached indirectly (a level rule's `fact.assign`, then a `fact_changed` rule that grants) is allowed, and a loop of them ends at the `reaction_depth` budget, faulting with nothing written. A fall (a [death penalty](#death-penalties-toolbox-row-47)) emits nothing.
- **Experience line.** After the whole proposal is composed, when the last `levelling.set` of the player character holds more experience than the stored row, the optional `gained` line is added once, directly before the `level_up` line and placed with it, binding `amount` to the difference (net of the proposal's own loss and gain, so a gain that outweighs a loss still tells no [penalty line](#death-penalties-toolbox-row-47)).
- **Sampler.** `cartridges/levelling_sampler`: three rats grant 10 experience each, thresholds 30 and 100, one point per level; three kills reach level 2 with one point; resolving the den quest grants 20 by `experience.grant`; Raise STR moves the derived damage (STR, divisor 1) and Raise CON the derived hp maximum (CON, hp regenerating 1 per hour) by the cartridge's tables.
- **Level-up refill.** A reaction's `resource.adjust` step writes the rule's actor's body in the group of the proposal's earlier writer of that pool (a rat's bite in the killing round), else of the body's holder (a status or bleed tick already run), else the rule's own, and holds the body, so a same-due tick or round after it joins it; a same-due job in another group still faults `conflicting_write`. It adds `by` and stops at the resource's bounds; no op when the value does not change, nothing for an actor with no body, nothing when that body died at this logical time (the death's authored return stands), and two steps on one pool compose. A negative `by` is refused at compile (`REACTION_DRAINS_BODY`): lowering a pool here skips death, so combat, a status tick or a bleed does the hurting. `by` at the ResourceInt maximum refills a pool to full, whatever its maximum: the sampler's `level_two` rule refills hp.

## Death penalties (toolbox row 47)

[Toolbox row 47](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#death-penalty-declarations) govern it; the PM brief is in Beads `loka-kgd.171` (2026-10-16). It refines the [death sequence](#death1--corpse-custody-and-same-body-return-m5-b-foundation)'s player return; NPC deaths never read it.

- **Declaration.** `world.death.penalty` may declare `experience {percent, narration}` (percent 1 to 100, narration a TextKey) and `items`, `corpse` (the default when absent) or `kept`. Both are optional; a cartridge without `penalty` keeps its bytes, hash and deaths.
- **Experience.** When the player's body returns, it loses `floor(experience × percent / 100)`, never below the threshold of its current level (the largest `world.levelling` threshold at or below the experience, else 0): a death can cost progress within a level, never the level, so no allocated point is stranded. A loss of 0 (no row, a small percent, or already at the threshold) writes nothing. The loss is one `levelling.set` for the dying character in the fatal writer group, so `oneWrite` folds it with any same-proposal grant (a reaction to `entity_died` builds on the lowered row).
- **Line.** After the whole proposal is composed, when the stored experience is above that of the character's last `levelling.set`, the `narration` text is added once, after the death's own lines and before its waking line; a grant that outweighs the loss tells nothing.
- **Items.** With `kept`, the player's held roots are not transferred: they stay on the body, which returns to the shrine; the corpse is still made, empty, in the death room, and `entity_died` is unchanged.
- **Composer.** The `levelling.set` composer now admits a falling experience; the allocated counts still may not fall and `expected` must still match.
- **Opt-in.** `penalty` is optional; `experience` needs `world.levelling`.
- **Book.** Nothing new: the line is a Log line and the Character page already shows the experience.
- **Known limits.** No level loss, no item subsets, no ghost-walk; `combat/credit.ts` and every other death-sequence caller are untouched.
- **Sampler.** `cartridges/penalty_sampler`: the levelling sampler plus a brute in the yard south of the hall whose blow always kills, a tail in the pit, and a 10% penalty told as `death.penalty`. Dying at 30 keeps 30 untold; at 32 writes 30; at 50 writes 45 and tells the line.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: the death sequence's player return (`kernel/ts/src/mechanics/death/sequence.ts`). Reads: `world.death.penalty`, the character's levelling row and thresholds, the body's held roots. Writes: one `levelling.set`; with `kept`, fewer `entity.transfer` ops; events, jobs and save rows: none new. Writer: levelling@story through `write`. Reused: `write`, `oneWrite`, the level-up line's site, `transferRoots`, the sampler hash pin. New: `DeathSettings.penalty`, `lose`, the composer relaxation. Missing invariant: none. Credit: n/a. Realm: per character.

## Death lines outside a combat round (loka-3w3q)

Beads `loka-3w3q` (designer ruling 2026-10-22) and [declarations](cartridge.md#death-narration-declarations) govern it; [Book UI](book-ui.md) turns the World page with these lines (`loka-x6t.26`).

- **Fall line.** A bleed tick (`bleed/job.ts`) or a status tick (`status/fatal.ts`) that kills a player tells, after its tick line, `world.death.narration.player_died`, else `world.combat.narration.player_died`, else nothing; a tick during an open fight is not a combat round and tells it too. A combat round tells its own `player_died` (`combat/round_flow.ts`) and nothing more; a drowning's fall line is its required `world.water.drowned`, so `player_died` never follows it.
- **Waking line.** `world.death.narration.woke`, when declared, is told once in any proposal whose events hold a player's `entity_died` (combat and drowning included), after the [penalty line](#death-penalties-toolbox-row-47), where the first such death is delivered (`wokeAt`, `runtime/proposal.ts`): every line told after that delivery (the death's own reaction lines, a greeting at the return room, later due jobs) follows it, so the Book's arrival split puts them in the return room's log (loka-kgd.206). The receipt order is tick, fall, penalty, woke, then every later line; with no later line, woke is last. A `{place}` in it is the title of the room the player fell in (`wakingLine`, `mechanics/death/lines.ts`).
- **NPC.** An NPC's death outside a combat round tells nothing, except a status tick that kills the last opponent of a player's open fight: it closes the fight and tells `world.combat.narration.npc_died`.
- **Opt-in.** `narration` is optional; without it, the fall line still falls back to combat's and no waking line is told.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumers: the bleed and status fatal producers (fall and NPC lines) and `runtime/proposal.ts` (waking line). Reads: `world.death.narration`, `world.combat.narration`, the proposal's `entity_died` events. Writes: narration only; ops, events, jobs and save rows: none new. Writer groups and composers: unchanged.

## Taking your things back (loka-dsq9y.3)

A player beside their own body takes everything back in one press ([design](../design/coming-back-2027-01-01.md#2-after-death); the owner set the limit). It is `recover_corpse`'s second case: the corpse is in the player's room. The [first case](#d6-water-depths-and-owned-corpse-recovery-selected-contract), a corpse under water reached from the shrine, is unchanged.

- **What was worn.** The death writes the ids it took from slots into the corpse's origin as `worn`, omitted when there were none. A corpse from a save older than that has no list, so all of it comes in hand.
- **Order.** What was worn goes back on first, each by Wear's own rule; then the rest comes in hand in EntityId order, each while it fits. A taken slot, a curse (a status that bars `remove`) or a body that may not wear leaves the thing in hand. A thing that is gone is passed over in silence.
- **The limit.** Nothing here goes over the carrying limit, which counts the affects of what has just been put on, up or down. What does not fit stays on the body. When nothing fits the offer is unavailable and the press refused, both `over_load`.
- **One line.** `corpse.all_back` when nothing is left, else `corpse.some_left`; no line for each thing. Each thing emits `item_acquired` with the body as holder, as its own Take would, so a quest that waits for it is met.
- **The offer.** On the corpse's entity, marked `own: true` in the GameView; never on another's or an animal's, nor an empty one. The action's own policy, a fight or a position that bars it makes it unavailable, as the press refuses it.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: the player's return to their body. Reads: the corpse's origin and roots, slots, `world.carry`, statuses. Writes: `entity.transfer` ops, and a maximum as Wear settles it. Events: `item_acquired`. Jobs: none. Save rows: none new; `worn` in the corpse's identity. Reused: `recovery`, Wear's `transfer`, `over`, `settleMaxima`. New: `filling`, `takenBack`.

## Waking later (loka-czoln)

A player who dies wakes some hours later, the hours set by the cartridge ([decision](../decisions/pm-decision-death-passes-time-2026-12-29.md), [declarations](cartridge.md#waking-declarations)). Without `world.death.wake_after` nothing here runs and a death is as above.

- **The wait.** The death still moves the body to the shrine and restores it at once; the same proposal schedules one `wake` job at the fatal clock plus `wake_after` game seconds (`wakeJob`, `mechanics/death/job.ts`). That pending job is the only record of the wait (`wakeDue`): no other row is saved. The host's clock driver steps the clock to it at once, whatever real time has passed ([save](save.md#durable-elapsed-sessions)), so every other job due on the way runs at its own instant, in due order.
- **The waking.** The job tells `world.death.narration.woke`, when declared, its `{place}` the title of the room the body lies in (the job carries `corpse_id`), and emits `player_woke {body_id}`; no line is told at the death itself. A reaction on `player_woke` therefore reads the world as it is at the waking: an `npc_present` healer greets the player only when their hours have them there.
- **Silence.** From the step after the death to the waking no line is told: no ambience, tick, passer-by or quest line (`P.lying`, `runtime/proposal.ts`). Events, facts and quest results stand, and the journal shows them.
- **HP.** No hp loss reaches the player while the job is pending, whatever its source: `spared` (`mechanics/resource.ts`) turns a loss in `adjust`, the one writer of a pool's loss (a lowered maximum only caps), to 0, and a status tick's amounts read the same rule, so no tick is fatal. Gains stand: natural recovery adds to `restore`, and the waking restores nothing a second time.
- **Attack.** The wait's steps are `away` steps, so nobody who walks in starts a fight ([standing](#standing-and-disposition-toolbox-rows-15-and-g11)).
- **What runs on.** Quest deadlines, schedules, crops, shops and corpse decay run as in any other hours; a quest may fail and a short-lived corpse may be gone before the player wakes.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: the player's return, and the reactions that greet it. Reads: `world.death.wake_after`, `world.death.narration.woke`, the pending `wake` job. Writes: job rows only. Events: `player_woke`. Jobs: `wake`, in the death's writer group. Save rows: none new in kind. Reused: scheduled jobs, the reaction trigger route, the `away` flag, the elapsed driver. New: the field, the job kind, the event, the silence and the hp rule. Sampler: `cartridges/recap_sampler`.

## The story's end (loka-325f8)

The player ends the story by their own act, for good in this save ([decision](../decisions/pm-decision-story-ends-2026-12-29.md), [declarations](cartridge.md#ending-declarations)). Without `world.ending` nothing here runs.

- **The press.** A rule's `end_story` step sets the engine's fact `story_ended` (`sequence`, `mechanics/reaction.ts`). That fact is the only record of the end (`closed`, `mechanics/ending.ts`).
- **Time stops there.** Minutes the closing act itself would take do not pass, and no job runs after it (`jobs`, `runtime/proposal.ts`); `stepElapsed` refuses, and the host's driver owes nothing, whatever real time has passed ([save](save.md#durable-elapsed-sessions)). Hours owed before the press pass before it, as before any press.
- **The last scene.** A scene the same act starts is read to its end: Continue is the one action the kernel still takes, and `on_end` lands. After it no action is offered, so the host refuses an invocation with `unsupported_capability` (`resolve`, `commands/invocation.ts`); a bare command is `invalid_state` (`refusalReason`, `commands/actions.ts`). Known limit: only a modal scene is read on. An `end_story` on a rest dream's own choice leaves that dream's last page unread and its quest open.
- **The view.** Once no scene is showing, `closed.afterword` holds the afterword's paragraphs. From the press on, a fight, bleeding, water, conditions at work and an open choice are not shown, and once it is closed no shop is; their rows stay as they were and never run.
- **Closed wins** over a fight, a wound, a last breath, a meal still at work or a death that was coming: none of them is owed when the save opens again. An NPC the press itself brings does not attack (`met`, `runtime/proposal.ts`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: the Book's closing pages ([The closed book](book-ui.md#the-closed-book)), Build's Checks. Reads: `world.ending`, `story_ended`. Writes: that fact. Events: `fact_changed`. Jobs: none. Save rows: none new in kind. Reused: engine-owned facts, reactions, scenes, the elapsed driver. New: the block, the step, the refusal and the view field. Sampler: `cartridges/ending_sampler`.

## Property tags and the policy leaf set (toolbox row G1)

[Toolbox row G1](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#tag-declarations) govern it; the brief and its decisions are in Beads `loka-kgd.17` (2026-10-10).

- **Tags.** Item, barrier and room definitions may declare `tags`, a list of `Tag`; the enum `Tag` in `protocol/entity.schema.json` is the one list of names (each later row that adds a tag says so). The vocabulary is a closed engine set, not a cartridge declaration: the later rows that give a tag meaning (G2 material damage, W22 fire, row 31 `exposed`) key engine code on its name, so the engine must know every name anyway (`fragile` is the one exception: since G12 shipped as content, only a cartridge `has_tag` policy reads it, and an engine-owned force rule is LATER; it is no precedent, so a new tag still needs an engine reader), and a schema enum gives the compiler and the kernel the same closed check with no code of its own. A row whose mechanic needs a new tag adds it to the enum; a world-only label no mechanic reads is a fact. Tags are definition data: nothing writes them and nothing is saved. A cartridge that declares tags needs `tag@1` (UNDECLARED_CAPABILITY at the `tags` member otherwise); one without tags behaves as before.
- **`has_tag {tag, subject}`** (owned by the ruleless `tag@1`): exactly one subject. `subject: "target"` holds when the action's target is an item whose definition declares the tag (false without a target, for a detail or for an NPC; it does not check reach, so a condition that needs the target in reach adds `target_present`); `subject: "room"` reads the actor's current room; `item`, `barrier` or `room` names a definition of this cartridge, a constant of the cartridge (barriers have no EntityId, so a door is never an action target and is named this way). No actor carries tags in this row, so there is no `actor` subject.
- **Leaf naming.** A leaf is a snake_case predicate named for what it reads: `has_<x>` for possession or membership (`has_item`, `has_tag`), `<x>_state` for equality with a lifecycle state (`quest_state`, `barrier_state`, `escort_state`), `<x>_compare` for an at-least comparison of a named quantity's current value (`stat_compare`, `resource_compare`, `level_compare`), `<x>_count` for an at-least count of things or events (`visited_count`, `population_count`), an adjective or participle for a boolean (`target_present`, `light_off`), and a noun for the environment source a leaf reads (`sky`), its fields naming what is read (`lunar`; `weather`, `season` and `tide` in row 31); an at-least threshold is the field `at_least`. A context-relative subject (the target, the actor's room, a body) is always the field `subject` (`target` or `room` for `has_tag`), never a field named `body` or `actor`. A field naming a definition is usually named for its kind (`item`, `barrier`, `quest`) but may differ (`population_count.plan` names a `population`): the reference tables map each field to its kind explicitly, and the compiler expands a short reference to that kind. Alternative subjects are exclusive (`exactlyOneRequired`). Each leaf belongs to exactly one capability's `policies` in `protocol/capability_registry.json`; the compiler refuses an op whose owner the cartridge does not require (UNDECLARED_CAPABILITY).
- **Dispatch.** `holds()` (`kernel/ts/src/mechanics/policy.ts`) evaluates `all`, `any` and `not`, then adds one query step per leaf (04 §5.4) and dispatches one `case` per leaf to a pure read over committed state; a read longer than a line is a helper beside it or in the leaf's capability module. The `default` is exhaustive (`never`), so a schema leaf without its case fails the TypeScript build.
- **Compiler parity.** The Elixir compiler does not evaluate policies (story rules are TypeScript-only, ADR-074); its parity is the shared schema, the registry ownership check and the reference fields. `Loka.Content.LeafRefs` (`lib/loka/content/leaf_refs.ex`, dependency-free so the checks read it at compile time) maps each leaf's reference fields to their definition kinds (`{field => kind}`); short-reference expansion (`Loka.Content.Resolve.expand/2`) and the compiler's reference checks read it; `kernel/ts/test/tags.test.ts` asserts the table names exactly each leaf's DefinitionRef fields in `protocol/policy.schema.json`. A leaf-specific check (EMPTY_TIME_WINDOW) is one compiler clause. A later leaf (`owner`, `role`, ...; `status_active` and `npc_present` came with [row W6](#entity-description-variants-toolbox-row-w6), `skill_compare` with [row FD2](#passive-skill-voices-toolbox-row-fd2)) adds its schema branch and invalid fixtures, its registry entry, its `holds()` case, its `LeafRefs` entry when it names a definition, and its tests.
- **Sampler.** `cartridges/tags_sampler`: a wooden hall (`wooden`) with a wooden door north (`wooden`, `burnable`) and an iron door east (`metal`), a stick (`wooden`, `burnable`) and an iron rod (`metal`). Examining the wooden door shows its burnable variant; the iron door's identical `has_tag burnable` variant never shows; the hall's description reads its own tag through `subject: "room"`. The player sees no new Book element: tags show only through authored variants and later mechanics.
- **Composition record.** Consumer: description variants now, the G2, G12, W22 and row 31 mechanics later. Reads: definition data only; writes, events, jobs and save rows: none. Reused: the policy evaluator and its step budget, description variants, short-reference expansion, schema validation and capability ownership. New: the `Tag` vocabulary, the `tags` field and one leaf; no foundation change.

## Loot tables and random drops (toolbox row 8)

[Toolbox row 8](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#drop-declarations) govern it; the PM brief is in Beads `loka-kgd.20` (2026-10-10). The table lives on the creature, not the population: an NPC definition may declare `drops`, an ordered list of `{item, chance}`, each item an authored item the NPC holds at genesis and `chance` an integer percentage 1 to 100. Authored creatures (rats) are not population members, so a population plan could not carry their table; populations keep their plan's fixed `item` (a pelt or hide). Drops create no entity: they decide the custody of items that already exist.

- **Roll.** When combat's fatal producer runs the [death sequence](#death1--corpse-custody-and-same-body-return-m5-b-foundation) for an NPC with `drops`, the sequence draws one uniform integer in [0, 100) per entry, in table order, from the world RNG after the round's attack draws; an entry passes when roll < chance. Each entry draws even when its item is no longer held, so later entries keep their draw. Each draw has its own eight-raw-draw budget and does not count against the round's budget. A death without `drops` draws nothing, as before.
- **Custody.** Death custody transfers the victim's sorted held item roots to the corpse, except a held drop item whose entry failed: it stays held by the dead NPC, which nothing reaches: a table requires the NPC's `hp.gain` to be 0, so the dead NPC never regenerates, revives or re-rolls (the compiler refuses a table on a regenerating NPC). Items the NPC holds that no entry names always transfer. Combat and, since [row G3](#statuses-on-npcs-and-things-toolbox-row-g3), a status tick kill an NPC; a status death draws the drops from the world's RNG; the bleed and water deaths are the player's body and draw nothing.
- **Replay.** The rolls are part of the committed proposal and its RNG state, so a replay returns the same receipt and state.
- **Book.** A dropped item appears in the corpse's Contents, where existing loot appears; the player sees no new line.
- **Sampler.** `cartridges/loot_sampler`: a rat holds a tail (chance 50) and a coin (chance 10); one player attack kills it. From seed `[1, 1, 1, 1]` the hit draw is followed by rolls 60 and 20 (nothing drops); from `[1, 2, 3, 4]` by 0 and 40 (the tail drops); from `[9, 10, 11, 12]` by 80 and 0 (the coin drops); from `[5, 6, 7, 8]` by 40 and 0 (both drop).

## Damage kinds, resistances and critical hits (toolbox row G2)

[Toolbox row G2](../MECHANICS-TOOLBOX.md#ranked-toolbox) (merges rows 7 and 40); [declarations](cartridge.md#damage-declarations) govern it; the PM brief is in Beads `loka-kgd.18` (2026-10-10). It refines the [combat@1](#combat1--first-live-encounter-m6-a) attack; a cartridge without its fields keeps its bytes, hash, draws and damage.

- **Variance.** The existing inclusive `damage_min`..`damage_max` roll is the hit variance; this row adds no second variance field.
- **Critical hit.** An attack profile's optional `crit {chance, multiplier}` makes a hit critical when its accuracy roll (the one uniform(100) every attack already draws) is below `crit.chance`; a critical hit's rolled damage is multiplied by `multiplier`. Deriving it from the hit draw costs no draw: one NPC attack can already spend hit, dodge, block and damage draws of the round's eight-raw-draw budget, so a fifth draw could exhaust it, and a cartridge that opts in keeps every later draw of the round in place. `crit.chance` is a percentage of attack rolls, so it is a share of hits only up to the profile's `chance`; a miss or a prevented attack is never critical. This is outcome randomness, not variety ([trap 5](../MECHANICS-TOOLBOX.md#traps) does not apply).
- **Kind.** An attack profile's optional `kind` is a `DamageKind` (`protocol/entity.schema.json`: `cold`, `fire`, `physical`, `poison`), a closed engine set like `Tag`; a profile without one matches no kind resistance. The player's kind is that of the profile that strikes (the usable wielded weapon's, else `world.combat.player_attack`).
- **Material.** When the wielded item's own `weapon.attack` strikes, the item's tags are the attack's materials; an unarmed strike (`world.combat.player_attack`, also while a weapon is held whose skill is not usable) and an NPC's attack carry none (PM ruling, `loka-kgd.18`).
- **Resistance.** An NPC definition's optional `resistances` maps a `DamageKind` or a `Tag` to a percent, -100 to 100 (negative is a weakness). An attack on that NPC sums the entries for its kind and each of its materials, clamps the sum to -100..100 and multiplies its damage by (100 - sum) / 100, rounded down. At 100 a hit deals 0 loss (`attack_result` keeps `hit: true`, `loss: 0`, narrated as a hit). The player carries none of its own; [rows SR4 and SR5](#command-blocks-and-resistances-on-a-status-toolbox-rows-sr4-and-sr5) add an active status's entries for any struck body.
- **Order.** Rolled damage, then the crit multiplier, then resistance, then the sleep multiplier, then the target's HP cap.
- **Book.** No new line: a critical or resisted hit shows only as its HP change.
- **Sampler.** `cartridges/damage_sampler`: the player's unarmed attack and both swords' `weapon.attack` (skill `swords`) are chance 100, damage 5, `physical`, crit 10 x2; the `fighter` ancestry knows `swords`, the `farmer` does not; a wight (HP 20) resists `physical` 50 and `fire` 75 and takes `silver` -50; an iron sword (`metal`, `sharp`) and a silver sword (`metal`, `sharp`, `silver`) lie in the hall. One round from a hit roll of 60 leaves the wight 18 with the iron sword (5 at 50%: 2) and 15 with the silver one (50 - 50 = 0%: 5), and 18 for a farmer holding the silver sword (an unarmed strike: no silver); from a roll of 0 (critical) 15 and 10; with `fire` swords 19 (75%: 1.25, so 1) and 17 (25%: 3.75, so 3). From seed `[2229621088, 1003500358, 2750031949, 1263371380]` the silver fight leaves 15, 5, 0: the second round's player roll 6 is the one doubled hit.
- **Composition record.** Consumer: combat's attack (`kernel/ts/src/mechanics/combat/round_attack.ts`, `dealt`). Reads: the attack profile, the hit draw, the striking weapon's G1 tags and the target NPC's definition; writes, events, jobs and save rows: none new. Reused: the hit draw, the equipment slot lookup, G1 tags, checked integer arithmetic. New: `DamageKind`, `Resistances`, `AttackProfile.kind` and `.crit`, `NpcDefinition.resistances` and the `silver` tag; no foundation change.

## Skill growth and opposed checks (toolbox rows 5 and G5)

[Toolbox rows 5 and G5](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#skill-growth-and-rating-declarations) govern it; the PM brief is in Beads `loka-kgd.19` (2026-10-10).

- **Growth.** A skill may declare `growth`, 1 to 8 strictly increasing positive use counts: the counts at which the level rises by one: for a taught skill they reach levels 2, 3 and so on, for an untaught one levels 1, 2 and so on. The count is a reserved player fact `uses_<key>` (int, default 0, minimum 0, maximum the last `growth` entry), synthesized beside `skill_<key>` only for a skill with growth and written only by skill@1. _Why a fact, not a row like levelling's:_ fact@1 already gives the op, composition, save, replay and the typed-value invariant, and the count is one bounded integer per character and skill; a new row would need a new delta op and its composer for no added rule.
- **Level.** Derived on read, never stored: 1 when the skill is acquired (`skill_<key>`), else 0, plus the number of `growth` entries at or below the count. A skill without growth reads 1 acquired, 0 not. Qualification does not enter: it gates actions through their policies, as before.
- **Opposed check.** A scripted action check `{kind: "opposed", key}` names exactly one of `skill` or `attribute`. It draws no RNG and passes when the commanded actor's value, read at admission, is at least the `rating` of the scripted action's target detail: the skill's level, or the attribute's value as [attribute@1](#attribute1-kerneltssrcmechanicspolicyts60) reads it. The detail of a scripted action with an opposed check must declare `rating` (an integer), unless the check names an `npc`: then the rating is that NPC's value of the attribute ([row G3](#statuses-on-npcs-and-things-toolbox-row-g3)).
- **Use.** A [win](#a-win-loka-kgd201) is one use of the skill it was struck with. Each accepted perform of a scripted action whose opposed check names a skill with growth is one use, passed or failed: after the check event (position 1) the count gains 1, as a `fact.assign` whose `fact_changed` takes position 2; the outcome's `steps` follow. The check reads the level before this use. At the maximum nothing is written, so practice stops at the last authored threshold and no gate exists beyond the authored ratings (trap 6). A rejected command uses nothing.
- **No leaf.** Neither acceptance needs a policy to read a level; `skill_compare` came later with its first gating consumer, [row FD2](#passive-skill-voices-toolbox-row-fd2).
- **Book.** Nothing new yet: the level reaches the player only through check outcomes; showing it on the Character page is a separate designer-approved Book change.
- **Sampler.** `cartridges/skills_sampler`: `pick` with growth `[1, 2, 3, 4, 5]`, not taught, and STR 8; in one room a chest rated 3, a gate rated 5 and a vault rated 7. Picking the gate fails five times (levels 0 to 4) and opens on the sixth (level 5); then picking the chest passes (5 ≥ 3) and the vault fails (5 < 7), and the count stays 5; forcing the vault by STR passes (8 ≥ 7).
- **Composition record.** Consumer: scripted actions. Reads: the skill acquisition fact, the count fact, attribute@1 values and the target detail's definition. Writes: the count by `fact.assign`; events: the existing `check_passed`/`check_failed` and `fact_changed`; jobs and save rows: none new. Reused: check@1, fact@1 reserved facts and their ownership, attribute@1 `value`. New: the `growth` and `rating` fields and the `opposed` check kind; no foundation change.

## A win (loka-kgd.201)

What killing a foe teaches and pays ([declarations](cartridge.md#skill-growth-and-rating-declarations); owner decisions of [2026-12-31](../decisions/owner-decision-fighting-skills-2026-12-31.md) and [2027-01-01](../decisions/owner-decision-skill-trees-2027-01-01.md); design [section 8, row 7](../design/combat-round-2026-12-31.md)). Every part is optional: a cartridge that uses none keeps its bytes, hash and receipts. Installed kernel 1.168.

- **Struck.** A win is struck with a skill when the player's own blow in a round takes the foe's last health. The skill is the one the blow was struck with: the wielded weapon's `skill` while the weapon is usable, else `world.combat.player_attack.skill`, if the cartridge names one. The round itself counts it (`learn`, `kernel/ts/src/mechanics/combat/round_attack.ts`), so a spell, an ally, a bleed, a poison or a fall never does, and a blade that breaks on the blow still teaches its own skill.
- **Worth.** The foe must be listed in `world.levelling.kills`; one worth no experience teaches nothing, so a cartridge without that list has no practice from wins.
- **Helpless.** A foe that never had a chance to strike back gives no practice and no experience (`helpless`, `kernel/ts/src/mechanics/combat/win.ts`, the one test both read). Its corpse, its drops and its `death_credit` fact stay, so no quest waits on it. In a fight: a [status that blocks `attack`](#command-blocks-and-resistances-on-a-status-toolbox-rows-sr4-and-sr5) held it at the end of every round so far and when the last blow landed; in round 1, before any round has ended, only the last blow counts. So a foe held after the fight opened but before its first turn is helpless, whoever opened the fight; a free foe killed by the opening stroke was beaten fairly, and one tripped after round 1, or freed of its hold for one round's end, still teaches. A hold refreshed before it ends stays one hold.
- **The list.** The encounter row keeps `helpless_ids` ([protocol](protocol.md#encounter-and-round-supplements-m6-a)): the end of round 1 writes the foes then held, each later round's end keeps those still held and still in the fight, and none is no field. A row in round 1 has no list, and a closed row keeps its last one, unread. No foe joins a fight after it opens (a pack's roster never refills: `admission`, `kernel/ts/src/mechanics/combat/behavior.ts`, and composition refuses a new member), so the list never has to grow.
- **Outside a fight.** A spell's kill of a foe in no fight is judged by the world before the cast: helpless when a status held it, or when Attack would have been refused or could not have seen it (a sanctuary, a seated or unseeing caster, an unattackable foe). _Consequence:_ while the player fights one foe, Attack on another is refused, so a spell that kills a bystander pays nothing.
- **Once.** The use is a `fact.assign` of `uses_<key>` in the killing round's writer group, so a replayed press returns its receipt and a closed encounter never counts again.
- **Known limits.** A foe that flees, or a foe whose turns a [shot](#ranged-first-strike-toolbox-row-17) took, had its chance; so had a pack member free at a round's end whose turn had not come yet. A fight left and begun again is judged afresh: a foe held and worn down, fled from, then killed after the hold ends teaches and pays; one fought fairly, fled from, then held, does not. An unlearned skill reads level 0, so a term with pivot 1 makes its blows worse than the attack's own number.
- **Sampler.** `cartridges/toolbox_showcase`: Blade grows at 3, 8 and 15 wins, each level adding to the sword's chance to hit (`world.derived.hit_chance`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: the combat round's player blow and `deathCredit`. Reads: the status rows, the encounter row, `levelling.kills`, the skill's level, and for a spell Attack's own admission (`visible`, `attackRefused`). Writes: the existing `fact.assign` of `uses_<key>` and `helpless_ids` on the existing `encounter.advance`; events: `fact_changed`; jobs, delta ops and save rows: none new, one optional field on the encounter row. Reused: skill@1's use (`used`, shared with an opposed check), `derived`, `barring`, `engaged`, the round's writer group. New: `helpless_ids`, `player_attack.skill`, a derived term's `skill`. Foundation change: encounter compose lets round 1 write the list from the fight's own foes and a later round only shorten it (`kernel/ts/src/foundation/compose_encounter.ts`).

## Moves (loka-yv6fu.2)

What the player picks in a fight, and the list the picks wait in ([declarations](cartridge.md#move-declarations); [protocol](protocol.md#encounter-and-round-supplements-m6-a); owner decision of [2026-12-31](../decisions/owner-decision-fighting-skills-2026-12-31.md); design [section 9](../design/combat-round-2026-12-31.md)). A cartridge without `world.combat.queue` keeps its bytes, hash, draws and receipts. Installed kernel 1.169.

- **A move** is a scripted action whose target is `move`. It is offered only in a fight. Its requirements are the action's own: `policy`, `costs`, `cooldown`. It strikes (`strike`), or its steps give a status to the player or, with `at: foe`, to the foe, or both.
- **Lining up.** `perform` of a move in a fight puts its key at the end of the encounter row's `queue` and does nothing else: no cost, no cooldown, no line, no `action_completed`, so no quest counts it. Refused: outside a fight (`invalid_state`), with a target or an item (`invalid_target`), while its policy fails (its own `reason`), and when the queue holds `world.combat.queue` keys (`invalid_state`, cause `queue_full`). A move that cannot be paid, or is cooling, may be lined up: the round that reaches it decides. The GameView offers a cooling one with its `ends_at` and `duration` ([protocol](protocol.md#gameview)). The same move may wait twice.
- **Clear.** `clear_queue` empties the list, offered only while there is one. Nothing else is lost, for nothing was paid.
- **The round.** A round that will have its turns takes the first key before its first opportunity (`useMove`, `kernel/ts/src/mechanics/combat/queued.ts`), so a guard stands even when the foe goes first. It admits the move as `perform` does, now: policy, cooldown, costs. Then, in the round's own proposal, it pays, starts the cooldown at the round's due time, resolves the check, runs the steps and emits `action_completed` (not after a failed check). The next round takes the next key.
- **The turn.** A `strike` replaces the swings of the player's turn with its `attacks` and adds its `chance` and `damage` to the blow's, after every other bonus; the weapon still strikes, wears, learns and bleeds as in any round. A move without a strike, or one whose check failed, leaves the turn empty. A strike without `narration` is told in the fight's own lines.
- **Dropped.** A move not admitted when its round comes costs nothing and starts no cooldown: its `reason` is told and the player's ordinary turn follows. So is a strike the player cannot make, off their feet or held by a status that blocks `attack`; a guard can still be raised then. Only its round and Clear drop a key. A fight that closes leaves the list on the closed row, unread, and a round that closes the fight before its turns charges nothing.
- **The foe** of `at: foe` is the one the player's turn is aimed at when the move is used. A move lined up against a foe that has died goes to the next one.
- **The opening round.** Under `initiative` an Attack resolves round 1 at once, before anything can be lined up, so it uses no move. Without it, or when a spell opens the fight, round 1 is an ordinary round and takes the first key.
- **Reopened** with several rounds due, each round takes one key, in order. The row is refused when it is open and its list is longer than `world.combat.queue` or names a key that is no move of the cartridge (`queueValid`, `kernel/ts/src/mechanics/combat/saved.ts`).
- **Draws.** A move draws nothing (the compiler refuses a luck check), so the round's budget and the order of its draws stay; its strike's swings add to the budget as any [swings](#swings-loka-kgd200) do.
- **Known limits.** A move's status runs in seconds and must be over before the next round, so the compiler holds it under `world.combat.interval`; statuses counted in rounds come with the big attacks. A move's steps are `status.apply` alone. The end of a foe's status is not told. In a pack one foe strikes each round, in turn, so a Break on the foe being fought is lost in a round where another strikes. Spells are not lined up. Without `initiative`, or when a spell opens the fight, a foe put off balance in round 1 is [helpless](#a-win-loka-kgd201) until a round ends with it free.
- **Sampler.** `cartridges/toolbox_showcase`, any fight: Strong blow (one swing, chance +5, damage +3), Guard (`on_guard`, a quarter of a blow's harm) and Break (`off_balance`, the foe loses its turn), a queue of three.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: `perform`, `clear_queue` and the combat round (`ordinaryRound`, `resolvePack`). Reads: the encounter row, the move's policy, cooldown and pools, position@1's standing, status@1's bars. Writes: `encounter.queue` from a press or Clear; in a round the action's own ops and the shorter `queue` on the existing `encounter.advance`. Events: `action_completed`, `status_applied`, `check_passed` and `check_failed` as any scripted action emits them; jobs: a status's own. Reused: the whole scripted-action run (`performed`, shared by perform, cast and the round), `admission`, `refusal`, `attackProfile`, `successor`, `prefix`. New: the `move` target, `world.combat.queue`, the row's `queue`, the op, `clear_queue`, the cause `queue_full`. Foundation change: composition takes `encounter.queue` on an open row only, and an `encounter.advance` whose `queue` is the row's or the row's without its first key (`kernel/ts/src/foundation/compose_encounter.ts`); `cooldown.start` may be dated inside an advance, from its base clock to its end (`kernel/ts/src/foundation/compose.ts`), for a round that runs while the clock moves.

## Hidden passages and search (toolbox row 11)

[Toolbox row 11](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#hidden-passage-declarations) govern it; the PM brief is in Beads `loka-kgd.26` (2026-10-10).

- **Hidden face.** An exit may declare `hidden_until {fact, equals}`. While the commanded character's value of that fact differs from `equals`, the exit does not exist for that character: [movement@1](#movement1-kerneltssrcmechanicsmovementrulets) `sight` (scan and the GameView's exits) omits it, the D10 map draws no link for it even when both rooms are visited and no unexplored stub from a visited room, and a Move through it is `not_found`, the same code as a direction with no exit, decided before barrier, water, position or fare admission, so a forged Move learns nothing. A hidden face carries no barrier, so no door verb (open, close, lock, unlock, knock) can name it. Each face is declared on its own: a passage hidden from one side may stand open from the other. A fleeing NPC never takes a face that declares `hidden_until`, whether or not the player has found it: hound flight (`kernel/ts/src/mechanics/combat/behavior.ts` `flightExit`) and sighted refuge (`kernel/ts/src/mechanics/population/behavior.ts` `refuge`) skip it, so no enemy_fled or sight narration names it; the NPC has no value of the fact, and reading the player's would make NPC moves depend on the player. The player's Flee skips a face hidden from them (it draws from the moves admission allows). A patrol leg with any hidden face to its next room, or an expedition route edge through one, is refused at load ([declarations](cartridge.md#hidden-passage-declarations)). A wandering population member skips it too, through the one NPC exit check `npcPassage` ([row W26](#npcs-use-doors-toolbox-row-w26)); the crow keeps `passage` (known limit: a crow corridor through a hidden face is not refused at load).
- **Search.** Discovery is an ordinary [scripted action](#scripted_action1-mechanicsscripted_actionrulets49) whose outcome assigns the fact, with or without a [check](#check1-mechanicsscripted_actioncheckts); the fact is normally `player`-scoped so the find belongs to the character, like D10's visited rooms. _Why a fact, not a discovered-exit row:_ fact@1 already gives the op, save, replay and per-character scope; a row would need a new delta op for no added rule.
- **No leaf.** Gating reads the fact directly; no policy leaf is added, so the [leaf-set rule](#property-tags-and-the-policy-leaf-set-toolbox-row-g1) does not apply.
- **Book.** No new element: the found exit joins the existing Exits list, Scan and Map; the search's authored narration tells the player what changed. (Wording proposed; designer to approve.)
- **Sampler.** `cartridges/hidden_sampler`: a hall whose east face to a study is hidden until the player fact `panel_found`; `search` on the hall's panel sets it. The hall also leads north to a gallery, east to a stairhead and south to the study, whose west face back to the hall is not hidden. Before the search the hall lists only north, a forged `move east` is `not_found`, and after walking hall, gallery, stairhead, study, hall the map links the study west but not the hall east; after it the hall lists east, the map links it and the move succeeds.
- **Composition record.** Consumer: movement admission, `sight`, the D10 map, NPC flight and refuge, and the patrol and expedition route checks. Reads: the exit's definition and one fact value; writes, events, jobs and save rows: none new (the search writes through fact@1). Reused: fact@1 values and scopes, scripted actions, the `corpse_ingress` `{fact, equals}` shape and its reference checks. New: `Connection.hidden_until` and the `hidden` predicate (`kernel/ts/src/mechanics/lookups.ts`, beside `exitOf`); no foundation change.

## Time windows: hour and moon gates (toolbox row 10)

[Toolbox row 10](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#time-gate-declarations) govern it; the PM brief is in Beads `loka-kgd.27` (2026-10-10).

- **`sky {lunar}`** (owned by `calendar@1`): holds when the lunar phase at the committed clock is `lunar`: the phase of the last `calendar.lunar.phases` cut at or before ((clock - origin) mod period), the value the calendar status already shows (`lunarPhase`, `kernel/ts/src/mechanics/calendar.ts`). Derived on read, never stored or ticked ([trap 1](../MECHANICS-TOOLBOX.md#traps)). One phase per leaf; a set of phases is an `any` of leaves. The field is named for the calendar cut it reads, so [row 31](../MECHANICS-TOOLBOX.md#ranked-toolbox) adds its weather, season and tide as alternative fields of the same leaf (`exactlyOneRequired`), not new leaves. It names no definition, so it has no `Loka.Content.LeafRefs.all` entry. The hour gate is the existing `time_window` (schedule@1).
- **Gate.** A barrier definition's optional `opens_when` (a Policy) must hold for `open`: after the state checks (a locked barrier is still `exit_locked`), a failing condition refuses `invalid_state`. Close, lock and unlock ignore it, and an open barrier stays open when the condition stops holding: nothing closes it on a clock edge. The check is in `transition` (`kernel/ts/src/mechanics/barrier/rule.ts`), so the GameView offers Open on that door as an available verb only while the condition holds, and the exit stays `exit_closed`. A barrier, not an exit, carries the gate: movement admission is unchanged.
- **Closing (`loka-3vv5d.14`).** `closes_when` is the twin: it must hold for `close`, after the state checks, else `invalid_state`; open, lock and unlock ignore it. A door broken off its hinges has one that fails once it is broken, so the player cannot push it shut. A reaction's `barrier.set` ignores both.
- **Words.** `opens_reason` and `closes_reason` are the line the player reads when that condition, and no check before it, refuses ([a lock's own words](#locks-own-words)). A player who walks into the closed door is refused `exit_closed` with the same `opens_reason`: that is what keeps them from opening it.
- **Book.** Nothing new: without a line of its own, outside its window the closed door shows no Open, as a locked one does; a typed `open` is refused with the existing invalid_state wording. With `opens_reason` it says so. A description variant on the same leaf still serves a sign to read before trying ([trap 12](../MECHANICS-TOOLBOX.md#traps)).
- **Sampler.** `cartridges/time_sampler`: 100 units an hour, 10 hours a day, a lunar period of 2000 (`new` from 0, `full` from 1000). From the hall the silver door north (`opens_when: sky lunar full`) is refused at 0 and 999, opens at 1000, is refused again at 2000 and opens at 3000; the brass door east (`opens_when: time_window 2 to 4`) is refused at 199, opens at 200, is refused at 400 and opens at 1399. The hall's description has a full-moon variant.
- **Composition record.** Consumer: barrier@1's `open` and every policy site (variants, scripted actions, reactions). Reads: the committed clock and the authored calendar; writes, events, jobs and save rows: none. Reused: the policy evaluator and its step budget, the lunar cut lookup of the calendar status, barrier@1's transition and the GameView door verbs. New: the `sky` leaf and `BarrierDefinition.opens_when` (later its twin `closes_when` and the two lines); no foundation change.

## Rope and climb (toolbox row 30)

[Toolbox row 30](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#climb-declarations) govern it; the PM brief is in Beads `loka-kgd.28` (2026-10-10).

- **Climb face.** An exit may declare `climb {item, damage, fell}`. A [movement@1](#movement1-kerneltssrcmechanicsmovementrulets) Move through it is admitted exactly like any other (a [hidden face](#hidden-passages-and-search-toolbox-row-11) is still `not_found`, a barrier still bars it, position and fare still apply); only then does the climb decide. A mover whose body holds `item`, directly or inside a container it carries (the `has_item` reading, `kernel/ts/src/mechanics/policy.ts` `held`), climbs down: the move is ordinary. One without it falls: the move still happens (the body lands in the destination, with the same transfer, events and route progress), and it also loses `damage` HP after the fare, as one more `resource.adjust` after the transfer, with the authored `fell` narration first. The player's Flee may choose a climb face and falls the same way. _Why a named item, not a tag:_ the aid is one authored thing, the reference and its checks already exist, and a `rope` tag would add an engine vocabulary entry for a single consumer; a cartridge that wants several aids authors several faces or waits for a G4-style use verb.
- **A fall never kills.** The loss stops at 1 HP (or the pool's minimum, if higher); there the climber still falls (narrated) and loses nothing. _Why:_ a death inside a Move would compose the transfer with the [death sequence](#death1--corpse-custody-and-same-body-return-m5-b-foundation) (a corpse in the destination, the return to the shrine, a new `entity_died` cause in the event contract) for a slice of size S; the fall is a consequence, not a gate ([trap 8](../MECHANICS-TOOLBOX.md#traps)). A lethal fall is a later row if a cartridge needs one.
- **NPCs.** An NPC never takes a face that declares `climb`: hound flight (`kernel/ts/src/mechanics/combat/behavior.ts` `flightExit`) and sighted refuge (`kernel/ts/src/mechanics/population/behavior.ts` `refuge`) skip it, and a patrol leg with any climb face to its next room is refused at load ([declarations](cartridge.md#climb-declarations)). A wandering population member skips it too (`npcPassage`, [row W26](#npcs-use-doors-toolbox-row-w26)); the crow keeps `passage`, so a crow corridor through a climb face is a known limit like the escort's. Known limit (open): an escort follower may still cross a climb face, unhurt; cartridges keep escorts off climb faces until a later row decides.
- **No leaf.** Admission reads the item's custody directly; no policy leaf is added, so the [leaf-set rule](#property-tags-and-the-policy-leaf-set-toolbox-row-g1) does not apply.
- **Book.** No new element: the exit stays in the Exits list, Scan and Map; the fall shows as its authored narration line and the HP change. (Wording proposed; designer to approve.)
- **Sampler.** `cartridges/climb_sampler`: a clifftop (HP 10, no regeneration) whose down face to a ledge is a climb needing the rope that lies there (damage 4); the ledge's up face is plain. Climbing down without the rope four times leaves HP 6, 2, 1 and 1, each time on the ledge with the fall narrated; after taking the rope the climb is unhurt and silent.
- **Composition record.** Consumer: movement (`moveSequence`, `kernel/ts/src/mechanics/movement/sequence.ts`), NPC flight and refuge, and the patrol route check. Reads: the exit's definition, the item's custody and the HP level after the fare; writes: one `resource.adjust` of HP; events, jobs and save rows: none new. Reused: movement admission and its hidden and barrier gates, `has_item`'s `held`, `resource.adjust`, narration keys, item reference checks. New: `Connection.climb` and the `fall` helper (`kernel/ts/src/mechanics/movement/shared.ts`); no foundation change.

## Narration variety and visit tiers (toolbox row W7)

[Toolbox row W7](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#narration-variety-declarations) govern it; the PM brief is in Beads `loka-kgd.29` (2026-10-10). Owned by the ruleless `alternates@1`, opt-in: Chapter 1 and the corpus do not lock it and are unchanged.

- **Alternates.** `alternates` maps a text key to its alternates. Every committed narration line whose key has alternates shows one of the key and its alternates, `n` lines in all, chosen once when the proposal is composed (`propose`, `kernel/ts/src/runtime/proposal.ts`; the pick is `kernel/ts/src/mechanics/alternates.ts`): line `i` (0 the key itself, then the alternates in order), where `i` is the first four bytes of SHA-256 of the UTF-8 string `<command id>:<key>`, read as a big-endian unsigned integer, modulo `n`. The authority RNG is never drawn ([trap 5](../MECHANICS-TOOLBOX.md#traps)), so a world reaches the same state with and without alternates. The receipt stores the chosen key, so redisplay and reopen show the same line, and replaying the same command ids replays the same lines; every line is authored ([trap 4](../MECHANICS-TOOLBOX.md#traps)). An alternate is shown as written: its own alternates are not applied. Lines with the same key in one command show the same alternate. Only committed narration varies: descriptions and labels the GameView derives from state have no command id and show their key. What reads a told line back from a save (a sale, a meal, a bandage, an answer) takes the one wording its command picks, and refuses any other.
- **`visited_count {room, at_least}`** (owned by `alternates@1`): holds when the actor's count of accepted body entries into `room`, the current entry included, is at least `at_least` (at least 1). A new character's start room counts as visited once (D10 records it at creation); any other room's count is 0 until the actor enters it. Two entries into the room in one command count twice (the second `visit.record` follows the first in the same writer group). It is stored, not derived: rules are pure over committed state and the visits relation records a room once, so nothing committed counts entries. With `alternates@1` and `knowledge@1` locked, every later entry writes `visit.record` with `from`, the current row, and `value.count`, its count (1 when absent) plus one; a first visit has neither. Composition and the knowledge invariant refuse a missing, stale or skipped count (`protocol/fixtures/knowledge_composition.json`). Without `knowledge@1` nothing is recorded and the count stays 0; the compiler warns (VISITS_UNRECORDED, the build succeeds). A tier is a description variant on this leaf: the first visit shows the base description, the tenth the variant.
- **Save.** `VisitedRoom` gains the optional `count` (at least 2; absent means 1) and `visit.record` the optional `from`; the host keeps both in the existing `visited_rooms` rows. A world without `alternates@1` saves exactly as before.
- **Book.** Nothing new: a varied line is an ordinary narration line, a tier an ordinary description.
- **Sampler.** `cartridges/variety_sampler`: in the hall, `walk` narrates `narration.walk` or one of its two alternates; over twelve walks all three show, and the same command ids give the same lines. The garden north shows its long description on visits one to nine and the one-line `room.garden.familiar` from the tenth.
- **Composition record.** Consumer: every committed narration line (scripted actions, reactions, jobs) and every policy site (variants, scripted actions, reactions, gates). Reads: the command id, the cartridge's alternates, the actor's visit rows; writes: the `visit.record` count; events and jobs: none. Reused: the proposal's narration, SHA-256, the knowledge recorder and its composition, the policy evaluator and description variants. New: `alternates`, the `visited_count` leaf, `VisitedRoom.count` and `visit.record.from`; the only foundation change is the counted visit in composition.

## Derived sky: weather, season and tide (toolbox row 31)

[Toolbox row 31](../MECHANICS-TOOLBOX.md#ranked-toolbox) (W5 merged into it); [declarations](cartridge.md#sky-declarations) govern it; the PM brief is in Beads `loka-kgd.30` (2026-10-10). Archived precedent: spec 21 `tide@1` (derived, never stored).

- **Derived, never stored.** `calendar.season` and `calendar.tide` are cycles shaped like `calendar.lunar` (`CalendarCycle`: `period`, `origin`, ordered `phases` cuts in logical units): the phase at the committed clock is the last cut at or before ((clock - origin) mod period). `calendar.weather` is a table of `{phase, weight, wet?}`; each calendar day (the status `day`, floor(clock / day length) + 1) takes one entry with probability weight / total weight. The draw is the first four bytes, read as a big-endian unsigned integer, of SHA-256 over the UTF-8 text `weather:<world context id>:<day>`, modulo the total weight, walked down the table in order. The world context id is the stable per-world key (`World.context`): `state.rng` advances on every authority draw, so it is never read ([trap 5](../MECHANICS-TOOLBOX.md#traps)); the same world and day always give the same weather, whatever the authority seed. Nothing is written, ticked or saved ([trap 1](../MECHANICS-TOOLBOX.md#traps)). One reader serves every consumer: `sky(cartridge, context, time)` and `weather(...)` in `kernel/ts/src/mechanics/calendar.ts`.
- **`sky {weather | season | tide}`**: the [row 10 leaf](#time-windows-hour-and-moon-gates-toolbox-row-10) takes exactly one of `lunar`, `weather`, `season` or `tide` (`exactlyOneRequired`) and holds when that derived phase is the named one.
- **`exposed`** joins the closed `Tag` set (rooms declare it; it has a `Resistances` member like every tag, which no weapon uses). light@1's `ignite` is refused `invalid_state` while the body's room is `exposed` and the day's weather entry is `wet`, inside the shared `transition` (`kernel/ts/src/mechanics/light/shared.ts`), so the GameView offers no Ignite there. A torch already lit stays lit when rain begins or when carried into the rain: putting it out would need a clock edge (trap 1).
- **Book.** The status line shows the weather in words after the sky glyph and the hour and adds weather, season and tide to the glyph's accessible label ([Book UI](book-ui.md#world-and-status-entry); trap 12). A cartridge says why a torch will not light with a description variant on `sky weather` (the sign is in the text).
- **Sampler.** `cartridges/sky_sampler`: 100 units an hour, 10 hours a day; weather `clear` 1, `rain` 1 (wet); season `spring` from 0 and `autumn` from 2000 of 4000; tide `low` from 0 and `high` from 250 of 500. The yard (`exposed`) has a rain variant; the shed east is sheltered. With world id `5b7d9f1a-3c5e-4a7b-9d1f-4a6c8e0b2d4f` days 1 to 5 are rain and day 6 is clear: a held torch is refused in the yard on day 1, lights in the shed, and lights in the yard at 5000.
- **Out of scope.** Seasonal weather tables, tide-gated connections (archived `tide@1`), a rain status row (no state: trap 11) and dousing a lit flame.
- **Ambient sampler (toolbox row FD8).** `cartridges/ambient_sampler`: the yard's description is a variant on `sky {weather: rain}` with `time_window` 21 to 5 (`room.yard.rain_night`), another on clear with `time_window` 5 to 8 (`room.yard.clear_dawn`), else `room.yard.description`. Content only: derived on read, no state, event or job, so no reaction narrates (a reaction's only voice is a status line).
- **Composition record.** Consumer: description variants and every policy site, the GameView calendar status, light@1's ignite; later W25 exposure through `sky()` and `weather()`. Reads: the committed clock, the world id and the authored calendar; writes, events, jobs and save rows: none. Reused: the lunar cut lookup (now `CalendarCycle`), the policy evaluator, G1 tags, light@1's shared transition and the GameView verb filter, the SHA-256 foundation. New: `calendar.weather`, `.season`, `.tide`, three `sky` fields, three `CalendarStatus` fields and the `exposed` tag; no foundation change.

## Pick and force a barrier (toolbox rows 13 and G12)

[Toolbox rows 13 and G12](../MECHANICS-TOOLBOX.md#ranked-toolbox), content only; [declarations](cartridge.md#pick-and-force-declarations) govern it; the PM brief is in Beads `loka-kgd.35` (2026-10-10).

- **Content, not a barrier field.** A keyless barrier starts `closed` with an [`opens_when`](#time-windows-hour-and-moon-gates-toolbox-row-10) that reads an instance fact (`fact_compare picked true`); a [scripted action](#scripted_action1-mechanicsscripted_actionrulets49) on a detail that stands for its lock, with an [opposed check](#skill-growth-and-opposed-checks-toolbox-rows-5-and-g5) against the detail's `rating`, assigns that fact on success. _Why not a barrier field or a new verb:_ failure must be able to write something (a jam, a use of the skill), and only an accepted scripted action with a check commits a failure (04 §5.0); a barrier verb that fails is a rejection and changes nothing. A scripted action step that changes barrier state would also have to pass `BARRIER_UNREACHABLE_KEY`, which the compiler raises for a locked barrier with no key in reach; a closed barrier behind `opens_when` needs neither.
- **Pick (row 13).** The check names a skill (`{kind: "opposed", skill}`), so each attempt, passed or failed, is a use and the level grows by the skill's `growth` (rows 5 and G5). The check draws no RNG, so replay needs nothing new.
- **Jam.** "Failure may jam" is authored per scripted action: failure `steps` that assign a jam fact, and a scripted action policy that requires it false, so a jammed lock offers no more picks. A scripted action whose failure assigns nothing can be retried. The jam gates only further picks, not the barrier itself: a cartridge that jams a lock a quest needs gives it another way, such as force.
- **Force (row G12).** The check names an attribute (`{kind: "opposed", attribute: "str"}`, row 2's attribute@1 value) and the scripted action's policy reads the barrier's tag with [`has_tag {barrier, tag: "fragile"}`](#property-tags-and-the-policy-leaf-set-toolbox-row-g1), so against a door without `fragile` (iron, `metal`) the force is shown unavailable and refused; success assigns the fact its `opens_when` reads (an `any` when a door can be picked or forced).
- **After.** The fact stays: the barrier then opens and closes like any other and, without a `key_item`, can never be locked again (`not_owned`).
- **Known limit (open).** A scripted action targets a room detail and items have no fixed flag, so a pickable container should stay where its lock detail is; the sampler's chest can still be carried off, and its lock picked from the storeroom. Each force scripted action also carries its own `has_tag fragile` condition: a force scripted action written without it would force any door.
- **No leaf.** Gating reads facts and tags through existing leaves; the [leaf-set rule](#property-tags-and-the-policy-leaf-set-toolbox-row-g1) does not apply.
- **Book.** Nothing new: until the fact holds the closed door or lid shows no Open, as a locked one does; the pick and force scripted actions are offered as actions with their authored labels, shown unavailable while their policy fails (a jammed lock, a door without `fragile`, a lock already picked), and a jammed lock says so in a description variant, an unforceable door in its base description ([trap 12](../MECHANICS-TOOLBOX.md#traps)). (Wording proposed; designer to approve.)
- **Sampler.** `cartridges/barrier_sampler`: `pick` with growth `[1]`, not taught, and STR 8. In the storeroom a keyless chest (an item whose lid opens when `chest_picked`) with its lock detail rated 1, a fragile wooden door north (`wooden`, `fragile`; opens when `door_picked` or `door_forced`) rated 5 whose failed pick sets `door_jammed`, and an iron door east (`metal`) rated 5 whose force scripted action requires `fragile`. Opening the chest is refused, the first pick fails (level 0), the second passes (level 1) and the chest opens; picking the door fails (1 < 5) and jams it, so a second pick and opening north are refused; forcing it passes (8 ≥ 5) and north opens; forcing the iron door is refused and east stays shut.
- **Composition record.** Consumer: scripted actions and barrier@1's `open`. Reads: instance facts, skill and attribute values, the detail's `rating`, the barrier's tags. Writes: facts by `fact.assign` and the use count; events: the existing `check_passed`/`check_failed` and `fact_changed`; jobs and save rows: none new. Reused: check@1's opposed check, skill@1 growth, attribute@1, tag@1's `has_tag`, row 10's `opens_when`, fact@1. New: nothing in the engine and no field.

## Traps: trigger, disarm and reset (toolbox row 12)

[Toolbox row 12](../MECHANICS-TOOLBOX.md#ranked-toolbox), content only, after [C2-M03](../archive/LATER-MECHANICS.md) (one trap with revealed state, one trigger, one legal avoidance path; reset policy is content, never inferred); [declarations](cartridge.md#trap-declarations) govern it; the PM brief is in Beads `loka-kgd.73` (2026-10-10).

- **Content, not a trap field.** A trap is two instance bool facts (spent and disarmed), a [row 1](#status-effects-over-time-toolbox-row-1) status and three [reactions](#reaction1-kerneltssrcmechanicsreactionts); its avoidance is a [search](#hidden-passages-and-search-toolbox-row-11) and a disarm scripted action. _Why no engine state (the row's barrier-state and bleed-job hints):_ fact@1 already gives the spent and disarmed state its op, save row, replay and scope, the status gives the timed harm, and W1's triggers give every event a trap fires or resets on; a trap row or job would add a delta op and a save section for no rule these lack.
- **Trigger.** A reaction on the event that springs it (the sampler: `entity_entered_room` into the vault) whose `when` requires both facts false applies the status and assigns the spent fact. The status lands on the event's subject, the entrant (row G3); the spent write makes it fire once: a second crossing finds the fact true and the rule does not match. Removing the write is the red control.
- **Disarm.** A scripted action on a room detail with an [opposed check](#skill-growth-and-opposed-checks-toolbox-rows-5-and-g5) against the detail's `rating` assigns the disarmed fact on success; its policy may require a player fact a search scripted action sets (row 11), so the trap must be found first. A failed disarm of an armed trap harms the doer through a reaction on `check_failed {check}` gated on the spent fact false, whose status lands on the actor's body ([reaction@1](#reaction1-kerneltssrcmechanicsreactionts)): `status.apply` is a reaction step, not a scripted action outcome op.
- **Reset policy.** Authored per trap as one more reaction that assigns the spent fact false, gated on it being true; with none the trap is one-shot. The sampler re-arms on [`clock_hour`](#exposure-cold-hot-damp-and-windy-toolbox-row-w25) (one firing per settlement, its known limit), so the plate stays spent until the next game-hour boundary, from a moment to an hour, not a fixed time after it fired; `status_expired`, `entity_entered_room` elsewhere or `rested` serve as well. A disarmed trap never fires again whatever the reset does, since the trigger reads the disarmed fact.
- **Known limits.** The facts are instance-scoped, so a trap sprung or disarmed by one character is so for every character of the world. Any entrant springs it: a scheduled NPC walking in takes the status (row G3) and spends the trap; an author who wants only players to spring it keeps NPC routes away.
- **Traps.** Trap 11: no status row on the plate; its state is two facts. Trap 12: the found, disarmed and harm states are words (the detail's variants and the status's lines).
- **Book.** Nothing new: the search and disarm are offered as actions with their authored labels, the disarm shown unavailable until the trap is found and after it is disarmed; the found and disarmed states are the detail's description variants; the harm is the status's applied line and condition. (Wording proposed; designer to approve.)
- **Sampler.** `cartridges/traps_sampler`: an antechamber whose `flagstones` (rating 1) hide a plate on the vault threshold north; `poison` lasts 300, -1 hp every 60, hp 10 with no gain; `disarm` grows `[1]`, not taught. Entering the vault at 0 poisons (ends 300) and spends the plate; re-entering at 120 changes nothing; at the 3600 clock_hour the plate re-arms (hp 6) and the next entry opens generation 2 (ends 3900). On a fresh world disarm is refused before the search; after it the first disarm fails (level 0 < 1) and poisons the doer, the second passes, and entering at 120 leaves the poison as it was.
- **Composition record.** Consumer: reactions, scripted actions and description variants. Reads: two instance facts and one player fact, the skill level and the detail's `rating`. Writes: `fact.assign` and the status transition; events: the existing `entity_entered_room`, `check_failed`, `fact_changed` and `clock_hour`; jobs: the existing status and calendar jobs; save rows: none new. Reused: row 1's status, G3's subject-following apply, W1's `check_failed` trigger and filter, W25's `clock_hour`, row 11's search-by-fact, G5's opposed check, fact@1. New: nothing in the engine and no field.

## Sequence and combination puzzles (toolbox row 26)

[Toolbox row 26](../MECHANICS-TOOLBOX.md#ranked-toolbox), content only; [declarations](cartridge.md#puzzle-declarations) govern it; the PM brief is in Beads `loka-kgd.75` (2026-10-10). Riddles are dialogue's (`mechanics/dialogue/shared.ts`); this row adds the order and dial puzzles.

- **Content, not a puzzle field.** A puzzle is bounded int instance facts, one scripted action per lever or wheel (a room detail), [reactions](#reaction1-kerneltssrcmechanicsreactionts) on `action_completed {action}` and a barrier whose [`opens_when`](#time-windows-hour-and-moon-gates-toolbox-row-10) compares the facts. _Why no engine state:_ fact@1 gives the progress its op, save row, replay and scope; reactions run in rule-key order and each rule's `when` reads the writes of the rules before it in the same delivery, so an ordered pair of rules is a conditional step, and the later rule's write of the same fact wins ([reaction@1](#reaction1-kerneltssrcmechanicsreactionts); archived 04 §5.3 differs: [difference 11](DIFFERENCES.md)).
- **Order puzzle.** An int fact counts how many levers of the order are pulled in a row (the sampler: `lever_stage` 0 to 3, order A, B, C). The first lever's scripted action assigns 1 itself, so pulling it always restarts the order at 1. Every other lever has two reactions: a reset (`when` not stage == its place - 1, assign 0) whose key sorts before its step (`when` stage == its place - 1, assign its place); `lever_b_reset` before `lever_b_step`. Any other lever pulled out of turn resets to 0, and a reset never lets its own step fire, since the step reads 0. Keying the reset after the step is the red control: the step's write fails the reset's `when`, so the right lever resets too.
- **Dial puzzle.** One bounded int fact per wheel, 0 to 10 (one past the last digit, so the clamp never stops 9 to 10). A wheel's turn rule `fact.adjust`s it by 1 ([row 15](#standing-and-disposition-toolbox-rows-15-and-g11)); a wrap rule keyed after it assigns 0 when it reads 10, so 9 turns to 0 within one command. The door's `opens_when` is an `all` of one `fact_compare` per wheel. Dropping the wrap rule is the red control.
- **Known limits.** No reaction opens a barrier: a solved puzzle makes `open` admissible and the player opens the door; a lever pulled or a wheel turned after solving and before opening locks it again, and an opened door stays open ([row 10](#time-windows-hour-and-moon-gates-toolbox-row-10)). The facts are instance-scoped, so the puzzle state is shared by every character of the world. A wrap commits two `fact_changed` events (to 10, then to 0), so a rule on a wheel's `fact_changed` sees the 10. Each lever appears once in the order (A, B, A cannot be built: the first lever always restarts). A spoken dial is not offered: a [`say`](#social-verbs-say-whisper-and-shout-toolbox-row-g9-engine-half) word is letters only. The order length and the number of wheels cost one fact value and two rules per lever or wheel.
- **Book.** Nothing new: each lever and wheel is an action with its authored label, the door's Open is offered only while its condition holds, and the progress is never shown except by narration and description variants the author adds. (Wording proposed; designer to approve.)
- **Sampler.** `cartridges/puzzles_sampler`: a hall with levers A, B and C (north door) and three wheels (east door, code 3, 1, 2), each showing its digit by a description variant per digit 1 to 9. A, C resets the stage to 0, B leaves it 0 and north is refused; then A, B, C reaches 3 and north opens. Wheels at 3, 1, 1 refuse east; one more turn of the third opens it. Nine turns of a wheel read 9, the tenth reads 0.
- **Composition record.** Consumer: barrier@1's `open`. Reads: instance facts through the policy evaluator. Writes: `fact.assign` (the first lever's scripted action step, the reactions', and `fact.adjust` lowered to it); events: the existing `action_completed`, `custom_event` (the other scripted actions' required step) and `fact_changed`; jobs and save rows: none new. Reused: W1's `action_completed` trigger and filter, rule-key order and proposal-so-far `when`, row 15's reaction `fact.adjust` and clamp, row 10's `opens_when`, scripted_action@1, fact@1. New: nothing in the engine and no field.

## Exposure: cold, hot, damp and windy (toolbox row W25)

[Toolbox row W25](../MECHANICS-TOOLBOX.md#ranked-toolbox) (owner 2026-10-10: cold, hot, damp, windy, dry); [declarations](cartridge.md#exposure-declarations) govern it; the PM brief is in Beads `loka-kgd.39` (2026-10-10).

- **`wearing {tag}`** (owned by equipment@1): holds when an item in one of the actor's body's slot holders (what [equipment@1](#equipment1-kerneltssrcmechanicsequipmentrulets) calls worn) declares `tag`; a carried item does not count. It names no definition, so it has no `Loka.Content.LeafRefs.all` entry ([leaf-set rule](#property-tags-and-the-policy-leaf-set-toolbox-row-g1)).
- **Tags.** `warm`, `cool`, `waterproof` and `windproof` join the closed `Tag` set (each with its `Resistances` member, which no weapon uses); only `wearing` reads them.
- **`clock_hour`** (owned by schedule@1): a cartridge with a reaction on it gets one unbound pending job of kind `calendar` per world, due at the first hour boundary after the start. A due run emits one `clock_hour` (instance scope, no payload fields) at the last hour boundary the advance crosses, and schedules its successor at the next one. It reads nothing else, so replay is unchanged. One settlement that crosses many boundaries fires once ([trap 1](../MECHANICS-TOOLBOX.md#traps)): the host never ends an elapsed step at this job (`mobile/authority/local-story/elapsed.ts` boundary), so a long absence is one firing, not one per elapsed hour. _Known limit:_ the host also ends an elapsed step at every other due job but a [folding](#permanent-statuses-toolbox-row-w8) one, so an absence with pending jobs (a timed status tick every 7200, say) fires once per such step: a ten-hour absence with a chilled body commits about five, never one per hour (Beads `loka-kgd.47`). Its reaction has no filters; a status lands on the actor's body ([reaction@1](#reaction1-kerneltssrcmechanicsreactionts)).
- **Drains.** Content, on [row 1](#status-effects-over-time-toolbox-row-1) statuses: per condition one reaction on `entity_entered_room` into each exposed room and one on `clock_hour`, both with `when` all(`sky {weather}`, `has_tag {tag: "exposed", subject: "room"}`, not `wearing {tag}`), applying that condition's status. While the conditions hold, each game hour refreshes `ends_at` silently: the applied line comes only on a first application. In shelter nothing refreshes and the status expires by itself, after at most one tick that was already due, with no cure. A due tick or expiry and a refresh in one settlement commit in order in the holder's writer group ([row G3](#statuses-on-npcs-and-things-toolbox-row-g3)); an expiry and a re-application in one settlement open the next generation, as row 1 says. When the expiry and the calendar job are due at the same time the expiry runs first ([order of one instant](protocol.md#order-of-one-instant)), so the hour is an expiry and re-application (next generation). The event and its answers carry the hour they tell, not the clock the advance ends at: a wait that ends past the hour counts durations and delays from the hour, as one that stops there does.
- **Dry.** Retired with row G13 (owner 2026-11-04, Beads `loka-vduxr.61`): no thirst pool to drain ([rules](#hunger-thirst-and-dry-days-toolbox-rows-g13-and-w25-dry)). The showcase's fell-road `parched` stays (PM, Beads `loka-vduxr.61`): the same reactions on a drought day, but a weather debuff on `mv`, not a need.
- **Book.** Nothing new: each condition is a status whose label is a line in words on the Character page, and the room's weather variant says why ([trap 12](../MECHANICS-TOOLBOX.md#traps)).
- **Sampler.** `cartridges/exposure_sampler`: 3600 units an hour, 24 hours a day (Chapter 1's 72 s per game hour at rate 50); weather `clear`, `frost`, `heat`, `rain` (wet), `gale`, weight 1 each; the fell (`exposed`) north of the inn has a variant per weather; a wool cloak (`warm`), straw hat (`cool`), oilskin (`waterproof`) and scarf (`windproof`); `chilled`, `overheated`, `soaked` and `windburnt` each drain 1 hp every 7200 (2.4 real minutes) for 9000, hp 10 without regeneration and a pool minimum of 1, so exposure alone never kills ([trap 6](../MECHANICS-TOOLBOX.md#traps)). With world id `7e1f0c2a-5d3b-4c8e-9a6f-000000000003` days 1 to 5 are frost, clear, gale, heat and rain: on day 1 a body with a carried cloak is chilled on the fell, at hp 8 after 14400, and in the inn the condition ends by 23400 at hp 7; with the cloak worn nothing applies.
- **Composition record.** Consumer: reactions (status drains) and every policy site. Reads: worn items' tags, the committed clock. Writes: the calendar job's completion and successor; events: `clock_hour`; statuses through row 1; save rows: none new. Reused: row 1 statuses, row 31's `sky` leaf and `exposed` tag, G1's `has_tag`, reaction@1, the run_job drain, equipment@1's slot holders, G3's per-holder writer groups. New: the `wearing` leaf, four tags, the `clock_hour` event and job; the host's elapsed boundary skips that job.

## Statuses on NPCs and things (toolbox row G3)

[Toolbox row G3](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations), [composition](protocol.md#status-composition) and [recovery](save.md#status-recovery) govern it; the brief and its decisions are in Beads `loka-kgd.33` (2026-10-10). It extends [row 1](#status-effects-over-time-toolbox-row-1) from the player's body to NPCs and items; the row shape, generations, refresh and the unbound tick job are unchanged.

- **Holders.** A status row's holder (`body_id`) is the player's body, a living NPC (a dead one, hp 0, takes nothing) or an item, or since [status reader 9](#a-room-as-a-status-holder-status-reader-9) a room; the composer refuses any other entity (a detail or slot). A `status.apply` step lands on the event's subject ([reaction@1](#reaction1-kerneltssrcmechanicsreactionts) table) or, when the step names `item` (or `npc`, [row 42](#potions-and-songs-toolbox-rows-18-and-42)), on that authored item's (or NPC's) instance, or with `co_present` ([row W21](#fear-and-morale-for-npcs-toolbox-row-w21)) on every living NPC in the event's room; a subject of another kind takes nothing and the rule's other steps still run. Barriers have no EntityId, so a door that burns is an item; fire opens a barrier by a reaction's `barrier.set` instead ([row W22](#fire-toolbox-row-w22)), and a barrier never holds a status.
- **Immune.** An NPC or item definition may declare `immune`, a list of this cartridge's statuses; `status.apply` writes nothing for a listed status on that instance, or on an NPC or item created from that definition (it copies the list), so it never ticks. Every applier gets the check, since it sits in the one apply helper.
- **Tick.** The due job finds the active row that names it (its `job_id`) and so its holder. An NPC's tick adds `per_tick` to that NPC's pool, saturating as in row 1; an item has no pools, so its tick changes nothing. A negative tick that brings an NPC's `hp` to 0 inactivates the status, closes its encounter when it is the only opponent (a pack fights on, as in combat), and runs the ordinary [death sequence](#death1--corpse-custody-and-same-body-return-m5-b-foundation) with no killer and no credit, its drops drawn from the world's RNG. Every NPC death ends the NPC's active statuses, so no later tick lands on the dead body. The status jobs on one holder due in one advance share a writer group, so two statuses on one pool (poison and fire on the guard) tick in sequence instead of conflicting; this also holds for the player's body. A reaction's `status.apply` on a holder shares that holder's group in the advance, whether it runs before or after the holder's status job, so a tick that re-poisons its holder, an expiry that re-sets the status, or a re-entry refresh due with a tick commits in order.
- **Events.** Every due tick, on any holder and whether or not a pool changed, emits `status_ticked {body_id, status}`, except that a folded run of saturated ticks ([W8 Catch-up](#permanent-statuses-toolbox-row-w8), never with a listener for that status) emits one; every expiry emits `status_expired {body_id, status}`; a cure or a death emits neither. A reaction's first application emits `status_applied` ([status reader 2](#status-readers-toolbox-rows-sr1-sr2-and-sr3)). Both are status@1's, instance-scoped like a scheduled NPC's entry, and trigger reactions with an optional `status` filter; the subject is `body_id`, so a reaction's `status.apply` lands on the ticking holder (fire spreading is row W22's content).
- **Narration.** The applied, tick and expired lines are the player's own. A status's optional `narration.observed` ([loka-kgd.176](../decisions/owner-decision-npc-status-line-2026-10-21.md)) is told instead of the applied line when a first application lands on an NPC or (loka-y6yg.48) an item in the acting player's room that the player sees (`visible`: not blind, lit, the NPC not concealed, a `perception` NPC discovered; `statusStep` gets it as `sees` from the reaction or spell). An item whose status declares `observed` also tells the status's expired line at expiry when it lies in the player's room and is `visible` to the player (`watched`, `kernel/ts/src/mechanics/status/job.ts`); items lit by one step tell the line once (a woodpile is one line; NPCs still tell one each), and items whose expiries land in one receipt tell each expired line once (`unsaid`, the same woodpile going out); an NPC's expiry stays silent. A room holder tells `observed` and `expired` to the player standing in it, unlit or not ([status reader 9](#a-room-as-a-status-holder-status-reader-9); loka-x6t.37). A status without `observed`, an unseen or absent holder and a carried item add no line; no new Book element and no new floor (the field already needs 1.110). Its later surfaces are W6's description variants and W21's fear. _Known limit:_ sight is judged for the character the status is delivered to, while the line goes to the root command's receipt (`runtime/proposal.ts`), also in Story; revisit when Realm reactions land.
- **Opt-in.** An `immune` list, a step's `item`, a status trigger, NPC `attributes` or a check's `npc` is optional. Subject-following and the two events are not gated, but no current cartridge applies a status to a non-player subject, and Chapter 1 declares no status. A player's tick and expiry now also emit their events, so an older status-sampler save with a tick may re-decide differently and open `save_corrupt` ([pre-production rule](save.md)); its rows still load.
- **Reuse.** [Row 2c](#status-modifiers-toolbox-row-2c)'s `modifies` reads a holder's active statuses at use through the same row lookup, so an NPC-side modifier needs no second writer.
- **Sampler.** `cartridges/npc_status_sampler`: at 07:00 a guard and a stone golem (`immune: [poison]`) walk into the dart corridor; the guard is poisoned (hp −1 every 60 s for 300 s) and reads 9 after one tick and 6 at expiry, the golem stays at 10. A torch dropped in the gatehouse sets the door `burning` (180 s, ticks every 60 s); the door keeps no pool, and when it burns out a `status_expired` reaction sets `charred`; the guard's first tick sets `groaned`. `cartridges/npc_attr_sampler`: player str 10 (the start) shoves at a broad guard (str 15) and a slight guard (str 5) with opposed str checks naming each: the first fails, the second passes; `kernel/ts/test/derived.test.ts` gives the derived sampler's dummy str 20, so its attack (1) hits for 1 + floor((20 − 10) / 2) = 6.
- **Composition record.** Consumer: reactions, opposed checks and NPC attacks now; rows 2c, 18, 42, W6, W21, W22 and 41 later. Reads: status rows, NPC pools, the NPC and item definitions' `immune` and NPC `attributes`. Writes: `status.transition` on the new holders, NPC `resource.adjust`, the death sequence's ops. The status job reads light's `visible` for an item's expired line (loka-y6yg.48). Events: `status_ticked`, `status_expired`. Jobs and save rows: none new (the existing unbound status job and `statuses` row). Reused: row 1's row, job, saturation and composer; reaction subjects and filters; the death sequence and its drop roll; attribute@1 starts and row 2's formula (`derived`, given a value reader). New: two event kinds, two triggers, the `item` step field, `immune`, NPC `attributes`, the check's `npc` and the `npcValue` reader; no foundation change.
- **Attributes.** (Beads `loka-kgd.42`.) An NPC definition may declare `attributes`, its base [attribute@1](#attribute1-kerneltssrcmechanicspolicyts60) values; the instance carries them as definition data (a spawned NPC copies its template's), and one reader, `npcValue` (`kernel/ts/src/mechanics/attribute/shared.ts`), returns the declared value, else the attribute's start, saturated, at each use. Nothing is stored and no writer changes them ([trap 11](../MECHANICS-TOOLBOX.md#traps); no NPC training, [trap 2](../MECHANICS-TOOLBOX.md#traps)). Two consumers read it:
  - an opposed check that names an `npc` ([row G5](#skill-growth-and-opposed-checks-toolbox-rows-5-and-g5)) passes when the actor's value is at least that NPC's value of the same attribute. _Completion:_ the value is read wherever the NPC is, alive or dead, as a detail's rating is read; a scripted action gates the check on the NPC being here and alive with [row W6](#entity-description-variants-toolbox-row-w6)'s `npc_present {npc}`;
  - [row 2](#stats-derived-from-attributes-toolbox-row-2)'s `hit_chance` and `damage` tables apply to the attack of an NPC that declares `attributes`, with its values as `value`. _Completion:_ `hp_max` and `carry_grams` stay the player's; an NPC without `attributes` keeps its authored attack.

## Potions and songs (toolbox rows 18 and 42)

[Toolbox rows 18 and 42](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations) govern them; the brief and its decisions are in Beads `loka-kgd.36` (2026-10-10). Both are [row 2c](#status-modifiers-toolbox-row-2c) statuses without `per_tick`, applied by a reaction; per the PM ruling in Beads `loka-kgd.50` they modify attributes the derived hp maximum does not read.

- **Potion (row 18, content only).** A potion is a liquid kind in a vessel; Drink emits `drank {kind}`, whose subject is the drinker, so a reaction on that kind applies the status ([reaction@1](#reaction1-kerneltssrcmechanicsreactionts)). An edible item's `applies` lands a status directly ([Consume](#consume-loka-kgd209)), so a potion item needs no reaction. _Stacking:_ a second dose while active refreshes `ends_at` to now + duration and never stacks (one row per holder and status, [row 1](#status-effects-over-time-toolbox-row-1)); different statuses sum (row 2c).
- **Song (row 42).** A song is a scripted action whose policy needs the instrument (`has_item`); its `action_completed {action}` reaction applies the status to the performer. No event a player's action emits has a co-present NPC as its subject, and a song's scripted action steps cannot apply a status (only a spell's can, [row 29b](#spell-effects-toolbox-row-29b)), so the one engine addition is a `status.apply` step's `npc`: like `item`, it names an authored NPC, whose instance takes the status (a dead one takes nothing, `immune` holds). Presence stays content: each listener has its own rule on the same trigger with `when: npc_present {npc}` ([row W6](#entity-description-variants-toolbox-row-w6)), so an absent listener takes nothing and the performer's rule never depends on a listener. _Known limits:_ listeners are authored one rule each, never "everyone present"; a spawned copy of a template never takes it (the compiler refuses a template).
- **Opt-in.** A step's `npc` is optional; a cartridge without it keeps its bytes, hash and behavior; Chapter 1 declares no status.
- **Book.** No new element: the condition line names the player's status and the Character page shows the attribute with the modifier (row 2c); a listener's status adds no line (it declares no observed line, row G3).
- **Sampler.** `cartridges/buffs_sampler` (str and dex start at 10): drinking a dose from the vial applies `might` (str +3 for 3600 s), so str reads 13; a second dose at +1800 still reads 13 and moves the end to +5400, when str reads 10. "Play a song" at the hearth is refused without the lute; with it, `inspired` (dex +2 for 1800 s) reaches the player and the listener in the hall (dex 12), not the traveller in the yard (dex 10), until +1800.
- **Composition record.** Consumer: the attribute@1 readers (row 2c). Reads: liquid rows, held items, NPC presence, status rows. Writes: `status.transition` and the status job (row 1), the vessel's liquid change. Events: `drank`, `action_completed` (existing; the sampler's `song` custom event only fills the outcome's required step). Jobs and save rows: none new. Reused: row 1's row, refresh and expiry, row 2c's `modifies`, row G3's holders and `immune`, reaction@1 triggers and `when`, `has_item`, `npc_present`, liquid@1 Drink, scripted_action@1. New: the `status.apply` step's `npc` field and its checks.

## Quest deadlines (toolbox row W24, engine half)

[Toolbox row W24](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#quest-deadlines); the PM briefs are in Beads `loka-kgd.45` (engine) and `loka-kgd.46` (Journal countdown, sampler, mobile proof).

- **Two shapes.** S2's legacy deadline (`at`, `fact`, `trust_fact`, `trust_amount`, scheduled by a bound dialogue acceptance, expiry assigning the fact and adjusting trust, no event) is unchanged, so Chapter 1 keeps its bytes. A generic deadline is `{after or at, outcome}`.
- **Scheduling.** Every activation of a quest with a generic deadline (accept_quest, a dialogue accept, a reaction) adds one `job.schedule` in the activation's writer group (`begun` in `mechanics/quest/lifecycle.ts`, called by the proposal in place of `stamp`): due at the sequence cause's logical time plus `after`, or at `at`; never from `started_at`. Never-fault rule: the due time is at least the proposal's horizon + 1 (its `time.advance` target, else the clock), so a deadline already past at activation, or one falling inside the advance that activated it, expires on the next advance instead of faulting the proposal (`nonfuture_job`).
- **Expiry.** The job (`mechanics/quest/job.ts`) fails the open instance (`active` or `objectives_complete`) with the outcome and emits `quest_failed {quest, instance_id, outcome}` (quest@1); penalties are reactions on `quest_failed` (filters `quest`, `outcome`). An instance already closed or retired (resolved earlier, a repeatable re-run) only completes the job. A `quest.fail` reaction and a legacy expiry emit no `quest_failed`.
- **Journal.** While the instance is open (`active` or `objectives_complete`) and its pending job exists, `QuestView.remaining` is the job's due time minus the clock, at least 0, in logical units (`view/quest_journal.ts` `remaining`); nothing more is stored. A legacy deadline shows none, so Chapter 1 views keep their bytes; a closed instance shows none although its stale job stays pending until due.
- **Book.** The Journal entry adds one note line "Time left: <duration>" after the hint, through the Conditions duration format (`mobile/app/book/model.ts` `timeLeft`). (Wording proposed; designer to approve, including whether logical units read as seconds under `real_elapsed`.)
- **Bound items.** Giving away an item bound to an open instance of any quest with a deadline, legacy or generic, is refused as in S2 (`mechanics/containment/shared.ts` `giveRefused`); a generic deadline binds items only through a bound dialogue acceptance.
- **Sampler.** `cartridges/quest_sampler`: find_key fails `late` 40 real minutes (120000 logical units) after acceptance; the Journal counts down. On time: take the key, then Leave word by the hook (`actions/leave_word.json`, `fact.assign word_left`), and `reactions/word_left.json` resolves the quest on that `fact_changed`; the stale job then only completes. Late: `reactions/late.json` on `quest_failed {quest, outcome: late}` assigns `keeper_trust` 0 (default 2).
- **Composition record.** Consumer: reactions and the Journal. Reads: the quest definition's deadline, the instance row. Writes: `job.schedule` (quest_instance_id, actor_id; the existing job composition), `quest.transition` to failed, `job.complete`. Events: `quest_failed`. Reused: the legacy deadline job row shape, the job queue and its ordering, reaction@1 triggers, the Conditions duration format. New: `QuestDefinition.deadline.after`, the generic shape check, the `quest_failed` event and trigger, `QuestView.remaining`.

## Quest stage hints (toolbox row W23)

[Toolbox row W23](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#quest-stage-hints) and [recovery](save.md) govern it; the PM brief is in Beads `loka-kgd.38`.

- **Stage start.** A quest whose journal declares `hints` gets `started_at` on its instance row: the proposal (`kernel/ts/src/runtime/proposal.ts` via `stamp` in `mechanics/quest/lifecycle.ts`) puts the logical time of the sequence's cause on each `quest.activate` and `quest.transition` of that quest, and composition stores it, replaced by each transition and removed by one without it. Other quests' ops carry no field, so their deltas and saves keep their bytes. Replay-safe: the time is the command's or due job's logical time, never the wall clock.
- **Real minutes.** `after` is real minutes since the stage began; with the `real_elapsed` time policy one real minute is `60 x rate` logical units (rate 50: 3000). The [dev clock](../web-preview.md) advances the elapsed input, so it moves hints as real time would. Hints without `real_elapsed` are refused at load.
- **Journal.** While the instance is open, the Journal shows the last hint of the shown stage (`active`, or `objectives_met` when that text shows) whose time has passed; none once the quest closes or when the row has no `started_at` (a save from before API 1.46). Known limit: a current_state objective met without a transition counts its `objectives_met` hints from activation.
- **Book.** The entry adds one note line "Hint: <text>" under the journal text. (Wording proposed; designer to approve.)
- **Action tip.** A scripted action may declare `tip` (a text key). Its first accepted perform by an actor (success, failure or performed) assigns the engine-owned player fact `seen_tip_<key>` true after the outcome's steps (its `fact_changed` before `action_completed`) and adds the tip as a second narration line after the outcome's; later performs neither assign nor show it (`kernel/ts/src/mechanics/scripted_action/rule.ts` `tip`). The compiler adds the fact; only that scripted action writes it (authored facts and writes of it are `RESERVED_FACT` at load). In the Book the tip is an ordinary story line.
- **Sampler.** `cartridges/quest_sampler`: accepting the lost-key quest shows no hint at nine real minutes, "look" at ten, "take" at twenty; taking the key starts `objectives_met`, whose hint shows ten minutes later. Searching the hall floor shows the search tip once.
- **Composition record.** Consumer: the quest journal view. Reads: the instance row's `started_at`, the clock and the time policy rate. Writes: optional `started_at` on `quest.activate` and `quest.transition` (composition). Events, jobs: none. Reused: the time policy rate and `INVALID_TIME_POLICY`. New: `QuestJournal.hints`, `QuestView.hint`, the delta field and the save field. The tip: consumer, the scripted action's narration; reads and writes the compiler-added fact through `fact.assign` (fact@1, reserved like `skill_<key>`), whose `fact_changed` precedes `action_completed`; new: `ScriptedAction.tip`.

## Entity description variants (toolbox row W6)

[Toolbox row W6](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#entity-variant-declarations) govern it; the PM brief is in Beads `loka-kgd.37` (2026-10-10).

- **Variants.** An NPC or an item may declare `name_variants`, `description_variants` and `room_line_variants`. An NPC's name and description variants are its **mood** ("a cowering goblin"; [owner, 2026-10-30](../decisions/owner-decision-moods-ambient-emotes-2026-10-30.md)); each is a `TextVariants` list (`protocol/entity.schema.json`) of `DescriptionVariant`, read like a room's: the first whose `when` holds replaces the base text, which stays mandatory. A name variant may also carry its own `words` (`NameVariants`, the entity's `NameWords` shape; owner ruling on PR #507): the GameView entity carries the words of the name it shows, the base `words` while the base short holds, the variant's while a variant does, none for a variant without them (`named`, `kernel/ts/src/view/combat.ts`), so the Book groups two afraid goblins as "Two cowering goblins are here." and lists an afraid and a calm goblin apart. `describeEntity` (`kernel/ts/src/mechanics/description_variant/shared.ts`), and `named` for a name with its words, read the variants with the entity as the policy target, so in an entity's own variant `subject: "target"` and `target_present` read the thing described; an NPC's `asides` read it as the target too ([FD10](#companion-remarks-npc-asides-toolbox-row-fd10)).
- **Where shown.** The GameView entity `name` (short) and `description` (room contents, inventory, nested contents); the text player's room lines and examine; and `room_line`, the line of its own an entity in a room has there ([owner, 2026-12-24](../decisions/owner-decision-room-lines-2026-12-24.md); `lineIn`, the same file): the first `room_line_variants` entry for that room that holds (an NPC's entry may name its `room`; one that names none is for every room its author puts it in: an item's `location`; an NPC's `room`, `daily_schedule` and `schedule_cases`), else the plain `room_line`, in the item's `location` or the NPC's `room` only. The plain line, and an entry with no `when`, wait until the entity shows its plain name. A creature a spawn made has its line in every room it roams. None elsewhere, none for an item made in play, and none in a fight. Since rows W15 and FD9 also Knowledge `known_npcs`, the combat name and opponents, and an escort's `leader_name` ([recognition](#recognition-and-earned-titles-toolbox-rows-w15-and-fd9)). Every other reader of `short` (shop lines, water, recovery narration, the text player's take, drop and give narration, scan, disambiguation and NPC locations) still shows the base text (known limit). An item's older `room_line_variants` now also read the item as the target; no cartridge's room-line variant reads a target.
- **`status_active {subject: "target", status}`** (owned by status@1): holds when the target has an active row of the status (any [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) holder); false without a target or for a detail, so it serves an entity's own variants and the policy of an action that targets an entity, and never holds in a room or detail variant, a reaction or a scripted action (whose target is a detail). `subject: "room"` ([Built rooms S4](#built-rooms-s4-weather-and-mend)) reads the actor's room instead, so a room variant can follow a status on its room; no acceptance needs the actor's own statuses or a named holder.
- **`npc_present {npc}`** (owned by target_resolution@1, beside `target_present`): holds when the named NPC's instance is in the actor's current room and living (hp above 0 when it has hp); no light, perception or reach test, unlike `target_present`. It names a definition because a scripted action's target is a detail, so `subject: "target"` could not name the NPC. It is presence, not posture: the player's posture is position@1's `position` fact, read by `fact_compare`. _Why not owned by position@1:_ requiring position@1 adds the posture fact and the sit and stand verbs. _Known limit:_ a spawned copy of a template is not its definition's instance, so it reads false.
- **Presence gate (row G3 carry, Beads `loka-kgd.42`).** A scripted action whose opposed check names an `npc` adds `npc_present {npc}` to its policy, so the check is shown unavailable and refused while that NPC is elsewhere or dead.
- **Opt-in.** The lists and both leaves are optional. A cartridge without them keeps its bytes, hash and GameView; Chapter 1 declares none.
- **Book.** Nothing new: a variant replaces a name or text where it already shows, in words ([trap 12](../MECHANICS-TOOLBOX.md#traps)). Authored variants only ([trap 4](../MECHANICS-TOOLBOX.md#traps)).
- **Sampler.** `cartridges/variants_sampler`: from 05:00 a guard (hp 10, str 5) keeps the taproom's cellar door; his short reads "a sleeping guard" before 06:00 (`time_window`). At 07:00 Maud walks into the raided yard, whose `entity_entered_room` reaction applies `bruised` to her and `notched` to the sword in the taproom; at 08:00 she is back: "Maud, bruised, wipes the counter." (her description), and the sword reads "a notched sword". "Shove past the guard" (an opposed str check naming the guard, policy `npc_present {npc: guard}`) is offered at 05:00 and 08:00, and unavailable at 07:00 (the guard is in the bunkroom) and once his hp is 0. Both statuses expire after ten game hours: a lasting notch waits for row W8's permanent statuses ([trap 11](../MECHANICS-TOOLBOX.md#traps)).
- **Composition record.** Consumer: the GameView and the text player (entity texts), every policy site (two leaves), scripted actions (the G3 carry). Reads: status rows, containers, NPC hp. Writes, events, jobs and save rows: none. Reused: `describe` and the policy evaluator with its step budget, G3 status rows, `living`, `LeafRefs` and short-reference expansion. New: `TextVariants`, five entity fields, two leaves and `describeEntity`; no foundation change.

## Passive skill voices (toolbox row FD2)

[Toolbox row FD2](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#voice-declarations) govern it; the PM brief is in Beads `loka-kgd.139` (2026-10-14).

- **`skill_compare {skill, at_least}`** (owned by skill@1): holds when the actor's level of the skill (`level` in `kernel/ts/src/mechanics/skills.ts`: acquired membership plus each growth threshold reached by its use count, [rows 5 and G5](#skill-growth-and-opposed-checks-toolbox-rows-5-and-g5)) is at least `at_least` (1 or more). It reads the evaluated actor, so every policy site can use it: a variant, a scripted action policy.
- **Asides retired** (owner, 2026-10-23; `loka-x6t.125`). The room and detail `asides` lists are gone from the schemas, the compiler, the kernel and the GameView: the [room page anatomy](book-ui.md#room-page-anatomy) has no place for them. A cartridge that declares one is refused (UNKNOWN_FIELD at `rooms/hall.asides` in the compiler and the kernel). Only the leaf remains.
- **Ownership.** A cartridge using `skill_compare` declares skill@1.
- **Realm seams** ([owner decision](../decisions/owner-decision-realm-seams-2026-10-13.md)). The leaf reads the evaluated actor's skill facts (player scope already), never `world.character` outside `view/`; nothing is written. No trigger, payout, clock, text input, ownership, import or unique thing.
- **Opt-in.** The leaf is optional, a lone leaf too. A cartridge without it keeps its bytes, hash and GameView; Chapter 1 declares none.
- **Sampler.** `cartridges/voices_sampler`: studying the runes (an opposed lore check, growth [1, 2]) raises lore by one per attempt. Below lore 2 the sage's description is "An old sage in a grey robe."; at 2 it adds "He nods to you as to a fellow scholar.", and "Decipher the glyphs" (policy `skill_compare lore 2`) is offered on the carved door.
- **Composition record.** Consumer: every policy site (the leaf). Reads: skill membership and use-count facts. Writes, events, jobs and save rows: none. Reused: `holds` and its step budget, `level`, `LeafRefs` and short-reference expansion. New: the leaf; no foundation change.

## Status modifiers (toolbox row 2c)

[Toolbox row 2c](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations) govern it; the brief and its decisions are in Beads `loka-kgd.34` (2026-10-10).

- **Modifiers.** A status may declare `modifies`, a list of 1 to 16 `{attribute, modifier}` (row 3's `ItemAffect` shape). While the status is active on a holder, [attribute@1](#attribute1-kerneltssrcmechanicspolicyts60) reads each named attribute with the sum of `modifier` over the holder's active statuses naming it added: the player's through `value` (after its selection, levelling points and worn affects), an NPC's through `npcValue` (after its declared value, else the start), both in `kernel/ts/src/mechanics/attribute/shared.ts`. The sum and then the value saturate to the ResourceInt range, as in row 3.
- **Read at use.** Nothing is stored: no attribute writer or save row; the modifier lives on the existing status row ([trap 11](../MECHANICS-TOOLBOX.md#traps)). Expiry, cure and death inactivate that row ([row 1](#status-effects-over-time-toolbox-row-1)), so the next read drops the modifier. Every reader sees it: `stat_compare`, scripted action `attribute_threshold`, skill qualification, an opposed check naming an NPC and [row 2](#stats-derived-from-attributes-toolbox-row-2)'s derived stats, including the player's hp maximum: as wear and remove do, the first application, expiry and cure on the player's body of a status that modifies an `hp_max` term attribute write a zero hp adjust first (`settleFor` in `mechanics/status/shared.ts`; a status naming no such attribute writes none), so credit banked under the old maximum settles there ([resource@1](#resource1-kerneltssrcmechanicsresourcets)); death needs none, since the same-body return rewrites hp. _Known limit:_ compose reads hp maxima from the proposal's base, so an hp write later in the same advance than a status change that lowers the maximum (a con buff expiring before a combat round) faults `precondition_failed`, and death's restore stays capped by the maximum before it clears statuses (Beads `loka-kgd.50`; until then no content declares a modifier on an hp-maximum attribute). It also reaches the attack of an NPC that declares `attributes`. An NPC without declared `attributes` keeps its authored attack.
- **Stacking.** Different active statuses on one holder sum. One status never counts twice: a holder has one row per status, and an application while active refreshes `ends_at` only (row 1).
- **Targets.** Attributes only; a derived stat moves through its table. A direct stat modifier (`hit_chance`, `damage`, `carry_grams`, `hp_max`) is not built.
- **Tick.** A modifying status may omit `per_tick` (PM ruling, Beads `loka-kgd.34`); the compiler refuses a status that has neither. Without it the status never ticks: its first application sets `next_tick_at` to `ends_at`, so its one job is the expiry; it emits no `status_ticked` and adds no tick line, and the Book's condition line drops its tick part. A refresh moves `ends_at` past the pending job, which then reschedules at the new `ends_at` (`mechanics/status/job.ts`). `tick_every`, `resource` and `narration.tick` stay required.
- **Opt-in.** `modifies` is optional. A cartridge without it keeps its bytes, hash and behavior; Chapter 1 declares no status.
- **Book.** No new element: the condition line names the status, and the Character page's attribute value includes the modifier while its "(+N worn)" note counts items only (designer question, Beads `loka-kgd.34`).
- **Sampler.** `cartridges/derived_sampler`: entering the shrine applies `might` (str +3 for 3600 s), so the strong character (str 15) hits the dummy for 4 + floor((18 − 10) / 2) = 8 instead of 6 until the hour ends. `cartridges/npc_status_sampler`: the guard declares str 12; poison leaves 12, and each poison tick applies `fury` (str +3 for 600 s), so it reads 15 from the first tick to 600 s after the last (+840 s), then 12.
- **Composition record.** Consumer: the attribute@1 readers above; rows 18 and 42 later. Reads: the holder's active status rows (`activeStatuses`) and each status's `modifies`. Writes: the zero hp settle adjust on the player's body (reused from resource@1); events, jobs and save rows: none new. Reused: row 1's row and generations, row 3's affect shape and saturation, row G3's holders and `npcValue`. New: `StatusDefinition.modifies` and the `modifiers` reader.

## Hunger, thirst and dry days (toolbox rows G13 and W25 dry)

Retired (owner 2026-11-04, Beads `loka-vduxr.61`; [toolbox row G13](../MECHANICS-TOOLBOX.md#ranked-toolbox) and row W25's `dry`): food and drink boost regen ([Consume](#consume-loka-kgd209)'s Well fed and Refreshed) instead of curing a need penalty. No shipped cartridge declares a `hunger` or `thirst` pool (`test/loka/content_no_needs_test.exs`); `cartridges/needs_sampler` moved to the test-only `test/fixtures/drain_cartridge`, which keeps the engine tests of status drains, liquid cures and W8. The engine is unchanged: a negative `per_tick` status (row 1), a liquid's `cures` ([declarations](cartridge.md#liquid-effect-declarations); a service serving cures nothing, known limit) and the `sky` and `exposed` reactions stay general tools. Superseded: the need drains, bread curing `hungry`, the drought-day thirst drain and `needs_sampler` (was done #359; Beads `loka-kgd.36`, `loka-kgd.44`).

## Sense cues: sound, smell and heat (toolbox row G6)

[Toolbox row G6](../MECHANICS-TOOLBOX.md#ranked-toolbox) (merges W4); [declarations](cartridge.md#cue-declarations) govern it; the brief and its decisions are in Beads `loka-kgd.61` (2026-10-10). Owner: the ruleless `sense_cue@1` (archived 21 §: projection only, range per cue, no authoritative state).

- **Declaration.** One shape, `Cue {sense, text, range, when?}` (`protocol/entity.schema.json`): `sense` is `sound`, `smell` or `heat`; `text` an authored line with the sense in its words ([trap 12](../MECHANICS-TOOLBOX.md#traps)); `range` the rooms it carries, 0 (its own room) to 2 ([trap 7](../MECHANICS-TOOLBOX.md#traps)); `when` an optional condition. A `cues` list (1 to 4) may sit on a room, a detail, an item or NPC definition, a fuel source (active only while lit), a status (active while active on a holder, from the holder's room) and a scripted action outcome (transient, below). A source's room is its own, a detail's room, or the room an entity is in through its containers. Authored instances only: a created entity (a spawned NPC) carries none yet.
- **Reach.** One walk (`kernel/ts/src/mechanics/senses.ts` `reaching`) from the listener's room, breadth first to two exits, exits in direction-key order: each room gets its distance and the first exit towards it, so of two equal routes the first direction wins. Exits hidden from the reading actor ([row 11](#hidden-passages-and-search-toolbox-row-11)) carry nothing, so a cue never betrays a passage; closed and locked doors carry cues (a cue that a door muffles says so in its `when`, `barrier_state`). A cue reaches when its source room is within its `range` and its `when` holds for the reading actor. Every exit and every container hop is one query step (04 §5.4); an exhausted budget stops the walk, the view then refuses `budget_exceeded` and the leaf is false. A cartridge without `sense_cue@1` pays nothing: the reader returns at once.
- **Reader 1, the view.** GameView `cues` (`CueView {sense, text, direction?}`) lists the cues reaching the player's room, nearest first, then by direction and text; `direction` is absent for a cue from the player's own room; absent when none. Transient outcome cues never show.
- **Reader 2, NPC perception.** The leaf `cue_perceived {npc, sense}` holds when the NPC is alive and a cue of that sense reaches its room, read for the reading actor. In a reaction's `when` whose cause is a scripted action outcome event (`check_failed`: the failure outcome; `check_passed` and `action_completed`: the success outcome) it counts only that outcome's transient cues, from the actor's room, so the guard hears the pick and not the forge next to it; an outcome without cues is heard by no one. Cues of a dead NPC are silent. _Why a leaf and transient outcome cues:_ a reaction already runs on the failed check, so the hook is one condition and no new event, state, job or save row; a stored "noise" would be authority state. An NPC perceives its own cues; a cue's own `when` never perceives (the leaf is false there, and the compiler does not refuse it), so evaluation cannot recurse. Two sources with one text and direction show two lines.
- **D9's bell cue stays.** The Chapter 1 bell (`world.bell_cue`, [D9](#d9-village-consequences-and-prior-study-access-selected-contract)) is the earlier, event-bound instance: one accepted `fact_changed`, an explicit audible room list and retained history ([protocol](protocol.md)). It is not folded, so Chapter 1 bytes and GameView are unchanged; a bell written today is a transient outcome cue for NPCs plus a room cue with a fact `when` for the player. No global sound bus.
- **Opt-in.** A cue or a `cue_perceived` leaf needs `sense_cue@1` (UNDECLARED_CAPABILITY). Chapter 1 and the corpus declare none.
- **Book.** Each cue is one plain World log line, "{text} from the {direction}" for another room's, once per room visit ([Book UI, Sense cues details](book-ui.md#sense-cues-details)).
- **Sampler.** `cartridges/senses_sampler`: storeroom, hall, forge east of the hall, barracks north of the hall, tower east of the barracks, guardroom south of the storeroom. In the hall the player reads hammering (sound, range 1) from the east and stew (smell, range 2, from the tower kitchen) from the north, not the forge heat (range 0); a lit torch adds its smoke from the hall itself; the storeroom hears nothing. Picking the storeroom lock fails (pick 0 against rating 5) and rattles (range 1): the guard in the guardroom next door is alerted, the sentry in the barracks two rooms away is not.
- **Composition record.** Consumer: the view and reaction conditions. Reads: definition cues, fuel rows, status rows, containers, exits and their `hidden_until` facts, the cause event of a reaction. Writes, events, jobs and save rows: none. Reused: the policy evaluator and its step budget, `fuelView`, status rows, `hidden`, reaction conditions, short-reference expansion and capability ownership. New: the `Cue` shape on six definitions, one leaf, one GameView field, and the reaction cause passed to its condition; no foundation change.

## Target choice in the same room (toolbox row 6a)

[Toolbox row 6a](../MECHANICS-TOOLBOX.md#ranked-toolbox); the PM brief is in Beads `loka-kgd.63` (2026-10-10). It amends the [C4 primary rule](#c4-hound-response-pack-assistance-and-flight-selected-contract) for opted-in cartridges only.

- **Choosing.** Attack's `target_id` already picks the foe that opens an encounter. With `world.combat.target_choice`, Attack also works inside an open roster (pack) encounter: a target that is another active member of the player's own encounter (not the current primary) becomes the primary. The command shape is unchanged. Every other Attack admission holds (body, life, standing, co-location, sanctuary, scene); the current primary, a non-member and any target without the opt-in are refused `invalid_state`, as before.
- **Effect.** One `encounter.target` delta ([protocol](protocol.md#pack-encounter-and-flight-composition)) writes the new primary; no round, RNG draw, job or event. The next round's player opportunity strikes the new primary; the rotating opponent opportunity, the cursor, the round order and the job are unchanged, so a switch never moves or delays a round. Removal repair (dead or departed primary) is unchanged. The receipt carries the pack's `primary_changed` note naming the new primary.
- **Offer.** While the player fights a roster with two or more members still here (living and in the encounter room; the row itself is pruned only at round end), the encounter ActionSet keeps Attack beside Flee, Stand, Look, Scan and Bandage; the GameView lists one Attack per present attackable NPC, available on the other roster members and unavailable (`invalid_state`) on the current primary, by the same admission the rule uses. A single-foe fight, or a cartridge without the opt-in, keeps today's ActionSet. The Book draws each available one as a card on the [Combat page](book-ui.md#live-combat-response-m6-a).
- **General target model.** The choice is the encounter's `npc_id` (the player's target); the opponent who strikes is still the rotating cursor. Rows 6b (allies) and 6c (several foes on one pack plan) widen who may be in the roster and who strikes, not this field. _Known limit:_ the pending round job keeps the old primary's definition ref, which round dispatch checks against the primary (`kernel/ts/src/mechanics/combat/round.ts`); this holds while a roster shares one definition (one population plan's `npc`), so a row that admits mixed definitions must re-point the job on a switch. [Row 6b](#npc-vs-npc-damage-allies-and-kill-credit-toolbox-row-6b) keeps allies out of the roster, so no row admits mixed definitions yet.
- **Opt-in.** `target_choice` is optional. A cartridge without it keeps its bytes, hash, receipts and GameView; Chapter 1 declares none, so its fen hound pack keeps "primary stays until it leaves".
- **Traps.** None applies: no environment, NPC need, rumour, prose, variety draw, drain, memory, consequence, free text, ecology, status row or colour cue is involved; the note is text.
- **Sampler.** `cartridges/targets_sampler`: two goblins of one pack plan (6 HP, a sure hit for 1 since [row 6c](#several-foes-with-a-pack-plan-toolbox-row-6c)) in the den; the player's blow always hits for 2. Attacking the first goblin admits both; Attack on the second makes it primary, and the next round leaves the second at 4 HP and the first at 6 (without the switch: the first at 4, the second at 6).
- **Composition record.** Consumer: Attack (combat@1) and the GameView. Reads: the open encounter row, the roster, containment and the member's population slot. Writes: `encounter.target` (new, composer and precondition guard); events, jobs and save rows: none new (the encounter row shape is unchanged). Reused: Attack admission (`attackRefused`), `engaged`, the pack roster and `primary_changed` narration, the round's primary-targeted player opportunity. New: `CombatSettings.target_choice`, the `retarget` predicate (`kernel/ts/src/mechanics/combat/shared.ts`) and the delta.

## Permanent statuses (toolbox row W8)

[Toolbox row W8](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations), [composition](protocol.md#status-composition) and [recovery](save.md#status-recovery) govern it; the brief is Beads `loka-kgd.67` (2026-10-10). It is [row 1](#status-effects-over-time-toolbox-row-1)'s status with `duration: "permanent"`: a wound, scar or mark.

- **Row.** The first application on a holder ([row G3](#statuses-on-npcs-and-things-toolbox-row-g3)) writes `{active: true, generation}` with no `ends_at`, `next_tick_at` or `job_id` and schedules no job, so it never ticks or expires and emits no `status_ticked` or `status_expired`. A permanent status that declares `per_tick` (Beads `loka-rn3b`) instead writes `{active: true, generation, next_tick_at, job_id}`, still with no `ends_at`, and schedules its first job at now plus `tick_every`; that job ticks as row 1's does and schedules each successor at the next tick, so it ticks until a cure and never emits `status_expired`. An application while active writes nothing and says nothing (no refresh). `statusStep` (`mechanics/reaction.ts`) returns the applied line on a first application, with or without a job; the proposal does not yet deliver reaction lines (Beads `loka-omvi`).
- **Ends.** Only a cure ends it: an edible or liquid whose `cures` lists it (row 1, [Consume](#consume-loka-kgd209)), or a fatal hp tick of its own, which ends it as the body falls (`fatalTick`). The player's same-body return keeps it, a ticking one with its pending job, so it ticks on, while every other status ends there (`clearStatuses` in `mechanics/status/shared.ts`). An NPC's death still ends all of that NPC's statuses (row G3). A cure after the return opens the next generation, as in row 1.
- **Modifiers.** It may carry [row 2c](#status-modifiers-toolbox-row-2c)'s `modifies`, but never on an attribute the derived hp maximum reads (Beads `loka-kgd.50`). The compiler alone refuses such a modifier (no load check in the TypeScript kernel) with SCHEMA_VIOLATION at that `modifies[i].attribute`, so the return's capped restore and settle question cannot arise. It may declare `per_tick` (never 0, as in row 1), and `tick_every < duration` is not checked; `tick_every`, `resource` and the `applied` and `tick` narration keys stay required, as in row 2c, while `expired` is optional (it never expires) and stays required on a timed status (SCHEMA_VIOLATION).
- **Gates.** It gates nothing by itself. Content may read it through [row W6](#entity-description-variants-toolbox-row-w6)'s `status_active {subject: "target"}`, which holds while the row is active.
- **Catch-up.** A tick that would change nothing folds, so a long absence costs one committed step per tick that changes the pool, bounded by the pool's range, plus the final one. A tick folds (`folds`, `kernel/ts/src/mechanics/status/job.ts`) when its row is permanent with `per_tick` on a body, the pool is readable and already at the bound the tick pushes against, the pool has `gain` 0 and no `regen`, and no reaction listens to `status_ticked` for this status. A folded run writes what one tick writes (`job.complete`, one `status_ticked` at its due time, the row, a successor or sub-step) and no `resource.adjust`. Its next tick is the first one after the target and at or after the next queued run in the advance's drain of another job that does not fold (the calendar job is one), so a tick due exactly then runs as in job-by-job play and the predicate is read again. Elapsed play (`boundary`, `mobile/authority/local-story/elapsed.ts`) stops at every pending job except the calendar job and a folding one. The end state equals job-by-job play, except that job rows and events are fewer, for same-time ties of one kind and key (the job id decides those, [order of one instant](protocol.md#order-of-one-instant), and chunking mints different ids, so a direct advance and stepwise play can differ there, as they do without a fold; [row 1](#status-effects-over-time-toolbox-row-1)), and for hourly reactions: the calendar job fires once per step, so a `clock_hour` reaction that raises a folded pool lands later than job-by-job. _Known limit:_ a permanent drain on a pool with `gain` or `regen`, or with a listener, costs one step per tick with no cap, and every other recurring job (schedules, population) still stops catch-up. It ends: the elapsed target is fixed at capture and every step strictly advances the clock (a job due at or before it is refused as already due).
- **Opt-in.** A permanent status is optional. Chapter 1 declares no status, so its bytes are unchanged.
- **Book.** The Character page's condition line already shows the label ("Scarred"). The status line and combat page show the label with no time part, and a ticking one adds its per-tick change and interval (`conditionLine`). Final wording goes to the designer (Beads `loka-x6t.14`).
- **Sampler.** `cartridges/scars_sampler`: every hit applies `scar` (a reaction on `attack_result {hit: true}`). The player (hp 10, attack 100% for 1) attacks the wolf (hp 30, bites 100% for 4). After the first round the player is at hp 6 and scarred, and the wolf reads "a scarred wolf" (its `name_variants`). The third bite kills; the player returns to the hall at hp 10, still scarred. Eating the healer's salve (`cures: [scar]`) ends it.
- **Composition record.** Consumers: reactions (`status.apply`), cures, the death return, the GameView and W6 variants. Reads: status rows and each status's `duration`. Writes: `status.transition` (the permanent row shape is new in the composer: exact keys, never turning timed or back while active; since `loka-rn3b` a ticking permanent row, `next_tick_at` and `job_id` without `ends_at`, never turning plain, timed or back while active). Events, jobs and save rows: none new; a ticking permanent status reuses row 1's tick job, `status_ticked` and successor. Reused: row 1's row, generations, cure path and applier; row G3 holders; row 2c's `modifies`; W6's `status_active`. New: the `"permanent"` duration, the job-less `StatusRow` shape, an optional `ConditionView` end, duration (loka-x6t.65) and tick, and the return's `returning` filter. Foundation change: the `StatusRow` delta and save shape and the `status.transition` composer (`foundation/compose_status.ts`), held to `protocol/fixtures/status_composition.json`.

## Several foes with a pack plan (toolbox row 6c)

[Toolbox row 6c](../MECHANICS-TOOLBOX.md#ranked-toolbox); the PM brief is in Beads `loka-kgd.66` (2026-10-10). It adds no combat rule and no field: several foes of one population plan already fight the player on the [C4 pack round](#c4-hound-response-pack-assistance-and-flight-selected-contract), which any population whose plan declares `pack` gets (the member role defaults to `hound` whatever the NPC is).

- **Who strikes.** Each round one selected member strikes the player, rotating through the roster in EntityId order; the player's blow goes to the primary. Every member therefore acts on the one pack plan, never one attack per foe per round, inside the eight-draw round budget.
- **One definition.** A roster is one plan's members (`admission` in `kernel/ts/src/mechanics/combat/behavior.ts` requires the same `by`), one plan names one NPC definition, so the round job's definition ref never needs re-pointing on a [target switch](#target-choice-in-the-same-room-toolbox-row-6a); [row 6b](#npc-vs-npc-damage-allies-and-kill-credit-toolbox-row-6b) keeps allies outside the roster, so this still holds.
- **Offer after a loss.** A member that dies or leaves between rounds (a status tick, for example) stays in the row until the next round prunes it; with [target choice](#target-choice-in-the-same-room-toolbox-row-6a) on, the encounter ActionSet counts only the members still here, so Attack rows go when one member is left (without the opt-in, as in Chapter 1, the fight offers no Attack at all).
- **Proof.** `cartridges/targets_sampler` (row 6a's); its goblins now hit for 1, so both strike the player in turn (C4's rotation tests in `kernel/ts/test/c4_pack.test.ts` pin the order).
- **Traps.** None applies: no environment, need, rumour, prose, variety draw, drain, memory, consequence, free text, ecology, status row or colour cue.
- **Composition record.** Consumer: the pack round and the encounter ActionSet. Reads: the open encounter row, roster presence (`eligible`). Writes, events, jobs, save rows and fields: none new. Reused: C4 admission, rotation and flight, row 6a's choice. New: the ActionSet counts present members.

## Dialogue skill checks (toolbox row 14)

[Toolbox row 14](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#dialogue-check-declarations) govern it; the PM brief is in Beads `loka-kgd.55`.

- **Check.** A dialogue choice may declare `check`, an [opposed check](#skill-growth-and-opposed-checks-toolbox-rows-5-and-g5) as a scripted action's: exactly one of `skill` or `attribute`, against exactly one of a fixed `rating` or an `npc` (an NPC instance declaring the attribute, [row G3](#statuses-on-npcs-and-things-toolbox-row-g3)). The choose that selects it reads the check after every admission check (a refused choose reads nothing) through the same comparison as a scripted action's (`opposed` in `kernel/ts/src/mechanics/skills.ts`); it draws no RNG, so a replay decides it the same way. Its `check_passed` or `check_failed` takes position 1 with the named NPC, else the speaker, as subject; a skill with growth then gains one use, passed or failed, its `fact_changed` at position 2 (`checked` in `kernel/ts/src/mechanics/dialogue/sequence.ts`). dialogue@1 now composes check@1.
- **Pass.** The choice applies as an unchecked one does, its `steps` after the check's positions, then `choice_resolved`; the conversation then ends, even in a hub (`hub` in `kernel/ts/src/mechanics/dialogue/behavior.ts`), for the save reason under Retry rule (a new talk may choose it again).
- **Failure.** The decision's outcome is `check_failed`: the actor reads the check's `failure` line, the conversation's row closes (`choice.close`), and nothing else of the choice applies: no `steps`, no `choice_resolved`, so no story point or quest step hangs on a failed check.
- **Retry rule.** A checked choice, passed or failed, ends the conversation; a new talk offers every choice again. The check is deterministic, so a retry passes only once the actor's value has risen: a skill with growth rises by its uses, so practice persuades in the end while a fixed attribute keeps failing. _Why closing, not dropping the one choice from the reopened hub:_ a hub row always lists the dialogue's every choice (the save check in `mobile/authority/local-story/dialogue-save.ts` refuses any other row), and closing needs no new state. "Until a fact changes" would need change tracking; an author who wants a once-only attempt gates the dialogue's policy on a fact the choice's pass sets, or on one a reaction on `check_failed` for the check's key sets after a failure.
- **Plain choices only.** A checked choice carries only `label`, `narration`, `steps`, `availability` and `check`, in a dialogue with no quest and no riddle, and its steps grant no skill (else `OUTCOME_MISMATCH`): transfers, payments, quest steps, escorts and patrols fix their own event positions and receipts, and none may hang on a check that can fail. The failure branch is a line only; failure steps wait for a consumer.
- **No leaf.** Gating stays on facts; no policy leaf is added, so the [leaf-set rule](#property-tags-and-the-policy-leaf-set-toolbox-row-g1) does not apply.
- **Book.** No new element: the choice is listed and chosen as any other, and its narration or failure line tells the player the outcome. (Wording proposed; designer to approve.)
- **Sampler.** `cartridges/persuade_sampler`: the player (cha 6) and a guard (cha 5). "Talk the guard round" (cha against the guard) passes and opens the gate. "Lean on the guard" (intimidate, untaught, growth `[1, 2]`, rating 1) fails at level 0 and closes the talk; a new talk passes at level 1.
- **Composition record.** Consumer: dialogue choose. Reads: the skill acquisition and use facts, attribute@1 values (the actor's, the named NPC's) and the choice's definition. Writes: the use by `fact.assign`, `choice.close` on failure; events: the existing `check_passed`/`check_failed`, `fact_changed`; jobs and save rows: none new. Reused: the scripted action's opposed comparison, skill@1 `practised`, the hub's `choice.close` and the check key's `DUPLICATE_DEFINITION`. New: `DialogueChoice.check` (`Check`) and the `check_failed` outcome; no foundation change.

## Entity and pair facts (toolbox row W2)

[Toolbox row W2](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#entity-and-pair-fact-declarations) govern it; the PM brief is in Beads `loka-kgd.53` (2026-10-10). Rows 15, G11, W3, G7 and W15 build on it.

- **Shape.** A fact declaring `per_subject: true` has one value per subject, an NPC, item or detail: an **entity fact** (`scopes: ["instance"]`, one value per thing) or a **pair fact** (`scopes: ["player"]`, one value per thing and character). The row names them scopes; they are stored as the existing scope plus the subject's `subject_id`, the identity `ScopedFact` and the fact `MutationTarget` already carry, because 03 §6 closes `StateScope` at player, party, instance and realm (pinned by `test/loka/core/contracts_test.exs`, "FactSpec scopes are exactly the StateScope kinds"). A G7 grant is a pair fact on the thing and the grantee.
- **Subject.** `targetOf` (`kernel/ts/src/mechanics/fact.ts`) gives a fact's target; a `per_subject` fact read or set without a subject throws `KernelError` (the decision faults `evaluator_error`), never a shared row; the loader's site walk keeps such reads and writes out of content. Writers name the subject by context, as `status.apply` does: a dialogue's `fact.assign` and `fact.adjust` write at the speaker (the row's bound NPC role that is the dialogue's `npc`); a scripted action's `fact.assign` at the scripted action's target; a reaction's `fact.assign` at its named `npc`'s or `item`'s authored instance, else at the event's subject (the reaction@1 table) when that is an NPC, item or detail, and with no such subject the step writes nothing (an entrant player's body is never a subject). `fact_compare` reads one at exactly one of `npc`, `item` (that instance) or `subject: "target"` (the action's target; in a dialogue's policy the speaker); without a target it is false, like `status_active`, so `subject: "target"` is useful only where a policy has one (an action, a dialogue, an entity's own variant); the loader refuses it in a reaction's `when`, a quest, a barrier or a skill qualification (FACT_SCOPE_UNSUPPORTED). `fact_changed` carries the subject as `subject_id`, so a reaction on it sees the thing.
- **Rows.** Only changed facts have rows: the `facts` section, keyed by the canonical fact target text, now with `subject_id` for these facts ([save](save.md#entity-and-pair-fact-recovery)); a stranger NPC has no row and reads the default. Memory is bounded by declaration ([trap 7](../MECHANICS-TOOLBOX.md#traps)): one value per declared fact per subject that a writer reached.
- **Limits.** The check of the last answer shown on reopen reads its receipt's `fact.assign` and `fact_changed` at the speaker (`mobile/authority/local-story/dialogue-consequences.ts`); a riddle answer with a `wrong_limit` and every choice of a dialogue whose quest has a legacy deadline `fact` write no `per_subject` fact (FACT_SCOPE_UNSUPPORTED); a reaction's `fact.adjust` came with [row 15](#standing-and-disposition-toolbox-rows-15-and-g11); a reaction's `when` still has no target.
- **Book.** Nothing new: these facts show only through authored dialogue, variants and later prices and dispositions ([trap 8](../MECHANICS-TOOLBOX.md#traps)).
- **Sampler.** `cartridges/scoped_facts_sampler`: the smith, the miller and a stranger in a square; each dialogue's `greet` adds 1 to the pair fact `times_met` and `help` 1 to `trust` (-3 to 3). Greet the smith twice and help her once, greet the miller once: the smith reads met 2, trust 1; the miller met 1, trust 0; the stranger met 0, trust 0, with no row. Giving the smith the apple sets the entity fact `fed` on her (the `item_acquired` holder), not on the miller.
- **Composition record.** Consumer: dialogue, reactions, scripted actions and every policy site; rows 15, G11, W3, G7 next. Reads: fact rows. Writes: `fact.assign` with its optional `subject_id` (no new delta op), `fact_changed` with `subject_id`. Jobs: none. Save rows: the existing `facts` section, with a subject in the key. Reused: `ScopedFact` and fact `MutationTarget` identity, `fact.adjust`'s bounded lowering, the reaction subject table, short-reference expansion and `LeafRefs`, FACT_SCOPE_UNSUPPORTED. New: `FactSpec.per_subject`, `fact_compare`'s `subject`/`npc`/`item`, a reaction `fact.assign`'s `npc`/`item`, `targetOf`, the loader's site walk and the save check `facts-save.ts`; no foundation change.

## Conditional schedules (toolbox row W10)

[Toolbox row W10](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#conditional-schedule-declarations) govern it; the PM brief is in Beads `loka-kgd.56` (2026-10-10).

- **Cases.** An NPC's artifact may declare `schedule_cases` (`protocol/entity.schema.json` `ScheduleCases`): for an hour its `daily_schedule` lists, 1 to 8 cases `{when, room, goal?}`. When that hour's job runs, the NPC goes to the room of the first case whose `when` holds, else to the hour's `daily_schedule` room (the fallback); the move, the `entity_entered_room` and the next job are as for a plain hour. One reader, `placeOf` (`kernel/ts/src/mechanics/schedule/daily.ts`), the `describe` first-match pattern.
- **Policy context.** A `run_job` has no actor and no player of its own, so a case `when` reads world state only ([Realm seam 5](../decisions/owner-decision-realm-seams-2026-10-13.md)): the compiler refuses a `fact_compare` on a fact with `player` in its `scopes` (with or without `subject`), `FACT_SCOPE_UNSUPPORTED` at `npcs/<npc>.daily_schedule.<hour>[<i>].when...`. An instance fact reads the world's value and `subject: "target"` leaves read the NPC, as an NPC's own text variants do ([row W6](#entity-description-variants-toolbox-row-w6)). _Known limit:_ the other leaves are not refused and still evaluate with `world.character` as the actor, as the other job rules do (population sight, bleed): `has_item`, `has_tag`, `wearing`, `quest_state`, `visited_count`, `stat_compare`, `resource_compare`, `level_compare`, `status_active` (not on the target), `light_off`, `cue_perceived`; the Realm gives them an owner or refuses them ([future](future.md#online)). The clock is the job's due time, as for status ticks and reactions, so a long wait or elapsed settlement crossing the hour reads the hour itself; the facts are the proposal's at that job, in the [order of one instant](protocol.md#order-of-one-instant), so replay gives the same room. _Known limit:_ the host's job drain gives each `run_job` its own step counter (`runtime/proposal.ts` calls `schedule.decide` without the command's), so case leaves are not charged to the command's `query_steps`, as for population sight and combat rounds; at most 8 cases per hour bound the work. _Known limit:_ actor-relative leaves read the player's room and light, not the NPC's ([the list](cartridge.md#conditional-schedule-declarations)).
- **When it is read.** Only when a listed hour's job runs: a fact that changes mid-hour moves the NPC at the next listed hour, not at once (list more hours for finer timing). A reaction moving an NPC at once (Beads `loka-kgd.22`) is not this row.
- **Goal.** A case's optional `goal` is a text key, returned as the job's narration only when the case moves the NPC and the player's body is in the room it leaves (as population sight narration); nothing is stored. The fallback has no goal.
- **Exits.** A schedule move is a jump to the room, as before: it crosses no exit, so hidden, climb and barrier faces are never taken and nothing is routed through one. A step marked `walks` moves only when the room is reachable through exits an NPC may cross ([row W26](#npcs-use-doors-toolbox-row-w26)).
- **Opt-in.** `schedule_cases` is optional. A cartridge without it keeps its bytes, hash and behavior; Chapter 1 declares none.
- **Book.** Nothing new: the goal is one narration line in words ([trap 12](../MECHANICS-TOOLBOX.md#traps)), shown where job narration already shows; proposed for designer approval. Authored lines only ([trap 4](../MECHANICS-TOOLBOX.md#traps)); no needs simulation behind it ([trap 2](../MECHANICS-TOOLBOX.md#traps)).
- **Sampler.** `cartridges/schedule_sampler`: 07:00 in Maud's cottage. Her 08:00 hour is `[{when: child_lost, room: green, goal}, garden]`, 12:00 the cottage. Walking north into the woods sets the instance fact `child_lost` (a reaction on `entity_entered_room`). Waiting in the cottage to 08:00 shows "Maud hurries to the Green." and she is on the Green; with the child safe she goes to the garden with no line; waiting in the woods she still goes to the Green, with no line.
- **Composition record.** Consumer: schedule@1's `run_job`. Reads: the policy evaluator over committed state at the job's due time, containers. Writes, events and jobs: as a plain hour (`entity.transfer`, `entity_entered_room`, `job.complete`, `job.schedule`); save rows: none new. Reused: `holds` with its step budget, `describe`'s first-match pattern, `entered`, narration on `job_ran`. New: `ScheduleCases`, the NPC field `schedule_cases`, `placeOf`; no foundation change.

## Standing and disposition (toolbox rows 15 and G11)

[Toolbox rows 15 and G11](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#standing-and-disposition-declarations) govern them; the PM brief is in Beads `loka-kgd.54` (2026-10-10).

- **Standing and trust (row 15).** Both are content on [W2](#entity-and-pair-facts-toolbox-row-w2): a faction's standing is a bounded int instance fact, an NPC's trust a bounded int pair fact. A tier is a `fact_compare`, or an `any` of them over a range (the leaf compares equality only, so bounds stay small). Tiers show as lines, prices and dispositions, never quest or barrier gates ([trap 8](../MECHANICS-TOOLBOX.md#traps)). No leaf is added, so the [leaf-set rule](#property-tags-and-the-policy-leaf-set-toolbox-row-g1) does not apply.
- **Reaction `fact.adjust`.** A reaction step `fact.adjust {fact, amount}` adds `amount` to a bounded int fact, clamped to its bounds as a dialogue's (`bounded` in `kernel/ts/src/mechanics/fact.ts`, which both share). It lowers to the reaction's `fact.assign` at the same subject (`assignment` in `kernel/ts/src/mechanics/reaction.ts`): the named `npc` or `item`, else the event's subject when that is an NPC, item or detail. A change emits `fact_changed` as an assign does; a clamped no-change writes the same value and emits nothing.
- **Gifts.** A gift is content: a reaction on `item_acquired` for the authored item, whose subject is the holder, adjusts the holder's trust. Taking the item yourself writes nothing (the player's body is never a subject), and an item with no reaction (a stone) changes nothing. One authored item changes hands to an NPC once; an author who lets it come back guards the reaction's `when` with a pair fact read at a named `npc`.
- **Disposition (G11).** An NPC may declare `disposition {hostile?, friendly?, engage?, attacks_on_arrival?, refuse?, arrest?}`; `refuse` is the line the Book shows on a hostile NPC's page ([Book UI](book-ui.md), EntityView `hostile` and `refusal`), and `arrest` is [row 35](#arrest-and-trial-toolbox-row-35). It is read when used, never stored (no third store): hostile while `hostile` holds, else friendly while `friendly` holds, else wary (also for an NPC without it, which keeps today's behavior). Both conditions read with the player as the actor and the NPC as the target, so `subject: "target"` reads the NPC's pair fact with the player, and an instance fact the faction's standing (`disposition` in `kernel/ts/src/mechanics/disposition.ts`). _Why a declaration and not leaves only:_ a dialogue policy can already gate a greeting on the facts, but no leaf can refuse a trade, change a price or start a fight; one declared reader keeps the three consumers agreeing.
- **Readers.** Talk: a hostile NPC opens no dialogue (`spokenBy`, so the listing and admission agree; `talkRefused`). Trade: a hostile shopkeeper refuses buy and sell with `invalid_state` (`exchange`; the shelf shows the reason); a `buy_discount` with `friendly: true` applies only while the NPC is friendly (`buyPrice`, shared by the shelf and the buy check). Combat: an ordinary move into a room with a living, unengaged NPC that has an `attack` and an `engage` line and is hostile opens an encounter as Attack does (first round at now + the interval, no draw), the first such NPC in EntityId order, and the receipt says `engage` ([trap 12](../MECHANICS-TOOLBOX.md#traps)); never in a sanctuary; a hostile NPC that declares `arrest` instead moves the body to its `arrest.to` room with its narration ([row 35](#arrest-and-trial-toolbox-row-35)). [C4](#c4-hound-response-pack-assistance-and-flight-selected-contract)'s "entry never initiates hostility" is about hounds and still holds: only a declared hostile disposition engages.
- **On arrival.** `disposition.attacks_on_arrival: true` (kernel_api 1.162) lets an NPC that attacks (it needs `engage`, so `hostile` and an `attack`; else `SCHEMA_VIOLATION`, `arrival_never_attacks`) also engage when it walks in on the player: at the end of any decision that moved it, by its schedule or a rule's `npc.move`, and with it still in the player's room (`metBy` in `kernel/ts/src/mechanics/disposition.ts`, called once by `propose`), the encounter opens as on an entry, under the same checks (sanctuary, scene, concealment, a fight already open). Its first round is an interval after the time passed, so a long wait never fights its rounds out of sight; one who came and left in the wait, who travels with the player (an escort, a ridden mount) or whom the player came to last attacks no one. The Combat page names it as the opener, also when the player's own command brought it. An arrest does not happen on arrival. Time the player spent away (app closed, hidden or suspended; `away: true` on the `elapsed` command, [save](save.md#durable-elapsed-sessions)) opens no such encounter ([decision](../decisions/pm-decision-no-attack-while-away-2026-12-24.md), kernel_api 1.164): one who came then stands there as anyone already in the room does. A fight already open runs on.
- **A spawn's copies.** A `spawn_template` NPC may have a disposition, which each copy shares (kernel_api 1.163): it attacks the player who walks in on it and, with `attacks_on_arrival`, when its wander brings it to the player. A copy of a `pack` plan fights with every pack member then in the room, as when the player attacks it, each saying its `helper_joined` line; a pack a bell keeps off attacks no one. A copy born in the player's room does not attack then, as it did not walk in, and a member born in the same decision joins no fight in it. A damage spell on one of a pack opens the same fight. Before 1.163 the compiler refused the field and such a spell faulted.
- **Limits.** A disposition that turns hostile while the player stands in the room, an NPC that walks in without `attacks_on_arrival`, or a flight into its room engages no one (only an ordinary move does, and a [Sleep](#sleep-toolbox-row-w9) in its room). The entry check reads the conditions before the move's own writes (the body's arrival, an expedition's faction change on its last edge), so a room- or presence-relative leaf there reads the room the player left. A transport arrival engages no one. A conversation already open when its speaker turns hostile runs on; the next talk is refused. Save recovery replays receipts, so a disposition is re-derived; dialogue `fact.adjust` is still not re-checked by recovery ([W2 limits](#entity-and-pair-facts-toolbox-row-w2)), and the sampler uses none of the choice kinds whose facts recovery reconciles without a subject.
- **Opt-in.** Any of the fields is optional, and `refuse` needs a `hostile` condition (else `SCHEMA_VIOLATION`). A cartridge without them keeps its bytes, hash and behavior; Chapter 1 declares none.
- **Book.** The greeting is an authored dialogue, the discount a price on Peg's page, the engage line one narration line on the move, and a hostile NPC's page shows its `refuse` line (or the Book's fallback) in place of Talk and the shelf (EntityView `hostile` and `refusal`, [Book UI](book-ui.md)). (Wording proposed; designer to approve.)
- **Sampler.** `cartridges/standing_sampler`: the square holds Maud, Peg (bread 4, half price when friendly), an apple and a stone; the gate east holds the guard. Village standing runs -2 to 2, trust 0 to 2. Maud's `help` adds 1 to standing and `wrong` takes 2. Peg is friendly at standing 1 or 2 and hostile at -2; the guard is hostile at -2 while his trust is 0. Maud's warm greeting opens at standing 1 or 2 or her trust 1 or 2. Giving Maud the apple raises her trust to 1 and opens her greeting; the stone does nothing. After `help`, bread costs 2. After `wrong`, Peg refuses to trade or talk and walking east the guard engages; had the player given the guard the apple first, he does not.
- **Composition record.** Consumer: dialogue talk, commerce buy/sell and shelf, movement. Reads: fact rows through the policy evaluator, the NPC definition. Writes: the reaction's `fact.assign` (no new op); on entry `encounter.open` and `job.schedule` as Attack's; events: `fact_changed` (existing); jobs: the encounter's round job; save rows: none new. Reused: W2 pair and instance facts and subjects, `holds`, the dialogue adjust clamp (now `bounded`), the reaction subject table, Attack's encounter ops, `buy_discount` and its save checks. New: the reaction step `fact.adjust`, `NpcDefinition.disposition`, `buy_discount.friendly`, `disposition` and `engage`; no foundation change.

## Rumour by co-presence (toolbox row W3)

[Toolbox row W3](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#rumour-declarations) govern it; the PM brief is in Beads `loka-kgd.57` (2026-10-10).

- **Pattern.** News is an [entity fact](#entity-and-pair-facts-toolbox-row-w2) and passes by a reaction on `entity_entered_room`, never by a global write. A reaction's `when` reads for the player and has no target, so it cannot read the entrant's fact by context: the author names every NPC. The trigger names the room and the carrier (`on: {room, npc}`); `when` reads the carrier's fact (`fact_compare {fact, npc: carrier}`); `steps` writes the listener's (`fact.assign {fact, npc: listener, value}`). To learn on arrival instead, name the listener in the trigger and the knower in `when`, and leave `fact.assign` unnamed: it writes at the entrant (the reaction@1 subject), and a player entrant writes nothing. An NPC learns at a place the same way: an unnamed `fact.assign` on entering it.
- **Entrant filter.** `npc` on `entity_entered_room` holds when the entrant is that NPC's authored instance, as `item` does for an item (`FILTERS` in `kernel/ts/src/mechanics/reaction.ts`). Without it the rule fires on anyone entering the room, the player included, while the carrier is elsewhere, so the news would not need co-presence (`kernel/ts/test/rumour.test.ts`, "the player entering the inn while Ada is away carries nothing", fails without the filter).
- **The player alone.** `player: true` holds when the entrant is a player's body, so a rule meant for the player is not set off by an NPC walking in on its schedule: that delivery runs for the player wherever they are, so it would end or fail their quest. `npc` and `player` together are refused (SCHEMA_VIOLATION `exclusive_properties`). It is `kernel_api` 1.161; a rule without it keeps its meaning, anyone. Build writes it on each rule it starts from a room.
- **Schedule moves.** A schedule hour's jump emits `entity_entered_room` ([row W10](#conditional-schedules-toolbox-row-w10)), and the job's reactions run at its due time with the player anywhere, so news moves while the player is away.
- **Limits.** The listener must be in the room: no leaf reads an arbitrary NPC's room (`npc_present` reads the player's), so the author keeps the listener there (no schedule) or names the carrier in the listener's own room. News never decays here: an author who wants it to fade adds a reaction that clears the fact (for example on `clock_hour` with a `time_window`); none is built. One `wait` across several listed hours runs each hour in order (loka-qi0r), so the news still passes, also when the same reaction fires twice in that wait (loka-j2mo).
- **Opt-in.** The `npc` filter is optional. A cartridge without it keeps its bytes, hash and behavior; Chapter 1 uses none.
- **Book.** Nothing new: the news shows only through authored dialogue and variants ([trap 8](../MECHANICS-TOOLBOX.md#traps)).
- **Sampler.** `cartridges/rumour_sampler`: 15:00 in the square; the inn is west, the mill east. Ada's schedule is the mill at 16:00, the inn at 17:00, the square at 18:00; the innkeeper stays in the inn. Entering the mill sets `knows_mill` on Ada; her entering the inn sets it on the innkeeper. Talking to the innkeeper at 15:00 is refused; at 16:30 Ada knows and the innkeeper does not; at 18:30 the innkeeper knows and his `innkeeper_mill` dialogue (policy `fact_compare {subject: "target"}`) opens. The player walking into the inn at 16:30 tells him nothing.
- **Composition record.** Consumer: reaction@1 on `entity_entered_room`, including schedule@1's job moves. Reads: the trigger's `entity_id`, fact rows. Writes: `fact.assign` at the named NPC (no new delta op), `fact_changed`. Jobs and save rows: none new. Reused: row W2's entity facts, `fact_compare {npc}` and named `fact.assign`, row W10's schedule events, the W1 filter table, UNRESOLVED_REFERENCE. New: the `npc` trigger filter on `entity_entered_room`; no foundation change.

## Lore codex and deduction (toolbox row 46)

[Toolbox row 46](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#lore-deduction-declarations) govern it; the PM brief is in Beads `loka-kgd.58`.

- **Lore.** GameView `topics` (topic@1, known topics in key order) is the codex. A readable item whose `topic` is declared grants it when read ([readable@1](#readable1-mechanicsreadablerulets)), so a read book is listed by its topic; no read-state row exists, and a readable without a topic leaves no trace.
- **Hooks.** <a id="hooks"></a>A topic may declare `used_when`, a policy ([design](../design/coming-back-2027-01-01.md#1-the-reopen-card)): such a topic is a hook, something heard that points at something to do. While it is known and the policy does not hold, its entry in `topics` has `open: true`; once the policy holds, the entry is gone, its [ask](#ask-about-a-topic-toolbox-row-fd7) is refused, and it comes back if the policy stops holding. It is derived on each read (`knownTopics`): the topic's fact, a deduction that needs it and the save do not change. The policy is read for the player with no target. A topic without `used_when` (a badge, a plain piece of lore) has no `open` and stays for good.
- **Badges.** A badge is a topic whose fact a reaction assigns: one `entity_entered_room` reaction per counted room, each `when` all the rooms' `visited_count` at least 1 and the badge unknown. The visit counts (knowledge@1) are the counters; no counter fact and no save row is added. The reaction's `when` reads the proposal after the entry, so the fifth room grants it.
- **Deduction.** GameView `deductions` lists, in scripted action key order, each scripted action whose policy is an `all` with at least two `fact_compare` items requiring a topic's fact true, and whose success `steps` assign another topic's fact true, while the actor knows those topics and not that one (`mechanics/topics/shared.ts` `lore`). Each entry is `{action, label, from}`: the scripted action's key and label and the known topics' labels. The scripted action stays an ordinary scripted_action@1: it is performed at its detail, and its policy's `not` of the granted topic makes it once only. Absent when none, so a cartridge without such a scripted action (Chapter 1) projects exactly as before.
- **No leaf.** No policy leaf and no command are added, and no cartridge field but a topic's `used_when`; the [leaf-set rule](#property-tags-and-the-policy-leaf-set-toolbox-row-g1) does not apply.
- **Book.** The Journal page lists the known topics under Lore, then each deduction's topics and its card, unavailable with the action's reason where the place lists it unavailable and "Not here" elsewhere ([Book UI](book-ui.md#lore-details)). (Wording proposed; designer to approve, Beads `loka-x6t.14`.)
- **Sampler.** `cartridges/codex_sampler`: a hall and four rooms. Entering the fifth room grants the "Wanderer" badge; reading the carter's note and the mill ledger lists "The missing cart" and "The mill", and the study desk's "Think it through" then grants "The smugglers" once; "Follow the cart tracks" at the desk grants "The mill" from the note alone and, gated on one topic, is never listed as a deduction.
- **Composition record.** Consumer: GameView projection (`view/view.ts`). Reads: the topics' facts and `used_when`, the scripted actions' policies and success sequences. Writes: nothing (view only); the badge and the deduction write through the existing reaction@1 and scripted_action@1 `fact.assign`, events the existing `fact_changed`. Opt-in: a cartridge's own topics, reactions and scripted actions; Chapter 1 and the corpus are unchanged.

## Away recap (toolbox row W27)

[Toolbox row W27](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#away-recap-declarations) govern it; the PM brief is in Beads `loka-kgd.59` (owner 2026-10-10: a page block, not a Journal entry).

- **Threshold.** A cartridge may author `time_policy.recap_after_minutes`, a positive integer of real minutes. GameView then carries `recap_after`, that threshold in game seconds (minutes × 60 × `rate`, lowered to the [away cap](save.md#durable-elapsed-sessions) when above it, since no settlement can span more; `kernel/ts/src/view/time.ts`), so the Book compares logical times and never reads the rate. No engine default: absent, there is no recap.
- **After a capped absence.** The recap holds the lines of the capped stretch only; the skipped span produced none and the Book adds no notice of it.
- **No state.** Nothing is computed, stored or saved by the engine: the recap is the Book's grouping of the narration the elapsed receipts already carry, with the open quests and [hooks](#hooks) of the view it returns to ([away recap](book-ui.md#away-recap)). No save, receipt or command change; the settlement itself is unchanged ([elapsed session driver](architecture.md#elapsed-session-driver)).
- **What it groups today.** Every World-log line of the settlement: status applied, tick and expiry lines (row 1, on the player), reaction step lines (Beads `loka-kgd.13`: a first application voiced, refreshes silent), schedule goal lines (row W10), deadline outcomes and other job narration, and the arrivals and departures seen in the player's room. Lines routed to a detail, a conversation or the combat log keep their routes and are not grouped.
- **Opt-in.** `recap_after_minutes` is optional. A cartridge without it keeps its bytes, hash and behavior; Chapter 1 authors none, so it shows no recap after any absence.
- **Sampler.** `cartridges/recap_sampler` (threshold 30 minutes, rate 50): the dart room poisons for 720 s with a tick every 60 s (eleven ticks, then expiry) and chills for 120 s (one tick, sharing the first poison tick's receipt, and expiry with the second); Maud keeps the hall from 06:00 and her garden from 18:00; a pebble lies in the hall (a press with its own World line). Poisoned, back in the hall, three real hours away (150 game hours) opens the hall page with one collapsed block: the tick line with its count 11, the chill's tick and expiry lines, the poison's expiry line, and nothing of Maud, who left and came back six times; two real minutes away shows no block and the log as without the field (one entry per receipt, so the first two join their chill line).
- **Composition record.** Consumer: the Book presenter's background updates (`mobile/app/book/presenter.ts` `background`, `mobile/app/book/recap.ts`). Reads: GameView `recap_after`, `time`, `journal` and `topics`, each update's latest receipt narration (`lastNarration`), the elapsed status. Writes, events, jobs and save rows: none. Reused: `TimePolicy`, the elapsed driver's state updates, `narrationLines`' rendering, `comings`. New: the manifest field `time_policy.recap_after_minutes`, the GameView field `recap_after`, the Book's away recap block; no foundation change.

## Chronicle (toolbox row FD6)

[Toolbox row FD6](../MECHANICS-TOOLBOX.md#ranked-toolbox); the PM brief is in Beads `loka-kgd.143`; the Book half is [Chronicle details](book-ui.md#chronicle-details).

- **Nothing stored.** The Chronicle is a host projection of the story's accepted receipts ([all that told a line it shows](save.md#which-receipts-stay) stay; `receipt` table, scope `story/<lineage>/<character>`, revision order): each receipt's committed narration (`response.narration`, routed as the log routes it: `mobile/authority/local-story/narration.ts`) and whether its events hold a `story_point_reached`. No kernel field, command, op, receipt or save change; GameView unchanged.
- **Day.** A receipt's day is `floor(clock / units(cartridge).day) + 1` (`kernel/ts/src/mechanics/calendar.ts` `units`: the authored `units_per_hour × hours_per_day`, else the legacy 24 × 3600), where `clock` is the clock after that receipt: the fresh world's clock advanced by every `time.advance` op (`delta.ops`, `to`) of the accepted receipts up to and including it, the last op of a receipt winning; commands without one keep the clock. So an elapsed settlement's lines are listed under the day it ends on (known limit: a long absence's lines land on its last day).
- **Lines.** A receipt contributes its non-combat lines (what the World page or a detail showed, `rendered(record, view, text, false)` in `mobile/app/book/logs.ts`), one entry per shown line, as the [away recap](#away-recap-toolbox-row-w27) counts them (a tick sharing a receipt with another status line counts on its own); receipts with only combat lines, rejections and faults contribute nothing. Arrivals and departures the Book derives from view changes are not receipt narration and are not listed. Known limit: a line's combat routing reads whether the character is engaged now, not when the receipt committed (the Journal is closed in combat, so never engaged), so a bleed line committed in a fight is listed and a Bandage line from outside one is dropped; folding the receipts' `encounter.open`/`encounter.close` ops, as the clock is folded, is the fix. A receipt whose events include `story_point_reached` is a **milestone**.
- **Opt-in.** None: every cartridge's Journal has it, Chapter 1 included; a save with no narration shows no Chronicle.
- **Sampler.** `cartridges/recap_sampler` (`mobile/app/book/chronicle.test.ts`): poisoned on day 1, three real hours away, then the dart again lists Day 1 (the dart, the chill, the tick line with 11, the chill's and poison's expiry lines) collapsed and Day 7 open.
- **Composition record.** Consumer: the Journal page. Reads: receipts (response narration, events, `time.advance` ops), the fresh world's clock, the cartridge's day units. Writes, events, jobs, save rows: none. Reused: `narration`'s routing, `rendered`, `grouped` (`mobile/app/book/recap.ts`), the Away recap's Tap heading, `units`. New: `chronicle()` on the host `Game` and the Book's day grouping; no foundation change.

## Social verbs: say, whisper and shout (toolbox row G9, engine half)

[Toolbox row G9](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#speech-declarations) govern it; the PM brief is in Beads `loka-kgd.71` (2026-10-10). Player emotes are deferred to the Realm; NPCs emote through [emote@1](#npc-emotes-g9). Realm ([seam 6](../decisions/owner-decision-realm-seams-2026-10-13.md)): sentences, emotes or typed text shown to others are `speech@2`, a distinct capability key with a moderation seam; `speech@1` never widens, and typed text is visible only to its writer.

- **Commands.** `speech@1` owns three engine verbs (row FD7 adds a fourth, [`ask`](#ask-about-a-topic-toolbox-row-fd7), with input `topic` and no `word`), each with one input `word` (`Word`: 1 to 32 ASCII letters, the riddle answer's bound): `say {word}` and `shout {word}` (no target), `whisper {target_id, word}` (an NPC in the room). The rule case-folds the word and refuses `invalid_state` for anything else (a space, a digit, a non-ASCII letter, 33 letters), even when a host skips the schema, and also without a body. While the actor's conversation is open the GameView does not offer the verbs, so Step refuses them `unsupported_capability` at admission (`engine` in `kernel/ts/src/commands/actions.ts`; Leave it first: a say that left it, as talk does, would close a riddle row no saved receipt allows). A whisper to an NPC not alive in the actor's room is `not_present`, to anything else `not_found`.
- **Free text** ([trap 9](../MECHANICS-TOOLBOX.md#traps)). The word is matched only against authored keywords and never reaches narration. An event carries it only when it equals one: a dialogue's `keyword` or a `spoken` reaction's `word`; otherwise the event has no `word`. _Known limit:_ one word, no sentences.
- **Who hears.** Each hearer gets one `spoken {entity_id, loudness, word?}` event, in EntityId order: a whisper only its addressee; a say each living NPC in the actor's room; a shout each living NPC in the rooms within one exit, through [G6's walk](#sense-cues-sound-smell-and-heat-toolbox-row-g6) (`around` in `kernel/ts/src/mechanics/senses.ts`, depth 1): exits hidden from the actor carry nothing, closed doors carry it, every exit is one query step. _Why one event per hearer:_ a reaction then filters the hearer with `npc` (as W3 filters the entrant), and an unnamed `fact.assign` or `status.apply` lands on the hearer (the reaction@1 subject), so a whisper can never be overheard by a reaction and no `when` has to test range.
- **The answer.** A dialogue may declare `keyword`. A say or whisper of it opens that dialogue as talk would (`choice.open` and `choice_opened` at position 1, then the `spoken` events): of the dialogues keyed by the word, in key order, the first whose speaker hears it (for a whisper, the addressee) and answers (its policy holds and it is not hostile, row G11; `answer` in `kernel/ts/src/mechanics/speech/shared.ts`). Its `prompt` is the answer, and its choices, [checks](#dialogue-skill-checks-toolbox-row-14) and [entity facts](#entity-and-pair-facts-toolbox-row-w2) apply as in any conversation. Talk never offers or opens a keyword dialogue, so the word is the only way in. A shout opens nothing. Accepted outcome: `choice_opened` when a dialogue opens, else `spoken`; no narration line.
- **Reactions.** A `spoken` trigger may filter `npc` (the hearer), `word` and `loudness` (`FILTERS` in `kernel/ts/src/mechanics/reaction.ts`). The guard in the next room who hears a shout of "help" is `{event: "spoken", npc: "guard", word: "help", loudness: "shout"}`.
- **Limits.** A `spoken` reaction without an `npc` filter fires once per hearer; when two hearers' firings write one shared fact (an instance or player fact), the writes compose in order and the step commits, as [any reaction writes](#reaction1-kerneltssrcmechanicsreactionts) (`kernel/ts/test/speech.test.ts`). Speech is neither offered nor accepted while the actor's conversation is open.
- **Opt-in.** The verbs are offered only to a cartridge locking `speech@1`; a keyword or a `spoken` reaction needs `speech@1`. Chapter 1 and the corpus lock none, so their ActionSets, bytes and GameView are unchanged.
- **Phrases (word bar S2, Beads `loka-1lpq`).** A cartridge may declare static `speech.phrases` (1 or more `Word`s); the GameView projects them unchanged as `phrases` for every actor, absent without them. They are chips only: a say of a phrase is any say (speech@1's commands are unchanged). `speech_sampler` declares `ward`, `help`, `hello` (`kernel/ts/test/speech.test.ts`).
- **Book.** Not built: the Book has no text input (the only `TextInput` is the dev time panel). The Book half is Beads `loka-kgd.72`, with the proposed text for the designer.
- **Sampler.** `cartridges/speech_sampler`: mill, lane, square and watchhouse in a row west to east; the elder and the smith in the square, the watchman in the watchhouse, the miller in the mill. Saying "WARD" opens the elder's `elder_ward` ("The ward fails at the new moon"), heard by both; whispering "ward" to the smith opens nothing and the elder hears nothing; a shout of "help" alerts the watchman next door, not the miller two rooms away; a shout of "hello" alerts no one (`kernel/ts/test/speech.test.ts`).
- **Composition record.** Consumer: the speech rule (`kernel/ts/src/mechanics/speech/rule.ts`) and reaction@1. Reads: containers, NPC life, exits and their hidden facts, dialogue definitions and policies, reaction triggers. Writes: dialogue@1's `choice.open` (speech composes dialogue); events: the new `spoken`, dialogue's `choice_opened`; jobs and save rows: none new. Reused: talk's opening (`opening` in `mechanics/dialogue/behavior.ts`) and selection (`spokenBy`), G6's walk, the W3 `npc` filter and the reaction subject table, the riddle answer's bound. New: `speech@1` with commands `say`, `whisper`, `shout` and event `spoken`, the input `word`, `DialogueDefinition.keyword`, the `spoken` trigger with filters `word` and `loudness`; no foundation change.

## NPC emotes (G9)

[Toolbox row G9](../MECHANICS-TOOLBOX.md#ranked-toolbox), its NPC half; [declarations](cartridge.md#emote-declarations) govern it; the PM brief is Beads `loka-kgd.193` (PLAN v2). Emotes are canned, authored and played only by NPCs. A player emote stays with the Realm (`speech@2`, [seam 6](../decisions/owner-decision-realm-seams-2026-10-13.md)): there is no player emote command.

- **Table.** A cartridge locking `emote@1` declares `emotes`, one file per entry under `emotes/`, each with `others` (the line the room sees, "{actor} cowers in fear.") and optionally `to` with both `others` ("{actor} bows to {target}.") and `you` ("{actor} bows to you."). There is no label and no self form.
- **Step.** A [reaction@1](#reaction1-kerneltssrcmechanicsreactionts) step `emote {emote, npc?, to?: "subject"}` plays one emote. The emoter is `npc` (its authored instance), else the event's subject; `to: "subject"` makes the event's subject its target. The line is told only when the emoter is a living NPC in the reader's room and the reader sees it (`visible`, the status step's sight); otherwise nothing. The step writes nothing (`kernel/ts/src/mechanics/emote/line.ts`).
- **Line.** `{key: "emote.performed", bindings: {emote, target?}, participants: {actor, target?}}`: `emote` is the emote's key. The target is kept only when it is the reader's own body (participant only, no binding) or another entity in the reader's room that the reader sees (participant, and `target` its short as the reader sees it, as `actorLine` in `kernel/ts/src/mechanics/line.ts` binds one); a target elsewhere, unseen, or the emoter itself is dropped and the line reads untargeted. The client picks the form from the line alone: `others` without a target participant, `to.you` when the target binds no name, else `to.others`; `{actor}` is the emoter's name and the line is capitalised as a sentence (`emoteSentence` in `mobile/packages/game-view/line_words.ts`, shared by the Book and the text player's `kernel/ts/play/spoken.ts`). The GameView projects the table as `emotes` (each key's forms), absent without it.
- **Checks.** `emotes` without `emote@1` is UNDECLARED_CAPABILITY; `to` with one form is SCHEMA_VIOLATION; a form not in the text catalog is UNRESOLVED_REFERENCE; a step's unknown `emote` is UNRESOLVED_REFERENCE, and so is its `to` on an emote without `to` forms (at the step's `to`, `target` the emote's ref); a spawn-template `npc` is refused as for any step `npc`.
- **Opt-in.** A cartridge without `emote@1` writes no `emotes` key and its narration is unchanged, so its bytes, hash and GameView stay the same. Reaction narration now carries bindings and participants when a step gives them.
- **Known limit.** Without `npc`, `to: "subject"` would target the emoter itself, so the line reads untargeted; the compiler does not refuse it.
- **Sampler.** `cartridges/emote_sampler`: the hall, with the den east of it (two pack goblins and a guard immune to `afraid`) and the inn north of it (Nell), and the cell north of the inn (a captive goblin). Shouting "begone" in the den makes each goblin cower ("A goblin cowers in fear.", twice; nothing for the guard); shouted from the hall it frightens both and tells no line; entering the inn, "Nell bows to you."; saying "fetch" there brings the captive in: "Nell bows to the goblin." (`kernel/ts/test/emote.test.ts`).
- **Composition record.** Consumer: reaction@1 and the GameView. Reads: the emote table, the event subject, NPC life and `visible`. Writes, events, jobs and save rows: none. Reused: the engine line shape (`actorLine`/`engineLine`), the reaction subject table, the step `npc` instance as W3 resolves it, status reader 2's `status_applied` trigger and the `lineSentence` table's home. New: `emote@1`, the `emotes` section and projection, the `emote` step, reaction narration with bindings and participants, and `emoteSentence`.

### Ambient emotes

The PM brief is Beads `loka-8ghm`; [declarations](cartridge.md#ambient-declarations) govern it. A room, NPC or item tells a line now and then while the player is with it, owned by `emote@1`.

- **Sets.** An `ambient` list of one to four sets `{lines | emotes, every, chance?, when?}`: `lines` one to eight TextKeys, `emotes` (an NPC only) one to eight emotes worded by `emote.performed` with the NPC as actor, `every` the period in clock units, `chance` 1 to 100 (default 100). The active set is the first whose `when` holds, read with the entity as target (`status_active` subject target reads the NPC's own status); a room's `when` has no target. There is no fallthrough: a due but unlucky active set is silent.
- **When.** After any accepted command whose ops advance the clock from `from` to `to` (a `wait`, a move, an elapsed advance), the reader's room, then each item and living NPC directly in it that the reader sees (`visible`), is read once: its active set is due when `floor(to / every) > floor(from / every)`, at boundary `n = floor(to / every)`. A skipped boundary of a long advance stays silent, so an entity tells at most one line per advance, however many boundaries it crossed.
- **Roll.** `h = SHA-256("<ref>:<set index>:<n>")`, `ref` the authored `cartridge@version:kind/key` and the set index 0-based. The set fires when the big-endian u32 of bytes 4 to 7, modulo 100, is below `chance`; the line is entry (u32 of bytes 0 to 3) modulo its count. No authority RNG draw and no command id enter it, so reload, replay and an elapsed catch-up tell the same line.
- **Line.** A `lines` set adds `{key}`; an `emotes` set adds the [NPC emote line](#npc-emotes-g9) `{key: "emote.performed", bindings: {emote}, participants: {actor}}`. The lines join the command's narration after its own, read from the state after the advance.
- **Checks.** `ambient` without `emote@1` is UNDECLARED_CAPABILITY at the holder's `ambient`; `every` below 1 and `chance` outside 1 to 100 are SCHEMA_VIOLATION at the field; an NPC set with both or neither of `lines` and `emotes` is SCHEMA_VIOLATION at the set; `emotes` on a room or item set is UNKNOWN_FIELD; an unknown line is UNRESOLVED_REFERENCE at it, and so is an unknown emote.
- **Opt-in.** `ambient` is optional; a cartridge without it keeps its bytes, hash, narration and GameView.
- **Known limits.** Only authored entities tell lines; a spawned population member has none. An NPC carried inside a container is not directly in the room and stays silent. The `living` filter is unpinned: the sampler goblin has no hp, so `living` always holds for it and no test kills dropping the filter.
- **Sampler.** `cartridges/ambient_emote_sampler`: the cave (entry) drips every 600; its lantern gutters every 900 at chance 50; its goblin glances every 300 while `afraid` (shout "begone") and scratches every 1200 otherwise; the passage south is empty and hears nothing.
- **Composition record.** Consumer: the proposal, after an advance. Reads: the clock before and after, the reader's room, `ambient`, NPC life, `visible`, the policy reader. Writes, events, jobs, delta ops, RNG draws, save rows and GameView fields: none. Reused: `emote@1` and its emote table, `emote.performed`, `engineLine`, `holds`, `visible`, `living`, SHA-256. New: the `ambient` declaration on rooms, NPCs and items.

## NPC-vs-NPC damage, allies and kill credit (toolbox row 6b)

[Toolbox row 6b](../MECHANICS-TOOLBOX.md#ranked-toolbox); the PM brief is in Beads `loka-kgd.68` (2026-10-10). It amends the [combat round](#combat1--first-live-encounter-m6-a) and the [C4 pack round](#c4-hound-response-pack-assistance-and-flight-selected-contract) for opted-in cartridges only.

- **Who is an ally.** An authored NPC listed in `world.combat.allies` ([cartridge](cartridge.md)). The relation is static: no save row, no delta op and no encounter field records it; the round derives it from the list and presence. Allies stay out of the roster (`active_ids`), so they are never the primary, never [target choice](#target-choice-in-the-same-room-toolbox-row-6a) and never re-point the round job.
- **Never a target.** Attack on an ally is refused `invalid_target`, and the GameView offers no Attack on it, in or out of a fight.
- **Reactions.** An ally's blow emits `attack_result` with the ally as `attacker_id`; a reaction meant only for one NPC's blows names it with the [`attacker` filter](#attacker-filter-loka-kgd79); no filter names the player's own blows, so a rule on `attack_result` without one fires on the player's, the guard's and the foe's alike.
- **The ally's turn.** Each round (ordinary or pack), after the player's and the opponent's turns, the first listed ally living in the encounter room strikes the player's target (the primary, or the first roster member still here when the primary is gone), with its own `attack` profile and NPC attribute bonuses. One ally per round keeps the round inside its eight-draw budget (player 2, opponent 4 with dodge and block, ally 2); a round whose rejected draws leave the ally fewer than two skips its turn. Limit: an ally that starts with exactly two draws left can still exhaust the budget when its hit draw is rejected (about 2e-8 per draw); the round then faults `rng_budget_exhausted` atomically, and identically on replay. The ally still strikes when the player's blow has just killed the opponent whose turn came next. The target's dodge, block and the sleep multiplier apply only to blows on the player. The receipt narrates `ally_hit` or `ally_miss`.
- **Party credit.** An NPC's death in the player's encounter, by the player's blow or an ally's, is credited to the player: `entity_died` carries `killer_id` (the body or the ally) and `credited_character_id` (the encounter's character), so `world.death_credit` facts and `levelling.kills` experience follow (`kernel/ts/src/mechanics/combat/credit.ts` accepts a listed ally as the killer). The victim is the encounter's primary (`npc_id`) or any member of the round's starting pack roster, and the round's own encounter write in the fatal blow's writer group proves the occurrence: the `encounter.close` when the fight ends, the `encounter.advance` when a pack fights on (Beads `loka-lpq6`). So every pack member the player or the ally kills pays, and a round in which each kills one goblin credits both in one levelling write. A pack still closes on a kill only when its roster row (pruned at round end) holds one member (`lastOpponent` in `kernel/ts/src/mechanics/combat/shared.ts`, which a fatal status tick and a spell's `damage` also read).
- **Writer groups.** A round's status writer group (`statusGroup`, `kernel/ts/src/mechanics/status/job.ts`) now holds every roster member, not just the primary, as the player's or the ally's blow lands on another member when the primary is gone; a status tick on that member due in the same advance then composes in sequence. A round whose body, members and bleed pair already hold different groups merges them into the lowest (loka-x2gv).
- **Known limits.** Foes strike only the player: an ally takes no combat damage, so it never dies in a round (a status can still kill it; a fallen ally stays in the room and no longer strikes). A second listed ally waits. Listed allies follow no one; the [group primitive](#group-primitive-toolbox-row-g8) (row G8) adds dynamic members who follow and count as allies beside this list, and hirelings (row 22) build on it.
- **Opt-in.** `allies` is optional. A cartridge without it keeps its bytes, hash, receipts and GameView; Chapter 1 declares none.
- **Traps.** None applies: no environment, NPC need, rumour, prose, variety draw, drain, memory, consequence, free text, ecology, status row or colour cue is involved; ally narration is text.
- **Sampler.** `cartridges/targets_sampler`'s yard, south of the hall: a guard ally (a sure hit for 1) and a goblin raider (3 HP, a sure hit for 1). Attacking the raider, in the first round the player's blow leaves it at 1 HP and the guard's kills it; `raider_slain` (a `death_credit` fact) becomes true for the player.
- **Composition record.** Consumer: the combat and pack rounds, Attack admission, the GameView and death credit. Reads: `world.combat.allies`, the ally's presence and HP, the encounter row. Writes: the target's `resource.adjust` and the existing death sequence; events, jobs, delta ops and save rows: none new. Reused: `attack`, the round order, `deathSequence`, `deathCredit`, `statusGroup`, `attackRefused`. New: `CombatSettings.allies` and its narration keys, the `ally`/`allyOf` predicates (`kernel/ts/src/mechanics/combat/shared.ts`).

## Held tools

One rule says when the actor holds a tool, for [G4 use tools](#use-x-on-y-toolbox-row-g4) and [harvest tool gates](#tool-gated-harvest-toolbox-row-19) alike (PM decision, Beads `loka-kgd.84`, 2026-10-10): the item is carried directly in the body, worn or wielded (itself in one of the body's equipment@1 slot holders), or in an open container, at any depth of open containers, that the body carries. An item on the floor, in a closed or locked container, inside a worn container, or held by someone else is not held. The worn-container exclusion keeps step and the GameView in agreement: a worn entry lists no contents, so a tool there could never be offered (PM decision, Beads `loka-kgd.84`, 2026-10-10). `toolHeld` (`kernel/ts/src/mechanics/lookups.ts`) is the one walk; it faults as `reach` does (`containment_cycle`, `budget_exceeded`, one query step per link). It is wider than `reach`'s held mode, which Read keeps (a worn item does not count there).

## Use X on Y (toolbox row G4)

[Toolbox row G4](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#use-declarations) govern it; the PM brief is in Beads `loka-kgd.76` (2026-10-10). Engine half; the Book input is Beads `loka-kgd.77`.

- **A scripted action variant, not a new verb.** A use scripted action is a [scripted action](#scripted_action1-mechanicsscripted_actionrulets49) whose target is `{kind: "use", tool}` instead of a detail, performed with the existing `perform {action, target_id, item_id}`: `item_id` is the tool, `target_id` the thing it is used on. One authored rule covers every pair with the right properties: the tool must have the `UseTool`'s `tag` (row G1) and hold some of its `liquid` (liquid@1, quantity above 0); the target is whatever the scripted action's `policy` admits with that item as its target, through `has_tag` and `status_active` (`subject: "target"`). No item or target id appears in the scripted action. _Why not a new command:_ admission (policy, cooldown, costs), the check, the outcome's `steps`, narration and `action_completed` are the scripted action's already; a `use_on` verb would duplicate them.
- **Admission.** One read-only refusal (`useRefused`, `kernel/ts/src/mechanics/scripted_action/shared.ts`) is shared by the rule, step's admission (`refusal` in `kernel/ts/src/commands/actions.ts`) and the GameView: `invalid_target` unless both ids name distinct items; `not_present` unless the tool is [held](#held-tools) (`toolHeld`, `kernel/ts/src/mechanics/lookups.ts`) and the target on the room's floor or directly in the body: the offer's target scopes `room_contents` and `inventory`, which `useRefused` enforces since a perform's admission never runs `accepts`, so an item in an open crate is refused; `invalid_target` when the tool lacks the tag or liquid; a reach fault on the tool (`budget_exceeded`, `containment_cycle`) is returned as that code, which step's admission runs first and returns as a plain rejection (the rule's fault branch is not reached through step). Then the policy with the target (`invalid_state`), then cooldown and costs as for any scripted action. A detail scripted action refuses an `item_id` (`invalid_target`).
- **Effects.** The outcome's `steps` run on the target as subject: `fact.assign` of an entity fact ([row W2](#entity-and-pair-facts-toolbox-row-w2)) lands on it, `event.emit` and `action_completed` name it. The new step `status.cure {status}`, allowed only on a use scripted action (a detail holds no status), ends that status when active on the target, as a cure does (`cureOps`, `kernel/ts/src/mechanics/status/shared.ts`; no event, row G3); a repeated cure of one status in one outcome's `steps` ends it once. Cold reopen re-decides it like any cure ([status recovery](save.md#status-recovery)). _Known limits:_ the use consumes no liquid (deferred to Beads `loka-kgd.78`); an opposed check must name an `npc`, as there is no detail rating; targets are items only: a barrier has no EntityId (row G3), so it cannot be a use target, and row W22 burns items and breaks barriers by reaction (PM decision in Beads `loka-kgd.76`); a scene cannot start on a use scripted action.
- **Offer.** The GameView lists each use scripted action on the held tool's inventory or worn entry, once per item it is admitted on (`useActions`, `kernel/ts/src/view/use.ts`), by the same refusal and policy step runs: `target_ids: [target, tool]`, which fill `perform`'s `target_id` then `item_id` ([invocation](protocol.md)), and the target spec `{kind: "entity", scopes: ["room_contents", "inventory"]}` describes `target_id`. A pair the refusal or policy rules out is not listed; one blocked by cooldown or costs is listed unavailable with that code, the code step returns. Only scripted actions the held tool fits walk the world's items; the walk counts one query step per entity, as Put's pairs do, and exhaustion replaces the scripted action's offers with one unavailable `budget_exceeded` entry. _Known limit:_ in a large Realm the use offers' own [count](protocol.md#budgets) runs out and they degrade, no other offer with them; the result is deterministic, as a complete walk costs the same steps in any order and an exhausted one collapses to that single entry, so one state gives one set of pairs. `gameview_agrees_with_admission` finds a use perform's entry by that pair on the tool (`kernel/ts/src/view/invariants_view.ts`).
- **Opt-in.** A use target (and so a `status.cure` step) is optional. Cartridges without them keep their bytes, hash and GameView.
- **Book.** The held tool's page shows one card per pair listed available, "<label> <target short>" (e.g. "Quench a cart"): [Item details](book-ui.md#item-details-and-takedrop).
- **Traps.** None applies: no free text, no new state, no ecology; a cure ends a status row like Eat's.
- **Sampler.** `cartridges/use_sampler`: in the yard a bucket (`liquid_holding`, 4 water), an oilcan (`liquid_holding`, 2 oil), a wooden `burnable` cart, an iron `metal` winch and a torch; dropping the torch sets the cart `burning` (a reaction). `quench` (tool `liquid_holding` with water; policy `status_active burning` on the target) puts the cart out; `oil` (tool with oil; policy `has_tag metal` on the target) sets the winch's entity fact `oiled`. The oilcan on the cart, the bucket on the winch, a dropped bucket and the bucket on itself are refused (`kernel/ts/test/use.test.ts`). Row W22's "poured water cures a burning thing" is the `quench` scripted action as content.
- **Composition record.** Consumer: scripted_action@1 and the GameView; row W22 next. Reads: containment, slot holders and reach, item tags, liquid rows, status rows, the scripted action policy with the target. Writes: the scripted action's existing ops and `status.transition` (inactive) through `cureOps`; events: the scripted action's existing ones; jobs and save rows: none new. Reused: scripted action admission, check, steps and narration; G1 `has_tag` and W6 `status_active` on the target; W2 entity facts; the [held-tool](#held-tools) walk `toolHeld` (row 19a; `reach` before it); `cureOps`; `putPairs`' bounded pair walk shape. New: `ScriptedTarget` kind `use` and `UseTool`, the `status.cure` step, `perform.item_id`, `useRefused`, `fits` and `useActions`, listed on inventory and (row 19a) worn entries; the Elixir step reference fields moved to `Loka.Content.LeafRefs.steps/0`; no foundation change.

## Tool-gated harvest (toolbox row 19)

[Toolbox row 19](../MECHANICS-TOOLBOX.md#ranked-toolbox) (C3-M01); [declarations](cartridge.md#harvest-tool-declarations) govern it; the PM brief is in Beads `loka-kgd.84` (2026-10-10). It amends [B5 Harvest](#s9-infirmary-herbs-b5-selected-contract) for opted-in details only.

- **Gate.** A harvest detail may declare `tool: {tag}`. Harvest of it, ordinary or careful, is refused `invalid_state` unless the actor [holds](#held-tools) an item whose definition declares that [G1 tag](#property-tags-and-the-policy-leaf-set-toolbox-row-g1) (`toolHeld`, as G4's tool); the same item on the floor does not count. The check runs after presence and before the careful skill and the stock selection, inside `harvest` (`kernel/ts/src/mechanics/containment/harvest.ts`), which the rule and the GameView's Harvest offer both call, so a refused seam is listed unavailable with the code step returns. _Known limit:_ the GameView shares one `query_steps` budget across its offers, so in a large Realm the offer can show `budget_exceeded` while step, with a fresh budget, accepts (as G4's offers do). Carried items are found by a walk over every entity in EntityId order, one query step per entity, stopping at the first held match, so one state always costs the same steps; a reach fault (`budget_exceeded`, `containment_cycle`) faults the command, as Harvest's other queries do. The tool is not consumed or moved.
- **Why not content.** No step of a scripted action or reaction transfers an item, so a G4 use scripted action cannot yield ore; a Harvest action's policy is shared by every harvest detail it is offered on (`noticeOffer`, `kernel/ts/src/view/action_lists.ts`), and no leaf reads a carried item's tags (`has_tag`'s target is false on a detail; `wearing` reads slot holders only).
- **Depletion.** Unchanged B5: the stock is the detail's authored items still directly in its room; each Harvest moves one (careful: `count`) to the body, and an empty seam refuses `not_found`.
- **Regrowth.** [Replenish](#replenish-toolbox-row-19b) moves conserved stock back into a seam on a schedule; nothing mints an item.
- **Opt-in.** `tool` is optional. Cartridges without it keep their bytes, hash and GameView.
- **Book.** No new element: the Harvest card shows the seam's existing offer, unavailable without the tool. Proposed text for the designer: the unavailable reason reads "You need a <tag> tool." (Wording proposed; designer to approve.)
- **Traps.** None applies: no new state, no free text, no ecology.
- **Sampler.** `cartridges/harvest_sampler`: in the mine an ore seam holds two lumps of ore and declares `tool: {tag: sharp}`; a pickaxe (`metal`, `sharp`, wieldable), a stick (`wooden`) and an open sack lie on the floor. With empty hands or the stick held the seam refuses and keeps its ore; with the pickaxe held it yields one lump per Harvest, then refuses `not_found` (`kernel/ts/test/harvest_tool.test.ts`); the wielded pickaxe and one in a carried open sack mine too, and the same two whittle the stick through the G4 scripted action `whittle` (tool `{tag: sharp}`); in the worn (`waist`) sack the pickaxe is not held: both are refused, and `gameview_agrees_with_admission` holds. With the `mining` skill learned, careful harvest (`mine_carefully`, two lumps) is refused without the pickaxe, with the code its offer shows, and accepted with it. `sharp` is an existing tag, so a knife would mine too; a dedicated mining tag is one `Tag` enum entry when content needs it.
- **Composition record.** Consumer: B5 Harvest and its GameView offer. Reads: item definitions' tags, slot holders, containment and reach. Writes, events, jobs and save rows: none new (B5's transfers and `item_acquired`). Reused: B5 Harvest and stock selection, G1 tags and their tag@1 ownership, G4's `fits` and the [held-tool](#held-tools) walk `toolHeld` (shared with G4, whose tool check moved from `reach` to it). New: `harvest.tool` and its tag@1 ownership in the compiler and the kernel; no foundation change.

## Fear and morale for NPCs (toolbox row W21)

[Toolbox row W21](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations) govern it; the PM brief is in Beads `loka-kgd.74` (2026-10-10). It amends the [C4 flight rule](#c4-hound-response-pack-assistance-and-flight-selected-contract) for opted-in cartridges only.

- **Fear.** A status declaring `fear: true` is a fear status; it is a [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) status in every other way (holders, `immune`, duration, refresh, expiry, death clearing). It may omit `per_tick`, so it need not tick.
- **Reader.** Immediately before its selected opponent opportunity, a pack member holding an active fear status attempts C4 flight as a member below `flight_below_percent` does, whatever its hp (`afraid` in `kernel/ts/src/mechanics/combat/behavior.ts`, called by `maybeFlight` in `round_flow.ts`): the same legal exits, area, order, budgets and writes, no RNG. With no legal exit it attacks, as C4 says. The reader reads the round's prefix state, so a fear status applied or ended earlier in the same advance counts. Only the selected member acts each round, so two feared goblins leave on their own turns, over two rounds; then the pack withdraws.
- **Known limits.** Fear only moves a pack member in a fight: an authored NPC, a member outside its area, a member out of combat and the player's body hold it with no effect. While it lasts, a frightened member flees on each of its turns in any fight, back toward the room it came from too, so a chased pack keeps running until the status ends. _Surrender is deferred_ (Beads `loka-kgd.80`): no outcome exists for an NPC that yields (an encounter that closes without death, its credit and its narration).
- **Appliers.** Any `status.apply` that reaches the member. A shout is content: a `spoken` reaction's status lands on each hearer ([row G9](#social-verbs-say-whisper-and-shout-toolbox-row-g9-engine-half)), spawned pack members included, within the shout's one-exit range. A leader's death uses the one engine addition, a `status.apply` step's `co_present: true`: the status lands on every living NPC in the event's room (its `room_id`, else the room directly holding the event's subject; a carried or unplaced subject gives no room and no holder), in EntityId order, never on the player's body; the dead victim is no longer living. With `tag` ([row W22](#fire-toolbox-row-w22)) it lands instead on every item so tagged lying directly in that room. So `{on: {event: entity_died, victim: chief}, steps: [{op: status.apply, status: afraid, co_present: true}]}` frightens the pack around the fallen chief. Each holder is handled as a single step's holder: once per rule, `immune` holds, and its writes join the writer group its status rows already hold in the advance (`statusStep` in `kernel/ts/src/mechanics/reaction.ts`), so the chief falling in the wait that ends the pack's fear commits as two waits would. An ally opts out by declaring the status in its `immune` list; nothing else exempts an NPC.
- **Opt-in.** `fear` and `co_present` are optional. Chapter 1 declares no status, so its bytes, hash and receipts are unchanged.
- **Book.** No new element: the pack's `enemy_fled` line narrates the flight in words ([trap 12](../MECHANICS-TOOLBOX.md#traps)); an NPC's status adds no line unless it declares an observed line (row G3).
- **Traps.** Trap 3 holds: a shout frightens only the NPCs it reaches. Trap 11 holds: the fear row has a duration. Trap 12 holds as above.
- **Sampler.** `cartridges/fear_sampler`: hall, den and burrow in a row west to east; two goblins of one pack plan (6 HP, a sure hit for 1, area den and burrow) in the den; the player (10 HP) always hits for 2. Shouting "begone" in the den frightens both (`afraid`, 600 s); attacking the first, round 1 leaves it at 4 HP and it flees east, round 2 the second flees east before the player's turn, and the encounter closes with the player at 10 HP. Without the shout both stay and strike: the player at 8 HP, the first goblin at 2. The den also holds the goblin chief (2 HP, so the player's first blow fells it) and a guard immune to `afraid`; reaction `leader_fell` frightens the den when the chief dies, after which the same fight on the first goblin plays as the shout's, while the guard and the player take nothing (`kernel/ts/test/fear.test.ts`).
- **Composition record.** Consumer: the C4 pack round. Reads: the member's status rows and the status declarations (`activeStatuses`). Writes, events, jobs and save rows: none new (C4 flight's `entity.transfer` and `population.slot`). Reused: C4 flight and its exit walk, row G3 holders, `immune`, the status row and the per-holder writer-group join, row G9's `spoken` subject and its `npcsIn`, `entity_died`'s `victim` filter. New: `StatusDefinition.fear`, the `afraid` predicate, the `status.apply` step's `co_present` and its checks (never with `item` or `npc`: SCHEMA_VIOLATION at that field); no foundation change.

## Status readers (toolbox rows SR1, SR2 and SR3)

[Toolbox rows SR1 to SR3](../MECHANICS-TOOLBOX.md#ranked-toolbox) (Beads `loka-kgd.86` to `.88`, "Status reader 1/2/3"); [declarations](cartridge.md#status-declarations) govern them; the gaps are section O of the [status effects survey](https://github.com/lorecrafting/lokacore/blob/95e160a490a02010096438f3d234ada4c9b4cc23/docs/reviews/2026-10-10-status-effects-survey.md). Three small [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) pieces that make status pairs content: a status is a node, a reaction on its landing with a condition on another status is an edge, and a reaction cure is an overcoming edge. No pair table, intensity counter or damage formula: amplification is a second, stronger status.

- **Reader 1: whose status.** `status_active` takes `subject: "target" | "self" | "subject"` (`statusActive` in `kernel/ts/src/mechanics/policy.ts`). `target` is unchanged (the action's target, an entity's own variant). `self` is the actor's body, in any policy: a spell, scripted action, dialogue choice or reaction can gate on the actor's own status. `subject`, in a reaction's `when`, is the event's subject from the [reaction@1 table](#reaction1-kerneltssrcmechanicsreactionts), the holder a plain `status.apply` lands on (`sequence` passes it as `ctx.subject`); anywhere else it reads false. The reaction's `target` stays unset, so `has_tag`, `fact_compare` and `target_present` with a target keep their meaning in a `when`.
- **Reader 2: `status_applied {body_id, status}`.** A reaction's `status.apply` that starts a status (over no row or an inactive one) emits it once per holder, in step order, while a reaction listens for it (opt-in below); a refresh while active, an immune holder or a refused holder emits nothing, a permanent status's first application does. Owned by status@1; reaction@1 composes it (`COMPOSES` in `kernel/ts/src/runtime/decision.ts`). Its subject is `body_id`, with the optional `status` filter. A status is applied by a reaction step or, since [row 29b](#spell-effects-toolbox-row-29b), a spell's `status.apply`; Eat, Drink and the G4 use scripted action only cure. The emission sits in `statusStep` (`kernel/ts/src/mechanics/status/shared.ts`), not in `applyStatus`, and both appliers go through it.
- **Reader 3: `status.cure` in a reaction.** `{op: "status.cure", status}` ends that status when active on the event's subject, as a cure does (settling a derived hp maximum first, row 2c; no event, no line). It names no holder. A cure and a `status.apply` share the rule's once-per-holder-and-status set: the first of the two on one pair in a rule wins, so a rule never writes one row twice. The cure reads the proposal so far, so it ends a status an earlier delivery of the same advance applied.
- **Writer groups.** A reaction's cure joins the writer group its holder's status rows already hold in the advance, as `status.apply` does ([row W21](#fear-and-morale-for-npcs-toolbox-row-w21)'s `co_present` join; `statusStep` in `kernel/ts/src/mechanics/reaction.ts`), so "shocked lands, then a second rule cures it" composes in order in one command.
- **Loops.** A rule re-applying the status that triggered it only refreshes it, so no second `status_applied` and the delivery quiesces. Two rules that cure and re-apply each other land a new status per level; the existing `reaction_depth` budget (32, `react` in `kernel/ts/src/runtime/proposal.ts`) cuts the chain and the whole command faults `budget_exceeded`, committing nothing, as any reaction cycle does (`kernel/ts/test/elements.test.ts`). _Known limit:_ such content makes the triggering action unusable; the loader does not detect the cycle.
- **Opt-in.** Each piece is optional. The event is emitted only while some reaction of the cartridge triggers on `status_applied` (`landing` in `kernel/ts/src/mechanics/status/shared.ts`, as row W25's `clock_hour`), so cartridges without such a trigger keep their bytes, hash and receipts.
- **Book.** No new element: a cure says nothing and an NPC's status adds only its opt-in observed line (row G3); the player's own applied line is row 1's.
- **Traps.** Trap 11 holds: every status still has a duration. No procedural table (trap 4): each edge is an authored rule.
- **Sampler.** `cartridges/elements_sampler`: a stone golem (20 HP) in a yard with a bucket, a charged jar and a lit torch; dropping each applies `wet`, `shocked` (hp −1 every 60 s for 120 s) or `warm` to the golem. Rule `shock_on_wet` (`on status_applied shocked`, `when status_active subject wet`) applies `stunned` (hp −3 every 60 s) and cures `shocked` and `wet`: bucket then jar leaves only `stunned`, the golem at 17 HP 60 s later, against 19 on a dry golem. Rule `warmth_dries` (`on status_applied warm`) cures `wet`, so bucket, torch, jar only shocks it (`kernel/ts/test/elements.test.ts`).
- **Composition record.** Consumer: reactions (the sampler's elemental edges), spells and scripted actions through `self` next (row 29b). Reads: status rows, the reaction subject table. Writes: `status.transition` through row 1's `applyStatus` and `expire`; events: `status_applied`; jobs and save rows: none new. Reused: the reaction subject table and `status` filter, `statusStep`'s holder loop, once-set and writer-group join, `expire`, the reaction budgets. New: two `subject` values and `ctx.subject`, one event kind and trigger, the reaction step `status.cure`, reaction@1 composing status@1; no foundation change.

## Spell cast admission (toolbox row 29a)

[Toolbox row 29a](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#spell-declarations) govern it; the PM brief is in Beads `loka-kgd.81` (2026-10-10). Engine half of admission; effects are row 29b; the Book input is Beads `loka-kgd.82`.

- **A spell is a scripted action cast by its word.** A spell is a [scripted action](#scripted_action1-mechanicsscripted_actionrulets49) whose target is `{kind: "spell", word}` (`word` a `SpokenKeyword`, 1 to 32 lowercase letters, unique among the cartridge's spells). It is never offered or performed by its key: the ActionSet leaves it out, and `perform` of its key is `not_found` like a key no scripted action has. The one way in is the engine verb `cast {word}` (scripted_action@1, target none, input `word`, like [say](#social-verbs-say-whisper-and-shout-toolbox-row-g9-engine-half)), offered only in a cartridge that declares a spell. The typed word is case-folded (`folded`, `kernel/ts/src/mechanics/speech/shared.ts`) and names the spell (`spellOf`, `kernel/ts/src/mechanics/scripted_action/shared.ts`); its subject is the caster's body. _Why a new verb and a scripted action variant, not a scripted action per key:_ a keyed scripted action is listed in the GameView, shown unavailable while its policy fails, which would print every secret word; a word typed into one verb lists none. The scripted action already owns policy, costs, cooldown, check, steps, narration and `action_completed`, so the spell reuses them all (the same `decide` runs for perform and cast).
- **Admission.** Step's admission (`refusal`, `kernel/ts/src/commands/actions.ts`) runs `castAdmission`: an unknown word and a spell whose policy fails are refused alike, `invalid_state`, so a refusal never tells which words are spells. Then the scripted action's own admission: cooldown, then costs (`insufficient_resource`, nothing changes). The requirements are content: a learned gate is a `fact_compare` on a fact a quest's reaction, a teacher's dialogue or a read topic (`readable` with `topic`) sets; a minimum level is the new leaf `level_compare {at_least}` (attribute@1; the actor's [level](#experience-and-levelling-toolbox-row-4), 1 in a cartridge without `world.levelling`); attributes are `stat_compare`; mana is a `ActionCost` on a mana pool; reagents are a `ActionCost` on a reagent pool (a counted resource the content fills, here by a scripted action step). _Known limit:_ reagents are pools, not items: moving an item to the consumed holder is a food@1-only foundation precondition (`edible` or `bandage`), so item reagents need a foundation change (Beads `loka-kgd.83`). PM ruling (2026-10-10): pools are accepted for row 29a; item reagents wait for `loka-kgd.83`. A reagent pool is a body resource, so the GameView shows it as a vital meter (`ash` at 0 reads band `dying`). A held focus that is not consumed is `has_item` in the policy. A fight's action restriction keeps `cast` ([row 29b](#spell-effects-toolbox-row-29b)), with flee, stand, look, scan, bandage and attack. A spell may be aimed (`target.aimed {scopes}`, loka-x6t.109): it is cast as `cast {word, target_id}` at one entity in those scopes of the caster's room or body (`invalid_target` otherwise, after the word's own `invalid_state`), its policy is read with that target, and it is offered on each admitted target's GameView entry as `{action_key: <scripted key>, command: 'cast', target_ids: [target]}`; its bare word in `spell_words` is always unavailable (below); an unaimed spell keeps the untargeted cast and refuses a `target_id`. The invocation fills `word` from the scripted action and `target_id` from `target_ids`.
- **Effects.** The outcome's `steps` are a scripted action's (`event.emit`, `fact.assign`, `resource.adjust`) plus the spell-only steps of [row 29b](#spell-effects-toolbox-row-29b). This sampler's light is a narration line and a `light_cast` event.
- **Learned (word bar S2, Beads `loka-1lpq`).** A spell target names a required `learned`: a bool fact of this cartridge, player scope (the row 27 `identified` pattern). `spellOf` (`kernel/ts/src/mechanics/scripted_action/shared.ts`) finds a spell only while that fact reads true for the actor, so an unlearned word is refused exactly as an unknown one (`invalid_state`) before cost or cooldown. The sampler's `lux_known` defaults true; `ward_taught` and `noctis_known` are the learned facts.
- **GameView `spell_words`.** One `{word, available, reason?, aimed?}` per spell the viewing actor has learned, in scripted action key order, absent when none (`kernel/ts/src/view/spells.ts`). Availability is cast's own admission (step's refusal, then cooldown and costs), so every available entry casts and an unavailable one carries the refusal code. An aimed spell's bare word never casts, so its entry is always unavailable (`invalid_target` when nothing else refuses it) and carries `aimed: {action_key, label}`, which names its offers on its targets' entries (loka-v1wne.3). An entry refused `cooldown` also carries the cooldown's `ends_at` and `duration` ([protocol](protocol.md); loka-x6t.135). When a learned spell's policy fails and its scripted action declares `reason` (a text key), the entry's reason also carries `message: {key: reason}`; an offered ActionSet scripted action's unavailable reason does the same (a use-target scripted action is hidden while its policy fails, so its reason is not shown). The command refusal stays `invalid_state` (GameError carries a code only); a spell word and the cast command read one admission result (`refusalReason` in `kernel/ts/src/commands/actions.ts`), so they cannot disagree; an offered action's reason comes from the same policy check in `kernel/ts/src/view/action_lists.ts`. A spell refused `insufficient_resource` for its costs carries `message` `resource.short` like an offered action ([protocol](protocol.md), `unpaid` in `kernel/ts/src/mechanics/resource.ts`; pass-2 R1). An unlearned, busy or otherwise refused spell carries no message. An unlearned spell is never projected; another actor's learned facts are not read.
- **Opt-in.** A spell target and a `level_compare` leaf are optional; a shared spell word is DUPLICATE_DEFINITION at each spell's `target.word`; an opposed check on a spell must name an `npc` (no detail rating). Cartridges without spells keep their bytes, hash and GameView (no `cast` verb).
- **Book.** Not built: the Book has no word entry for cast yet (Beads `loka-kgd.82`, word bar S3 `loka-a9pn`). Proposed text for word bar S3: a spell chip per `spell_words` entry, an unavailable one greyed with its reason; no chip for an unlearned spell. (Proposed; designer to approve.) Proposed text for the designer: a "Cast" control opens a one-word field, as Say does; a refusal reads "Nothing happens." whatever the cause, except "Not enough <pool>." for a cost. (Wording proposed; designer to approve.)
- **Traps.** Trap 9 (free text): the word reaches no event or narration; only an authored spell's narration is shown. No new state, job or save row.
- **Sampler.** `cartridges/spells_sampler`: in the tower, gather ash at the hearth (`ash` +1); `lux` costs 2 mana and 1 ash; `ward` needs `ward_taught` (the apprentice quest's reward, with 20 experience: level 2), `level_compare 2` and `stat_compare wis 11` (one raise); `noctis` needs `noctis_known`, the topic of the grimoire. `xyzzy` and unread `noctis` are both `invalid_state` (`kernel/ts/test/spells.test.ts`).
- **Composition record.** Consumer: scripted_action@1 (perform and cast) and the GameView's engine verbs and `spell_words`. Reads: the spell's `learned` fact, the scripted action policy (facts, levelling row, attributes), resource pools, cooldown rows. Writes: the scripted action's existing ops; events: the scripted action's existing ones; jobs and save rows: none new. Reused: scripted action admission, costs, check, steps and narration; speech's `folded`; quest reactions, `experience.grant`, readable topics, `stat_compare`, `DUPLICATE_DEFINITION`. New: `ScriptedTarget` kind `spell`, the `cast` command, the `level_compare` leaf, `spellOf` and `castAdmission`; word bar S2 adds the spell's `learned` ref and the GameView's `spell_words` (`wordViews`), reusing `admission` and `refusal`; no foundation change.

## Command blocks and resistances on a status (toolbox rows SR4 and SR5)

[Toolbox rows SR4 and SR5](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations) govern them; the PM brief is in Beads `loka-kgd.89` and `loka-kgd.90` (2026-10-10), from the [status survey](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/reviews/2026-10-10-status-effects-survey.md) (rows G, H, J). Two more readers of a [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) status row; the row itself is unchanged.

- **Blocks and allows (SR4).** A status may declare `blocks` and `allows`, each a list of Command types (`CommandPayload` `type`). While statuses are active on the actor's body, it may not issue a type any of them blocks, and where any declares `allows`, only a type every such list names (several `allows` lists intersect). A modal answer (dialogue's `choose` and `close_choice`, a scene's `continue`) and `wait` are always admitted, so no status traps the player in a conversation or scene, or stops time in a cartridge where only `wait` moves it. A permanent status that bars its own cure (`blocks: [eat]` with an edible cure) is the author's to avoid. Silence is `blocks: [say, shout, whisper, cast]`; stun, paralysis and sleep `allows: [look]`; entangle `blocks: [move, flee]`; berserk `allows: [attack, flee]`; fear on the player `blocks: [attack]`.
- **Where.** One filter at the end of the actor's action set (`resolved` in `kernel/ts/src/commands/actions.ts`, beside the fight restriction, through `permits` in `kernel/ts/src/mechanics/status/permits.ts`, which adds the modal and `wait` exemption to `statusAllows` in `kernel/ts/src/mechanics/status/shared.ts`), so the GameView, invocation and step read the same set: a barred verb is not listed and a barred exit is listed unavailable with the step's code (`gameview_agrees_with_admission` is checked for a hushed `say` under an alias, `kernel/ts/test/status_readers.test.ts`). The type is what is barred, whatever the action's key: a cartridge action keyed `chant` whose command is `say` is withheld with `say`.
- **Refusal.** Step refuses a barred command `invalid_state` when the set before the filter offers its type, as the fight restriction does (the action exists; the actor's state forbids it now); a type the set never offers stays `unsupported_capability`, and a `perform` of a key no scripted action has stays `not_found`. A barred exit shows `invalid_state` as its reason. An invocation of a barred key is `unsupported_capability`, as for any key not in the set.
- **Engine verbs of other systems.** A [spell](#spell-cast-admission-toolbox-row-29a) is `cast`; a keyed scripted action and a [use pair](#use-x-on-y-toolbox-row-g4) are both `perform`, so blocking `perform` bars every scripted action; speech is `say`, `whisper` and `shout`; dialogue opens with `talk`. Flee picks its exit from the set before the fight restriction, so a block on `move` does not stop flight: content blocks `flee` too (entangle above). A fight's own restriction still applies, so a berserk player outside a target-choice fight keeps only `flee`.
- **Resistances (SR5).** A status may declare `resistances` (G2's `Resistances`: `DamageKind` and `Tag` entries, -100..100). An attack on a body holding it (the player's body or an NPC, in [`dealt`](#damage-kinds-resistances-and-critical-hits-toolbox-row-g2)), or a [row 29b](#spell-effects-toolbox-row-29b) spell's damage on an NPC holding it, adds (`resisted`, `kernel/ts/src/mechanics/combat/shared.ts`) each active status's entries for its kind and materials to the NPC definition's, then clamps the one sum to -100..100. _Why sum, not max:_ a vulnerability must cancel a resistance (an NPC resisting fire 50 while `wet` at fire -100 takes 150%); max would keep the 50 and lose it, and the sum is G2's existing rule. Two shields stack up to immunity at the clamp.
- **Combat turns (Beads `loka-kgd.98`).** Each combat blow reads the same rule as an `attack` (`statusAllows`, without the modal exemption): a body whose active statuses bar `attack` takes no blow that turn, the player's round blow, an NPC's, and the player's ally's alike, in a lone or a pack fight (one guard in `attack`, `kernel/ts/src/mechanics/combat/round_attack.ts`). A status-skipped blow writes nothing and emits no event; it tells one round line, the barring status's optional `narration.skipped` or else the engine key `combat.skipped` with `bindings.status` set to the status's label, and an `actor` participant only for an NPC or ally (Beads `loka-x6t.30`; an ally skipped by the pack budget tells nothing). Statuses have no levels: a lighter and a heavier stun are two statuses with two labels. The fight goes on and its rounds keep their schedule. A pack member whose statuses bar `flee` does not take its C4 or [fear](#fear-and-morale-for-npcs-toolbox-row-w21) flight and then strikes as usual unless `attack` is barred too; flight (`maybeFlight`, `kernel/ts/src/mechanics/combat/round_flow.ts`) is tried before the `attack` bar, so fear with `blocks: [attack]` still flees. Stun is `allows: [look]`: the stunned body neither flees nor strikes, and a stunned player cannot `cast` either (admission, above).
- **NPC movement (Beads `loka-kgd.102`).** An NPC whose active statuses bar `move`, or whose `allows` list leaves it out, does not move (`moves`, `kernel/ts/src/mechanics/status/shared.ts`, one `statusAllows` read each mover makes; there is no single NPC move path): a schedule job runs and completes but leaves it where it is (its goal line stays unsaid), a wanderer's step, a sighted refuge, a hound's pack flight (it stays and fights) and a crow's outbound leg (the find is dropped as a fallback) do not happen, a crow's return leg is retried next interval, and a patrol Continue is refused `invalid_state`. Installed kernel 1.63.
- **Known limits.** Escorts still move a rooted NPC: the follower travels with the player's own Move, and leaving it behind would break the escort's same-room rule (M9 follow-up). An authored `narration.skipped` is one key for the player and an NPC alike. Only statuses on the actor's body bar its commands; a status on a worn item bars only that item's `remove` ([row 28](#cursed-items-and-blessing-toolbox-row-28)). Resistances apply to combat attacks and spell damage only; a status tick has no damage kind.
- **Opt-in.** Any of `blocks`, `allows` or `resistances` is optional; such a status may omit `per_tick`. Cartridges without them keep their bytes, hash and GameView.
- **Book.** No new element: the Conditions line already names the status, a barred verb is not listed and a barred exit reads unavailable with the existing `invalid_state` wording. A status-skipped blow (Beads `loka-x6t.30`) tells a Combat line; proposed default for the designer: "<Name> is too <label> to do anything." for an NPC and "You are too <label> to do anything." for the player (designer to approve).
- **Traps.** Trap 6 holds: a block is an authored, timed status, never fatigue. Trap 11 holds: no new row.
- **Sampler.** `cartridges/ward_sampler`: the shrine north of the hall applies `warded` (physical 50) and `hushed` (blocks say, shout, whisper, cast; 120 s); in the den east a troll (8 HP, physical 50 of its own, a sure physical hit for 2) is `soaked` (physical -100) by a spoken "drench" and `stunned` (allows look; 200 s) by a spoken "thunder". The player always hits for 2, physical. One round leaves the player and the troll at 8 and 7 unwarded, 9 and 7 warded, and 8 and 5 after "drench" (50 - 100 = -50: 3). Hushed, `say` and `shout` are `invalid_state` and unlisted until 120 s pass. Stunned, the troll takes no blow in the round at 150 s (10 and 7) and clubs again at 300 s (8 and 6); a player stunned when hushed ends mid-fight takes no blow at 150 s (9 and 8 warded) (`kernel/ts/test/status_readers.test.ts`; the pack cases are in `kernel/ts/test/fear.test.ts`, the stunned ally in `kernel/ts/test/targets.test.ts`).
- **Composition record.** Consumer: the actor's action set (step, GameView, invocation), combat's `dealt` and row 29b's spell damage (`resisted`), and every combat blow and pack flight (`loka-kgd.98`). Reads: the body's status rows and the status declarations (`activeStatuses`), the NPC definition's resistances. Writes, events, jobs and save rows: none new. Reused: row G3 holders and rows, G2 `Resistances` and its sum and clamp, the fight restriction's place in `resolved`, `UNKNOWN_COMMAND`. New: `StatusDefinition.blocks`, `.allows` and `.resistances`, `permits`, `statusAllows` and `statusResistance`; no foundation change.

## Perception and concealment on a status (toolbox rows SR6 and SR8)

[Toolbox rows SR6 and SR8](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations) govern them; the PM brief is in Beads `loka-kgd.91` and `loka-kgd.93` (2026-10-11), from the [status survey](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/reviews/2026-10-10-status-effects-survey.md) (rows D and E). Two more readers of a [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) status row; the row itself is unchanged. One scan serves both (`perceives` and `concealed`, `kernel/ts/src/mechanics/status/shared.ts`), and it runs only when some status of the cartridge declares `perception` or `concealment`.

- **Blind (SR6).** `perception: {sight: blind}` on the player's body makes `dark()` true in every room (`kernel/ts/src/mechanics/light/shared.ts`), whatever a held light or dark sight says: the room shows its `dark_description` where it has one, and its contents and the next rooms' contents on scan vanish as in an [unlit room](#b4-light-and-darkness-selected-contract); beyond darkness, `visible()` hides every NPC (a discovered one too) and a self-luminous detail. A room without a `dark_description` reads the engine line `place.dark` while blind (loka-x6t.36, [dark rooms](#b4-light-and-darkness-selected-contract)).
- **Dark sight (SR6).** `perception: {sight: dark_sight}` sees in an unlit room as an ancestry's `dark_sight` does (`darkSight`, `kernel/ts/src/mechanics/attribute/shared.ts`, read by `dark()` and scan). Blindness wins over it.
- **Deaf (SR6).** `perception: {hearing: deaf}`: no `sound` [cue](#sense-cues-sound-smell-and-heat-toolbox-row-g6) reaches the holder. On the player's body the GameView lists none (`cueViews`); on an NPC, `cue_perceived {sense: sound}` naming it is false (`perceived`, `kernel/ts/src/mechanics/senses.ts`). Smell and heat are unchanged.
- **Concealment (SR8).** `concealment: invisible | hidden`. On an NPC, the player does not see it: `visible()` is false for it before any other rule (so a discovered NPC's perception fact does not reveal it), so it is not listed, not a target of any verb (step refuses it as any absent target) and not shown by scan into its room (`sight`, `kernel/ts/src/mechanics/movement/rule.ts`). On the player's body, a hostile NPC does not engage it on entry (one clause in `hostileAt`'s candidate filter, `kernel/ts/src/mechanics/disposition.ts`). `invisible` yields to a `perception: {sight: see_invisible}` status on the seer (the player's body, or the NPC); `hidden` yields to nothing, unless the status declares [row 16's `pierced_by`](#sneak-and-hide-toolbox-row-16). Concealment on an item is not read: inventory stays visible.
- **Known limits.** Only entry engagement reads the player's concealment (and, since [row 16](#sneak-and-hide-toolbox-row-16), the encounter it opens ends it): an NPC already fighting the player keeps fighting, and an invisible hostile NPC still engages the player who walks in (the combat view then names it while the room lists nothing and no attack is offered; the expedition hound's `houndHere` likewise ignores concealment), and talk, trade and the other [G11](#standing-and-disposition-toolbox-rows-15-and-g11) readers do not check it. Blindness is not concealment: a blind player is still seen, and an NPC's own `blind` or `dark_sight` is not read (a blinded troll still engages). An NPC concealed mid-fight stays in the fight: the round blows go on both ways and the combat view still names it, but a new `attack` on it is refused `not_present`; flee still works. No status bars or refuses a verb by itself; content pairs `blind` with [`blocks: [read, scan]`](#command-blocks-and-resistances-on-a-status-toolbox-rows-sr4-and-sr5).
- **Opt-in.** Either field is optional; such a status may omit `per_tick`; an empty `perception` is refused (SCHEMA_VIOLATION). Cartridges without them keep their bytes, hash and GameView.
- **Book.** No new element: darkness, the Conditions line, the cue list and the room's NPC list already show every effect. The engine fallback room line for a room without a `dark_description` is `place.dark`, "It's too dark to see..." (owner wording, loka-x6t.36).
- **Traps.** Trap 6 holds: blindness is an authored, timed status. Trap 11 holds: no new row.
- **Sampler.** `cartridges/ward_sampler` with the fields swapped in by the tests (the sampler's own statuses keep SR4 and SR5). Warded blind (the shrine), the troll in the lit den is unlisted and its attack refused; blind in the chapter's marsh, neither the discovered wisp nor the glow is seen, and a lit torch leaves the well shaft dark (`kernel/ts/test/light.test.ts`); with the den unlit, a warded `dark_sight` sees it, and a hushed `blind` beside it does not. A troll `soaked` invisible by "drench" is unseen from the den and from the hall's scan, seen by a hushed `see_invisible`, and unseen again when hidden. A hostile troll engages on entry, not an invisible player, and does when it holds `see_invisible`, but not a hidden one (`kernel/ts/test/status_readers.test.ts`); a deaf player's cues drop the forge's hammering and keep the stew, and a deaf guard misses the failed pick (`kernel/ts/test/senses.test.ts`).
- **Composition record.** Consumer: light@1's `dark()` and `visible()`, the attributes' `darkSight`, movement's scan, sense_cue@1's `cueViews` and `cue_perceived`, the G11 entry engagement. Reads: the holder's status rows and the status declarations (`activeStatuses`). Writes, events, jobs and save rows: none new. Reused: row G3 holders and rows, the darkness path, `SCHEMA_VIOLATION`. New: `StatusDefinition.perception` and `.concealment`, `perceives` and `concealed`; no foundation change.

## A room as a status holder (status reader 9)

[Status survey](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/reviews/2026-10-10-status-effects-survey.md) row P (reader 9); [declarations](cartridge.md#status-declarations) govern it; the PM brief is in Beads `loka-kgd.94` (2026-10-11). A room may hold a [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) status row: the row, its key (the room's EntityId as `body_id`), its job and its events are G3's.

- **Producer.** A reaction's `status.apply` may name `room` (a room of the cartridge): the status lands on that room, at most once per delivery, refreshed while active as on any holder. Never with `item`, `npc` or `co_present` (compiler SCHEMA_VIOLATION at `room`). A `status_ticked` or `status_expired` on a room has the room as its subject, so a reaction's unnamed `status.apply` or `status.cure` lands on the room.
- **Tick.** A room has no pools: its tick changes nothing, never kills, and still emits `status_ticked` (`amount`, `kernel/ts/src/mechanics/status/job.ts`); expiry is row 1's. Ticks and expiry run through the ordinary status job, sub-steps included. A room never dies, so nothing clears its statuses but expiry and a cure step.
- **Darkness.** A status with `perception: {sight: blind}` ([SR6](#perception-and-concealment-on-a-status-toolbox-rows-sr6-and-sr8)) held by the room the player's body stands in makes `dark()` and `visible()` read as if the body were blind: magical darkness that a held light or dark sight does not pierce (`blinded`, `kernel/ts/src/mechanics/light/shared.ts`). Its other perception and concealment fields mean nothing on a room.
- **Opt-in.** A step naming `room` is optional. Cartridges without one keep their bytes and hash; an unnamed step whose event subject is a room (a `fact_changed` about a room) now lands on it (pre-production, no compatibility).
- **Scan.** Scan from a neighbouring room does not see into a darkened room: movement@1 `sight` (`kernel/ts/src/mechanics/movement/rule.ts`) treats a destination holding a `blind` room status as unlit, so it lists the direction without contents until the status expires.
- **Known limits.** No `status_active {subject: room}` leaf and no `room_id` event subject yet; the GameView shows no room status (a darkened room shows as darkness). Consecration and surfaces are later readers.
- **Narration.** A room status declaring `narration.observed` (row G3's field) tells `observed` on a first application to the room the acting player's body stands in, and `expired` at expiry to every admitted player whose body stands in it (`statusStep`, `kernel/ts/src/mechanics/status/shared.ts`; `watched`, `kernel/ts/src/mechanics/status/job.ts`; loka-x6t.37, designer ruling owner-approved 2026-10-22). Darkness does not gate either line: the player feels the room. A refresh, tick or cure, a status without `observed` and a player in another room add nothing. _Known limit:_ the apply side reads only the acting player's room, as row G3's.
- **Book.** No new element: darkness already shows, and the lines are ordinary narration in the World log.
- **Composition record.** Consumer: reaction@1's `status.apply`, light@1's `dark()` and `visible()`, movement@1's scan (`sight`), status@1's narration (`statusStep`, `watched`). Reads: the room's status rows and declarations (`activeStatuses`). Writes: G3's `status.transition` and status job on a room holder; events: G3's `status_ticked`, `status_expired`, `status_applied`; save rows: none new (the `statuses` row and job shapes are unchanged, [save](save.md#status-recovery)). Reused: row G3 holders, rows and writer groups, SR6's `perception`, the darkness path. New: `room` on the reaction step, `room` in the composer's holders (`protocol/fixtures/status_composition.json`).

## Cursed items and blessing (toolbox row 28)

[Toolbox row 28](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations) govern it; the brief is in Beads `loka-kgd.97` with the PM ruling of 2026-10-11 (the curse is hidden until worn; a blessing lifts it and the player keeps the item). A curse is a [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) status on the item; one engine read makes it hold the item on.

- **Held on.** [equipment@1](#equipment1-kerneltssrcmechanicsequipmentrulets) `remove` of a worn item whose own active statuses bar `remove` ([SR4](#command-blocks-and-resistances-on-a-status-toolbox-rows-sr4-and-sr5)'s `statusAllows`, read on the item: a `blocks` naming it, or an `allows` leaving it out) is refused `invalid_state` with cause `cursed` ([RefusalCause](../../protocol/error.schema.json)). The check sits in the read-only `transfer` the rule and the GameView share, so a held item lists `remove` unavailable with that same reason, `{code: invalid_state, cause: cursed}`; the GameView invariant is unchanged (loka-x6t.38). An item status's other `blocks` and `allows` entries mean nothing, and the wearer's own statuses still bar only the wearer's commands. Wear is never barred: a curse already on a carried ring does not stop the player putting it on.
- **Hidden until worn.** `cursed` joins the closed `Tag` set (`protocol/entity.schema.json`). No mechanic gives it a meaning of its own (`has_tag`, `wearing` and [resistances](#damage-kinds-resistances-and-critical-hits-toolbox-row-g2) see it as any tag): content marks a curse-bearing item with it, so the item's [W6](#entity-description-variants-toolbox-row-w6) name variant can hold on `all(status_active {subject: target, status}, wearing {tag: cursed})` and the cursed name shows only once worn. _Known limit:_ the tag stays after a blessing, so while any item tagged `cursed` is worn, even a blessed one, a second, carried cursed item also shows its cursed name. An [identify](#unidentified-items-toolbox-row-27) fact in the cursed name's `any(...)` (`all(status_active {subject: target, status}, any(wearing {tag: cursed}, fact_compare {fact, equals: true}))`) reveals a curse before wear; that is content, and no engine code is needed.
- **Blessing.** Content, no engine: a reaction's `fact.assign` of an [entity fact](#entity-and-pair-facts-toolbox-row-w2) naming the item emits `fact_changed` with the item as subject, so a reaction on that fact with an unnamed `status.cure` ([status reader 3](#status-readers-toolbox-rows-sr1-sr2-and-sr3)) lifts the curse; the item stays worn and may then be removed. The same fact in the curse reaction's `when` keeps a blessed item from being cursed again.
- **Death.** Death's custody moves worn items without equipment@1 ([death@1](#death1--corpse-custody-and-same-body-return-m5-b-foundation)), so a curse never keeps an item on a corpse; the status stays on the item.
- **Opt-in.** No field: the tag and the read hold for every cartridge (installed kernel 1.66). No cartridge before this row put a status barring `remove` on an item.
- **Book.** No new element: the worn ring shows its cursed name through W6 and its Item page shows the unavailable Remove as a refusal note, "Remove: it will not come off." A refused remove logs "It will not come off." (`mobile/app/book/Menu.tsx` notes, `words.ts`; owner option A, Beads `loka-x6t.38`).
- **Sampler.** `cartridges/curse_sampler`: a plain silver ring lies in the market. Taking it applies the permanent `cursed` (`blocks: [remove]`) to the ring, whose name stays "a silver ring" while carried; worn, it reads "a cursed silver ring", lists Remove unavailable and a `remove` is refused `invalid_state`, cause `cursed`. Entering the chapel north with the ring blesses it (`blessed` on the ring), which cures `cursed`: the name is plain again, Remove is listed and accepted, and dropping and retaking the ring does not curse it again (`kernel/ts/test/curse.test.ts`).
- **Composition record.** Consumer: equipment@1's `transfer` (step and GameView). Reads: the item's status rows and declarations (`statusAllows`). Writes, events, jobs and save rows: none new. Reused: G3 item holders, SR4's `statusAllows`, row W8's permanent status, W6 variants with `status_active` and W25's `wearing`, W2 entity facts and their `fact_changed` subject, status reader 3's cure. New: the `cursed` tag, one check in `transfer` with its `cursed` cause, the listed unavailable Remove (`view/action_lists.ts`); no foundation change.

## Unidentified items (toolbox row 27)

[Toolbox row 27](../MECHANICS-TOOLBOX.md#ranked-toolbox) (C2-M06 in [later mechanics](../archive/LATER-MECHANICS.md)); [declarations](cartridge.md#item-affect-declarations) and [Book](book-ui.md#worn-affects-details) govern it; the brief and the PM rulings are in Beads `loka-kgd.112` (2026-10-12). Identity is the player's knowledge of an item definition, held in one plain fact; the item's mechanics apply whether it is known or not.

- **Identity.** An item with [affects](#item-slots-and-affects-toolbox-row-3) may declare `identified`, naming a boolean fact that is not per_subject. The item is identified while that fact reads true for the player (fact@1's `value`: its record at the fact's scope, else its default) and unidentified while it reads false; an item without the field is always identified. Knowledge is per item definition, not per instance. Identifying is content: any existing writer of a plain fact (a dialogue choice's `fact.assign`, a reaction, a scripted action) sets it, so no verb, op or event is added, and the existing `facts` save section keeps the knowledge across save and reopen.
- **Name.** Content on [W6](#entity-description-variants-toolbox-row-w6): the item's base `name` and `description` are the unidentified texts ("a dull ring"), and a `name_variants` and `description_variants` entry on `fact_compare {fact, equals: true}` gives the true name. The base text is the unidentified one because every reader W6 does not vary (shop lines, the text player's take, drop and give narration, disambiguation) shows the base text, so a true base name would leak there.
- **Affects.** Unchanged: [attribute@1](#attribute1-kerneltssrcmechanicspolicyts60) adds every worn affect, so `stat_compare`, the derived stats and the hp maximum see an unidentified item's affects at once. Only GameView `attributes`' `worn` sum (`attributeViews`, `kernel/ts/src/view/skills.ts`) counts identified worn items alone, so the Character page reads "PER 12" before identification and "PER 12 (+2 worn)" after.
- **Opt-in.** `identified` is optional. A cartridge without it keeps its bytes, hash and GameView.
- **Book.** No presenter change: the worn note shows what GameView `worn` carries ([worn affects details](book-ui.md#worn-affects-details)).
- **Sampler.** `cartridges/identify_sampler`: a dull ring (PER +2, `identified: ring_known`) and a sage share the hall. Worn, the ring reads "a dull ring" and PER 12 with no worn note; the sage's dialogue, offered while the player has the ring (`has_item`), asks about it and sets `ring_known`; then the ring reads "a ring of keen sight", worn or carried, and PER 12 (+2 worn); removed, PER reads 10 (`kernel/ts/test/identify.test.ts`).
- **Composition record.** Consumer: the GameView attribute view (`attributeViews`) and, through it, the Book Character page's worn note. Reads: worn items (`wornItems`) and each one's `identified` fact for the player. Writes, events, jobs and save rows: none new; identification uses the dialogue `fact.assign`, `fact_changed` and the `facts` section. Reused: row 3 affects and `worn`, W6 variants with `fact_compare`, plain facts, dialogue policies and `has_item`, `Refs.reference` and `named`, W2's FACT_SCOPE_UNSUPPORTED site walk, FACT_TYPE_MISMATCH. New: the `ItemDefinition.identified` field, one identified-only filter on the view's worn sum; no foundation change. Not touched: knowledge@1 (visit counts) and equipment@1 (`transfer`).
- **Known limits.** Identity is per definition: two instances of one item are known together, and per-instance identification waits for an entity-fact consumer. The value still moves on wear, so a player can infer an unknown affect from it (C2-M06: the mechanics apply while unknown). Only the GameView worn note hides an unidentified affect; the text player shows no worn note.

## Spell effects (toolbox row 29b)

[Toolbox row 29b](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#spell-declarations) govern it; the PM brief is in Beads `loka-kgd.99` (2026-10-10). A [row 29a](#spell-cast-admission-toolbox-row-29a) spell's outcome `steps` may hold three more steps, in order with its others (`effect`, `kernel/ts/src/mechanics/scripted_action/spell.ts`); no other scripted action may.

- **`status.apply {status, npc?}`.** Starts or refreshes the status on the named NPC's instance, else on the caster's body, through status@1's `statusStep` (`kernel/ts/src/mechanics/status/shared.ts`), the one a reaction's `status.apply` uses: a dead NPC or an immune holder takes nothing; a first application emits `status_applied` ([status reader 2](#status-readers-toolbox-rows-sr1-sr2-and-sr3)) at its causal position while a reaction listens, and on the caster adds the status's applied line after the spell's own (on a seen NPC in the caster's room, its observed line, row G3); a refresh while active is silent. Once per holder and status in a spell: a later step on the same pair writes nothing.
- **`damage {npc, kind, amount}`.** The named NPC's instance, while alive, loses `amount` hp of the `DamageKind` after its [G2 resistances](#damage-kinds-resistances-and-critical-hits-toolbox-row-g2) and its active statuses' ([SR5](#command-blocks-and-resistances-on-a-status-toolbox-rows-sr4-and-sr5)) (the same `resisted`, `kernel/ts/src/mechanics/combat/shared.ts`; no crit, no draw), stopping at 0. A loss to 0 closes the NPC's encounter when it is the only opponent (as a fatal status tick) and runs the [death sequence](#death1--corpse-custody-and-same-body-return-m5-b-foundation) with the caster's body as killer and the caster as `credited_character_id`, its drops drawn from the RNG after the spell's check; the kill adds combat's `npc_died` line after the spell's own (none without `world.combat`); the Book's side is in [Book UI](book-ui.md). An NPC without an hp pool, or one an earlier step of the spell killed, takes nothing. Presence is content, as for a song: the spell's policy holds `npc_present {npc}` (the sampler's `flamma` does). _Known limit:_ a kill in a pack fight leaves the dead member in the roster until the round prunes it, as a fatal status tick does.
- **Kill credit and the fight (Beads `loka-kgd.101`).** A spell kill is credited as a combat kill: `deathCredit` (`kernel/ts/src/mechanics/combat/credit.ts`) grants its `world.levelling.kills` experience (none for a [helpless](#a-win-loka-kgd201) NPC) and its `death_credit` fact when the death's cause is the player's own `cast` and the caster's body the killer, with the same corpse and fatal-loss checks as a round's kill, in the cast's writer group; no encounter is needed. A spell's damage that leaves its NPC alive starts the fight as Attack would (`fightBack`, `spell.ts`): when Attack would admit that NPC (the caster sees it, `visible`, as Attack's command admission requires, and `attackRefused` admits it), the encounter opens with its first round one `combat.interval` after the cast ends (after its `duration`, so the cast's own advance never crosses it), through the ops a hostile NPC's engage writes (`opened`, `kernel/ts/src/mechanics/disposition.ts`), with no line. Only the first NPC so hurt; a caster already fighting, an NPC already fighting, a status step and a fully resisted hit start nothing (_known limit:_ admission reads the world before the cast, so a bolt that kills the sole opponent and hurts a second NPC leaves the second passive). NPCs have no sleep state (only a sleeping player is woken, by a round's hit), so the fight is the wake. Installed kernel 1.60.
- **`light.ignite {item}`.** Ignites the named fuel source exactly as the ignite verb does (`transition`, `kernel/ts/src/mechanics/light/shared.ts`: held directly or in the light slot, fueled, unlit, not rained out), so a dark room is lit while the caster holds it; otherwise it writes nothing and the spell still succeeds. The verb's `ignited` line follows the spell's own when the source lights, and only then (PM ruling 2026-10-21, Beads `loka-y6yg.44`).
- **Aimed spells (loka-x6t.109).** On an aimed spell, `status.apply` and `damage` without `npc` and `light.ignite` without `item` act on the target; an unaimed spell requires `npc`/`item` on `damage` and `light.ignite` (SCHEMA_VIOLATION) and applies a bare `status.apply` to the caster. The `lamp` tag has no meaning of its own: content marks a light an aimed spell's `has_tag {subject: target}` policy admits.
- **In a fight.** `cast` stays offered while engaged, and a spell without a `duration` is admitted, so a bolt is cast between rounds; the round job runs on its own clock. A spell with a `duration` is refused while engaged (`invalid_state`, as a spell whose policy fails; `castAdmission`, `kernel/ts/src/mechanics/scripted_action/shared.ts`): its `time.advance` would run the round job inside the cast. Outside a fight, the compiler refuses a `duration` on an action that applies a status by its own step, by a reaction with no `when` or `witness` on its `action_completed` (named or unfiltered) or on a `custom` event it emits itself; a reaction with `after` is lawful, its job writing the row later (why `duration_status`, Beads `loka-kgd.104`): the cast would write the row and its job before its own advance. A step that schedules no job is lawful: a permanent status with no `per_tick`, or an `npc` immune to the status. _Known limit:_ what the compiler cannot know will run still compiles and faults `precondition_failed` when it crosses the job: a `fact_changed` from the action's `fact.assign`, a longer cascade of reactions, another event raised during the action, a `custom_event` rule with no `custom`, and any rule with a `when` or a `witness`.
- **Opt-in.** An effect step sits on a spell (SCHEMA_VIOLATION at its `op`); its owner is declared (UNDECLARED_CAPABILITY). Cartridges without effect steps keep their bytes, hash and behavior.
- **Book.** No new element: the spell's line, the status's condition line, the NPC's HP change and the lit room are existing surfaces. _Known limits:_ on an unaimed spell a damage or status step names an authored NPC, so a spawned foe (a pack hound) cannot be targeted, and `light.ignite` names a held source; an aimed spell acts on its target instead.
- **Traps.** Trap 9: no word reaches narration. No new state, job or save row.
- **Sampler.** `cartridges/spell_effects_sampler`: take the orb in the hall and go east into the dark crypt; `lux` ignites the orb and the crypt is lit (without the orb it stays dark); `flamma` deals 8 fire to the wight (hp 8, fire 50): 4, and a second bolt cast in the fight kills it, closing the encounter (`entity_died`, killer the caster); `ward` lands `warded` on the caster, whose `status_applied` reaction sets `ward_landed`; a recast while warded emits nothing (`kernel/ts/test/spell_effects.test.ts`).
- **Composition record.** Consumer: scripted_action@1's cast. Reads: status rows and definitions, NPC hp and resistances, fuel rows and custody, the encounter row, combat's `narration.npc_died` line and light@1's `ignited` line. Writes: `status.transition` and the status job, NPC `resource.adjust`, the death sequence's ops and `encounter.close`, `fuel.set`, a hit's `encounter.open` and round `job.schedule`, a kill's credit `fact.assign` and experience; events: `status_applied`, `entity_died`; jobs and save rows: none new. Reused: status@1's `statusStep` (moved from reaction.ts, shared), G2's resistance sum (extracted from `dealt`), light@1's `transition`, the death sequence, `closeEncounter`, `deathCredit`, `attackRefused`, the engage's encounter ops, the fight restriction, `UNDECLARED_CAPABILITY`. New: three `Step` ops, scripted_action@1 composing status@1 and death@1 (`COMPOSES`); no foundation change.

## Fire (toolbox row W22)

[Toolbox row W22](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations) govern it; the PM brief is in Beads `loka-kgd.100` and the barrier step in `loka-kgd.96` (2026-10-11). An integration row: fire is content on rows G1, G3, G4, G6, G12 and W1, plus two small pieces of vocabulary those rows lacked (the PM ruled both, 2026-10-11).

- **Spread: `co_present` with a `tag`.** A `status.apply` step with `co_present: true` and `tag: <Tag>` lands on every item lying directly in the event's room (its `room_id`, else the room directly holding the subject; none for a carried one) whose definition carries the tag, the event's subject included, in EntityId order (`itemsTagged`, `kernel/ts/src/mechanics/lookups.ts`). Otherwise it works as [row W21](#fear-and-morale-for-npcs-toolbox-row-w21)'s `co_present` does: once per holder in a rule, `immune` honoured, writes joining the holder's writer group. _Why:_ before it, a step reached one named item, the subject or living NPCs, and no leaf reads where an item lies, so "every burnable thing here" could not be written as content (a W21/G3 vocabulary gap that W22 found).
- **Barrier step `barrier.set` (`loka-kgd.96`).** `{op: "barrier.set", to, barrier | tag}` moves the named barrier, or each barrier carrying `tag` on an exit of the event's room (direction-key order, each once), to `to` (`setBarrier`, `kernel/ts/src/mechanics/barrier/react.ts`). It skips the door verbs' checks: no key, no `opens_when`, no `closes_when`, no reach. Each legal step on the way (open, closed, locked) is one `barrier.transition` and one `barrier_changed`, so a locked door opens through closed. A barrier already at `to` takes nothing. The step reads the proposal so far, so of two burning things ticking in one advance the second finds the door open. Its writes join the writer group an earlier reaction write of the advance gave the barrier row. reaction@1 composes barrier@1's `barrier_changed` (`COMPOSES`, `kernel/ts/src/runtime/decision.ts`). `to: "locked"` needs a `key_item` on every barrier it can reach (BARRIER_UNREACHABLE_KEY, raised by the compiler; for `tag`, every tagged barrier on an exit of the trigger's `room` filter when it has one, else on any exit, since any room may be the event's; `loka-kgd.103`), so the step never locks a keyless barrier. _Known limit:_ whether that key can still be reached is not checked, the runtime lockout barrier@1 already names.
- **Break is open.** G12's "broken" state is not a barrier state: barrier@1 has only open, closed and locked. A burnt door is opened by `barrier.set {to: open}` and then behaves like any open door: a player may close it again, unless its [`closes_when`](#time-windows-hour-and-moon-gates-toolbox-row-10) reads the fact that it broke. A real broken state would need schema, view and save work (PM ruling, 2026-10-11).
- **Known limit: root writes.** The writer-group join covers only reaction writes. A reaction that moves a barrier the root command already moved in the same command (open it, then a rule closes it) faults `conflicting_write`, committing nothing.
- **The fire, as content.** A `burning` status (180 s, ticking every 60 s; an item has no pools, so its tick changes nothing) declares a smell cue of range 1: the smoke ([row G6](#sense-cues-sound-smell-and-heat-toolbox-row-g6)). Dropping the torch applies `burning` with `co_present` and `tag: burnable`. A rule on `status_ticked {status: burning}`, whose `when` is `not status_active {subject: "subject", status: spent}` ([status reader 1](#status-readers-toolbox-rows-sr1-sr2-and-sr3)), spreads `burning` the same way, opens each `burnable` barrier with `barrier.set {to: open, tag: burnable}` and applies `spent` (600 s) to the ticking thing. So each thing spreads once, on its first tick, and the fire burns out. Without `spent`, every tick would refresh every burning thing, the ticking one included, and a fire would never end. _Known limit (kept, `loka-kgd.103`):_ a first tick still refreshes the burning things beside it and itself, restarting their 180 s, so a thing burns until 180 s after the last first tick in its room, not 180 s after it caught; `spent` bounds it, as every thing ticks first only once. Skipping holders already burning would change what a re-applied status does for every `co_present` step. The [G4](#use-x-on-y-toolbox-row-g4) `quench` scripted action (a held `liquid_holding` tool with water, on a `burning` target) cures it. Fire triggers on `status_ticked`, never `status_applied`: a `status_applied` trigger would turn that event on for every status application in the cartridge (`landing`).
- **Budget (the red control).** One command that sets n things burning creates n status jobs, so a spread is cut first by `created_jobs` (64 per command, `docs/spec/conformance/composition-profile.json`), not by `deliveries` (8192): the row's "stops at the delivery budget" pin reads "stops at the composition budget". The 65th burnable in one room faults the whole drop `budget_exceeded`, which commits nothing, so no fire starts (`kernel/ts/test/showcase_fire.test.ts`). _Known limit:_ as with any reaction budget, too much fuel in one room makes the triggering action unusable; the loader does not count it.
- **Opt-in.** A `co_present` `tag` or a `barrier.set` step is optional. Cartridges without them keep their bytes, hash and receipts.
- **Book.** No new element: the smoke is a cue line ([Book UI, Sense cues details](book-ui.md#sense-cues-details)), an item's status adds no line ([row G3](#statuses-on-npcs-and-things-toolbox-row-g3)), the opened door shows as open, and quench waits on the G4 Book input (Beads `loka-kgd.77`).
- **Traps.** Trap 11 holds: `burning` and `spent` both have durations. Trap 12 holds: the smoke is words.
- **Sampler.** The showcase smithy (`cartridges/toolbox_showcase`, south of `the_fold`): a lit torch, a bundle of kindling and a heavy bench (`wooden`, `burnable`), an iron anvil (`metal`), a bucket (`liquid_holding`, 4 water), and a barred door south to the woodstore (`wooden`, `burnable`; `opens_when` reads `store_unbarred`, which the `lift_store_bar` scripted action sets from inside). Dropping the torch sets the kindling and bench burning, not the anvil. In the fold two smoke lines read from the south, one per burning thing. The first tick opens the woodstore door, which no rule names. The bucket quenches both, and left alone the fire burns out by 900 s (`kernel/ts/test/showcase_fire.test.ts`).
- **Composition record.** Consumer: reactions (the showcase fire) now; plan 3's toll gate next (a named `barrier.set`). Reads: entity locations and item tags, room exits and barrier tags, barrier states on the proposal so far, status rows. Writes: `status.transition` through row 1's `applyStatus`, `barrier.transition`; events: `status_applied` (only while listened for), `barrier_changed`; jobs and save rows: none new (the status job and the `barriers` row). Reused: row W21's `co_present` holder loop, once-set and writer-group join; row G3's item holders, `immune` and `status_ticked`; status reader 1's `subject`; G1 tags; G4 `quench` and `status.cure`; G6 status cues; the barrier row, `barrier.transition` and `barrier_changed`; `BARRIER_UNREACHABLE_KEY`. New: the `co_present` `tag`, `itemsTagged` and `eventRooms` (W21's room rule, moved to `lookups.ts`), the `barrier.set` step and `setBarrier`, reaction@1 composing barrier@1; no foundation change.

## Attacker filter (loka-kgd.79)

Found by [showcase plan 2](../showcase/combat-district.md) (#368); the PM brief is in Beads `loka-kgd.79` (2026-10-11). [Declarations](cartridge.md#status-declarations) govern it.

- **Rule.** `attacker` on `attack_result` holds when the payload's `attacker_id` is that NPC's authored instance (`FILTERS` in `kernel/ts/src/mechanics/reaction.ts`, the way `npc` matches the entrant), so two foes in one room can inflict different wounds. A spawned pack member, the player and any other attacker never match; the event gains no field.
- **Limits.** One NPC per rule: a wound shared by two foes takes one rule per foe. No filter names the player's blows or a spawn template's members. A fatal blow's reaction reads after the player's death has moved the body to its return room, so a status rule on `attacker` alone lands on the woken body; keep a `when` that the death breaks (`npc_present` of the attacker, as the showcase boars do).
- **Opt-in.** `attacker` is optional. A cartridge without it keeps its bytes, hash and behavior; Chapter 1 uses none.
- **Book.** Nothing new: the wound shows as before.
- **Sampler.** `cartridges/toolbox_showcase`: `boar_gore` and `tilt_boar_gore` each name one boar. The drill-yard boar's hit gores the player (combat 6) and a tilt-yard goblin's hit beside the tilt boar does not (the tilt yard pin, `kernel/ts/test/showcase_combat.test.ts`).
- **Composition record.** Consumer: reaction@1 on `attack_result`. Reads: the trigger's `attacker_id`, the world's authored instance ids. Writes, events, jobs and save rows: none new. Reused: the W1 filter table, the W3 entrant's instance match and spawn-template refusal, UNRESOLVED_REFERENCE. New: the `attacker` trigger filter; no foundation change.

## Movement on a status (toolbox row SR7)

[Toolbox row SR7](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#status-declarations) govern it; the PM brief is in Beads `loka-kgd.92` (2026-10-11), from the [status survey](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/reviews/2026-10-10-status-effects-survey.md) (rows F). One more reader of a [row G3](#statuses-on-npcs-and-things-toolbox-row-g3) status row.

- **Cost.** A status may declare `movement.cost_percent` (0 to 1000). A move's fare (`world.movement.cost`, else 1 mv, times the flee multiplier while engaged) is multiplied by each active status's percent in turn, in definition order, each step rounded down (`fare` in `kernel/ts/src/mechanics/movement/shared.ts`), then by the destination's terrain percents (row 43a) and last by a ridden mount's `cost_percent` (row 43b). With the default 1 mv fare, 50 makes a move free (a fare of 0 writes no mv op): content that wants haste to cost something sets a larger fare. Water entry (D6 `entry_cost`) is not scaled.
- **Terrain.** A room tagged `air`, `chasm` or `water` (`TERRAIN`) admits a move into it only when the mover's active statuses together `pass` each such tag (`crossable`, read in `movementPlan` in `kernel/ts/src/mechanics/movement/sequence.ts` right after the barrier check). Step and flee refuse `invalid_state`; the GameView lists the exit unavailable with the same reason, since it reads `movementPlan`. Leaving such a room is never barred. The check runs before D6 water edges, so a water-tagged D6 room also needs a pass.
- **Known limits.** NPC movement (patrol, wandering, refuge, schedules, the crow, escorts) uses `passage`, not `movementPlan`, so it ignores terrain. (Reader 7 terrain on NPC moves needs the destination room at each mover, so it is not folded into `loka-kgd.102`.) Exits carry no tags: only the destination room's tags bar. An empty `movement: {}` is accepted (the schema subset has no `minProperties`) and does nothing. Not read: an ancestry's `passes`, `passes: [water]` as an alternative to D6's water skill gate, and a feather-fall pass on a climb. Expiry over terrain is content (a `status_expired` reaction with `has_tag {subject: room}`). Row 43a's terrain costs read the same tags.
- **Opt-in.** A status `movement`, or a terrain tag on a room, item or barrier (new `Tag` members); a movement status may omit `per_tick`. Cartridges without them keep their bytes, hash and GameView.
- **Book.** No new element: the Conditions line names the status, the mv pool shows the fare, and a barred exit reads unavailable with the existing `invalid_state` wording. Proposed text for the designer: none new (designer to approve).
- **Traps.** Trap 11 holds: no new row, event or job.
- **Sampler.** None committed: `kernel/ts/test/status_movement.test.ts` edits `cartridges/ward_sampler` (the den tagged `water`, `warded` and `hushed` given `movement`, a 15 mv fare).
- **Composition record.** Consumer: movement's `movementPlan` (step, flee, GameView) and `fare`. Reads: the body's status rows and declarations (`statusMovement` in `kernel/ts/src/mechanics/status/shared.ts`), the destination room's `tags`. Writes, events, jobs and save rows: none new; the fare's mv debit is the existing `pay`. Reused: G3 status rows, G1 tags, `invalid_state` as SR4 uses it for a barred exit.

## Ranged first strike (toolbox row 17)

[Toolbox row 17](../MECHANICS-TOOLBOX.md#ranked-toolbox): "bow strikes first at a foe in the same room; ammo consumed; melee follows"; owner answer 2 ([record](../decisions/owner-decision-mechanics-toolbox-2026-10-08.md#answers-to-the-open-questions)) starts ranged combat with a same-room first strike. [Declarations](cartridge.md#ranged-weapon-declarations) govern it; the PM brief is in Beads `loka-kgd.110` (2026-10-12). It refines the [combat@1](#combat1--first-live-encounter-m6-a) round; Attack admission and Attack itself are unchanged (no RNG at Attack).

- **Shot.** In an encounter's round 1 (the encounter row's `round` is 1), the player's opportunity is a shot when the player wields an item whose `weapon` has `ranged {ammo}`, the weapon's skill is usable ([row G2](#damage-kinds-resistances-and-critical-hits-toolbox-row-g2)), the body holds at least 1 in the `ammo` resource pool, and the turn's existing guards pass (standing; `statusAllows` attack, [SR4](#command-blocks-and-resistances-on-a-status-toolbox-rows-sr4-and-sr5)). The shot strikes with the weapon's own `attack` profile, with G2 kind, crit and the item's tags as materials, plus [row 2](#stats-derived-from-attributes-toolbox-row-2)'s bonuses (`attackProfile` in `kernel/ts/src/mechanics/combat/round_attack.ts`).
- **Foe waits.** The foe's round-1 opportunity is skipped exactly when the shot was taken, hit or miss: the ordinary round's NPC and the pack round's selected member (whose skipped turn includes flight). The pack cursor, the round order and the successor job are unchanged; the [6b](#npc-vs-npc-damage-allies-and-kill-credit-toolbox-row-6b) ally turn is unchanged.
- **Ammo.** Each shot writes one `resource.adjust` of -1 on the body's ammo pool in the round's writer group: an existing op, with no new delta, event, job or save row.
- **Melee follows.** After round 1, and in any round without a shot, a wielded ranged weapon never strikes: the player strikes with `world.combat.player_attack`, the unarmed profile (no materials). No weapon switching mid-fight.
- **Any opener.** The rule applies to round 1 of every encounter, deliberately: Attack, a hostile NPC's engage, or a spell's `fightBack` ([row 29b](#spell-effects-toolbox-row-29b), "Kill credit and the fight").
- **Budget.** A shot spends the player's usual hit draw, plus a damage draw only for variable damage; it adds no draw to the eight-raw-draw round budget, and the skipped foe turn draws nothing.
- **Kill and credit.** A shot that kills goes through the round's existing path (`injure`, the death sequence, `deathCredit`). `attack_result` is reused, so reactions and the [attacker filter](#attacker-filter-loka-kgd79) see the shot as the player's blow.
- **Narration.** The receipt narrates a shot with `world.combat.narration.shot_hit` or `shot_miss` (text is content); every other player blow keeps `player_hit` and `player_miss`.
- **Known limits.** Ammo is a counted resource pool, not items: item consumption needs the foundation consumed-holder change in Beads `loka-kgd.83`, and the [29a](#spell-cast-admission-toolbox-row-29a) ruling that reagents are pools is the precedent. A pool shows in the GameView as a resource meter whose 0 band reads danger (`loka-kgd.83`), so keep ammo pools to samplers. No shot into an adjacent room (owner answer 2).
- **Opt-in.** `weapon.ranged` is optional. A cartridge without it keeps its bytes, hash, receipts and GameView; Chapter 1 declares none.
- **Book.** No new element: two text lines and the existing resource meter for the pool. Proposed sampler wording for the designer: "You loose an arrow into your foe." (`shot_hit`) and "Your arrow flies wide." (`shot_miss`), as in the sampler (designer to approve).
- **Traps.** None applies: the outcome RNG is not variety ([trap 5](../MECHANICS-TOOLBOX.md#traps)), and the pool is a counted resource, not a status row ([trap 11](../MECHANICS-TOOLBOX.md#traps)).
- **Sampler.** `cartridges/ranged_sampler`: a field with a wolf (6 HP, a sure hit for 1) and a den with two goblins of one pack plan (6 HP, a sure hit for 1); the unarmed blow is a sure hit for 1; a bow (`wield`, skill `archery`, a sure hit for 4, `physical`, `ranged {ammo: arrows}`); `arrows`, a pool starting at 2. The `archer` ancestry knows `archery`, the `farmer` does not. With the bow and 2 arrows the wolf is at 2 after round 1 (the player unhurt, 1 arrow), at 1 after round 2 (the player 1 down) and dies in round 3; with 0 arrows, or as a farmer, round 1 is melee (wolf 5, the player 1 down). In the den the shot leaves the first goblin at 2 and the second at 6, the player unhurt.
- **Composition record.** Consumer: the combat round's player and foe opportunities (`ordinaryRound` in `kernel/ts/src/mechanics/combat/round.ts`, `packTurns` in `round_flow.ts`) and round narration (`narrate`). Reads: the wielded item's `weapon.ranged`, the ammo pool level, skill usability, `statusAllows` and the encounter row's `round`. Writes: an ammo `resource.adjust` (existing op); events, jobs, delta ops and save rows: none new. Reused: `attack`, `attackProfile` and `equipped`, `bonused`, skills `status`, `statusAllows`, the resource adjust, `injure`, the death sequence and `deathCredit`, the round order, `allyOf`, `narrate`, SCHEMA_VIOLATION. New: `WeaponProfile.ranged {ammo}`, the narration keys `shot_hit` and `shot_miss`, one shot test (`attackProfile`) whose result (`Round.shot`, set by `shoot`) both round kinds read, the round-1 foe skip; no foundation change.

## Diku rounds (loka-kgd.197)

[Owner decision](../decisions/owner-decision-diku-rounds-2026-11-01.md): combat reads like a Diku MUD round, with an initiative roll, named lines, damage words by size and the foe's condition after the round instead of HP numbers. [Declarations](cartridge.md#diku-rounds) govern it; the PM brief is Beads `loka-kgd.197`. It refines the [combat@1](#combat1--first-live-encounter-m6-a) round; a cartridge without `world.combat.initiative` keeps its bytes, hash, receipts and GameView.

- **Opt-in.** `world.combat.initiative: true`. `tiers` and `conditions` are separately optional and work with or without it.
- **First round at Attack.** With initiative, Attack opens the encounter and resolves round 1 in the same proposal (an engage by a hostile NPC or a spell's `fightBack` keeps the scheduled first round). The encounter is opened with its job id, round 1 runs on that state at the clock, and its successor (round 2) is scheduled at the clock plus `interval`, exactly as a scheduled round's. The round-1 job itself is never scheduled, so the proposal holds no `job.complete`; composition dates a missing job at the clock only for a round-1 row (a later round's missing job is refused, `occurrence` in `kernel/ts/src/foundation/compose_rows.ts`); a fatal round 1 closes the encounter with no successor; a save holding a closed round-1 row without its job reopens whatever the cartridge's `initiative` now says, so a cartridge that later drops it still opens its saves (`encountersValid` in `kernel/ts/src/mechanics/combat/saved.ts`). With initiative, Attack draws RNG; without it, Attack draws none ([first-encounter](../spec/conformance/first-encounter.md) stays the default).
- **Initiative.** Each round that reaches its first opportunity draws uniform(2) once: 0, the player's side strikes first; 1, the foe's side. This replaces the odd/even rule in ordinary and [pack](#several-foes-with-a-pack-plan-toolbox-row-6c) rounds; the [6b](#npc-vs-npc-damage-allies-and-kill-credit-toolbox-row-6b) ally still strikes last. One draw, equal odds: attributes do not weight it (known limit). The draw counts toward the eight-raw-draw round budget; revalidation before each opportunity and the closure and death ordering are unchanged.
- **Row 17.** The [shot](#ranged-first-strike-toolbox-row-17) stays the player's round-1 opportunity and still takes the foe's round-1 turn when it comes first; a foe that wins initiative strikes before the shot.
- **Named lines.** With initiative, every combat narration line binds `{attacker}` and `{target}` (as emote@1 binds `{actor}` and `{target}`) to the short name of each non-player participant (the player's own body is bound to nothing, the line says "you"); a line that opens with a filled slot reads capitalised ("A goblin hits you."); `npc_died` binds `{target}` to the dead and `{attacker}` to its killer when that is not the player. Without initiative the strike and death lines carry no bindings, so existing receipts keep their bytes; the condition line always binds `{target}`.
- **Damage tiers.** Optional `world.combat.tiers`: a list of `{at_percent 1..100, player_hit?, npc_hit?, ally_hit?, shot_hit?}`, highest cut first, strictly descending, as condition bands. A hit's actual hp loss, as a percent of the target's hp maximum (integers: `100 × loss >= at_percent × maximum`), picks the first tier it reaches that names that perspective's key; that key replaces the plain hit key. A zero loss, or no such tier, keeps the plain key.
- **Condition line.** Optional `world.combat.conditions`: a list of `{at_percent 1..100, text}`, highest cut first, strictly descending. After each round that had an attack, one line for the encounter's `npc_id` as the round began (the foe the player struck; never a pack's next member): the first row its hp reaches (integers: `100 × (current − minimum) >= at_percent × (maximum − minimum)`), binding `{target}`; it comes right after the last strike at that foe (the player's swing, Legend order; owner playtest 2026-11-02, loka-kgd.202), or after both opportunities when nothing struck it, and before any death or closure line. No line when the foe died or reaches no row. The list is separate from condition bands, whose words stay the player's status line.
- **Budget.** Initiative is one raw draw (uniform(2) never rejects); a round's attacks spend the rest of the eight as before.
- **Known limits.** Initiative is unweighted; several swings are [Swings](#swings-loka-kgd200); no skill rounds (`loka-kgd.199`). The client fills a binding with the short name as written ("a goblin"); a definite, capitalised form needs a client change.
- **Book.** No new element: the lines join the receipt as today. The sampler uses `"~"`; the showcase's words are the PM's, at the owner's request.
- **Sampler.** `cartridges/diku_sampler`: a field with a goblin (10 HP, a sure hit for 2); the player's blow is a sure hit for 3; tiers at 50 and 25; conditions at 100, 50 and 1. The showcase opts in with the owner-approved LegendMUD-style lines (owner, 2026-11-01).
- **Composition record.** Consumer: Attack's engage (`engage` in `kernel/ts/src/mechanics/combat/rule.ts`), the round's order (`ordinaryRound` in `round.ts`, `packTurns` in `round_flow.ts`) and round narration (`narrate`). Reads: `world.combat.initiative`, `tiers` and `conditions`, the hp pool's level and range, the encounter row. Writes: existing ops only (encounter.open, encounter.advance, job.schedule, resource.adjust, encounter.close); events, jobs, delta ops and save rows: none new. Reused: the round body, `successor`, `draw`, `injure`, the death sequence, `describeEntity`, `fillSlots`, SCHEMA_VIOLATION and UNRESOLVED_REFERENCE. New: the `initiative`, `tiers` and `conditions` keys, a capital for a line-opening slot, the opening-kill credit (`openingKill` in `kernel/ts/src/mechanics/combat/credit.ts`: under `initiative` an Attack's opening round credits a kill though no job ran). Foundation change: encounter compose reads a round's clock through `occurrence` (`kernel/ts/src/foundation/compose_rows.ts`): the job's due time, or the current clock for the opening round, whose job is never scheduled.

## Swings (loka-kgd.200)

Several blows in one opportunity, as a Diku MUD's extra attacks: each is rolled on its own, and one summary line tells them. [Declarations](cartridge.md#swing-declarations) govern it; the PM brief is Beads `loka-kgd.200`. It refines the [combat@1](#combat1--first-live-encounter-m6-a) opportunity; a cartridge with no `attacks` keeps its bytes, hash, receipts and GameView.

- **Opt-in.** Any attack profile may declare `attacks`, an integer 1..10, default 1: `world.combat.player_attack`, an item's `weapon.attack` and an NPC's `attack`. A profile without it, or with 1, resolves exactly as before.
- **Swings.** An opportunity whose profile declares `attacks` n makes n swings in order; the remaining swings still roll after a swing kills the target, for the hit rate (owner 2026-11-02), and the hp cap keeps the loss to what the target had. Each swing draws its own uniform(100) hit roll (strict `roll < chance`); a foe's accurate swing meets the player's dodge and block on its own; each hit rolls its own damage, is [critical](#damage-kinds-resistances-and-critical-hits-toolbox-row-g2) by its own hit roll and is resisted on its own. The hits' damages sum (checked arithmetic); the sleep multiplier and the hp cap apply once, to the sum, and the target loses hp once. The opportunity still writes one `attack_result`: `hit` is true when any swing hit and `loss` is the total loss; `prevented_by` is written only for a single swing, so a multi-swing opportunity with no hit tells the plain miss line. Wear ([row 21](#durability-crafting-quality-and-repair-toolbox-row-21)) and waking a sleeper happen once per opportunity, as for one hit.
- **Lines.** The [damage tier](#diku-rounds-loka-kgd197) reads the total loss as a percent of the target's hp maximum, as before. When n > 1 and at least one swing hit, a summary line comes just before the strike line: `<perspective>_volley_all` when every swing hit, `<perspective>_volley_one` when exactly one hit, else `<perspective>_volley` (perspective `player`, `npc` or `ally`). It binds `{count}` (n) and `{hits}`, and for `npc` and `ally` the named `{attacker}` under initiative. An undeclared key tells no summary line.
- **Budget.** A round's budget starts at eight raw draws, and an opportunity whose profile declares n adds 4 × (n − 1) when it begins: a swing spends at most a hit, a dodge, a block and a damage draw (the count in the [crit](#damage-kinds-resistances-and-critical-hits-toolbox-row-g2) bullet). The [6b](#npc-vs-npc-damage-allies-and-kill-credit-toolbox-row-6b) ally strikes only while at least two draws of the budget remain before its own opportunity begins. Exhaustion, rejection draws included, still faults the whole proposal and adopts none of its RNG. A round where no profile declares more than one swing keeps eight.
- **Ranged.** A [ranged](#ranged-first-strike-toolbox-row-17) weapon's attack may not declare more than one swing: a shot spends one ammo and has no summary keys.
- **Known limits.** The number of swings is fixed per profile: no skill, haste or attribute adds a swing, and attribute bonuses apply to each swing alike. One event per opportunity, so a receipt cannot tell which swing hit; the summary line carries the count.
- **Book.** No new element: one more text line in the receipt. The showcase's words are the PM's (brief `loka-kgd.200`; designer to approve).
- **Traps.** None applies: the extra swings are outcome randomness, not variety ([trap 5](../MECHANICS-TOOLBOX.md#traps)), and no status row is added ([trap 11](../MECHANICS-TOOLBOX.md#traps)).
- **Sampler.** `cartridges/diku_sampler` declares the six player and npc volley keys; its tests set `attacks` on the player's and the goblin's profiles (`kernel/ts/test/diku.test.ts`). The showcase declares the nine keys; its swing counts are in [the combat district](../showcase/combat-district.md).
- **Composition record.** Consumer: the combat opportunity (`attack` in `kernel/ts/src/mechanics/combat/round_attack.ts`, reached through `ordinaryRound`, `openingRound` and `packTurns`) and round narration (`told` in `round_flow.ts`). Reads: the attack profile's `attacks`, the existing hit, defense, damage, crit and resistance inputs, and the volley narration keys. Writes: existing ops only (resource.adjust, fact.assign for wear, the death sequence's); events, jobs, delta ops and save rows: none new. Reused: `defend`, `dealt`, `damageRoll`, `injure`, `wear`, and `told`'s tier and naming. New: `AttackProfile.attacks`, nine optional narration keys, the swing loop and summary choice (`swings` and `volleyLine` in `kernel/ts/src/mechanics/combat/swings.ts`), and the round's growing draw budget (`Round.budget`); no foundation change.

## Durability, crafting quality and repair (toolbox row 21)

[Toolbox row 21](../MECHANICS-TOOLBOX.md#ranked-toolbox): "wear per use, a quality band from the forge check, and a repair service (`mechanics/service/`) that restores durability for a fee (review 3)"; [mechanics review 3](https://github.com/lorecrafting/lokacore/blob/9b94cb5f094175727ff8cd7f7b26db44775c7a4d/docs/reviews/2026-10-10-mechanics-review-3.md) merged repair into this row; the archived plan's C3-M03 ([LATER-MECHANICS](../archive/LATER-MECHANICS.md)) asks for "two committed uses→0" and leaves "quality bands/salvage" to their own consumer. [Declarations](cartridge.md#durability-declarations) govern it; the PM brief is in Beads `loka-kgd.111` (2026-10-12). Durability is a [row W2](#entity-and-pair-facts-toolbox-row-w2) entity fact on the weapon, not a new pool; the cartridge owns every number (maximum, default, wear, repair amount and price; [owner decision](../decisions/owner-decision-world-parameters-2026-10-02.md)).

- **Declaration.** An item's `weapon` may declare `durability {fact, wear}`: `fact` names a bounded int entity fact (`per_subject`, scopes `["instance"]`, a safe integer minimum and maximum); its default is a new weapon's value; `wear` is 1 to 2^31-1.
- **Wear.** In a [combat@1](#combat1--first-live-encounter-m6-a) round, when the player's attack hits (`attack_result.hit`, a fully resisted `loss: 0` included) with the wielded weapon's own durable attack, the round writes one `fact.assign` on that item (subject the weapon's EntityId): the current value minus `wear`, clamped to the fact's minimum (`bounded`, `kernel/ts/src/mechanics/fact.ts`). A miss, an unarmed blow, an NPC's or an ally's blow wears nothing. The write (`wear` in `kernel/ts/src/mechanics/combat/durability.ts`) goes through `assigned` in the round's writer group and leaves the next causal position free for the host's `fact_changed` (subject the weapon); the next round reads the committed value.
- **Broken.** A weapon whose durability fact reads at or below its minimum is broken: the usable-weapon test of the [wield resolver](#c1-training-and-armed-defense-selected-contract) (`attackProfile` in `kernel/ts/src/mechanics/combat/round_attack.ts`) treats it as unusable, so the player strikes with `world.combat.player_attack` and no material tags ([row G2](#damage-kinds-resistances-and-critical-hits-toolbox-row-g2)), and it takes no further wear. The item stays wielded; the Attack offer is unchanged. A broken [ranged](#ranged-first-strike-toolbox-row-17) weapon shoots no more.
- **Repair.** A service may declare the benefit `{op: "repair", fact, amount}` ([B8 services](#b8-mauds-immediate-services-selected-contract)). Its target is the item directly in the actor body's `wield` holder whose `weapon.durability.fact` is `fact` (`equipped`, `kernel/ts/src/mechanics/lookups.ts`, the lookup combat uses). The new value is the current value plus `amount`, capped at the fact's maximum, through `assigned` with payment in one writer group. After the quote, provider and payment checks, as for meal and drink: no such wielded item refuses `invalid_state` with `service.nothing_to_repair`; a value already at the maximum refuses `invalid_state` with `service.full_durability`; both before any charge. The GameView service offer reads the same `availability`, so an offer the command would refuse is listed unavailable with that reason. _Known limit:_ `use_service` names no item, so a weapon carried but not wielded cannot be repaired.
- **Writer.** A fact any item's `weapon.durability.fact` names is written only by combat wear and service repair (`durable` in `kernel/ts/src/mechanics/fact.ts`: the owner `durability` of `ownership` for scripted action and dialogue steps, and a check in a reaction's `fact.assign` and `fact.adjust`, which do not pass through `ownership`). A scripted action's, dialogue's or reaction's write of it throws `precondition_failed`, as for an entitlement fact, so the decision faults `evaluator_error` with nothing changed; two writers can never race one row.
- **Quality.** Content, no engine code: a forge is a [G4 use scripted action](#use-x-on-y-toolbox-row-g4) with a check whose outcomes `fact.assign` an enum entity fact on the target (success one band, failure another), read by [W6](#entity-description-variants-toolbox-row-w6) short variants through `fact_compare {subject: "target"}`; a scripted action policy on the unforged value stops a re-forge. _Known limits:_ two bands (pass and fail), and quality changes neither durability nor damage; those wait for content that selects such a consumer (for example S5's Armorer's test). Salvage, NPC weapons, armour, shield and tool wear are not built.
- **Opt-in.** `weapon.durability` and the `repair` benefit are optional. A cartridge without them keeps its bytes, hash, receipts and GameView; Chapter 1 declares none.
- **Book.** The weapon's W6 variant names it ("a broken sword"); a broken weapon simply strikes as the bare hand. The repair offer's label is a follow-up: since 2026-10-13 the Book prints its price alone (the MV note is for meals and drinks only, `priceNote` in `mobile/app/book/offers.ts`). Proposed for the designer: "Mend — 2p; restores up to 2" (wording proposed; designer to approve).
- **Traps.** Trap 11 holds: durability is a fact row, not a status row; no new job, event or save section.
- **Sampler.** `cartridges/durability_sampler`: the player has 5 pennies, knows `swords` and strikes unarmed for a sure 1. In the yard an iron sword (`wield`, skill `swords`, a sure hit for 5, `durability {fact: edge, wear: 1}`; `edge` 0 to 2, default 2), a wooden sword (chance 0, damage 5, the same durability), a hammer (`metal`) and a straw dummy (30 HP, never hits); the smith (0 pennies) offers `mend` (2 pennies, `repair {fact: edge, amount: 2}`). Two hits with the iron sword take the dummy to 20 and the edge to 0 ("a broken sword"); the third hit is unarmed (19) and leaves the edge at 0. Mended at 0 the edge is 2 (pennies 5 to 3, the smith 0 to 2) and the next hit deals 5; mended at 1 it is 2; at 2 the mend is refused `service.full_durability`, carried but not wielded `service.nothing_to_repair`, with 1 penny `service.unaffordable`. The wooden sword misses and keeps its edge. `forge` (tool tag `metal`; policy `has_tag sharp` and `quality` unforged on the target; check `attribute_threshold` str 12) sets `quality` fine for the `smith` ancestry (str 15, "a fine sword") and crude for the `scholar` (str 5, "a crude sword"); a forged sword is not offered the forge again (`kernel/ts/test/durability.test.ts`).
- **Composition record.** Consumer: combat@1's player attack (`attack`, `attackProfile`), service@1 `transition` and the GameView service offer. Reads: the wield slot holder custody, the item's `WeaponProfile`, the entity fact rows and defaults, the fact bounds. Writes: `fact.assign` (existing op) on the weapon subject from combat and service; payment is B3's existing transfer. Events: the host's existing `fact_changed` (subject the weapon). Jobs: none new. Save rows: the existing `facts` section (W2 subject key); no new section. Reused: W2 entity facts, `assigned`, `bounded` and `ownership`, the B8 service query and payment, the `equipped` wield lookup (moved to `lookups.ts`), G4 use scripted actions with checks and W6 variants (the whole quality half). New: `WeaponProfile.durability`, the `repair` service benefit op, the owner `durability` and `durable`, `wear` and `broken`, two refusal keys, the W2 site walk admitting the two new fact fields; no foundation change, no new delta op, event, job or save section.

## Replenish (toolbox row 19b)

[Toolbox row 19b](../MECHANICS-TOOLBOX.md#ranked-toolbox): the owner's ask (2026-10-11) for regrowth plus a general restocking mechanic. [Declarations](cartridge.md#replenish-declarations) govern it; the PM brief is in Beads `loka-kgd.85` (2026-10-12). No item is minted: a due job moves authored, conserved items from a reserve holder to a target holder up to a cap, so harvest regrowth, shop restock and refilled chests are custody, and saves, receipts and conservation need no new item kind. The cartridge owns every number (cap, count, interval; [owner decision](../decisions/owner-decision-world-parameters-2026-10-02.md)).

- **Declaration.** A top-level `replenish` section, keyed like `populations`; each entry `{items, from, to, cap, count, every}`: `items` an identity set of authored item refs (as `harvest.items`); `from` and `to` each an `ItemLocation` (room, npc or item; not `template`); `cap`, `count` and `every` integers of at least 1, `every` in clock units.
- **Job.** One pending `job {kind: "replenish", key}` per entry, first due at the world's start clock plus `every`. A fresh world seeds them after the calendar job (`firstJobs`, `kernel/ts/src/mechanics/schedule/daily.ts`), in DefinitionRefString order, so a cartridge without `replenish` mints the same ids as before.
- **Run.** schedule@1's `run_job` (`runReplenish`, `kernel/ts/src/mechanics/containment/job.ts`) counts `held`, the entry's items directly in `to` (`selected`, `kernel/ts/src/mechanics/containment/stock.ts`, one query step per listed item), then moves `min(count, cap - held, free)` of its items directly in `from`, where `free` is the target's declared capacity less everything directly in it (one query step per container row, as a shop's Sell; unbounded without a capacity), lowest EntityId first, by `entity.transfer` in one writer group. It completes the job and schedules the next at its due time plus `every`, a fixed grid. A next due time the same advance also crosses runs as its own drain step (`next`, as `scheduledJob`'s crossed hour), so a long wait runs every interval once. An empty reserve or a full target, by `cap` or by its capacity, moves nothing and still reschedules, so a run never faults and time always advances.
- **Harvest.** A harvest item that a replenish entry lists and whose `to` is the detail's room may start in any authored holder (the [B5](#s9-infirmary-herbs-b5-selected-contract) stock check otherwise asks for the room); Harvest still selects only items directly in the room.
- **Host.** Unchanged: the elapsed host stops at every pending job but the calendar job (`boundary`, `mobile/authority/local-story/elapsed.ts`), so each interval runs once however an absence is chunked.
- **Silent.** No narration and no event: a refill shows only as the holder's contents, and the Book never promises a regrowth time ([book-ui.md](book-ui.md)).
- **Known limits.** A finite reserve is the lifetime supply unless a [decay](#decay-toolbox-row-41) `item.move` (row 41) sends items back into it: a sealed room is then both the decay sink and the reserve. No `when` gate yet. The reserve is any authored holder; a sealed room, which `reach.ts` lists unreachable, keeps it out of play. `cap` counts only listed items; a player's Put or Sell can fill the target's capacity with others, which then holds the refill back.
- **Opt-in.** `replenish` is optional. The compiler and the kernel refuse a `template` location, a holder with no entity (a spawn-template NPC or a template item), an item holder that is not a container, an item `to` when any listed item is a container (it may be or hold `to`: a containment cycle), or `from` equal to `to` (SCHEMA_VIOLATION) and an unresolved item or holder (UNRESOLVED_REFERENCE). A cartridge without it keeps its bytes, hash, ids, receipts and GameView; Chapter 1 declares none.
- **Book.** No new element and no line; the holder's contents list already shows the refill.
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) holds: due times are on the logical clock. No new save section, op or event.
- **Sampler.** `cartridges/replenish_sampler`: the mine's `seam` harvests `ore_01`..`ore_05` (no tool); the mine holds `ore_01` and `ore_02`; the sealed store holds `ore_03`..`ore_05`, a stone and a crate holding `apple_01`; a trader in the mine holds nothing. `seam_regrowth` `{items ore_01..05, from store, to mine, cap 2, count 1, every 3600}`; `shelf` `{items [apple_01], from crate, to trader, cap 1, count 1, every 3600}`. Harvested twice at 0 the seam refuses `not_found`; at 3600 the mine holds 1 ore and the store 2; at 7200 2 and 1; at 10800 still 2 and 1; one wait from 0 to 10800 ends the same. Unharvested, at 3600 the mine holds 2 and the store 3. At 3600 the trader holds `apple_01` and the crate is empty. The stone never moves (`kernel/ts/test/replenish.test.ts`).
- **Composition record.** Consumer: schedule@1 `run_job`; Harvest, shops and the GameView read the result unchanged. Reads: containers. Writes: `entity.transfer`, `job.complete`, `job.schedule` (existing ops). Events and save rows: none new. Reused: `selected`, `firstJobs`, the crossed-step drain (`next`), `ItemLocation`, the job row. New: the `replenish` section, its job kind, `firstReplenish` and `runReplenish`, the harvest stock allowance; no foundation change.

## Replenish on an event (Homestead hs-1)

[Homestead](../MECHANICS-TOOLBOX.md#ranked-toolbox) row hs-1 (Beads `loka-5m0u`): a reaction can run a [replenish](#replenish-toolbox-row-19b) entry's move at once, so a dig, a watering or a delivery refills a holder without waiting for the interval.

- **Step.** The [reaction@1](#reaction1-kerneltssrcmechanicsreactionts) step `{op: "replenish.run", key}`, `key` a `replenish` entry (DefinitionRef). It runs one move of the entry's body (`replenishStep`, `kernel/ts/src/mechanics/containment/job.ts`, sharing `runReplenish`'s `transfers`): `min(count, cap - held, free)` of its items from `from` to `to`, lowest EntityId first, by `entity.transfer` in the root command's group for an item the root command moved (`moverGroups`, `runtime/proposal.ts`), else in the group an earlier write of the same advance gave the item (the [row 41](#decay-toolbox-row-41) holders join; a status holder's group is no container write, so the root's comes first), else in the delivery's writer group. Known limit: `merge` and `joinEarlier` do not relabel the root's groups, which matters only once a root command both moves an item and advances time (`ponytail:` note at `P.roots`). It completes and schedules no job (the entry's own job keeps its due time), emits no event, and does nothing when nothing fits (target at cap, full, or reserve empty).
- **Opt-in.** `replenish.run` is optional. An unknown `key` is UNRESOLVED_REFERENCE at the step's `key`; a rule with `after` refuses it (SCHEMA_VIOLATION at the step's `op`, [FD1](#delayed-reactions-toolbox-row-fd1)); a second step with the same `key` in one rule is DUPLICATE_DEFINITION at that step's `key` (both from the compiler). Chapter 1 declares none.
- **Book.** No new element and no line; the holder's contents list shows the refill.
- **Earlier steps.** The step reads the containers as the rule's earlier steps leave them: it never picks an item one of them moved away, nor overfills a holder one of them filled.
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) holds: the step reads no clock. No new op, event, job kind or save row.
- **Realm seams.** 1 Actor met (the step reads no actor; the delivery's actor is [RS-4](#reaction1-kerneltssrcmechanicsreactionts)'s). 2 Reactions met (no subject read: the entry names both holders). 3 Credit n/a. 4 Time met (no clock). 5 Scope met (world state, public audience). 6 to 9 n/a. This row adds no new single-player assumption.
- **Sampler.** `cartridges/replenish_sampler` is unchanged; the tests add a `dig` scripted action and a `custom_event` reaction running `replenish.run seam_regrowth`. Harvested twice at 0, the first dig leaves mine 1 and store 2, the second 2 and 1, the third nothing; the timed job at 3600 then moves nothing.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: Homestead rows (watering, feeding, deliveries). Reads: containers. Writes: `entity.transfer` (existing op). Events, jobs and save rows: none new. Reused: `runReplenish`'s move body, the row 41 holders join, reaction@1. New: the `replenish.run` step, `replenishStep`, its join to the root command's moves (`moverGroups`), and the repeated-key refusal. Missing invariant: none.

## Farming (Homestead hs-2)

Homestead row hs-2 (Beads `loka-kgd.108.1`): put a seed in a bed, read its growth stages, water it, harvest the crop. Content only on [hs-1](#replenish-on-an-event-homestead-hs-1); no engine change.

- **Sow.** A bed is a container item too heavy to carry. Putting `seed_01` in it fires the `sow` reaction (`item_acquired`, subject the holder): in spring (`sky season`) and when the holder is not a body (`not has_item seed_01`, so a Take back starts nothing), it cures `withered`, applies the bed's growth status (86400 s), stamps `sown_at` ([FD1](#delayed-reactions-toolbox-row-fd1)) on the holder and moves the seed from either bed to the sealed midden (`replenish.run spent_furrow`, `spent_plot`), so the seed cannot be taken back and sown again: one sowing, at most one crop. Each bed is `immune` to the other bed's status, and the sack and the seller to both, so one sow rule serves every holder.
- **Stages.** Description variants on the bed: "heavy heads" from `time_since sown_at` 64800, "green shoots" from 3600, each gated on the bed's growth status, so a harvested or withered bed reads its base text again.
- **Water.** A use scripted action per bed (`water_furrow`, `water_plot`; tool tag `liquid_holding` with water), offered only while the bed's growth status is active; it emits a custom event whose reaction stamps `watered_at` on that bed.
- **Harvest.** On the growth status's expiry, `ripen_<bed>` (when `watered_at` is under 43200 s old) runs `replenish.run` of one turnip from the sealed larder into the bed; `wither_<bed>` (the inverse `when`) applies the permanent `withered`. Water at sowing + 43200 withers (`time_since` is 43200 at expiry), at + 43201 ripens.
- **Seed cycle.** The timed replenish `seed_return` moves the seed from the midden to the seed sack every 172800 s from world start (a day growing, a day fallow), so the brief's acceptance (the seed in the midden at sowing + 86400) holds for a sowing at the start clock. The `item` filter names an instance, so N seeds need N entries.
- **Owned plot.** The plot's put and get locks read the `owns_plot` entitlement sold by the seller's `buy_plot` service; the furrow is public.
- **Deviations from the brief.** (a) Water is one scripted action and one reaction per bed: a scripted action outcome refuses `fact.stamp` (SCHEMA_VIOLATION `unknown_variant`), a scripted action `fact.assign` plus a reaction rewriting that fact faults `conflicting_write`, and a `custom_event` reaction's subject is the actor's body, so one rule cannot name the bed. (b) The closed tag set has no `furrow` tag, so Water's policy reads the growth status instead. (c) Growth statuses, ripen and wither rules and replenish entries are per bed; `sown_at` names no item.
- **Known limits.** Three turnips: after three harvests the larder is empty and ripening moves nothing. The seed's return follows the world clock, not the sowing, so a seed sown late in a cycle is back in the sack early and may be sown in the other bed while the first still grows. Re-sowing a bed that still grows refreshes its status's end and restamps `sown_at`. Each `crop_` and `spent_` entry is also a timed job; `every: 1000000000` keeps it out of play for about 31 years of game time, after which one run moves a turnip into each empty bed (no reaction-only entry exists). `withered` is permanent: no tick, end or job (`status/shared.ts`), so it schedules nothing; the next sowing cures it. Any holder that can acquire the seed needs both growth statuses in `immune` (sack, seller, the other bed); the corpse templates and any new container lack them and would ripen or wither a bed if they took the seed in spring. At one time a bed's expiry runs before `seed_return` ([order of one instant](protocol.md#order-of-one-instant)); `seed_return` writes only the seed and ripen and wither never touch it, so neither changes the other.
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) met: stages derive from `time_since`, the season from the calendar; nothing ticks growth. The status's hourly tick is schema-required (`tick_every`); a bed holds no `hp` pool. [Trap 11](../MECHANICS-TOOLBOX.md#traps) met: the status rows hold real state (growing, withered).
- **Realm seams.** 1 Actor met (Put, Water and Take read the command's actor; bed facts are entity facts). 2 Reactions met (subjects: the bed that acquired the seed, the expiring status's holder). 3 Credit n/a. 4 Time met (game seconds; the season derived). 5 Scope met (world state; the field is shared-world, audience public). 6 n/a. 7 Ownership met: the plot is exclusive by entitlement (put and get locks), moves by no one (20000 g over the 5000 g carry), and no theft verb reaches it. 8 and 9 n/a.
- **Book.** No new element and no line.
- **Sampler.** `cartridges/farm_sampler`; tests `kernel/ts/test/farm.test.ts`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: Homestead rows (animals, cooking). Reads: containers, status rows, entity facts, the calendar season, the entitlement fact. Writes: existing ops only (`status.transition`, `fact.assign` from `fact.stamp`, `entity.transfer` from `replenish.run`). Events, jobs and save rows: none new. Reused: reaction@1, FD1's `fact.stamp` and `time_since`, row G3 item statuses and `immune`, row 19b replenish and hs-1's `replenish.run`, use scripted actions, description variants, calendar, locks, service entitlement. New: nothing in the engine. Missing invariant: none.

## Fishing (Homestead hs-3)

Homestead row hs-3 (Beads `loka-kgd.108.3`): cast a rod at water; what bites depends on the hour and the weather. Content only on [hs-1](#replenish-on-an-event-homestead-hs-1); no engine change. The randomness is the scripted action's luck check only: no catch table and no rarity table, and no [row 9](#random-encounters-toolbox-row-9) per-plan RNG.

- **Water.** The pool is an item on the bank, too heavy to take (1000000 g against `carry.max_grams` 5000), tagged `water`.
- **Cast.** The use scripted action `fish` (label "Cast at"): tool `{tag: rod}` held in hand, target `has_tag water`, `check {kind: luck, chance: 50}`, `cooldown` 600, `duration` 60. Success emits the custom event `bite`; failure moves nothing and narrates "Nothing bites". The cooldown starts on either outcome.
- **Catch.** Three reactions on `custom_event {custom: bite}`, each with its own `replenish.run` key (the compiler refuses two steps with one key in one rule): `trout` when `time_window` 6 to 18, `eel` when not, `salmon` when `sky {weather: rain}`. Each entry moves one fish from the sealed larder to the bank, cap 1. The rules read the clock at the cast's start, before its 60 s: a cast at 17:59:30 lands a trout. A rainy morning lands a trout and the salmon; a rainy night the eel and the salmon. Catching is Take.
- **Stock loop.** Take applies `spoiling` (86400 s) to the fish; on its expiry `item.move` ([row 41](../MECHANICS-TOOLBOX.md#ranked-toolbox)) puts it in the midden, and the timed entry `restock` moves every fish there back to the larder each midnight (every 86400 s, cap 4). The catch is bounded by the larder: with both trout taken and unspoiled, a passing day cast lands nothing.
- **Deviations from the brief.** (a) The tag `rod` is new in the closed `Tag` set (`protocol/entity.schema.json`, with its `Resistances` member, as every tag), so a wooden stick, bench or shield never fishes. (b) The scripted action key is `fish`: `cast` collides with the spell verb (DUPLICATE_DEFINITION at `actions/cast`). (c) Fish are not edible: an eaten fish stays in its consumed holder and `item.move` would not return it.
- **Known limits.** Each catch entry is also a timed job; `every: 1000000000` keeps it out of play for about 31 years of game time (as hs-2). The entry draws in its holder's order, not its `items` order (trout_02 lands first). Take reapplies `spoiling`, and a reapplied status refreshes its end (`status/shared.ts`), so dropping and retaking a fish (or putting it in the sack and taking it out) restarts its day; the reaction condition cannot read the item's own status, so a fix is an engine change. A fish landed and left on the bank never spoils and is never restocked.
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) met: the windows and weather derive from the clock and the world id; nothing ticks for them. Spoiling's tick (`tick_every` 43200, `hp` -1) is schema-required; a fish holds no `hp` pool.
- **Realm seams.** 1 Actor met (the cast reads the command's actor). 2 Reactions met (the `custom_event` subject is the actor's body; the moves name their holders). 3 Credit n/a. 4 Time met (clock-derived windows and weather). 5 Scope met (the bank stock is world state, audience public). 6 to 9 n/a.
- **Book.** No new element: the rod's Item page lists "Cast at" the pool.
- **Sampler.** `cartridges/fishing_sampler`; tests `kernel/ts/test/fishing.test.ts`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: Homestead rows (cooking). Reads: the held tool and target tags, the RNG for the luck check, the clock hour, the derived weather, containers. Writes: existing ops only (`cooldown.start`, `time.advance`, `entity.transfer` from `replenish.run` and `item.move`, `status.transition`). Events, jobs and save rows: none new. Reused: G4 use scripted actions, checks and cooldowns, `event.emit` and reaction@1, row 19b replenish and hs-1's `replenish.run`, calendar `time_window` and `sky`, G3 item statuses, row 41 `item.move`. New: nothing in the engine. Missing invariant: none.

## Animals (Homestead hs-4)

Homestead row hs-4 (Beads `loka-kgd.108.2`): hens in an owned pen; fill the trough; fed hens lay; they breed to a cap. One species; no chicks (a birth is a hen). Content only on [hs-1](#replenish-on-an-event-homestead-hs-1); no engine change.

- **Pen.** The pen's `enter` lock ([G7](#access-locks-toolbox-row-g7)) reads the `owns_pen` entitlement sold by the seller's `buy_pen` service ([row 24](#property-and-bank-toolbox-rows-24-and-25)); a stranger's move is `permission_denied`.
- **Flock.** Population plan `hens`: home pen, area pen and coop, cap 4, `floor` 2, `replacement_delay` 86400, `birth_when` `population_count hens at_least 2`, `wander_when` never (hens stay in the pen). Two hens at genesis.
- **Feed.** Putting `grain_01` in the trough fires `feed` (`item_acquired`, subject the holder; `when` `not has_item grain_01`, so a Take in the pen feeds nothing; a Drop emits `item_dropped` and never triggers it; `give_allowed: false` refuses any Give of the grain, so neither the seller nor a hen can acquire it that way): `status.apply fed` with `co_present` (every NPC in the trough's room, [W21](#fear-and-morale-for-npcs-toolbox-row-w21) `eventRooms`, so the trough lies directly in the pen) and `replenish.run spent_grain` (trough to the sealed midden) in the same advance. The timed replenish `grain_return` moves the sack back to the yard every 86400 from world start.
- **Lay.** `fed` lasts 86400 with a tick every 14400; each `status_ticked` runs `replenish.run eggs` (one of `egg_01..06` from the sealed larder to the nest, cap 3). Eggs are edible. The nest's put lock is never open, so a player cannot stock it.
- **Deviations from the brief.** (a) Targets: day 2, night 4 (20:00 to 06:00), not 2 and 2. A birth fills only slots at or under the current target (`population/open.ts` `open`), so 2 and 2 never births slots 3 and 4; with night 4 they are born at the night boundary C0+43200 (C0 = 08:00). (b) Eggs: each fed hen's tick lays, so two hens give 2 eggs at C0+14400 and the cap of 3 from C0+28800, not 1, 2, 3. (c) `area [pen, coop]`: the compiler needs two rooms in a population area. (d) `time_policy real_elapsed`: an edible's `mv` needs regen, and regen needs it.
- **Known limits.** Floor 2 ([Trap 10](../MECHANICS-TOOLBOX.md#traps)): a floor slot is due at its death, not after `replacement_delay` (`death/sequence.ts` `delay`), and the next hourly settle refills it, so slots 1 and 2 never wait 86400 and killing a starting hen does not strand the flock; only born hens (slots 3 and 4) wait `replacement_delay`, and a born hen whose due falls in the day waits for the night target. With the floor, `birth_when` never sees fewer than two hens after the hour. Both corpse templates carry the nest's never-open put lock, so a Put of the grain into a corpse is refused (the trigger has no holder filter and no policy leaf names an item's location); no item faucet, as the eggs are six and the nest capped. Six eggs: once eaten or taken, the larder is empty and laying moves nothing. Each refill spawns a feather bundle and nothing removes feathers (a slow faucet). `spent_grain` and `eggs` are also timed jobs; `every: 1000000000` keeps them out of play (as [farming](#farming-homestead-hs-2)).
- **Traps.** [Trap 2](../MECHANICS-TOOLBOX.md#traps) met: no hunger simulation; `fed` is one status from one Put. [Trap 10](../MECHANICS-TOOLBOX.md#traps): see Known limits. [Trap 11](../MECHANICS-TOOLBOX.md#traps) met: `fed` holds real state (its ticks lay).
- **Realm seams.** 1 Actor met (Put reads the actor; the plan job stores nothing per character). 2 Reactions met (`fed` lands on the trough event's co-present NPCs; eggs name holders; the tick's subject is the hen). 3 Credit n/a (no payout). 4 Time met (game seconds; night from the calendar). 5 Scope met (hens and eggs are public world state; births are once per world). 6 n/a. 7 Ownership met: the pen is exclusive by entitlement and moves by no one. 8 n/a. 9 Shared-world met: one flock per world, no per-character copy.
- **Book.** No new element and no line.
- **Sampler.** `cartridges/pen_sampler`; tests `kernel/ts/test/pen.test.ts`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: Homestead rows (cooking eggs). Reads: containers, status rows, population slots, the calendar hour, the entitlement fact. Writes: existing ops only (`status.transition`, `entity.transfer` from `replenish.run`, `population.slot`). Events, jobs and save rows: none new. Reused: reaction@1, W21 `co_present`, row 1 status ticks and `status_ticked`, row 19b replenish and hs-1's `replenish.run`, the population plan with W12 `population_count`, G7 locks, row 24 entitlement, food `edible`. New: nothing in the engine. Missing invariant: none.

## Group primitive (toolbox row G8)

[Toolbox row G8](../MECHANICS-TOOLBOX.md#ranked-toolbox): "leader, members, co-move, shared credit"; its sampler: "two followers move with the leader; leaving the group stops the follow". [Declarations](cartridge.md#group-declarations) govern it; the PM brief is in Beads `loka-kgd.115` (2026-10-12). It reconciles [row 6b](#npc-vs-npc-damage-allies-and-kill-credit-toolbox-row-6b)'s static ally list with a dynamic relation; [row 22](../MECHANICS-TOOLBOX.md#ranked-toolbox) (hirelings) builds on it.

- **Membership.** `world.group {member}`: `member` names a bool [row W2](#entity-and-pair-facts-toolbox-row-w2) pair fact (`per_subject: true`, scopes `["player"]`). An NPC is in the character's group while that fact is true for (NPC, character); the character is the leader (`member`, `kernel/ts/src/mechanics/escort/shared.ts`). Join and leave are content: a dialogue's `fact.assign` at the speaker, or a reaction's. Nothing stored is new.
- **Co-move.** When Move, Flee or a transport moves the body, every living NPC directly in the source room whose member fact is true moves to the same destination in the same writer group, in EntityId order: one `entity.transfer` each, from `travel` (`kernel/ts/src/mechanics/escort/shared.ts`), the place [escort@1](#escort1) already moves its NPC. A member elsewhere stays put (no fault, no write) and follows again once co-located. The escorted NPC is skipped by the group walk, so it moves once. A ridden [mount](#mounts-toolbox-row-43b) moves after the escort and before the members, also once.
- **Shared credit and fighting.** A member counts as an ally of its leader's character: `ally` (`kernel/ts/src/mechanics/combat/shared.ts`) takes the character and is true for a listed ally or a member. Attack on a member is refused `invalid_target` and the GameView offers no Attack on it. The ally that strikes each round (`allyOf`) is the first listed ally living in the encounter room, else the first member there (EntityId order) with an `attack`; one ally turn per round, so the round's eight-draw budget is unchanged. Party credit follows (`entity_died` credits the character for a member's kill).
- **Credit contract** ([Realm seam 3](../decisions/owner-decision-realm-seams-2026-10-13.md)). Story default: the credited character is the encounter's (`combat/credit.ts:122-123`; `ally` in `combat/shared.ts:75`; `encounter.character_id` comes from the command), and a kill counts when its body, a listed ally or a G8 member made it. Realm kinds, named and not built: `party` (every member character is credited) and contested (first damage or last hit). A cartridge chooses a kind through a `world.group` field; a row that pays a shared act states its credit rule in one line.
- **Death.** A player's death writes nothing for the group: membership survives and the body returns alone.
- **Known limits.** Members ride free and pass every exit the leader passes, with no `entity_entered_room` (the escort precedent); a schedule or wander still moves a member; NPC-led groups and parties wait for the Realm; members take no combat damage (row 6b).
- **Opt-in.** `world.group` is optional. A cartridge without it keeps its bytes, hash, receipts and GameView; Chapter 1 declares none.
- **Book.** No new element: the room list shows who came along. A "follows you" line is not built (as for escort; designer question parked).
- **Traps.** None applies: no new job, event, save row or status.
- **Sampler.** `cartridges/group_sampler`: a yard with a road north. Ada and Bram offer the dialogues `join` (`in_group` true) and `leave` (false); Cole never joins. Bram strikes for a sure 1 (`attack` chance 100, damage 1), as does the player; a goblin in the yard has 2 HP and never hits, and its death sets `goblin_slain` (`world.death_credit`). Ada and Bram join and the player moves north: both are in the road, Cole in the yard; Ada leaves and the player moves south: Bram follows, Ada stays. With Bram a member the goblin dies in round 1 and `goblin_slain` is true; without him it is at 1. Attack on Bram is refused `invalid_target` and not offered (`kernel/ts/test/group.test.ts`).
- **Composition record.** Consumer: `travel` (Move, Flee, transport), the ally turn, Attack admission, the GameView Attack offer, death credit. Reads: the member fact (W2 pair fact rows and default), presence, life. Writes: `entity.transfer` (existing op) for each co-located member. Events, jobs, save rows: none new. Reused: W2 pair facts and `value`, `npcsIn`, escort's `travel`, row 6b's ally turn and party credit. New: `world.group`, the `member` query, member-aware `ally` and `allyOf`; no foundation change.

## Random encounters (toolbox row 9)

[Toolbox row 9](../MECHANICS-TOOLBOX.md#ranked-toolbox): random encounters, the RNG draw a per-plan option so RNG-free ecology plans and encounter plans never share a plan; its sampler: "road room spawns a bandit 1 in 4 per hour, capped at one". [Declarations](cartridge.md#encounter-declarations) govern it; the PM brief is in Beads `loka-kgd.117` (2026-10-12). An encounter is a [C3 population plan](#c3-bounded-living-hounds-selected-contract) with a chance per opportunity; the cartridge owns the chance and the rate ([owner decision](../decisions/owner-decision-world-parameters-2026-10-02.md)).

- **Declaration.** A `PopulationPlan` may declare `chance`, an integer 1 to 100 (a percent, as a loot drop's `chance`). A plan with `chance` is an encounter plan; a plan without it is an ecology plan, RNG-free as before. The one field decides; no plan has both behaviors.
- **Genesis.** An encounter plan births nothing at world creation: every slot starts at generation 0 with no member, as a slot above the genesis target does (`initialOps`, `kernel/ts/src/mechanics/population/shared.ts`). Its first plan job is scheduled as an ecology plan's.
- **Opportunity.** A plan occurrence at a wander boundary (a crossed sub-step included, [loka-6ql4](#c3-bounded-living-hounds-selected-contract)) that is not suppressed and has at least one eligible slot (`open`, `kernel/ts/src/mechanics/population/open.ts`: slot within the target, no living member, its replacement due reached, [not written at this instant](#slot-written)). Each opportunity draws exactly one `uniform(state.rng, 100, 8)` (`encounter`, same file); a roll below `chance` births the first eligible slot only, one birth per opportunity even when `cap` is above 1. No eligible slot draws nothing. An occurrence off the wander boundary (a replacement due, a night boundary off the hour) and the suppression resume never birth and never draw.
- **RNG.** The drawn state returns with the plan job's decision (`accepted`), so a later crossed sub-step of the same advance draws from it (`kernel/ts/src/runtime/proposal.ts`).
- **Members.** Combat and death of an encounter member are unchanged: a dead slot keeps `replacement_delay`, then waits for a boundary draw. Wandering is unchanged.
- **Silent.** No narration and no event beyond a birth's: the member appears in its room's list.
- **Known limits.** No aggression: an encounter member fights only when attacked, as a hound. One NPC, item and corpse per plan (no weighted tables) and one chance per plan (not per room).
- **W12 forward rule (M12).** W12's `population_count` may name an encounter plan wherever a policy is allowed, except inside a population plan's own birth or wander `when`; W12's `when`, `prey` and floor are refused on an encounter plan, which is never part of an RNG-free ecology chain. Ecology plans read only ecology plans.
- **Opt-in.** A plan with `chance` is optional. A cartridge without `chance` keeps its bytes, hash, ids, receipts and behavior; Chapter 1's `fen_hounds` declares none.
- **Book.** No new element and no line.
- **Traps.** No new job kind, save row, op or event; the opportunity is on the logical clock.
- **Sampler.** `cartridges/encounter_sampler`: a road and a crossroads, start hour 8; `bandits` `{home road, area [road, crossroads], cap 1, day_target 1, night_target 1, night_start 20, night_end 6, replacement_delay 3600, wander_interval 3600, chance 25}`. A fresh world holds no bandit. From RNG `[1,2,3,4]` one hour rolls 20 and births a bandit in the road (RNG `[7,0,1026,12288]`); the next hour has no eligible slot and draws nothing. From `[1,1,1,1]` one three-hour advance rolls 60, 60, 20 and births at the third boundary (RNG `[2560,513,262145,5242880]`). From `[1,7000003,1,1]` two hours roll 25, 25 and birth nothing (`kernel/ts/test/encounter.test.ts`).
- **Composition record.** Consumer: `runPopulation` (schedule@1 `run_job`); the `.107.7` fight matrix and W12 read the plan. Reads: `plan.chance`, slot rows, the wander boundary, `state.rng`. Writes: `state.rng`; births through the existing `birthSlot` ops. Events, jobs, save rows: none new. Reused: the population plan, `births`, `wanders`, `uniform` (as row 8's `rollDrops`). New: the `chance` field, `eligible` and `encounter`, the genesis condition; no foundation change.

## Hireling orders (toolbox row 22a)

[Toolbox row 22](../MECHANICS-TOOLBOX.md#ranked-toolbox): "hire, follow, stay, attack, guard"; its sampler slice here: "hire a guard; stay blocks following; attack order joins combat". The M10 plan splits the row: 22a (this section) is orders; 22b is wages, loyalty and the hire fee. [Declarations](cartridge.md#group-declarations) govern it; the PM brief is in Beads `loka-kgd.116` (2026-10-12). It builds on the [group primitive](#group-primitive-toolbox-row-g8): a hireling is a group member.

- **Hire.** Hire is membership: the member fact true; dismiss is the member fact false ([G8](#group-primitive-toolbox-row-g8), unchanged). A dismiss resets nothing by engine rule; content that wants a re-hire to start following and holding assigns the order facts false in the dismiss choice.
- **Orders.** `world.group` may declare `stay` and `fight`, each a bool pair fact like `member`. An order is a dialogue choice whose `steps` `fact.assign` one of them at the speaker, as a join does. The engine knows no order names; the authored set is: stay (`stay` true), follow (`stay` false), attack (`fight` true), hold (`fight` false), guard (`stay` and `fight` true, one choice with two assigns). Every choice stays offered; there is no per-choice condition.
- **Following.** Move, Flee and transport bring a member (`travel`, `kernel/ts/src/mechanics/escort/shared.ts`) only while its `stay` fact is not true for (NPC, character). Without `stay` declared every member follows (G8).
- **Fighting.** With `fight` declared, a member takes the ally turn (`allyOf`, `kernel/ts/src/mechanics/combat/shared.ts`) only while its `fight` fact is true; without it every member with an attack may (G8). A listed ally (`world.combat.allies`) reads neither fact. The attack order joins the player's fights; it never opens combat on a target.
- **Still an ally.** Membership alone keeps the NPC an ally (`ally` unchanged): a holding or staying hireling is still refused as an Attack target (`invalid_target`), offered no Attack in the GameView, and credits kills to the party.
- **Guard.** Guard is stay plus fight: the hireling holds its room and fights in any encounter the character has there. _Known limit:_ no guard job and no aggression; a guard starts no fight, and NPCs attack only as before.
- **Known limits.** Carried from G8: members take no combat damage; a schedule or wander still moves a staying member.
- **Opt-in.** `world.group` with `stay` or `fight` is optional; a group with `member` only stays at 1.70. A cartridge without them keeps its bytes, hash, receipts and GameView; Chapter 1 declares none.
- **Book.** No new element and no [Book UI](book-ui.md) change: orders are dialogue choice labels; the room list shows who came along.
- **Traps.** None applies: no new job, event, save row or status.
- **Sampler.** `cartridges/hireling_sampler`: a yard with a road north. The player strikes for a sure 1. Hal (5 HP, a sure 1) is in the yard; his dialogue offers hire, dismiss, stay, follow, attack, hold and guard over the pair facts `hired`, `staying` and `fighting` (default false); dismiss assigns all three false. A goblin in the yard has 2 HP and never hits; its death sets `goblin_slain`. Hired, Hal follows the player north; told to stay, he stays in the yard; told to follow, he comes along again. Hired but holding, he takes no ally turn and the goblin is at 1 after round 1; ordered to attack, the goblin dies in round 1 (1 + 1) with `combat.ally_hit`. Guarding, he stays in the yard while the player walks north and back, then kills the goblin with the player in round 1. Holding, he is still refused as an Attack target and only the goblin is offered (`kernel/ts/test/hireling.test.ts`).
- **Composition record.** Consumer: `hireling_sampler`; later row 22b wages (reads `member`) and W9 sleep (combat). Reads: the `member`, `stay` and `fight` pair facts at (character, NPC). Writes: nothing new (the dialogue `fact.assign` already writes pair facts). Events, jobs, save rows: none new. Reused: G8 `member`, `travel` and `allyOf`, W2 pair facts, dialogue choices. New: two optional `world.group` fields, a fact parameter on `member`; no foundation change.

## Hireling wages (toolbox row 22b)

[Toolbox row 22](../MECHANICS-TOOLBOX.md#ranked-toolbox)'s sampler line: "daily wage settles once; unpaid guard leaves". Row 22b adds the hire fee and the recurring wage that [hireling orders](#hireling-orders-toolbox-row-22a) deferred. [Declarations](cartridge.md#group-declarations) govern it; the PM brief is in Beads `loka-kgd.118` (2026-10-12). The cartridge owns every number (fee, wage, interval; [owner decision](../decisions/owner-decision-world-parameters-2026-10-02.md)). Loyalty stays an authored [W2](#entity-and-pair-facts-toolbox-row-w2) pair fact; the engine stores none.

- **Hire fee.** A hire choice may declare `lesson_payment {to, resource, amount}`, the existing player-to-speaker payment (`choicePayment`, `kernel/ts/src/mechanics/dialogue/payment.ts`), without a `skill.acquire` step. A player who cannot pay is refused `insufficient_resource` before any write, so a broke player is not hired.
- **Declaration.** `world.group` may declare `wage {resource, amount, every}`: `resource` a conserved resource (gain 0, no regen: what `transfer` accepts), `amount` and `every` integers of at least 1, `every` in clock units.
- **Job.** A cartridge with `wage` gets one pending `job {kind: "wage", key: "group"}`, first due at the world's start clock plus `every`, seeded after the replenish jobs (`firstJobs`, `kernel/ts/src/mechanics/schedule/daily.ts`), so a cartridge without `wage` mints the same ids as before. Wages run whether or not anyone is a member.
- **Run.** schedule@1's `run_job` (`runWage`, `kernel/ts/src/mechanics/escort/job.ts`) walks, in EntityId order, every living NPC whose member fact is true for (NPC, character). It pays each `amount` from the player's body to the NPC against a running balance, one `resource.adjust` per side threaded through the decision's levels (two `transfer` calls from one purse would both write the same `from`): the paid members are the longest EntityId-order prefix the balance covers (player value less `amount` stays at least its minimum, and the NPC's row takes `amount` without passing its maximum). Payment is all or nothing per member. Every living member not paid has its member fact assigned false at (character, NPC); its `stay` and `fight` facts and its room are untouched, so a re-hire restores its old orders. A dead member is skipped, neither paid nor dismissed. The run completes the job and schedules the next at its own time plus `every`, a fixed grid; a next due time the same advance also crosses runs as its own drain step (`next`, as [replenish](#replenish-toolbox-row-19b)'s), so each due settles exactly once however an absence is chunked.
- **Host.** Unchanged: the elapsed host stops at every pending job but the calendar job (`boundary`, `mobile/authority/local-story/elapsed.ts`). The member's `fact_changed` is the host's, as for any job's `fact.assign`.
- **Silent.** No narration, no notice and no new event: the player sees coins drop and the hireling stop following.
- **Known limits.** No notice when a hireling leaves. The grid is the world's, not the hire's: a hire just before a due pays a full wage at once. One wage for every member. The wage job pays the group of the one admitted character (`admitted`, `kernel/ts/src/runtime/decision.ts`): a wage job row stores no character; the Realm stores its payer in the row. A hireable NPC without a row for the wage resource can never be paid and leaves at its first wage (no loader check: the loader cannot know who is hireable). The balance ledger reports the wage under `coins.unclassified`.
- **Fresh row.** A world starting at clock 0 still births the player body's row of the wage resource at its start (`started`, `kernel/ts/src/runtime/fresh.ts`, beside a shop's, the service and transport currencies and, since row 35, a dialogue `lesson_payment` or `payment` currency), since `transfer` and the wage need a real row; the hireling's row is its authored `resource_starts`.
- **Opt-in.** `world.group.wage`, or a `lesson_payment` without `skill.acquire` is optional. A cartridge without them keeps its bytes, hash, ids, receipts and GameView; Chapter 1 declares none.
- **Book.** No new element and no line.
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) holds: due times are on the logical clock. One new job kind; no new save section, op or event.
- **Sampler.** `cartridges/hireling_sampler` gains `coins` (minimum 0, maximum 100, start 10, gain 0), Hal's `coins` row at 0, a hire fee of 3 coins to Hal and `wage {coins, 3, 86400}`. Hired, the player holds 7 and Hal 3; a player with 2 coins is refused. A day later 4 and 6; two days 1 and 9; at the third day 1 cannot pay 3: Hal is no longer hired and stays in the yard when the player walks north, and a fourth day changes nothing. One delivery straight to two days pays exactly two wages. Never hired, two days change nothing and the job is still pending. With two hirelings and 4 coins at a due, the lower EntityId is paid and the other leaves. A dead hireling is skipped and stays hired (`kernel/ts/test/hireling.test.ts`).
- **Composition record.** Consumer: `hireling_sampler`; later W2 loyalty content and the F-series balance tools. Reads: `world.group.{member, wage}`, the member pair facts, the resource rows of the body and the members, life. Writes: `resource.adjust` (player, members), `fact.assign` member false, `job.complete`, `job.schedule` (existing ops). Events and save rows: none new beyond the job row. Reused: G8 and 22a `member`, B3 conserved rows and `adjust`, replenish's fixed grid and `next`, dialogue `lesson_payment`, elapsed delivery. New: the `wage` object, the `wage` job kind, `firstWage` and `runWage`, the relaxed lesson rule; no foundation change.

## Sleep (toolbox row W9)

[Toolbox row W9](../MECHANICS-TOOLBOX.md#ranked-toolbox): sleep vulnerability and dream hooks; its sampler: "sleeping in the fen takes double damage and wakes; after the hound kill the player dreams of hounds". The PM brief is in Beads `loka-kgd.119` (2026-10-12). It builds on [position@1](#position1-kerneltssrcrulespositionts); the double damage and the wake are [combat@1](#combat1--first-live-encounter-m6-a)'s (`world.combat.sleep_multiplier`), unchanged.

- **Cannot act.** While the actor's position is `sleeping`, the final [ActionSet](protocol.md#actionset-and-admission) keeps only the position verbs (every change between positions stays legal; Sleep again is the rule's `invalid_state`), look, wait and move (which [movement@1](#movement1-kerneltssrcmechanicsmovementrulets) refuses short of standing, water's captured free Up aside), plus the modal answers (dialogue `choose` and `close_choice`, a scene's `continue`), beside status reader 4's allow lists (`permits`, `kernel/ts/src/mechanics/status/permits.ts`, read by the ActionSet and the refusal). Every other command a sleeper sends is `invalid_state`, as in a fight. In an open encounter both filters apply, so a sleeper is offered Stand and Look only.
- **Never skips time.** Sleep advances no clock: only Wait and elapsed delivery pass time, as before. Recovery at the sleeping rate is [W1](#position1-kerneltssrcrulespositionts)'s, unchanged.
- **Provokes.** An accepted Sleep runs [G11](#standing-and-disposition-toolbox-rows-15-and-g11)'s entry engagement (`engage`, `kernel/ts/src/mechanics/disposition.ts`) on the sleeper's room in the same proposal: the first living, unengaged, hostile NPC with an `attack` and an `engage` line opens the encounter exactly as walking in does (first round at now + the interval, no draw, its engage line narrated; never in a sanctuary or a scene). Its ops share the position change's one writer group. Rest and Sit do not provoke. The first round then reaches the sleeper through the existing nonstanding skip, the multiplier and the wake. This is the PM's provisional answer to an owner question (Beads `loka-kgd.119`): it is one call in `kernel/ts/src/mechanics/position/rule.ts`, named by one test.
- **Dream.** None new. Sleep emits no `rested`, so a Rest-anchored [B9](#s10-lantern-rest-and-dream-b9-selected-contract) Dream (the retired chapter's inn dream) never starts on Sleep. A dream earned elsewhere is an authored `rested` reaction that applies a permanent [status](#status-effects-over-time-toolbox-row-1) whose applied line is the dream.
- **Known limits.** An NPC that walks in on a sleeper does not engage (G11's limit; aggression is C4's). NPCs have no sleep state (row 29b). A `presentation_only` Dream needs a paid-bed entitlement (a service's benefit, `lib/loka/content/dreams.ex`, B9), so a dream earned by a kill is authored as a `rested` reaction applying a permanent status (its applied line the dream, its label a lasting condition), not a Dream scene; a reaction's `quest.activate` compiles only under `quest_resolved` ([Cartridge](cartridge.md)). `meditating` is LATER.
- **Opt-in.** No field: the rules apply to every cartridge locking position (pre-production). Chapter 1 declares no engage NPC, so a Sleep there provokes nothing. Installed kernel 1.76.
- **Book.** No new element and no [Book UI](book-ui.md) change: while asleep the page offers fewer verbs, from the ActionSet.
- **Traps.** None applies: no new job, event or save row; the sampler's status is authored content.
- **Sampler.** `cartridges/sleep_sampler`: the fen (start) and a camp east. It locks `description_variant`, the capability that offers Look. The player has 10 HP (no regen) and strikes for a sure 1; `world.combat` interval 150, `sleep_multiplier` 2. A hound in the fen has 2 HP (no regen), strikes for a sure 1 and is always hostile with an engage line; its death sets `hound_slain`. Sleep in the fen opens the fight at once and leaves the clock; the sleeper is offered Stand and Look, and Flee is `invalid_state`. Round 1 (player first) skips the sleeper without a draw, and the hound hits for 2: 8 HP, awake. Round 2: 7 HP, hound 1; round 3: the hound dies, `hound_slain`. A Rest in the fen then sets `dreamt_of_hounds` and applies the permanent status `hound_dream`, whose applied line is the dream; a second Rest does nothing more. Rest or Sit beside the living hound opens no fight. Asleep without a fight the page offers Look, the position verbs and Move, and Take the stone and Move are `invalid_state`; standing, Take is accepted (`kernel/ts/test/sleep.test.ts`).
- **Composition record.** Consumer: `sleep_sampler`; later ambush and aggression rows. Reads: the position fact, G11's disposition and engage line, the open encounter. Writes: the position `fact.assign` (existing) and the encounter ops G11's `opened` writes; events, jobs and save rows: none new. Reused: position@1, G11 `engage`, combat@1 rounds with `sleep_multiplier` and the wake, the authored `rested` reaction and a permanent status, combat's focused mode. New: one sleeper allow list in `permits` and one `engage` call; no foundation change.

## Decay (toolbox row 41)

[Toolbox row 41](../MECHANICS-TOOLBOX.md#ranked-toolbox): "a status with expiry on a thing (G3) whose expiry reaction (W1) moves it to the terminal consumed holder"; its sampler: "fish spoils after a day while smoked fish lasts; a corpse and a dropped rag are cleaned up". The PM brief is in Beads `loka-kgd.121` (2026-10-12). No reaction step could move an item, and D4's consumed holder takes only edible items from a body, so the row adds one [reaction@1](#reaction1-kerneltssrcmechanicsreactionts) step whose target is any authored room: a sealed room is a terminal sink, and as a [replenish](#replenish-toolbox-row-19b) reserve it feeds the item back. [Declarations](cartridge.md#status-declarations) govern it.

- **Step.** `item.move {room}` reads the rule's subject (the reaction@1 table: `status_expired`, `status_applied` and `status_ticked` give the status's holder). When the subject is an item whose container is neither `room` nor the consumed holder, the step writes one `entity.transfer` of it from that container (a room, body, NPC or container item) to `room`, in the delivery's writer group (`moveItem`, `kernel/ts/src/mechanics/containment/react.ts`), or the group an earlier write of the advance gave the item, which a later replenish move of it joins in turn ([jobs](#schedule1-calendar1-mechanicsschedulerulets-kerneltssrcmechanicsscheduledailyts)), so a single wait across a spoil and the next restock composes; a later `item.move` of the same rule reads the container an earlier one left. Any other subject (a body, NPC or room), an item already directly in `room`, or an eaten one takes nothing. No event, no line, no capacity or reach check: the room is an authored sink.
- **Eaten items.** Eat leaves a status row on the item, so its expiry still fires in the consumed holder; the step skips it there, and the item stays eaten.
- **Opt-in.** A cartridge with an `item.move` step is optional; its `room` must resolve (UNRESOLVED_REFERENCE at the step's `room`, from the compiler). Installed kernel 1.77. Chapter 1 declares none.
- **Book.** No new element and no line: the item leaves the inventory or the room listing. A status's expired line is said only on the player's own body, so a spoiled fish says nothing.
- **Known limits.** No "spoiled" line (a designer follow-up). Re-acquiring an item re-applies an `item_acquired` status, which refreshes its end, so decay restarts on every pickup. A status that expires while the rule's `when` refuses the move leaves the item where it is with no status; nothing re-arms it. Corpse decay is not in this row: created corpses carry keywords, not tags, so `status.apply` cannot reach them, and `entity_died`'s subject is the victim; death@1's decay job does it instead. `item_dropped`'s subject is the dropper's body, so a drop cannot move the dropped item at once; a status on it does. Moving a worn or wielded item is whatever `entity.transfer` does today. Known limit: root writes. A reaction that moves an item the root command moved in the same command (take a fish, then a `status_applied` rule moves it) faults `conflicting_write`, committing nothing; a `replenish.run` step joins the root command's group instead ([hs-1](#replenish-on-an-event-homestead-hs-1)).
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) holds: the expiry is G3's status job on the logical clock. No new job, event, op or save section.
- **Sampler.** `cartridges/decay_sampler`: the market (entry) and the sealed midden. In the market a fish, a smoked fish (`immune: [spoiling]`) and a rag. `spoiling` lasts 86400 and `rot` 3600 (each ticks for -1 hp, which changes nothing on an item). Taking the fish or the smoked fish applies `spoiling` to it; dropping the rag applies `rot`. `spoil` (`status_expired spoiling`) and `sweep` (`status_expired rot`, `when` the player does not hold the rag) move the subject to the midden; `restock` `{items [fish], from midden, to market, cap 1, count 1, every 5000}`. Taken at C0, the fish is held at C0 + 86399 and in the midden at C0 + 86400; still there at C0 + 89999 and back in the market at C0 + 90000. The smoked fish is held with no status at C0 + 172800. The dropped rag lies in the market at C0 + 3599 and is in the midden at C0 + 3600; taken back at C0 + 1800 it is still held at C0 + 3600 (`kernel/ts/test/decay.test.ts`).
- **Composition record.** Consumer: `decay_sampler`; later perishable food (C3-M04), dropped-item cleanup in chapters, the corpse decay follow-up. Reads: the reaction subject, the item's container, the consumed holder. Writes: `entity.transfer` (existing op). Events, jobs and save rows: none new. Reused: G3 statuses on things (duration, expiry, immune), W1 reactions (`item_acquired`, `item_dropped`, `status_expired`, `when`), 19b replenish from a sealed room, the containment transfer op shape. New: the `item.move` step, `moveItem`, and the writer-group join of a replenish run to an earlier write of an item it moves (`statusGroup`, `replenishMovers`, `jobs()` in `runtime/proposal.ts`); no foundation change.

## Access locks (toolbox row G7)

[Toolbox row G7](../MECHANICS-TOOLBOX.md#ranked-toolbox): per-entity access types to policy, with ownership and grants; its sampler: "a guest may enter an owned hut but not take from its chest; revoke the grant and entry refuses; a stranger is refused". The PM brief is in Beads `loka-kgd.123` (2026-10-13). The row's new leaves (`owner`, `role`, `holder`), grant commands, `stolen` provenance and the access types beyond the four below are not built: grants are authored pair facts read by `fact_compare` (PM decisions in the brief). [Declarations](cartridge.md#access-lock-declarations) govern it. Before it, an action's policy gated a whole verb and a barrier's `opens_when` one door's open; nothing gated one exit, room or container for one actor.

- **Locks.** An optional `locks` map names an access type's Policy: `traverse` on an exit (Connection), `enter` on a room, `get` and `put` on an item (`put` only on a container). A lock holds when [policy@1](#target_resolution1-policy1-fact1)'s `holds` is true for the actor over committed state, with the item that carries the lock as target for `get` and `put`; a room or exit lock has no target. Each evaluated leaf charges the decision's `query_steps`. A failing lock refuses `permission_denied` (error_registry.json, "The actor may not do this"). The helpers are `lockRefused` and `chainRefused` (`kernel/ts/src/mechanics/locks.ts`).
- <a id="locks-own-words"></a>**A lock's own words (`loka-3vv5d.14`).** Beside each lock stands an optional text key, `<type>_reason` (`traverse_reason`, `enter_reason`, `get_reason`, `put_reason`); beside a barrier's `opens_when` and `closes_when`, `opens_reason` and `closes_reason`. When that lock is what refuses, the refusal carries the line as `message` beside its unchanged code (`told`, `kernel/ts/src/mechanics/locks.ts`), and the GameView's `reason` is the same object, so the two cannot differ. Checks run in the order below and the first that refuses answers, with its own line or with none: a later lock's line is never told. Without a line the code stands alone and the Book words it as before. An exit the player cannot see is `not_found` and tells nothing, its door included, to Knock as to Open. It is the message a scripted action's refusal already carries, not a second way to say one.
- **Traverse and enter.** `movementPlan` (`kernel/ts/src/mechanics/movement/sequence.ts`) reads the exit's `traverse` lock, then the destination room's `enter` lock, right after the exit's passage: a missing or hidden exit stays `not_found`, a closed or locked door `exit_closed` or `exit_locked`. Move, Flee and the GameView's exits share it, so a locked exit shows unavailable with reason `permission_denied`.
- **Get.** Take walks from the item up `State.containers` to the room or the body (`chainRefused`), charging one query step per edge: the item's own `get` lock, then each container item on the way, after custody (`reach`) and before carrying. The take rule and the GameView's take admission (`takeAdmission`, `kernel/ts/src/view/action_lists.ts`) both call it.
- **Put.** `putRefused` (`kernel/ts/src/mechanics/locks.ts`) walks from the destination up `State.containers` the same way (`chainRefused`, one query step per edge): the destination's own `put` lock, then each container item above it, so a bag inside a locked chest is locked too. It runs after the lid and before capacity; the rule and the GameView's put pairs share it. A container whose lock has a `put_reason` stays among the pairs, unavailable with its line; without one the pair is not offered.
- **Grants.** A grant or role is content: a [W2](#entity-and-pair-facts-toolbox-row-w2) pair fact (`per_subject`, scope `player`) on an NPC or item and the character, written by the writers that exist (a dialogue's `fact.assign` at the speaker, a reaction's at its named NPC or item, a scripted action's at its target). "Owner", "guest" and "holder" are authored `fact_compare` and `any` trees, not leaves. Rooms and exits are no W2 subjects, so a room or exit lock names its grant's thing: `fact_compare {fact, npc | item, equals}`, usually the owner NPC; `subject: "target"` there never holds and the loader refuses it.
- **Ownership contract** ([Realm seam 7](../decisions/owner-decision-realm-seams-2026-10-13.md)). `owns_hut` is a Boolean player entitlement, not exclusive: two Realm characters may each own it. It moves by none of today's writers (no sale, gift, inheritance or `stolen`); theft never transfers ownership. A lock reads the command's actor.
- **Known limits.** An NPC carries only a `get` lock, read by theft ([row 33](#theft-fence-and-witnessed-offense-toolbox-rows-33-and-34)); its `get_reason` lists what the lock keeps, each thing's Take unavailable with the line, where without one those things stay unseen. Escort and group followers, transport, death relocation, a reaction's `item.move` and replenish ignore locks; A walking NPC ([row W26](#npcs-use-doors-toolbox-row-w26)) never passes a room or exit lock, and residents use barrier keys; other NPC moves (flight, refuge, plain schedule and wander steps) ignore locks. Stolen provenance is row 33's `world.theft` fact. No `open` access type: that is `opens_when`. No `lock`, `furnish`, `build` or `control` type until a consumer exists (rows 24, S1, S2, R1). No player grant or revoke verb. A take or put through dialogue receive, buy or harvest is no take and reads no lock. Taking a container does not check its contents' `get` locks. Service transfers ignore locks: escrow custody moves, claim and cancel ([row 20b](#timed-job-claim-and-cancel-toolbox-row-20b)) and bank vault transfers (rows 24 and 25) move items or money regardless of `get` and `put` locks, so an author must not rely on a lock to guard an escrow output or custody room.
- **Opt-in.** Any `locks` is optional. Installed kernel 1.78. Chapter 1 and every other sampler declare none and keep their bytes and hash.
- **Book.** No new element and no [Book UI](book-ui.md) change: a locked exit or take shows as unavailable with reason code `permission_denied`, worded by [the lock's own line](#locks-own-words) or, without one, by the reason fallback.
- **Traps.** None applies: no new job, event, op or save row.
- **Sampler.** `cartridges/access_sampler`: a lane (entry), a hut north of it whose `enter` lock holds for a guest or resident, and a shed east whose lane exit has a resident-only `traverse` lock; the way back has no lock. Ada in the lane holds the `role` pair fact (enum stranger, guest, resident; default stranger); her dialogue's invite, revoke and settle assign guest, stranger and resident at her. A chest (a container, no lid) in the hut has resident-only `get` and `put` locks and holds a ring and a bag (a container with no lock of its own); a pebble lies in the lane. A stranger is refused north and east (`permission_denied`, also on the GameView's exits) and a missing west exit stays `not_found`; a guest enters the hut but may not take the ring or put the pebble in the chest or the bag, and is refused east; revoked, north is refused again; a resident takes the ring, puts the pebble in the bag, and walks east. A lock on the ring itself refuses a guest; a chest lock with `subject: "target"` reads the chest; a closed door before the hut answers `exit_closed` first (`kernel/ts/test/access_locks.test.ts`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: `access_sampler`; next W26 (NPCs obey traverse and enter), row 24 (owned hut and chest), S1, 33. Reads: the lock's policy over committed state (pair facts, `has_item`, any leaf). Writes: none (a refusal only); events, jobs and save rows: none. Writer ownership: unchanged (grants are `fact.assign` by the existing writers). Reused: policy@1 `holds` and its step budget; W2 pair facts and `fact_compare`'s `npc`, `item` and `subject`; `movementPlan`, `reach`, `takeAdmission` and `putRefused` as the shared admissions; the existing `permission_denied` code; the loader's policy-root walk and the compiler's leaf references. New: three `locks` fields, one helper module, three hooks. Missing invariant: none (no state is added). Bounded traversal: the get walk charges `query_steps` per custody edge before it evaluates a lock.

## NPCs use doors (toolbox row W26)

[Toolbox row W26](../MECHANICS-TOOLBOX.md#ranked-toolbox): its sampler "the player locks the hut and the thief's step into it is refused; the guard with the gate key passes and the gate reads locked again; Chapter 1 schedules unchanged". The PM brief is in Beads `loka-kgd.125` (2026-10-13); it absorbs `loka-kgd.32`. [Declarations](cartridge.md#npc-door-declarations) govern it.

- **One NPC exit check.** `npcPassage(world, room, direction, walker?)` (`kernel/ts/src/mechanics/movement/shared.ts`, beside `passage`; `walker` is the NPC, given only with `walks`) decides whether an NPC may cross one exit: refused when the room has no exit there, or the face declares `hidden_until` (whether or not the player found it; [row 11](#hidden-passages-and-search-toolbox-row-11)) or `climb` ([row 30](#rope-and-climb-toolbox-row-30)). Without `walks` a barrier that is not open refuses (`passage`), as before; it reads no lock and no key. Hound flight (`flightExit`), sighted refuge (`refuge`) and population wander (`wanderOne`) call it, so wander now skips hidden and climb faces as flight and refuge did (no cartridge put one on its way, so no sampler changes). Two NPC moves keep `passage` on purpose: patrol (its legs are refused at load across hidden and climb faces) and the crow (`edge`; its corridor is checked barrier-free at load, and refusing a hidden or climb face there would leave the crow without an exit at run time, so that stays a known limit).
- **With `walks`.** A barrier: open passes; closed passes and stays closed (no transition); locked passes only when the NPC holds the barrier's `key_item` (body custody, as a climb's item), and then the crossing emits `barrier.transition` locked to closed, closed to open, open to closed and closed to locked, each with its `barrier_changed` in that order ([W1](#reaction1-kerneltssrcmechanicsreactionts) reactions see them), so the barrier reads locked after. Then any G7 `traverse` lock on the exit or `enter` lock on the destination room refuses, whatever its policy (PM correction 2026-10-13: NPCs hold no grants, and a lock read with the player as actor would admit every NPC once the player holds the grant); no policy is evaluated for an NPC mover. An NPC never picks a lock or breaks a door (rows 13 and G12 are player verbs).
- **Walking schedule steps.** A [W10](#conditional-schedules-toolbox-row-w10) schedule case may declare `walks: true`; a case without `when` always holds, so a plain walking hour is one such case. When `placeOf` picks a walking case, the step moves only when a path from the NPC's room to the case's room exists through exits `npcPassage` admits with `walks`, breadth first over exits in direction-key order (the [G6](#sense-cues-sound-smell-and-heat-toolbox-row-g6) bounded walk), each exit one query step, at most `query_steps`. The NPC moves there in one `entity.transfer`, as a jump does, and every key passage on the chosen path is transitioned and re-locked in that proposal before it. No path: the NPC stays, with no event; the job completes and the next listed hour is scheduled as for any hour, so the step retries then (no new job).
- **Walking wander.** A population plan may declare `walks: true`: its one-exit wander step uses `npcPassage` with `walks`; a key passage's transitions and `barrier_changed` join that job's proposal.
- **Without the flag.** Schedules jump as today, so a thief's plain step enters a locked hut; Chapter 1 and every existing sampler keep their bytes, hash and behavior.
- **Known limits.** The NPC moves in one step, not room by room: nobody along the path sees it pass (no co-presence). A path longer than the step budget refuses. A resident NPC passes into its locked home only by the barrier's key, never by a G7 lock. Escort followers, group followers and patrols do not walk.
- **Opt-in.** `walks` on a case or a plan is optional.
- **Book.** No new element and no [Book UI](book-ui.md) change: a barrier's state change shows as today.
- **Traps.** None applies: no new job, event, op or save row.
- **Sampler.** `cartridges/doors_sampler`: a lane (entry); a hut north of it behind `hut_door` (key `hut_key`, open); a yard east behind `gate` (key `gate_key`, locked); a keep east of the yard. The thief (in the lane) walks to the hut at 08:00 and jumps to the yard at 10:00; the guard (in the lane, holding `gate_key`, which his dialogue can hand over, so the key is in reach) walks to the keep at 09:00; `hut_key` lies in the lane for the player to take (a player starts holding nothing). The door open, the thief enters the hut; the player locks it first and the thief stays in the lane; the guard passes the gate, which reads locked after, with four `barrier_changed`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: `doors_sampler`; next row 24 (a stranger refused), 33 (theft), S3. Reads: exits, barriers, keys held, whether a G7 lock exists, W10 cases. Writes: the NPC's `entity.transfer` (as today) and `barrier.transition` with `barrier_changed` (existing op and event); jobs and save rows: none new. Reused: `passage`, the barrier transitions, W10 `placeOf`, the G6 bounded walk. New: `npcPassage`, `walks` on a case and a plan. Missing invariant: none (the barrier ends where it began). Bounded traversal: one query step per exit tried.

## Stock-sensitive prices (toolbox row W11)

[Toolbox row W11](../MECHANICS-TOOLBOX.md#ranked-toolbox): "an offer may declare a bounded price table by units on hand (derived, no state); later NPC-to-NPC trade jobs move stock between providers on a schedule"; its sampler: "fish is cheap at the fen and dear in town; an emptied shelf raises the price". The PM brief is in Beads `loka-kgd.128` (2026-10-13). A [B3](#pegs-immediate-shop-b3-selected-contract) offer names one authored item, so its units on hand are 0 or 1; W11 lets an offer sell from an authored identity set instead, priced by how many of the set the shopkeeper holds. [Declarations](cartridge.md#stock-price-declarations) govern it.

- **Stock.** An optional ShopOffer `stock {items, buy}`: `items` 2 to 16 distinct item refs, the offer's own `item` first; `buy` one price per count, `buy[n-1]` the buy price while the shopkeeper holds `n` of the set. Units on hand are the set's instances directly held by the shopkeeper (`selected`, `kernel/ts/src/mechanics/containment/stock.ts`, one query step per listed item), counted from committed state at quote time; nothing is stored.
- **Price.** `buyPrice` (`kernel/ts/src/mechanics/commerce/shared.ts`) takes the table's entry for the count held (the flat `buy`, which equals `buy[0]`, when none is held), then applies the shop's `buy_discount` on top, as before. The shelf and the rule share it (view = use), so a price that moved between view and press is the existing stale quote: `invalid_state`. Sell keeps the offer's flat `sell`.
- **Exchange.** The view keeps one row per offer, its `item_id` the offer's `item`, and a stock offer's Buy and Sell name that id. Buy moves the first held instance of the set in `selected` order (lowest EntityId first, not necessarily `items[0]`) from the shopkeeper to the actor; none held refuses `not_owned`, as a sold-out B3 offer. Sell moves the first instance of the set directly in the actor's body to the shopkeeper; none refuses `not_owned`. The receipt's `entity.transfer` and `item_acquired` name the moved instance. Every other B3 check is unchanged.
- **Trade jobs.** [Replenish](#replenish-toolbox-row-19b) already admits an NPC as `from` and `to`, so NPC-to-NPC trade is content: an entry whose `items` is an offer's set, `from` another NPC and `to` the shopkeeper moves stock on its fixed grid, and the price follows the count. No engine change.
- **Save.** [B3 shop recovery](save.md#shop-recovery) keeps tracking each plain offer's item by receipt. A stock offer's Buy quote and moved item are not compared with static values: each price is computed when the Buy commits and is not recomputed at open. Set instances are not tracked by commerce custody, so a trade job may move them.
- **Known limits.** Sell price is flat. Stock is counted on the shopkeeper's body only, not a stall or chest. One table per offer. A set item named in two offers' sets counts for both.
- **Opt-in.** Any `stock` is optional. Installed kernel 1.82. Chapter 1 and every existing shop declare none and keep their bytes and hash.
- **Book.** No new element and no [Book UI](book-ui.md) change: the offer's price changes in place.
- **Traps.** None applies: no new job kind, event, op or save section.
- **Sampler.** `cartridges/prices_sampler`: calendar start 25200 (07:00); a market (entry) where the fishmonger holds `fish_a`, `fish_b`, `fish_c` and a basket (not in the set) and has 20 pennies, and a fisher holds nothing. The fishmonger's one offer is `fish_a` with `stock {items [fish_a, fish_b, fish_c], buy [5, 3, 2]}`, buy 5, sell 1; the player has 20 pennies. `trade` `{items [fish_a, fish_b, fish_c], from fisher, to fishmonger, cap 3, count 1, every 3600}`. The offer shows 2; Buy at 2 leaves 18 pennies and the fishmonger 2 fish; the offer shows 3 and a press quoted 2 is `invalid_state`; Buy at 3 leaves 15, then at 5 leaves 10, and the offer is unavailable `not_owned`. Selling a fish back pays 1 and the offer shows 5. In the test's world context the EntityIds sort `fish_c` < `fish_b` < `fish_a`, so Buy moves `fish_c` first and Sell gives back the lowest held. A fish given to the fisher is back with the fishmonger at the next hour mark, 28800, and the price drops with the count (`kernel/ts/test/prices.test.ts`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: `prices_sampler`; later S3 settlement trade. Reads: the shopkeeper's direct custody of the set, `buy_discount`. Writes: what a Buy or Sell writes today (B3's resource transfer, `entity.transfer` of the moved instance); events, jobs and save rows: none new. Writer ownership: unchanged (commerce@1). Reused: `exchange`, `shelf`, `buyPrice`, the stale-quote check, `selected`, 19b replenish for trade, `receiptHistory`. New: the `stock` field, the save skip and replay trigger. Missing invariant: none (no state is added). Bounded traversal: the count charges `query_steps` per listed item.

## Property and bank (toolbox rows 24 and 25)

[Toolbox rows 24 and 25](../MECHANICS-TOOLBOX.md#ranked-toolbox); the sampler: "buy a hut; lock it; stranger refused; chest keeps items; deposit ten pennies; withdraw at a second branch". The archived seam is C3-M12 ([LATER-MECHANICS](../archive/LATER-MECHANICS.md)). The PM brief is in Beads `loka-kgd.127` (2026-10-13). [Declarations](cartridge.md#property-and-bank-declarations) govern it. Property is content on what exists; the bank is two service benefit kinds.

- **Property (content).** A [B8](#b8-mauds-immediate-services-selected-contract) entitlement service sets a service-owned Boolean player fact (`owns_hut`). [G7](#access-locks-toolbox-row-g7) locks read it: the hut room's `locks.enter` and its chest's `locks.get` and `locks.put` are each `fact_compare {fact owns_hut, equals true}`. The door is a barrier with a `key_item`; "lock it" is the existing barrier lock verb with that key. No existing writer can hand an item over on purchase (a reaction's `item.move` moves only its event's subject to a room, and an entitlement writes one fact), so the key lies in the hut and the owner takes it on first entry. Before purchase the enter lock refuses the player `permission_denied`; a walking NPC ([W26](#npcs-use-doors-toolbox-row-w26)) is refused by any G7 lock, whoever owns the hut.
- **Vault (Realm).** The bank vault is one shared NPC pool mirrored per player by the fact `savings`; theft on the vault NPC would drain every player's mirror, so with `world.theft` declared the compiler requires a `get` lock on every vault NPC ([row 33](#theft-fence-and-witnessed-offense-toolbox-rows-33-and-34)).
- **Declaration.** Two service benefit ops (`Step`), `{op: "deposit", account, vault, amount}` and `{op: "withdraw", account, vault, amount}`. `account` names a bounded int player fact (minimum 0); `vault` names an NPC holding a pool of the service's currency; `amount` is an integer 1 to 1000000. The service `price` (minimum 1) stays the fee and is separate from `amount`.
- **Admission.** `transition` (`kernel/ts/src/mechanics/service/shared.ts`), after the quoted-price check, hands both kinds to `banked`, which places the fee (`insufficient_resource`, `service.unaffordable`) before a deposit's move and after a withdraw's (PM ruling, 2026-10-13: the payout can fund the fee).
- **Transition.** Each op chains on the levels the earlier ops left (one proposal).
  - Deposit: the fee from the body to the provider, then `amount` from the body to the vault, then `fact.assign` of the account to its value + `amount`. When the body cannot pay `amount` after the fee, the vault pool would pass its maximum, or the account would pass its maximum: `insufficient_resource`, `service.unaffordable`.
  - Withdraw: `amount` from the vault to the body, then the fee from the body to the provider, then `fact.assign` of the account to its value − `amount`. When the account would fall below 0 (its fact bound), the vault holds less than `amount` or the body's pool would pass its maximum: `invalid_state`, `service.no_funds`; when the body cannot pay the fee after the payout: `insufficient_resource`, `service.unaffordable`.

  Money is conserved: the player's pool, the vault and the providers change only by the transfers; the account mirrors what the vault holds for the player. Any branch naming the same vault and account serves the same balance.
- **Writer.** service@1 writes the account (as an entitlement's fact: `ownership` refuses any other writer) and the transfers (B3's resource transfer).
- **Offer.** The GameView offers call the same `transition`, so each shows the refusal its use would get.
- **Silent.** No event beyond a service's own: outcome `service_used`, its narration and the account's `fact_changed`.
- **Known limits.**
  - One currency per bank (the service's); no interest, loans or fees on the balance.
  - Item deposit is the locked chest (content), not a bank benefit.
  - The vault NPC must not be killable or otherwise drained in content that uses it (authoring rule); a vault short of `amount` refuses `service.no_funds`.
  - A withdraw the purse cannot hold refuses `service.no_funds`; a deposit past the account's maximum refuses `service.unaffordable`.
  - The account shows in the Book only as any player fact does today.
- **Opt-in.** `deposit` and `withdraw` are optional. Property alone needs only G7 and an entitlement. Chapter 1 and every other sampler declare none and keep their bytes and hash.
- **Book.** No new element and no [Book UI](book-ui.md) change: two more service offers, labelled with the fee and no MV note (`Deposit ten pennies — fee 1p`; `priceNote` in `mobile/app/book/offers.ts`, PM ruling 2026-10-13).
- **Traps.** None applies: no new job, op, event, command or save section.
- **Sampler.** `cartridges/property_sampler`: a lane (entry); a hut north behind `hut_door` (open, key `hut_key`, lying in the hut) with an enter lock on `owns_hut`; a chest in the hut with get and put locks on `owns_hut`; a market east of the lane; a sealed strongroom. The seller (lane) offers `buy_hut` for 10; clerk A (lane) and clerk B (market) each offer deposit and withdraw of 10 pennies for a fee of 1 into the vault NPC (strongroom, pennies 20, other customers' money) on account `savings`; the thief (lane) walks to the hut at 08:00. The player starts with 30 pennies.
  - Before purchase, north refuses `permission_denied`. Buying leaves 20; north, then a put into and a take from the chest, are accepted.
  - The owner takes the key, steps south, closes and locks the door; at 08:00 the thief stays in the lane. The player unlocks, opens and walks in.
  - Deposit at A: pennies 9, `savings` 10, vault 30. Withdraw at B: pennies 18, `savings` 0, vault 20. A second withdraw refuses `service.no_funds` and nothing moves, though the vault holds 20.
  - A purse of 11 deposits 10 (fee 11 → 10, deposit → 0, `savings` 10, vault 30) and can still withdraw 10 (payout → 10, fee → 9, `savings` 0, vault 20).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `property_sampler`. Later: S1 homes, 33 theft, showcase.
  - Reads: the account fact, the body and vault pools, G7 locks over the entitlement fact.
  - Writes: B3's resource transfer and `fact.assign`. Both are existing ops.
  - Writer ownership: service@1 owns the account and the entitlement fact.
  - Events and save rows: none new.
  - Reused: B8 entitlement, G7 locks, the barrier lock verb and key, W26 walking, service offers, `ownership`, `bounded`.
  - New: two benefit ops, one message key (`service.no_funds`).
  - Missing invariant: none (resource bounds and composition `from` checks cover the transfers).

## Phased world events (toolbox row 37a)

[Toolbox row 37a](../MECHANICS-TOOLBOX.md#ranked-toolbox); its sampler: "full-moon raid spawns one bundle per cycle; reopening does not respawn it". The PM brief is in Beads `loka-kgd.131` (2026-10-13). [Declarations](cartridge.md#status-declarations) govern it. The trigger is content on what exists: a [reaction@1](#reaction1-kerneltssrcmechanicsreactionts) rule on `clock_hour` ([row W25](#exposure-cold-hot-damp-and-windy-toolbox-row-w25)) whose `when` reads the [`sky {lunar}`](#time-windows-hour-and-moon-gates-toolbox-row-10) leaf and a once-per-cycle fact. No reaction step could birth an NPC, so the row adds one step, which [row 39](../MECHANICS-TOOLBOX.md#ranked-toolbox) reuses.

- **Step.** `population.spawn {plan}` births one bundle of the named [population plan](#c3-bounded-living-hounds-selected-contract) into the plan's `home`, at the delivery's logical time, in the highest slot (`cap` down to 1) with no living member (no member, or a dead one whose replacement is due) that [the same decision did not write](#slot-written), through the plan job's own birth (`birth`, `kernel/ts/src/mechanics/population/birth.ts`, and its slot row, `birthSlot` in `settle.ts`), in the delivery's writer group (`spawn`, `kernel/ts/src/mechanics/population/react.ts`). It binds no birth sight: a member of a sight plan binds sight on a later player entry (`entrySight`), as any member does. A later spawn step of the same delivery takes the next free slot down. The plan's job fills from slot 1 up, so a spawn and the job's birth at one time take different slots whichever runs first. No free slot: nothing (no fault, no event). No RNG draw: a plan's `chance` and its day and night targets govern its own job only; the step ignores them. Any trigger may carry it (unlike `population.suppress`).
- **Members.** A spawned member is that plan's member: it fights and dies as one, a dead member's slot keeps `replacement_delay`, and it counts toward `cap` and toward a target its slot falls within. It holds `home`: the plan's wander skips it (`held`, `settle.ts`), told from the job's births by its occurrence id, which is its own id. So a spawn and the plan's wander never move one member in two writer groups of one advance, at one time or at a later hour of it. The plan's own job is otherwise unchanged.
- **Same time.** With the plan's job (target 1, `chance` 100, a wander boundary) and the raid's `clock_hour` both due at one time, the plan's runs first ([order of one instant](protocol.md#order-of-one-instant)): the job's member in slot 1 and the spawned one in slot 2, both in `home`; with target 0, the one spawned member in slot 2, in `home`. A later wander boundary of the same advance leaves the spawned member in `home`.
- **Realm audience** (owner rule `docs/decisions/owner-decision-realm-seams-2026-10-13.md`, on `toolbox/batch-m12`). The spawn is a world change: it happens once per world, and every player in `home` sees the member. The once-per-cycle fact must be `instance` scope: a `player`-scoped `raided` would let a second player's hour raid again in the same full moon.
- **Once per cycle (content).** The raid rule is `clock_hour` with `when` `all [sky {lunar full}, fact_compare {raided equals false}]` and `steps [population.spawn {plan raiders}, fact.assign {raided true}]`; a second rule, `clock_hour` with `when` `sky {lunar new}`, assigns `raided` false. Reopen does not respawn: the spawn and the fact write commit with the hour's advance in one receipt.
- **Aftermath, once per cycle (row 37b, content; Beads `loka-kgd.132`).** Sampler: "raid aftermath applies once per cycle". The `aftermath` rule is `fact_changed {fact raided}` with `when` `fact_compare {raided equals false}` and `steps [fact.adjust {aftermaths 1}]`, on the `instance` int fact `aftermaths` (0 to 100, default 0; `fact.adjust` clamps, so the count stays 100 from the 100th cycle and changes no more). The once guard is the trigger: `fact_changed` fires only when `calm`'s assign changes the value, so at the first new-moon hour after a raid; a later new-moon hour, a fresh world's new moon (false to false) and a reopen add nothing, and the `when` skips the raid's own change to true.
- **Realm seams (row 37b).** Actor: the delivery reads and writes no character (an `instance` fact's scope and value ignore the actor, `scopeOf` in `mechanics/fact.ts`). Reactions: the trigger has no subject (`raided` is not per-subject) and no step needs one. Credit: none. Time: the logical clock's `clock_hour`, no skip. Scope: `aftermaths` is world state, once per world; audience: no one is told, it is instance state for later rules. Text: no line, speech@1 unchanged. Ownership: none. Trust: no import. Instancing: none; the count is per world (shared in a Realm).
- **Silent.** No narration and no event beyond a birth's: the member appears in its room's list.
- **Opt-in.** A cartridge with a `population.spawn` step is optional; its `plan` must resolve to a population plan of the cartridge (UNRESOLVED_REFERENCE at the step's `plan`, from the compiler). A resolved plan already declares the `population` capability (the lock stage). Installed kernel 1.84. Chapter 1 declares none.
- **Book.** No new element and no line: spawned NPCs show as today.
- **Known limits.** The spawn room is the plan's `home` (no per-step room); one member per step; a spawned member never wanders. A plan only the step fills declares `day_target` and `night_target` 0 (from 1.84). The plan's job replaces only slots up to its target, so a spawned member that dies in a slot above the target is refilled only by a later spawn. The step does not read a `population.suppress` window. A player already in the plan's home when a member spawns sees it only after leaving and coming back.
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) holds: the trigger is the calendar job's `clock_hour` on the logical clock. No new job, event, op or save section.
- **Sampler.** `cartridges/raid_sampler`: [row 10](#time-windows-hour-and-moon-gates-toolbox-row-10)'s calendar (100 units an hour, 10 hours a day, lunar period 2000, `new` from 0, `full` from 1000); a village and a field (entry, where the player waits out of reach); `raiders` `{home village, area [village, field], cap 2, day_target 0, night_target 0, night_start 8, night_end 2, replacement_delay 10000, wander_interval 100}` (a wander boundary every hour); the `instance` fact `raided` (false); the `instance` int fact `aftermaths` (0); the rules `raid`, `calm` and `aftermath` above. A fresh world and the world at 999 hold no raider. At 1000 one raider stands in the village in slot 2 and `raided` is true; at 1900 there is still one. At 2000 `raided` is false; at 3000 a second raider stands in the village. Slain at 1000, the slot-2 raider's slot waits out its delay at 3000 and slot 1 is filled. A `raid` rule with two spawn steps fills slots 2 and 1 at 1000. With the full moon from 100, one advance to 100 gives the counts in _Same time, both orders_ in contexts `1111…` (calendar job first) and `2222…` (plan job first), and one advance 0 to 400 leaves the spawned member in the village. At 5000 both slots are full: no third raider, no fault, `raided` true. A world rebuilt from the receipts up to 1000 equals the live one and still holds one raider at 1900. `aftermaths` is 0 at 1900, 1 at 2100, still 1 at 2900 in a world rebuilt from the receipts to 2100, and 2 at 4900 (`kernel/ts/test/raid.test.ts`). A real-SQLite save closed at 1000 (`raided` true) cold-reopens, and its receipts then hold one `aftermaths` change, to 1 at 2000, by 2100 (`mobile/authority/local-story/raid_aftermath.test.ts`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `raid_sampler` (37a spawn, 37b aftermath). Later: 39 boss summons.
  - Reads: the plan's `cap`, `home` and slot rows; a spawned member's origin (the wander's `held`).
  - Writes: what the plan job's birth writes (`entity.create`, `entity.transfer`, `resource.initialize`, `population.slot`); no sight binding. All are existing ops.
  - Events, jobs and save rows: none new.
  - Reused: `birth` and `birthSlot`, the `clock_hour` and `fact_changed` triggers, the `sky` and `fact_compare` leaves, `fact.assign` and `fact.adjust`, population plans; 37b adds no code.
  - New: the `population.spawn` step, `spawn`, `held`, targets from 0; no foundation change.

## Protect objective (toolbox row 38)

[Toolbox row 38](../MECHANICS-TOOLBOX.md#ranked-toolbox); its sampler: "named defender alive at close wins; dead fails". Beads `loka-kgd.133`, built with [RS-4](#reaction1-kerneltssrcmechanicsreactionts) (`loka-kgd.150.2`), whose subject attribution and per-holder quest steps it needs. Content only on [reaction@1](#reaction1-kerneltssrcmechanicsreactionts) and the [phased raid](#phased-world-events-toolbox-row-37a).

- **Rules.** `called_to_hold`: `entity_entered_room {room village}` with `when` `all [fact_compare {raided equals true}, npc_present {defender}]`, `steps [quest.activate {hold_the_gate}]`; it activates for the entrant's character, and an NPC entering activates nothing (its `when` leaves other than `subject` read the event's actor, else the root command's actor, not the NPC). `defender_fell`: `entity_died {victim defender}`, `steps [quest.fail {hold_the_gate, outcome fallen}]`. `gate_held`: `fact_changed {fact raided}` with `when` `fact_compare {raided equals false}`, `steps [quest.resolve {hold_the_gate, outcome held}]`.
- **Win and loss.** The quest `hold_the_gate` (player scope) has the `current_state` objective `raided equals false`. The defender's death and the raid's end name no character, so they act on every holder: the death fails every open instance; the new moon resolves every one still held. A failed instance is terminal, so the new moon leaves it failed; with no holder either step writes nothing.
- **Realm audience.** `instance`: the defender and `raided` are world state, so one defender's death fails every holder and the raid's end resolves every holder.
- **Realm seams** (owner rule `docs/decisions/owner-decision-realm-seams-2026-10-13.md`).
  1. Actor: met; activation goes to the entrant's character (the Actor column), resolve and fail to each holder; no root-actor write.
  2. Reactions: met; `entity_entered_room` names its entrant, `entity_died` its victim (an NPC: the steps act per holder), `fact_changed {raided}` no subject.
  3. Credit: not applicable; no payout, the kill credits as before.
  4. Time: met; the raid and its end are the calendar's logical `clock_hour`; no device clock, no skip.
  5. Scope: met; the quest is player scope, one per entrant; `raided` and the defender are `instance`, audience above.
  6. Text: met; authored journal and outcome lines; `speech@1` unchanged.
  7. Ownership: not applicable; nothing owned moves.
  8. Trust: not applicable; nothing imported.
  9. Instancing: met; none assumed; one defender per world.
- **Book.** No new element: the Journal shows the quest and its outcome line.
- **Known limits.** The defender never returns; after its death no one can take the quest again in that world. The quest is once per character: a later raid does not offer it again. A player already in the village when the raid begins is called only on entering again (activation needs an entrant). The raiders attack players only, so the defender dies only at a player's hand; a raider threat needs NPC-against-NPC combat, not in the toolbox. A player who leaves keeps the quest; the outcome is decided by the defender and the moon alone.
- **Sampler.** `cartridges/raid_sampler`: the defender (1 hp, no attack) in the village; `kernel/ts/test/raid.test.ts` row 38 cases.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `raid_sampler`.
  - Reads: `raided`, the defender's presence (`npc_present`), the quest's holders.
  - Writes: `quest.activate`, `quest.transition`; all existing ops.
  - Events, jobs and save rows: none new.
  - Reused: the `entity_entered_room`, `entity_died` and `fact_changed` triggers, `quest.activate`, `quest.resolve` and `quest.fail` (RS-4 per holder), the `fact_compare` and `npc_present` leaves, the 37a raid.
  - New: content only; no code.

## Tracks and trails (toolbox row W13)

[Toolbox row W13](../MECHANICS-TOOLBOX.md#ranked-toolbox): "an accepted body transfer writes a decaying trail; a `track` check reveals the next exit; a `hunt` behaviour reads the same trails". The PM brief is in Beads `loka-kgd.136` (2026-10-13). [Declarations](cartridge.md#trail-declarations) govern it.

- **A trail is two engine facts per room.** A leaver's trail in a room is the exit it last left that room by and when: `trail_<P>_exit` (enum `none`, `north`, `south`, `east`, `west`, `up`, `down`; default `none`) and `trail_<P>_at` (int, minimum 0, default 0), `per_subject: true` with the room left as [subject](#entity-and-pair-facts-toolbox-row-w2), for population plan `P`; the characters' are `trail_exit` and `trail_at`. The compiler adds them (as `uses_<key>`), all at scope `instance`: tracks on the ground are world state, one trail per plan (whichever member left) and one for all characters (whichever character left last). They live in the `facts` section and are written with `fact.assign`, so each change emits `fact_changed`; no new op, event, job or save section. Authored content may read them and may not write them (RESERVED_FACT).
- **Rooms as subjects.** facts_typed (`kernel/ts/src/mechanics/fact.ts`, `protocol/invariants.json`) admits a room subject for these engine facts only; any other fact naming a room subject is still a broken invariant (PM ruling 2026-10-13).
- **Who leaves one.** A member of a plan with `trail: true` leaves one when its wander step moves it and when it flees combat ([C4](#c4-hound-response-pack-assistance-and-flight-selected-contract)): the source room's `trail_<P>_exit` becomes the exit taken and `trail_<P>_at` the step's time. A character leaves one on every accepted move or flee (`moveSequence`, the command's actor) when some plan has `hunts: true`. One write per room and plan in a proposal: two members leaving one room by one wander keep the first's.
- **Fresh.** A trail is fresh while its exit is not `none` and `now - at < world.trails.fresh_for` (game seconds). Nothing ticks: a cold row stays until the next leaver overwrites it.
- **Track check.** A scripted action check `{kind: "track", key, plan}` draws no RNG and passes when plan `plan`'s trail in the actor's room is fresh. On success the outcome's lines are followed by `world.trails.leads[<exit>]`, so the reader learns the next exit only; nothing is stored. A room never left, or left too long ago, fails.
- **Hunt.** A plan with `hunts: true` reads the characters' trail at each wander step: when the trail in the member's room is fresh and `npcPassage` ([W26](#npcs-use-doors-toolbox-row-w26), with `walks` when the plan walks) admits its exit, the member takes that exit instead of its home-and-nest step; otherwise it wanders as before. A member in a room holding a character's body (a `body` entity, any owner) holds: it has found its quarry and takes no chase or wander step. A member that hunted out of its area wanders only along fresh trails until one leads home or back to the nest.
- **Saves.** A hunt may lead a hunter into any room, and a save opens with it there, alive or dead ([what reopen proves](save.md#what-reopen-proves); `mobile/authority/local-story/walked_off.test.ts`).
- **Known limits.** Rain does not age trails (row 31 follow-up). Schedules, escorts, patrols, the crow and refuge leave no trail. A plan trail is one per room for the whole plan, not per member. Realm audience: `instance`; any hunter follows the last fresh character trail, whoever left it. A member outside its area does not flee (C4 reads the area). A hunter out of its area with no fresh trail parks until a fresh trail leads on; walking home is a follow-up. The hold reads a body's direct container: a body inside another entity in the room does not hold a hunter.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the move writes no actor-keyed row and the hunt reads no `world.character` (instance trails, any `body` entity).
  2. Reactions: not applicable; no new trigger or reaction step.
  3. Credit: not applicable; no payout.
  4. Time: met; `fresh_for` in game seconds, read from the step's clock; no job, skip or device clock.
  5. Scope: met; trails are world state at `instance`, Realm audience above.
  6. Text: not applicable; leads are authored lines, `speech@1` unchanged.
  7. Ownership: not applicable; trails are shared rows overwritten by the last leaver, nothing owned moves.
  8. Trust: not applicable; nothing imported.
  9. Instancing: met; none built or assumed; one trail set per world.
- **Opt-in.** `world.trails`, a plan's `trail` or `hunts`, and a `track` check are optional. Without them nothing is written: Chapter 1 and every other sampler keep their bytes and hash.
- **Book.** No new element and no [Book UI](book-ui.md) change: the lead is an authored narration line.
- **Traps.** Bounded rows: at most two per (plan or characters, room), overwritten in place. No RNG and no new job.
- **Sampler.** `cartridges/tracks_sampler`: a clearing (entry), a thicket east of it, a burrow north of the clearing. Plan `hounds` (area clearing and thicket, `trail`, `pack`) and plan `hunters` (area clearing and thicket, `hunts`); `fresh_for` 300. A track scripted action on the ground of each room reads the hounds' trail.
  - A hound that wanders or flees east from the clearing at 100: tracking there at 399 reads "east", at 400 fails; tracking in the burrow fails.
  - Two steps, clearing to thicket then thicket back: each room reads its own next exit.
  - The player leaves the clearing north: a hunter in the clearing follows into the burrow on its next wander while the trail is fresh, and wanders home-and-nest after it cools. If the player comes back to the clearing first, the hunter holds there.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `tracks_sampler`. Later: row 31 rain, the showcase's hunt.
  - Reads: the trail facts, the clock, exits, `npcPassage`.
  - Writes: `fact.assign` on the trail facts (existing op) with `fact_changed` (existing event); the member's `entity.transfer` as today.
  - Writer ownership: the movement, wander and flight rules own the trail facts; authored writes are RESERVED_FACT.
  - Jobs and save rows: none new.
  - Reused: per_subject facts (W2), reserved engine facts (`uses_`), check@1, `npcPassage`, wander and C4 flight.
  - New: the track check kind, `world.trails`, plan `trail` and `hunts`, room subjects for trail facts.
  - Missing invariant: none (facts_typed covers the rows).

## Boss phases (toolbox row 39)

[Toolbox row 39](../MECHANICS-TOOLBOX.md#ranked-toolbox); its sampler: "boss summons at 60% HP, withdraws at 25%, drops one crown". The PM brief is in Beads `loka-kgd.134` (2026-10-14). The phases are content on what exists: [reaction@1](#reaction1-kerneltssrcmechanicsreactionts) rules on `attack_result` whose `when` reads the boss's hp, with [row 37a](#phased-world-events-toolbox-row-37a)'s `population.spawn` and `fact.assign`. No leaf read another entity's pool or a share of a maximum, so the row widens [`resource_compare`](#attribute1-kerneltssrcmechanicspolicyts60) by two optional fields.

- **Subject.** `subject: "subject"` reads the pool on the reaction's event subject (the reaction@1 table: `attack_result`'s `target_id`; the actor's body for an event without one), as `status_active {subject: subject}` names its holder. Outside a reaction's `when` it reads the actor's body, as without the field. Without the field the leaf reads the actor's body, as before. An entity other than the actor's body holds the pool only by its own spec (an NPC's `hp`); one without reads false, never the cartridge default.
- **Percent.** `at_least_percent` (1 to 100) holds when the current value times 100 is at least the percent times the entity's maximum (an NPC's own `hp` maximum, the player body's derived one; [resource@1](#resource1-kerneltssrcmechanicsresourcets) `resourceSpec`): integer math, no division, so there is no rounding. A leaf has exactly one of `at_least` and `at_least_percent` (`exactlyOneRequired`). "Below P%" is `not {at_least_percent P}`, by the [leaf naming](#property-tags-and-the-policy-leaf-set-toolbox-row-g1) rule ("below" is `not`). The sampler's "at or below 60%" is `not {at_least_percent 61}`, exact at maximum 20: it holds at 12 (1200 < 1220) and fails at 13; `not {at_least_percent 26}` holds at 5 and fails at 6. At maximum 21, `at_least_percent 60` holds at 13 (1300 ≥ 1260) and fails at 12 (1200 < 1260).
- **Read time.** A reaction on `attack_result` reads the pool after the hit's loss (the delivery runs over the cause's committed writes): a boss at 13 of 20 hit for 1 reads 12.
- **Opt-in.** A `resource_compare` with `subject` or `at_least_percent` is optional. Installed kernel 1.87. Chapter 1 declares none.
- **Target filter.** `attack_result` takes a `target` filter (an NPC; the payload's `target_id` is that NPC's authored instance), as `attacker` names the striker ([loka-kgd.79](#attacker-filter-loka-kgd79)); `FILTERS` in `kernel/ts/src/mechanics/reaction.ts`, `target` in the compiler's filter references (`lib/loka/content/reactions.ex`). Without it the warlord's hit on a player at 15 of 30 reads the player's pool as the subject and summons.
- **Summon once.** The summon rule's `when` also reads `summoned` false and the warlord's hp at least 1 (the killing blow calls no guard), and its `steps` sets `summoned`, so later hits under 60% spawn no second guard (one `population.spawn`, one guard); withdraw sets `withdrawn`, which the warlord's [conditional schedule](#conditional-schedules-toolbox-row-w10) reads at the next hour.
- **Crown.** The crown is an authored item held by the warlord; it falls into his corpse on death by [death@1](#death1--corpse-custody-and-same-body-return-m5-b-foundation) custody. No loot table, no new drop rule.
- **Known limits.** With whole hp values, `not {at_least_percent P+1}` means "at or below P%" only when no value lies in [P%, P+1%) of the maximum: at maximum 99, hp 60 (60.6%) also holds (6000 < 6039). An exact "at or below" needs a new field (follow-up if content needs it). Phases fire on `attack_result` only: a loss from a status, bleed or spell does not summon until the next hit. A `subject` that is another player's body reads false, and `maxima()` knows only the session's body (Realm follow-up, seams 1 and 2).
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the leaf reads the event subject's pool, never `world.character`; the reaction writes only `instance` facts and spawns.
  2. Reactions: met; each rule names its subject (`subject: "subject"`) and its target (`target: "warlord"`), so a hit on any other entity, a player included, fires nothing.
  3. Credit: met; the crown goes to the corpse, and kill credit is the encounter's validated credited character ([death@1](#death1--corpse-custody-and-same-body-return-m5-b-foundation)); the phases pay nothing.
  4. Time: met; no new job kind or clock read (spawned guards use row 37a's jobs); withdraw takes effect at the schedule's next hour.
  5. Scope: met; the boss is shared-world in the Realm: `summoned` and `withdrawn` are `instance` facts, so every player sees one summon and one withdrawal.
  6. Text: not applicable; authored narration lines only.
  7. Ownership: met; the crown moves by death@1 custody, nothing else changes owner.
  8. Trust: not applicable; nothing imported.
  9. Instancing: met; none built or assumed; one boss per world, shared as in line 5.
- **Book.** No new element and no [Book UI](book-ui.md) change.
- **Sampler.** `cartridges/boss_sampler`: a hall and a lair; the warlord (hp 20, hits for 1, holds the crown) in the hall, schedule to the lair when `withdrawn`; population `guards` (cap 2, day and night target 0; the summon spawns one); reactions `summon` and `withdraw`. Tests: `kernel/ts/test/boss.test.ts`, `mobile/authority/local-story/boss.test.ts` (cold reopen).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `boss_sampler`. Later: showcase bosses.
  - Reads: the subject's resource level and `resourceSpec` maximum, the `summoned` fact, `attack_result`'s `target_id`.
  - Writes: `population.spawn` ([row 37a](#phased-world-events-toolbox-row-37a)) and `fact.assign` (existing ops); no new op, event or job.
  - New parts: two optional `resource_compare` fields and one reaction filter; no new mechanic.

## NPC-NPC pair facts (toolbox row FD4)

Gap 4 of the [depth audit](../rnd/depth-and-ux-2026-10-13.md) (owner approved 2026-10-13): [W2](#entity-and-pair-facts-toolbox-row-w2) pairs an NPC with the character only; row FD4 adds one value per pair of NPCs, so rivalries, debts and romances among NPCs need no simulation. The PM brief is in Beads `loka-kgd.141` (2026-10-14).

- **Declaration.** A FactSpec with `npc_pair: true` (const; absent otherwise) is an NPC-NPC pair fact. It must also be `per_subject: true` with `scopes: ["instance"]`: who owes whom among NPCs is world state (FACT_SCOPE_UNSUPPORTED at `.cartridge.facts[<ref>].npc_pair` otherwise).
- **Row key.** The fact MutationTarget, `fact.assign` op, ScopedFact and `fact_changed` payload carry an optional `with_id` (EntityId) beside `subject_id`; the composer puts it into the target text. Rows are **ordered**: subject toward `with`. Debts and grudges are directional, an ordered key needs no hidden sort rule, and an author wanting a symmetric bond writes both rows. No new save section: the row lives in `facts` like any other.
- **Naming the two NPCs.** Every site naming a pair fact carries `with` (an NPC instance reference) and no `item`; `with` on any other fact, a pair fact without `with`, or `with` naming a spawn template or the site's own `npc` is FACT_SCOPE_UNSUPPORTED at that field. A pair fact is no weapon's durability fact (SCHEMA_VIOLATION): durability reads no partner.
  - `fact_compare`: the subject is the leaf's `npc` (or `subject: "target"`), the partner is `with`. A missing subject or partner reads false.
  - Reaction `fact.assign` and `fact.adjust`: the subject is the step's `npc`, else the event's declared subject (never the listener default or the body); the partner is `with`. The step writes nothing unless both are distinct NPC entities.
  - A W6 variant and a W10 case are `fact_compare` leaves, so they read pairs unchanged.
- **facts_typed.** A row has `with_id` exactly when its fact is `npc_pair`, and then its subject and `with_id` are two distinct NPC entities (`kernel/ts/src/mechanics/fact_typed.ts`); a pair row naming an item, a detail, one NPC twice, or no partner is a broken invariant.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the step's subject is its named NPC or the event's declared subject; no new `world.character` read.
  2. Reactions: met; no new trigger; the step names its subject from the event's declared subject or `npc`, never the listener default.
  3. Credit: not applicable; no payout.
  4. Time: not applicable; no delay or clock read.
  5. Scope: met; pair facts are world state, `instance` only; Realm audience: every player in the world reads one row per pair.
  6. Text: not applicable; variant lines are authored, `speech@1` unchanged.
  7. Ownership: not applicable; nothing owned moves.
  8. Trust: not applicable; nothing imported.
  9. Instancing: met; none built or assumed; one row per ordered pair per world.
- **Opt-in.** An `npc_pair` fact or a `with` field is optional. Without them nothing changes: every other cartridge keeps its bytes and hash.
- **Book.** No new element and no [Book UI](book-ui.md) change: the reading is an authored description variant.
- **Known limits.** No leaf reads "any pair" or counts rows. `with` names an authored NPC (not a spawn template, not the site's own `npc`), so a spawned NPC can be a pair's subject only, through the event's declared subject. A pair fact cannot be a weapon's durability fact or a group fact.
- **Sampler.** `cartridges/rivals_sampler`: the smith and the miller in the square, an apple. Giving the apple to the smith while the miller is present sets `gloats` (bool) for smith toward miller only; the smith's description then reads "A broad woman in a leather apron, polishing her apple where the miller can see."
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `rivals_sampler`. Later: the showcase's social district (loka-y6yg.4).
  - Reads: fact rows at (subject, with), the event's declared subject.
  - Writes: `fact.assign` (existing op) with `fact_changed` (existing event) at the pair target.
  - Writer ownership: reaction steps own authored pair facts, as for W2.
  - Jobs and save rows: none new; pair rows live in `facts`.
  - Reused: per_subject facts (W2), `fact_compare`, reaction fact steps, W6 variants, compose_target.
  - New: FactSpec `npc_pair`, the `with` field, the target's `with_id`.
  - Missing invariant: none (facts_typed covers the rows).

## Population plans reading populations (toolbox row W12)

[Toolbox row W12](../MECHANICS-TOOLBOX.md#ranked-toolbox); its sampler: "kill the hounds and the deer fill the fen; the deer never drop below the declared floor". The PM brief is in Beads `loka-kgd.135` (2026-10-14); the optional prey hunt is out (a later row reuses W13). [Declarations](cartridge.md#status-declarations) govern it. A [population plan](#c3-bounded-living-hounds-selected-contract) gains three optional fields and the policy set one leaf; the plan's job is otherwise unchanged.

- **Leaf.** `population_count {plan, at_least}` (`at_least` an integer from 1) holds when the named plan has at least `at_least` living members: slots 1 to `cap` whose row has a `member_id` and no `replacement_due` (a dead member keeps its id with `replacement_due` set and does not count). Derived on read from the slot rows; no RNG, no actor. A plan whose slot rows do not exist yet counts 0. Owned by `population@1`. Usable in any policy tree.
- **Plan gates.** `birth_when` and `wander_when`, each a policy. At a plan occurrence, a false `birth_when` births nothing above the floor; a false `wander_when` moves no member. Both are read at the occurrence's logical time on the world before the occurrence's own ops. They hold no actor, so their trees may use only `all`, `any`, `not`, `population_count`, `time_window`, `sky` and `barrier_state`; the compiler refuses any other leaf (SCHEMA_VIOLATION at the field). The gate covers every birth of the plan's job: an occurrence (ecology or encounter) and the end of a `population.suppress` window. Genesis ignores `birth_when` (genesis births to target as before, so no plan order matters), and so does `population.spawn` (as it ignores targets).
- **Floor.** `floor`, an integer from 1 to the plan's `day_target` (the smaller target), on a plan without `chance` (an encounter draw births one slot per roll and cannot keep a floor; SCHEMA_VIOLATION at `floor` otherwise). A member that dies in a slot at or below `floor` gets `replacement_due` equal to its death time, not death time plus `replacement_delay` (`deathSequence`, `kernel/ts/src/mechanics/death/sequence.ts`), and slots at or below `floor` birth whatever `birth_when` says. So the plan's next occurrence refills them; a death at the very instant of an occurrence waits for [the one after](#slot-written), whichever job runs first. Kills cannot be prevented, so "never below the floor" means: below it at most until the plan's next occurrence (at most one `wander_interval`, sooner at a night boundary). A `population.suppress` window outranks the floor (a quiet plan births nothing until it ends).
- **Opt-in.** `population_count` in any tree, or any of `floor`, `birth_when` and `wander_when`, is optional; a `plan` that names no population plan of the cartridge is UNRESOLVED_REFERENCE at the leaf's `plan`. Installed kernel 1.86. Chapter 1 and every existing sampler declare none and keep their bytes.
- **Same time.** Two plans' jobs due at one time run in the order of the plans' keys ([order of one instant](protocol.md#order-of-one-instant)), so one plan's count read at that time depends on that order. The sampler keeps its kills off a shared due time; the count is otherwise exact.
- **Book.** No new element and no line.
- **Realm seams** (owner rule `docs/decisions/owner-decision-realm-seams-2026-10-13.md`). 1 Actor: met: the plan gates read no actor (the leaf allow-list above); no new `world.character`. 2 Reactions: n/a: no trigger or step. 3 Credit: n/a: no payout; a kill credits as before. 4 Time: met: the floor refill and the gates run on the plan's logical job; no device clock, no skip, no new `from`/`until`. 5 Scope: met: the count reads world-state slot rows; a birth is a world change every player in the room sees. 6 Text: n/a: no text. 7 Ownership: n/a: nothing owned. 8 Trust: met: the count is derived from this authority's own slot rows; no receipt or import read. 9 Instancing: met: a plan is shared-world; none assumed.
- **Known limits.** The gates read world state only (no actor, fact or quest leaf). The floor is per slot, so a floor plan refills slots 1 to `floor`, not any living member below it. Same-time job order above.
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) holds: the gates and the floor ride the plan's existing job on the logical clock. No new job, event, op or save section.
- **Sampler.** `cartridges/fen_sampler`: [row 10](#time-windows-hour-and-moon-gates-toolbox-row-10)'s calendar shape (100 units an hour, 10 hours a day); a fen (entry) and a hollow; `hounds` `{home hollow, area [hollow, fen], cap 1, targets 1, replacement_delay 100000, wander_interval 100}`; `deer` `{home fen, area [fen, hollow], cap 3, targets 3, floor 1, replacement_delay 200, wander_interval 100, birth_when not population_count {hounds, at_least 1}}`. Genesis gives one hound and three deer. Deer slain in slots 2 and 3 stay dead past their delay while the hound lives; once the hound is slain, the next occurrence births both. The slot-1 deer slain while the hound lives is reborn at the next wander boundary (`kernel/ts/test/fen.test.ts`, `test/loka/content_fen_test.exs`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `fen_sampler`. Later: a quest plan's floor; the prey hunt row.
  - Reads: slot rows of any plan (the leaf); the plan's `floor` (the death sequence and `births`).
  - Writes: none new: the existing birth, wander and `population.slot` ops.
  - Events, jobs and save rows: none new.
  - Reused: `holds` and the policy walkers, `births`, `wanders`, the death sequence, population plans.
  - New: the `population_count` leaf, three plan fields; no foundation change.

## Delayed reactions (toolbox row FD1)

A `wait` in a reaction's `steps` is source only: it lowers to these rules ([Source shortcuts](cartridge.md#source-shortcuts)), with this section's fire and cancel rules.

[Toolbox row FD1](../MECHANICS-TOOLBOX.md#ranked-toolbox) (source: `docs/rnd/depth-and-ux-2026-10-13.md` gap 1): "a consequence arrives later; a rule reads how long ago something happened". The PM brief is in Beads `loka-kgd.138` (2026-10-14). [Declarations](cartridge.md#delayed-reaction-declarations) govern it. Facts hold plain values (no write time), so the row stores a time in an int fact.

- **`after`.** A [reaction@1](#reaction1-kerneltssrcmechanicsreactionts) rule may carry `after: <int >= 1>`, in game seconds, on the whole rule (not per step). On delivery its `when` is read as today; when it holds, the rule writes one `job.schedule` in its writer group instead of its steps: job `{kind: "reaction", key: <rule key>}`, `actor_id` the delivery's actor (RS-4's [Attribution](#reaction1-kerneltssrcmechanicsreactionts): the subject's character, else the event's `actor_id`, else the root actor), due at `max(cause time + after, horizon + 1)` for a root command's delivery, where the horizon is the proposal's clock (a wait's `until`), and at `cause time + after` for a delivery inside a job run.
- **Fire.** The job runs as any `run_job` (decided `job_ran`): it completes, then the rule answers it: its `when` is read again for the stored actor at the due time, and when it holds the steps run for that actor at that time, as a delivery whose event has no subject (`lateRule`, `kernel/ts/src/mechanics/delayed.ts`). A `when` that fails at fire time writes nothing but the completion: a fact guard is the only cancellation. A rule gone from the cartridge, or a step that faults or throws then (a quest no longer active, a `fact.assign` to a durable fact), completes the job with none of the rule's writes, events or lines: a pending job would wedge every later advance. A fault or a passed limit is recorded, as any [dropped answer](protocol.md#budgets), and does not touch the rule's other runs of that instant. Each fire counts as one delivery and its `when` reads as query steps in that run's own budget. The job never reads `world.character`.
- **Event-bound steps refused.** A rule with `after` may not carry `barrier.set`, `event.emit`, `item.move`, `npc.move` ([row FD5](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22)), `population.suppress`, `replenish.run` ([hs-1](#replenish-on-an-event-homestead-hs-1); by the brief, though it reads no subject) or a `status.apply` with `co_present` or `tag` (they read the event or its room); the compiler refuses it (SCHEMA_VIOLATION `invalid_value` at the step's `op`). The fired job keeps its actor but not the event's subject ([RS-4](#reaction1-kerneltssrcmechanicsreactionts)'s NPC-entrant no-op, the trigger's own quest holder), so they also refuse `quest.activate`, `quest.resolve` and `quest.fail`; storing the subject on the job would lift this. An entity or pair fact step without `npc` or `item` writes nothing at fire time (no subject). Known limit: an untargeted `status.apply` or `status.cure` lands on the stored actor's body, which for an NPC-subject trigger (an NPC's death or entry) is the root player; storing the subject on the job (`loka-v86w`) fixes it.
- **`fact.stamp`.** The step `{op: "fact.stamp", fact, npc?, item?}` writes the delivery's logical time (the due time when fired) into an int fact, lowered to the existing `fact.assign` op (so it emits `fact_changed` when the value changes). The fact must be an int fact without `maximum` and with `minimum` absent or at most 0 (SCHEMA_VIOLATION `invalid_value` at the step's `fact`).
- **`time_since`.** The policy leaf `{op: "time_since", fact, npc?, item?, at_least: <int >= 0>}` (fact@1) holds when `clock - value >= at_least`, the fact read as `fact_compare` reads it; one query step. A fact never stamped holds its default (0 for the stamp's facts), so the leaf holds once the clock reaches `at_least`. The fact must meet `fact.stamp`'s rule.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the job stores `actor_id` when scheduled and the fire reads it, never `world.character`.
  2. Reactions: met; the actor is the delivery's resolved actor, captured once; a fired step's subject is that actor's body or its named NPC or item, never a listener default.
  3. Credit: not applicable; no shared payout (`experience.grant` goes to the stored actor).
  4. Time: met; delays and `time_since` are game seconds on the world clock; no device clock, no skip, no `from`/`until`.
  5. Scope: met; steps and the stamp write at each fact's declared scope (player facts per player); one job per delivery, no once-per-world event.
  6. Text: not applicable; no text, `speech@1` unchanged.
  7. Ownership: not applicable; `item.move` is refused on a delayed rule.
  8. Trust: met; the job row is this authority's; the job invariant requires `actor_id` on a reaction job, but no check ties it to a character row (Known limits).
  9. Instancing: not applicable; none built; the job is per actor.
- **Opt-in.** `after`, `fact.stamp` and `time_since` are optional. Installed kernel 1.90. Chapter 1 declares none.
- **Book.** No new element and no line.
- **Known limits.** A root command's delay that would end inside its own advance arrives 1 s after the advance ends: never early, possibly late (the composer refuses a root job due inside the proposal's advance; PM ruling 2026-10-14). A delay caused inside a job run is queued and runs at its due time inside the same wait. So a delayed rule whose fire changes the fact it watches keeps firing inside one long wait, which faults `budget_exceeded` past 1,024 firings (`due_jobs_per_advance`) where the same span in shorter waits passes. No subject is carried: fired steps reach only the actor's body and named NPCs and items. No `job.cancel` by content. `after` is per rule, not per step. A reaction job's `actor_id` is not checked against the character rows on reopen. No loader check refuses a step that throws yet.
- **Traps.** No RNG; one bounded job per delivery; the stamp is an existing fact write.
- **Sampler.** `cartridges/raid_sampler` adds the instance int fact `raided_at` (default 0) stamped by `raid`, and the rule `aftershock` (`fact_changed {raided}`, `after` 600, `when` `fact_compare {raided equals true}`, `steps [fact.adjust {aftershocks 1}]`) with its instance int fact `aftershocks` (0 to 100). A raid at 1000 (hourly waits) schedules `aftershock` at 1600. One wait to 1900 fires `raid` at the wait end (row 37a): `raided_at` 1900, `aftershock` due 2500. A cause inside a wait runs at its due time: a test rule `after` 100 on the 1600 aftershock runs at 1700 in one wait to 1800, as in hourly waits (`kernel/ts/test/raid.test.ts`). A rule `after` 30 on the bell's 60 s `ring_bell` (a root event) is due at 61 (`kernel/ts/test/scripted_actions.test.ts`). Two delayed rules writing one fact, or one body's status, in one advance share its writer group, so both apply (a `status.apply` due at 1600 and a `status.cure` of that status due at 1601): a fired run writes each row in the group the advance already gave it, through the same holder map an ordinary reaction uses. A `time_since {raided_at, at_least 600}` reads false at 1599 and true at 1600 after a stamp at 1000; on a fresh world it is true from 600. A real-SQLite save closed with the job pending cold-reopens and fires it once (`mobile/authority/local-story/raid_aftermath.test.ts`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `raid_sampler`. Later: the showcase's cause-and-effect slice.
  - Reads: the rule's `when` at both times, the job row's `actor_id`.
  - Writes: `job.schedule`, `job.complete` and the steps' existing ops; `fact.stamp` lowers to `fact.assign`.
  - Events, save rows: none new; the job is a `JobRow` with existing columns (`job`, `actor_id`).
  - Reused: `sequence`, the job drain, `fact.assign`, `fact_compare`'s read.
  - New: `after`, the reaction job kind, `fact.stamp`, `time_since`; foundation: the job composer and the job invariant admit `actor_id` on a `reaction` job (PM ruling 2026-10-14, second opinion).
  - Missing invariant: none (job rows are checked by the job invariants).

## Storylet deck (toolbox row FD3)

Retired (owner 2026-10-23, Beads `loka-x6t.125` batch; [toolbox row FD3](../MECHANICS-TOOLBOX.md#ranked-toolbox)). A scripted action `target` `{kind: "storylet"}` is refused by the schema in the compiler and the kernel (SCHEMA_VIOLATION at `target.kind`), `GameView.storylet` is removed, a scene `on {action}` names its `room` or `detail` again, and `cartridges/storylet_sampler` is deleted. The deck was projected but never drawn in the Book; an opportunity is an action on a person or fixture page instead ([room page anatomy](book-ui.md#room-page-anatomy)).


## Sneak and hide (toolbox row 16)

[Toolbox row 16](../MECHANICS-TOOLBOX.md#ranked-toolbox); the PM brief is in Beads `loka-nfdq` (2026-10-14). Hiding is content: a detail scripted action with an opposed check, a reaction on its `check_passed` applying a `hidden` status ([SR8](#perception-and-concealment-on-a-status-toolbox-rows-sr6-and-sr8)). The row adds one reader field, so a keen NPC sees through it, and one consequence, so being spotted ends it.

- **Declaration.** A status beside `concealment` may declare `pierced_by: {skill, attribute}` (both DefinitionRefs, both required). A seer whose `attribute` value is strictly greater than the holder's [G5](#skill-growth-and-opposed-checks-toolbox-rows-5-and-g5) `skill` level sees through it; equal stays hidden; no RNG (`pierces`, `kernel/ts/src/mechanics/status/shared.ts`). An NPC seer reads its declared value ([G3](#statuses-on-npcs-and-things-toolbox-row-g3) `npcValue`), the player's body its character's value. A holder with no character (a hidden NPC) is never pierced. `pierced_by` without `concealment` is SCHEMA_VIOLATION at `pierced_by`; a skill or attribute naming nothing is UNRESOLVED_REFERENCE at `pierced_by.skill` or `.attribute` (`lib/loka/content/status.ex`).
- **Spotted.** When [G11](#standing-and-disposition-toolbox-rows-15-and-g11) entry engagement opens an encounter (`engage`, `kernel/ts/src/mechanics/disposition.ts`), it also cures every active concealment status on the entering body, with or without `pierced_by`: attacking reveals you whatever hid you (`cureOps`, writer group 0). A cure emits no `status_expired`.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the holder's character is `actorOf` its body; engage reads the command's actor; no `world.character` read.
  2. Reactions: not applicable; hiding is content on the existing `check_passed` subject rule.
  3. Credit: not applicable; no payout.
  4. Time: met; the duration is game seconds from the cartridge; no clock read.
  5. Scope: not applicable; no fact; the status row is keyed by body and the concealment is read per seer.
  6. Text: not applicable; the spotted line is the authored engage line.
  7. Ownership: not applicable; nothing owned moves.
  8. Trust: not applicable; nothing imported.
  9. Instancing: not applicable; none built or assumed.
- **Opt-in.** `pierced_by` is optional. Before row 16 a concealed player was engaged only by an NPC whose `see_invisible` beats an `invisible` status; that encounter now also ends the invisibility. Every other cartridge keeps its bytes and hash.
- **Book.** No new element and no [Book UI](book-ui.md) change: the Conditions line shows `hidden` and drops it when spotted; the engage line says who spotted whom.
- **Known limits.** A reaction on `entity_entered_room` that applies a concealment status is refused at compile (OUTCOME_MISMATCH at its `steps[i].op`, `lib/loka/content/reactions.ex`), since the engage cure on the same move would fault `conflicting_write`. Other same-move writes of a concealment on the entering body are not refused and still fault: a `fact_changed` chain from an entry reaction, a reaction on the patrol or expedition events the move emits, and an entry reaction that cures a concealment (loka-5i4c). Only entry engagement reads `pierced_by` and only it ends the concealment: talk, trade and the other G11 readers ignore concealment as before (SR8). A failed hide does not end an earlier `hidden`; content cures it with a reaction on `check_failed` if wanted. No sense, light or distance enters the comparison.
- **Sampler.** `cartridges/sneak_sampler`: the lane (barrels, rating 0, scripted action `hide`), the east gate (a sentry, alertness 1), the east keep (a captain, alertness 3). Unhidden, the sentry engages; after one hide (stealth level 1) the sentry does not, and the captain spots the player and the encounter ends `hidden`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `sneak_sampler`. Later: row 33's witness read and W15.
  - Reads: the holder's status rows and declarations, the holder's skill facts (level), the seer's attribute.
  - Writes: G3 `status.transition` through `cureOps` on engage.
  - Events, jobs and save rows: none new (a cure emits no `status_expired`).
  - Reused: SR8 `concealed`, G5 `level`, G3 `npcValue`, G11 `engage`, `cureOps`, `SCHEMA_VIOLATION`.
  - New: `StatusDefinition.pierced_by`, the pierce clause, the engage cure.
  - Missing invariant: none. Named exceptions: none.

## Theft, fence and witnessed offense (toolbox rows 33 and 34)

[Toolbox row 33](../MECHANICS-TOOLBOX.md#ranked-toolbox), with row 34 merged in; the PM brief is in Beads `loka-icr4` (2026-10-14). Theft is a second admission path for containment's `take`; the stolen mark and the notice are written by containment, wanted is content: a reaction on the notice.

- **Declaration.** `world.theft {skill, attribute, stolen, noticed, narration {seen, unseen}}` (`protocol/cartridge.schema.json`). `skill` and `attribute` name this cartridge's definitions; `stolen` a per_subject bool fact at scope `instance` (FACT_SCOPE_UNSUPPORTED at `world.theft.stolen` otherwise); `noticed` an event key; both narration keys resolve (UNRESOLVED_REFERENCE). An NPC may declare `locks {get}` ([G7](#access-locks-toolbox-row-g7); `protocol/entity.schema.json`), and a shop offer `stolen: true` (a fence offer); without `world.theft` either is SCHEMA_VIOLATION `invalid_value` at the NPC's `locks` or the offer's `stolen`, since nothing would read it (ruling 2026-10-15). The compiler: `lib/loka/content/theft.ex`.
- **Admission.** With `world.theft` declared, `take` may name an item that a living NPC in the actor's room directly holds (`theftRefused`, `kernel/ts/src/mechanics/containment/theft.ts`). Items inside what the NPC holds stay `not_present`. The NPC's `get` lock, the item's own `get` lock chain and the carry limit refuse as for any take. The NPC's holdings that its `get` lock admits for the viewer are listed on its entry with their take action (GameView `contents`); a bank vault's locked pool stays unlisted.
- **Effect.** The move, then `fact.assign` of `stolen` true on the item, then one use of `skill` (G5), then, when seen, `custom_event` `noticed` with `subject_id` the thief's body. The event schema has no second subject, so the victim is not on the event; a reaction reads the thief (`subject: doer`). The line is `narration.seen` or `narration.unseen`.
- **Noticing (the bystander rule).** The living NPCs in the room that are not blind and that the thief's body is not concealed from ([SR8](#perception-and-concealment-on-a-status-toolbox-rows-sr6-and-sr8)) see the theft (`witnesses`, `kernel/ts/src/mechanics/senses.ts`). The victim notices when it sees the theft and the thief's `skill` level is strictly below the victim's `attribute` value (absent: 0); a blind victim never notices (ruling 2026-10-15). Every other seer is a witness. So an unseen theft needs the victim unaware or unseeing, and either alone with the thief or the thief concealed from every bystander. No RNG.
- **Stolen fact.** Only containment writes it: an authored write (a reaction, scripted action or dialogue effect) is RESERVED_FACT. The mark stays on the instance through later moves.
- **Fence.** A shop's `sell` takes an instance only when its stolen fact equals `offer.stolen === true`: a fence buys only stolen instances and a clean shop only clean ones (`invalid_state` otherwise). `stolen` on a stock offer is SCHEMA_VIOLATION at the offer's `stolen`. Custody exception: a clean offer's item must start held by its provider ([Peg's shop](#pegs-immediate-shop-b3-selected-contract)); a `stolen: true` offer may name an item that starts held by any NPC (a non-stolen offer naming another NPC's item stays UNRESOLVED_REFERENCE at the shop).
- **Vault.** With `world.theft` declared, every NPC named as a deposit or withdraw `vault` ([rows 24 and 25](#property-and-bank-toolbox-rows-24-and-25)) must declare `locks.get`, or the service is SCHEMA_VIOLATION `invalid_value` at its `benefit.vault`: theft from the shared pool would drain every player's mirror.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the thief is the command's actor and its body; no `world.character` read.
  2. Reactions: met; the notice's subject is the doer (the thief), so wanted lands on the thief.
  3. Credit: not applicable; no payout.
  4. Time: not applicable; no duration or clock read.
  5. Scope: met; `stolen` is per item instance, wanted a player fact.
  6. Text: not applicable; authored narration keys.
  7. Ownership: met for custody only; the item moves to the thief like any take, and the mark records the provenance.
  8. Trust: not applicable; nothing imported.
  9. Instancing: not applicable; one shared vault pool, guarded by the required lock.
- **Opt-in.** `world.theft` is optional; an NPC's `locks` and a `stolen` offer need `world.theft`. Without `world.theft` nothing changes: an NPC's holdings are not listed and a take on them is `not_present`. Every other cartridge keeps its bytes and hash.
- **Book.** No new element: a living NPC's holdings (GameView `kind` `npc`) show on its Look page as one prose sentence of item links, a corpse or container's on its Inside page ([Book UI](book-ui.md#item-details-and-takedrop); owner 2026-10-30, loka-aqnc; `mobile/app/book/theft.test.ts`).
- **Saves.** The take is a containment transfer and the mark an entity fact row. A cold reopen after a theft and a fence sale replays (`mobile/authority/local-story/theft.test.ts`).
- **Known limits.** Theft is the only offense kind; assault and trespass stay row 35 and later. The notice is law-only; a reaction's `witness` filter ([row FD5](#witness-ledger-and-reaction-moves-toolbox-row-fd5-loka-kgd22)) reads the same bystander rule for content facts, so a victim named as `witness` saw the thief but need not have noticed; "the victim noticed" is reachable only through the `noticed` event, which also fires when a bystander alone saw. Every other living NPC that sees the thief is a witness, an escort or hireling travelling with the thief too. No theft from inside a container an NPC holds, from a dead NPC or from another room. Noticing reads no light, sense range or distance, and no sleep: a sleeping NPC notices as if awake, since no NPC sleep status reader exists. Stealing an item back from a fence is an ordinary theft; the item stays marked stolen. Wanted is never cleared by the kernel; content clears it.
- **Sampler.** `cartridges/theft_sampler`: the square (a lone merchant, alertness 0, holding a purse with a coin in it), the market west (a shopkeeper, alertness 0, selling a clean ring for 8 and buying it for 5, beside a guard, alertness 3, holding a badge, hostile while `wanted`), the alley east (a fence buying stolen purses and rings for 3) and the strongroom south (a teller's deposit service, the vault NPC, pennies 20, holding a ledger under an always-refusing `get` lock). The player starts with 10 pennies and stealth 0. The purse lifts unseen and marked; the ring lifts seen beside the guard, `theft_seen` sets wanted and the guard engages on the next entry; the shopkeeper refuses the stolen ring and the fence a clean one; the fence buys the stolen purse; a hidden thief lifting the badge is still seen by the alert guard, and with the guard at alertness 0 the shopkeeper does not see it; the ledger refuses `permission_denied` and the coin stays `not_present`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `theft_sampler`. Later: FD5, rows 35 and 36, W15.
  - Reads: the item's holder and its room, `living`, G7 locks, G5 `level`, G3 `npcValue`, SR8 `concealed` and `perceives`, the stolen fact.
  - Writes: containment's move, `fact.assign` of `stolen`, G5 practice, `custom_event`.
  - Events, jobs and save rows: none new (`custom_event` and entity fact rows exist).
  - Reused: containment take, `lockRefused`, `chainRefused`, `carrying`, `practised`, `assigned`, `npcsIn`, commerce sell, W1 reactions, `RESERVED_FACT`, `FACT_SCOPE_UNSUPPORTED`.
  - New: `world.theft`, `NpcDefinition.locks.get`, `ShopOffer.stolen`, `theftRefused`, `witnesses`, the theft owner of `stolen`, the vault compiler check, the refusal of `locks` or `stolen` without `world.theft`, the custody exception, containment composing `scripted_action` (`COMPOSES`, `kernel/ts/src/runtime/decision.ts`).
  - Missing invariant: none. Named exceptions: the fence custody exception above.

## Witness ledger and reaction moves (toolbox row FD5, loka-kgd.22)

[Toolbox row FD5](../MECHANICS-TOOLBOX.md#ranked-toolbox) (Beads `loka-kgd.142`) with W1's NPC arrival (Beads `loka-kgd.22`). Both are reaction@1 vocabulary: a filter and a step, no new event, job or save row.

- **Witness filter.** `on.witness` (an NPC) on `item_acquired`, `item_dropped`, `action_completed`, `check_passed`, `check_failed`, `entity_died` and `attack_result` holds when that NPC's authored instance is among the witnesses of the event's subject (the [reaction@1](#reaction1-kerneltssrcmechanicsreactionts) Subject column, else the actor's body): alive, in the subject's room, not blind, and the subject not concealed from it unless its `pierced_by` lets the NPC see through, and never the subject itself ([theft's bystander rule](#theft-fence-and-witnessed-offense-toolbox-rows-33-and-34), `witnesses`, `kernel/ts/src/mechanics/senses.ts`). The filter only selects; it never changes the delivery's actor or subject, so `fact.assign ... npc` writes the named NPC's entity or pair fact at the Actor column's scope. On `item_acquired` the subject is the holder: a take is seen through the taker, a give through the recipient.
- **Move step.** `npc.move {npc?, room?}` jumps the named NPC's authored instance, else the event's subject when it is an NPC, to `room`, else the event's room, as a schedule move does (no exit, passage or lock), from where an earlier step of the advance left it, in the writer group of an earlier write of that NPC (else the delivery's), and emits `entity_entered_room {entity_id, room_id}` at the cause's logical time, so a rule on that NPC's arrival (`on.npc`) fires in the same command (`moveNpc`, `kernel/ts/src/mechanics/containment/react.ts`). Nothing happens when the NPC is dead, engaged, a following escort (escort@1: never detached) or blocked from moving (`moves`), already in the room, no room resolves, or the delivery's character is in a running scene. reaction@1 composes `movement` for the event (`COMPOSES`, `kernel/ts/src/runtime/decision.ts`).
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; no `world.character` read.
  2. Reactions: met; `witness` filters and never re-attributes; `npc.move` takes its NPC from the step or the subject, never the listener.
  3. Credit: not applicable.
  4. Time: met; the move happens at the cause's logical time.
  5. Scope: met; a witnessed fact is written at the delivery's scope (gratitude is a player fact), the NPC's position is world state that every player sees.
  6. to 9.: not applicable.
- **Opt-in.** A `witness` filter or an `npc.move` step is optional ([declarations](cartridge.md#witness-and-move-declarations)). Installed kernel 1.95. Chapter 1 declares none.
- **Known limits.** Range is the room only: no hearing or line of sight beyond it (G6 senses gap 5 stays open). The filter reads the world before the command: an NPC that moved out earlier in the same advance still witnesses (Beads `loka-kgd.154`). A delayed rule may not carry it (no stored subject). A schedule or population step later in the same advance may move the NPC again.
- **Samplers.** `cartridges/rivals_sampler`: the baker (in the mill; tests place him in the square) grows grateful when he sees the apple taken (`reactions/witnessed.json`). `cartridges/reactions_sampler`: a bone dropped in the yard brings the crow down from the roost, and its arrival sets `crow_fed`. Tests: `kernel/ts/test/witness.test.ts`, `kernel/ts/test/reactions_sampler.test.ts`, `test/loka/content_witness_test.exs`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `rivals_sampler`, `reactions_sampler`. Later: rows 35 and 36, W15, the showcase social district.
  - Reads: the event subject, `witnesses` (SR8 `concealed`, `perceives`, `living`), the NPC's container, `engaged`, `moves`, the escorts, `running`.
  - Writes: `fact.assign` (existing), `entity.transfer` (existing op).
  - Events, jobs and save rows: none new; `entity_entered_room` exists.
  - Reused: W1 filters and delivery, W2 entity and pair facts, row 33 `witnesses`, row 41 `moveItem` writer-group join, `eventRooms`.
  - New: the `witness` filter, the `npc.move` step, reaction@1 composing `movement`.
  - Missing invariant: none.

**Plan move (Settle S4-1).** `npc.move {plan, room}` (Beads `loka-mytp.2`) moves every living member of a population plan instead: the members are the plan's slot rows' `member_id`s, sorted by EntityId, and each takes the single-NPC body above (`moveOne` in `kernel/ts/src/mechanics/containment/react.ts`: dead, engaged, escorting or rooted members stay; one `entity_entered_room` each). A plan with no living member is a no-op. A move into a room with an entrant-triggered `narrate` rule says that line once per member (see narrate's "every entrant" limit). A member moved out of its home stays `held`, as a spawned member is. Prey moved out of its plan's `area` does not flee from the player until it is back in it (`runSight`, `kernel/ts/src/mechanics/population/behavior.ts`). `plan` never comes with `npc`, and needs `room` (SCHEMA_VIOLATION `invalid_value` at `steps[i].plan`, compiler only, so the bare `npc.move` form keeps its schema).
- **Realm seams.** 1, 4, 5 and 9 met as above; 2 met (the NPCs come from the plan, never the listener); 3 and 6 to 8 not applicable.
- **Spawn and move in one hour (`loka-kgd.159`).** `population.spawn` records the newborn's writer group in the cascade's holders, so a plan move of it joins the group, and the loader accepts a member in its plan's area, in a room a plan move step of that plan names, or in a room an `npc.move` with no plan and no npc names (it moves the event's subject). A later hour's band out reloads the same way.
- **Known limits.** A wait crossing many hours runs one `clock_hour` delivery (schedule@1 catch-up collapses, `kernel/ts/src/mechanics/schedule/daily.ts`), so a spawn hour and a later band-out hour do not both fire in one long wait.
- **Composition record.** Consumer: `settle_sampler`; later Settle content (parked). Reads: slot rows, `living`, `engaged`, `moves`, the escorts. Writes: `entity.transfer`, `entity_entered_room` (existing). Jobs and save rows: none. Reused: the FD5 move body, its writer-group join, the slot rows, `held`. New: the `plan` field, `moveOne`, two loader clauses. Missing invariant: none. Sampler: `cartridges/settle_sampler` (`reactions/band_out.json`).

## Recognition and earned titles (toolbox rows W15 and FD9)

[Toolbox rows W15 and FD9](../MECHANICS-TOOLBOX.md#ranked-toolbox) (Beads `loka-kgd.146`): who the character is to the world, built from W2 pair facts, W6 variants, G3 statuses and row 46 topics. Story subset only; the Realm's identity rules are the owner's.

- **NPC recognition is content.** An NPC's `name` is its unknown form; a `name_variants` entry reading a pair fact at the NPC (`fact_compare {fact: knows_name, subject: "target", equals: true}`, the fact `per_subject` with scope `player`) names it once a dialogue choice's `fact.assign` writes that fact at the speaker. Every GameView reader of an NPC's short name now resolves its variants for the viewing character: the room list, Knowledge `known_npcs`, the combat `name` and `active_opponents` (each with its seen-only hp `band`, [protocol](protocol.md#gameview)), an exit's `sight`, and an escort's `leader_name`.
- **Displayed name.** `world.identity {name, name_variants?}` ([declarations](cartridge.md#identity-declarations)) is the character's displayed name: GameView `actor_name`, the first `name_variants` entry whose condition holds, read with the actor's body as target (so `status_active {subject: "target"}` reads the character's own statuses), else `name`. Order is first match, so a disguise listed before a title hides it. Absent without `world.identity`.
- **Disguise** is a G3 status on the body; an NPC's `disposition.hostile` may read `not status_active {subject: "self", status}` to let a disguised, wanted character pass. No arrest, recognition check or disguise stripping.
- **Earned title** (FD9): a topic fact, granted the row 46 way (here an `entity_entered_room` reaction with a `when` that it is not yet known), is read by a name variant.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the name and every NPC name are read for the viewing character, never `world.character`.
  2. Reactions: met; nothing new fires.
  3. Credit: not applicable.
  4. Time: met; a disguise ends at its status expiry.
  5. Scope: met; `knows_name` is a player-scoped pair fact, each character's own.
  6. Text: met; every name is an authored text key; no player-typed name.
  7. Ownership: not applicable; nothing owned moves.
  8. Trust: not applicable; nothing imported.
  9. Instancing: not applicable; none built or assumed.
- **Opt-in.** `world.identity` is optional. Installed kernel 1.97. Chapter 1 declares none and shows no `actor_name`.
- **Known limits.** The text player's lines and water narration still show the base short. No player-typed name.
- **Sampler.** `cartridges/identity_sampler`: the square's hooded stranger, the notice (wanted), the cloak rack (disguised, two game hours; its 1 mv per hour tick is there because a timed status with no other effect needs a non-zero `per_tick` (cartridge.schema.json)), the den (Houndbane title) and the gate guard.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `identity_sampler`. Later: FD7, the showcase social district.
  - Reads: W6 `describe`/`describeEntity`, W2 pair facts, G3 `status_active`, topics facts.
  - Writes: none new (`fact.assign`, `status.apply` exist).
  - Events, jobs and save rows: none new.
  - Reused: W6 variants, W2 scope checks (`FACT_SCOPE_UNSUPPORTED`, the name variant read with no fact subject), G3 statuses, row 46 reactions.
  - New: `world.identity`, `displayedName`, GameView `actor_name`.
  - Missing invariant: none.

## Ask about a topic (toolbox row FD7)

Gap 7 of the [depth audit](../rnd/depth-and-ux-2026-10-13.md): [Toolbox row FD7](../MECHANICS-TOOLBOX.md#ranked-toolbox) (Beads `loka-kgd.144`, kernel half; no Book change, [owner decision](../decisions/owner-decision-settle-and-fd7-2026-10-14.md)). A fourth `speech@1` verb asks an NPC about a topic the actor knows, so a told line needs no dialogue tree.

- **Command.** `ask {actor_id, target_id, topic}` (`protocol/command.schema.json`); `topic` is a topic reference (the GameView input `topic`, ActionInput `topic`). The ActionSet offers it as `room_occupants` with input `topic` (`VERBS` in `kernel/ts/src/commands/verbs.ts`), listed only on an NPC that declares `ask`.
- **Admission** (`askRefused` in `kernel/ts/src/mechanics/speech/ask.ts`, in order): no body or an open conversation, `invalid_state`; the target not an NPC, `not_found`; not alive in the actor's room, `not_present`; no `ask`, `invalid_target`; hostile ([G11](#standing-and-disposition-toolbox-rows-15-and-g11)), `invalid_state`; the topic not among the GameView's `topics` (not declared, its fact not true for the actor, or a [hook](#hooks) already used), `invalid_state`. A hostile NPC's ask is listed unavailable with that reason. While a conversation is open the verb leaves the ActionSet as every speech verb does, so Step refuses it `unsupported_capability` at admission.
- **The answer.** `NpcDefinition.ask {unknown, answers}` (1 to 32 answers `{topic, text, when?, grants?}`). The first answer in authored order whose `topic` matches and whose `when` holds (the asker as actor, the NPC as target, so `subject: "target"` reads a pair fact) answers (`answerTo` in `kernel/ts/src/mechanics/speech/shared.ts`); none means `unknown`. Accepted outcome `asked`: narration is the answer's `text` or `unknown`, bound to the asked NPC as `speaker` (loka-548k); event `asked {entity_id, topic, answered}` at position 1; an answer's `grants` names a topic the actor then learns through [topic@1's grant](#lore-codex-and-deduction-toolbox-row-46) (its `fact_changed` follows). No time passes and no cooldown applies.
- **Reactions.** A trigger `{event: "asked", npc?, topic?, answered?}` (`FILTERS` in `kernel/ts/src/mechanics/reaction.ts`); its subject is the asked NPC (`SUBJECT`), delivered to the asker.
- **Free text** ([trap 9](../MECHANICS-TOOLBOX.md#traps)). None: the topic is a reference and the lines are authored keys; `speech@1`'s `word` is unchanged.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; `p.actor_id` and its body; `when` reads the asker with the NPC as target.
  2. Reactions: met; `asked` declares the NPC as subject, delivery is the asker's.
  3. Credit: not applicable.
  4. Time: not applicable; no advance.
  5. Scope: met; topic facts, `wanted` and the trust pair fact are player scope.
  6. Text: met; `speech@1`'s `word` unchanged, the topic is a reference.
  7. to 9.: not applicable.
- **Opt-in.** An NPC's `ask` needs `speech@1` and `topic@1` (UNDECLARED_CAPABILITY at `npcs/<key>.ask`), as does an `asked` trigger ([declarations](cartridge.md#ask-declarations)). Installed kernel 1.96. Chapter 1 declares none.
- **Book.** No change in this half; the GameView already lists the action with its `topic` input.
- **Known limits.** The asked NPC never turns or remembers by itself: a reaction writes any consequence. An unknown answer and an unanswered `when` read the same. One topic per ask.
- **Sampler.** `cartridges/ask_sampler`: gate and square; entering the square teaches mill and moon. The smith answers mill (granting smugglers) and, after her talk's help raises trust to 1, smugglers; the guard answers moon, and asking him about smugglers sets `wanted`, after which he is hostile and refuses; the miller has no `ask` (`kernel/ts/test/ask.test.ts`, `test/loka/content_asks_test.exs`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `ask_sampler`. Later: the showcase social district.
  - Reads: containers, NPC life, disposition, topic facts, pair facts in `when`.
  - Writes: `fact.assign` through the grant; events: the new `asked`, the existing `fact_changed`. Jobs and save rows: none new.
  - Reused: speech admission, G11 disposition, `holds` with a target, topics `grant` and `knownTopics`, the W1 filter table, UNDECLARED_CAPABILITY.
  - New: command `ask`, input `topic`, `NpcDefinition.ask`, event `asked` with its trigger and filters `topic` and `answered`, `answerTo`.
  - Missing invariant: none. Named exceptions: none.

## Built rooms (toolbox row S2 foundation)

[Toolbox row S2](../MECHANICS-TOOLBOX.md#ranked-toolbox), Built rooms slice 1 second half (Beads `loka-kgd.109.1`, `loka-1q3n`): a paid service raises a structure as a room on an authored site at once; the player walks in. Declarations: [structures and sites](cartridge.md#structure-and-site-declarations) (construction@1). Save rules: [save.md, Built rooms](save.md#built-rooms).

- **Command.** None new: `use_service` on a service whose benefit is `{op: "build", structure, site, direction}` (`protocol/step.schema.json` `Step`). The compiler resolves the refs and checks that `direction` is one of the site's `site.directions` and `structure` one of its `site.structures`. The ActionSet offers it as every service: key the action's, target the provider, no input.
- **Admission** (`transition` in `kernel/ts/src/mechanics/service/shared.ts`, as every service, then `unbuildable` in `service/build.ts`): after the price, a built row already on that site and direction refuses `invalid_state` `service.site_taken`; as many built rows as `world.construction.max_total` refuse `invalid_state` `service.construction_full`. The offer shows the same refusal as the press (`kernel/ts/test/built.test.ts`). A failing action policy refuses `invalid_state` with no message, as for every action.
- **Effect.** The payment, then one `entity.create` (`raised` in `service/build.ts`): identity `{id: mint, definition: the structure, origin: built {site, direction, owner: p.actor_id}}`. No `entity.transfer` follows: a room has no container (`initialPair`, `kernel/ts/src/foundation/creation.ts`). Provenance: the definition is a structure and the owner is some body's owner (`creationValid`).
- **The room.** `hydrate` (`raise` in `kernel/ts/src/runtime/created.ts`) derives a `RoomDefinition` from the pinned structure on every hydrate: key `built_<id with - as _>` (a DefinitionRef key cannot hold `/` or `-`), the structure's cartridge id and version, exit `{opposite(direction): {to: site}}`; it adds the exit `{direction: {to: the room}}` to the site and writes `rooms`, `roomIds` and `knownEntities[id] = {kind: "room"}`. Every room reader reads that overlay; none changed. Invariant `exits_resolve` (`protocol/invariants.json`, unchanged) now ranges over the hydrated rooms, built ones included.
- **Map.** A built room is placed one unit from its site in its direction (north `-y`, up `+z`) and linked both ways (`positions` in `kernel/ts/src/view/knowledge.ts`); a site with no position gives the room none.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the owner is `p.actor_id`.
  2. Reactions: not applicable; no event.
  3. Credit: not applicable.
  4. Time: met; no clock, the room is raised at once.
  5. Scope: met; the room is world state, audience public.
  6. Text: not applicable.
  7. Ownership: exclusive, shared-world; the owner is in the identity row; moves by none in v1; theft never.
  8. Not applicable.
  9. Instancing: shared-world; one structure per site direction.
- **Opt-in.** A build benefit needs construction@1 with its site and structure ([declarations](cartridge.md#structure-and-site-declarations)). Chapter 1 declares none.
- **Book.** No new component: the carpenter's offered service, the hut's Room page and the footer map.
- **Known limits.** Instant: no materials, no build job, no decay and no raze. One structure per service. The owner has no rights over the room beyond the structure's `locks.enter`.
- **Sampler.** `cartridges/build_sampler`: the carpenter in the lane offers `raise_hut` (price 5, policy `owns_plot`). Buy the plot (20 pennies left), raise the hut (15): north leads to "The Hut", south back to the lane; a second raise is `service.site_taken`; reopen keeps the room id and exits and replay mints the same id; a forged row refuses the load (`kernel/ts/test/built.test.ts`, `mobile/authority/local-story/built.test.ts`, `protocol/fixtures/corpse_creation.json` built cases).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `build_sampler`. Later: Built rooms slice 2 and the showcase.
  - Reads: `created`, the cartridge's structures, sites and `world.construction`.
  - Writes: `entity.create` of a built identity; jobs, events and save rows: none new (the identity row is the room's only saved trace).
  - Reused: service@1 price, payment and admission; the created-row hydrate overlay; mint; `entity.create`; `exits_resolve`; the map.
  - New: `EntityOrigin` kind `built`, benefit op `build`, `raise` and `builtValid` in hydrate, `unbuildable`, the map step.
  - Missing invariant: none. Named exceptions: a built `entity.create` has no placement.

### Built rooms S3: time and timber

Beads `loka-kgd.109.2`. A build service may be a timed commission (row 20b): its benefit adds `fact` and `escrow {items, quantity, custody, ready_after}` (each requires the other; no `output`). Structure `max_per_owner` caps one owner's rows.

- **Admission.** First `unbuildable` (`service/build.ts`): site taken refuses `service.site_taken`; `max_total`, or as many rows of that structure with `origin.owner === p.actor_id` as `max_per_owner`, refuse `service.construction_full`. Then as 20b: `service.order_open` while the fact is true, `service.missing_inputs` (`not_owned`) under `quantity` held.
- **Order.** The payment, the inputs moved to `custody`, the fact true, and an order job due at `clock + ready_after` that carries `actor_id` (only a build commission's order job does; `scheduled` in `service/shared.ts`). No room yet.
- **Completion.** `orderReady` (`schedule/rule.ts`) appends `built` (`service/build.ts`) after `job.complete`: when the fact is true for the job's `actor_id` and no other pending order job of that service and owner remains (a cancelled order's job does nothing), the fact goes false and `entity.create` mints the room under the job's command id. If `unbuildable` now refuses (another order took the site or the cap meanwhile), the inputs go back from custody to the owner's body instead. A refund past the query budget, or to an owner with no body here, faults (`budget_exceeded`, `precondition_failed`; as containment's replenish): nothing commits, so no timber is lost. The materials otherwise stay in custody. Claim on a build commission is refused by the compiler (`benefit.service`); cancel is 20b's: inputs back, fee kept.
- **Known limits.** The refund to the body has no carry check (as 20b's cancel); cancel and refund keep the fee; `max_total` and `max_per_owner` count raised rows only, not open orders, so two owners' orders can race for one site (the later one refunds).
- **Realm seams.** 1 met: the owner is the job's `actor_id`, never `world.character`. 4 met: game seconds. 7 and 9 as above. Others not applicable.
- **Sampler.** `raise_hut` takes `timber_a..timber_c` (2) into the sealed `yard` for 7200 s; the lane reads "framing" while `hut_ordered`; `cancel_hut` (price 1); `hut` `max_per_owner` 1 (`kernel/ts/test/built.test.ts`, `mobile/authority/local-story/built.test.ts`).
- **Composition record.** Reads: the job's `actor_id`, the fact, custody. Writes: `entity.create` at completion, or `entity.transfer` back. New: build benefit `fact`/`escrow`, `max_per_owner`, `actor_id` on an order job, `built`. Reused: 20b order, cancel and job; S2 `unbuildable`, mint and hydrate. Missing invariant: none.

### Built rooms S4: weather and mend

Beads `loka-kgd.109.3` (first half). A built room weathers into ruin and a mend restores it. No numeric condition: ruin is a status (PM ruling 4). New fields: structure `weathering` and `ruin` (optional status refs, which the compiler checks resolve), policy `status_active` `subject: "room"`, and service benefit `{op: "mend", site, direction, escrow?}` (`escrow` is `{items, quantity, custody}` with no `ready_after`).

- **Weathering.** `built` (`service/build.ts`) applies the structure's `weathering` to the new room in the same proposal as its `entity.create`, at the order job's due time (`orderReady` in `schedule/rule.ts` evaluates the completion with the clock at `row.due_time`, so one long advance stamps weathering from completion, not from the advance's end).
- **Ruin.** Content, not engine: a reaction `on status_expired weathering` runs `status.apply ruin` on the event's subject, which is the room. Ruin is permanent. It keeps the room's exits and its `locks.enter` (ruling 6). Hydrate does not read statuses, so a ruined room still hydrates the same way.
- **Room variant.** `status_active` with `subject: "room"` reads the status on the actor's room (`policy.ts`). A structure description variant is read only in that room (`placeView`), so the variant shows the ruin text.
- **Compose.** A `status.transition` may name, as its holder, an entity that an earlier `entity.create` in the same proposal made. Its kind comes from the created identity by hydrate's rule (`createdKind` in `foundation/creation.ts`). A holder created later in the delta, or one that is unknown, still faults (`protocol/fixtures/status_composition.json`).
- **Mend.** Admission is the service's own, then `unmendable` (`service/build.ts`): the request is refused `invalid_state` `service.nothing_to_mend` unless the built room at `site`/`direction` holds its structure's `ruin` as current. The offer and the press both show this. Next come the price and, with `escrow`, `service.missing_inputs`. Effect: payment, inputs moved to `custody`, `status.cure ruin`, then `weathering` applied again from now (`mended`). There is no fact and no job. The compiler checks that `direction` is in the site's directions and that some site structure has a `ruin` (`benefit.direction`, `benefit.site`).
- **Known limits.** No raze, no condition number and no owner check on mend: anyone may pay for it, as for every shared-world service. A mend while weathering is still active is refused (nothing is ruined yet).
- **Realm seams.** 2 met: the reaction's steps land on the event's subject room. 4 met: the game seconds of the status clock. 7 and 9 as in S2. The others are not applicable.
- **Sampler.** `weathering` 600 s (`per_tick -1` and `tick_every 300`, which the schema requires); `ruin` is permanent, with the text "the roof has fallen in"; reaction `ruin`; `mend_hut` costs 3 pennies and 1 timber into `yard`. At 600 s the hut reads in ruin, its exits are unchanged and the player can leave. A mend gives back the owned paragraph, and 600 s later the hut is a ruin again. A mend on a sound hut is `service.nothing_to_mend` (`kernel/ts/test/built.test.ts`). Weathering and ruin survive cold reopen, and weathering ends in ruin after a reopen (`mobile/authority/local-story/built.test.ts`).
- **Composition record.** Consumer: `build_sampler`. Reads: structure `weathering`/`ruin`, the current status on the room, and the created identity's origin. Writes: `status.transition` (apply/cure) on a room holder, and `entity.transfer` of mend inputs. Reused: status@1 apply, expire and cure; reaction `status_expired`; service payment and escrow; the S2 site lookup. New: the room policy subject, the compose created-holder rule, the mend benefit, and `unmendable`/`mended`. Missing invariant: none. Named exception: none (compose names no mechanic).

### Built rooms S5: raze and tombstone

Homestead row hs-9 (Beads `loka-otn4`). The owner pays to raze a built room; its contents move to the site and the room leaves the world. New fields: service benefit `{op: "raze", site, direction}`, the save section `built` and the op `built.set`. Save rules: [save.md, Built rooms](save.md#built-rooms).

- **Admission** (`unrazable` in `kernel/ts/src/mechanics/service/build.ts`), in order: no live built room at `site`/`direction` is `invalid_state` `service.nothing_to_raze`; an actor other than the origin's `owner` is `permission_denied`; an immovable created entity directly inside that is not a living NPC body (a corpse, a dead spawned hound) is `invalid_state` `service.occupied`; a living spawned hound or deer is transferred to the site like any NPC body. Then the service's price. The offer and the press both show these.
- **Effect** (`razed`). Payment, the room's statuses cleared (`clearStatuses`), one `entity.transfer` to the site per entity directly in the room in EntityId order (items and living NPC bodies alike; moved items keep their owner), then `built.set` writes the tombstone `{razed_at}` at the logical clock. No fact and no job.
- **Tombstone.** A `built` row keeps the room's identity row; hydrate (`raise` in `kernel/ts/src/runtime/created.ts`) derives no exits for it, and the site's exit is deleted only while its `to` is the razed room. A razed row no longer counts for `unbuildable`, `max_total`, `max_per_owner` or the S4 mend (`live`), and knowledge `positions()` skips it, so a new room can be raised at the same site and direction. Self-built rooms ([S6](#built-rooms-s6-self-build)) raze the same way.
- **Gate.** The compiler checks that `direction` is in the site's directions (`benefit.direction`) and that `site` resolves (`benefit.site`).
- **Known limits.** No raze by scripted action, no ownership transfer, no building off a built room. A room-keyed row other than a status (fuel, liquid) on a built room is not cleared; no cartridge declares one. The raze's moves emit no `entity_entered_room`, so a reaction on an NPC entering the site does not fire for them. A corpse in the hut blocks the raze (`service.occupied`) until it decays; without a death@1 decay setting it blocks for good (Beads `loka-kgd.122`). In a shared world, a second character fighting in the hut at the raze would leave an open encounter row whose `room_id` is still the hut while the raze moved its body to the site; the save check that refuses such a row (`openValid`, `kernel/ts/src/mechanics/combat/saved.ts:80`) runs only on the local story's reopen (`mobile/authority/local-story/store.ts:146`), where the one character cannot fight in the hut while buying the raze in the lane. Out of scope until a Realm hosts built rooms.
- **Sampler.** `raze_hut` costs 2 pennies; the timber on the hut floor lands in the lane and north is gone (`kernel/ts/test/built.test.ts`, `mobile/authority/local-story/built.test.ts`).
- **Realm seams.** 1 met: `origin.owner` against `p.actor_id`. 2 and 3 not applicable: no trigger, no payout. 4 met: `razed_at` is the logical clock. 5 met: instance world state. 6 not applicable. 7 met: an owner-only act; moved items keep ownership. 8 not applicable. 9 met: a shared-world room, as S2.
- **Composition record.** Consumer: `build_sampler` (`raze_hut`) and the `craft_sampler` self-built hut. Reads: the created identity's origin, containment of the room, created rows inside it, and the room's statuses. Writes: service payment, `status.transition` cure, `entity.transfer` of each entity inside, and `built.set`. Reused: service payment and admission, the S2 site lookup, the S4 `live` finder, statuses' clear, containment transfer, hydrate's derived exits. New: the raze benefit, the `built` section with `built.set` (on the `levelling.set` pattern; a stale `expected` or an entity that is not a built room is `precondition_failed`, `protocol/fixtures/built_composition.json`), and `unrazable`/`razed`. Missing invariant: none; the load checks below. Named exception: none.

## Cooking (Homestead row hs-5)

Homestead row hs-5 (Beads `loka-kgd.108.4`): a cook turns two caught fish into a stew over a timed commission, and the stew is a meal that leaves a buff. Declaration: an edible's `applies` ([status declarations](cartridge.md#status-declarations)). Save rules: none new.

- **Command.** None new: Eat ([D4](#d4-homes-finite-apples-and-eat-selected-contract)) and `use_service` with an [escrow](#escrow-custody-toolbox-row-20a) and a [timed claim](#timed-job-claim-and-cancel-toolbox-row-20b).
- **Admission.** A meal with no `applies` that restores nothing and cures nothing is `invalid_state`, as before. At the pool maximum a meal with `applies` is eaten only when at least one listed status lands or refreshes (not `immune`; [Consume](#consume-loka-kgd209)): its statuses apply and the capped restore writes nothing; otherwise it is refused `invalid_state` as a plain meal.
- **Effect** (`decide` in `kernel/ts/src/mechanics/food/rule.ts`). After the restore and the cures, each `applies` status lands on the eater's body through `statusStep` (`mechanics/status/shared.ts`), as a reaction step would: one writer group with the meal, `status_applied` only while a reaction listens for it, `immune` holds, and a refresh while active is silent. No `ate` event. The narration is the meal's line, then each first-applied status's `applied` line in `applies` order; a reaction on `status_applied` may add its own lines after them. The mobile local-story Eat receipt binds only line 0, the meal's authored key ([save.md](save.md#finite-food-and-terminal-custody-recovery); `mobile/authority/local-story/food-receipt.ts`), so reaction and `alternates` lines reopen.
- **Gate.** A listed status must not modify an attribute that is a `world.derived.hp_max` term (loka-kgd.50): the compiler (`lib/loka/content/status.ex` `meals`) refuses it with SCHEMA_VIOLATION at `edible.applies[i]`.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; Eat and the order read `p.actor_id`. One open order per service is row 20b's known limit.
  2. Reactions: not applicable; no new event.
  3. Credit: not applicable.
  4. Time: met; the commission's `ready_after`, the status's duration and the replenish grid all run on the logical clock.
  5. Scope: met; the buff is a status on the actor's own body.
  6. to 9. Not applicable.
- **Opt-in.** `applies` needs food@1, status@1. Chapter 1 declares none.
- **Book.** No new component: the cook's offered services, Eat, and the condition line.
- **Known limits.** A service claim emits no `item_acquired`, so a claimed stew does not spoil until it is next acquired (dropped and taken again); no new event kind in this row (PM ruling; follow-up filed by the PM). The cook's commission is the beginner tier (`stew_plain_01`); the player's own cooking at the hearth is hs-13's scripted actions (`cook_stew`, `cook_feast`). A status a meal both cures and applies is written once: the cure wins. A forged Eat receipt of the bare meal line, its status lines removed, is accepted (narration only). The receipt's line 0 is checked against the current release, so a receipt from an older release can fail after a key rename (pre-production: no backward save compatibility).
- **Sampler.** `cartridges/kitchen_sampler`: the cook in the kitchen offers `stew` and `claim` (1 penny each). One fish is `service.missing_inputs`; two are taken into the larder; claim at +299 is `service.not_ready`, at +300 the stew is held. Eating it restores 10 mv and str reads 11 (`fed`) for 3600 s, then 10. A claimed stew held a day is still fresh; one dropped and taken again reads "a cold, filmed stew" and lands in the midden after 86400 s. The larder returns the spent fish to the pond every 3600 s (`kernel/ts/test/kitchen.test.ts`, `test/loka/content_food_test.exs`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `kitchen_sampler`. Later: the Homestead batch and the showcase.
  - Reads: the edible's `applies`, the status definitions, `world.derived.hp_max`.
  - Writes: the status rows `statusStep` writes; jobs, events and save rows: none new.
  - Reused: Eat, `statusStep`, escrow and timed claim, decay's spoil reactions, timed replenish, description variants.
  - New: `ItemEdible.applies` and its hp-max gate.
  - Missing invariant: none. Named exceptions: none.

## Craft (Homestead hs-10)

Homestead hs-10 (Beads `loka-kgd.108.7`): a scripted action may spend held items and hand out an item from a stock. Declarations: [craft](cartridge.md#craft-declarations).

- **Command.** None new: `perform` on a scripted action with `craft`. The ActionSet offers it as every scripted action.
- **Admission** (`craftRefused` in `kernel/ts/src/mechanics/scripted_action/shared.ts`, from `refusalReason` in `kernel/ts/src/commands/actions.ts` and the offer in `kernel/ts/src/view/action_lists.ts`): fewer than `consume.quantity` of `consume.items` held directly by the actor's body (`selected`, `kernel/ts/src/mechanics/containment/stock.ts`; an item in a worn or carried container does not count) refuses `invalid_state` with message `consume.reason` when declared; a `consume.to` already at its capacity (`free`, `containment/job.ts`) refuses `invalid_state` with no message, as a full put does; none of `yield.items` directly in `yield.from` refuses `invalid_state` with no message; a yield the body cannot carry refuses as a take does (`carryingExchange`). The offer shows the same refusal as the press (`kernel/ts/test/craft.test.ts`).
- **Effect** (`crafted` in `scripted_action/shared.ts`, `made` in `scripted_action/rule.ts`). On every accepted perform, failure included: the first `quantity` matching items held directly, lowest EntityId first, move to `consume.to` by `entity.transfer`. Unless the outcome is failure: the lowest-id yield item in `yield.from` moves to the body, then `item_acquired {item_id, holder_id: body}` after the check and `practised`'s fact_changed, before the outcome's steps. Nothing is minted: custody moves only.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the body is `bodyOf(world, actor_id)`.
  2. Reactions: not applicable; `item_acquired`'s holder is the body, as Harvest.
  3. Credit: not applicable.
  4. Time: met; no clock.
  5. Scope: met; stock rooms are public world state; a craft moves custody only.
  6. Text: not applicable.
  7. Ownership: met; custody moves by the actor's own act; theft never.
  8. Not applicable.
  9. Not applicable.
- **Opt-in.** A scripted action declares `craft`. Chapter 1 declares none.
- **Book.** No new component: the scripted action's offered action and the inventory.
- **Known limits.** A use-target scripted action with a craft is not refused at load. One yield item per perform.
- **Sampler.** `cartridges/craft_sampler`: the workshop bench carries `carve_spoon` (opposed whittling, rating 1). Take both sticks; the first carve fails (a stick to the scrap room, no spoon), the second makes a spoon; a third refuses `craft.carve_spoon.needs`; reopen keeps the ids (`kernel/ts/test/craft.test.ts`, `test/loka/content_craft_test.exs`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `craft_sampler`. Later: Homestead cooking (hs-13).
  - Reads: containers, the body's carry load.
  - Writes: `entity.transfer`; ops, events, jobs and save rows: none new.
  - Reused: `selected`, `giveRefused`, `carryingExchange`, `item_acquired`, `practised`, `ItemLocation`, the replenish holder checks.
  - New: `ActionCraft`, `crafted`, `craftRefused`, `made`; COMPOSES `scripted_action` → `containment`.
  - Missing invariant: none.

## Skill trees (Homestead hs-11)

Homestead hs-11 (Beads `loka-kgd.108.8`): a skill may require another skill's level before it is learned, so any profession can declare a tree. Declarations: [skill prerequisite](cartridge.md#skill-prerequisite-declarations).

- **Command.** None new: the teacher dialogue's `choose`, whose `steps` hold `skill.acquire`.
- **Admission** (`blocked` in `kernel/ts/src/mechanics/dialogue/shared.ts`, which the offer in GameView's choice list and the `choose` press both read): a `skill.acquire` whose skill's `prerequisite` does not hold for the choosing actor refuses `invalid_state`, as an already learned skill does (`learnable` in `kernel/ts/src/mechanics/skills.ts`). `acquire` itself does not test the prerequisite, so no start grant may skip it: an ancestry whose `skill` has a `prerequisite` is refused at load ([cartridge](cartridge.md#skill-prerequisite-declarations)).
- **Effect.** None new: an admitted acquisition writes `skill_<key>` true as before. XP (the `uses_<key>` count) is read, never spent.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the prerequisite is evaluated for the `choose` command's actor.
  2. Reactions: not applicable.
  3. Credit: not applicable.
  4. Time: met; no clock.
  5. Scope: met; acquisition and use-count facts are player scope already.
  6. to 9. Not applicable.
- **Opt-in.** A skill declares `prerequisite`. Chapter 1 declares none.
- **Book.** No new component: the dialogue choice is offered unavailable until the prerequisite holds.
- **Traps.** None met; trap 8 checked: the gate is a skill level the actor raises, not a consequence.
- **Known limits.** Only a prerequisite naming its own skill is refused at load; a cycle in which each of two skills needs the other at some level (A needs `skill_compare` B, B needs `skill_compare` A, neither under `not`) loads and leaves both unlearnable. A cycle in which each needs the other not learned (each leaf under `not`) is a learnable either-or pair. A box's trainer fee is the dialogue's existing `lesson_payment`; hidden boxes are [hs-14](#skill-tree-view-homestead-hs-14).
- **Sampler.** `cartridges/craft_sampler`: the old carver in the workshop teaches carving (`prerequisite` whittling at least 2). After one failed carve (whittling 1) the lesson is offered unavailable and `choose` refuses `invalid_state`; after the second carve (whittling 2) it is accepted (`kernel/ts/test/craft.test.ts`, `test/loka/content_craft_test.exs`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `craft_sampler`. Later: Homestead profession trees.
  - Reads: the actor's facts through `holds` (`skill_compare`, use counts).
  - Writes: none new.
  - Reused: Policy, `holds`, `skill_compare`, `skill.acquire`, the dialogue `blocked` admission, the policy reference walk.
  - New: `SkillDefinition.prerequisite`, `learnable`, the self-reference check.
  - Missing invariant: none.

## Skill ranks (level-up rush)

Beads `loka-g5hh.2.3`, `loka-ot39`; [declarations](cartridge.md#skill-growth-and-rating-declarations). A skill can carry its author's line for learning it and a name per level; the presenter tells them, the engine tells nothing new.

- **Definition.** `SkillDefinition.learned` (optional TextKey): the line for acquiring the skill. `SkillDefinition.ranks` (optional, needs `growth`, exactly `growth.length + 1` entries of `{name, reached?}`, both TextKeys): `ranks[i]` names level `i + 1`. A skill never taught tops out one level lower and never reaches the last entry (known limit: its level starts at 0, [Level](#skill-growth-and-opposed-checks-toolbox-rows-5-and-g5)).
- **Projection** (`skillView` in `kernel/ts/src/view/skills.ts`). A SkillView gains `learned` (the key, whenever declared, acquired or not, so the presenter reads it from the view that first shows the skill acquired) and `rank` (`{label, reached?}` of the current level, when `ranks` is declared and the level is at least 1). A cartridge declaring neither keeps its view bytes.
- **Effect.** None. The presenter compares views, as it does for its composed skill lines; the engine does not tell a rank line, so no event and no delta changes.
- **Sampler.** `cartridges/skills_sampler`: `pick` declares `learned` and six ranks, with `reached` on ranks 2 and 5 only.
- **Composition record.** Consumer: the Book. Reads: the skill definition and the viewing actor's `level`. Writes: none. Reused: `level`, `skillView`. New: two definition fields, two view fields; no foundation change.
- **Realm seams.** 1 Actor: met; the viewing actor's level. 6 Text: met; authored keys only, `speech@1` unchanged. Others n/a: no write, no time, no credit.

## Skill tree view (Homestead hs-14)

Homestead hs-14 (Beads `loka-kgd.108.11`): GameView projects each skill's tree state so the Book draws the Skills page's skill tree. Declarations: [skill prerequisite](cartridge.md#skill-prerequisite-declarations) `hidden` (with its `prerequisite`) and `profession`.

- **Command.** None new.
- **Projection** (`skillViews` in `kernel/ts/src/view/skills.ts`): a SkillView gains `level` (only for a skill with `growth`; `level` in `kernel/ts/src/content/skill_level.ts`), `uses` and, below the top level, `next` (the count, and the threshold of the next level; only with `growth`), `locked` (only for a skill with `prerequisite`: the prerequisite does not hold for the viewing actor, the same `holds` the hs-11 admission reads) and `profession` (the authored key). A skill with `hidden` is left out while it is `locked` and not acquired; once acquired it always shows. An NPC's `lessons` leave out a skill the view leaves out (`freeLessons`). Both read one predicate, `concealed` (`kernel/ts/src/mechanics/skills.ts`: hidden, not acquired, prerequisite fails). Owner ruling 2026-10-15 (Beads `loka-kgd.108.14`): a talk does not offer a choice that `skill.acquire`s a concealed skill (`offered` in `kernel/ts/src/mechanics/dialogue/selection.ts`; `opening` writes only those ids), and a dialogue that offers none is skipped like one whose policy fails (`spokenBy`, shared by talk, say, whisper and the GameView talk action), so with none left the talk is refused `invalid_state`. A cartridge whose skills declare none of `growth`, `prerequisite` and `profession` keeps its GameView bytes (`mobile/app/stories.test.ts`).
- **Load check.** A `skill_compare` in the prerequisite of a skill without `hidden` naming a skill with `hidden` is SCHEMA_VIOLATION at `skills/<key>.prerequisite` (`secret` in `kernel/ts/src/content/cartridge_skills.ts`; `Loka.Content.Skills.itself/3`). So is one naming a hidden skill in a non-hidden skill's `qualification` (at `skills/<key>.qualification`) or in any dialogue `policy` (at `dialogues/<key>.policy`), and a dialogue `name` on a dialogue with a `skill.acquire` of a hidden skill (at `dialogues/<key>.name`), since a labeled talk would name it, and a `riddle` on such a dialogue (at `dialogues/<key>.riddle`), since its letter bank would spell the answer (`secret`; `Loka.Content.Skills.secret/2`). A saved open row's `choice_ids` may lack only choices that `skill.acquire` a hidden skill with a `prerequisite`, in authored order and never empty (`openable`, `kernel/ts/src/mechanics/dialogue/selection.ts`). Only `skill_compare` is checked.
- **Effect.** None.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; `locked` and `hidden` are evaluated for the viewing actor.
  2. to 5. Not applicable: no trigger, payout, clock or new scope.
  6. Not applicable: authored text only.
  7. to 9. Not applicable: no ownership, receipt or free text.
- **Opt-in.** A skill declares `profession` or `hidden`. Chapter 1 declares none.
- **Book.** [Skill tree details](book-ui.md#skill-tree-details): `Professions` in `mobile/app/book/skills.tsx`, on the Skills page after the plain skills. An NPC lesson line reads `locked` (proposed, pending designer approval).
- **Traps.** None met; trap 8 checked: `locked` reads the hs-11 gate, a skill level the actor raises, and adds no gate.
- **Known limits.** A choice is filtered when the conversation opens: if a hidden skill's prerequisite (a `has_item`, say) fails while the choice is pending, the choice still lists, unavailable `invalid_state`. A `fact_compare` on a hidden skill's `uses_<key>` fact is not refused at load.
- **Sampler.** `cartridges/craft_sampler`: whittling under Woodcraft, carving under Handcraft, and joinery (Woodcraft, `prerequisite` carving at least 1). At start the Skills page shows Handcraft with "Carving — locked" and Woodcraft with "Joinery — locked" and "Whittling — not learned"; once carving is learned it reads "Carving, level 1 — qualified" and Woodcraft "Joinery — not learned" and "Whittling — not learned" (`kernel/ts/test/craft.test.ts`, `test/loka/content_craft_test.exs`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `craft_sampler`; talk, say, whisper and the GameView talk action (through `spokenBy`). Later: Homestead profession trees.
  - Reads: the actor's facts through `holds` and `level`; dialogue choice sequences (`offered`).
  - Writes: none.
  - Reused: Policy, `holds`, `level`, `spokenBy`, `opening`, the hs-11 policy reference walk, `SectionTitle`, `Note`.

## Self-cooking (Homestead hs-13)

Homestead hs-13 (Beads `loka-kgd.108.10`): the player cooks at the kitchen hearth instead of commissioning the cook. Content only; no engine change.

- **Command.** None new: `talk` and `choose learn` at the cook ([skill trees](#skill-trees-homestead-hs-11)); `perform cook_stew` or `perform cook_feast` at the hearth detail ([craft](#craft-homestead-hs-10)).
- **Admission.** The cook offers `learn` (`skill.acquire cooking`, free: the novice box, [owner decision](../decisions/owner-decision-homestead-skill-path-2026-10-15.md)) while the skill is not held. `cook_stew` requires `skill_compare cooking 1` and two of `fish_01`..`fish_05` held; `cook_feast` requires `skill_compare cooking 2` (two uses, growth `[2, 4]`) and three. A failing policy is offered unavailable `invalid_state` with no message; a fish shortage refuses `craft.cook_stew.needs` or `craft.cook_feast.needs`; a larder with no dish left refuses with no message.
- **Effect.** The opposed check against the hearth's rating 1 passes at level 1. On every accepted perform the fish move to the larder (the hs-5 restock returns two to the pond each hour, cap five); on success the lowest-id dish (`stew_hearty_01`..`03`, `feast_01`) moves from the larder to the body. A failure ("the pot boils over") keeps the fish in the larder and yields nothing; at rating 1 a learned cook never fails, so this narration fires only on a harder hearth (tested at rating 2). Each crafted dish gets `spoiling` from its keep reaction, as the plain stew does; eating one applies `hearty` (str +2, 3600 s).
- **Realm seams** (owner decision 2026-10-13, brief checklist), as hs-5 and hs-10.
  1. Actor: met; craft and eat act on `bodyOf(world, actor_id)`.
  2. Reactions: met; the keep reactions match the dish's `item_acquired`, whose holder is the body.
  3. Credit: not applicable; nothing is killed.
  4. Time: met; spoil and restock run on the clock as in hs-5.
  5. Scope: met; the larder and pond are public world state; custody moves only.
  6. Text: not applicable; authored keys only.
  7. Ownership: met; the actor's own act moves custody; theft never.
  8. Trust: not applicable.
  9. Instancing: shared-world; the three hearty stews and one feast are a world-unique stock that never returns, so in a shared world the first cooks take them all.
- **Opt-in.** Cartridge content. Chapter 1 declares none.
- **Book.** No new component: the hearth detail link, the scripted action's offered action, the cook's dialogue.
- **Known limits.** Three hearty stews and one feast exist; eaten or spoiled dishes never return, so a fourth stew refuses. The brief's 300 s cook has no `duration`: the sampler's `time_policy` (real elapsed) refuses a scripted action duration `INVALID_TIME_POLICY` (`lib/loka/content/scripted_actions.ex:111`). The feast reuses `hearty`; `fed` and `hearty` stack (str 13 with both).
- **Traps.** 11 (statuses only for state): `hearty` has a duration.
- **Sampler.** `cartridges/kitchen_sampler` (`kernel/ts/test/kitchen.test.ts`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `kitchen_sampler`.
  - Reads: the actor's facts (`skill_compare`, `uses_cooking`), containers.
  - Writes: the player fact `cooked` (a scripted action needs one success step); ops, events, jobs and save rows: none new.
  - Reused: `craft`, `skill_compare`, `skill.acquire`, the opposed check, Eat `applies`, the keep and spoil reactions, `replenish.run`.
  - New: content only.

## Furnishing (Homestead hs-6)

Homestead hs-6 (Beads `loka-kgd.108.6`): a placed item changes what a room does or says by its [tag](#property-tags-and-the-policy-leaf-set-toolbox-row-g1). Policy leaf `item_present {tag}` (`protocol/policy.schema.json`, owned by `containment@1`).

- **Leaf.** `item_present` holds when an item whose definition declares `tag` lies directly in the actor's room (`furnished`, `kernel/ts/src/mechanics/policy.ts:221`): an item carried, worn or inside a container in the room does not count. In a room variant the actor's room is the described room (the Book describes only the actor's room, `kernel/ts/src/view/view.ts:125`). It costs one query step plus one per container row scanned, in the room or not (as `recovery.ts`), so the budget bounds the scan; past `LIMITS.query_steps` it is false.
- **Tags.** `bed`, `forge` and `rug` join the G1 `Tag` enum.
- **Command.** None new: `take`, `drop`, `put`, `rest` and `perform`. A scripted action whose policy fails stays offered, unavailable, with the policy refusal (`action_lists.ts`).
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the room is `bodyOf(world, actor)`'s container.
  2. Reactions: met; `rested`'s subject is its `body_id`, and `status.apply` lands on it.
  3. Credit: not applicable.
  4. Time: met; `well_rested` runs in game seconds on the elapsed path; no device clock.
  5. Scope: met; placed items are public world state (custody); no new row.
  6. Text: not applicable.
  7. Ownership: met; placing changes no ownership. In an owned room the room's G7 locks govern who can place or take; the sampler hut is unowned, so anyone there can take the bed or rug.
  8. Not applicable.
  9. Not applicable.
- **Traps** ([toolbox](../MECHANICS-TOOLBOX.md#traps)): 11 met, nothing new is stored; the leaf reads custody. 4 met, the rug line is an authored variant.
- **Opt-in.** A cartridge declares the leaf. Chapter 1 declares none.
- **Book.** No new component: Drop, Take and the room's description.
- **Known limits.** No rate modifier: the bed's bonus is a status, not a rest-rate change. The leaf does not check ownership.
- **Sampler.** `cartridges/furnish_sampler`: a bed, a forge and a rug lie in the yard; the hut north holds a chest and a bench. Rest in the hut with the bed dropped applies `well_rested` (+2 mv per 600 s for 3600 s); the bench's `temper` (opposed smithing) is available only with the forge in the hut; the dropped rug shows "A rug warms the boards." (`kernel/ts/test/furnish.test.ts`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `furnish_sampler`. Later: Settle S1 functional furnishing.
  - Reads: containers, item tags, the actor's body.
  - Writes: none new.
  - Reused: Policy, `holds`, `rested`, `status.apply`, room `variants`, `scripted_action` policy and check, G1 tags.
  - New: `item_present`, `furnished`, tags `bed`, `forge`, `rug`.

## Built rooms S6: self-build

Homestead hs-12 (Beads `loka-kgd.108.9`): a player raises a structure at a site with a scripted action, as the build service does. Declarations: [scripted action build steps](cartridge.md#scripted-action-build-step-declarations).

- **Command.** None new: `perform` on a detail-target scripted action whose success `steps` hold `build {structure, direction}`.
- **Admission** (`craftRefused` in `kernel/ts/src/mechanics/scripted_action/shared.ts`, which the offer in `view/action_lists.ts` and the press in `commands/actions.ts` both read): the build service's `unbuildable` (`service/build.ts`) first, for the target's room as site and the actor as owner: `service.site_taken` or `service.construction_full` (`max_total`, `max_per_owner`), each `invalid_state`; then the craft's refusal (hs-10). A taken site so shows `service.site_taken` even when the inputs are spent.
- **Effect** (`step` in `kernel/ts/src/mechanics/scripted_action/rule.ts`). The step appends the build service's `created` (`service/build.ts`): `entity.create` of the structure with origin `{kind: "built", site, direction, owner}`, the owner the perform's `actor_id`, under the command's mint, then the structure's weathering (S4). The compiler refuses a build step outside the success outcome; a failed check runs the failure `steps`, so nothing is built while the craft's consume still runs (owner answer: a failed craft loses its inputs). No job: a scripted action's `duration` is the labour.
- **Realm seams** (owner decision 2026-10-13, brief checklist).
  1. Actor: met; the owner is the perform's `actor_id`, never `world.character`.
  2. Reactions: not applicable.
  3. Credit: not applicable.
  4. Time: met; the scripted action's `duration` is game seconds.
  5. Scope: met; the built row is public world state, as S2.
  6. Not applicable.
  7. Exclusive, shared-world; the room moves by none; theft never.
  8. Not applicable.
  9. Shared-world; one structure per site direction (`service.site_taken`), whoever raised it.
- **Opt-in.** A scripted action declares a `build` step. Chapter 1 declares none.
- **Book.** No new component: the scripted action card is offered unavailable with the refusal text, and the new room's exit appears in the site.
- **Traps.** None met; trap 8 checked: carpentry is a skill level the actor raises, not a consequence.
- **Known limits.** No build job from a scripted action, no mend or raze by scripted action, no tool by tag. A scripted action build counts against the structure's caps exactly as a service build; the two share one site.
- **Sampler.** `cartridges/craft_sampler` v2 (`kernel/ts/test/craft.test.ts`, `test/loka/content_craft_test.exs`). Ancestry woodfolk grants woodcutting; the axe lies in the workshop. `chop` (glade oak, 600 s) yields a log from the sealed woodpile; after two chops the old carver teaches carpentry (`prerequisite` woodcutting at least 2); `saw` (workshop sawhorse) turns two logs back into the woodpile and yields a timber. `raise_timbered_hut` (lane plot stakes, carpentry 2) spends two timbers into the sealed yard and raises "a timbered hut" north of the lane. The carpenter's `raise_hut_plain` (5 pennies) then refuses `service.site_taken`; raised first, it leaves the scripted action unavailable and a forged perform `invalid_state` with the timbers held. Reopen keeps the room id and exits; replay mints the same id.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `craft_sampler`. Later: Homestead self-build.
  - Reads: the scripted action's detail target room, the structure caps, the built rows' origins.
  - Writes: `entity.create` (and S4 weathering) through `created`.
  - Reused: S2/S3 `unbuildable` and `created`, hs-10 craft and `craftRefused`, the scripted action check and outcome.
  - New: Step `build`, the build-step compiler checks.
  - Missing invariant: none.

## Barter (toolbox row kgd.70)

Homestead hs-7 (Beads `loka-kgd.108.5`, `loka-kgd.70`): liked and disliked gifts move one person's trust, trust tiers open talk, and two pelts buy a knife with no coin. Gifting is content on [row 15](#standing-and-disposition-toolbox-rows-15-and-g11) and W2; barter extends an [escrow](#escrow-custody-toolbox-row-20a) commission. Declarations: [barter](cartridge.md#barter-declarations).

- **Gifts (content).** Give (containment@1) emits `item_acquired` with the NPC as holder. Per NPC, one reaction per liked item (`fact.adjust trust +1`) and per disliked item (`-1`), each `when` a per-NPC flag (`gifted_<item>`, `fact_compare equals false`) that the same reaction sets true, so each item pays once: a second apple, or give, take back and give again, changes nothing. An item with no reaction (the stone) changes nothing. Trust is an int pair fact bounded -1 to 1.
- **Tiers (content).** Trust -1, 0 and 1 select the cold, plain and warm dialogue (`fact_compare` policy) and the W6 description. Trap 8: the tier is a line, and a gate only for dialogue.
- **Barter.** An `escrow` may declare `output` without `ready_after`. The commission's `transition` (`kernel/ts/src/mechanics/service/shared.ts` `escrowed`) then adds one `entity.transfer` of the output from the custody room to the body after the input transfers, in the same proposal: no job, no claim. The no-output refusal (`not_found`, `service.no_output`) applies to every escrow with an `output`.
- **Price 0.** A service with `price` 0 pays nothing: `transition` writes no payment op. The quoted price must still match (0). Only an `entitlement` with `escrow` may be free (the compiler refusal below). A buy or sell quoting 0 now passes the action schema (`quoted_price` minimum 0) and is rejected at resolve with a receipted `unsupported_capability` (`kernel/ts/src/commands/invocation.ts:121`), not refused `invalid` at identify; a retry with the same `invocation_id` replays that rejection. A shop price stays at least 1, so the quote check at `kernel/ts/src/mechanics/commerce/shared.ts:71` never matches 0.
- **Atomicity.** One proposal: the inputs to custody, the output to the body and the entitlement fact true. A replayed invocation returns its stored receipt; a new one finds the entitlement true and refuses `invalid_state`, `service.order_open`.
- **Writer.** service@1 writes the transfers and the fact; reaction@1 writes the gift facts.
- **Silent.** No event beyond the service's own; no `item_acquired` for the output.
- **Realm seams** (owner decision 2026-10-13, brief checklist). This row adds no new single-player assumption.
  1. Actor: met; the body is the command actor's.
  2. Reactions: met; the `item_acquired` subject is the holder NPC.
  3. Credit: not applicable.
  4. Time: met; no clock, no job.
  5. Scope: met; trust and the gift flags are pair facts with the NPC as subject; the barter's entitlement is player scope.
  6. Text: not applicable.
  7. Ownership: met; a barter moves custody both ways by the actor's own act; theft never.
  8. Not applicable.
  9. Not applicable.
- **Opt-in.** A service declares `price` 0 or an `output` without `ready_after`. Chapter 1 declares none.
- **Book.** No change: the offer shows the existing price note; Give is offered in the Book since hs-8 (Beads `loka-x6t.31`).
- **Traps.** Trap 8 checked (tiers are lines, gates only in dialogue); no other applies: no new job, event, op or save row.
- **Known limits.**
  - The entitlement stays true after a barter, so the trade completes once per character and a retry reads `service.order_open`.
  - A gift pays the holder but its `when` reads the flag at the farmer. An apple given to the trader sets the trader's trust and flag, not the farmer's, and the trader is paid again on each later gift that passes the farmer's flag: in a probe, apple, rat, apple to the trader gave trust 1, 0, 1. Trust stays bounded at -1..1, so this is no faucet. The apple the trader holds cannot be taken back (`not_present`), so the farmer's warm tier is then unreachable. Upgrade: a holder filter on the trigger.
  - Carrying capacity is not checked on the output transfer.
- **Sampler.** `cartridges/gift_sampler`: a yard (the farmer, the trader with 0 pennies, an apple, a stone, a dead rat, three pelts) and a sealed stall, the custody room holding the knife. Stone: trust 0; apple: 1, warm; a second apple: 1; then the rat: 0, plain; a rat first: -1, cold. One pelt held: `not_owned`, `service.missing_inputs`; three held: the knife is held, two pelts in the stall, one held, pennies 0 and 0, no job row; a retry: `service.order_open` (`kernel/ts/test/gift.test.ts`, `test/loka/content_gift_test.exs`, `mobile/authority/local-story/gift.test.ts` for cold reopen and replay).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `gift_sampler`. Later: Homestead friendship (hs-8 Book Give), S3 settlement trade.
  - Reads: the entitlement fact, body and custody containers, pair facts through `fact_compare`.
  - Writes: `entity.transfer`, `fact.assign`, `fact.adjust`; ops, events, jobs and save rows: none new.
  - Reused: row 20a escrow, the 20b output and `service.no_output`, Give's `item_acquired`, W1 reactions, W2 pair facts, W6 room lines, the dialogue policy.
  - New: the output transfer for an untimed escrow, the price 0 path, the compiler price check.
  - Missing invariant: none (`one_container_per_item` covers the transfers).

## Give pairs

Homestead hs-8 (Beads `loka-x6t.31`); the Book form is in [book-ui.md](book-ui.md#item-details-and-takedrop). The GameView lists Give on a held item once per living NPC in the actor's room that the actor can see, with `target_ids [item, recipient]`, in `world.entities` order (definitions first, then what play created by EntityId, so a reopened save lists the same order), as it lists Put pairs: a pair is listed when the command would be accepted. The listing is `kernel/ts/src/view/item_pairs.ts`. The item admission is `giveRefused`, the recipient admission `recipient(world, id, here)` (missing or dead: `not_found`; not an NPC: `invalid_target`; elsewhere: `not_present`; at capacity: `invalid_state`), both in `kernel/ts/src/mechanics/containment/shared.ts`; `rule.ts` and the listing call the same functions. The listing also applies `visible` (`mechanics/light/shared.ts`): an NPC the actor cannot see (a dark room, concealment) gets no pair, so the view never names a hidden NPC. Command admission refuses a Give to a recipient the actor cannot see by the same `visible` (`hiddenTarget`, `kernel/ts/src/commands/actions.ts`): `not_present`, before the rule runs. A refused item, a corpse or no one present lists no pair. Step-budget exhaustion during the listing replaces the whole Give offer with one unavailable offer (`budget_exceeded`, no `target_ids`), never a prefix of the pairs, as for Put.

- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Key `give`, command `give`, ordered targets [item, recipient] (`target_ids` to `item_id`, `recipient_id`), input none.
  - Reads: body custody, the item's `give_allowed`, the recipient's kind, life and room, its capacity.
  - Writes, ops, events, jobs, save rows, schema fields: none new (`target_ids` already exists on the advertised action).
  - Reused: the Give rule, its `item_acquired`, the Put-pair projection.
  - New: the shared `recipient` admission (moved from `rule.ts`), the Give pair listing.
  - Missing invariant: none.

## Settle S3-1: narrate (N1)

[Settle](../MECHANICS-TOOLBOX.md#ranked-toolbox) row S3, slice settle-1 (Beads `loka-mytp.1`): a reaction can say an authored line, so a rule tells the player what happened. A delayed rule can say its line when its time comes, and a calendar rule can mark a day. Settle is only the first sampler.

- **Step.** The [reaction@1](#reaction1-kerneltssrcmechanicsreactionts) step `{op: "narrate", text}`, `text` a TextKey. `sequence` (`kernel/ts/src/mechanics/reaction.ts`) appends `{key: text}` to the delivery's narration after the lines of the steps before it; the proposal joins it to the receipt's narration like any delivery line. It writes no op, emits no event, reads no actor or subject and schedules nothing. A rule with `after` may carry it: the fired rule says the line in the receipt of the advance that reaches its due time ([FD1](#delayed-reactions-toolbox-row-fd1)), not before.
- **Opt-in.** `narrate` is optional. A `text` not in the text catalog is UNRESOLVED_REFERENCE at the step's `text` (from the compiler). Chapter 1 declares none.
- **Book.** No new element: the line is a Log line in the World log, or in the Away recap block when an advance says it.
- **Known limit.** The line goes to the delivery's character wherever they stand, not to the room of the event, and a rule on `entity_entered_room` says it for every entrant (an NPC or a follower too); no test yet pins a `when` that limits it to the character or their room.
- **Traps.** [Trap 1](../MECHANICS-TOOLBOX.md#traps) holds: the step reads no clock. No new op, event, job kind or save row.
- **Realm seams.** 1 Actor met (no actor read). 2 Reactions met (no subject read). 3 Credit n/a. 4 Time met (a delayed line is said at its job's logical time). 5 Scope met (the line goes to the delivery's character, [R14](#reaction1-kerneltssrcmechanicsreactionts)). 6 Speech met (an authored TextKey; speech@1 unchanged). 7 to 9 n/a.
- **Sampler.** `cartridges/settle_sampler`: `square` (entry) and `road` west of it, calendar start 600; `reactions/arrival_line` says `settle.arrival_line` when the character enters `road`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: `settle_sampler`; later Settle content (parked). Reads: the rule's step only. Writes: none (the line is receipt narration, no op). Events, jobs and save rows: none. Reused: the `sequence` narration channel, `accepted`, the proposal's delivery-line join. New: the `narrate` step, the compiler's text check. Missing invariant: none.

## Arrest and trial (toolbox row 35)

[Toolbox row 35](../MECHANICS-TOOLBOX.md#ranked-toolbox); [declarations](cartridge.md#standing-and-disposition-declarations) govern it; the PM brief is in Beads `loka-kgd.165` (2026-10-16). PM rulings: the trial is a narrated arrest followed by authored dialogue, with no scene and no served sentence; a move makes one relocation at most.

- **Declaration.** An NPC's [disposition](#standing-and-disposition-toolbox-rows-15-and-g11) may declare `arrest {to, narration}`: `to` a room, `narration` a TextKey. It needs `hostile` and no `engage`.
- **Reader.** G11's entry check (`hostileAt` in `kernel/ts/src/mechanics/disposition.ts`) finds the first living, unengaged, hostile NPC in EntityId order that has an arrest, or (only when the cartridge declares combat) is `attackable` (combat@1) and has an `engage` line. The sanctuary, scene and concealment rules stay as they are.
- **Effect.** When an ordinary move or a Sleep finds an arresting NPC, the same proposal does these things (`engage`): it transfers the body from the room to `to`, ends an active escort (escort's `separate`), cures every concealment on the body as an engagement does ([row 16](#sneak-and-hide-toolbox-row-16)), says `narration` and emits one `entity_entered_room` for `to`, after the move's own event. There is no encounter, job or draw. When the room entered is `to` itself, nothing happens.
- **Known limits.** A move that ends in a fall arrests no one (`ponytail:` in `kernel/ts/src/mechanics/movement/sequence.ts`). The move's own room is not recorded as visited, because knowledge records the actor's last room once and the arrest moves the body on. The trail shows the move but not the relocation. An NPC that walks in on the player, or a disposition that turns hostile while the player stands in the room, arrests no one (G11's limit). A group member, and a ridden mount, stays in the room entered (the member stays in the group; the rider is on foot in the cell until they meet the horse again); an arrested sleeper stays asleep. No test covers an escort ended by an arrest. A move that writes a water row or opens an encounter (an expedition's hound), and a Sleep while the body holds a water row or is in an open encounter, arrest no one, since both stay pinned to the room. The arrest does not undo the move's patrol progress, so content puts no arresting NPC in a patrol room (not refused at load). An arrest that does not apply (a fall, a water or encounter write, or `to` is the room entered) lets the next hostile fighter in EntityId order engage.
- **Opt-in.** An `arrest` is optional. An arrest without `hostile`, or one that also has `engage`, is SCHEMA_VIOLATION at the disposition. A `to` that names no room or a `narration` with no text is UNRESOLVED_REFERENCE. Every refusal is the compiler's (`lib/loka/content/standing.ex`). Chapter 1 declares none.
- **Book.** Nothing new: the World page turns to the cell and its log carries the move's narration (the arrest line, then the charge line) as one entry; no card, note or banner. A fine the player cannot afford is an ordinary unavailable offer ("<label>: can't afford"). ([Book UI](book-ui.md#world-and-status-entry), designer-approved; `mobile/app/book/arrest.test.ts`.)
- **Sampler.** `cartridges/trial_sampler`: the market, where the guard stands, is north of the square (entry); the cell is east of the square behind `cell_door`, a barrier that opens only while `wanted` is false. The crier in the square lets the player confess (`wanted` true). Ada starts in the square, joins the group and follows the move north. The guard is hostile while `wanted` holds and arrests to the cell. The trial is content: the `charge` reaction on `entity_entered_room` in the cell, when `wanted` is true, narrates the charge and closes the door; the jailer's dialogue, while `wanted` holds, offers pay (a 5-penny `lesson_payment` to the jailer that sets `wanted` false) or plead (the sentence line; nothing changes). Tests: `kernel/ts/test/trial.test.ts` and `test/loka/content_trial_test.exs`.
- **Trial limits.** There is no scene and no served sentence: a prisoner who cannot pay sits until they force the grate ([row 36](#jail-toolbox-row-36-content-only)). The door is content (`opens_when`); the engine locks nobody in. The fine is paid from the player's clock-0 row of the currency, which the Fresh row births because a dialogue `lesson_payment` uses it (`started`, `kernel/ts/src/runtime/fresh.ts`).
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)).
  - Consumer: `trial_sampler`, with row 36's jail content.
  - Reads: G11's disposition, the NPC definition and the room ids.
  - Writes: `entity.transfer`, escort's `separate` ops and the row 16 `cureOps`. It adds no new op, event kind, job or save row.
  - Reused: G11 `hostileAt` and `engage`, `separate`, `cureOps`, `entity_entered_room`, SCHEMA_VIOLATION and UNRESOLVED_REFERENCE; for the trial, G12's barrier `opens_when` and `barrier.set`, W1's `narrate` reaction, and the dialogue's `lesson_payment` and `fact.assign`.
  - New: `disposition.arrest`, and position's composition with movement (`COMPOSES` in `kernel/ts/src/runtime/decision.ts`), so a Sleep's arrest can emit `entity_entered_room`; the Fresh row births the player's clock-0 row of a dialogue `lesson_payment` or `payment` currency (`started`, `kernel/ts/src/runtime/fresh.ts`).
  - Missing invariant: none (`one_container_per_item` covers the transfer).
- **Realm seams.** 1 Actor met (the arrest moves the acting character's body). 2 Reactions met (the event's subject is the body). 3 Credit n/a. 4 Time met (no clock read). 5 Scope met (the narration goes to the acting character). 6 Text met (an authored TextKey; speech@1 unchanged). 7 Ownership n/a (no item moves). 8 Trust n/a (no receipt or import read). 9 Instancing n/a (none built; the cell is one shared-world room).

### Jail (toolbox row 36, content only)

[Toolbox row 36](../MECHANICS-TOOLBOX.md#ranked-toolbox); the PM brief is in Beads `loka-kgd.166` (2026-10-16). PM ruling: content on `trial_sampler` with no engine change and no `death/sequence.ts` relocation; row 35's arrest moves the body.

- **Cell.** The cell is a room. Only the door's `opens_when` on `wanted` ([row 10](#time-windows-hour-and-moon-gates-toolbox-row-10)) confines the prisoner. There is no sentence, timer, job or status (owner 2026-10-10: a fixed time would make one dead real minutes).
- **Release.** The fine (a dialogue payment that sets `wanted` false) or any way out the author builds. Here the way out is the floor grate: barrier `grate` (`tags: ["metal", "fragile"]`, `opens_when` on the instance fact `grate_forced`) between the cell (`down`) and the `drain` room (`up`), forced per [row G12](#pick-and-force-a-barrier-toolbox-rows-13-and-g12) by the scripted action `force_grate` (policy `grate_forced` false and `has_tag {barrier: grate, tag: fragile}`; opposed `str` check against the detail `grate_lock`, rating 0, so STR 5 always passes; success assigns `grate_forced`). The drain leads west to the square. A free prisoner may still force the grate.
- **Wanted stays.** An escape never clears `wanted`, so the next entry into an arresting NPC's room arrests again.
- **Every stay starts shut.** The `charge` reaction on the cell's entry closes the door and the grate and sets `grate_forced` false, so the grate has no Open until it is forced again. A wanted escapee who climbs back up from the drain is charged again: the grate shuts and force is offered again.
- **Sampler.** `cartridges/trial_sampler` (attribute `str` 5). Tests: `kernel/ts/test/trial.test.ts` (escape, re-arrest, the `fragile` gate, a failed force).
- **Book.** Nothing new (rows 13 and G12): `force_grate` is a place action with its authored label, shown unavailable while its policy fails; the grate shows no Open until it is forced; a move up into a shut grate reads `exit_closed`.
- **Realm seams.** One shared cell. Two prisoners share one grate, so the first force frees both until the next arrest shuts it; per-instance cells are R14. `wanted` and `str` are per player; the cell, door and grate states and `grate_forced` are shared-world. No ownership moves (a prisoner keeps stolen goods, G7). There is no time.

## Terrain movement costs (toolbox row 43a)

[Toolbox row 43a](../MECHANICS-TOOLBOX.md#ranked-toolbox) (C3-M10, Beads `loka-kgd.167`): a road is cheap to walk and a fen is dear. A cartridge gives a room tag a percent, and a move into a room with that tag scales its fare. A fen that costs more mv than the body has is refused.

- **Declaration.** `world.movement.terrain` (`protocol/cartridge.schema.json` `WorldSettings`) maps a room `Tag` to an integer percent, 0 to 1000. `world.movement.cost` is now optional, so a cartridge can scale the default 1 mv fare. The Tag set gains `road` and `marsh`, which have no meaning beyond what this table gives them. The barred terrains stay [status reader 7](#movement-on-a-status-toolbox-row-sr7)'s `air`, `chasm` and `water`.
- **Fare.** `fare(world, body, there)` (`kernel/ts/src/mechanics/movement/shared.ts`) takes the base (`world.movement.cost`, else 1 mv where the cartridge declares the pool), times the flee multiplier while engaged, then each active status's `cost_percent` in definition order, then each of the destination room's tags that the table names, in the room's authored tag order. Each step is rounded down: with the default 1 mv fare any percent under 100 makes the move free, and stacked tags floor per step (a room tagged `[road, marsh]` at 50 then 300 costs 0, the reverse order 1), so content that wants a cheap road to cost something sets a larger fare. Room tags are unique (`uniqueItems`, `duplicate_items`), so no percent applies twice. The origin's tags do not count. A fare of 0 writes no mv op. `movementPlan` is the one caller, so the step, flee and the GameView's exits agree.
- **Refusal.** A fare above the body's mv is the existing `insufficient_resource`; the GameView lists that exit unavailable with the same reason.
- **Known limits.** NPC movement (`passage`) pays nothing, as under SR7. Transport, travel and escort fares are not scaled. Water entry (D6 `entry_cost`) is not scaled, and entering a water-edge room skips the terrain fare: `movementPlan` returns the D6 admission before `fare` (PM ruling, 2026-10-16). Exits carry no cost of their own. An empty `movement: {}` or `terrain: {}` is accepted (the schema subset has no `minProperties`) and does nothing. The table's key pattern repeats the `Tag` enum (the schema subset has `propertyNames` only as a `pattern`), so a new Tag is refused as a terrain key until the pattern names it.
- **Opt-in.** `world.movement.terrain`, a `world.movement` without `cost`, or a room, item or barrier tagged `road` or `marsh` is optional. An unknown tag or a percent out of range is SCHEMA_VIOLATION at `world.movement.terrain.<key>`. Chapter 1 declares none.
- **Book.** No new element: the exit's `move {direction}` is unchanged; a refused exit reads unavailable with the existing `insufficient_resource` wording, and the mv pool on the status line shows the fare.
- **Sampler.** `cartridges/terrain_sampler`: `yard` (entry, untagged) north to `road` [road], east to `ford` [road, marsh], east to `fen` [marsh]; a move costs 3 mv, road 50, marsh 300; mv 0 to 10, start 10, no regen. North costs 1, east 3, and the fen (9) is refused at 6 mv. Pinned artifact `protocol/fixtures/terrain_sampler_hash.json`; tests `kernel/ts/test/terrain.test.ts`, `test/loka/content_terrain_test.exs`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: `movementPlan` (step, flee, GameView exits) through `fare`; later row 43b (a mount's percent composes after terrain) and the showcase districts. Reads: `world.movement.terrain`, the destination room's `tags`, the body's status rows and the flee multiplier (both existing). Writes: the existing mv `pay` op; events, jobs and save rows: none. Writer ownership unchanged. Reused: `fare`'s reduce and `saturate`, `pay`, `insufficient_resource`, G1 tags, SR7's floor-each-step rule. New: `world.movement.terrain`, two Tag members, `cost` optional. Foundation change: the schema subset gains `uniqueItems` (both validators, ABI error `duplicate_items`) so room tags stay unique. Missing invariant: none.
- **Realm seams.** 1 Actor met (`movementPlan` takes the command's `actor_id`; `fare` takes its body). 2 and 3 n/a (no reaction, no payout). 4 n/a (the fare is mv, not time; no job). 5 n/a (no fact). 6 to 8 n/a. 9 n/a (room tags are world definitions).

## Mounts (toolbox row 43b)

[Toolbox row 43b](../MECHANICS-TOOLBOX.md#ranked-toolbox) (C3-M10, Beads `loka-kgd.168`): a rider and a horse move together. A horse NPC declares the terrain it carries a rider over and what share of the fare the rider pays; a pair fact says who rides it. [Declarations](cartridge.md#mount-declarations) govern it.

- **Declaration.** `world.mount {riding}` (`protocol/cartridge.schema.json` `WorldSettings`) names a bool [pair fact](#entity-and-pair-facts-toolbox-row-w2) (`per_subject`, scopes `["player"]`). `NpcDefinition.mount {terrain, cost_percent?}` (`protocol/entity.schema.json`): 1 to 8 unique room `Tag`s and an integer percent, 0 to 1000 (absent: the fare is not scaled).
- **Mounted.** `mounted(world, actor)` (`kernel/ts/src/mechanics/escort/shared.ts`) is the first living NPC, in EntityId order, in the room that holds the actor's body, with a `mount` and `riding` true for the pair. A horse in another room is not ridden, whatever the fact says. Content mounts and dismounts with `fact.assign` (the sampler uses a dialogue with the horse).
- **Admission.** Mounted, `movementPlan` (`kernel/ts/src/mechanics/movement/sequence.ts`) refuses a move into a room with none of the mount's terrain tags (an untagged room included), `invalid_state`, right after SR7's `crossable`; one listed tag admits (a room tagged `[road, marsh]` admits a road horse). The GameView lists that exit unavailable with the same reason. Nothing moves.
- **Fare.** `fare` applies `cost_percent` last, after statuses and terrain, rounded down (`kernel/ts/src/mechanics/movement/shared.ts`).
- **Co-move.** `travel` moves the ridden horse with the body in the same writer group, after the escort and before the group's members, once: a horse that is also the escort or a group member moves one time.
- **Dismount.** With `riding` false the body walks alone and pays the full fare; the horse stays where it stands and can be mounted again there.
- **Known limits.** Entering a water-edge room skips `fare`, so the mount's percent never applies there (as for 43a terrain). A transport moves a ridden horse through `travel` without checking its terrain. Nothing makes a horse exclusive: two players can ride the same shared-world horse, and each moves it. NPC movement (`passage`) does not read mounts, so a scheduled or wandering horse can walk away from its rider, who is then on foot. A ridden horse that is also a hireling told to stay (row 22a's `stay`) still moves with its rider. Flee moves a ridden hostile horse with the body: the state stays valid, and the encounter closes. The sampler's saddled words read the `riding` fact, not which horse moves, so with two horses in the room, or a dead horse, the words and the move can disagree.
- **Opt-in.** `world.mount` is optional. An NPC `mount` without `world.mount`, or on a spawn template, is SCHEMA_VIOLATION at the NPC's `mount`. Chapter 1 declares none.
- **Book.** No new element: Mount and Dismount are dialogue choice cards on the horse's page, one at a time (each dialogue's policy reads `riding`); the GameView marks a barred exit unavailable with its refusal code, and the Book's map reads it "East: not now" (the existing `invalid_state` wording) with no Go button; the horse's page says it is under you, saddled (a W6 `description_variants` entry, in words, trap 12); the GameView carries no room line ([W6 where shown](#entity-description-variants-toolbox-row-w6)), so the room page does not show it; the mv pool shows the fare. No indicator, icon or status (Designer approved 2026-10-16: the saddled variant, the mv fare and the refused exit are the only mount evidence; choice labels read "Mount the horse" and "Dismount", no period, as other action choices.)
- **Sampler.** `cartridges/mount_sampler`: `yard` [road] north to `road` [road], east to `fen` [marsh]; `yard` south to `ford` [road, marsh]; a move costs 2 mv, road 50, marsh 300; mv 10. The horse (yard) rides road at 0%. On foot north costs 1 and the horse stays; mounted it costs 0 and the horse comes; mounted, the fen is refused; dismounted, the fen costs 6. While the player rides, the horse's description reads `npc.horse.saddled` (`fact_compare riding equals true, subject: target`), else `npc.horse.description`; talk opens `horse_mount` (Mount, `riding` false) or `horse_dismount` (Dismount, `riding` true); the fen's description says no horse will enter it. Pinned artifact `protocol/fixtures/mount_sampler_hash.json`; tests `kernel/ts/test/mount.test.ts`, `test/loka/content_mount_test.exs`.
- **Composition record** ([architecture](architecture.md#building-mechanics-by-composition)). Consumer: `movementPlan` (step, flee, GameView exits) and `travel` (move, flee, transport). Reads: `world.mount.riding` at each mount NPC, the NPC's `mount`, the body's room, the destination's `tags`. Writes: the existing `entity.transfer` op from `travel` and the mv `pay` op; events, jobs and save rows: none (riding is an existing W2 pair-fact row). Writer ownership unchanged. Reused: G8's `travel` co-move, W2 pair facts and their loader site list, `npcsIn`, 43a's `fare` and floor-each-step rule, `invalid_state`. New: `world.mount`, `NpcDefinition.mount`, `mounted`. Foundation change: none. Missing invariant: none.
- **Realm seams** ([owner decision](../decisions/owner-decision-realm-seams-2026-10-13.md)). 1 Actor met (`mounted(world, actor)` takes the command's actor). 2 to 4 n/a (no reaction, payout or clock). 5 met (riding is a player-scoped pair fact). 6 n/a. 7 not exclusive: the horse moves by no ownership; theft n/a. 8 n/a. 9 the horse is a shared-world NPC; two riders are not prevented.

## Companion remarks: NPC asides (toolbox row FD10)

Retired (owner, 2026-10-23; `loka-x6t.125`): `NpcDefinition.asides`, `EntityView.asides` rung and `cartridges/remarks_sampler` are gone, with the [FD2 asides](#passive-skill-voices-toolbox-row-fd2). A remark may return as talk or an emote (`loka-kgd.193`).

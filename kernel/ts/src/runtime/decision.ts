// size: allow 339, a round's move composes scripted_action (loka-yv6fu.2); the detail index beside the details; the closed State row sections include toolbox status, levelling and built rows; actorOf and admitted beside bodyOf; COMPOSES containment (row 33) and food status (hs-5); position movement (row 35); rejected takes a GameError cause (x6t.17); reaction composes scripted_action (C3 D7); dev movement (dev@1); byCause beside event
// What rule modules (mechanics/<capability>/rule.ts) see: the World they read, the typed Rule and
// Decision contract that limits each capability to its own commands and events
// (capability_registry.json, through contracts.gen.ts Owned), and pure helpers. The router,
// commit and GameView are in world.ts.
import {
  DEFS,
  type DeltaOp,
  type FuelRow,
  type VisitedRoom,
  type ObservedNpc,
  type FuelSpec,
  type BarrierState,
  type BleedRow,
  type CharacterId,
  type CharacterChoice,
  type Command,
  type CommandPayload,
  type CompiledCartridge,
  type DecisionResult,
  type DefinitionRef,
  type DomainEvent,
  type EncounterId,
  type EncounterRow,
  type EntityId,
  type EntityIdentity,
  type EscortRelation,
  type PatrolRelation,
  type ExpeditionAttempt,
  type PopulationControl,
  type PopulationSlot,
  type PopulationPlan,
  type CrowTransport,
  type ErrorCode,
  type GameError,
  type EventPayload,
  type FactValue,
  type InspectableDetail,
  type ItemDefinition,
  type Key,
  type LiquidRow,
  type NpcDefinition,
  type Owned,
  type QuestState,
  type QuestInstanceId,
  type ResourceSpec,
  type RoleBinding,
  type RoomDefinition,
  type StateDelta,
  type StateScope,
  type Text,
  type WorldContextId,
  type StatusRow,
  type LevellingRow,
  type BuiltRow,
  type WaterOccupancy,
} from '../contracts.gen.ts';
import { key, type Stored } from '../foundation/compose.ts';
import { id } from '../foundation/id_source.ts';
import type { RngState } from '../foundation/rng.ts';

export type Cartridge = CompiledCartridge;
export type State = {
  readonly visited_rooms?: Readonly<Record<string, VisitedRoom>>;
  readonly observed_npcs?: Readonly<Record<string, ObservedNpc>>;
  readonly bleeds?: Readonly<Record<string, BleedRow>>;
  readonly statuses?: Readonly<Record<string, StatusRow>>; // by body/status target
  readonly levelling?: Readonly<Record<string, LevellingRow>>; // by character id
  readonly built?: Readonly<Record<string, BuiltRow>>; // by built room (created entity) id
  readonly water?: Readonly<Record<string, WaterOccupancy>>;
  readonly liquids?: Readonly<Record<string, LiquidRow>>;
  readonly fuel?: Readonly<Record<string, FuelRow>>;
  readonly patrols?: Readonly<Record<string, PatrolRelation>>; // by QuestInstanceId
  readonly expeditions?: Readonly<Record<string, ExpeditionAttempt>>; // by QuestInstanceId
  readonly population_plans?: Readonly<Record<string, PopulationControl>>; // by plan ref
  readonly population_slots?: Readonly<Record<string, PopulationSlot>>; // by target
  readonly crows?: Readonly<Record<string, CrowTransport>>; // by plan/slot target
  readonly escorts?: Readonly<Record<string, EscortRelation>>; // by CharacterId
  readonly encounters?: Readonly<Record<string, EncounterRow>>;
  readonly created?: Readonly<Record<string, EntityIdentity>>;
  readonly characters?: Readonly<Record<string, CharacterChoice>>;
  readonly clock: number;
  readonly containers: Readonly<Record<string, EntityId>>;
  readonly rng: RngState;
  readonly facts?: Readonly<Record<string, FactValue>>;
  readonly resources?: Readonly<Record<string, Stored>>;
  readonly cooldowns?: Readonly<Record<string, number>>;
  readonly barriers?: Readonly<Record<string, BarrierState>>;
  readonly quests?: Readonly<Record<string, QuestRow>>; // by QuestInstanceId
  readonly jobs?: Readonly<Record<string, JobRow>>; // by JobId
  readonly choices?: Readonly<Record<string, ChoiceRow>>; // by ContinuationId
};

/**
 * A pending choice's continuation as composition stores it (foundation/compose.ts choice; 04 §5.3), with the
 * revision of the commit that opened it, which adopt() stamps (runtime/proposal.ts) and choose expects.
 */
export type ChoiceRow = {
  readonly actor_id: CharacterId;
  readonly source: DefinitionRef;
  readonly beat: Key;
  readonly roles: readonly RoleBinding[];
  readonly choice_ids: readonly Key[];
  readonly status: 'pending' | 'resolved' | 'closed';
  readonly opened_revision: number;
  readonly choice_id?: Key;
  readonly attempts?: { readonly count: number; readonly limit: number };
  readonly quest_instance_id?: QuestInstanceId;
};

import type { JobRow } from './rows.ts';
export type { JobRow } from './rows.ts';
export { row } from './rows.ts';
/** A QuestInstance as composition stores it (foundation/compose.ts quest; 03 §12, 06 §4). */
export type QuestRow = {
  readonly quest: DefinitionRef;
  readonly scope: StateScope;
  readonly state: QuestState;
  readonly outcome?: Key;
  readonly bindings?: readonly RoleBinding[];
  readonly started_at?: number; // toolbox row W23: when the current stage began
};

/** The runtime world: immutable definitions and ids, shared between steps, plus State. */
export type World = {
  readonly fuelSpecs: Readonly<Record<string, FuelSpec>>;
  readonly cartridge: Cartridge;
  readonly context: WorldContextId;
  readonly character: CharacterId;
  readonly body: EntityId;
  readonly rooms: Readonly<Record<string, RoomDefinition>>; // by room EntityId
  readonly roomIds: Readonly<Record<string, EntityId>>; // by DefinitionRefString
  readonly details: Readonly<Record<string, Detail>>; // by detail target id
  readonly detailIds: Readonly<Record<string, EntityId>>; // by `room EntityId/detail key`
  readonly entities: Readonly<Record<string, Entity>>; // items and NPCs, by EntityId
  readonly entityIds: Readonly<Record<string, EntityId>>; // by DefinitionRefString
  readonly knownEntities: Readonly<
    Record<string, { kind: string; owner_id?: CharacterId; edible?: true; bandage?: true }>
  >;
  readonly corpseTemplates: Readonly<Record<string, 'player' | 'npc'>>;
  readonly populationSpecs: Readonly<
    Record<
      string,
      {
        readonly hunter?: DefinitionRef;
        readonly prey?: DefinitionRef;
        readonly loot?: DefinitionRef;
        readonly member_role: 'hunter' | 'prey';
        readonly corpse: DefinitionRef;
        readonly home: EntityId;
        readonly cap: number;
        readonly hp: ResourceSpec;
        readonly plan: PopulationPlan;
      }
    >
  >;
  readonly liquidSpecs: Readonly<
    Record<string, { capacity: number; kinds: readonly DefinitionRef[] }>
  >;
  readonly capacities: Readonly<Record<string, number>>; // by EntityId: declared limit, or zero for noncontainer items
  readonly consumed?: EntityId; // roomless terminal custody, allocated after slot holders
  readonly slots: Readonly<Record<string, EntityId>>; // each slot holder, by SlotKey (equipment@1)
  readonly factDefaults: Readonly<Record<string, FactValue>>; // by canonical DefinitionRef text
  readonly resourceSpecs: Readonly<Record<string, ResourceSpec>>; // by canonical DefinitionRef text
  readonly entityResourceSpecs: Readonly<Record<string, ResourceSpec>>; // by canonical resource target
  readonly barrierInitial: Readonly<Record<string, BarrierState>>; // by canonical DefinitionRef text
  readonly attributes: Readonly<Record<string, number>>; // each attribute's start, by DefinitionRef text
  readonly state: State;
};

/** A room's InspectableDetail, with the room and key its target id stands for (21 §6). */
export type Detail = InspectableDetail & { readonly room: EntityId; readonly key: string };

/** An item or NPC definition, tagged with its kind; its definition's name is its short (entity.schema.json). */
type Named<D extends ItemDefinition | NpcDefinition, K> = Omit<D, 'name'> & {
  readonly short: D['name'];
  readonly kind: K;
};
export type NpcEntity = Named<NpcDefinition, 'npc'>;
export type Entity = Named<ItemDefinition, 'item'> | NpcEntity;

/**
 * The body entity `actor` acts through, if it has one here (21 §9). One body per world until
 * admission accepts a second actor; puppeting changes this lookup, not the rules (contract
 * lessons).
 */
export const bodyOf = (world: World, actor: CharacterId): EntityId | undefined =>
  actor === world.character ? world.body : undefined;

/** The character acting through `body`, if admitted; the Realm replaces both lookups with the admitted set. */
export const actorOf = (world: World, body: EntityId): CharacterId | undefined =>
  body === world.body ? world.character : undefined;

/** Every admitted (character, body) pair: the one place the single-character Story lives; the Realm lists its admitted set. */
export const admitted = (world: World): readonly (readonly [CharacterId, EntityId])[] => [
  [world.character, world.body],
];

export type Accepted = Extract<DecisionResult, { kind: 'accepted' }>;
export type Event<E> = Omit<DomainEvent, 'payload'> & {
  readonly payload: Extract<EventPayload, { type: E }>;
};
/** A DecisionResult whose events are only the given types. */
export type Decision<E> =
  | Exclude<DecisionResult, { kind: 'accepted' }>
  | (Omit<Accepted, 'events'> & { readonly events: readonly Event<E>[] });
/** The command's IdSource allocator: each call is the next ordinal, from 0 (numeric profile). */
export type Mint = () => string;
/** A starting thing's id, by the name that keeps its place (runtime/fresh.ts startWorld). */
export type MintNamed = (name: string) => string;
/**
 * The capabilities whose events a capability's rule also emits, because it runs them inside its own
 * decision: a scripted action resolves its check (check@1) in the perform decision (21 §7: costs, checks and
 * outcomes join one proposal); a scheduled NPC's run_job moves it and reports its
 * entity_entered_room (movement@1's) as a move does, and a status job its tick and expiry
 * (status@1's); reactions activate quest-owned instances and land statuses; a choice resolves its
 * dialogue's quest (quest@1's quest_resolved) and hands a bound item over (containment@1's item_acquired, as give);
 * a spell (row 29b) lands a status (status_applied) and kills (entity_died), a craft (hs-10) hands its
 * yield over (item_acquired); a seen theft (row 33) reports its notice as scripted_action@1's custom_event, as a reaction's event.emit does (C3 D7);
 * a meal (row hs-5) lands its `applies`. */
export const COMPOSES = {
  dev: ['movement', 'containment', 'status'], // go-to-room's entity_entered_room, hold's item_acquired, a status's status_applied
  expedition: ['quest'],
  transport: ['movement'],
  scripted_action: ['check', 'status', 'death', 'containment'],
  food: ['status', 'liquid'],
  // W26 doors; fact: a delayed reaction's fact_changed (row FD1)
  schedule: [
    ...['movement', 'combat', 'death', 'quest', 'containment', 'status', 'barrier', 'fact'],
    ...['scripted_action', 'check'], // a move its round uses (loka-yv6fu.2)
  ] as const,
  // Diku rounds' round 1 at Attack can kill (loka-kgd.197); a round's move runs a scripted action
  combat: ['movement', 'quest', 'death', 'scripted_action', 'status', 'check', 'containment'],
  dialogue: ['quest', 'containment', 'movement', 'check'],
  movement: ['quest'],
  commerce: ['containment'],
  containment: ['scripted_action'],
  scene: ['dialogue', 'quest'],
  // W22 barrier_changed; FD5 npc.move's entity_entered_room; C3 D7 event.emit's custom_event
  reaction: ['quest', 'status', 'barrier', 'movement', 'scripted_action'],
  speech: ['dialogue'], // a spoken keyword opens its dialogue (choice_opened, as talk; row G9)
  position: ['movement'], // a sleeper's arrest moves its body (entity_entered_room, row 35)
} as const;
type Composed<C> = C extends keyof typeof COMPOSES
  ? Owned[(typeof COMPOSES)[C][number]]['event']
  : never;
/**
 * A rule of capability C: only C's commands in, only C's events (and those of the capabilities
 * it COMPOSES) out. Typecheck enforces it for typed code; step() re-checks event ownership at
 * admission, and lint/rules/ts-rule-module-*.yml ban the untyped and mutating escapes.
 */
export type Rule<C extends keyof Owned> = (
  world: World,
  command: Omit<Command, 'payload'> & {
    readonly payload: Extract<CommandPayload, { type: Owned[C]['command'] }>;
  },
  mint: Mint,
  steps?: Steps, // the decision's query_steps counter (04 §5.4), for a rule that reads a policy
) => Decision<Owned[C]['event'] | Composed<C>>;
/** A decision's count of evaluated policy leaves (04 §5.4 query_steps), shared by all its parts. */
export type Steps = { n: number };

/** The six compass directions, in RoomDefinition exits order (room.schema.json). */
export const COMPASS: readonly Key[] = Object.keys(
  (DEFS.RoomDefinition as { properties: { exits: { properties: object } } }).properties.exits
    .properties,
) as Key[];

export const refString = (r: DefinitionRef) =>
  `${r.cartridge_id}@${r.cartridge_version}:${r.kind}/${r.key}`;

export const rejected = (error: ErrorCode | GameError) =>
  ({ kind: 'rejected', error: typeof error === 'string' ? { code: error } : error }) as const;

/**
 * The IdSource allocator of one command's decision: ordinals 0, 1, 2, ... each used once, shared
 * by every id the decision creates (events now; entities and effects later).
 */
export function allocator(world: World, command: { readonly id: Command['id'] }): Mint {
  let ordinal = 0;
  return () => id(world.context, command.id, ordinal++);
}

/** The `command` argument of `event` for what a domain event caused, not a command. */
export const byCause = (cause: DomainEvent, actor_id: CharacterId) => ({
  id: cause.id as string as Command['id'],
  payload: { actor_id },
});

/**
 * The DomainEvent at one-based causal `position` (04 §5.2, §8, §11), its id from `mint`, for
 * the command's actor.
 */
export function event<P extends EventPayload>(
  world: World,
  command: { readonly id: Command['id']; readonly payload: { readonly actor_id: CharacterId } },
  mint: Mint,
  position: number,
  payload: P,
): Omit<DomainEvent, 'payload'> & { payload: P } {
  return {
    id: mint() as DomainEvent['id'],
    world_context_id: world.context,
    scope: { kind: 'player', character_id: command.payload.actor_id },
    actor_id: command.payload.actor_id,
    logical_time: world.state.clock,
    position,
    causation_id: command.id as string as DomainEvent['causation_id'],
    correlation_id: command.id as string as DomainEvent['correlation_id'],
    payload,
  };
}

/**
 * An accepted decision with its typed outcome and, when it has any, its narration (04 §5; 06
 * §43): no effects, the RNG `rng` (by default untouched).
 */
export const accepted = <E>(
  world: World,
  outcome: string,
  ops: StateDelta['ops'],
  events: readonly Event<E>[],
  narration?: readonly Text[],
  rng: RngState = world.state.rng,
): Decision<E> => ({
  kind: 'accepted',
  outcome: outcome as Key,
  delta: { ops },
  events,
  effects: [],
  rng,
  ...(narration?.length ? { narration } : {}), // an empty list is no narration (minItems 1)
});

/** Own-key test, values and entries for rule modules, which may not name Object (ts-rule-module-pure). */
export const has = (o: object, key: string): boolean => Object.hasOwn(o, key);
export const values = <T>(o: Readonly<Record<string, T>>): T[] => Object.values(o);
export const keys = (o: object): string[] => Object.keys(o);
export const entries = <T>(o: Readonly<Record<string, T>>) => Object.entries(o) as [Key, T][];

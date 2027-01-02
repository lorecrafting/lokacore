// size: allow 336, the player's own body (loka-dsq9y.3); row 33 lists an NPC's lock-admitted holdings beside container contents; word bar S2; the Book hostile refusal (loka-x6t.33); a line of its own (loka-a3juf)
import { wordViews } from './spells.ts';
import { knowledgeView } from './knowledge.ts';
import { movementPlan, planned } from '../mechanics/movement/sequence.ts';
import { edge } from '../mechanics/water/shared.ts';
import { waterViews } from './water.ts';
import { chapter, journal } from './quest_journal.ts';
import { lore } from '../mechanics/topics/shared.ts';
import { services, shop } from './services.ts';
import { liquidView } from './liquid.ts';
import { bandOf, conditionViews, resources } from './resources.ts';
import { combatView, named } from './combat.ts';
import { dark, visible, fuelView } from '../mechanics/light/shared.ts';
import { skillViews, freeLessons } from './skills.ts';
import { noticeViews } from './notice_boards.ts';
import { engaged } from '../mechanics/combat/shared.ts';
import { living } from '../mechanics/death/shared.ts';
// The player's GameView (04 §14; 00 §4.10), read from a World.
import type {
  AdvertisedAction,
  CharacterId,
  ContentView,
  EntityId,
  EntityView,
  ExitView,
  GameView,
  Key,
  SlotKey,
  TextKey,
} from '../contracts.gen.ts';
import { lists } from './action_lists.ts';
import { unmetered } from './item_pairs.ts';
import { refusal } from '../commands/actions.ts';
import {
  bodyOf,
  has,
  refString,
  type Entity,
  type Steps,
  type World,
} from '../runtime/decision.ts';
import { barrierState, exitOf, opened } from '../mechanics/lookups.ts';
import { choiceView } from '../mechanics/dialogue/shared.ts';
import { lineIn } from '../mechanics/description_variant/rule.ts';
import { describe, describeEntity } from '../mechanics/description_variant/shared.ts';
import * as movement from '../mechanics/movement/rule.ts';
import { cueViews } from '../mechanics/senses.ts';
import { holds } from '../mechanics/policy.ts';
import { disposition } from '../mechanics/disposition.ts';
import { lockRefused } from '../mechanics/locks.ts';
import { closed } from '../mechanics/ending.ts';
import * as scene from '../mechanics/scene/shared.ts';
import * as position from '../mechanics/position/shared.ts';
import { timeView } from './time.ts';
import { carrying } from '../mechanics/crow/behavior.ts';
import { currentBleed } from '../mechanics/bleed/shared.ts';
import { bleedingView } from './bleed.ts';

/**
 * The player's GameView of the current place (04 §14; 00 §4.10): its description the variant
 * the player sees (description_variant's describe), exits in compass order (unavailable while
 * admission refuses them: unsupported_capability without a matching composed action or
 * invalid_state when its policy fails; then exit_closed or exit_locked through a closed or locked barrier,
 * movement.passage, else invalid_state with cause not_standing while the player is not standing,
 * position.standing, else
 * insufficient_resource while the body cannot pay a move, movement.fare),
 * each with its barrier's door (short name, state and the door verbs step accepts there now,
 * view/action_lists.ts door), also when passable, and, unless its barrier bars the way, what is seen
 * through it (movement.sight; 04 §15 as amended by c1-doors), the place's actions without the door verbs,
 * the NPCs and items in the room and the items the player's body holds (03 §23), each named by
 * its short description with its actions (view/action_lists.ts lists: an item here by the room_contents
 * scope, an NPC by room_occupants, a held item by inventory; a talk only on its speaker), NPCs
 * first, then in DefinitionRefString order, an item with its lid's state and what is in reach
 * inside it (within; c1-locks); and the journal, each quest the player has an instance of with its
 * state, title and optional selected journal text (04 §15 quest journal state), in
 * DefinitionRefString order; and the player's
 * pending choice, if any (mechanics/dialogue/shared.ts choiceView); and the body's resources with their bands (04 §15
 * as amended), absent when the cartridge has none; and the player's position (position@1), absent
 * without it; and the highest reached chapter marker, absent without chapter declarations.
 */
// size: allow 45, the viewer's body is derived once for every projection (loka-kgd.150.5); word bar S2
export function gameView(world: World, actor: CharacterId = world.character): GameView {
  const body = bodyOf(world, actor);
  const over = closed(world, actor);
  const fight = body && !over ? engaged(world, body) : undefined;
  const here = body ? world.state.containers[body] : undefined;
  const steps = unmetered();
  const actions = { ...lists(world, actor, steps), packed: packed(world) };
  const equipment = equipmentViews(world, actor, actions, steps);
  const choice = fight || over ? undefined : choiceView(world, actor, steps);
  const pools = resources(world, body);
  const current = chapter(world, actor);
  const showing = scene.running(world, actor);
  const at = position.positionOf(world, actor) as Key | undefined;
  const bleed = body && !over ? currentBleed(world, body) : undefined;
  return {
    actor_id: actor,
    ...knowledgeView(world, actor, steps, actions.set),
    ...(!over && waterViews(world, actor, steps)),
    ...skillViews(world, actor, steps),
    ...(world.cartridge.topics && lore(world, actor, steps)),
    ...(fight && { combat: combatView(world, actor, fight, steps) }),
    ...(bleed && { bleeding: bleedingView(world, bleed) }),
    ...(!over && conditionViews(world, body)),
    ...cueViews(world, actor, body, steps, holds),
    place: placeView(world, actor, here, steps),
    exits: exits(world, actor, actions, steps),
    actions: actions.place,
    ...(here && noticeViews(world, actor, here, actions.notice, steps)),
    entities: body && here ? within(world, actor, body, actions, here, undefined, steps) : [],
    inventory: body ? within(world, actor, body, actions, body, undefined, steps) : [],
    ...(equipment.length > 0 && { equipment }),
    ...(at !== undefined && { position: at }),
    journal: journal(world, actor, steps),
    ...(current && { chapter: current }),
    ...(showing && { scene: showing }),
    ...(over && !showing && { closed: world.cartridge.world!.ending }),
    ...wordViews(world, actor, steps, actions.set),
    ...timeView(world),
    ...(choice && { choice }),
    ...(pools.length > 0 && { resources: pools }),
    ...(world.cartridge.world?.death?.revival && { revival: world.cartridge.world.death.revival }),
  };
}

function placeView(world: World, actor: CharacterId, here: EntityId | undefined, steps: Steps) {
  const text = (key: TextKey) => ({ key });
  // A body-less actor (unreachable in the Story) sees no place; the shape stays.
  if (!here)
    return { id: '' as EntityId, title: text('' as TextKey), description: text('' as TextKey) };
  const room = world.rooms[here];
  // In the dark, the authored dark_description, else the engine line (loka-x6t.36); not in
  // `describe`, which also names held items and the player. Lit, `describe` gets no
  // dark_description so it does not test darkness again (query budget).
  const unseen = dark(world, actor, steps);
  const lit = { ...room, dark_description: undefined };
  return {
    id: here,
    title: text(room.name),
    description: text(
      unseen
        ? (room.dark_description ?? ('place.dark' as TextKey))
        : describe(world, actor, lit, steps),
    ),
    ...(room.sound && { sound: room.sound }),
    ...(room.tags?.includes('exposed') && { exposed: true as const }),
  };
}

/** A line of its own `id` has in room `at`; a fighter does not wipe the bar. */
const own = (world: World, actor: CharacterId, id: EntityId, at: EntityId, steps: Steps) =>
  !engaged(world, id) && lineIn(world, actor, id, at, steps);

// The entities directly in `holder` (room, body or slot holder), each with its short name, kind and
// actions (`worn`, else by scope: room_contents, room_occupants or inventory); an item also with its
// barrier's state and, unless worn, its contents (c1-locks); an NPC its slotted direct holdings as
// `worn` (loka-oc5i), and under theft all it holds its get lock admits (row 33).
function within(
  world: World,
  actor: CharacterId,
  body: EntityId,
  actions: Lists,
  holder: EntityId,
  worn?: (id: string) => AdvertisedAction[],
  steps: Steps = { n: 0 },
): EntityView[] {
  return Object.entries(world.entities)
    .filter(
      ([id]) =>
        world.state.containers[id] === holder &&
        living(world, id) &&
        visible(world, actor, id, steps),
    )
    .map(([id, e]) => {
      const scope = holder === body ? 'inventory' : SCOPE[e.kind];
      const held =
        e.kind === 'npc'
          ? inside(world, actor, body, actions, id, 'room_contents', steps, true)
          : [];
      // ponytail: no NPC slot holders, so a slotted pack item reads as worn; holders: loka-0vrs.
      const dressed = held.filter((c) => c.slot);
      // Row 33: an NPC's direct holdings its get lock admits; a vault's locked pool stays private.
      const contents =
        e.kind === 'item' && !worn
          ? inside(world, actor, body, actions, id, scope, steps)
          : world.cartridge.world?.theft
            ? held.filter((c) => shownHeld(lockRefused(world, actor, e.locks, 'get', c.id, steps)))
            : [];
      return {
        ...viewOf(world, actor, id, e, worn ? worn(id) : actions.of(scope, id), steps),
        ...(world.rooms[holder] && own(world, actor, id as EntityId, holder, steps)),
        ...(dressed.length > 0 && { worn: dressed }),
        ...(contents.length > 0 && { contents }),
      };
    });
}

// A lock with words to say shows what it keeps: the refused Take carries them (lock get_reason).
const shownHeld = (refused: ReturnType<typeof lockRefused>) => typeof refused !== 'string';
const SCOPE = { item: 'room_contents', npc: 'room_occupants' } as const;

// What lies in another thing, looked up once a drawing for all that may hold it.
const packed = (world: World) =>
  Object.entries(world.entities).filter(([id]) => has(world.entities, world.state.containers[id]));

// What item `box` holds in reach (all containers up to `box` opened), at any depth, in ref order,
// each with its container, take and container verbs (ContentView; c1-locks); `direct`: box's own.
function inside(
  world: World,
  actor: CharacterId,
  body: EntityId,
  actions: Lists,
  box: string,
  scope: string,
  steps: Steps,
  direct = false,
): ContentView[] {
  const under = (id: string) => {
    if (direct) return world.state.containers[id] === box;
    for (let c = world.state.containers[id]; opened(world, c, body); c = world.state.containers[c])
      if (c === box) return true;
    return false;
  };
  return actions.packed
    .filter(([id]) => under(id) && visible(world, actor, id, steps))
    .map(([id, e]) => ({
      ...viewOf(world, actor, id, e, actions.of(scope, id, true), steps),
      container_id: world.state.containers[id],
    }));
}

// An entity as the view names it, with its barrier's state if it has one.
const viewOf = (
  world: World,
  actor: CharacterId,
  id: string,
  e: Entity,
  actions: AdvertisedAction[],
  steps: Steps,
) => ({
  id: id as EntityId,
  ...named(world, actor, id as EntityId, steps),
  description: describeEntity(world, actor, id as EntityId, 'description', steps),
  kind: e.kind as Key,
  ...(e.kind === 'item' && e.slot && { slot: e.slot }),
  ...(e.kind === 'item' &&
    e.weapon && {
      weapon: e.weapon,
      skill_label: world.cartridge.skills![refString(e.weapon.skill)].name,
      skill_requirement: world.cartridge.skills![refString(e.weapon.skill)].requirement,
    }),
  ...(e.kind === 'item' && e.block_chance !== undefined && { block_chance: e.block_chance }),
  ...(e.kind === 'item' && e.barrier && { state: barrierState(world, e.barrier) }),
  actions,
  // Only an NPC with its own hp has a condition (living's test; loka-ysbt ruling a): no hp, no band.
  ...(e.kind === 'npc' && e.hp && { band: bandOf(world, id as EntityId, 'hp')!.band }),
  ...liquidView(world, id),
  ...(e.kind === 'npc' && freeLessons(world, id, actor, steps)),
  // Book hostile refusal: the page needs hostility, which refusal codes cannot tell apart.
  ...(e.kind === 'npc' &&
    disposition(world, actor, id as EntityId, steps) === 'hostile' && {
      hostile: true as const,
      ...(e.disposition?.refuse && { refusal: e.disposition.refuse }),
    }),
  ...(e.kind === 'npc' &&
    e.services && { services: services(world, actor, id as EntityId, steps) }),
  ...(fuelView(world, id) && { fuel: fuelView(world, id) }),
  ...shop(world, actor, id as EntityId),
  ...(e.kind === 'npc' &&
    carrying(world, id as EntityId) && { carrying: carrying(world, id as EntityId) }),
  ...victimView(world, actor, id as EntityId, steps),
});

// Owner decision 2026-11-02: an NPC's corpse names its victim, the victim's short as `actor` sees it.
function victimView(world: World, actor: CharacterId, id: EntityId, steps: Steps) {
  const origin = world.state.created?.[id]?.origin;
  if (origin?.kind === 'death' && origin.owner_id === actor) return { own: true as const };
  if (origin?.kind !== 'death' || world.entities[origin.victim_id]?.kind !== 'npc') return {};
  return { victim: describeEntity(world, actor, origin.victim_id, 'short', steps) };
}

type Lists = ReturnType<typeof lists> & { packed: ReturnType<typeof packed> };

// The exits of the body's room in compass order (movement.sight's): each unavailable with the
// code movement would refuse it with, with its barrier's door, and with what is seen through it
// unless that barrier bars the way.
function exits(world: World, actor_id: CharacterId, actions: Lists, steps: Steps): ExitView[] {
  const body = bodyOf(world, actor_id);
  if (!body) return [];
  const room = world.rooms[world.state.containers[body]];
  return movement.sight(world, body, steps).map(({ direction, ...seen }) => {
    const barrier = exitOf(room, direction)!.barrier;
    const destination = world.roomIds[refString(exitOf(room, direction)!.to)];
    const wet = edge(world, world.state.containers[body], destination, direction);
    const shown = {
      direction,
      ...(wet?.entering && { warning: world.cartridge.world!.water!.warning }),
      ...(barrier && {
        door: {
          name: world.cartridge.barriers![refString(barrier)].name,
          state: barrierState(world, barrier),
          actions: actions.door(direction),
        },
      }),
      ...(seen.entities && {
        sight: {
          room: seen.room!,
          title: world.rooms[seen.room!].name,
          entities: seen.entities.map((id) => ({
            id,
            name: describeEntity(world, actor_id, id, 'short', steps),
            kind: world.entities[id].kind as Key,
          })),
        },
      }),
    };
    const command = { type: 'move', actor_id, direction } as const;
    const refused = refusal(world, command, steps, 'move' as Key, actions.set);
    const plan = refused ?? movementPlan(world, actor_id, direction, steps);
    if (planned(plan)) return { available: true, ...shown };
    return { available: false, ...shown, reason: typeof plan === 'string' ? { code: plan } : plan };
  });
}

// One entry per place in a holder: the finger holder lists two (toolbox row 3).
function equipmentViews(world: World, actor: CharacterId, actions: Lists, steps: Steps) {
  const body = bodyOf(world, actor);
  if (!body) return [];
  return Object.entries(world.slots).flatMap(([slot, holder]) => {
    const items = within(world, actor, body, actions, holder, actions.worn, steps);
    return Array.from({ length: world.capacities[holder] }, (_, i) => ({
      slot: slot as SlotKey,
      ...(items[i] && { item: items[i] }),
    }));
  });
}

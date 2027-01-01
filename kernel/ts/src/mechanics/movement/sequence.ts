import type {
  CharacterId,
  CommandId,
  EntityId,
  ErrorCode,
  GameError,
  Key,
} from '../../contracts.gen.ts';
import {
  accepted,
  bodyOf,
  COMPASS,
  event,
  refString,
  rejected,
  type Mint,
  type World,
  type NpcEntity,
} from '../../runtime/decision.ts';
import * as water from '../water/shared.ts';
import { engaged } from '../combat/shared.ts';
import * as patrol from '../patrol/sequence.ts';
import * as expedition from '../expedition/sequence.ts';
import { exitOf, exitTo, hidden } from '../lookups.ts';
import { lockRefused } from '../locks.ts';
import { transition } from '../barrier/rule.ts';
import { notStanding, standing } from '../position/shared.ts';
import { closeEncounter } from '../combat/shared.ts';
import { settled as crowSettled } from '../crow/behavior.ts';
import { mounted, travel } from '../escort/shared.ts';
import { entrySight } from '../population/behavior.ts';
import { engage } from '../disposition.ts';
import { crossable, fall, fare, passage } from './shared.ts';
import { left } from '../trail.ts';
import { engineLine } from '../line.ts';
import { OPPOSITE } from '../../content/cartridge_barriers.ts';

/** Shared ordinary/escape movement: admission, one payment, one transfer and closure. */
type MoveCommand = {
  readonly id: CommandId;
  readonly payload: { readonly actor_id: CharacterId; readonly direction: Key };
};
// size: allow 41, the player's trail (toolbox row W13) is one more op of the move's one decision
export function moveSequence(
  world: World,
  command: MoveCommand,
  mint: Mint,
  outcome: string,
  steps = { n: 0 },
) {
  const { actor_id, direction } = command.payload;
  const plan = movementPlan(world, actor_id, direction, steps, outcome === 'fled');
  if (!planned(plan)) return rejected(plan);
  const { body, here, there, paid } = plan;
  const transfer = {
    op: 'entity.transfer',
    writer_group: 0,
    entity_id: body,
    source_id: here,
    destination_id: there,
  } as const;
  const ops = [
    ...paid.ops,
    transfer,
    ...left(world, here, direction, world.state.clock),
    ...water.travel(world, actor_id, there, plan.water?.entering, mint),
    ...travel(world, actor_id, here, there),
    ...closeMovementEncounter(world, body, mint),
    ...entrySight(world, actor_id, here, there, command.id, mint, steps),
  ];
  const entered = event(world, command, mint, 1, {
    type: 'entity_entered_room',
    entity_id: body,
    room_id: there,
  });
  const progress = routeProgress(world, command, plan, ops, mint, steps, outcome === 'moved');
  return accepted(
    world,
    outcome,
    [...ops, ...progress.ops],
    [entered, ...progress.events],
    [arrival(world, command, plan, outcome, progress.ops), ...(progress.narration ?? [])],
  );
}

/**
 * The room reached opens with its arrival line (book-ui Line placement; loka-glj8): `from` is the
 * destination's exit back to `here` the actor can see, the opposite face first, else none ("You arrive.").
 * None either when the move ends elsewhere (an arrest takes the body on to the cell).
 */
function arrival(
  world: World,
  { payload: { actor_id, direction } }: MoveCommand,
  { body, here, there }: Planned,
  outcome: string,
  after: readonly { op: string; entity_id?: EntityId }[],
) {
  const room = world.rooms[there];
  const moved = after.some((o) => o.op === 'entity.transfer' && o.entity_id === body);
  const from = moved
    ? undefined
    : [OPPOSITE[direction], ...COMPASS].find((d) => {
        const to = d && exitTo(room, d);
        return to && world.roomIds[refString(to)] === here && !hidden(world, room, d, actor_id);
      });
  return engineLine(
    outcome === 'fled' ? 'combat.ran_in' : 'movement.moved',
    { actor: body },
    from ? { from } : undefined,
  );
}

// ponytail: no arrest after a fall, nor on a move that wrote a water row or opened an encounter
// (both pinned to the room entered; an arrest would save a world that cannot reopen).
const PINNED = new Set(['water.transition', 'encounter.open']);
function routeProgress(
  world: World,
  command: MoveCommand,
  { body, here, there, paid }: Planned,
  ops: Parameters<typeof patrol.travel>[4],
  mint: Mint,
  steps: { n: number },
  ordinary: boolean,
) {
  const joined = patrol.travel(world, command, here, there, ops, mint, steps);
  const ventured = expedition.travel(
    world,
    command,
    here,
    there,
    [...ops, ...joined.ops],
    mint,
    steps,
  );
  // A climb without its item falls (toolbox row 30): after the fare, once every admission passed.
  const levels = 'levels' in paid ? paid.levels : {};
  const fell = fall(world, world.rooms[here], command.payload.direction, body, levels);
  // A hostile NPC engages on an ordinary move only, never a flight (toolbox row G11).
  const position = 2 + joined.events.length + ventured.events.length;
  const pinned = [...ops, ...ventured.ops].some((o) => PINNED.has(o.op));
  const met = ordinary
    ? engage(world, command, body, there, mint, steps, position, !fell && !pinned)
    : undefined;
  const narration = [
    ...(fell ? [fell.narration] : []),
    ...joined.narration,
    ...ventured.narration,
    ...(met?.narration ?? []),
  ];
  return {
    ops: [...(fell?.ops ?? []), ...joined.ops, ...ventured.ops, ...(met?.ops ?? [])],
    events: [...joined.events, ...ventured.events, ...(met?.events ?? [])],
    narration: narration.length ? narration : undefined,
  };
}

type Planned = Extract<ReturnType<typeof movementPlan>, { body: unknown }>;
/** True when movementPlan admitted the move; else the plan is its refusal (a code or a GameError). */
export const planned = (plan: Planned | ErrorCode | GameError): plan is Planned =>
  typeof plan !== 'string' && 'body' in plan;

/** What bars an exit; a closed door the actor cannot open says why, in the words Open is refused with. */
function shut(
  world: World,
  actor: CharacterId,
  direction: Key,
  code: ErrorCode,
  steps: { n: number },
): ErrorCode | GameError {
  const t = code === 'exit_closed' && transition(world, actor, 'open', { direction }, steps);
  return typeof t === 'object' && 'message' in t ? { ...t, code } : code;
}

/** Read-only ordinary movement checks, reused before random escape selection. */
export function movementPlan(
  world: World,
  actor_id: CharacterId,
  direction: Key,
  steps = { n: 0 },
  escape = false,
) {
  if (!COMPASS.includes(direction)) return 'invalid_target' as const;
  const body = bodyOf(world, actor_id);
  if (!body) return 'not_found' as const;
  const here = world.state.containers[body];
  const to = exitTo(world.rooms[here], direction);
  const there = to && world.roomIds[refString(to)];
  if (!there || hidden(world, world.rooms[here], direction, actor_id)) return 'not_found' as const;
  const barred = passage(world, world.rooms[here], direction, actor_id, steps);
  if (barred) return shut(world, actor_id, direction, barred, steps);
  const exit = exitOf(world.rooms[here], direction)!;
  const locked =
    lockRefused(world, actor_id, exit.locks, 'traverse', undefined, steps) ??
    lockRefused(world, actor_id, world.rooms[there].locks, 'enter', undefined, steps);
  if (locked) return locked;
  if (!crossable(world, body, there)) return 'invalid_state' as const;
  const horse = mounted(world, actor_id);
  const terrain = horse && (world.entities[horse] as NpcEntity).mount!.terrain;
  if (terrain && !(world.rooms[there].tags ?? []).some((t) => terrain.includes(t)))
    return 'invalid_state' as const;
  const wet = water.edge(world, here, there, direction);
  if (wet) {
    const paid = water.admission(world, actor_id, wet.entering, steps);
    return typeof paid === 'string' || 'code' in paid
      ? paid
      : { body, here, there, paid, water: wet };
  }
  if (engaged(world, body) && !escape) return 'invalid_state' as const;
  if (!standing(world, actor_id)) return notStanding();
  const paid = fare(world, actor_id, body, there);
  if (!paid) return 'insufficient_resource' as const;
  return { body, here, there, paid };
}

/** Escape closes combat and resumes the same surviving crow's checked return. */
function closeMovementEncounter(world: World, body: Parameters<typeof engaged>[1], mint: Mint) {
  const fight = engaged(world, body);
  return [
    ...closeEncounter(world, body),
    ...(fight ? crowSettled(world, fight.row.npc_id, mint) : []),
  ];
}

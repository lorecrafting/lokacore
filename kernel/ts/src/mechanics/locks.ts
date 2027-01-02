// Toolbox row G7 (Beads loka-kgd.123; docs/system/mechanics.md access locks): an exit's
// `traverse`, a room's `enter` and an item's `get` and `put` lock name a policy@1 tree the actor
// must hold; a failing lock refuses permission_denied, with its `<name>_reason` line as the message
// when the author wrote one. Read by movementPlan, take (rule and GameView) and putRefused, containment@1's one Put admission, below; writes nothing.
import type {
  CharacterId,
  EntityId,
  ErrorCode,
  GameError,
  Policy,
  TextKey,
} from '../contracts.gen.ts';
import { LIMITS } from '../contracts.gen.ts';
import { movable } from '../runtime/created.ts';
import type { Entity, Steps, World } from '../runtime/decision.ts';
import { barrierState, opened, reach } from './lookups.ts';
import { holds } from './policy.ts';

/** A refusal by an authored condition: `code`, with the line the author wrote for it, if any. */
export const told = <C extends ErrorCode>(code: C, reason: TextKey | undefined) =>
  reason ? { code, message: { key: reason } } : code;

type Locks = { readonly [name in `${string}_reason`]?: TextKey } & {
  readonly [name: string]: unknown;
};

/** permission_denied when lock `name` of `locks` exists and does not hold for `actor` (target: the locked item). */
export function lockRefused(
  world: World,
  actor: CharacterId,
  locks: Locks | undefined,
  name: 'traverse' | 'enter' | 'get' | 'put',
  target: EntityId | undefined,
  steps: Steps,
) {
  const lock = locks?.[name] as Policy | undefined;
  if (lock && !holds(world, actor, lock, { target, steps }))
    return told('permission_denied', locks![`${name}_reason`]);
}

/**
 * The custody walk: from `item` up State.containers while the holder is an item, one query step
 * per edge before its `access` lock is read (take's `get` from the taken item, put's `put` from
 * the destination); a cycle or the step budget faults as `reach` does.
 */
export function chainRefused(
  world: World,
  actor: CharacterId,
  item: EntityId,
  access: 'get' | 'put',
  steps: Steps,
) {
  const seen = new Set<string>();
  for (let at: EntityId = item; ; at = world.state.containers[at]) {
    const held = world.entities[at];
    if (held?.kind !== 'item') return;
    if (seen.has(at)) return 'containment_cycle' as const;
    if (++steps.n > LIMITS.query_steps) return 'budget_exceeded' as const;
    seen.add(at);
    const refused = lockRefused(world, actor, held.locks, access, at, steps);
    if (refused) return refused;
  }
}

/** `id` and everything that holds it: none of these goes into `id`. */
function holders(world: World, id: EntityId, steps: Steps) {
  const seen = new Set<string>();
  let at: string = id;
  while (at !== undefined && !Object.hasOwn(world.rooms, at)) {
    if (++steps.n > LIMITS.query_steps) return 'budget_exceeded' as const;
    if (seen.has(at)) return 'containment_cycle' as const;
    seen.add(at);
    at = world.state.containers[at];
  }
  return seen;
}

/** Every container open to a Put now, or whose lock says why not, each with its holders: the same for all the actor carries. */
export function boxes(world: World, actor: CharacterId, body: EntityId, steps: Steps) {
  const found = new Map<EntityId, { over: Set<string>; refused?: GameError }>();
  for (const id in world.entities) {
    if (!Object.hasOwn(world.entities, id)) continue;
    if (++steps.n > LIMITS.query_steps) return 'budget_exceeded' as const;
    const box = world.entities[id];
    if (box.kind !== 'item' || box.container !== true) continue;
    const over = holders(world, id as EntityId, steps);
    const code =
      typeof over === 'string' ? over : boxRefused(world, actor, body, id as EntityId, steps);
    if (code === 'budget_exceeded') return code;
    if (!code) found.set(id as EntityId, { over: over as Set<string> });
    else if (typeof code === 'object')
      found.set(id as EntityId, { over: over as Set<string>, refused: code });
  }
  return found;
}

/** Put admission: custody of the item and its cycle, then what the container alone decides (`boxes`). */
export function putRefused(
  world: World,
  actor: CharacterId,
  body: EntityId,
  item: EntityId,
  destination: EntityId,
  steps: Steps,
) {
  if (++steps.n > LIMITS.query_steps) return 'budget_exceeded' as const;
  if (!Object.hasOwn(world.entities, item) || !Object.hasOwn(world.entities, destination))
    return 'not_found' as const;
  if (
    world.entities[item].kind !== 'item' ||
    world.entities[destination].kind !== 'item' ||
    world.entities[destination].container !== true ||
    !movable(world, item)
  )
    return 'invalid_target' as const;
  if (world.state.containers[item] !== body) return 'not_owned' as const;
  const over = holders(world, destination, steps);
  if (typeof over === 'string') return over;
  if (over.has(item)) return 'containment_cycle' as const;
  return boxRefused(world, actor, body, destination, steps);
}

function boxRefused(
  world: World,
  actor: CharacterId,
  body: EntityId,
  destination: EntityId,
  steps: Steps,
) {
  const reached = reach(world, body, destination, steps);
  if (typeof reached === 'string') return reached;
  if (!reached) return 'not_present' as const;
  const lid = (world.entities[destination] as Extract<Entity, { kind: 'item' }>).barrier;
  if (lid && barrierState(world, lid) !== 'open')
    return barrierState(world, lid) === 'locked'
      ? ('exit_locked' as const)
      : ('exit_closed' as const);
  if (!opened(world, destination, body)) return 'not_present' as const;
  // The one character's put locks, the destination's and its containers' (W26: NPCs ignore them).
  const locked = chainRefused(world, actor, destination, 'put', steps);
  if (locked) return locked;
  const capacity = world.capacities[destination];
  if (capacity !== undefined) {
    let count = 0;
    for (const child in world.state.containers) {
      if (!Object.hasOwn(world.state.containers, child)) continue;
      if (++steps.n > LIMITS.query_steps) return 'budget_exceeded' as const;
      if (world.state.containers[child] === destination) count++;
    }
    if (count >= capacity) return 'invalid_state' as const;
  }
}

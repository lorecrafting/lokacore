// recover_corpse (docs/system/mechanics.md): a player's own body gives everything back. At the shrine it
// reaches a body under water; where the body lies it also puts on what was worn, up to the carrying limit.
import type { CharacterId, Command, DeltaOp, EntityId, TextKey } from '../../contracts.gen.ts';
import {
  bodyOf,
  refString,
  accepted,
  rejected,
  event,
  type Mint,
  type World,
  type Steps,
} from '../../runtime/decision.ts';
import { level, resourceRef, settleMaxima } from '../resource.ts';
import { transfer } from '../equipment/rule.ts';
import { statusAllows } from '../status/bars.ts';
import { engineLine } from '../line.ts';
import { filling } from './shared.ts';
import { LIMITS } from '../../contracts.gen.ts';

export function recovery(world: World, actor: CharacterId, corpse: EntityId, steps: Steps) {
  const body = bodyOf(world, actor),
    settings = world.cartridge.world?.water;
  const at = body && world.state.containers[body];
  const room_id = world.state.containers[corpse]!;
  const here = at === room_id;
  if (
    !body ||
    !(level(world, body, resourceRef(world, 'hp'))! > 0) ||
    (!here && (!settings || at !== world.roomIds[refString(world.cartridge.world!.death!.shrine)]))
  )
    return 'invalid_state' as const;
  const identity = world.state.created?.[corpse];
  if (
    identity?.origin.kind !== 'death' ||
    identity.origin.owner_id !== actor ||
    identity.origin.victim_id !== body ||
    world.entities[corpse]?.kind !== 'item' ||
    refString(identity.definition) !== refString(world.cartridge.world!.death!.player_corpse)
  )
    return 'not_owned' as const;
  if (!here && !settings!.routes.some((r) => world.roomIds[refString(r.bottom)] === room_id))
    return 'not_present' as const;
  const roots: EntityId[] = [];
  for (const [id, holder] of Object.entries(world.state.containers)) {
    if (++steps.n > LIMITS.query_steps) return 'budget_exceeded' as const;
    if (holder === corpse) {
      if (world.entities[id]?.kind !== 'item') return 'precondition_failed' as const;
      roots.push(id as EntityId);
    }
  }
  roots.sort();
  return roots.length
    ? { body, corpse, room_id, here, roots, worn: identity.origin.worn ?? [] }
    : ('invalid_state' as const);
}

type Plan = Exclude<ReturnType<typeof recovery>, string>;

const tight = (why: string | undefined) => why === 'over_load' || why === 'too_heavy';

/** Where each thing that fits goes: what was worn back on by Wear's own rule, then the rest in hand. */
export function takenBack(
  world: World,
  actor: CharacterId,
  { body, corpse, roots, worn }: Plan,
  steps: Steps,
) {
  const moved = new Map<EntityId, EntityId>();
  const fits = filling(world, body, steps);
  const containers: Record<string, EntityId> = { ...world.state.containers };
  const after: World = { ...world, state: { ...world.state, containers } };
  const bare = statusAllows(world, body)('wear')
    ? worn.filter((id) => roots.includes(id) && statusAllows(world, id)('remove')) // row 28: no curse goes back on
    : [];
  // Again while something goes on: it may raise the limit for a thing that did not fit before it.
  for (let more = true; more;) {
    more = false;
    for (const id of bare) {
      if (moved.has(id)) continue;
      containers[id] = body;
      const slot = transfer(after, actor, 'wear', id);
      if (Array.isArray(slot)) containers[id] = slot[1];
      const why = Array.isArray(slot) ? fits(id, after, true) : 'over_load';
      if (!why) moved.set(id, containers[id]);
      else containers[id] = corpse;
      if (why && !tight(why)) return why;
      more ||= !why;
    }
  }
  for (const id of new Set([...worn.filter((w) => roots.includes(w)), ...roots])) {
    if (moved.has(id)) continue;
    const why = fits(id, after, false);
    if (!why) moved.set(id, body);
    else if (!tight(why)) return why;
  }
  return moved.size ? moved : ('over_load' as const);
}

export function recover(
  world: World,
  command: Command & { payload: Extract<Command['payload'], { type: 'recover_corpse' }> },
  mint: Mint,
  steps: Steps,
) {
  const p = command.payload;
  const plan = recovery(world, p.actor_id, p.corpse_id, steps);
  if (plan === 'budget_exceeded' || plan === 'precondition_failed')
    return { kind: 'fault' as const, code: plan };
  if (typeof plan === 'string') return rejected(plan);
  const { body, roots } = plan;
  if (!plan.here)
    return accepted<never>(
      world,
      'corpse_recovered',
      roots.map((id) => move(p.corpse_id, id, body)),
      [],
      roots.map((id) => ({
        key: 'item.recovered' as never,
        bindings: { item: world.entities[id].short },
      })),
    );
  const moved = takenBack(world, p.actor_id, plan, steps);
  if (moved === 'over_load') return rejected(moved);
  if (typeof moved === 'string') return { kind: 'fault' as const, code: moved };
  const ops = [...moved].map(([id, to]) => move(p.corpse_id, id, to));
  const line = moved.size === roots.length ? 'corpse.all_back' : 'corpse.some_left';
  return accepted(
    world,
    'corpse_recovered',
    [...settled(world, body, moved), ...ops],
    [...moved.keys()].map((item_id, i) =>
      event(world, command, mint, i + 1, { type: 'item_acquired', item_id, holder_id: body }),
    ),
    [engineLine(line, { actor: body })],
  );
}

const move = (source_id: EntityId, entity_id: EntityId, destination_id: EntityId): DeltaOp => ({
  op: 'entity.transfer',
  writer_group: 0,
  entity_id,
  source_id,
  destination_id,
});

/** As Wear settles (equipment/rule.ts): a derived maximum, before a thing put on moves it. */
const settled = (world: World, body: EntityId, moved: ReadonlyMap<EntityId, EntityId>) =>
  [...moved].some(([id, to]) => {
    const e = world.entities[id];
    return to !== body && e.kind === 'item' && e.affects;
  })
    ? settleMaxima(world)
    : [];

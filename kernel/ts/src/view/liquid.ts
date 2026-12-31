import {
  LIMITS,
  type AdvertisedAction,
  type CharacterId,
  type CommandPayload,
  type EntityId,
  type LiquidView,
} from '../contracts.gen.ts';
import { KernelError } from '../foundation/error.ts';
import { bodyOf, refString, type Steps, type World } from '../runtime/decision.ts';
import { refusal, type ActionSet, type Offered } from '../commands/actions.ts';
import { transition, vesselUsable } from '../mechanics/liquid/shared.ts';

export function liquidView(world: World, id: string): { liquid: LiquidView } | undefined {
  const e = world.entities[id],
    row = world.state.liquids?.[id];
  if (e?.kind !== 'item' || !e.vessel || !row) return;
  const kind = row.kind && world.cartridge.liquids![refString(row.kind)];
  return {
    liquid: {
      ...row,
      capacity: e.vessel.capacity,
      unit_label: e.vessel.unit_label,
      label: kind ? kind.name : ('liquid.empty' as never),
    },
  };
}

/** Past the limit the answers are not known: one refused offer, never a part of the pairs. */
export function liquidActions(
  world: World,
  actor: CharacterId,
  id: string,
  set: ActionSet,
  steps: Steps,
  cost: Steps, // this drawing's count of [source, vessel] pairs
): AdvertisedAction[] {
  if (!world.cartridge.lock.capabilities.liquid) return [];
  const body = bodyOf(world, actor);
  if (!body) return [];
  const source = world.details[id]?.liquid_source;
  if (!source && !eligible(world, body, id as EntityId, steps)) return [];
  const result: AdvertisedAction[] = [];
  const offers = (p: Extract<CommandPayload, { type: 'fill' | 'pour' }>, ids: EntityId[]) =>
    Object.values(set)
      .filter((a) => a.command === p.type)
      .map((a) => shown(world, p, ids, a, set, cost));
  for (const candidate of Object.keys(world.liquidSpecs)) {
    cost.n++;
    if (candidate === id || !eligible(world, body, candidate as EntityId, cost)) continue;
    const participants = { actor_id: actor, source_id: id as EntityId };
    const p = source
      ? { ...participants, type: 'fill' as const, vessel_id: candidate as EntityId }
      : { ...participants, type: 'pour' as const, receiver_id: candidate as EntityId };
    result.push(...offers(p, [id as EntityId, candidate as EntityId]));
  }
  if (cost.n <= LIMITS.query_steps) return result;
  return Object.values(set)
    .filter((a) => a.command === (source ? 'fill' : 'pour'))
    .map((a) => ({
      action_key: a.key,
      command: a.command,
      label: a.label,
      target: a.target,
      input: a.input,
      available: false,
      reason: { code: 'budget_exceeded' },
    }));
}

function shown(
  world: World,
  p: Extract<CommandPayload, { type: 'fill' | 'pour' }>,
  target_ids: EntityId[],
  a: Offered,
  set: ActionSet,
  steps: Steps,
): AdvertisedAction {
  const blocked = refusal(world, p, steps, a.key, set);
  const planned = blocked ?? transition(world, p, steps);
  const code = typeof planned === 'string' ? planned : undefined;
  if (code === 'containment_cycle' || code === 'precondition_failed') throw new KernelError(code);
  const offer = {
    action_key: a.key,
    command: a.command,
    label: a.label,
    target: a.target,
    input: a.input,
    target_ids,
  };
  return code ? { ...offer, available: false, reason: { code } } : { ...offer, available: true };
}

export function eligible(world: World, body: EntityId, id: EntityId, steps: Steps): boolean {
  const code = vesselUsable(world, body, id, steps);
  if (code === 'containment_cycle' || code === 'precondition_failed') throw new KernelError(code);
  return !code;
}

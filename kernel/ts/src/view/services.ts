import type {
  CharacterId,
  DefinitionRef,
  EntityId,
  Key,
  ServiceOffer,
  UnavailableReason,
} from '../contracts.gen.ts';
import { refusal, resolved } from '../commands/actions.ts';
import { KernelError } from '../foundation/error.ts';
import { refString, type World, type Steps } from '../runtime/decision.ts';
import { shelf } from '../mechanics/commerce/shared.ts';
import { closed } from '../mechanics/ending.ts';
import { availability } from '../mechanics/service/shared.ts';

/** A shopkeeper's shelf, barred as a whole while no `buy` or `sell` is in the viewer's action set. */
export function shop(world: World, actor: CharacterId, provider: EntityId) {
  const npc = world.entities[provider];
  if (npc?.kind !== 'npc' || !npc.shop || closed(world, actor)) return;
  const set = resolved(world, actor);
  const offered = (verb: string) => Object.values(set).some((a) => a.command === verb);
  return {
    shop: shelf(world, actor, provider, (p, steps) =>
      offered(p.type) ? undefined : refusal(world, p, steps, undefined, set),
    ),
  };
}

export function services(
  world: World,
  actor: CharacterId,
  provider: EntityId,
  steps: Steps,
): ServiceOffer[] | undefined {
  const npc = world.entities[provider];
  if (npc?.kind !== 'npc' || !npc.services) return;
  const set = resolved(world, actor);
  return npc.services.map((ref) => offer(world, actor, provider, ref, set, steps));
}

function offer(
  world: World,
  actor: CharacterId,
  provider: EntityId,
  ref: DefinitionRef,
  set: ReturnType<typeof resolved>,
  steps: Steps,
): ServiceOffer {
  const s = world.cartridge.services![refString(ref)],
    a = set[s.action];
  const result = availability(
    world,
    {
      type: 'use_service',
      actor_id: actor,
      provider_id: provider,
      service: ref,
      quoted_price: s.price,
    },
    steps,
    s.action,
  );
  assertResult(result);
  return {
    service: ref,
    label: s.name,
    price: s.price,
    benefit: s.benefit,
    action: {
      action_key: s.action,
      command: 'use_service' as Key,
      label: s.name,
      target: a?.target ?? { kind: 'entity', scopes: ['room_occupants'] },
      input: a?.input ?? ['service', 'quoted_price'],
      target_ids: [provider],
      ...('code' in result ? { available: false, reason: result } : { available: true }),
    },
  };
}

function assertResult(result: UnavailableReason | { ops: unknown }) {
  const code = 'code' in result ? result.code : undefined;
  if (code === 'budget_exceeded' || code === 'containment_cycle' || code === 'precondition_failed')
    throw new KernelError(code);
}

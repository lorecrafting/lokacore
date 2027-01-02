import type { AdvertisedAction, CharacterId, EntityId } from '../contracts.gen.ts';
import { refusalReason, type ActionSet } from '../commands/actions.ts';
import type { Steps, World } from '../runtime/decision.ts';
import { recovery, takenBack } from '../mechanics/containment/recovery.ts';
import { KernelError } from '../foundation/error.ts';

/** Take everything back, on the player's own body where it lies (the shrine's offer is GameView.corpse_recovery). */
export function corpseActions(
  world: World,
  actor: CharacterId,
  id: string,
  set: ActionSet,
  steps: Steps,
): AdvertisedAction[] {
  const offered = Object.values(set).filter((a) => a.command === 'recover_corpse');
  if (!offered.length || world.state.created?.[id]?.origin.kind !== 'death') return [];
  const plan = recovery(world, actor, id as EntityId, steps);
  const back = typeof plan === 'string' || !plan.here ? plan : takenBack(world, actor, plan, steps);
  if (back === 'budget_exceeded' || back === 'precondition_failed' || back === 'containment_cycle')
    throw new KernelError(back);
  if (typeof plan === 'string' || !plan.here) return [];
  const payload = { type: 'recover_corpse', actor_id: actor, corpse_id: id as EntityId } as const;
  return offered.map((a) => {
    const reason =
      refusalReason(world, payload, steps, a.key, set) ??
      (typeof back === 'string' ? { code: back } : undefined);
    return {
      action_key: a.key,
      command: a.command,
      label: a.label,
      target: a.target,
      input: a.input,
      target_ids: [id as EntityId],
      ...(reason ? { available: false, reason } : { available: true }),
    };
  });
}

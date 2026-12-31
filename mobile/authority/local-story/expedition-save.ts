import { same } from '../../../kernel/ts/src/foundation/compose.ts';
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import { definition } from '../../../kernel/ts/src/mechanics/expedition/shared.ts';
import { bodyOf, type World } from '../../../kernel/ts/src/runtime/decision.ts';

/** An expedition row is its character's attempt at its quest, not over while the attempt runs (a rule
 * may have failed it): the kernel faults on the route on any other. How it came about is not proved. */
export function expeditionSave(world: World) {
  for (const [id, row] of Object.entries(world.state.expeditions ?? {})) {
    const quest = world.state.quests?.[id];
    if (
      validate('ExpeditionAttempt', row).length ||
      id !== row.quest_instance_id ||
      !Object.values(world.cartridge.quests ?? {}).some((q) => q.expedition) ||
      row.actor_id !== world.character ||
      row.body_id !== bodyOf(world, world.character) ||
      !same(quest?.quest, definition(world).ref) ||
      (row.status === 'active' && !['active', 'failed'].includes(quest!.state))
    )
      throw new SyntaxError('malformed JSON: inconsistent expedition row');
  }
}

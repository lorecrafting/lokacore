// The escort row names its actor, its NPC, its quest and the choice that started it: the kernel faults
// at every move on any other.
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import { original, retired } from '../../../kernel/ts/src/mechanics/escort/shared.ts';
import { bodyOf, type World } from '../../../kernel/ts/src/runtime/decision.ts';

export function escortSave(world: World) {
  const entries = Object.entries(world.state.escorts ?? {});
  if (!entries.length) return;
  const [actor, escort] = entries[0]!;
  if (
    entries.length > 1 ||
    validate('EscortRelation', escort).length ||
    actor !== world.character ||
    escort.actor_id !== actor ||
    escort.body_id !== bodyOf(world, world.character) ||
    world.entities[escort.npc_id]?.kind !== 'npc' ||
    !world.rooms[world.state.containers[escort.npc_id]] ||
    (!retired(world, escort) && !original(world, escort))
  )
    throw new SyntaxError('malformed JSON: inconsistent escort');
}

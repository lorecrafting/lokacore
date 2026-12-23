// Eat and Bandage own World narration and bind only its own retained command/definition evidence.
import type { Command, DecisionResult } from '../../../kernel/ts/src/contracts.gen.ts';
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import { wording } from '../../../kernel/ts/src/mechanics/alternates.ts';
import type { World } from '../../../kernel/ts/src/runtime/decision.ts';
export function eatReceipt(
  world: World,
  command: Command,
  command_id: string,
  d: Extract<DecisionResult, { kind: 'accepted' }>,
): undefined {
  const p = command.payload;
  if (p.type !== 'consume') throw new Error('malformed JSON: invalid committed Eat');
  const item = world.entities[p.item_id];
  // mechanics.md Cooking binds only line 0, as the command words it; reactions may add later lines (session.ts keys each).
  if (
    validate('Command', command).length ||
    command.id !== command_id ||
    p.actor_id !== world.character ||
    d.outcome !== 'eaten' ||
    d.item_id !== p.item_id ||
    item?.kind !== 'item' ||
    !item.edible ||
    d.narration?.[0]?.key !== wording(world.cartridge, command.id, item.edible.narration)
  )
    throw new Error('malformed JSON: invalid committed Eat');
  return undefined;
}
/** As `eatReceipt`, for a bandage: one line, as no event of it lets a rule say more. */
export function bandageReceipt(
  world: World,
  command: Command,
  command_id: string,
  d: Extract<DecisionResult, { kind: 'accepted' }>,
): undefined {
  const p = command.payload;
  const item = p.type === 'bandage' ? world.entities[p.item_id] : undefined;
  if (
    p.type !== 'bandage' ||
    validate('Command', command).length ||
    command.id !== command_id ||
    d.outcome !== 'bandaged' ||
    d.item_id !== p.item_id ||
    d.effect_generation !== p.effect_generation ||
    item?.kind !== 'item' ||
    !item.bandage ||
    d.narration?.length !== 1 ||
    d.narration[0].key !== wording(world.cartridge, command.id, item.bandage.narration)
  )
    throw new Error('malformed JSON: invalid committed bandage');
  return undefined;
}

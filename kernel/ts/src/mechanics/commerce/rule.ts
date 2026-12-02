import type { CharacterId, EntityId, Shop } from '../../contracts.gen.ts';
import {
  accepted,
  event,
  rejected,
  type Rule,
  type Steps,
  type World,
} from '../../runtime/decision.ts';
import { actorLine, blank } from '../line.ts';
import { exchange, refusal } from './shared.ts';

export const decide: Rule<'commerce'> = (world, command, mint, steps = { n: 0 }) => {
  const p = command.payload;
  const result = exchange(
    world,
    p.actor_id,
    p.provider_id,
    p.item_id,
    p.type,
    p.quoted_price,
    steps,
  );
  if (typeof result === 'string')
    return result === 'budget_exceeded' ||
      result === 'containment_cycle' ||
      result === 'precondition_failed'
      ? { kind: 'fault', code: result }
      : rejected(refusal(result));
  const moved = {
    op: 'entity.transfer',
    writer_group: 0,
    entity_id: result.moved,
    source_id: result.source,
    destination_id: result.destination,
  } as const;
  const verb = p.type === 'buy' ? 'bought' : 'sold';
  return accepted(
    world,
    verb,
    [moved, ...result.paid.ops],
    [
      event(world, command, mint, 1, {
        type: 'item_acquired',
        item_id: result.moved,
        holder_id: result.destination,
      }),
    ],
    [told(world, p.actor_id, verb, result, steps)],
  );
};

// The shop's written line is the one line (narration-log brief); an unwritten `~` one falls back to
// the generic line with its actor, quiet and compacted (PM ruling, loka-hcnlh.116).
function told(
  world: World,
  actor: CharacterId,
  verb: 'bought' | 'sold',
  result: { moved: EntityId; shop: Shop },
  steps: Steps,
) {
  const own = result.shop[verb];
  return blank(world.cartridge.text[own] ?? '')
    ? actorLine(world, actor, `commerce.${verb}`, { item: result.moved }, steps)
    : { key: own };
}

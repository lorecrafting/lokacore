import { accepted, event, rejected, type Rule } from '../../runtime/decision.ts';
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
  return accepted(
    world,
    p.type === 'buy' ? 'bought' : 'sold',
    [moved, ...result.paid.ops],
    [
      event(world, command, mint, 1, {
        type: 'item_acquired',
        item_id: result.moved,
        holder_id: result.destination,
      }),
    ],
    // The shop's authored line is the one line (narration-log brief: no engine line beside it).
    [{ key: result.shop[p.type === 'buy' ? 'bought' : 'sold'] }],
  );
};

// The move a round uses (mechanics.md "Moves"): the first key lined up, admitted now as perform
// admits an action, its cost, cooldown and steps part of the round's own proposal. It draws nothing.
import type { Command, EncounterRow, EntityId } from '../../contracts.gen.ts';
import type { Mint, World } from '../../runtime/decision.ts';
import { admission, refusal } from '../../commands/actions.ts';
import { performed } from '../scripted_action/rule.ts';
import { moveOf } from '../scripted_action/shared.ts';
import { standing } from '../position/shared.ts';
import { barring } from '../status/bars.ts';
import { prefix } from './round_attack.ts';
import type { Round } from './round.ts';

/** Before the turns: run the row's first move on `foe` or the player, or tell its reason and charge nothing. */
export function useMove(
  world: World,
  { id }: Pick<Command, 'id'>,
  mint: Mint,
  row: EncounterRow,
  foe: EntityId,
  r: Round,
) {
  const action = row.queue?.[0];
  if (!action) return;
  const at = prefix(world, r.ops, r.due_time);
  const scripted = moveOf(at, action)!; // combat/saved.ts and perform admit only a move's key
  const target = scripted.target as Extract<typeof scripted.target, { kind: 'move' }>;
  const { character_id: actor_id, body_id } = row;
  const able = !target.strike || (standing(at, actor_id) && !barring(at, body_id)('attack'));
  const admitted =
    able &&
    !refusal(at, { type: 'perform', actor_id, action }, r.steps) &&
    admission(at, scripted, actor_id, body_id);
  const cause = { id, payload: { actor_id } };
  const on = target.at ? foe : body_id;
  const run =
    admitted && typeof admitted !== 'string'
      ? performed(at, cause, mint, scripted, on, body_id, admitted, r.steps)
      : undefined;
  if (!run || 'code' in run) {
    r.move = { events: [], lines: [{ key: scripted.reason! }], idle: false }; // the ordinary turn follows
    return;
  }
  r.ops.push(...run.ops);
  r.position = run.position;
  const strike = run.outcome === 'failure' ? undefined : target.strike;
  r.move = { events: run.events, lines: run.lines, strike, idle: !strike };
}

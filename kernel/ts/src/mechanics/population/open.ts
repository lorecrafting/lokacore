import type { DefinitionRef, DeltaOp } from '../../contracts.gen.ts';
import { key } from '../../foundation/compose.ts';
import type { Slots } from './settle.ts';

/**
 * A decision's ops so far. ops[from, cut) are the due jobs' of strictly earlier instants, whose
 * writer groups a later one joins (runtime/proposal_hours.ts joinEarlier); what the rest wrote is closed to a birth.
 */
export type Written = { ops: readonly DeltaOp[]; from: number; cut: number };
export const NONE: Written = { ops: [], from: 0, cut: 0 }; // mutate-skip: an empty list has no range
/**
 * The slots any birth may fill: within the target, no living member, its replacement due by `due`, and not
 * `written` by the root command or at this very instant: who dies then is replaced at a later occurrence (loka-kgd.229).
 */
export const open = (
  slots: Slots,
  plan: DefinitionRef,
  target: number,
  due: number,
  { ops, from, cut }: Written = NONE,
) =>
  slots.filter(
    ({ slot, row }) =>
      slot <= target &&
      (row.member_id === null || row.replacement_due !== null) &&
      (row.replacement_due === null || row.replacement_due <= due) &&
      !ops.some(
        (o, i) =>
          (i < from || i >= cut) &&
          o.op === 'population.slot' &&
          o.slot === slot &&
          key(o.plan) === key(plan),
      ),
  );

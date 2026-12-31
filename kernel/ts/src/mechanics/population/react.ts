// Toolbox row 37a (phased world events; docs/system/mechanics.md): a reaction's population.spawn
// births one bundle of the plan into its home, in the highest open slot up to cap (open.ts; one that an
// `earlier` step of the delivery took is written), through the plan job's own birth, in the
// delivery's writer group. No free slot: nothing. No RNG draw (chance
// and targets govern the plan's job only, which fills from slot 1). The member's own id is its
// occurrence id: the plan's wander tells it from the job's births and leaves it home (`held`).
import type { CommandId, DeltaOp, ReactionRule } from '../../contracts.gen.ts';
import { key } from '../../foundation/compose.ts';
import type { Mint, World } from '../../runtime/decision.ts';
import { open, type Written } from './open.ts';
import { birthSlot } from './settle.ts';

export type { Written };
import { slotRows } from './shared.ts';

export function spawn(
  world: World,
  step: Extract<ReactionRule['steps'][number], { op: 'population.spawn' }>,
  group: number,
  earlier: readonly DeltaOp[],
  mint: Mint,
  holders: Map<string, number>,
  written: Written = { ops: [], from: 0, cut: 0 },
): DeltaOp[] {
  const spec = world.populationSpecs[key(step.plan)];
  if (!spec) return [];
  const slots = slotRows(world, step.plan, spec.plan.cap).reverse();
  const taken = { ...written, ops: [...written.ops, ...earlier] };
  const [free] = open(slots, step.plan, spec.plan.cap, world.state.clock, taken);
  if (!free) return [];
  const job = { job: step.plan, due_time: world.state.clock };
  const member = mint(); // birth's first mint is the member's id
  let first = true;
  const own = () => (first ? ((first = false), member) : mint());
  const { ops } = birthSlot(world, member as CommandId, job, free.slot, free.row, own, false);
  // A later rule's plan move of the newborn joins this write (loka-kgd.159).
  holders.set(member, group);
  return ops.map((op) => ({ ...op, writer_group: group }));
}

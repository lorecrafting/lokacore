// The text an actor sees of a thing (21 §6), for every mechanic that names one.
import type { CharacterId, DescriptionVariant, EntityId, TextKey } from '../../contracts.gen.ts';
import type { Steps, World } from '../../runtime/decision.ts';
import { dark } from '../light/shared.ts';
import { holds } from '../policy.ts';

/**
 * The description `actor` sees of a room, detail or entity text (21 §6 DescriptionVariant;
 * room.schema.json): the first variant whose condition, read with `target` as the target,
 * holds, else the base description.
 */
export const describe = (
  world: World,
  actor: CharacterId,
  of: {
    readonly description: TextKey;
    readonly dark_description?: TextKey;
    readonly variants?: readonly DescriptionVariant[];
  },
  steps: Steps = { n: 0 },
  target?: EntityId,
): TextKey =>
  of.dark_description && dark(world, actor, steps)
    ? of.dark_description
    : (of.variants?.find((v) => holds(world, actor, v.when, { target, steps }))?.description ??
      of.description);

const VARIANTS = {
  short: 'name_variants',
  description: 'description_variants',
} as const;
/** An entity's `field` text as `actor` sees it: its variants (`name_variants` for `short`), the entity the target (toolbox row W6). */
export const describeEntity = (
  world: World,
  actor: CharacterId,
  id: EntityId,
  field: 'short' | 'description',
  steps: Steps = { n: 0 },
): TextKey => {
  const e = world.entities[id];
  const of = { description: e[field], variants: e[VARIANTS[field]] };
  return describe(world, actor, of, steps, id);
};

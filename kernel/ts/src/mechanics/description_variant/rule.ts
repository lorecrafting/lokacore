import { record } from '../knowledge/shared.ts';
import { dark } from '../light/shared.ts';
import { living } from '../death/shared.ts';
// description_variant@1 (capability_registry.json): look at the current place, or examine one
// of its inspectable details, an item or NPC in it, or an item the actor holds (21 §6, §8; 04
// §14, §18). Accepted Look records visible NPC observations under knowledge@1; the host shows the GameView or the thing, each
// described by describe(). A target_id is re-validated here, whatever resolved it: no detail or
// entity by that id is not_found, one elsewhere not_present.
import type {
  CharacterId,
  DefinitionRef,
  DescriptionVariant,
  EntityId,
  Policy,
  TextKey,
} from '../../contracts.gen.ts';
import {
  accepted,
  bodyOf,
  has,
  refString,
  rejected,
  values,
  type Rule,
  type Steps,
  type World,
} from '../../runtime/decision.ts';
import { holds } from '../policy.ts';

export const decide: Rule<'description_variant'> = (world, command, _mint, steps = { n: 0 }) => {
  const { actor_id, target_id } = command.payload;
  if (target_id === undefined)
    return accepted(world, 'looked', record(world, actor_id, false, steps), []);
  const body = bodyOf(world, actor_id);
  const detail = has(world.details, target_id);
  if (!living(world, target_id)) return rejected('not_found');
  if (!body || !(detail || has(world.entities, target_id))) return rejected('not_found');
  const here = world.state.containers[body];
  const at = detail ? world.details[target_id].room : world.state.containers[target_id];
  if (at !== here && at !== body) return rejected('not_present');
  return accepted(world, 'examined', record(world, actor_id, false, steps, target_id), []);
};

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

/** The rooms the author puts entity `e` in: where a fresh world has it first, then an NPC's schedule's. */
function placed(e: World['entities'][string]) {
  if (e.kind === 'item') return e.location.in === 'room' ? [e.location.room] : [];
  const cases = values(e.schedule_cases ?? {}).flat();
  return [e.room, ...values(e.daily_schedule ?? {}), ...cases.map((c) => c.room)];
}
/**
 * The line of its own entity `id` has in room `at`, as `actor` sees it (loka-a3juf): the first of its `room_line_variants` for
 * that room (one that names none: for every room its author puts it in) that holds; else its `room_line`, in the first of
 * those rooms. One with no condition of its own waits for its plain name: a cowering goblin does not sharpen a knife. None
 * elsewhere. A creature a spawn made has it wherever it roams; a thing made in play (a corpse, a harvest) has none.
 */
export function lineIn(world: World, actor: CharacterId, id: EntityId, at: EntityId, steps: Steps) {
  const e = world.entities[id];
  const made = !!world.state.created?.[id];
  if (made && e.kind === 'item') return {};
  const rooms = made ? [at] : placed(e).map((r) => world.roomIds[refString(r)]);
  const calm = describeEntity(world, actor, id, 'short', steps) === e.short;
  const lines: readonly { room?: DefinitionRef; when?: Policy; description: TextKey }[] =
    e.room_line_variants ?? [];
  const line = lines.find(
    (v) =>
      (v.room ? world.roomIds[refString(v.room)] === at : rooms.includes(at)) &&
      (v.when ? holds(world, actor, v.when, { target: id, steps }) : calm),
  );
  if (line) return { room_line: line.description };
  return calm && rooms[0] === at ? { room_line: e.room_line } : {};
}

/** Toolbox rows W15 and FD9: the player's displayed name (world.identity), its body the target;
 * undefined without world.identity. */
export const displayedName = (world: World, actor: CharacterId, steps: Steps = { n: 0 }) => {
  const id = world.cartridge.world?.identity;
  return (
    id &&
    describe(
      world,
      actor,
      { description: id.name, variants: id.name_variants },
      steps,
      bodyOf(world, actor),
    )
  );
};

// A newly added field's least value (the generic and panel cards' Add…): the schema's least value,
// or a seed where that value does not compile.

type Obj = Record<string, unknown>;

/**
 * The least value of a newly added field the schema allows, nothing invented: each text key `~`
 * (cartridge.md "Inline prose"), each `const`, `true`, each `minimum`, `minItems` copies; a
 * string, enum or key leaves the whole field undefined: the card only reveals it for the author.
 */
export function minimal(node: Obj, defs: Record<string, Obj>, seen: string[] = []): unknown {
  const ref = node.$ref as string | undefined;
  if (ref) {
    const name = ref.slice(ref.lastIndexOf('/') + 1);
    if (name === 'TextKey') return { prose: '~' };
    return seen.includes(name) ? undefined : minimal(defs[name], defs, [...seen, name]);
  }
  if ('const' in node) return node.const;
  for (const branch of (node.anyOf ?? node.oneOf ?? []) as Obj[]) {
    const v = minimal(branch, defs, seen);
    if (v !== undefined) return v;
  }
  if (node.type === 'boolean') return true;
  if (node.type === 'integer' || node.type === 'number') return node.minimum;
  if (node.type === 'array') {
    const n = (node.minItems as number) ?? 0;
    const item = n ? minimal(node.items as Obj, defs, seen) : undefined;
    return n && item === undefined ? undefined : Array.from({ length: n }, () => item);
  }
  if (node.type !== 'object' || node.allOf) return undefined; // allOf: a required set the author picks (a craft's consume or yield)
  const props = (node.properties ?? {}) as Record<string, Obj>;
  const pairs = ((node.required ?? []) as string[]).map((k) => [k, minimal(props[k], defs, seen)]);
  return pairs.some(([, v]) => v === undefined) ? undefined : Object.fromEntries(pairs);
}

// an object's required fields that have a least value, the rest the author's refusals (not a default:
// riddle, vessel, scavenge, exchange would write values the compiler refuses: editor_crud.test.ts)
function partly(node: Obj, defs: Record<string, Obj>): Obj {
  const ref = node.$ref as string;
  const obj = defs[ref.slice(ref.lastIndexOf('/') + 1)];
  const props = obj.properties as Record<string, Obj>;
  const pairs = (obj.required as string[]).map((k) => [k, minimal(props[k], defs)]);
  return Object.fromEntries(pairs.filter(([, v]) => v !== undefined));
}

// the one resource a shop can be paid in: conserved, gain 0 and no regen (commerce.ex funded?); else the author's
const paid = (resources: Record<string, Obj>) => {
  const keys = Object.keys(resources).filter(
    (k) => resources[k]?.gain === 0 && resources[k].regen == null, // null: Elixir's nil; a half-written entry is skipped
  );
  return keys.length === 1 ? { resource: keys[0] } : {};
};

// a field whose schema minimum does not compile starts at the sampler's value (resources.ex @defaults hp; BODY_BELOW_ZERO)
const t = () => ({ prose: '~' });
// a `~` per exit direction: every one out of an area room needs a key (population.ex:139, :149), others are let be
const away = () =>
  Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map((d) => [d, t()]));
// keyed by definition and field, as `awaits` is: an item's or a room's field of the same name is not an NPC's
type Seed = (
  doc: Obj,
  held: number,
  resources: Record<string, Obj>,
  node: Obj,
  defs: Record<string, Obj>,
) => unknown;
const SEEDS: Record<string, Seed> = {
  // a capacity under the items already inside is CAPACITY_EXCEEDED (entities.ex:250-253)
  'source.ItemDefinition.capacity': (_, held) => Math.max(1, held),
  // an extending NPC's partial shop starts empty, as before: the parent's fields stand
  'source.NpcDefinition.shop': (_, __, resources, node, defs) =>
    String(node.$ref).includes('partial.') ? {} : { ...partly(node, defs), ...paid(resources) },
  'source.NpcDefinition.hp': () => ({ minimum: 0, maximum: 20, start: 20, gain: 5 }),
  // a set has exactly one of lines or emotes (emotes.ex:52)
  ...Object.fromEntries(
    ['Npc', 'Item', 'Room'].map((k) => [
      `source.${k}Definition.ambient`,
      () => [{ every: 1, lines: [t()] }],
    ]),
  ),
  'source.PopulationPlan.pack': () => ({
    flight_below_percent: 1,
    flight_fare: 0,
    narration: { helper_joined: t(), enemy_fled: away(), primary_changed: t(), pack_withdrew: t() },
  }),
  'source.PopulationPlan.sight': () => ({ delay: 1, narration: away() }),
  // one rank per level: growth.length + 1 (skills.ex:107-108)
  'source.SkillDefinition.ranks': (doc) =>
    ((doc.growth ?? []) as unknown[]).concat([0]).map(() => ({ name: t() })),
};

/** The items the compiled story graph places in `ref` (an edge per item's `location.item`). */
export const held = (edges: { to: string; path: string }[] = [], ref?: string) =>
  edges.filter((e) => e.to === ref && e.path === '.location.item').length;

/** `doc` with field `f` of definition `def` at its least value; undefined when present or the author must choose it. */
export function added(
  doc: Obj,
  f: string,
  defs: Record<string, Obj>,
  def: string,
  held = 0, // the items the definition holds: a capacity's least value
  resources: Record<string, Obj> = {}, // resources.json's: a shop's resource
): Obj | undefined {
  if (Object.hasOwn(doc, f)) return undefined; // a stale menu never overwrites a present field
  const node = (defs[def]?.properties as Record<string, Obj> | undefined)?.[f]; // abstract fields only reveal
  const seed = SEEDS[`${def.replace(/^partial\./, '')}.${f}`];
  const value = node && (seed?.(doc, held, resources, node, defs) ?? minimal(node, defs));
  return value === undefined ? undefined : { ...doc, [f]: value };
}

// A newly added field's least value (Add… in Build's sheets): the schema's least value,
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
  const branches = ((node.anyOf ?? node.oneOf ?? []) as Obj[])
    .map((branch) => minimal(branch, defs, seen))
    .filter((v) => v !== undefined);
  // a new step says a line: the schema's first step grants experience, refused in a world with no levels
  if (branches.length) return branches.find((v) => (v as Obj).op === 'narrate') ?? branches[0];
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
// riddle, scavenge, exchange would write values the compiler refuses: editor_crud.test.ts)
function partly(node: Obj, defs: Record<string, Obj>): Obj {
  const ref = node.$ref as string;
  const obj = defs[ref.slice(ref.lastIndexOf('/') + 1)];
  const props = obj.properties as Record<string, Obj>;
  const pairs = (obj.required as string[]).map((k) => [k, minimal(props[k], defs)]);
  return Object.fromEntries(pairs.filter(([, v]) => v !== undefined));
}

/** The resources a shop can be paid in: conserved, gain 0 and no regen (commerce.ex funded?). */
export const paid = (resources: Record<string, Obj>) =>
  Object.keys(resources).filter(
    // null: Elixir's nil; a half-written entry, or an hp/ma/mv override with no start of its own, is skipped
    (k) => resources[k]?.gain === 0 && resources[k].regen == null && resources[k].start != null,
  );

// a field whose schema minimum does not compile starts at the sampler's value (resources.ex @defaults hp; BODY_BELOW_ZERO)
const t = () => ({ prose: '~' });
// a `~` per exit direction: every one out of an area room needs a key (population.ex:139, :149), others are let be
const away = () =>
  Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map((d) => [d, t()]));
// keyed by definition and field: an item's or a room's field of the same name is not an NPC's
/** The key of a kind the file may name that a new field `at` starts with (`usual`); none where the world has none. */
type First = (kind: string, at?: string) => string | undefined;
/** The player's own blow, a little better: a new weapon is worth holding in any world (mechanics.md, `player_attack`). */
function better({ on_positive_hit: _, ...fists }: Obj = {}): Obj {
  const n = (k: string) => (fists[k] as number | undefined) ?? 1;
  const chance = Math.max(75, n('chance'));
  return { ...fists, chance, damage_min: n('damage_min') + 1, damage_max: n('damage_max') + 3 };
}
type Seed = (
  doc: Obj,
  held: number,
  resources: Record<string, Obj>,
  node: Obj,
  defs: Record<string, Obj>,
  stock: string[],
  first: First,
  fists?: Obj,
) => unknown;
export const SEEDS: Record<string, Seed> = {
  // a capacity under the items already inside is CAPACITY_EXCEEDED (entities.ex:250-253)
  'source.ItemDefinition.capacity': (_, held) => Math.max(1, held),
  // a reference starts as what others of its kind name (`usual`), else the first the file may
  'source.ItemDefinition.weapon': (_, __, ___, ____, _____, ______, first, fists) =>
    first('skill', 'weapon') && { skill: first('skill', 'weapon'), attack: better(fists) },
  'source.ItemDefinition.bandage': (_, __, ___, ____, _____, ______, first) =>
    first('bleed') &&
    first('skill', 'bandage') && {
      ...{ effect: first('bleed', 'bandage'), skill: first('skill', 'bandage') },
      ...{ action: 'bandage', narration: t() }, // bleed.ex valid_item?
    },
  // it does good: it restores mv, where standing does too (food.ex effect?, restores?), else it gives a status that does no
  // harm, else it cures one that does
  'source.ItemDefinition.edible': (_, __, resources, ___, ____, _____, first) => {
    const regen = resources.mv?.regen as { by_position?: { standing?: number } } | null;
    const does = regen?.by_position?.standing
      ? { resource: 'mv', amount: 10 }
      : first('status', 'edible')
        ? { applies: [{ status: first('status', 'edible') }] }
        : first('status') && { cures: [first('status')] };
    return does && { label: t(), narration: t(), ...does };
  },
  'source.ItemDefinition.affects': (_, __, ___, ____, _____, ______, first) =>
    first('attribute') && [{ attribute: first('attribute'), modifier: 1 }],
  // empty: no kind goes with none of it (liquids.ex vessel)
  'source.ItemDefinition.vessel': () => ({
    ...{ capacity: 1, unit_label: t(), initial: { kind: null, quantity: 0 } },
  }),
  // an extending NPC's partial shop starts empty: the parent's fields stand (a parent with no shop: the caller's whole def);
  // the first item the NPC holds is its offer (commerce.ex stocked?), at the least price
  'source.NpcDefinition.shop': (_, __, resources, node, defs, stock) =>
    String(node.$ref).includes('partial.')
      ? {}
      : {
          ...partly(node, defs),
          ...(paid(resources).length === 1 && { resource: paid(resources)[0] }), // else the author's
          ...(stock.length && { offers: [{ item: stock[0], buy: 1, sell: 1 }] }),
        },
  // hits half the time and hurts little: a fight the player can feel and win
  'source.NpcDefinition.attack': () => ({ chance: 50, damage_min: 1, damage_max: 2 }),
  'source.NpcDefinition.hp': () => ({ minimum: 0, maximum: 20, start: 20, gain: 5 }),
  // a set has exactly one of lines or emotes (emotes.ex:52)
  ...Object.fromEntries(
    ['Npc', 'Item', 'Room'].map((k) => [
      `source.${k}Definition.ambient`,
      () => [{ every: 1, lines: [t()] }],
    ]),
  ),
  ...Object.fromEntries(
    ['Npc', 'Item', 'Room'].map((k) => [
      `source.${k}Definition.cues`,
      () => [{ sense: 'sound', text: t(), range: 1 }],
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

/** The keys of the items the compiled story graph places with NPC `ref` (an edge per item's `location.npc`). */
export const stock = (edges: { from: string; to: string; path: string }[] = [], ref?: string) =>
  edges
    .filter((e) => e.to === ref && e.path === '.location.npc')
    .map((e) => e.from.slice(e.from.lastIndexOf('/') + 1));

type Edge = { from: string; to: string; path: string };
/** Whether a status does harm: marked bad, or, unmarked, it frightens, stops the player acting or sensing, or lowers a number. */
const HARM = (s: Obj) => {
  const each = (f: string, k: string) => ((s[f] ?? []) as Obj[]).map((x) => x[k]);
  const numbers = [s.per_tick, ...each('ticks', 'per_tick'), ...each('modifies', 'modifier'), ...Object.values(s.resistances ?? {})]; // prettier-ignore
  const stops =
    s.fear || s.blocks || s.allows || /blind|deaf/.test(JSON.stringify(s.perception ?? ''));
  return s.kind ? s.kind === 'debuff' : !!stops || numbers.some((n) => (n as number) < 0);
};
/** Of `keys` of `kind`, what a new field `at` (`weapon`, `bandage`, `edible`) starts with: what most others' name there, else
 * for a weapon a skill an ancestry is born with, else the first. A food's never does harm: `statuses` by compiled ref. */
export function usual(
  kind: string,
  keys: string[],
  at = '',
  edges: Edge[] = [],
  statuses: Record<string, Obj> = {},
): string | undefined {
  const bad = new Set(Object.keys(statuses).filter((r) => HARM(statuses[r]!)).map(keyOf)); // prettier-ignore
  const may = at === 'edible' ? keys.filter((k) => !bad.has(k)) : keys;
  const most = (is: (e: Edge) => boolean) => {
    const named = edges.filter((e) => e.to.includes(`:${kind}/`) && is(e)).map((e) => keyOf(e.to));
    const times = (k: string) => named.filter((n) => n === k).length;
    return may.filter(times).sort((a, b) => times(b) - times(a))[0];
  };
  return (
    (at && most((e) => e.path.startsWith(`.${at}.`) && !e.path.startsWith('.edible.cures'))) ||
    (at === 'weapon' && most((e) => e.from === 'ancestries')) ||
    may[0]
  );
}
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);

/** An NPC whose shop names a resource starts holding it (commerce.ex funded?): at the resource's own start. */
export function funded(doc: Obj, resources: Record<string, Obj> = {}): Obj {
  const r = (doc.shop as Obj | undefined)?.resource as string | undefined;
  const starts = (doc.resource_starts ?? {}) as Obj;
  if (!r || starts[r] != null) return doc; // no shop resource, or a start the author wrote
  const start = resources[r]?.start;
  return start == null ? doc : { ...doc, resource_starts: { ...starts, [r]: start } };
}

/** A hostile NPC with an attack says a line as it attacks, any other none (standing.ex `bad?`): an unwritten one comes
 * with the two and goes with either. Words the author wrote are never dropped; one that extends another is left be. */
export function engaging(doc: Obj): Obj {
  const d = doc.disposition as Obj | undefined;
  if (!d || doc.extends !== undefined) return doc;
  const fights = !!d.hostile && !!doc.attack && !d.arrest && doc.unattackable !== true;
  if (fights) return d.engage == null ? { ...doc, disposition: { ...d, engage: t() } } : doc;
  const { attacks_on_arrival: onArrival, ...calm } = d; // one who never attacks does not on arrival either
  const { engage, ...rest } = calm;
  if ((engage as Obj | undefined)?.prose === '~') return { ...doc, disposition: rest };
  return onArrival ? { ...doc, disposition: calm } : doc;
}

/** `doc` with field `f` of definition `def` at its least value; undefined when present or the author must choose it. */
export function added(
  doc: Obj,
  f: string,
  defs: Record<string, Obj>,
  def: string,
  held = 0, // the items the definition holds: a capacity's least value
  resources: Record<string, Obj> = {}, // resources.json's: a shop's resource, a food's
  items: string[] = [], // the items the NPC holds (`stock`): a shop's offer
  first: First = () => undefined,
  fists?: Obj, // world.combat's player_attack: a weapon's
): Obj | undefined {
  if (Object.hasOwn(doc, f)) return undefined; // a stale menu never overwrites a present field
  const node = (defs[def]?.properties as Record<string, Obj> | undefined)?.[f]; // abstract fields only reveal
  const seed = SEEDS[`${def.replace(/^partial\./, '')}.${f}`];
  const value =
    node &&
    (seed ? seed(doc, held, resources, node, defs, items, first, fists) : minimal(node, defs));
  if (value === undefined) return undefined;
  return f === 'shop' ? funded({ ...doc, [f]: value }, resources) : { ...doc, [f]: value }; // only a new shop brings a start
}

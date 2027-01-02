// Derived carrying admission (docs/system/mechanics.md containment@1). The context lives
// only for this decision/list projection; custody and pinned item definitions remain authoritative.
import { LIMITS, type CharacterId, type EntityId } from '../../contracts.gen.ts';
import { liquidRowValid } from '../../foundation/compose_liquid.ts';
import { add, mul, saturate } from '../../foundation/int.ts';
import { reach } from '../lookups.ts';
import type { Steps, World } from '../../runtime/decision.ts';
import { actorOf, has, refString, values } from '../../runtime/decision.ts';
import { living } from '../death/shared.ts';
import { derived } from '../attribute/shared.ts';

type Failure =
  'too_heavy' | 'over_load' | 'budget_exceeded' | 'precondition_failed' | 'containment_cycle';
type Context = {
  world: World;
  body: EntityId;
  steps: Steps;
  children?: Map<string, string[]>;
  holders?: Set<string>;
  totals: Map<string, number>;
  owned: Map<string, boolean>;
};
const charge = (c: { steps: Steps }) => ++c.steps.n <= LIMITS.query_steps;

/** The items no one may be given: the marked ones, and those an active quest with a deadline is bound to. */
export function keepsakes(world: World, steps: Steps): EntityId[] | 'budget_exceeded' {
  const found: EntityId[] = [];
  for (const id in world.entities) {
    if (!Object.hasOwn(world.entities, id)) continue;
    if (!charge({ steps })) return 'budget_exceeded';
    const entity = world.entities[id];
    if (entity.kind === 'item' && entity.give_allowed === false) found.push(id as EntityId);
  }
  for (const q of Object.values(world.state.quests ?? {})) {
    if (
      !['active', 'objectives_complete'].includes(q.state) ||
      !world.cartridge.quests?.[refString(q.quest)]?.deadline
    )
      continue;
    for (const role of q.bindings ?? [])
      if (world.entities[role.entity_id]?.kind === 'item') found.push(role.entity_id);
  }
  return found;
}

/** Giving a container must not strand any protected item inside it with an NPC. */
export function giveRefused(
  world: World,
  item: EntityId,
  steps: Steps = { n: 0 }, // mutate-skip: one step of the limit
  kept = keepsakes(world, steps),
) {
  if (kept === 'budget_exceeded') return kept;
  const context = { world, body: item, steps, owned: new Map<string, boolean>() };
  for (const id of kept) {
    const contained = underBody(context, id);
    if (typeof contained === 'string') return contained;
    if (contained) return 'invalid_state' as const;
  }
}

// ponytail: scans every container per call; index contents by holder when worlds grow.
const held = (world: World, holder: string) =>
  values(world.state.containers).filter((c) => c === holder).length;

/** Give's recipient admission, shared by the rule and the GameView's Give pairs: a living NPC here with room. */
export function recipient(world: World, id: EntityId, here: EntityId) {
  if (!has(world.entities, id) || !living(world, id)) return 'not_found' as const;
  if (world.entities[id].kind !== 'npc') return 'invalid_target' as const;
  if (world.state.containers[id] !== here) return 'not_present' as const;
  if (held(world, id) >= (world.capacities[id] ?? Infinity)) return 'invalid_state' as const;
  return undefined;
}

/** The Take ceiling; the player's is moved by the derived carry_grams table (mechanics.md). */
function ceiling(world: World, body: EntityId) {
  const max = world.cartridge.world?.carry?.max_grams;
  const table = world.cartridge.world?.derived?.carry_grams;
  const actor = actorOf(world, body);
  if (!table || !actor || !Number.isSafeInteger(max) || max! < 0) return max;
  return Math.max(0, saturate(max! + derived(world, actor, table)));
}

// Over the ceiling: too_heavy when the added mass alone exceeds it, else over_load (pass-1 R3).
const over = (load: number, added: number, max: number): Failure | undefined =>
  add(load, added) <= max ? undefined : added > max ? 'too_heavy' : 'over_load';

export const load = (world: World, body: EntityId, steps: Steps) =>
  total({ world, body, steps, totals: new Map(), owned: new Map() }, body);

/** One shared predicate for voluntary Take, called after existing target/reach admission. */
export function carrying(world: World, body: EntityId, steps: Steps = { n: 0 }) {
  const setting = world.cartridge.world?.carry;
  if (setting === undefined) return (_item: EntityId): Failure | undefined => undefined;
  const max = ceiling(world, body);
  const context: Context = { world, body, steps, totals: new Map(), owned: new Map() };
  return (item: EntityId): Failure | undefined => {
    if (!Number.isSafeInteger(max) || max === undefined || max < 0) return 'precondition_failed';
    const custody = underBody(context, item);
    if (typeof custody === 'string') return custody;
    if (custody) return;
    const added = total(context, item);
    if (typeof added === 'string') return added;
    if (added === 0) return;
    const load = total(context, body);
    if (typeof load === 'string') return load;
    return over(load, added, max);
  };
}

/**
 * One admission after another as things go to `body`: each that fits adds its mass. `put on`, a thing counts
 * against the ceiling it leaves (`after`, its own affects in) even when it weighs nothing.
 */
export function filling(world: World, body: EntityId, steps: Steps) {
  const context: Context = { world, body, steps, totals: new Map(), owned: new Map() };
  let load = world.cartridge.world?.carry ? total(context, body) : 0;
  return (item: EntityId, after: World, on: boolean): Failure | undefined => {
    if (!world.cartridge.world?.carry) return;
    const max = ceiling(after, body);
    if (!Number.isSafeInteger(max) || max === undefined || max < 0) return 'precondition_failed';
    const added = total(context, item);
    if (typeof load === 'string') return load;
    if (typeof added === 'string') return added;
    const why = added || on ? over(load, added, max) : undefined;
    if (!why) load = add(load, added);
    return why;
  };
}

function underBody(
  c: Pick<Context, 'world' | 'body' | 'steps' | 'owned'>,
  id: string,
): boolean | Failure {
  const { world, body, owned } = c;
  const path = new Set<string>();
  let at = id;
  while (
    at !== body &&
    at !== world.consumed &&
    !Object.hasOwn(world.rooms, at) &&
    !owned.has(at)
  ) {
    if (path.has(at)) return 'containment_cycle';
    if (!charge(c)) return 'budget_exceeded';
    path.add(at);
    const parent = world.state.containers[at];
    if (parent === undefined) return 'precondition_failed';
    at = parent;
  }
  const yes = at === body || owned.get(at) === true;
  for (const child of path) owned.set(child, yes);
  return yes;
}

function index(c: Context): Failure | undefined {
  if (c.children) return;
  const rows = new Map<string, string[]>();
  for (const id in c.world.state.containers) {
    if (!Object.hasOwn(c.world.state.containers, id)) continue;
    if (!charge(c)) return 'budget_exceeded';
    const parent = c.world.state.containers[id];
    const held = rows.get(parent);
    if (held) held.push(id);
    else rows.set(parent, [id]);
  }
  c.children = rows;
}

function slotHolder(c: Context, id: string): boolean | Failure {
  if (!c.holders) {
    const holders = new Set<string>();
    for (const key in c.world.slots) {
      if (!Object.hasOwn(c.world.slots, key)) continue;
      if (!charge(c)) return 'budget_exceeded';
      holders.add(c.world.slots[key]);
    }
    c.holders = holders;
  }
  return c.holders.has(id);
}

function shell(c: Context, id: string): number | Failure {
  const entity = c.world.entities[id];
  if (entity?.kind === 'item') {
    const grams = entity.mass_grams;
    return !Number.isInteger(grams) || grams === undefined || grams < 0 || grams > 2147483647
      ? 'precondition_failed'
      : effective(c.world, id, grams);
  }
  if (entity || id === c.body || Object.hasOwn(c.world.rooms, id)) return 0;
  const holder = slotHolder(c, id);
  return typeof holder === 'string' ? holder : holder ? 0 : 'precondition_failed';
}

function total(c: Context, root: string): number | Failure {
  const { totals } = c;
  if (totals.has(root)) return totals.get(root)!;
  const failed = index(c);
  if (failed) return failed;
  const active = new Set<string>();
  const stack: { id: string; mass?: number }[] = [{ id: root }];
  while (stack.length) {
    const node = stack.pop()!;
    if (totals.has(node.id)) continue;
    if (node.mass !== undefined) {
      let sum = node.mass;
      for (const child of c.children!.get(node.id) ?? []) sum = add(sum, totals.get(child)!);
      totals.set(node.id, sum);
      active.delete(node.id);
      continue;
    }
    if (active.has(node.id)) return 'containment_cycle';
    if (!charge(c)) return 'budget_exceeded';
    const mass = shell(c, node.id);
    if (typeof mass === 'string') return mass;
    active.add(node.id);
    stack.push({ id: node.id, mass });
    for (const child of c.children!.get(node.id) ?? []) stack.push({ id: child });
  }
  return totals.get(root)!;
}

/** Carrying after one bounded conserved exchange; outgoing nested mass leaves with its item. */
export function carryingExchange(
  world: World,
  body: EntityId,
  outgoing: readonly EntityId[],
  incoming: readonly EntityId[],
  steps: Steps,
) {
  const setting = world.cartridge.world?.carry;
  if (!setting) return;
  const context: Context = { world, body, steps, totals: new Map(), owned: new Map() };
  let net = 0;
  for (const [items, sign] of [
    [outgoing, -1],
    [incoming, 1],
  ] as const)
    for (const item of items) {
      const mass = total(context, item);
      if (typeof mass === 'string') return mass;
      net = add(net, sign * mass);
    }
  if (net <= 0) return;
  const load = total(context, body);
  if (typeof load === 'string') return load;
  return over(load, net, ceiling(world, body)!);
}

/** Positive acquisition within existing custody (Fill), without a second stored load. */
export function carryingAdded(world: World, body: EntityId, grams: number, steps: Steps) {
  const max = ceiling(world, body);
  if (max === undefined) return;
  if (!Number.isSafeInteger(max) || max < 0) return 'precondition_failed' as const;
  const load = total({ world, body, steps, totals: new Map(), owned: new Map() }, body);
  if (typeof load === 'string') return load;
  return over(load, grams, max);
}

function effective(world: World, id: string, grams: number): number | Failure {
  const spec = world.liquidSpecs[id];
  if (!spec) return grams;
  const row = world.state.liquids?.[id];
  if (!liquidRowValid(row, spec)) return 'precondition_failed';
  if (!row!.kind) return grams;
  const density = world.cartridge.liquids?.[refString(row!.kind)]?.grams_per_unit;
  if (!Number.isInteger(density) || density === undefined || density <= 0)
    return 'precondition_failed';
  const mass = add(grams, mul(row!.quantity, density));
  return mass > 2147483647 ? 'precondition_failed' : mass;
}

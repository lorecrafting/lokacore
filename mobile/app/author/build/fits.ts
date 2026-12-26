// What a field that names a thing takes, beyond its kind, and what New writes there so the thing fits
// (docs/system/book-ui.md "Author mode"): the compiler refuses a fact of another shape.
import type { FactUsage } from '../../../../kernel/ts/play/fact_usage.ts';
import { nodeOf } from '../../../../kernel/ts/play/keys.ts';
import { choices, POOLS } from '../../../../kernel/ts/play/world_card.ts';
import type { At, Obj, Step } from './formwrite.ts';
import { held, known } from './known.ts';
import { stem } from './refs.ts';
import { fresh, takes } from './factrow.ts';
import { pays, refKey, world } from './given.ts';

/** The definition the field at `path` of `at`'s file is in, and where in it: an area's file holds many. */
export const inside = ({ entry = 0, kind, file }: At, path: Step[], doc: unknown) =>
  entry
    ? {
        path: path.slice(entry),
        doc: path.slice(0, entry).reduce<unknown>((d, s) => (d as Obj | undefined)?.[s], doc),
        file: `${kind}/${path[1]}.json`,
      }
    : { path, doc, file };
type Fact = { type: 'bool' | 'int'; scope: 'player' | 'instance'; each?: true };
const flag: Fact = { type: 'bool', scope: 'player' };
const each: Fact = { ...flag, each: true }; // one for each person
const count: Fact = { type: 'int', scope: 'player' };
/** The fact each field takes, as its schema's description says it. */
const FACTS: Record<string, Fact> = {
  account: count,
  contribution: count,
  credit: flag,
  death_credit: flag,
  discovered: flag,
  entitlement: flag,
  faction: count,
  fight: each,
  identified: flag,
  learned: flag,
  member: each,
  riding: each,
  stay: each,
  stolen: { ...each, scope: 'instance' },
  survived_fact: flag,
  trust_fact: count,
};
/** The field a path ends in; for a kill's fact, the setting that is a list of them. */
const ending = (path: Step[]) => {
  const names = path.filter((s) => typeof s === 'string');
  return names.at(-1) === 'fact' && names.at(-2) === 'death_credit' ? 'death_credit' : names.at(-1);
};
const wanted = (path: Step[]) => {
  const name = ending(path);
  return typeof name === 'string' && Object.hasOwn(FACTS, name) ? FACTS[name] : undefined;
};
/** Whether the field at `path` says who a kill was of, or where. */
export const killing = (path: Step[], kind: string) =>
  path.includes('death_credit') && kind !== 'fact';
const step = (o: Obj, s: Step) => (o?.[s] ?? {}) as Obj;
/** The condition or step whose fact the field at `path` of `doc` names. */
const opOf = (path: Step[], doc: unknown) => {
  const op = path.at(-1) === 'fact' && path.slice(0, -1).reduce<Obj>(step, doc as Obj)?.op;
  return typeof op === 'string' ? op : undefined;
};
/** Whether the field at `path` names what refills a light. */
const refills = (path: Step[]) => path.slice(-2).join('.') === 'fuel.supply';
/** Who the field at `path` pays, always in a pool they have: a lesson its teacher (skills.ex `lesson`), a price the
 * one who takes it (transports.ex, services.ex). */
const payee = (path: Step[], doc?: Obj) =>
  path.includes('lesson_payment')
    ? refKey(doc?.npc)
    : path.join() === 'currency'
      ? refKey(doc?.recipient ?? doc?.provider)
      : undefined;
/** The people who can be fought. */
export const foes = () => Object.entries(world().npcs ?? {}).flatMap(([k, p]) => (p.attack ? [k] : [])); // prettier-ignore
/** Who a kill's row may name, and where: a person who can be fought, in the room they are written in. */
function killed(kind: string, keys: string[], row: Obj) {
  const homes = (all: string[]) => all.map((k) => refKey(world().npcs?.[k]?.room));
  if (kind === 'room')
    return keys.filter((k) => homes(row.npc ? [refKey(row.npc)!] : foes()).includes(k));
  const all = foes();
  return keys.filter((k) => all.includes(k) && (!row.room || homes([k])[0] === refKey(row.room)));
}
/** The person whose file `file` is. */
const holder = (file: string) => file.slice(file.lastIndexOf('/') + 1, -'.json'.length);
/** The items of `keys` that the person of `file` holds: the only ones their death drops (death.ex drop_table). */
function carried(keys: string[], file: string) {
  const { items = {} } = world();
  return keys.filter((k) => !items[k] || refKey(items[k].location?.npc) === holder(file));
}
/** `keys` of `kind` that the field at `path` takes, in the file `doc`. */
export function fitting(
  path: Step[],
  kind: string,
  all: string[],
  facts: FactUsage[] = [],
  doc?: unknown,
  file = '',
) {
  // a list names a thing once, but a way goes through a room as often as it likes
  const list: unknown = path.slice(0, -1).reduce<any>((v, s) => v?.[s], doc);
  const others = Array.isArray(list) && kind !== 'room' ? list.filter((_, i) => i !== path.at(-1)) : []; // prettier-ignore
  const keys = all.filter((k) => !others.some((o) => refKey(o) === k));
  if (killing(path, kind))
    return killed(kind, keys, path.slice(0, -1).reduce<Obj>(step, doc as Obj));
  const paid = payee(path, doc as Obj);
  if (paid) return keys.filter((k) => (kind === 'npc' ? k === paid : pays(paid).includes(k)));
  if (kind === 'item' && refills(path)) {
    const { items = {} } = world();
    const { unit } = (doc as { fuel: Obj }).fuel; // one not in the last build: the compiler says
    return keys.filter((k) => !items[k] || (items[k].fuel?.kind === 'supply' && items[k].fuel.unit === unit)); // prettier-ignore
  }
  if (kind === 'item' && path.includes('drops')) return carried(keys, file);
  const want = kind === 'fact' ? wanted(path) : undefined;
  const op = kind === 'fact' && !want ? opOf(path, doc) : undefined;
  if (op) {
    const f = (k: string) => facts.find((o) => o.key === k);
    return keys.filter((k) => !f(k) || takes(op, f(k)!, path.includes('daily_schedule')));
  }
  if (!want) return keys;
  const fits = (f?: FactUsage) =>
    !f || // not in the last build: the compiler says
    (f.value_type.type === want.type &&
      f.scopes.join() === want.scope &&
      !!f.per_subject === !!want.each);
  return keys.filter((k) => fits(facts.find((f) => f.key === k)));
}
/** The fields a new thing of `kind` is given for the field at `path` to take it. */
export function fitted(
  path: Step[],
  kind: string,
  doc?: unknown,
  file = '',
): Record<string, unknown> {
  const op = kind === 'fact' ? opOf(path, doc) : undefined;
  if (op) return fresh(op, path.includes('daily_schedule'));
  const want = kind === 'fact' ? wanted(path) : undefined;
  if (want)
    return {
      scopes: [want.scope],
      ...(want.type === 'int' && {
        value_type: { type: 'int', default: 0, minimum: 0, maximum: 100 },
      }),
      ...(want.each && { per_subject: true }),
    };
  // A pattern holds nothing itself: what it drops starts in a room, until a person is made from it.
  if (kind === 'item' && path.includes('drops') && (doc as Obj)?.abstract !== true)
    return { location: { in: 'npc', npc: holder(file) } };
  if (refills(path)) {
    const { unit, capacity } = (doc as { fuel: Obj }).fuel;
    return { fuel: { kind: 'supply', unit, capacity, initial: capacity } }; // one filling of it
  }
  const body = path.filter((s) => typeof s === 'string').at(-1);
  // a body holds what the dead carried, and weighs nothing (content/starters/world.ex)
  return body === 'npc_corpse' || body === 'player_corpse' || body === 'corpse'
    ? { location: { in: 'template' }, mass_grams: 0, container: true }
    : {};
}

/** Whether `path` of a `kind` is the pool food or a drink restores: the engine lets it be Movement alone,
 * and only one that comes back by itself (food.ex `restores?`). */
const fed = (kind: string | undefined, path: Step[]) =>
  path.at(-1) === 'resource' && (kind === 'liquids' || path[0] === 'edible');
type Pools = { resources?: { mv?: { regen?: { by_position?: { standing?: number } } } } };
type Read = (file: string) => unknown;
const feeds = (read: Read) =>
  ((read('resources.json') as Pools)?.resources?.mv?.regen?.by_position?.standing ?? 0) > 0 ? ['mv'] : []; // prettier-ignore
/** The pools a field at `path` may name, of the world's `keys`. */
export const pooled = (
  read: Read,
  of: string | undefined,
  path: Step[],
  kind: string,
  keys: string[],
) =>
  fed(of, path)
    ? { kind, keys: feeds(read), only: true }
    : path.join() === 'currency' // a new pool is nobody's yet, so nobody can be paid in it
      ? { kind, keys, only: true }
      : { kind, keys: kind === 'resource' ? [...new Set([...POOLS, ...keys])] : keys };
/** A liquid's fields greyed in a world with no such pool. */
export const dry = (kind: string, read: Read) =>
  kind === 'liquids' && !feeds(read).length
    ? ['resource', 'amount'].map((field) => ({ field, caps: [], needs: true }))
    : [];

export type Aimed = { command?: string; target?: { kind?: string }; on?: { event?: string } };
/** The sort of an action (one a command runs has its own fields, any other is known by its target), or of a rule (its event). */
export const sort = (a?: Aimed) => (a?.command ? 'command' : (a?.target?.kind ?? a?.on?.event));
/** What `at`'s thing, saying `doc`, may extend: the others of its kind, those that are only patterns among them (extends.ex),
 * and for a spell, an action or a rule one of the same sort, as the two targets or events become one. */
export const patterns = (at: At, doc?: Aimed) => {
  const mine = stem(at.file);
  const its = (known.story as Record<string, Record<string, Aimed>> | undefined)?.[at.kind!];
  const aim = (['actions', 'reactions'].includes(at.kind!) && sort(doc)) || undefined;
  const other = (k: string) => (aim && (sort(its?.[k]) ?? aim)) !== aim;
  const keys = held().flatMap((t) => (t.dir === at.kind ? [t.key] : []));
  return [...keys, ...choices(nodeOf(at.kind!), known.nodes)].filter(
    (k) => k !== mine && !other(k),
  );
};

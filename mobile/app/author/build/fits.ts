// What a field that names a thing takes, beyond its kind, and what New writes there so the thing fits
// (docs/system/book-ui.md "Author mode"): the compiler refuses a fact of another shape.
import type { FactUsage } from '../../../../kernel/ts/play/fact_usage.ts';
import type { Obj, Step } from './formwrite.ts';
import { given, pays } from './given.ts';

const refKey = (of: unknown) =>
  typeof of === 'string' ? of : (of as { key?: string } | undefined)?.key;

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
const inside = (o: Obj, s: Step) => (o?.[s] ?? {}) as Obj;
type People = Record<string, { attack?: unknown; room?: unknown }>;
/** Who a kill's row may name, and where: a person who can be fought, in the room they are written in. */
function killed(kind: string, keys: string[], row: Obj) {
  const people = (given?.canon?.() as { npcs?: People } | undefined)?.npcs ?? {};
  const foes = Object.keys(people).filter((k) => people[k]!.attack);
  const homes = (all: string[]) => all.map((k) => refKey(people[k]!.room));
  if (kind === 'room')
    return keys.filter((k) => homes(row.npc ? [String(row.npc)] : foes).includes(k));
  return keys.filter((k) => foes.includes(k) && (!row.room || homes([k])[0] === row.room));
}
/** `keys` of `kind` that the field at `path` takes, in the file `doc`. */
export function fitting(
  path: Step[],
  kind: string,
  keys: string[],
  facts: FactUsage[] = [],
  doc?: unknown,
) {
  if (killing(path, kind))
    return killed(kind, keys, path.slice(0, -1).reduce<Obj>(inside, doc as Obj));
  // a lesson pays its teacher, in a pool they have (skills.ex `lesson`)
  if (path.includes('lesson_payment')) {
    const { npc } = doc as Obj;
    return keys.filter((k) => (kind === 'npc' ? k === refKey(npc) : pays(refKey(npc)).includes(k)));
  }
  const want = kind === 'fact' ? wanted(path) : undefined;
  if (!want) return keys;
  const fits = (f?: FactUsage) =>
    !f || // not in the last build: the compiler says
    (f.value_type.type === want.type &&
      f.scopes.join() === want.scope &&
      !!f.per_subject === !!want.each);
  return keys.filter((k) => fits(facts.find((f) => f.key === k)));
}
/** The fields a new thing of `kind` is given for the field at `path` to take it. */
export function fitted(path: Step[], kind: string): Record<string, unknown> {
  const want = kind === 'fact' ? wanted(path) : undefined;
  if (want)
    return {
      scopes: [want.scope],
      ...(want.type === 'int' && {
        value_type: { type: 'int', default: 0, minimum: 0, maximum: 100 },
      }),
      ...(want.each && { per_subject: true }),
    };
  const body = path.filter((s) => typeof s === 'string').at(-1);
  // a body holds what the dead carried, and weighs nothing (content/starters/world.ex)
  return body === 'npc_corpse' || body === 'player_corpse' || body === 'corpse'
    ? { location: { in: 'template' }, mass_grams: 0, container: true }
    : {};
}

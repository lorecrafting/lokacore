// What a field that names a thing takes, beyond its kind, and what New writes there so the thing fits
// (docs/system/book-ui.md "Author mode"): the compiler refuses a fact of another shape.
import type { FactUsage } from '../../../../kernel/ts/play/fact_usage.ts';
import type { Step } from './formwrite.ts';

type Fact = { type: 'bool' | 'int'; scope: 'player' | 'instance'; each?: true };
const flag: Fact = { type: 'bool', scope: 'player' };
const each: Fact = { ...flag, each: true }; // one for each person
const count: Fact = { type: 'int', scope: 'player' };
/** The fact each field takes, as its schema's description says it. */
const FACTS: Record<string, Fact> = {
  account: count,
  contribution: count,
  credit: flag,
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
const wanted = (path: Step[]) => {
  const name = path.filter((s) => typeof s === 'string').at(-1);
  return typeof name === 'string' && Object.hasOwn(FACTS, name) ? FACTS[name] : undefined;
};
/** `keys` of `kind` that the field at `path` takes. */
export function fitting(path: Step[], kind: string, keys: string[], facts: FactUsage[] = []) {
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

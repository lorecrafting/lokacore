// A condition or step that names a fact, kept to what that fact takes (docs/system/book-ui.md "Author mode"): the
// compiler refuses a number's test on a yes-or-no fact, and one kept for each person with nobody named.
import type { FactUsage } from '../../../../kernel/ts/play/fact_usage.ts';
import type { Obj } from './formwrite.ts';
import { given, refKey } from './given.ts';
import { SAYS } from './numbers.ts';

const NUMBER = ['fact_at_least', 'fact.adjust', 'repair', 'time_since', 'fact.stamp'];
const CLOCK = ['time_since', 'fact.stamp']; // it keeps the time: from 0, and with no most (delayed.ex `clock`)
const FLAG = ['build', 'entitlement']; // the player's own yes or no
const READ = ['fact_compare', 'fact_at_least', 'time_since'];
const PAIRED = [...READ.slice(0, 2), 'fact.assign', 'fact.adjust']; // those that take `with`
export const ABOUT = ['npc', 'item', 'subject', 'with'];

/** The people who are always in the world, not made as it runs. */
const people = () => {
  const all = (given?.canon?.() as { npcs?: Record<string, Obj> } | undefined)?.npcs ?? {};
  return Object.keys(all).filter((k) => !all[k]!.spawn_template);
};
const SETS = ['fact.assign', 'fact.adjust', 'fact.stamp'];
type Dream = { rest?: Obj; assign?: Obj[] };
type Kept = {
  facts?: Record<string, { meaning?: string }>;
  scenes?: Record<string, { control?: string; on?: Dream; on_end?: Dream }>;
  world?: { theft?: Obj };
};
/** What the compiler says a rule's `once` and `cooldown`, and a talk's `once`, become (reaction_once.ex, dialogue_once.ex). */
const KEEPS = /^(Whether this reaction has already fired once \(once\)|The logical time this reaction last fired \(cooldown\)|Whether the player has taken choice \S+ of dialogue \S+ \(once\))\.$/; // prettier-ignore
/** The facts of the last build that only the engine sets (position.ex RESERVED_FACT): those `/story` leaves out of its
 * `facts` (reach.ts `factUsage`), a theft's, a dream's, and those a rule's `once` and `cooldown` become (reaction_once.ex). */
function engines(facts?: FactUsage[]) {
  const { facts: all = {}, scenes = {}, world } = (given?.canon?.() ?? {}) as Kept;
  const dreams = Object.values(scenes).filter((s) => s.control === 'presentation_only');
  const sets = dreams.flatMap((s) => [s.on?.rest?.credit, ...(s.on_end?.assign ?? []).map((a) => a.fact)]); // prettier-ignore
  return [
    ...Object.keys(all).filter((ref) => KEEPS.test(all[ref]!.meaning ?? '') || (facts && !facts.some((f) => f.key === refKey(ref)))), // prettier-ignore
    ...[world?.theft?.stolen, ...sets].filter(Boolean),
  ].map(refKey);
}
/** Those of `keys` that `op` may name: a step sets none of the engine's own. With no `facts` yet, only those told apart by what they are. */
export const settable = (op: string, keys: string[], facts?: FactUsage[]) => {
  const own = SETS.includes(op) ? engines(facts) : [];
  return keys.filter((k) => !own.includes(k));
};
/** Whether condition, event or step `op` takes fact `f`; `daily`: in a day's plan, which no one player has. */
export function takes(op: string, f: FactUsage, daily = false) {
  const { type, minimum, maximum } = f.value_type;
  if (daily && f.scopes.includes('player')) return false;
  if (NUMBER.includes(op) && type !== 'int') return false;
  if (CLOCK.includes(op) && (maximum !== undefined || (minimum ?? 0) > 0)) return false;
  if (FLAG.includes(op)) return type === 'bool' && f.scopes.join() === 'player' && !f.per_subject;
  if (f.npc_pair) return PAIRED.includes(op) && people().length > 1;
  return !f.per_subject || !READ.includes(op) || people().length > 0;
}
/** What New fact makes for `op` to take it: a yes or no, or a number. */
export const fresh = (op: string, daily = false): Obj => ({
  scopes: [daily ? 'instance' : 'player'],
  ...(NUMBER.includes(op) && { value_type: { type: 'int', default: 0, minimum: 0 } }),
});
/** The value `f` is first tested or set to, for one of another type: yes, its start, or its first word. */
const first = ({ type, default: start, values }: FactUsage['value_type']) =>
  type === 'bool' ? true : (start ?? values?.[0]);
export const fitsType = (
  { type, values, minimum, maximum }: FactUsage['value_type'],
  v: unknown,
) =>
  type === 'bool'
    ? typeof v === 'boolean'
    : type === 'int'
      ? Number.isInteger(v) &&
        (v as number) >= (minimum ?? -Infinity) &&
        (v as number) <= (maximum ?? Infinity)
      : (values?.includes(v as string) ?? typeof v === 'string');

/** Why a line that tests or sets fact `f` does not take `v`; none when it does. */
export function refusedValue(f: FactUsage | undefined, v: unknown) {
  if (!f || fitsType(f.value_type, v)) return undefined;
  const { type, minimum: min, maximum: max } = f.value_type;
  if (type !== 'int') return 'This fact does not take that.';
  if (!Number.isInteger(v)) return SAYS.type!('integer');
  return (v as number) < (min ?? -Infinity) ? SAYS.minimum!(min) : SAYS.maximum!(max);
}
/** Line `v` with what its fact `f` needs: a value of its type, and who it is about when it is kept for each person. */
export function suited(v: Obj, f: FactUsage | undefined): Obj {
  const op = String(v.op);
  if (!f || v.op === undefined) return v;
  const next = { ...v };
  for (const k of ['equals', 'value'])
    if (Object.hasOwn(next, k) && !fitsType(f.value_type, next[k])) next[k] = first(f.value_type);
  if (!f.per_subject) for (const k of ABOUT) delete next[k];
  if (!f.npc_pair) delete next.with;
  else {
    delete next.item;
    const lives = (k: unknown) => people().includes(String(k));
    if (next.subject === undefined && !lives(next.npc)) next.npc = people()[0];
    if (!lives(next.with) || next.with === next.npc)
      next.with = people().find((k) => k !== next.npc);
  }
  if (f.per_subject && READ.includes(op) && !ABOUT.some((k) => k in next)) next.npc = people()[0];
  return next;
}
/** Whether line `v` must keep `k`, who its fact `f` is read of: the last one named, or the other of a pair. */
export const keeps = (v: Obj, k: string, f: FactUsage | undefined) =>
  !!f?.per_subject &&
  ((k === 'with' && !!f.npc_pair) ||
    (READ.includes(String(v.op)) &&
      k !== 'with' &&
      !ABOUT.some((o) => o !== k && o !== 'with' && o in v)));
/** The hours a new line's night runs between, by this world's day. */
export function night() {
  const c = given?.canon?.() as { calendar?: { hours_per_day?: number } } | undefined;
  const day = c?.calendar?.hours_per_day ?? 24;
  return { from: Math.floor((day * 3) / 4), to: Math.floor(day / 4) };
}

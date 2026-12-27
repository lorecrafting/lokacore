// The sentence (docs/system/book-ui.md, The sentence): a condition, an event or a step in, the pieces
// of its sentence out, and what a gesture makes of a condition. Pure: Build draws the pieces
// (mobile/app/author/build/sentence.tsx) and says names, never keys. The words are say_words.ts's.
import { pickKind, plain } from './card.ts';
import type { Step } from './edit_model.ts';
import { has, IF, ONE_OF, SAID, THEN, WHEN, WORD } from './say_words.ts';

export type Obj = Record<string, unknown>;
/** A run of words; with `field`, that field's (a press changes it), with `verb`, the branch's own. */
export type Piece = { text: string; field?: string; verb?: true };
/** A definition's written name, or undefined for one that has none. */
export type Names = (kind: string, key: string) => string | undefined;

/** The fields of `v` a write of `field` takes away. */
export const ousted = (v: Obj, field: string) => {
  const sets = ONE_OF[tagOf(v)] ?? [];
  const mine = sets.find((s) => s.includes(field));
  return mine ? sets.filter((s) => s !== mine).flatMap((s) => s.filter((f) => has(v, f))) : [];
};

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** How many times, as it is said. */
export const often = (n: unknown) =>
  ({ 1: 'once', 2: 'twice' })[String(n)] ?? `${String(n ?? '…')} times`;
type Lengths = { hour: number; day: number };
let lengths = (): Lengths => ({ hour: 3600, day: 86400 });
/** `of`: how long the hour and the day of the world being said are, now. */
export const sayBy = (of: () => Lengths) => void (lengths = of);
/** Game seconds in the largest unit that divides them, by the world's own hour and day. */
export function span(s: number) {
  const { hour, day } = lengths();
  const units = [[day, 'day'], [hour, 'hour'], [60, 'minute']] as const; // prettier-ignore
  const [by, unit] = units.find(([n]) => s && s % n === 0) ?? [1, 'second'];
  return count(s / by, unit);
}

/** `value` of `field` of a `tag` branch, in words. */
export function worded(
  tag: string,
  field: string,
  value: unknown,
  names: Names,
  v: Obj = {},
): string {
  const said = (SAID[`${tag}.${field}`] ?? SAID[field])?.[String(value)];
  if (said) return said;
  if (field === 'co_present') return has(v, 'tag') ? 'everything here' : 'everyone here';
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    if (['from', 'to'].includes(field)) return `${value}:00`;
    if (['duration', 'seconds'].includes(field) || tag === 'time_since') return span(value);
    if (tag === 'visited_count') return often(value);
    if (field === 'at_least_percent') return `${value}%`;
    if (field === 'level') return `level ${value}`;
    return String(['amount', 'by'].includes(field) ? Math.abs(value) : value); // `add` and `subtract` say its sign
  }
  if (field === 'escrow' && plain(value)) {
    const items = (value.items as unknown[] | undefined) ?? [];
    return `${value.quantity} ${items.map((i) => worded('', 'item', i, names)).join(' or ')}`;
  }
  const key = String((plain(value) ? value.key : value) ?? '…');
  if (field === 'custom') return `“${key.replaceAll('_', ' ')}”`; // the author's own name for it
  const free = WORD.includes(field) || (field === 'kind' && tag === 'damage');
  return (free ? undefined : names(pickKind([field]), key)) ?? key.replaceAll('_', ' ');
}

export const tagOf = (v: Obj) => String(v.op ?? v.event);
/** The pattern of `v`'s branch; undefined for one this file does not know. */
function patternOf(v: Obj, not: boolean) {
  const t = tagOf(v);
  const table = has(v, 'event') && !has(v, 'op') ? WHEN : Object.hasOwn(IF, t) ? undefined : THEN;
  const p = table ? table[t] : IF[t]![not ? 1 : 0];
  return typeof p === 'function' ? p(v) : p;
}

const TOKEN = /\[([^\]]*)\]|\{(\w+)(?:\|([^}]*))?\}|[^[\]{}]+/g;
function read(pattern: string, v: Obj, names: Names): Piece[] {
  return [...pattern.matchAll(TOKEN)].flatMap(([whole, chunk, field, open]): Piece[] => {
    if (chunk !== undefined)
      return [...chunk.matchAll(/\{(\w+)/g)].every(([, f]) => has(v, f!))
        ? read(chunk, v, names)
        : [];
    if (!field) return [{ text: whole }];
    return [
      { text: has(v, field) ? worded(tagOf(v), field, v[field], names, v) : (open ?? '…'), field },
    ];
  });
}
/** What stands where a pattern or a behaviour asks for a value, `{"param": …}`, by its name; `holder` is whoever has the
 * behaviour (docs/system/cartridge.md). Undefined for any other value. */
export const asked = (v: unknown) => {
  const param = plain(v) ? v.param : undefined;
  if (typeof param !== 'string') return undefined;
  return param === 'holder' ? 'the holder' : `the given ${param.replaceAll('_', ' ')}`;
};
/** One condition, event or step as the pieces of its sentence, its first words the verb's; `not` turns a
 * condition round. A branch with no pattern reads as its own tag; a whole part asked for, or a string that says
 * one, as `asked` does. */
export function say(v: Obj | string, names: Names, not = false): Piece[] {
  const given = typeof v === 'string' ? v : asked(v);
  if (typeof v === 'string' || given !== undefined)
    return [{ text: `${not ? 'not ' : ''}${given}`, verb: true }];
  const pieces = read(patternOf(v, not) ?? tagOf(v), v, names);
  const verb = pieces.findIndex((p) => !p.field);
  return pieces.map((p, i) => (i === verb ? { ...p, verb: true } : p));
}
/** Pieces as one string: a pick's name, a list's line. */
export const told = (pieces: Piece[]) => pieces.map((p) => p.text).join('');
/** Event `on` as the name of the rule that waits for it: `When the bell changes`; an hour is no `when`. */
export const ruleSaid = (on: Obj, names: Names) =>
  on.event === 'clock_hour' ? 'Every hour' : `When ${told(say(on, names))}`;

/** One line of a condition: a leaf's sentence or a group's head. `path` is what `Remove` takes away (the `not`
 * around it too), `at` the leaf or group itself. */
export type Line = {
  path: Step[];
  at: Step[];
  depth: number;
  not: boolean;
  joint?: 'and' | 'or';
  pieces?: Piece[];
  group?: 'all' | 'any';
};
const part = (v: unknown): v is Obj => plain(v) || typeof v === 'string';
/** A group whose whole list is asked for (`asked`), as words: one line, as nothing in it is this file's to change. */
export const askedList = (v: Obj) => {
  const group = v.op === 'all' || v.op === 'any';
  const given = group && (typeof v.items === 'string' ? v.items : asked(v.items)); // words: said already
  return given ? `${v.op === 'all' ? 'all' : 'one'} of ${given}` : undefined;
};
/** Whether a line joined by `op` goes in group `v`'s own list. */
const takes = (v: Obj, op: 'all' | 'any') => v.op === op && !askedList(v);
const items = (v: Obj) => (Array.isArray(v.items) ? v.items : []) as Obj[];
/** A condition's lines, a group's head before its own; a plain `all` at the root has no head. */
export function lines(root: unknown, names: Names): Line[] {
  const walk = (node: Obj, path: Step[], depth: number, joint?: 'and' | 'or'): Line[] => {
    let [v, at, not] = [node, path, false];
    while (v.op === 'not' && part(v.item)) [v, at, not] = [v.item, [...at, 'item'], !not];
    const line = { path, at, depth, not, ...(joint && { joint }) };
    if (v.op !== 'all' && v.op !== 'any') return [{ ...line, pieces: say(v, names, not) }];
    const list = askedList(v);
    if (list) return [{ ...line, pieces: say(list, names, not) }];
    const bare = !path.length && v.op === 'all' && !not;
    const kids = items(v).flatMap((k, i) =>
      walk(
        k,
        [...at, 'items', i],
        bare ? depth : depth + 1,
        i ? (v.op === 'all' ? 'and' : 'or') : undefined,
      ),
    );
    return bare ? kids : [{ ...line, group: v.op }, ...kids];
  };
  const whole = typeof root === 'string' || asked(root) || (plain(root) && root.op !== undefined);
  return whole ? walk(root as Obj, [], 0) : [];
}

const at = (root: Obj, path: Step[]) => path.reduce((v: any, s) => v[s], root) as Obj;
/** `root` with the node at `path` replaced. */
export function replaced(root: Obj, path: Step[], next: Obj): Obj {
  if (!path.length) return next;
  const out = structuredClone(root);
  at(out, path.slice(0, -1))[path.at(-1)!] = next;
  return out;
}
export const ALWAYS: Obj = { op: 'all', items: [] };
/** `root` without the line at `path`: a group left with one line is that line, one left with none goes too. */
export function without(root: Obj, path: Step[]): Obj {
  if (!path.length) return ALWAYS;
  if (path.at(-1) === 'item') return without(root, path.slice(0, -1)); // a `not` with nothing in it
  const group = path.slice(0, -2);
  const left = items(at(root, group)).filter((_, i) => i !== path.at(-1));
  if (!left.length) return without(root, group);
  return replaced(root, group, left.length === 1 ? left[0]! : { ...at(root, group), items: left });
}
/** `root` with `leaf` joined to the node at `path` by `op`. */
export function joined(root: unknown, op: 'all' | 'any', leaf: Obj, path: Step[] = []): Obj {
  if (!plain(root) || !lines(root, () => undefined).length) return leaf;
  const node = at(root, path);
  const next = takes(node, op)
    ? { ...node, items: [...items(node), leaf] }
    : { op, items: [node, leaf] };
  return replaced(root, path, next);
}
/** Where `joined` puts the line it adds. */
export function joinedAt(root: unknown, op: 'all' | 'any', path: Step[] = []): Step[] {
  if (!plain(root) || !lines(root, () => undefined).length) return [];
  const node = at(root, path);
  return [...path, 'items', takes(node, op) ? items(node).length : 1];
}
/** `root` with the line at `path` turned round: its `not` taken off, or put on. */
export function turned(root: Obj, path: Step[]): Obj {
  const node = at(root, path);
  return replaced(root, path, node.op === 'not' ? (node.item as Obj) : { op: 'not', item: node });
}

export { GROUPS, ONE_OF, OPEN } from './say_words.ts';

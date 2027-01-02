// What a value still lacks against its source schema (schemas/source): Build holds a half-made thing until it
// lacks nothing (held.ts), and says beside a typed number why it does not take it (form.tsx). The compiler
// (lib/loka) stays the judge of what a definition means: this reads the shape alone.
import type { Defs } from '../../../../kernel/ts/play/generic.ts';
import { asked } from '../../../../kernel/ts/play/say.ts';
import type { Ops, Step } from './formwrite.ts';

type Obj = Record<string, unknown>;
/** `need` is what the value at `path` is short of: `missing`, `few` (a list or map with too little in it), or the
 * keyword it breaks, with that keyword's `limit`. */
export type Lack = { path: Step[]; need: string; limit?: unknown };

const map = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const TYPES: Record<string, (v: unknown) => boolean> = {
  object: map,
  array: Array.isArray,
  string: (v) => typeof v === 'string',
  integer: Number.isInteger,
  number: (v) => typeof v === 'number' && Number.isFinite(v),
  boolean: (v) => typeof v === 'boolean',
  null: (v) => v === null,
};
const size = (v: unknown) => (typeof v === 'string' ? [...v].length : NaN);
const count = (v: unknown) => (Array.isArray(v) ? v.length : NaN);
const keys = (v: unknown) => (map(v) ? Object.keys(v).length : NaN);
/** Each limit: whether `v` breaks it (a value of another type never does), and what it is then short of. */
const LIMITS: Record<string, [(v: any, n: any) => boolean, string?]> = {
  const: [(v, n) => !same(v, n)],
  enum: [(v, n) => !n.some((x: unknown) => same(x, v))],
  type: [(v, n) => ![n].flat().some((t: string) => TYPES[t]!(v))],
  minimum: [(v, n) => v < n],
  maximum: [(v, n) => v > n],
  exclusiveMinimum: [(v, n) => v <= n],
  pattern: [(v, n) => typeof v === 'string' && !new RegExp(n, 'u').test(v)],
  minLength: [(v, n) => size(v) < n],
  maxLength: [(v, n) => size(v) > n],
  minItems: [(v, n) => count(v) < n, 'few'],
  maxItems: [(v, n) => count(v) > n],
  minProperties: [(v, n) => keys(v) < n, 'few'],
  maxProperties: [(v, n) => keys(v) > n],
  uniqueItems: [(v, n) => n && Array.isArray(v) && new Set(v.map((x) => JSON.stringify(x))).size < v.length], // prettier-ignore
};

/** The maps the compiler wants an entry in and the schema does not say so (lib/loka/content ancestries.ex, derived.ex, status.ex). */
const SOME = ['ancestries', 'per_slot', 'perception'];
/** Of a table of bands, the starts the compiler refuses (resources.ex `ordered?`): one said twice, and none at 0. */
const unordered = (v: unknown, path: Step[]): Lack[] => {
  const cuts = (Array.isArray(v) ? v : []).map((b) => (b as Obj)?.at_percent);
  const twice = cuts.findIndex((c, i) => cuts.indexOf(c) < i);
  const off = twice >= 0 ? twice : cuts.length && !cuts.includes(0) ? cuts.length - 1 : -1;
  return off < 0 ? [] : [{ path: [...path, off, 'at_percent'], need: 'order' }];
};

/** Everything `v` lacks to be what `node` describes; none when it is whole. */
export function lacks(
  node: Obj | boolean | undefined,
  v: unknown,
  defs: Defs,
  path: Step[] = [],
): Lack[] {
  // what a behaviour asks its holders for is whole: the compile puts a value there, and judges it (params.ex)
  if (node === undefined || node === true || asked(v)) return [];
  if (node === false) return [{ path, need: 'unknown' }];
  const n = node as Record<string, any>;
  const at = (s: Obj | boolean | undefined, x = v, p = path) => lacks(s, x, defs, p);
  const out: Lack[] = n.$ref ? at(defs[n.$ref.slice(n.$ref.lastIndexOf('/') + 1)]) : [];
  for (const [k, [broken, need]] of Object.entries(LIMITS))
    if (Object.hasOwn(n, k) && broken(v, n[k])) out.push({ path, need: need ?? k, limit: n[k] });
  for (const s of n.allOf ?? []) out.push(...at(s));
  for (const any of [n.anyOf, n.oneOf]) if (any) out.push(...nearest(any.map((s: Obj) => at(s)), path)); // prettier-ignore
  if (n.not && !at(n.not).length) out.push({ path, need: 'not' });
  if (n.if) out.push(...at(at(n.if).length ? n.else : n.then));
  if (Array.isArray(v) && n.items) v.forEach((x, i) => out.push(...at(n.items, x, [...path, i])));
  if (path.at(-1) === 'bands') out.push(...unordered(v, path));
  if (!map(v)) return out;
  if (SOME.includes(String(path.at(-1))) && !Object.keys(v).length) out.push({ path, need: 'few' });
  const wants = [n.required ?? [], ...Object.entries(n.dependentRequired ?? {}).filter(([k]) => Object.hasOwn(v, k)).map(([, w]) => w)].flat() as string[]; // prettier-ignore
  for (const k of wants)
    if (!Object.hasOwn(v, k)) out.push({ path: [...path, k], need: 'missing' });
  for (const [k, x] of Object.entries(v)) {
    const own = Object.hasOwn(n.properties ?? {}, k);
    out.push(...at(own ? n.properties[k] : n.additionalProperties, x, [...path, k]));
    if (n.propertyNames && at(n.propertyNames, k).length)
      out.push({ path: [...path, k], need: 'name' });
  }
  return out;
}
/** Of the branches of an `anyOf`, what the one the author is making lacks: the one whose tags match, else the least. */
function nearest(all: Lack[][], path: Step[]) {
  const far = (l: Lack[]) =>
    l.reduce((sum, x) => sum + (['const', 'type', 'unknown', 'enum'].includes(x.need) && x.path.length <= path.length + 1 ? 100 : 1), 0); // prettier-ignore
  return all.reduce((a, b) => (far(b) < far(a) ? b : a));
}

/** `o` with the words of each condition it removes (a lock's `get` and `get_reason`), which do not compile alone. */
export const worded = (after: unknown, o: Ops) =>
  o.flatMap((x) => {
    const path = [...x.path.slice(0, -1), `${String(x.path.at(-1)).replace(/_when$/, '')}_reason`];
    const there = path.reduce((d, k) => (d as Obj)?.[k], after as unknown);
    return x.delete && there !== undefined ? [x, { path, delete: true as const }] : [x];
  });

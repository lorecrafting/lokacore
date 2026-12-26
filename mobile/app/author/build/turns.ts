// The writes one gesture in Build makes (docs/system/book-ui.md "Author mode"): the field's own, and with it the
// modules cartridge.json must turn on for the compiler to take it, and the words of a file that holds no {prose}.
import { declares, declaring, turnOn } from '../../../../kernel/ts/play/allowed.ts';
import type { At, Obj, Ops, Step, Write } from './formwrite.ts';

export type Source = { doc: unknown; was: string | null };
type Cart = { doc: Parameters<typeof turnOn>[2]; was: string };
/** What World settings' own fields need: their compiler checks in lib/loka/content (combat.ex, death.ex, water.ex, derived.ex …). */
const SETTINGS: Record<string, string> = {
  alternates: 'alternates',
  ancestries: 'attribute',
  calendar: 'calendar',
  speech: 'speech',
  time_policy: 'schedule',
  'world.construction': 'construction',
  'world.derived': 'attribute',
  'world.gear_budget': 'attribute',
  'world.levelling': 'attribute',
};
/** The modules writing `v` at `path` of a `kind` file needs and `cart` lacks, as cartridge.json's ops. */
function modules(kind: string, doc: Obj, cart: Cart['doc'], path: Step[], v: unknown): Ops {
  const [a, b, c] = path.map(String);
  const inside = v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v) : [];
  if (kind === 'cartridge') {
    if (path.length === 1 && a === 'world')
      return inside.flatMap(([k, x]) => modules(kind, doc, cart, ['world', k], x));
    const need = SETTINGS[a === 'world' ? `world.${b}` : a!]?.split(' ') ?? [];
    const has = cart.requires?.capabilities ?? {};
    return declaring(need.filter((k) => !Object.hasOwn(has, k))) ?? [];
  }
  if (kind !== 'areas') return (turnOn(kind, a!, cart, doc) as Ops | undefined) ?? [];
  if (c === undefined) return []; // a whole definition of an area's file, which `/new` writes
  return (turnOn(a!, c, cart, ((doc[a!] as Obj)?.[b!] ?? {}) as Obj) as Ops | undefined) ?? [];
}

/** The key a root file says `path`'s words by, as New spawn names them (`combat.player_hit`): one `text` has no words for,
 * where a list's place is in it. */
function keyAt(path: Step[], text: Obj) {
  const key = path.filter((s) => s !== 'world' && s !== 'narration').join('.');
  if (!path.some((s) => typeof s === 'number')) return key;
  let n = 1;
  while (Object.hasOwn(text, n > 1 ? `${key}.${n}` : key)) n++;
  return n > 1 ? `${key}.${n}` : key;
}
/** `v` with each {prose} in it a text key, its words put in `text`: a root file is read as it stands (content/prose.ex). */
function keyed(v: unknown, path: Step[], text: Obj, said: Ops): unknown {
  if (Array.isArray(v)) return v.map((x, i) => keyed(x, [...path, i], text, said));
  if (!v || typeof v !== 'object') return v;
  const words = (v as Obj).prose;
  if (typeof words === 'string') {
    const key = keyAt(path, text);
    if (!Object.hasOwn(text, key)) said.push({ path: [key], value: words });
    return key;
  }
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, keyed(x, [...path, k], text, said)])); // prettier-ignore
}

/** Every write of `o` to `at`'s file, whose document is `doc`: one a file, cartridge.json's first. */
export function turns(at: At, doc: unknown, o: Ops, cart: Cart | undefined, text: Source): Write[] {
  const kind = at.kind!;
  const said: Ops = [];
  const root = !at.file.includes('/') && at.file !== 'text.json';
  const own: Ops = root ? o.map((x) => ('delete' in x ? x : { ...x, value: keyed(x.value, x.path as Step[], text.doc as Obj, said) })) : o; // prettier-ignore
  const on: Ops = [];
  if (cart) {
    const sets = own.filter((x) => !('delete' in x));
    on.push(...sets.flatMap((x) => modules(kind, (doc ?? {}) as Obj, cart.doc, x.path as Step[], x.value))); // prettier-ignore
    on.push(...declares(sets, cart).flatMap(([, , ops]) => ops as Ops));
  }
  const once = on.filter((x, i) => on.findIndex((y) => y.path.join() === x.path.join()) === i);
  const same = at.file === 'cartridge.json';
  return [
    ...(said.length ? [['text.json', text.was, said] as unknown as Write] : []),
    ...(once.length && !same ? [['cartridge.json', cart!.was, once] as Write] : []),
    [at.file, at.was, same ? [...once, ...own] : own],
  ];
}

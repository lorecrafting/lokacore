// The writes one gesture in Build makes (docs/system/book-ui.md "Author mode"): the field's own, and with it the
// modules cartridge.json must turn on for the compiler to take it, and the words of a file that holds no {prose}.
import { declares, declaring, turnOn } from '../../../../kernel/ts/play/allowed.ts';
import { change } from '../../../../kernel/ts/play/edit_model.ts';
import type { Defs } from '../../../../kernel/ts/play/generic.ts';
import { cast } from './cast.ts';
import type { At, Obj, Ops, Step, Write } from './formwrite.ts';
import { fared, refKey } from './given.ts';

export type Source = { doc: unknown; was: string | null };
type Cart = { doc: Parameters<typeof turnOn>[2]; was: string };
/** What World settings' own fields need: their compiler checks in lib/loka/content (combat.ex, death.ex, water.ex, derived.ex …). */
const SETTINGS: Record<string, string> = {
  alternates: 'alternates',
  ancestries: 'attribute',
  calendar: 'calendar',
  speech: 'speech',
  time_policy: 'schedule',
  'world.bands': 'resource',
  'world.carry': 'containment',
  'world.construction': 'construction',
  'world.derived': 'attribute',
  'world.gear_budget': 'attribute',
  'world.levelling': 'attribute',
  'world.water': 'water skill resource schedule death containment movement position',
};
/** The fields writing `v` at `path` sets, as the module table names them: its first, and one in a row of it (`choices.once`). */
function named(path: Step[], v: unknown): string[] {
  const [a, , c] = path;
  const rows = path.length > 2 ? [{ [c!]: v }] : path.length === 2 ? [v] : [v].flat();
  const inside = rows.flatMap((r) => (r && typeof r === 'object' ? Object.keys(r) : []));
  return [String(a), ...inside.map((f) => `${a}.${f}`)];
}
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
  if (kind === 'behaviours' && c === undefined)
    return inside.flatMap(([k, x]) => modules(kind, doc, cart, [...path, k], x)); // a whole rule: each field it has
  const area = kind === 'areas' || kind === 'behaviours'; // whose path begins with the kind and the key of the definition
  if (area && c === undefined) return []; // a whole definition of an area's file, which `/new` writes
  const own = area ? (((doc[a!] as Obj)?.[b!] ?? {}) as Obj) : doc;
  return named(area ? path.slice(2) : path, v).flatMap(
    (f) => (turnOn(area ? a! : kind, f, cart, own) as Ops | undefined) ?? [],
  );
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
    // words written over others are written; `~` leaves those that stand
    if (!Object.hasOwn(text, key) || (words !== '~' && text[key] !== words))
      said.push({ path: [key], value: words });
    return key;
  }
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, keyed(x, [...path, k], text, said)])); // prettier-ignore
}

/** The tables of bands `o` touches, each from its highest start down as the compiler reads them, with the words of a new
 * row's level put in `text` (resources.ex `table`: `band.<key>`). */
function banded(doc: unknown, o: Ops, text: Obj, said: Ops): Ops {
  const tables = new Map<string, Step[]>();
  const find = (v: unknown, path: Step[]): void => {
    if (path.includes('bands')) return void tables.set(path.slice(0, path.indexOf('bands') + 1).join('.'), path.slice(0, path.indexOf('bands') + 1)); // prettier-ignore
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) find(x, [...path, k]);
  };
  for (const x of o) if (!('delete' in x)) find(x.value, x.path as Step[]);
  if (!tables.size) return [];
  const after = structuredClone(doc);
  change(after, o);
  return [...tables.values()].map((path) => {
    const rows = path.reduce<any>((d, s) => d[s], after) as { at_percent: number; key: string }[];
    for (const { key } of rows)
      if (!Object.hasOwn(text, `band.${key}`)) said.push({ path: [`band.${key}`], value: '~' });
    return { path, value: rows.toSorted((a, z) => z.at_percent - a.at_percent) };
  });
}

/** What the kernel wants said beside a fact of one person toward another (docs/system/mechanics.md "Declaration"):
 * it is one for each person, and the world's. */
const paired = (o: Ops): Ops =>
  o
    .filter((x) => x.path.at(-1) === 'npc_pair' && x.value === true)
    .flatMap(({ path }) => [
      { path: [...path.slice(0, -1), 'per_subject'], value: true },
      { path: [...path.slice(0, -1), 'scopes'], value: ['instance'] },
    ]);

/** A status says one pool of its own, or a list of them, never both (status.ex `pools`): the list takes in the one. */
const pooled = (doc: Obj | undefined, o: Ops): Ops =>
  o.some((x) => x.path.join() === 'ticks') && doc?.resource !== undefined
    ? [
        ...o.map((x) => 'delete' in x || x.path.join() !== 'ticks' ? x : { ...x, value: [{ resource: doc.resource, per_tick: doc.per_tick ?? 1 }, ...[x.value].flat()] }), // prettier-ignore
        ...['resource', 'per_tick'].filter((k) => k in doc).map((k) => ({ path: [k], delete: true as const })), // prettier-ignore
      ]
    : o;

/** Whether an event is told of a room: only such a rule can be one for every room of a zone (zones.ex). */
export const roomy = (event: unknown, defs: Defs) =>
  (defs['source.ReactionRule'] as any)?.properties.on.anyOf.some(
    (b: any) => b.properties?.event?.const === event && b.properties.room,
  );
/** A rule for every room of a zone given another event: it names no room of its own, and an event told of none ends the zone. */
function zoned(doc: Obj, o: Ops, defs: Defs): Ops {
  const on = o.find((x) => x.path.join() === 'on');
  if (doc.zone === undefined || !on || 'delete' in on) return o;
  const { room: _, ...rest } = on.value as Obj;
  return roomy(rest.event, defs)
    ? o.map((x) => (x === on ? { ...on, value: rest } : x))
    : [...o, { path: ['zone'], delete: true }];
}

/** An offer priced by how many are left: its item and its price are the first of that part's two lists, which are as
 * long as each other (commerce.ex `stock_shape`). `o`, written to the page's `doc`, with what else keeps them so. */
export function leading(doc: unknown, o: Ops): Ops {
  const path = o[0]!.path as Step[];
  const n = path.findIndex((s, i) => s === 'offers' && path[i - 1] === 'shop');
  if (n < 0 || path.length < n + 3) return o;
  const after = structuredClone(doc);
  try {
    change(after, o);
  } catch {
    return o; // the server says
  }
  const own = path.slice(0, n + 2);
  const offer = own.reduce<any>((d, s) => d[s], after);
  if (!offer?.stock) return o;
  const { items = [], buy = [] } = offer.stock as { items?: unknown[]; buy?: unknown[] };
  const [of, list] = path.slice(n + 2);
  const size = Math.max(1, items.length, list === 'buy' ? buy.length : 0); // a price removed takes no item with it
  /** `all` that long, `more` in each place it lacks. */
  const fit = (all: unknown[], first: unknown, more: unknown) =>
    Array.from({ length: size }, (_, i) => (i ? (all[i] ?? more) : first));
  const first = (all: unknown[], f: string) => (of === 'stock' && all.length ? all[0] : offer[f]);
  const [item, price] = [first(items, 'item'), first(buy, 'buy')];
  const now = [
    [['item'], offer.item, item],
    [['buy'], offer.buy, price],
    [['stock', 'items'], items, fit(items, item, '')],
    [['stock', 'buy'], buy, fit(buy, price, buy.at(-1) ?? price)],
  ] as const;
  const wrong = now.filter(([, was, is]) => JSON.stringify(was) !== JSON.stringify(is));
  return [...o, ...wrong.map(([f, , value]) => ({ path: [...own, ...f], value }))];
}

/** `o` on definition `doc` of a `kind`, with what else its file must then say. */
const beside = (kind: string, doc: Obj | undefined, o: Ops, defs: Defs): Ops =>
  kind === 'statuses' ? pooled(doc, o) : kind === 'reactions' ? zoned(doc ?? {}, o, defs) : kind === 'behaviours' ? bundled(doc ?? {}, o, defs) : kind === 'dialogues' ? cast(doc, o) : o; // prettier-ignore
/** The same for an area's file, each of whose definitions stands under its kind and key. */
function bundled(doc: Obj, o: Ops, defs: Defs): Ops {
  const own = Map.groupBy(o, (x) => (x.path.length > 2 ? x.path.slice(0, 2).join('/') : ''));
  return [...own].flatMap(([its, ops]) => {
    if (!its) return ops; // a whole definition
    const [kind, key] = ops[0]!.path as [string, string];
    const inner = ops.map((x) => ({ ...x, path: x.path.slice(2) }));
    return beside(kind, (doc[kind] as Record<string, Obj>)?.[key], inner, defs).map((x) => ({ ...x, path: [kind, key, ...x.path] })); // prettier-ignore
  });
}

type Way = { file: string; doc: unknown; was: string };
/** The writes of `o` to transport `doc`, paying the same person in the same money both ways (transports.ex `paired?`):
 * one it moves to who is not paid in its money brings a pool of theirs, and `back`'s file, its way back, says both too. */
export function fares(doc: Obj, o: Ops, back: (key: string) => Way | undefined) {
  const set = (k: string, of = o) => of.find((x) => x.path.join() === k)?.value ?? doc[k];
  const own = [...o];
  const [now, theirs] = [refKey(set('currency')), fared(set('recipient'))];
  if (now && theirs.length && !theirs.includes(now) && o.some((x) => x.path.join() === 'recipient'))
    own.push({ path: ['currency'], value: theirs[0] });
  const way = own.some((x) => ['recipient', 'currency'].includes(x.path.join())) && back(refKey(set('reverse')) ?? ''); // prettier-ignore
  const its = ['recipient', 'currency'].flatMap((k) => {
    const v = set(k, own);
    return !way || v === undefined || (way.doc as Obj)[k] === v ? [] : [{ path: [k], value: v }];
  });
  return { own, back: way && its.length ? [[way.file, way.was, its] as Write] : [] };
}

/** Every write of `o` to `at`'s file, whose document is `doc`: one a file, cartridge.json's first. */
export function turns(at: At, doc: unknown, o: Ops, cart: Cart | undefined, text: Source): Write[] {
  const kind = at.kind!;
  const said: Ops = [];
  const root = !at.file.includes('/') && at.file !== 'text.json';
  const own: Ops = root ? o.map((x) => ('delete' in x ? x : { ...x, value: keyed(x.value, x.path as Step[], text.doc as Obj, said) })) : [...o]; // prettier-ignore
  if (root) own.push(...banded(doc, own, text.doc as Obj, said));
  own.push(...paired(own));
  const its = kind === 'areas' ? bundled((doc ?? {}) as Obj, own, at.defs) : beside(kind, doc as Obj, own, at.defs); // prettier-ignore
  own.splice(0, own.length, ...its);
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

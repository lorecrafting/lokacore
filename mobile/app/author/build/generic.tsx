// size: allow 401, the generic sheet: one file read, its form's state and its page
// The generic sheet (design §6.4, slice 2.3): any source file's fields, drawn from its kind's schema
// by form.tsx (`def:<file>`). The file and its `/schema/<dir>` are read from the
// watcher; the server validates each write.
import { choices as keysOf, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { paired, menuOf } from '../../../../kernel/ts/play/action.ts';
import { cardMenuWith, turnOn } from '../../../../kernel/ts/play/allowed.ts';
import {
  added,
  addable,
  definitionOf,
  engaging,
  funded,
  stock,
  usual,
} from '../../../../kernel/ts/play/card.ts';
import { refuseNew } from '../../../../kernel/ts/play/choice.ts';
import { change } from '../../../../kernel/ts/play/edit_model.ts';
import { shapeOf, type Defs } from '../../../../kernel/ts/play/generic.ts';
import REGISTRY from '../../../../kernel/ts/play/registry.json' with { type: 'json' };
import { choices } from './choices.tsx';
import { combat } from './combat.tsx';
import { cutscene } from './cutscene.tsx';
import './first.tsx'; // sets known.first
import { block, field, WORDS } from './form.tsx';
import { gone } from './ahead.ts';
import { runs, type At, type Block, type Mechanics, type Obj, type Ops } from './formwrite.ts';
import { afterFields } from './homes.tsx';
import { dry, stopped } from './fits.ts';
import { refOf, stem } from './refs.ts';
import { known } from './known.ts';
import { refKey } from './given.ts';
import { heads, quietly } from './ownpage.tsx'; // a cycle: read at render time only
import { foot, io, refusal } from './roomedit.tsx';
import { lines, scenic } from './scene.tsx';
import { calendar } from './play.tsx';
import { anew } from './latest.ts';
import { overlaid, settle, whole } from './held.ts';
import { worded } from './lacks.ts';
import { unplaced } from './unplaced.tsx';
import { fares, leading, roomy, turns } from './turns.ts';
import { refusePlan } from '../../../../kernel/ts/play/spawns.ts';
import { laidOut } from './palette.tsx'; // a cycle: read at render time only
import { schedule } from './schedule.tsx';
import { titled } from './things.ts';
import { spawnBlocks } from './spawn.tsx'; // a cycle: read at render time only
import { inspected } from './inspected.tsx'; // a cycle: read at render time only
import { Foot, sheets } from './sheet.tsx';
import { referrers } from './thing.tsx';
import { settings } from './settings.tsx';
import { naming, refs, world } from './world.tsx';

type Got = { doc: unknown; disk?: unknown; was: string; kind: string; defs: Defs; root: Obj };
const got = new Map<string, Got>(); // each file with its schema, as last read
const fresh = new Set<string>(); // the files read under the latest /story
export const missed = new Set<string>(); // the files a read failed for; one read since is in `got`
/** A root file's doc as last read; one that does not exist has nothing in it, so its fields still pick. */
export const rootDoc = (f: string) => load(f)?.doc ?? (missed.has(f) ? {} : undefined);
let of: unknown; // that /story: a new one reads each file again, showing the old until then
type Cart = Parameters<typeof turnOn>[2] & {
  calendar?: { hours_per_day?: number };
  time_policy?: unknown;
}; // mutate-skip: a type, erased at run time
let cart: { doc: Cart; was: string } | undefined; // cartridge.json as last read: its capabilities gate Add…'s Mechanics

/** `file` and its kind's schema as last read; read again under a new /story, then the Book redraws. */
export function load(file: string) {
  if (of !== known.files) (fresh.clear(), (of = known.files), cartridge());
  if (!fresh.has(file)) {
    fresh.add(file);
    void (async () => {
      const drawn = anew(file);
      const s = await io.source(file);
      const [, schema] = await known.api!(`/schema/${s.kind}`);
      got.set(file, {
        doc: JSON.parse(s.bytes),
        was: s.sha256,
        kind: s.kind!,
        defs: schema.$defs,
        root: { $ref: schema.$ref },
      });
      drawn(s.sha256);
      settle(file, got.get(file)!.doc);
      known.redraw();
    })().catch(
      (e) => (
        missed.add(file),
        (e as Error).cause === 404 && gone([file]), // no other failure says that it is not there
        file === 'text.json' && got.delete(file),
        known.redraw()
      ),
    ); // gone or half-written since the /story, or no /schema for its kind: the next /story reads it again
  }
  const g = got.get(file);
  return g && overlaid(file, g);
}

function cartridge(): void {
  load('text.json'); // `turns` writes there unseen, and an Undo may have taken the file away
  io.source('cartridge.json')
    .then((s) => ((cart = { doc: JSON.parse(s.bytes), was: s.sha256 }), known.redraw()))
    .catch(() => ((cart = undefined), known.redraw())); // gone or half-written: no menu until the next /story reads it
}

/** Add…'s Mechanics for `doc`, once cartridge.json is read: each refused field's turn-on write. */
function mechanics(kind: string, doc: Obj, defs: Defs, used: boolean): Mechanics | undefined {
  if (!cart || Array.isArray(doc)) return undefined;
  const c = cart;
  // a rule on an event told of no room is of no zone (turns.ts `zoned`)
  const not = kind === 'reactions' && !roomy((doc.on as Obj)?.event, defs) ? 'zone' : undefined;
  const menu = addable(kind, REGISTRY, doc, []).filter((f) => f !== 'abstract' && f !== not); // a Settings pick (audit F4.7)
  // an action is offered only its own definition's fields (action.ts `menuOf`; a command action its own)
  const def = Object.hasOwn(doc, 'command') ? 'source.ActionDefinition' : undefined;
  const own = kind === 'actions' ? menuOf(menu, defs as never, def) : menu;
  const { allowed, blocked } = cardMenuWith(kind, own, c.doc, doc);
  const on = (f: string) => turnOn(kind, f, c.doc, doc);
  const fields = addable(kind, REGISTRY, {}, []).filter((f) => f !== 'abstract');
  // a template (abstract) is never validated, so it offers every field as a plain pick, none greyed (loka-hcnlh.168)
  if (doc.abstract === true) return { fields, allowed: [], hide: [], blocked: [] };
  return {
    fields,
    allowed,
    // a new action (neither `command` nor `outcomes` yet) may still become either: Add… keeps both
    hide: [
      ...(['command', 'outcomes'].some((f) => Object.hasOwn(doc, f)) ? menu : []).filter(
        (f) => !own.includes(f),
      ),
      ...(not ? [not] : []),
      ...(used ? ['abstract'] : []), // a pattern is in no world: what names or places this would name nothing
    ],
    blocked: [...blocked, ...dry(kind, (f) => load(f)?.doc)].map((b) => ({
      ...b,
      on: on(b.field) && ['cartridge.json', c.was, on(b.field)!],
    })),
  };
}

/** The world's capabilities; undefined until cartridge.json is read. */
export const caps = () => cart && (cart.doc.requires?.capabilities ?? {});
type Row = { book?: { edit?: string } };
/** The root fields a block draws instead of the form: the registry row's Book edit file. */
function claims(kind: string, doc: Record<string, unknown>) {
  const by: Record<string, Block> = {
    'combat.tsx': combat,
    'schedule.tsx': schedule(doc.room, cart?.doc.calendar?.hours_per_day),
    'choices.tsx': choices(doc, caps()),
    'scene.tsx': scenic(doc),
    'rules.tsx': block, // the form's unions are the Rules block already (form.tsx `field`)
    'world.tsx': world(rootDoc),
  };
  // a spawn its own file writes whole: its people and rooms are picked together (spawn.tsx)
  const own = kind === 'populations' && doc.extends === undefined && doc.abstract !== true;
  const spawn = own ? spawnBlocks(doc) : {};
  return (f: string) =>
    spawn[f] ?? by[(REGISTRY as Record<string, Row>)[`${kind}.${f}`]?.book?.edit ?? ''];
}

/** Room-line words `o` writes or changes (a room line, or a room-line variant's description), as the field
 * sends them, {prose} (form.tsx; a bare string is a text key, its words in text.json). */
const lineWords = (o: Ops, doc: unknown) => {
  const found: [unknown[], string][] = [];
  const walk = (path: unknown[], v: unknown): void => {
    if (typeof (v as { prose?: unknown })?.prose === 'string')
      found.push([path, (v as { prose: string }).prose]);
    else if (v && typeof v === 'object')
      for (const [k, w] of Object.entries(v)) walk([...path, k], w);
  };
  for (const x of o) walk(x.path, x.value);
  const was = (p: unknown[]) =>
    (p.reduce((a: any, s) => a?.[s as string], doc) as { prose?: unknown })?.prose;
  const line = (p: unknown[]) =>
    p.length === 1
      ? p[0] === 'room_line'
      : p.length === 3 && p[0] === 'room_line_variants' && p[2] === 'description';
  return found.filter(([p, w]) => line(p) && w !== was(p)).map(([, w]) => w);
};
/** As links.ex: `[words]` links its own thing, `[words](key)` the thing `key`; a bare `~` is unwritten. */
const linksSelf = (words: string, key: string) =>
  /^\s*~\s*$/.test(words) ||
  [...words.matchAll(/\[[^[\]]+\](?:\(([^()]*)\))?/g)].some(
    ([, t]) => t === undefined || t === key,
  );

/** Whether the player is to wake a while after dying with no clock to bring them to it (death.ex `waking`). */
const wakeless = (c: { world?: Obj; time_policy?: unknown }) =>
  (c.world?.death as Obj | undefined)?.wake_after !== undefined && !c.time_policy;

export const gate =
  (kind: string, doc: unknown, key = '') =>
  (o: Ops) => {
    // a whole shop seeded without its resource or offer would not compile (seed.ts; commerce.ex funded?, stocked?)
    const shop = o.find((x) => x.path.length === 1 && x.path[0] === 'shop')?.value as
      { resource?: string; offers?: unknown } | undefined;
    if (shop && Object.keys(shop).length && !(shop.resource && shop.offers)) return WORDS.shop;
    // a room line in words links its own item or person, or it compiles with only a warning (links.ex)
    if (lineWords(o, doc).some((w) => !linksSelf(w, key))) return WORDS.link;
    if (
      kind === 'actions' &&
      cart?.doc.time_policy &&
      o.some((x) => x.path[0] === 'command' && x.value === 'wait')
    )
      return WORDS.waits; // resolve.ex `command`: a clock takes the game's wait
    if (!['cartridge', 'dialogues', 'populations'].includes(kind)) return undefined;
    const after = structuredClone(doc) as Record<string, unknown>;
    try {
      change(after, o);
    } catch {
      // change() rolls back: `after` stays `doc`, so no refusal is added
    }
    if (kind === 'cartridge') return wakeless(after) && !wakeless(doc as Cart) ? WORDS.wakes : undefined; // prettier-ignore
    if (kind === 'populations') return refusePlan(doc as Obj, after, calendar());
    return refuseNew(doc as Record<string, unknown>, after, known.hidden);
  };

/** A scripted action's write brings its failure outcome with its check, or drops it with the check
 * (action.ts `paired`): one more op on `outcomes`, in the same /change.
 * An NPC's to its attack or attitude brings or drops the line said as it attacks (seed.ts `engaging`).
 * An NPC's write to its shop brings the resource's start (seed.ts `funded`): one on `resource_starts`;
 * any other write (a delete of the start) is sent as it is; `paid` is undefined when the shop is a parent's. */
// only an action has a root `outcomes`, only a shop a resource (each leaves every other doc as it is)
const pair =
  (file: string, doc: unknown, defs: Defs, npc = false, paid?: Record<string, never>) =>
  (all: Ops) => {
    const after = structuredClone(doc) as Record<string, unknown>;
    try {
      change(after, all);
    } catch {
      return all; // ops that do not apply are left to the server
    }
    const o = worded(after, tested(file, after, all));
    const shop = o.some((x) => x.path[0] === 'shop');
    // the line itself, or an attack on arrival, added or removed, is the author's say
    const line = o.some((x) => ['engage', 'attacks_on_arrival'].includes(x.path[1] as string));
    const own = npc && !line ? engaging(after) : paired(after, defs as never);
    const both = shop ? funded(own, paid) : own;
    // one that picks things up carries nothing else (spawns.ts)
    if (o.some((x) => x.path[0] === 'scavenge' && x.path.length === 1 && !x.delete) && Object.hasOwn(after, 'item')) return [...o, { path: ['item'], delete: true as const }]; // prettier-ignore
    const more = (['outcomes', 'resource_starts', 'disposition'] as const).filter(
      (f) => both[f] !== after[f],
    );
    return [
      ...o.filter((x) => !more.includes(x.path[0] as never)),
      ...more.map((f) => ({ path: [f], value: both[f] })),
    ];
  };

/** `o` with each check in it that has no key given its action's, or its talk's and answer's: no page shows one. */
const tested = (file: string, doc: unknown, o: Ops) =>
  o.map((x) => {
    const v = x.value as Obj | undefined;
    if (x.path.at(-1) !== 'check' || !v || v.key !== undefined) return x;
    const { key } = x.path.slice(0, -1).reduce((d, k) => (d as Obj)?.[k] as Obj, doc as Obj) ?? {};
    return { ...x, value: { ...v, key: [stem(file), key].filter(Boolean).join('_') } };
  });

/** A root file (cartridge.json, areas/<a>.json) has no Delete here or in the palette: write.ts remove() refuses it. */
export const rootFile = (file: string) =>
  !file.includes('/') || /^areas\/[a-z0-9_]+\.json$/.test(file);

/** An NPC's shop is its own unless it extends a parent: then only when the parent has none (an unloaded parent counts as having one).
 * ponytail: the parent is looked up beside the child as `<extends>.json`; an area-bundled parent is missed. */
function ownShop(file: string, doc: Record<string, unknown>) {
  if (typeof doc.extends !== 'string') return true;
  const parent = load(file.replace(/[^/]+$/, `${doc.extends}.json`));
  return !!parent && !Object.hasOwn(parent.doc as object, 'shop');
}

/** `added`'s NPC arguments: the def (an extending NPC whose parent has no shop seeds a whole one;
 * seed.ts starts a partial one empty), its resources, the items it holds and, for any kind, what a new field starts by naming
 * (seed.ts `usual`) and the player's own blow. */
function npcSeed(
  file: string,
  doc: Record<string, unknown>,
  def: string,
  paid?: Record<string, never>,
) {
  const ref = def.endsWith('NpcDefinition')
    ? Object.keys(known.files).find((r) => known.files[r] === file)
    : undefined;
  return [
    ownShop(file, doc) ? def.replace(/^partial\./, '') : def,
    0, // mutate-skip: held, read only by an item's capacity seed, where Math.max(1, held) makes 0 and 1 alike
    paid,
    stopped() ? [''] : stock(known.story?.graph.edges, ref), // which item is then the author's to say
    (kind: string, at?: string) =>
      usual(
        kind,
        keysOf(kind, reachable(known.nodes, known.story, file)),
        at,
        known.story?.graph.edges,
      ),
    (cart?.doc as { world?: { combat?: { player_attack?: Obj } } })?.world?.combat?.player_attack,
  ] as const;
}

/** A text key's words and the file to write them in; none while text.json is unread. */
export const textWords = (key: string) => {
  const text = load('text.json');
  const w = (text?.doc as Obj | undefined)?.[key] ?? '~'; // a key text.json lacks: its words are still to write
  return text && { at: atOf('text.json', text), words: String(w) };
};

/** `file`'s document on the disk, with nothing held for it. */
const asWritten = (file: string) => (load(file), got.get(file)?.doc);

/** Transport `key` in its own file as the disk has it, once read.
 * ponytail: one kept in an area's file is left out, and the compiler refuses its pair until both are changed there. */
const transport = (key: string) => {
  const file = Object.entries(known.files).find(([r]) => r.endsWith(`:transport/${key}`))?.[1];
  if (!file || rootFile(file)) return undefined;
  load(file);
  const g = got.get(file);
  return g && { file, doc: g.disk ?? g.doc, was: g.was };
};

/** The form's state for `file` as read (`g`): its seeds, mechanics, claims, gate and pairs. */
export function atOf(file: string, g: Got) {
  const def = definitionOf(g.defs, g.kind, g.doc);
  const doc = g.doc as Obj;
  if (g.kind === 'transports') transport(refKey(doc?.reverse) ?? ''); // read now: a press writes it too
  const npc = def.endsWith('NpcDefinition'); // it has a shop, paid in a resource; an item a food, which restores one
  const paid =
    npc || def.endsWith('ItemDefinition')
      ? (asWritten('resources.json') as { resources?: Record<string, never> })?.resources
      : undefined;
  const seed = (f: string) =>
    Array.isArray(doc) ? undefined : added(doc, f, g.defs, ...npcSeed(file, doc, def, paid))?.[f];
  const used = referrers(file) !== 0 || (g.kind === 'rooms' && laidOut());
  const mech = mechanics(g.kind, doc, g.defs, used);
  const claim = claims(g.kind, doc);
  const disk = (g.disk ?? doc) as Obj; // what is written comes from it, never from the page, which draws what is held
  const along = (d: Obj) => pair(file, d, g.defs, npc, npc && ownShop(file, d) ? paid : undefined);
  const at: At = {
    file,
    was: g.was,
    defs: g.defs,
    seen: [],
    seed,
    mech,
    claim,
    gate: (o) => gate(g.kind, doc, stem(file))(along(doc)(o)),
    sends: (o) => {
      const w = whole(file, disk, rootOf({ ...g, doc: disk }), g.defs, leading(doc, o), along(disk)); // prettier-ignore
      const text = load('text.json') && got.get('text.json');
      if (!w) return [];
      const both = g.kind === 'transports' ? fares(disk, w, transport) : { own: w, back: [] };
      return [...turns(at, disk, both.own, cart, text ?? { doc: {}, was: null }), ...both.back];
    },
    kind: g.kind,
    words: textWords,
    ...runs(g.kind, doc),
    long: refs(rootDoc), // each definition reference a pick (loka-hcnlh.128)
  };
  // a transport's rooms, person and money are named by fields `refs` does not know
  return g.kind === 'transports' ? naming(rootDoc)(at) : at;
}

function body(file: string) {
  if (file.endsWith('.scene')) return [refusal(), lines(file)]; // no JSON: its lines (scene.tsx)
  const g = load(file);
  if (!g) return [refusal(), missed.has(file) ? null : undefined];
  const doc = g.doc as Obj;
  const at = atOf(file, g);
  const key = file.replace(/^.*\//, '').replace(/\.\w+$/, '');
  const drop = rootFile(file) ? <Foot key="source" file={file} /> : foot(key, file, `def:${file}`, referrers(file)); // prettier-ignore
  const scene = g.kind === 'scenes' && cutscene(at, g.root, doc, file, drop); // its story first (cutscene.tsx)
  if (scene) return [refusal(), scene];
  const page = quietly(file);
  if (page !== null) return [refusal(), page?.(drop, inspected(file))]; // none yet: it is read
  const plain = { ...at, notes: true, rows: true } as const;
  const rules = afterFields(plain, doc, refOf(file, known.files));
  if (g.kind === 'cartridge')
    return [refusal(), ...[settings(at, g.root, doc, rootDoc, drop)].flat()];
  return [refusal(), field(plain, [], rootOf(g), g.doc), rules, drop];
}

/** The form's root: an abstract definition's (its schema branch declares only `abstract`) is its kind's
 * concrete fields, none required, as the compile never validates one (cartridge.md `abstract`). */
function rootOf(g: Got): Obj {
  const { abstract, ...rest } = (g.doc ?? {}) as Obj;
  const [s] = abstract === true ? shapeOf(g.root, rest, g.defs) : [];
  return s?.as === 'object' ? { type: 'object', properties: s.props } : g.root;
}

sheets.def = {
  title: (file) => titled(file),
  heads,
  // nothing but its title until it is read, so the sheet says it loads
  body: (file) => [
    unplaced(file, got.get(file)?.kind),
    quietly(file) !== undefined && !heads(file) && inspected(file),
    body(file),
  ],
  file: (file) => file,
};

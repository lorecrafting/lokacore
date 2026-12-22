// The generic inspector card's logic (docs/rnd/gui-editor-design-2026-11-04.md sections 6 and 11;
// owner decision 2026-11-04 "cards hold no logic"): Build's cards only draw, and what a
// field offers, starts from and is named is a plain function here.
import { PICK_NAMES } from './rules.ts';
import { type Step } from './edit_model.ts';
import { minimal } from './seed.ts';

type Obj = Record<string, unknown>;
/** A plain object (not null, not an array): the shape a draft and a definition both are. */
export const plain = (v: unknown): v is Obj =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

// Source.at: a plain stem (`npcs/ada`) or the quoted file name, then `.name`, `[0]` or `["lit"]`.
const NAME = /^[a-z0-9_]+$/;
const STEP = /\.([a-z0-9_]+)|\[(\d+)\]|\[("(?:[^"\\]|\\.)*")\]/y;

export function steps(path: string, rel: string): Step[] | null {
  const stem = rel.replace(/\.json$/, '');
  const source =
    stem !== rel && stem.split('/').every((s) => NAME.test(s)) ? stem : JSON.stringify(rel);
  if (!path.startsWith(source)) return null;
  const out: Step[] = [];
  STEP.lastIndex = source.length;
  while (STEP.lastIndex < path.length) {
    const m = STEP.exec(path);
    if (!m) return null;
    out.push(m[1] ?? (m[2] !== undefined ? Number(m[2]) : JSON.parse(m[3]!)));
  }
  return out;
}

/** The registry's fields of `kind` the definition does not have yet: the card's add menu. */
export function addable(
  kind: string,
  registry: Record<string, unknown>,
  doc: unknown,
  revealed: string[],
): string[] {
  if (!plain(doc)) return [];
  return Object.keys(registry)
    .filter((path) => path.startsWith(`${kind}.`))
    .map((path) => path.slice(kind.length + 1))
    .filter((f) => !Object.hasOwn(doc, f) && !revealed.includes(f));
}

/** The node kind a reference field at `path` picks: its last named step, parent first (`patrol.route.0`). */
export function pickKind(path: (string | number)[]) {
  const named = path.filter((s) => typeof s === 'string' && !/^\d+$/.test(s)).map(String);
  const name = named.at(-1) ?? '';
  const pick = [`${named.at(-2)}.${name}`, name].find((n) => Object.hasOwn(PICK_NAMES, n));
  return pick ? PICK_NAMES[pick] : name;
}

/** A typed field's value: an emptied field is unset, a number field's text a number. */
export const entered = (text: string, number = false) =>
  text === '' ? undefined : number ? Number(text) : text;

/** `doc` placed at `key` of kind `kind` (room, npc, item): an NPC's `room`, an item's whole `location`, so no old holder stays. */
export const placed = (doc: Obj, dir: string, kind: string, key: string): Obj =>
  dir === 'npcs' ? { ...doc, room: key } : { ...doc, location: { in: kind, [kind]: key } };

/** Where `doc` starts as the file says: the holder's kind (room, npc, item, template) and key. */
export function placement(doc: Obj, dir: string): { kind: string; key?: unknown } {
  if (dir === 'npcs') return { kind: 'room', key: doc.room };
  const loc = plain(doc.location) ? doc.location : {};
  const kind = typeof loc.in === 'string' ? loc.in : 'room';
  return { kind, key: loc[kind] };
}

const typeOf = (v: unknown) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
// a branch's naming key: an `op`, a trigger's `event`, a check's `kind`, a step's `type`, a place's `in`
const TAGS = ['op', 'event', 'kind', 'type', 'in'];
const tagOf = (branches: Obj[]) =>
  TAGS.find((k) => branches.some((b) => constOf(b, k) !== undefined));
const constOf = (branch: Obj | undefined, k: string | undefined): unknown =>
  k === undefined ? undefined : (branch?.properties as any)?.[k]?.const;

/**
 * The branch of a union (`anyOf`, `oneOf`) that `value` is in: the one whose `TAGS` const it names; for
 * a value naming no tag (an `extends` partial's `{chance: 70}`), the first branch declaring all its
 * fields; else the first untagged one its type fits (a `$ref Step` beside `wait`); -1 for none.
 */
export function branchOf(branches: Obj[], value: unknown): number {
  if (value === undefined) return -1;
  const k = tagOf(branches);
  const tag = plain(value) && k ? value[k] : undefined;
  const named = branches.findIndex((b) => constOf(b, k) !== undefined && constOf(b, k) === tag);
  if (named >= 0) return named;
  const keys = plain(value) && tag === undefined ? Object.keys(value) : [];
  const fits = branches.findIndex(
    (b) => keys.length && keys.every((f) => Object.hasOwn((b.properties ?? {}) as Obj, f)),
  );
  if (fits >= 0) return fits;
  const t = typeOf(value);
  const open = (b: Obj) => constOf(b, k) === undefined;
  // a branch of the value's own type before an untyped one (`FactValue`'s `$ref: Key` takes any)
  const typed = branches.findIndex(
    (b) => open(b) && (b.type === t || (b.type === 'integer' && t === 'number')),
  );
  return typed >= 0 ? typed : branches.findIndex((b) => open(b) && !b.type);
}

const shape = (node: unknown) => {
  const { description: _d, ...rest } = (node ?? {}) as Obj;
  return JSON.stringify(rest);
};

// the room key an untagged union's value names: a key, a case's room, a ref's key, a case list's fallback
const roomOf = (v: unknown): unknown =>
  Array.isArray(v) ? roomOf(v.at(-1)) : plain(v) ? roomOf(v.room ?? v.key) : v;

/** An hour's (source.ex) branch `i`, carrying the old value's room key; other untagged unions: below. */
function untagged(branches: Obj[], i: number, old: unknown, defs: Record<string, Obj>): unknown {
  const room = roomOf(old);
  const b = branches[i];
  // not an hour (a status duration): a const branch writes its const, a number its least; else the value stays
  if (!branches.some((h) => h.title === 'cases'))
    return 'const' in b ? b.const : (b.minimum ?? old);
  if (room === undefined) return undefined;
  if (b.type === 'array') return [{ room }, room]; // one case, then its fallback room (schedules.ex `fallback`)
  if (b.type !== 'object') return room;
  const props = (b.properties ?? {}) as Record<string, Obj>;
  const at = Object.hasOwn(props, 'room') ? 'room' : 'key';
  const least = ((b.required ?? []) as string[])
    .filter((f) => f !== at)
    .map((f) => [f, minimal(props[f], defs)]);
  if (least.some(([, v]) => v === undefined)) return old; // a ref's cartridge is not invented: the hour stays
  return { ...Object.fromEntries(least), [at]: room };
}

/**
 * Branch `i`'s value when the author picks it: its tag, plus each old field the new branch declares
 * with the same schema (a check's `key`; any schema when no branch held the old value); in an
 * untagged union, the old value when it fits, else one carrying its room key (loka-wfrgk.74).
 */
export function start(
  branches: Obj[],
  i: number,
  old?: unknown,
  defs: Record<string, Obj> = {},
): unknown {
  const k = tagOf(branches);
  if (k === undefined)
    return branchOf(branches, old) === i ? old : untagged(branches, i, old, defs);
  const tag = constOf(branches[i], k);
  if (tag === undefined) return {}; // `$ref Step`: picker asks
  const from = branches[branchOf(branches, old)];
  const now = (branches[i].properties ?? {}) as Obj;
  const same = (f: string) => !from || shape(now[f]) === shape((from.properties as Obj)?.[f]);
  const kept = Object.entries(plain(old) ? old : {}).filter(
    ([f]) => f !== k && Object.hasOwn(now, f) && same(f),
  );
  return { [k]: tag, ...Object.fromEntries(kept) };
}

/** A union whose branches only require a field each (`has_tag`'s one subject): nothing to draw. */
export const constraintOnly = (branches: Obj[]) =>
  branches.every((b) => !b.type && !b.properties && !b.anyOf && !b.oneOf && !b.$ref);

/** The text key a prose field's value names (cartridge.md "Inline prose"): its own string, else generated. */
export const proseKey = (value: unknown, kind: string, key: string, path: Step[]) =>
  typeof value === 'string'
    ? value
    : [kind, key, ...path.map((s) => (s === 'room_line' ? 'room' : s))].join('.');

/** The definition `doc` of `kind` is (`source.items` → `source.ItemDefinition`): the generated
 * if/then/else on its present fields (`abstract`, `extends`, `command`) followed to its `$ref`. */
export function definitionOf(defs: Record<string, Obj>, kind: string, doc: unknown): string {
  let name = `source.${kind}`;
  for (let n: Obj | undefined = defs[name]; n;) {
    const ref = n.$ref as string | undefined;
    if (ref) n = defs[(name = ref.slice(ref.lastIndexOf('/') + 1))];
    else if (!n.if) break;
    else {
      const on = (((n.if as Obj).required ?? []) as string[]).every((f) =>
        Object.hasOwn((doc ?? {}) as Obj, f),
      );
      n = (on ? n.then : n.else) as Obj | undefined;
    }
  }
  return name;
}

/** `doc` without field `f`. */
export const removed = (doc: Obj, f: string): Obj => {
  const { [f]: _gone, ...rest } = doc;
  return rest;
};

import { allowed, blocked, type Blocked } from './allowed.ts';
export { allowed, blocked, type Blocked };

export * from './world_card.ts';
export * from './seed.ts';

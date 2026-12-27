// A person's or item's own page (docs/system/book-ui.md; itempage.tsx draws it): where it starts, its parts, one open at a time.
// Placement (card.ts `placement`, picked from world.tsx `field`) is written by mapedit.ts `put`; no words are.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { placement, plain } from '../../../../kernel/ts/play/card.ts';
import { nodeOf } from '../../../../kernel/ts/play/mapedit.ts';
import { buildType, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { known } from './known.ts';
import { handed } from './madepage.tsx'; // a cycle: read at render time only
import { pen } from './room.tsx';
import { ed, foot, io, refusal, row, run } from './roomedit.tsx';
import { unplaced } from './unplaced.tsx';
import { arrive, ask } from './arrive.ts';
import { calling, unread } from './fresh.tsx';
import { given } from './given.ts';
import { merged, partsOf, type Part } from './parts.ts';
import type { Dialogues } from '../../../../kernel/ts/play/script.ts';
import { itemKind, itemUnder, withOpen } from './item.tsx'; // a cycle: read at render time only
import { addsKey, placeKey, restKey, thingPage, type On } from './itempage.tsx'; // a cycle: read at render time only
import { opened } from './formwrite.ts';
import { over, personKind, spawns, under } from './person.tsx'; // a cycle: read at render time only
import { offeredBy } from './questways.ts';
import { oneName, sheetFor } from './refs.ts';
import { lineRow } from './settingsrows.tsx';
import { sheets, rare } from './sheet.tsx';
import { overlaid } from './held.ts';
import { holderForm } from './holder.tsx';
import { talkingTo } from './conversation.tsx';
import { listed, livesAt, otherRows, ruleFor, ruleRows } from './homes.tsx';
import { inspected } from './inspected.tsx'; // a cycle: read at render time only

const WORDS = {
  edit: (key: string) => `Edit ${key}`,
  spawned: 'by its spawns',
  nowhere: 'none',
  inherited: 'Written in another file: see All settings.',
  unput: 'Remove placement',
  fields: 'All settings',
};
type Dir = 'npcs' | 'items';
type Doc = Record<string, unknown>;
const docs = new Map<string, Doc>(); // each source file as last read
const fresh = new Set<string>(); // the files read under the latest /story
let of: unknown; // that /story: a new one reads each file again, showing the old until then

/** The pencil after a person's or item's name (`npc.<key>.name`), which opens its sheet. */
export function thingPen(key: string | undefined, open: (id: string) => void) {
  const [, kind, k] = /^(npc|item)\.(\w+)\.name$/.exec(key ?? '') ?? [];
  const id = `${kind}:${k}`;
  return k ? pen(WORDS.edit(k), () => (setPart(id, PLACED), open(id))) : undefined;
}

/** `file`'s JSON as last read, with what Build holds for it (held.ts); read again under a new /story, then the Book redraws. */
export function doc(file: string) {
  if (of !== known.files) (fresh.clear(), (of = known.files));
  if (!fresh.has(file)) {
    fresh.add(file);
    io.source(file)
      .then((got) => (docs.set(file, JSON.parse(got.bytes)), known.redraw()))
      .catch(() => {}); // gone or half-written since the /story: the next one reads it again
  }
  return docs.has(file) ? (overlaid(file, { doc: docs.get(file)! }).doc as Doc) : undefined;
}

const counts = new Map<string, number | undefined>(); // each file's referrers, under the latest /story
let counted: unknown; // that /story
/** How many definitions a delete of `file` would leave dangling (GET /users, the server's delete gate
 * find.ts `gate`, `extends` included); undefined until read, or when /users fails. Read again under a
 * new /story, then the Book redraws. */
export function referrers(file: string) {
  if (counted !== known.files) (counts.clear(), (counted = known.files));
  if (!counts.has(file)) {
    counts.set(file, undefined);
    known.api!(`/users?file=${encodeURIComponent(file)}`)
      .then(
        ([ok, left]) =>
          ok === 200 && (counts.set(file, (left as unknown[]).length), known.redraw()),
      )
      .catch(() => {}); // a failed /users (no list): unknown, Delete shows no count
  }
  return counts.get(file);
}

export const refOf = (dir: Dir, key: string) =>
  known.nodes.find((n) => n.kind === nodeOf(dir) && n.ref.endsWith(`/${key}`))?.ref;
const fileOf = (dir: Dir, key: string) => known.files[refOf(dir, key) ?? ''];
/** A `kind`'s `key` in words (loka-hcnlh.131): its name, else the key as words. */
export const named = (kind: string, key: string) => {
  const ref = known.nodes.find((n) => n.kind === kind && n.ref.endsWith(`/${key}`))?.ref;
  return ref ? oneName(ref, known.files, known.story, known.rooms) : key.replaceAll('_', ' ');
};
type Made = { ref: string; def: Doc };
export type Kind = 'npc' | 'item';
const dirOf = (kind: Kind): Dir => (kind === 'npc' ? 'npcs' : 'items');
/** Person or item `key` in the compiled game, read at once (the source comes later); undefined before it is in one. */
export function compiledOf(kind: Kind, key: string): Made | undefined {
  const all = (given?.canon() as Record<Dir, Record<string, Doc> | undefined> | undefined)?.[
    dirOf(kind)
  ];
  const ref = Object.keys(all ?? {}).find((r) => r.endsWith(`:${kind}/${key}`));
  return ref ? { ref, def: all![ref] } : undefined;
}
export const fileAt = (kind: Kind, key: string) => fileOf(dirOf(kind), key);
export const editing = (key: string) => WORDS.edit(key);

const PLACED = 'Placement';
const [RULES, RESTOCK, QUESTS] = ['Rules', 'Restock', 'Quests offered'];
const KEPT = 'loka-build-part'; // `<sheet id>:<part>`, stored: a write's compile reloads the Book
/** Which part of its own page `id` stands open: where it starts, until another is pressed. */
const partOf = (id: string) => {
  const kept = globalThis.sessionStorage?.getItem(KEPT) ?? '';
  return kept.startsWith(`${id}:`) ? kept.slice(id.length + 1) : PLACED;
};
const setPart = (id: string, part: string) =>
  globalThis.sessionStorage?.setItem(KEPT, `${id}:${part}`);
/** Opens the own page of `id` (`npc:<key>`) at `part`; '' with every part shut, its Adds in view. */
export const ownPage = (id: string, part: string) => {
  reach(id, part);
  ask(`${id}:${part}`);
  known.open(id);
};
/** Stands `part` of `id` open where its page has it: the sentence that says where it starts, the Adds, or the rest. */
function reach(id: string, part: string) {
  const [kind, key] = id.split(':') as [Kind, string];
  const file = fileAt(kind, key);
  setPart(id, part);
  const inRest = part && (part !== PLACED || spawned(compiledOf(kind, key)?.def ?? {})); // no sentence places a spawned one
  if (!file) return;
  opened.delete(addsKey(file)); // one was picked
  opened.add(inRest ? restKey(file) : part ? placeKey(file) : addsKey(file));
}

/** Where it starts, then a line for each part it has; `d` its source where that is read, else as compiled. */
export function partLines(kind: Kind, key: string, d?: Doc): Part[] {
  const made = compiledOf(kind, key);
  const def = saying(kind, key, d);
  const at = where(def, dirOf(kind));
  const to = at.key === undefined ? WORDS.nowhere : named(at.kind, String(at.key));
  const ref = refOf(dirOf(kind), key) ?? '';
  const some = (id: string, n: number) => (n ? [{ id, line: `${id}: ${n}`, fields: [] }] : []);
  const line = `${PLACED}: ${spawned(def) ? WORDS.spawned : to}`;
  return [
    { id: PLACED, line, fields: [] },
    ...(made ? partsOf(kind, written(kind, made.def, d)) : []),
    ...some(RESTOCK, made?.def.shop ? 0 : livesAt(ref, ['replenish']).length), // a shop's stand in it
    ...some(RULES, livesAt(ref).length),
    ...some(QUESTS, offeredBy(ref).length),
  ];
}
/** What an item's lines read: its source `d`, so one the compile refuses still has them all, over what its parent
 * gives; a person's lines need the compiled references. */
const written = (kind: Kind, def: Doc, d?: Doc): Doc =>
  kind !== 'item' || !d ? def : d.extends === undefined ? d : merged(def, d);
/** What says where it starts: its source `d`, else the compiled game, as when only its parent says it. */
function saying(kind: Kind, key: string, d?: Doc): Doc {
  const parents = d?.extends !== undefined && where(d, dirOf(kind)).key === undefined;
  return (parents ? undefined : d) ?? compiledOf(kind, key)?.def ?? {};
}
/** The way to a file that holds several things, small: no page shows it but by its fields. */
export const heldIn = (file: string) =>
  rare(`For a programmer: ${file}`, () => known.open(`def:${file}`));
/** The way to the area bundle that holds it (areas/<a>.json), as it has no file of its own; else undefined. */
export function inBundle(kind: Kind, key: string) {
  const file = known.story?.bundled?.[refOf(dirOf(kind), key) ?? ''];
  return file && heldIn(file);
}
export const areaOf = (file: string) => /^areas\/([^/]+)\//.exec(file)?.[1] ?? null;
export const talks = () => given?.canon().dialogues as Dialogues | undefined;
function where(d: Doc, dir: Dir) {
  const at = placement(d, dir);
  return { ...at, key: plain(at.key) ? at.key.key : at.key }; // an object ref shows its key
}
const spawned = (d: Doc) =>
  d.spawn_template !== undefined || (d.location as Doc | undefined)?.in === 'template';

/** A person or an item as its page says it: `d` its source over what its parent gives, `services` its compiled ones. */
export type Own = {
  key: string;
  file: string;
  d: Doc;
  parts: Part[];
  services: unknown;
  spawned: boolean;
};
/** What opens where a sentence's value leads, on a page of its own: a person's conversations, the door a key is of. */
const elsewhere = (part: string, key: string) => {
  const door = known.files[part];
  if (part === 'Conversations') return () => talkingTo(key);
  return door && (() => known.open(sheetFor(door, known.files)));
};
/** The page of a person or an item (itempage.tsx), with where it starts, what it may also be and its `lines` for the rest. */
function whole(
  kind: Kind,
  key: string,
  file: string,
  d: Doc,
  parts: Part[],
  lines: (of: Part[]) => ReactNode,
  on: On,
) {
  const id = `${kind}:${key}`;
  const [placed, ...others] = parts;
  const says = saying(kind, key, d);
  const rest = kind === 'npc' && spawned(says) ? parts : others; // the spawns that bring them
  const at = where(says, dirOf(kind));
  const place = {
    ...{ kind: at.kind, name: at.key === undefined ? undefined : named(at.kind, String(at.key)) },
    open: at.key === undefined ? undefined : () => known.open(`${at.kind}:${at.key}`),
    body: () => inside(placed!, kind, key, file, d),
  };
  const compiled = compiledOf(kind, key)?.def ?? {};
  const up = () => ({ ...compiled, behaviours: handed(file, d, 'behaviours') });
  const all = d.extends === undefined ? d : merged(up(), d); // its source, so one the compile refuses is said too
  const added = (p: string) => reach(id, p);
  const own = { key, file, d: all, parts, services: compiled.services, spawned: spawned(says) };
  return thingPage({
    ...{ file, whole: all, on },
    ...(kind === 'npc'
      ? personKind(own, added)
      : itemKind(own, added, ruleFor(kind, key, areaOf(file)))),
    go: (part) => {
      const away = elsewhere(part, key);
      const open = !away && opened.has(restKey(file)) && partOf(id) === part;
      const press = away || (() => (open ? setPart(id, '') : reach(id, part), known.redraw()));
      return { open, press };
    },
    rest: () => lines(rest),
    all: () => lines(parts),
    ...(!spawned(says) && { place }),
  });
}
/** A person's or item's own page: its name and look, then its parts, one open at a time. */
export function pageOf(kind: Kind, key: string, on: On = 'room') {
  const dir = dirOf(kind);
  const file = fileOf(dir, key);
  const bundle = inBundle(kind, key);
  if (bundle) return <View style={row}>{bundle}</View>;
  const id = `${kind}:${key}`;
  const d = file && doc(file);
  const first = file && known.first(file); // read beside `d`, not after it
  if (!file || !first || !d) return first?.length === 0 ? refusal() : unread(id, file); // empty: it cannot be read
  const open = partOf(id);
  const parts = withOpen(file, partLines(kind, key, d), open);
  const turn = (part: string) => () => (setPart(id, part === open ? '' : part), known.redraw());
  const lines = (parts: Part[]) => [
    ...parts.map((p) => (
      <View key={p.id} ref={arrive(`${id}:${p.id}`)}>
        {lineRow(p.line, p.id, turn(p.id), p.id === open, () => inside(p, kind, key, file, d))}
      </View>
    )),
    lineRow(WORDS.fields, 'acts', () => known.open(`def:${file}`)),
    foot(key, file, id, referrers(file)),
  ];
  return [refusal(), unplaced(file), whole(kind, key, file, d, parts, lines, on)];
}
/** What an open part shows: the holder to move it to, its dialogues, or the part's own fields. */
function inside(p: Part, kind: Kind, key: string, file: string, d: Doc): ReactNode {
  const dir = dirOf(kind);
  const dim = { ...buildType.note, color: ink('dim'), paddingHorizontal: space.md };
  if (p.id === PLACED) {
    const says = saying(kind, key, d);
    if (spawned(says)) return kind === 'npc' ? spawns(refOf(dir, key)!) : null;
    return [
      holderForm(dir, key, file, where(says, dir)),
      where(d, dir).key === undefined ? null : ( // its parent's placement is not its own to remove
        <View key="unput" style={row}>
          {rare(WORDS.unput, () => void run(() => ed.unput(file, dir)))}
        </View>
      ),
    ];
  }
  const ref = refOf(dir, key)!;
  if (p.id === RULES) return listed(ref, ruleRows(livesAt(ref)));
  if (p.id === QUESTS) return listed(`${ref} quests`, offeredBy(ref));
  if (p.id === RESTOCK) return listed(`${ref} restock`, otherRows(ref, ['replenish']));
  const each = p.id === 'Services' ? undefined : p.id; // each stands over its list already
  const own = known.first(file, p.fields, undefined, undefined, each);
  return [
    over(p.id, ref),
    own?.length || (kind === 'item' && d.extends === undefined) ? (
      own
    ) : (
      <Text style={dim}>{WORDS.inherited}</Text>
    ),
    kind === 'item' ? itemUnder(p.id, file) : under(p, file, ref),
  ];
}

for (const kind of ['npc', 'item'] as const)
  sheets[kind] = {
    title: (key, file = fileAt(kind, key)) =>
      calling(kind, key, file ? known.titled(file) : named(kind, key), file),
    body: (key) => [
      inspected(fileAt(kind, key), refOf(dirOf(kind), key)),
      pageOf(kind, key, 'sheet'),
    ],
    file: (key) => fileAt(kind, key),
  };

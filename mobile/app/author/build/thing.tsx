// size: allow 304, a person's and an item's page are one page: its parts share the part that stands open
// A person's or item's own page (docs/design/build-open-page.md, Moving about; slice 4): its name and look,
// where it starts and its parts, one open at a time; and the pencil on its Look page, which opens it.
// Placement (card.ts `placement`, world_card.ts `choices`, picked from world.tsx `field`) is written by
// mapedit.ts `put`; no words are written here.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import CAPS from '../../../../protocol/capability_registry.json' with { type: 'json' };
import { stock } from '../../../../kernel/ts/play/seed.ts';
import { placement, plain } from '../../../../kernel/ts/play/card.ts';
import { freeKey, nodeOf } from '../../../../kernel/ts/play/mapedit.ts';
import { choices, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { known } from './known.ts';
import { pen } from './room.tsx';
import { ed, foot, io, keptOpen, refusal, row, run } from './roomedit.tsx';
import { arrive, ask } from './arrive.ts';
import { given } from './given.ts';
import { partsOf, type Part } from './parts.ts';
import type { Dialogues } from '../../../../kernel/ts/play/script.ts';
import { offeredBy } from './questways.ts';
import { oneName, ordered } from './refs.ts';
import { field } from './world.tsx';
import { act, sheets, rare } from './sheet.tsx';
import { turned } from './choices.tsx';
import { conversations, making } from './conversation.tsx';
import { listed, livesAt, otherRows, ruleFor, ruleRows } from './homes.tsx';
import { inspected } from './inspected.tsx'; // a cycle: read at render time only
import { aimAt, id, opened, unaim, type At } from './formwrite.ts';

const WORDS = {
  edit: (key: string) => `Edit ${key}`,
  holder: { room: 'Room', npc: 'Person', item: 'Item' } as Record<string, string>,
  spawned: 'by its spawns',
  nowhere: 'none',
  inherited: 'Written in another file: see Fields.',
  dialogue: '＋ Add conversation',
  shop: '＋ Add shop',
  unput: 'Remove placement',
  fields: 'Fields',
};
type Dir = 'npcs' | 'items';
type Doc = Record<string, unknown>;
const docs = new Map<string, Doc>(); // each source file as last read
const fresh = new Set<string>(); // the files read under the latest /story
let of: unknown; // that /story: a new one reads each file again, showing the old until then
const chosen = new Map<string, string>(); // an item's holder kind picked (by `dir:key`), until it moves

/** The pencil after a person's or item's name (`npc.<key>.name`), which opens its sheet. */
export function thingPen(key: string | undefined, open: (id: string) => void) {
  const [, kind, k] = /^(npc|item)\.(\w+)\.name$/.exec(key ?? '') ?? [];
  const id = `${kind}:${k}`;
  return k ? pen(WORDS.edit(k), () => (setPart(id, PLACED), open(id))) : undefined;
}

/** `file`'s JSON as last read; read again under a new /story, then the Book redraws. */
export function doc(file: string) {
  if (of !== known.files) (fresh.clear(), (of = known.files));
  if (!fresh.has(file)) {
    fresh.add(file);
    io.source(file)
      .then((got) => (docs.set(file, JSON.parse(got.bytes)), known.redraw()))
      .catch(() => {}); // gone or half-written since the /story: the next one reads it again
  }
  return docs.get(file);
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

const refOf = (dir: Dir, key: string) =>
  known.nodes.find((n) => n.kind === nodeOf(dir) && n.ref.endsWith(`/${key}`))?.ref;
const fileOf = (dir: Dir, key: string) => known.files[refOf(dir, key) ?? ''];
/** A `kind`'s `key` in words (loka-hcnlh.131): its name, else the key. */
export const named = (kind: string, key: string) => {
  const ref = known.nodes.find((n) => n.kind === kind && n.ref.endsWith(`/${key}`))?.ref;
  return ref ? oneName(ref, known.files, known.story, known.rooms) : key;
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
export const ownPage = (id: string, part: string) =>
  void (setPart(id, part), ask(`${id}:${part}`), known.open(id));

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
    ...(made ? partsOf(kind, made.ref, made.def, talks()) : []),
    ...some(RESTOCK, livesAt(ref, ['replenish']).length),
    ...some(RULES, livesAt(ref).length),
    ...some(QUESTS, offeredBy(ref).length),
  ];
}
/** What says where it starts: its source `d`, else the compiled game, as when only its parent says it. */
function saying(kind: Kind, key: string, d?: Doc): Doc {
  const parents = d?.extends !== undefined && where(d, dirOf(kind)).key === undefined;
  return (parents ? undefined : d) ?? compiledOf(kind, key)?.def ?? {};
}
/** The way to the area bundle that holds it (areas/<a>.json), as it has no file of its own; else undefined. */
export function inBundle(kind: Kind, key: string) {
  const file = known.story?.bundled?.[refOf(dirOf(kind), key) ?? ''];
  return file && act(WORDS.fields, () => known.open(`def:${file}`));
}
const areaOf = (file: string) => /^areas\/([^/]+)\//.exec(file)?.[1] ?? null;
const talks = () => given?.canon().dialogues as Dialogues | undefined;
function where(d: Doc, dir: Dir) {
  const at = placement(d, dir);
  return { ...at, key: plain(at.key) ? at.key.key : at.key }; // an object ref shows its key
}
const spawned = (d: Doc) =>
  d.spawn_template !== undefined || (d.location as Doc | undefined)?.in === 'template';

/** A person's or item's own page: its name and look, then its parts, one open at a time. */
function body(kind: Kind, key: string) {
  const dir = dirOf(kind);
  const file = fileOf(dir, key);
  const bundle = inBundle(kind, key);
  if (bundle) return <View style={row}>{bundle}</View>;
  const d = file && doc(file);
  const first = file && known.first(file); // read beside `d`, not after it
  if (!file || !d || first === undefined) return refusal();
  const id = `${kind}:${key}`;
  const parts = partLines(kind, key, d);
  const open = partOf(id);
  const turn = (part: string) => () => (setPart(id, part === open ? '' : part), known.redraw());
  return [
    refusal(),
    first,
    ...parts.map((p) => (
      <View key={p.id} ref={arrive(`${id}:${p.id}`)}>
        <View style={row}>{act(p.line, turn(p.id), p.id === open)}</View>
        {p.id === open && inside(p, kind, key, file, d)}
      </View>
    )),
    <View key="acts" style={row}>
      {dir === 'npcs' ? act(WORDS.dialogue, () => talk(key), undefined, `dialogue ${key}`) : null}
      {dir === 'npcs' && !parts.some((p) => p.id === 'Shop')
        ? act(WORDS.shop, () => shop(key), undefined, `shop ${key}`)
        : null}
      {ruleFor(kind, key, areaOf(file))}
      {act(WORDS.fields, () => known.open(`def:${file}`))}
    </View>,
    foot(key, file, id, referrers(file)),
  ];
}

/** What an open part shows: the holder to move it to, its dialogues, or the part's own fields. */
function inside(p: Part, kind: Kind, key: string, file: string, d: Doc): ReactNode {
  const dir = dirOf(kind);
  const dim = { ...type.small, color: ink('dim'), paddingHorizontal: space.md };
  if (p.id === PLACED) {
    const says = saying(kind, key, d);
    if (spawned(says)) return null;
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
  if (p.id === 'Conversations') return conversations(compiledOf(kind, key)!.ref);
  const own = known.first(file, p.fields);
  return own?.length ? own : <Text style={dim}>{WORDS.inherited}</Text>;
}

/** A new conversation person `key` speaks, one Undo step (talkedit.ts `talk`), standing open on their page (asked for
 * first: its compile's reload may come before the answer), saying so when it turned conversations on. */
export function talk(key: string) {
  const name = freeKey('dialogue', nodeOf('dialogues'), known.nodes, []);
  const who = refOf('npcs', key) ?? '';
  ownPage(`npc:${key}`, 'Conversations');
  // /new puts it at the root: guard.ts newRefused refuses a name any area holds
  return making(who, name, () => ed.talk(key, name).then((t) => void (t.on && turned.add(t.file))));
}

/** Shop for person `key` (audit F8.1): its Fields sheet at its shop, made first when it has none
 * (mapedit.ts `shop`: the coin and ware it lacks too, one Undo). One that extends another opens at
 * Add…, as the shop may be its parent's. */
export function shop(key: string) {
  const file = fileOf('npcs', key);
  if (!file) return;
  const d = doc(file);
  const sheet = `def:${file}`;
  const own = /(^|\/)npcs\//.test(file); // not in an area bundle, whose fields sit under its key
  if (d && !d.shop && d.extends === undefined && own) {
    const ref = refOf('npcs', key);
    const free = (kind: string) => freeKey(kind, kind, known.nodes, []);
    const item = stock(known.story?.graph.edges, ref)[0];
    const area = areaOf(file) ?? undefined;
    aimAt(file, ['shop']);
    opened.add(id({ file } as At, ['shop']));
    const make = { file, key, area, item, commerce: COMMERCE };
    return void run(() =>
      keptOpen(known.open, sheet, () =>
        ed.shop({ ...make, free: { item: free('item'), resource: free('resource') } }),
      ).catch((e) => {
        if (!(e instanceof TypeError)) unaim(id({ file } as At, ['shop'])); // refused: no shop to scroll to
        throw e;
      }),
    );
  }
  if (d?.shop) (aimAt(file, ['shop']), opened.add(id({ file } as At, ['shop'])));
  else opened.add(id({ file } as At, ['+']));
  known.open(sheet);
}
const COMMERCE = CAPS.find((c) => c.key === 'commerce')!.version;

/** An item's holder kinds, then the holder field: a pick of the keys of that kind the file may
 * name, a press or an exact key moving it there. */
function holderForm(dir: Dir, key: string, file: string, now: { kind: string; key?: unknown }) {
  const holder = chosen.get(`${dir}:${key}`) ?? now.kind;
  const keys = choices(holder, reachable(known.nodes, known.story, file)).filter(
    (k) => holder !== 'item' || k !== key, // not inside itself (CONTAINMENT_CYCLE)
  );
  const move = (v: string, busy: string) =>
    run(() => ed.put(file, dir, holder, v).then(() => void chosen.delete(`${dir}:${key}`)), busy);
  return [
    dir === 'items' ? (
      <View key="kinds" style={row}>
        {['room', 'npc', 'item'].map((k) =>
          act(
            WORDS.holder[k],
            () => (chosen.set(`${dir}:${key}`, k), known.redraw()),
            undefined,
            k,
            k === holder, // the picked kind, said to a screen reader too
          ),
        )}
      </View>
    ) : null,
    <View key="holder" style={{ paddingHorizontal: space.md /* mutate-skip: layout */ }}>
      {field(
        `put:${dir}:${key}:${holder}`,
        WORDS.holder[holder],
        holder === now.kind ? String(now.key ?? '') : '',
        {
          kind: holder,
          ...ordered(holder, keys, known.nodes, known.story, known.rooms, known.here()),
        },
        move,
      )}
    </View>,
  ];
}

for (const kind of ['npc', 'item'] as const)
  sheets[kind] = {
    title: (key) => named(kind, key),
    body: (key) => [inspected(fileAt(kind, key), refOf(dirOf(kind), key)), body(kind, key)],
    file: (key) => fileAt(kind, key),
  };

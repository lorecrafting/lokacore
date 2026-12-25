// A spawn's own fields (docs/design/build-open-page.md, The editors: Spawns; slice 15): who comes, the room they come in
// at and the one they walk to, each picked from what compiles (kernel/ts/play/spawns.ts); generic.tsx draws the rest.
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import {
  beside,
  carried,
  fleeing,
  open,
  remains,
  spawnable,
  startsIn,
} from '../../../../kernel/ts/play/spawns.ts';
import { choices, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { ownCaption } from './captions.ts';
import { block, LABEL } from './form.tsx';
import { id, send, type At, type Block, type Obj, type Ops } from './formwrite.ts';
import { given } from './given.ts';
import { known } from './known.ts';
import { ordered, refOf } from './refs.ts';
import { ed, io, run } from './roomedit.tsx';
import { names } from './sentencepick.tsx';
import { field } from './world.tsx';

const WORDS = {
  door: (room: string) => `Not ${room}: there is a door between.`,
  way: (room: string) => `Not ${room}: there is no way straight back.`,
  alone: 'No room is joined to this one both ways without a door.',
  nobody:
    'Nobody here can be spawned yet: that takes hit points, an attack and “spawn template” on in their fields.',
  nest: 'Only rooms on its way to where it brings things.',
  placed: 'One that stands in a room is taken from there: each of them has its own.',
  only: (what: string) =>
    `Only this spawn uses ${what}. If you pick another, place it somewhere or delete it.`,
  shared: (who: string) => `Another spawn brings ${who} in here, so the room stays.`,
};
const dim = (words: string) => (
  <Text key={words} style={{ ...type.small, color: ink('dim'), paddingBottom: space.sm }}>
    {words}
  </Text>
);
const roomName = (key: string) => names('room', key) ?? key;
type Npc = { room?: { key: string } } & Obj;
type Canon = {
  npcs?: Record<string, Npc>;
  items?: Record<string, Obj>;
  populations?: Record<string, Record<'npc' | 'item' | 'corpse', { key: string } | undefined>>;
  world?: { death?: Record<string, unknown> };
};
const canon = () => given?.canon() as unknown as Canon | undefined;
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
export const personOf = (key: unknown) =>
  Object.entries(canon()?.npcs ?? {}).find(([ref]) => keyOf(ref) === key);

const personFile = (key: unknown) => known.files[personOf(key)?.[0] ?? ''];
/** The game's other spawns than `at`'s. */
const others = (at: At) => {
  const own = refOf(at.file, known.files);
  return Object.entries(canon()?.populations ?? {}).flatMap(([ref, p]) => (ref === own ? [] : [p]));
};

/** A long pick of `keys`, by name: `to` its write of the spawn, `also` another file's, in the same gesture. */
function pick(
  at: At,
  k: string,
  kind: string,
  value: unknown,
  keys: string[],
  to: (key: string) => Ops,
  also?: (key: string) => { file?: string; path: string; value: unknown } | undefined,
) {
  const by = ordered(kind, keys, known.nodes, known.story, known.rooms, known.here());
  const apart = (key: string) => (also?.(key) && kind === 'item' ? 1 : 0); // a template before one standing in a room
  const said = { kind, ...by, keys: by.keys.sort((x, y) => apart(x) - apart(y)) };
  const name = ownCaption(at.kind, [k]) ?? k;
  return field(id(at, [k]), name, String(value ?? ''), said, (key, busy) => {
    const more = also?.(key);
    if (!more?.file) return send(at, to(key), undefined, busy);
    const [file, ops] = [more.file, [{ path: [more.path], value: more.value }]];
    return run(async () => {
      const { sha256 } = await io.source(file);
      return at.gate?.(to(key)) ?? ed.change([at.file, at.was, to(key)], [file, sha256, ops]);
    }, busy);
  });
}
/** The rooms of a spawn that comes in at `home`: the first of `was`, its rooms before, it may still walk to, else the first
 * it may. */
const rooms = (home: string, ...was: string[]) => {
  const near = open(known.rooms, home);
  return [home, was.find((r) => near.includes(r)) ?? near[0]!];
};

/** Spawn `doc`'s rooms: where it comes in, and the other of its two. */
export function pairOf(doc: Obj) {
  const home = String(doc.home ?? '');
  if (typeof doc.area === 'string') return { home, second: doc.area }; // what a pattern asks for
  const [a, b] = Array.isArray(doc.area) ? (doc.area as string[]) : [];
  return { home, second: a === home ? b : a };
}
/** The write of `pair`, with the words it lacks for fleeing between them. */
const paired = (doc: Obj, pair: string[]) => [
  { path: ['home'], value: pair[0] },
  { path: ['area'], value: pair },
  ...fleeing(known.rooms, doc, pair),
];
/** Whether `doc` may come in at room `key`: one with a way out, and on its way to its nest where it has one. */
function serves(doc: Obj, key: string) {
  const way = (doc.scavenge as { corridor?: string[] } | undefined)?.corridor;
  return open(known.rooms, key).length > 0 && (!way || way.includes(key));
}
const may = (at: At, kind: string) => choices(kind, reachable(known.nodes, known.story, at.file));

/** Who comes. They come in where they are placed, so the rooms go with them. */
function who(at: At, doc: Obj) {
  const { home, second } = pairOf(doc);
  const placed = (key: string) => personOf(key)?.[1].room?.key ?? '';
  const keys = may(at, 'npc').filter(
    (key) => spawnable(personOf(key)?.[1]) && serves(doc, placed(key)),
  );
  if (!keys.length) return dim(WORDS.nobody);
  return pick(at, 'npc', 'npc', doc.npc, keys, (key) => {
    const room = placed(key);
    const moved = room === home ? [] : paired(doc, rooms(room, second!, home));
    return [{ path: ['npc'], value: key }, ...moved];
  });
}
/** Where they come in. The person moves with it, in the same gesture: they are placed there. */
function comesIn(at: At, doc: Obj) {
  const { home, second } = pairOf(doc);
  const key = String(doc.npc);
  if (others(at).some((p) => p.npc?.key === key))
    return [dim(roomName(home)), dim(WORDS.shared(names('npc', key) ?? key))];
  const file = personFile(key);
  if (!file) return dim(roomName(home)); // kept in its area's one file: moved there
  const keys = may(at, 'room').filter((k) => serves(doc, k));
  const to = (k: string) => paired(doc, rooms(k, second!, home));
  return [
    pick(at, 'home', 'room', home, keys, to, (k) => ({ file, path: 'room', value: k })),
    doc.scavenge ? dim(WORDS.nest) : null,
  ];
}
/** Where they walk to, and why not to the other rooms beside. */
function walksTo(at: At, doc: Obj) {
  const { home, second } = pairOf(doc);
  const near = beside(known.rooms, home);
  const free = near.flatMap((r) => (r.why ? [] : [r.key]));
  const to = (key: string) => paired(doc, [home, key]).slice(1);
  return [
    free.length ? pick(at, 'area', 'room', second, free, to) : dim(WORDS.alone),
    ...near.flatMap((r) => (r.why ? [dim(WORDS[r.why](roomName(r.key)))] : [])),
  ];
}

/** Field `k`, an item that `fits`, or that no one can tell of: one not in the game yet. It is made a template in the same
 * gesture: one no spawn names may not be one before (death.ex `template`). */
const item = (k: 'item' | 'corpse', fits: (i: Obj) => boolean) => (at: At, doc: Obj) => {
  const items = canon()?.items ?? {};
  const refAt = (key: unknown) => Object.keys(items).find((r) => keyOf(r) === key) ?? '';
  const standing = (key: string) => startsIn(items[refAt(key)]) === 'room';
  // one standing in a room that something else names is wanted there; one in its area's one file cannot be written here
  const movable = (ref: string) =>
    !!known.files[ref] &&
    !(known.story?.graph.edges ?? []).some((e) => e.to === ref && known.files[e.from] !== at.file);
  const keys = may(at, 'item').filter((key) => {
    const made = items[refAt(key)];
    return key === doc[k] || !made || (fits(made) && (!standing(key) || movable(refAt(key))));
  });
  const value = { in: 'template' };
  const also = (key: string) =>
    standing(key) ? { file: known.files[refAt(key)], path: 'location', value } : undefined;
  const key = String(doc[k] ?? '');
  const death = Object.values(canon()?.world?.death ?? {}) as ({ key?: string } | null)[];
  const used = [...death, ...others(at).flatMap((p) => [p.item, p.corpse])];
  return [
    pick(at, k, 'item', key, keys, (to) => [{ path: [k], value: to }], also),
    keys.some(standing) ? dim(WORDS.placed) : null,
    key && !used.some((u) => u?.key === key) ? dim(WORDS.only(names('item', key) ?? key)) : null,
  ];
};

const OWN = ['npc', 'home', 'item', 'corpse'];
/** The blocks of spawn `doc`'s own fields; none for one that names a thing by its full reference: those keep the plain form. */
export function spawnBlocks(doc: Obj): Record<string, Block> {
  const named = [...OWN.map((k) => doc[k]), ...((doc.area ?? []) as unknown[])];
  if (named.some((v) => v !== undefined && typeof v !== 'string')) return {};
  const wrap =
    (drawn: (at: At, doc: Obj) => ReactNode): Block =>
    (at, path, node, value, removable) => {
      const goes = removable && (path[0] !== 'item' || !!doc.scavenge); // it needs one, unless it picks things up
      const name = <Text style={LABEL}>{ownCaption(at.kind, path)}</Text>; // never folded, as a list would be
      return block(at, path, node, value, goes, () => drawn(at, doc), name);
    };
  const [holds, leaves] = [wrap(item('item', carried)), wrap(item('corpse', remains))];
  return { npc: wrap(who), home: wrap(comesIn), area: wrap(walksTo), item: holds, corpse: leaves };
}

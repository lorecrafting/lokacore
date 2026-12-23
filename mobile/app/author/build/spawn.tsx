// A spawn's own fields (docs/design/build-open-page.md, The editors: Spawns; slice 15): who comes, the room they come in
// at and the one they walk to, each picked from what compiles (kernel/ts/play/spawns.ts); generic.tsx draws the rest.
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { beside, carried, open, remains, spawnable } from '../../../../kernel/ts/play/spawns.ts';
import { choices, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { ownCaption } from './captions.ts';
import { block, LABEL } from './form.tsx';
import { id, send, type At, type Block, type Obj, type Ops } from './formwrite.ts';
import { given } from './given.ts';
import { known } from './known.ts';
import { ordered } from './refs.ts';
import { ed, io, run } from './roomedit.tsx';
import { names } from './sentencepick.tsx';
import { field } from './world.tsx';

const WORDS = {
  door: (room: string) => `Not ${room}: there is a door between.`,
  way: (room: string) => `Not ${room}: there is no way straight back.`,
  alone: 'No room is joined to this one both ways without a door.',
  nobody:
    'Nobody here can be spawned yet: that takes hit points, an attack and “spawn template” on in their fields.',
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
  populations?: Record<string, { npc: { key: string } }>;
};
const canon = () => given?.canon() as unknown as Canon | undefined;
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
const personOf = (key: unknown) =>
  Object.entries(canon()?.npcs ?? {}).find(([ref]) => keyOf(ref) === key);

/** A long pick of `keys`, by name. */
function pick(
  at: At,
  k: string,
  kind: string,
  value: unknown,
  keys: string[],
  to: (key: string) => Ops,
) {
  const by = ordered(kind, keys, known.nodes, known.story, known.rooms, known.here());
  const said = { kind, ...by };
  return field(id(at, [k]), k, String(value ?? ''), said, (key, busy) =>
    send(at, to(key), undefined, busy),
  );
}
/** The rooms of a spawn that comes in at `home`: the first of `was`, its rooms before, it may still walk to, else the first
 * it may. */
const rooms = (home: string, ...was: string[]) => {
  const may = open(known.rooms, home);
  return [home, was.find((r) => may.includes(r)) ?? may[0]];
};

/** Spawn `doc`'s rooms: where it comes in, and the other of its two. */
function pairOf(doc: Obj) {
  const [a, b] = (doc.area ?? []) as string[];
  const home = String(doc.home ?? '');
  return { home, second: a === home ? b : a };
}
const may = (at: At, kind: string) => choices(kind, reachable(known.nodes, known.story, at.file));

/** Who comes. They come in where they are placed, so the rooms go with them. */
function who(at: At, doc: Obj) {
  const { home, second } = pairOf(doc);
  const placed = (key: string) => personOf(key)?.[1].room?.key ?? '';
  const keys = may(at, 'npc').filter(
    (key) => spawnable(personOf(key)?.[1]) && open(known.rooms, placed(key)).length > 0,
  );
  if (!keys.length) return dim(WORDS.nobody);
  return pick(at, 'npc', 'npc', doc.npc, keys, (key) => {
    const room = placed(key);
    const moved = [
      { path: ['home'], value: room },
      { path: ['area'], value: rooms(room, second!, home) },
    ];
    return [{ path: ['npc'], value: key }, ...(room === home ? [] : moved)];
  });
}
/** Where they come in. The person moves with it, in the same gesture: they are placed there. */
function comesIn(at: At, doc: Obj) {
  const { home, second } = pairOf(doc);
  const key = String(doc.npc);
  const plans = Object.values(canon()?.populations ?? {}).filter((p) => p.npc.key === key);
  if (plans.length > 1) return [dim(roomName(home)), dim(WORDS.shared(names('npc', key) ?? key))];
  const file = known.files[personOf(key)?.[0] ?? ''];
  if (!file) return dim(roomName(home)); // kept in its area's one file: moved there
  const keys = may(at, 'room').filter((k) => open(known.rooms, k).length > 0);
  const by = ordered('room', keys, known.nodes, known.story, known.rooms, known.here());
  const move = async (to: string) => {
    const npc = await io.source(file);
    const plan = [
      { path: ['home'], value: to },
      { path: ['area'], value: rooms(to, second!, home) },
    ];
    const place = [{ path: ['room'], value: to }];
    return ed.change([at.file, at.was, plan], [file, npc.sha256, place]);
  };
  return field(id(at, ['home']), 'home', home, { kind: 'room', ...by }, (to, busy) =>
    run(() => move(to), busy),
  );
}
/** Where they walk to, and why not to the other rooms beside. */
function walksTo(at: At, doc: Obj) {
  const { home, second } = pairOf(doc);
  const near = beside(known.rooms, home);
  const free = near.flatMap((r) => (r.why ? [] : [r.key]));
  const to = (key: string) => [{ path: ['area'], value: [home, key] }];
  return [
    free.length ? pick(at, 'area', 'room', second, free, to) : dim(WORDS.alone),
    ...near.flatMap((r) => (r.why ? [dim(WORDS[r.why](roomName(r.key)))] : [])),
  ];
}

/** Field `k`, an item that `serves`. */
const item = (k: string, serves: (i: Obj | undefined) => boolean) => (at: At, doc: Obj) => {
  const items = canon()?.items ?? {};
  const made = (key: string) => items[Object.keys(items).find((r) => keyOf(r) === key) ?? ''];
  const keys = may(at, 'item').filter((key) => key === doc[k] || serves(made(key)));
  return pick(at, k, 'item', doc[k], keys, (key) => [{ path: [k], value: key }]);
};

/** The blocks of spawn `doc`'s own fields. */
export function spawnBlocks(doc: Obj): Record<string, Block> {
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

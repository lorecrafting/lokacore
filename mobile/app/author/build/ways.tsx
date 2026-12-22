// The ways out on the page (docs/design/build-open-page.md, The page; slice 3): in Build the footer's
// small map stands in a cross of the rooms its exits lead to. A side opens under the cross: a way with its
// door, lock and return; an empty side with a new room there, or one picked by name. The gestures are the
// Room sheet's (roomedit.tsx).
import type { ReactNode } from 'react';
import { Pressable, Text, TextInput, View, type ViewStyle } from 'react-native';
import { grows, STEP, type MapRoom } from '../../../../kernel/ts/play/map.ts';
import { BACK, freeKey } from '../../../../kernel/ts/play/mapedit.ts';
import { size, space, type } from '../../book/tokens.ts';
import { ink, inRow } from './build.ts';
import { exitActs } from './exits.tsx';
import { RULED } from './fieldstyle.ts';
import { CONTROL } from './pane.tsx';
import { find, known, named } from './room.tsx';
import { ed, openNamed, refusal, row, run } from './roomedit.tsx';
import { act, greyed, rare } from './sheet.tsx';
import { goTo } from './story.tsx';

const WORDS = {
  // `mark`, as the side shows it: a spoken name holds the words seen
  leads: (dir: string, to: string, mark = '') =>
    `${cap(dir)} leads to ${to}${mark && `, ${mark}`}.`,
  empty: (dir: string) => `No exit ${dir}.`,
  noBack: 'One-way exit.',
  door: 'a door',
  oneWay: 'one way',
  go: 'Go there',
  grow: 'New room',
  find: 'or a room by name',
  none: 'No room by that name.',
  join: 'join', // its Undo's name
  taken: (dir: string, to: string) => `its exit ${dir} leads to ${to}`,
  close: 'Close',
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const SHOWN = 5; // rooms a typed name offers: never the whole list
const KEPT = 'loka-build-way'; // the open side: a gesture's compile reloads the Book
let typed = ''; // the name being looked for

const opened = () => globalThis.sessionStorage?.getItem(KEPT) ?? '';
function turn(id: string) {
  typed = '';
  globalThis.sessionStorage?.setItem(KEPT, opened() === id ? '' : id);
  known.redraw();
}
const exitOf = (r: MapRoom, dir: string) => r.exits.find((e) => e.dir === dir);
const back = (r: MapRoom, dir: string, to?: MapRoom) =>
  !!to?.exits.some((e) => e.dir === BACK[dir] && e.to === r.key);
const nameOf = (key: string) => {
  const r = find(key);
  return r ? named(r) : key;
};

/** One side of the cross: the room it leads to over what stands on the way, or the bare direction, dashed. */
function side(r: MapRoom, dir: string, look: ViewStyle = {}) {
  const e = exitOf(r, dir);
  const id = `${r.key}:${dir}`;
  const on = opened() === id;
  const mark = e?.barrier ? WORDS.door : !e || back(r, dir, find(e.to)) ? '' : WORDS.oneWay;
  return (
    <Pressable
      key={dir}
      accessibilityRole="button"
      accessibilityLabel={e ? WORDS.leads(dir, nameOf(e.to), mark) : WORDS.empty(dir)}
      accessibilityState={{ expanded: on }}
      onPress={() => turn(id)}
      style={{ ...CONTROL, ...look }}
    >
      <Text
        numberOfLines={2}
        style={{
          ...type.small,
          color: ink(e || on ? 'fg' : 'dim'),
          textDecorationLine: type.named.textDecorationLine,
          textDecorationStyle: e ? 'solid' : 'dashed',
          textDecorationColor: on ? ink('fg') : ink('line'),
        }}
      >
        {e ? nameOf(e.to) : dir}
      </Text>
      {mark ? <Text style={{ ...type.label, color: ink('dim') }}>{mark}</Text> : null}
    </Pressable>
  );
}

const line = (words: string) => (
  <Text key={words} style={{ ...inRow, paddingHorizontal: space.md }}>
    {words}
  </Text>
);
/** A way that stands: where it leads, and its acts. */
function way(r: MapRoom, dir: string, to: string) {
  const { barrier } = exitOf(r, dir)!;
  const there = find(to);
  const file = Object.entries(known.files).find(([ref]) =>
    ref.endsWith(`:barrier/${barrier}`),
  )?.[1];
  return [
    line(
      [WORDS.leads(dir, nameOf(to)), !back(r, dir, there) && WORDS.noBack]
        .filter(Boolean)
        .join(' '),
    ),
    <View key="acts" style={row}>
      {act(WORDS.go, () => goTo(to))}
      {barrier && file ? act(cap(WORDS.door), () => known.open(`def:${file}`)) : null}
      {/* a door shuts out another and One-way (mapedit.ts): Remove is left, the last */}
      {exitActs(r, dir, known.rooms, known.nodes).slice(barrier ? -1 : 0)}
      {rare(WORDS.close, () => turn(opened()))}
    </View>,
  ];
}
/** The rooms an empty side offers: those the typed name finds, else the one the map has on that cell. */
function offered(r: MapRoom, dir: string) {
  const asked = typed.trim().toLowerCase();
  if (asked)
    return known.rooms.filter(
      (o) => o.key !== r.key && [named(o), o.key].some((w) => w.toLowerCase().includes(asked)),
    );
  const [x, y, z] = STEP[dir];
  const on = (o: MapRoom) =>
    r.at && o.at && o.at.x === r.at.x + x && o.at.y === r.at.y + y && o.at.z === r.at.z + z;
  return known.rooms.filter(on);
}
/** An empty side: a new room there, or one that stands already. */
function free(r: MapRoom, dir: string) {
  const found = offered(r, dir);
  const grow = async () =>
    openNamed(await ed.grow(r, dir, freeKey('room', 'room', known.nodes, [])), known.open);
  return [
    line(WORDS.empty(dir)),
    <View key="new" style={row}>
      {!r.at || grows(r, known.rooms).includes(dir) ? act(WORDS.grow, () => void run(grow)) : null}
      <TextInput
        key={`${r.key}:${dir}`}
        defaultValue={typed}
        placeholder={WORDS.find}
        placeholderTextColor={ink('dim')}
        accessibilityLabel={WORDS.find}
        onChangeText={(v) => ((typed = v), known.redraw())}
        style={{ ...inRow, flex: 1, ...RULED }} // mutate-skip: layout
      />
      {rare(WORDS.close, () => turn(opened()))}
    </View>,
    <View key="found" style={row}>
      {found.slice(0, SHOWN).map((o) => {
        const taken = exitOf(o, BACK[dir]); // the way back needs that side of it free
        return taken
          ? greyed(named(o), WORDS.taken(BACK[dir], nameOf(taken.to)), o.key)
          : act(
              named(o),
              () => void run(() => ed.link(r, dir, o), '', WORDS.join),
              undefined,
              o.key,
            );
      })}
      {typed.trim() && !found.length ? line(WORDS.none) : null}
    </View>,
  ];
}

const OPEN = {
  borderTopWidth: size.rule,
  borderColor: ink('line'),
  paddingTop: space.md,
  rowGap: space.sm,
} as const;
const ROW = { flexDirection: 'row', alignItems: 'center', columnGap: space.md } as const;
const MIDDLE = { ...ROW, zIndex: 1 } as const; // the zoomed map covers the names above and below it
const HALF = { flex: 1, minWidth: 0 } as const; // the map stays in the middle whatever the names' lengths
/** The cross around the footer's `map` while Build is on, in a room the last /story knows; else undefined. */
export function ways(map: ReactNode, here = known.here()) {
  const r = find(here);
  if (!r) return undefined;
  const dir = opened().startsWith(`${r.key}:`) ? opened().slice(r.key.length + 1) : '';
  const to = exitOf(r, dir)?.to;
  return (
    <View testID="loka-ways">
      <View style={{ alignItems: 'center' }}>{side(r, 'north', { alignItems: 'center' })}</View>
      <View style={MIDDLE}>
        <View style={{ ...HALF, alignItems: 'flex-end' }}>{side(r, 'west')}</View>
        {map}
        <View style={{ ...HALF, alignItems: 'flex-start' }}>{side(r, 'east')}</View>
      </View>
      <View style={{ ...ROW, alignItems: 'flex-start' }}>
        <View style={{ ...HALF, alignItems: 'flex-end' }}>{side(r, 'up')}</View>
        {side(r, 'south', { alignItems: 'center', minWidth: size.minimap })}
        <View style={{ ...HALF, alignItems: 'flex-start' }}>{side(r, 'down')}</View>
      </View>
      {dir ? (
        <View key="open" style={OPEN}>
          {refusal()}
          {to ? way(r, dir, to) : free(r, dir)}
        </View>
      ) : null}
    </View>
  );
}

// The ways out on the page (docs/system/book-ui.md, The ways out): in Build the footer's
// small map stands in a cross of the rooms its exits lead to. A side opens under the cross: a way with its
// door, lock and return; an empty side with a new room there, or one picked by name. The gestures are
// exits.tsx's and roomedit.tsx's.
import type { ReactNode } from 'react';
import { Pressable, Text, TextInput, View, type ViewStyle } from 'react-native';
import type { Walk } from '../../book/Text.tsx';
import { grows, STEP, type MapRoom } from '../../../../kernel/ts/play/map.ts';
import { BACK, freeKey, keyOf, untaken } from '../../../../kernel/ts/play/mapedit.ts';
import { buildType, size, space, type } from '../../book/tokens.ts';
import { ink, inRow } from './build.ts';
import { exitActs } from './exits.tsx';
import { RULED } from './fieldstyle.ts';
import { drafts } from './formwrite.ts';
import { enterTray } from './focus.ts';
import { CONTROL } from './pane.tsx';
import { openIn, opened, turn } from './one.ts';
import { find, held, known, named } from './known.ts';
import { doorNamed } from './leads.ts';
import { note } from './note.tsx';
import { ed, openNamed, refusal, row, run, runNew } from './roomedit.tsx';
import { act, greyed, rare } from './sheet.tsx';
import { goTo } from './story.tsx';

const WORDS = {
  // `mark`, as the side shows it: a spoken name holds the words seen
  leads: (dir: string, to: string, mark = '') =>
    `${cap(dir)} leads to ${to}${mark && `, ${mark}`}.`,
  empty: (dir: string) => `No exit ${dir}.`,
  noBack: 'One-way exit.',
  door: 'a door',
  through: (door: string) => `through ${door}`,
  oneWay: 'one way',
  walk: 'Walk there',
  unseen: 'the player does not see this way',
  go: 'Go there',
  passes: 'Go there passes the door, locked or not.',
  grow: 'New room',
  find: 'or a room by name',
  called: (name: string) => `New room “${name}”`,
  none: 'No room by that name.',
  self: 'That is this room.',
  join: 'join', // its Undo's name
  taken: (dir: string, to: string) => `its exit ${dir} leads to ${to}`,
  close: 'Close',
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const SHOWN = 5; // rooms a typed name offers: never the whole list
const typed = () => drafts.get('way') ?? ''; // the name being looked for
const press = (id: string) => (drafts.delete('way'), turn(id));
/** Escape in an empty side's field: as `Close`, the focus on the side it stood under. */
function shuts(e: { nativeEvent: { key: string }; target: unknown }) {
  if (e.nativeEvent.key !== 'Escape') return;
  const cross = (e.target as Element).closest('[data-testid="loka-ways"]');
  cross?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
  press(opened());
}
const exitOf = (r: MapRoom, dir: string) => r.exits.find((e) => e.dir === dir);
const back = (r: MapRoom, dir: string, to?: MapRoom) =>
  !!to?.exits.some((e) => e.dir === BACK[dir] && e.to === r.key);
const nameOf = (key: string) => {
  const r = find(key);
  return r ? named(r) : key;
};
/** The door in a way, as its card and the cross say it: by its name, else as a door; and its file. */
function doorOf(barrier?: string) {
  if (!barrier) return undefined;
  const [ref, file] =
    Object.entries(known.files).find(([k]) => k.endsWith(`:barrier/${barrier}`)) ?? [];
  const name = ref && doorNamed(ref, '');
  return { file, called: name || WORDS.door, mark: name ? WORDS.through(name) : WORDS.door };
}

/** One side of the cross: the room it leads to over what stands on the way, or the bare direction, dashed. */
function side(r: MapRoom, dir: string, look: ViewStyle = {}) {
  const e = exitOf(r, dir);
  const id = `${r.key}:${dir}`;
  const on = opened() === id;
  const mark = doorOf(e?.barrier)?.mark ?? (!e || back(r, dir, find(e.to)) ? '' : WORDS.oneWay);
  return (
    <Pressable
      key={dir}
      accessibilityRole="button"
      accessibilityLabel={e ? WORDS.leads(dir, nameOf(e.to), mark) : WORDS.empty(dir)}
      aria-expanded={on}
      accessibilityState={{ expanded: on }}
      onPress={() => press(id)}
      style={{ ...CONTROL, ...look }}
    >
      <Text
        numberOfLines={2}
        style={{
          ...buildType.note,
          color: ink(e || on ? 'fg' : 'dim'),
          textDecorationLine: type.named.textDecorationLine,
          textDecorationStyle: e ? 'solid' : 'dashed',
          textDecorationColor: on ? ink('fg') : ink('line'),
        }}
      >
        {e ? nameOf(e.to) : dir}
      </Text>
      {mark ? <Text style={{ ...buildType.hint, color: ink('dim') }}>{mark}</Text> : null}
    </Pressable>
  );
}

const line = (words: string) => (
  <Text key={words} style={{ ...inRow, paddingHorizontal: space.md }}>
    {words}
  </Text>
);
/** A way that stands: where it leads, and its acts. `walk`: the player's own move there (book/Footer.tsx). */
function way(r: MapRoom, dir: string, to: string, walk?: Walk) {
  const door = doorOf(exitOf(r, dir)!.barrier);
  const go = walk?.(dir);
  const there = find(to);
  return [
    line(
      [WORDS.leads(dir, nameOf(to), door?.mark), !back(r, dir, there) && WORDS.noBack]
        .filter(Boolean)
        .join(' '),
    ),
    door ? (
      <View key="passes" style={{ paddingHorizontal: space.md }}>
        {note(WORDS.passes)}
      </View>
    ) : null,
    <View key="acts" style={row}>
      {walk ? (go ? act(WORDS.walk, go) : greyed(WORDS.walk, WORDS.unseen, 'walk')) : null}
      {act(WORDS.go, () => goTo(to))}
      {door?.file
        ? act(cap(door.called), () => known.open(`def:${door.file}`), undefined, 'door')
        : null}
      {/* a door shuts out another and One-way (mapedit.ts): Remove is left, the last */}
      {exitActs(r, dir, known.rooms, known.nodes).slice(door ? -1 : 0)}
      {rare(WORDS.close, () => press(opened()))}
    </View>,
  ];
}
/** The rooms an empty side offers: those the typed name finds, else the one the map has on that cell. */
function offered(r: MapRoom, dir: string) {
  const asked = typed().trim().toLowerCase();
  if (asked)
    return known.rooms.filter(
      (o) => o.key !== r.key && [named(o), o.key].some((w) => w.toLowerCase().includes(asked)),
    );
  const [x, y, z] = STEP[dir];
  const on = (o: MapRoom) =>
    r.at && o.at && o.at.x === r.at.x + x && o.at.y === r.at.y + y && o.at.z === r.at.z + z;
  return known.rooms.filter(on);
}
/** Makes room `name` `dir` of `r`; resolves its key: past one that stands, also where only its file does (one the last
 * compile did not take). */
async function called(r: MapRoom, dir: string, name: string) {
  const rooms = held().filter((t) => t.dir === 'rooms');
  const taken = [...known.rooms, ...rooms].map((o) => o.key);
  for (let tries = 0; ; tries++) {
    const key = untaken(keyOf(name, 'room'), taken);
    try {
      await ed.grow(r, dir, key, name);
      return key;
    } catch (e) {
      if (tries > 8 || !/ exists/.test(String(e))) throw e; // mutate-skip: a bound on tries
      taken.push(key);
    }
  }
}
/** Makes a room `dir` of `r`: one called as typed opens as its page, one with no name yet at its name. */
const grow = (r: MapRoom, dir: string) => () =>
  void runNew(async () => {
    const name = typed().trim();
    const key = name ? await called(r, dir, name) : freeKey('room', 'room', known.nodes, []);
    const file = name ? known.made[`room:${key}`] : await ed.grow(r, dir, key);
    openNamed(key, file, known.open, name && 'description'); // the first still to write
    drafts.delete('way');
  });
const join = (r: MapRoom, dir: string, o: MapRoom) => () =>
  void run(() => ed.link(r, dir, o), '', WORDS.join);
/** A room found, to join there; greyed where the way back has no side free. */
function joins(r: MapRoom, dir: string, o: MapRoom) {
  const taken = exitOf(o, BACK[dir]);
  return taken
    ? greyed(named(o), WORDS.taken(BACK[dir], nameOf(taken.to)), o.key)
    : act(named(o), join(r, dir, o), undefined, o.key);
}
/** An empty side: a new room there, or one that stands already, by name; a name of none is a new room's. */
function free(r: MapRoom, dir: string) {
  const found = offered(r, dir);
  const name = typed().trim();
  const may = !r.at || grows(r, known.rooms).includes(dir);
  const is = known.rooms.some((o) => named(o).toLowerCase() === name.toLowerCase());
  const offers = found.filter((o) => !exitOf(o, BACK[dir])).map((o) => join(r, dir, o));
  if (may && !is) offers.push(grow(r, dir));
  return [
    line(WORDS.empty(dir)),
    <View key="new" style={row}>
      {may && !name ? act(WORDS.grow, grow(r, dir)) : null}
      <TextInput
        key={`${r.key}:${dir}`}
        defaultValue={typed()}
        placeholder={WORDS.find}
        placeholderTextColor={ink('dim')}
        accessibilityLabel={WORDS.find}
        onChangeText={(v) => (drafts.set('way', v), known.redraw())}
        onKeyPress={shuts}
        onSubmitEditing={() => offers.length === 1 && offers[0]!()} // Enter does what the only press would
        style={{ ...inRow, flex: 1, ...RULED }} // mutate-skip: layout
      />
      {rare(WORDS.close, () => press(opened()))}
    </View>,
    <View key="found" style={row}>
      {found.slice(0, SHOWN).map((o) => joins(r, dir, o))}
      {name && !found.length ? line(is ? WORDS.self : WORDS.none) : null}
      {name && may && !is ? act(WORDS.called(name), grow(r, dir), undefined, 'called') : null}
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
/** The cross of room `here`'s ways out, around the footer's `map` on its page, around nothing on the room's own.
 * `walk`: on the Book's page. */
export function ways(map: ReactNode, here?: string, walk?: Walk) {
  const r = find(here);
  if (!r) return undefined;
  const dir = openIn(r.key) in BACK ? openIn(r.key) : ''; // else a person's, an item's or Add's (here.tsx)
  const to = exitOf(r, dir)?.to;
  return (
    <View testID="loka-ways">
      <View style={{ alignItems: 'center' }}>{side(r, 'north', { alignItems: 'center' })}</View>
      <View style={MIDDLE}>
        <View style={{ ...HALF, alignItems: 'flex-end' }}>{side(r, 'west')}</View>
        {map ?? <View style={{ width: space.lg }} /* mutate-skip: layout */ />}
        <View style={{ ...HALF, alignItems: 'flex-start' }}>{side(r, 'east')}</View>
      </View>
      <View style={{ ...ROW, alignItems: 'flex-start' }}>
        <View style={{ ...HALF, alignItems: 'flex-end' }}>{side(r, 'up')}</View>
        {side(r, 'south', { alignItems: 'center', minWidth: size.minimap })}
        <View style={{ ...HALF, alignItems: 'flex-start' }}>{side(r, 'down')}</View>
      </View>
      {dir ? (
        <View
          key={dir}
          ref={enterTray}
          {...({ dataSet: { spot: opened() } } as object)}
          style={OPEN}
        >
          {refusal()}
          {to ? way(r, dir, to, walk) : free(r, dir)}
        </View>
      ) : null}
    </View>
  );
}

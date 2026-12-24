// People and things open in place (docs/design/build-open-page.md, The page; slice 4): in Build each name in
// the page's list has a pencil, and under its sentence stands what it opened: the name and look to write, a line
// for each part, each opening the own page (thing.tsx) there. Under the list, the room's Add, then
// its other descriptions (seeas.tsx), what lives here (homes.tsx) and About this room (about.tsx). One stands open (one.ts).
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { space, type } from '../../book/tokens.ts';
import { ink, standing } from './build.ts';
import { given } from './given.ts';
import { openIn, opened, opens, turn } from './one.ts';
import { day } from './day.tsx';
import { about } from './about.tsx';
import { happens } from './homes.tsx';
import { find, held, known } from './known.ts';
import { pen } from './room.tsx';
import { addTo, refusal, row, type Template } from './roomedit.tsx';
import { others } from './seeas.tsx';
import { act, rare } from './sheet.tsx';
import {
  compiledOf,
  editing,
  fileAt,
  inBundle,
  named,
  partLines,
  ownPage,
  pageOf,
  type Kind,
} from './thing.tsx';

const WORDS = {
  add: 'Add a person or item',
  npcs: 'Person',
  items: 'Item',
  more: 'Add…',
  close: 'Close',
  notYet: (key: string) => `${key} is not in the game yet: see Checks.`,
};

/** The definition a spawn made entity `id` from, by its name's text key; none when two would do. */
function spawnedAs(id: string) {
  const { npcs, items } = (given?.canon() ?? {}) as Record<
    string,
    Record<string, { name?: string }>
  >;
  const name = given?.game.view().view?.entities.find((e) => e.id === id)?.name;
  const made = Object.entries({ ...npcs, ...items }).filter(
    ([r, d]) => d.name === name && !(r in given!.game.entityIds()),
  );
  return name && made.length === 1 ? made[0][0] : undefined;
}

/** What entity `id` is, `npc:<key>` or `item:<key>`; none for what no file here defines (another player). */
function madeFrom(id: string) {
  const ids = given?.game.entityIds() ?? {};
  const ref = Object.keys(ids).find((r) => ids[r] === id) ?? spawnedAs(id);
  const [, kind, key] = /:(npc|item)\/(\w+)$/.exec(ref ?? '') ?? [];
  return kind && compiledOf(kind as Kind, key!) ? `${kind}:${key}` : undefined;
}

/** The pencil after the name of entity `id`, when a file here defines it. */
export function after(id: string): ReactNode {
  const [room, thing] = [known.here(), madeFrom(id)];
  if (!room || !thing) return undefined;
  const one = `${room}:${thing}`;
  return pen(editing(thing.split(':')[1]!), () => turn(one), undefined, opened() === one, opened() === one); // prettier-ignore
}
const TALL = 'loka-build-way-tall'; // the open block's id and height, stored: see `block`
const tall = (): [string?, number?] => JSON.parse(sessionStorage.getItem(TALL) ?? '[]');
/** What stands open, `late` while its words are read: on a reload it keeps the room it had, so
 * nothing under it moves when they come. */
function block(late: boolean, lines: ReactNode) {
  const [id, height] = tall();
  return (
    <View
      key={opened()}
      testID="loka-open"
      style={{ minHeight: late && id === opened() ? height : undefined }}
      onLayout={(e) =>
        late ||
        sessionStorage.setItem(TALL, JSON.stringify([opened(), e.nativeEvent.layout.height]))
      }
    >
      {late ? null : lines}
    </View>
  );
}
const DIM = { ...type.small, color: ink('dim'), paddingHorizontal: space.md } as const;
const shut = () => rare(WORDS.close, () => opens(''));

/** `there`: under the sentence that names it, whose pencil also shuts it. */
function thing(kind: Kind, key: string, there: boolean) {
  if (!compiledOf(kind, key)) {
    // just added or undone; the world refused or the Add cut short, it says so
    if (!standing({ diagnostics: known.said as never }) && !refusal()) return null;
    const why = (
      <Text key="why" style={DIM}>
        {WORDS.notYet(key)}
      </Text>
    );
    return block(false, [refusal(), why, shut()]);
  }
  const file = fileAt(kind, key);
  const bundle = inBundle(kind, key);
  const name = (
    <Text key="name" style={DIM}>
      {named(kind, key)}
    </Text>
  );
  if (kind === 'item' && file && !bundle)
    return block(!known.first(file), [!there && name, pageOf(kind, key), !there && shut()]);
  const words = file && known.first(file, undefined, 'page');
  const open = (part: string) => () => ownPage(`${kind}:${key}`, part);
  return block(!words && !bundle, [
    refusal(),
    // a name its file does not write (its parent's, or an area bundle holds it): only said
    !(file && known.first(file, ['name'])?.length) && name,
    <View key="words">{words}</View>,
    <View key="parts" style={row}>
      {bundle ?? partLines(kind, key).map((p) => act(p.line, open(p.id), undefined, p.id))}
      {bundle ? null : act(WORDS.more, open(''))}
      {shut()}
    </View>,
  ]);
}

/** Person, Item, then a child of each template, made in this room and left open here. */
function adds(room: string) {
  const r = find(room);
  const add = (dir: Template['dir'], up?: string) =>
    act(
      up ?? WORDS[dir],
      () =>
        r &&
        void addTo(r, dir, known.nodes, held(), (id) => opens(`${room}:${id}`), up).then(
          (ok) => ok || opened() || opens(`${room}:add`), // refused: why shows here
        ),
      undefined,
      `${dir}:${up ?? ''}`, // a template named in both kinds, or `Person`, keeps its own button
    );
  return block(!r, [
    refusal(),
    <View key="adds" style={row}>
      {add('npcs')}
      {add('items')}
      {known.held.map((t) => add(t.dir, t.key))}
      {shut()}
    </View>,
  ]);
}

/** A press on a pencil in the list, or on what it opened: the page stays where it is. */
export const still = (el: unknown) =>
  !!(el as Element | null)?.closest?.('[data-testid=loka-pen], [data-testid=loka-here]');

/** Under the sentence that names `ids`, the one of them that is open; under the page's list, one the page does not
 * name (hidden now, or just made), and the room's Add. */
export function under(ids?: string[]): ReactNode {
  const room = known.here();
  if (!room) return undefined;
  const open = openIn(room);
  const [kind, key] = open.split(':');
  const it = kind === 'npc' || kind === 'item' ? () => thing(kind, key!, !!ids) : undefined;
  const present = it && given?.game.view().view?.entities; // not one still fading as it leaves
  const at = present?.find((e) => madeFrom(e.id) === open)?.id;
  if (ids) return at && ids.includes(at) ? <View {...HERE}>{it!()}</View> : undefined;
  globalThis.sessionStorage?.setItem(ON, '');
  held(); // read before Add opens: its templates come with it
  const r = find(room);
  return (
    <View {...HERE}>
      {it ? !at && it() : kind === 'add' && adds(room)}
      <View style={row}>{act(WORDS.add, () => turn(`${room}:add`), kind === 'add')}</View>
      {others(room, () => known.open(`room:${room}`))}
      {r && [happens(r), day(r), about(r)]}
    </View>
  );
}
const ON = 'loka-build-on'; // the thing whose page the game shows, by its key: a compile gives it another id
/** The entity whose page was open before the reload a write brings; none once the room's page is drawn. */
export function wasOn() {
  const it = globalThis.sessionStorage?.getItem(ON);
  if (!it || !given) return undefined;
  const { game } = given;
  const seen = game.view().view?.entities.map((e) => e.id) ?? []; // a spawned one, which no id names
  return [...Object.values(game.entityIds()), ...seen].find((id) => madeFrom(id) === it);
}
let loaded = true;
/** As `wasOn`, for a load's first Book only: a start over or a jump opens on its room. `on`: Build is; off, it is asked too. */
export function goBack(on: boolean) {
  const first = loaded;
  loaded = false;
  return first && on ? wasOn() : undefined;
}
/** At the end of the game's own page of item `id`: what it is, and the rest of its page in Build. Its words are the page's
 * own, written where they stand (field.tsx). */
export function onItsPage(id: string): ReactNode {
  const it = madeFrom(id);
  const [kind, key] = it?.split(':') ?? [];
  globalThis.sessionStorage?.setItem(ON, it ?? '');
  return kind === 'item' && <View {...HERE}>{pageOf(kind, key!, true)}</View>;
}
const HERE = { testID: 'loka-here', style: { marginHorizontal: -space.md } }; // mutate-skip: layout

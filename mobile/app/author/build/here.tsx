// size: allow 310, a person's parts end their own page here until the quiet page of people (loka-mgcff.3)
// People and things open in place (docs/system/book-ui.md, The quiet page): the pencil beside each sentence that names some,
// and under it what the room says of each and, of the one that is open, its name, its look and a line for each part. Under
// the list, one line for the rest (behind.tsx). One stands open (one.ts).
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { size, space, type } from '../../book/tokens.ts';
import { ink, standing } from './build.ts';
import { cap, things } from '../../book/model.ts';
import { given, hasLines, madeOf, roomLine, said } from './given.ts';
import { BUSY, opened as opened$ } from './formwrite.ts';
import { ownLine } from './field.tsx';
import { behind } from './behind.tsx';
import { openIn, opened, opens, turn } from './one.ts';
import { nameOf } from './refs.ts';
import { tagged } from '../prose_rules.ts';
import { find, held, known } from './known.ts';
import { pen } from './room.tsx';
import { addTo, ed, refusal, row, run, type Template } from './roomedit.tsx';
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
  who: 'Edit who is here',
  what: 'Edit the items here',
  seen: 'Words in the room',
  line: 'Add a line for this room',
  npcs: 'Person',
  items: 'Item',
  more: 'Add…',
  close: 'Close',
  notYet: (key: string) => `${key} is not in the game yet: see Checks.`,
};

/** What entity `id` is, `npc:<key>` or `item:<key>`; none for what no file here defines (another player). */
function madeFrom(id: string) {
  const [, kind, key] = /:(npc|item)\/(\w+)$/.exec(madeOf(id)) ?? [];
  return kind && compiledOf(kind as Kind, key!) ? `${kind}:${key}` : undefined;
}

type Thing = { id: string; it: string }; // it: `npc:<key>`
/** The things `ids` are made from, one made twice once: they are written in one place. */
const thingsOf = (ids: string[]) =>
  ids
    .flatMap((id): Thing[] => [madeFrom(id)].flatMap((it) => (it ? [{ id, it }] : [])))
    .filter((t, i, all) => all.findIndex((o) => o.it === t.it) === i);
const listOf = (room: string, all: Thing[]) => `who ${room} ${all[0]!.it.split(':')[0]}`;
/** Whether the sentence that names `all` stands open: one of them does, or, of several, it was asked for. */
const isOpen = (room: string, all: Thing[]) =>
  (all.length > 1 && opened$.has(listOf(room, all))) || all.some((t) => t.it === openIn(room));
/** The pencil in the margin beside the sentence that names `ids`, when a file here defines one of them. It opens what is
 * said of them in the room; of one alone, all of it. */
export function beside(ids: string[]): ReactNode {
  const [room, all] = [known.here(), thingsOf(ids)];
  if (!room || !all.length) return undefined;
  const open = isOpen(room, all);
  const press = () => {
    opened$[open ? 'delete' : 'add'](listOf(room, all));
    if (open) return opens(all.some((t) => t.it === openIn(room)) ? '' : opened());
    opens(all.length > 1 ? opened() : `${room}:${all[0]!.it}`);
  };
  return (
    <View key="pen" style={PEN}>
      {pen(all[0]!.it.startsWith('npc') ? WORDS.who : WORDS.what, press, undefined, open, open)}
    </View>
  );
}
// beside the sentence's first line, a touch box over the margin (room.tsx's MARGIN has its drawing's place)
const PEN = {
  position: 'absolute',
  left: -space.page,
  top: (type.body.lineHeight - size.touch) / 2,
} as const; // mutate-skip: layout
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
  return block(!words && !bundle, [
    refusal(),
    // a name its file does not write (its parent's, or an area bundle holds it): only said
    !(file && known.first(file, ['name'])?.length) && name,
    <View key="words">{words}</View>,
    <View key="parts" style={row}>
      {partsOf(kind, key)}
      {shut()}
    </View>,
  ]);
}
/** A line for each part of it, and its Add…, each opening its own page there. */
function partsOf(kind: Kind, key: string): ReactNode[] {
  const open = (part: string) => () => ownPage(`${kind}:${key}`, part);
  const bundle = inBundle(kind, key);
  if (bundle) return [bundle];
  const lines = partLines(kind, key).map((p) => act(p.line, open(p.id), undefined, p.id));
  return [...lines, act(WORDS.more, open(''), undefined, 'more')];
}

/** `t`'s name, with its key only beside another here of the same name. */
function called(t: Thing, all: Thing[]) {
  const name = (of: Thing) => nameOf(refOf(of), known.story, known.rooms);
  return all.some((o) => o !== t && name(o) === name(t)) ? named(...split(t)) : name(t);
}
const split = (t: Thing) => t.it.split(':') as [Kind, string];
const refOf = (t: Thing) => compiledOf(...split(t))!.ref;
/** The file of person `id`; none for an item, or a person an area's one file holds. */
function personFile(id: string) {
  const [kind, key] = madeFrom(id)?.split(':') ?? [];
  return kind === 'npc' && !inBundle(kind, key!) ? fileAt(kind, key!) : undefined;
}
/** What the room says of entity `id`, to be written there; of a person who has no line in this room, one to add. */
function inRoom(id: string) {
  const [r, file, room] = [roomLine(id), personFile(id), find(known.here())];
  if (!r && file && room) {
    // blank: its words are written where it then stands; refused: they open, and why shows there
    const add = () =>
      void run(() => ed.lineIn(file, room, hasLines(id)), BUSY).then(
        (ok) => ok || opens(`${known.here()}:${madeFrom(id)}`),
      );
    return <View style={SEEN}>{act(WORDS.line, add, undefined, `line ${id}`)}</View>;
  }
  return (
    r && (
      <View key="line" style={SEEN}>
        <Text style={LABEL}>{WORDS.seen}</Text>
        {ownLine(r, { ...type.body, color: ink('fg') })}
      </View>
    )
  );
}
const SEEN = { paddingHorizontal: space.md, paddingBottom: space.md } as const;
const LABEL = { ...type.label, color: ink('dim') } as const;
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

const roomPages = new Set<unknown>(); // the room's page as drawn: none while another page stands in its place
/** Opens the thing here whose room line is `key`; the line's words, none when no one's here or another page is drawn. */
export function reveal(key: string) {
  const [room, here] = [known.here(), given?.game?.view().view?.entities ?? []];
  const at = here.find((e) => roomLine(e.id)?.key === key);
  const it = at && madeFrom(at.id);
  if (!room || !it || !roomPages.size) return undefined;
  if (openIn(room) !== it) opens(`${room}:${it}`);
  return roomLine(at.id)!.words;
}
/** A press on a pencil in the list, or on what it opened: the page stays where it is. */
export const still = (el: unknown) =>
  !!(el as Element | null)?.closest?.('[data-testid=loka-pen], [data-testid=loka-here]');

/** Under their sentence while it stands open, each of `all`: its name to press when there are several, what the room says
 * of it, and `whole`, all of the one that is open. */
function each(room: string, all: Thing[], whole: (t: Thing) => ReactNode) {
  if (!all.length || !isOpen(room, all)) return undefined;
  const press = (t: Thing) => {
    const run = () => (opened$.add(listOf(room, all)), turn(`${room}:${t.it}`)); // the sentence stays open as one shuts
    return act(called(t, all), run, t.it === openIn(room), t.id);
  };
  const lines = all.map((t) => roomLine(t.id)?.key); // eight logs that share a line have it once, under the first
  return (
    <View {...HERE}>
      {all.map((t, i) => (
        <View key={t.id}>
          {all.length > 1 && <View style={row}>{press(t)}</View>}
          {(!lines[i] || lines.indexOf(lines[i]) === i) && inRoom(t.id)}
          {whole(t)}
        </View>
      ))}
    </View>
  );
}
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
  if (ids) return each(room, thingsOf(ids), (t) => t.it === open && t.id === at && it!());
  globalThis.sessionStorage?.setItem(ON, '');
  held(); // read before Add opens: its templates come with it
  const r = find(room);
  let page: unknown;
  return (
    <View
      {...HERE}
      ref={(n: unknown) => void (n ? roomPages.add((page = n)) : roomPages.delete(page))}
    >
      {it && !at && it()}
      {kind === 'add' && adds(room)}
      {behind(room, r, () => (
        <View key="add" style={row}>
          {act(WORDS.add, () => turn(`${room}:add`), kind === 'add')}
        </View>
      ))}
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
/** At the end of the game's own page of `id`: what an item is, and the rest of its page in Build; a line for each part of a
 * person. The words are the page's own, written where they stand (field.tsx). */
export function onItsPage(id: string): ReactNode {
  const it = madeFrom(id);
  const [kind, key] = it?.split(':') ?? [];
  globalThis.sessionStorage?.setItem(ON, it ?? '');
  if (kind !== 'item' && kind !== 'npc') return false;
  const all =
    kind === 'item' ? pageOf(kind, key!, true) : <View style={row}>{partsOf(kind, key!)}</View>;
  return <View {...HERE}>{all}</View>;
}
/** The name's key when `shown` titles the game's own page of a person or an item: it is written there. */
export function itsTitle(shown: string) {
  const view = given?.game?.view().view;
  const keys = (view && !view.choice ? things(view) : []) // a talk waiting has its own line there (talk.tsx)
    .filter((t) => cap(tagged(t.name, said(t.name))) === cap(shown) && madeFrom(t.id))
    .map((t) => t.name);
  return new Set(keys).size === 1 ? keys[0] : undefined;
}
const HERE = { testID: 'loka-here', style: { marginHorizontal: -space.md } }; // mutate-skip: layout

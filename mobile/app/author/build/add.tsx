// The strip's Add (audit F2.3, F7.1, F8.1, F10.1; docs/system/book-ui.md#author-mode-dev-only, Build
// strip): one short list of what an author makes most, each through the path that already makes it.
// The room row is ways.tsx's `＋`, the person and item rows the page's Add (here.tsx); Conversation
// and Shop are the person's own page's, for the newest such page on the stack, else the person open
// in place; the rest are Contents' New.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { openIn } from './one.ts';
import { find, held, known } from './known.ts';
import { addTo, grows, inRow, refusal, row } from './roomedit.tsx';
import { made } from './contents.tsx';
import { shop, talk } from './person.tsx';
import { nameOf } from './refs.ts';
import { act, greyed, sheets } from './sheet.tsx';

// Builder words (agent-written, docs/design/builder-words.md).
export const WORDS = {
  add: 'Add',
  room: 'Room next to this',
  person: 'Person here',
  item: 'Item here',
  personIn: (room: string) => `Person in ${room}`,
  itemIn: (room: string) => `Item in ${room}`,
  roomBy: (room: string) => `Room next to ${room}`,
  conversation: 'Conversation',
  shop: 'Shop',
  cutscene: 'Cutscene',
  rule: 'Rule (when X happens, do Y)',
  more: 'More…',
  noRoom: 'no room loaded yet',
  noPerson: 'open a person first',
  spoken: (key: string) => `spoken by ${key}`,
  sold: (key: string) => `sold by ${key}`,
};
type Hooks = { stack: () => string[] | undefined; more: () => void };
let hooks: Hooks = { stack: () => undefined, more: () => {} };
/** Build.tsx hands in its sheet stack (the person a Conversation or Shop is for) and More…'s Contents. */
export const addWith = (given: Hooks) => void (hooks = given);

const line = (key: string, children: ReactNode) => (
  <View key={key} style={row}>
    {children}
  </View>
);
const about = (label: string, run: () => void, said: string) =>
  act(label, run, undefined, label, undefined, said);

/** The room whose page was opened last, if one stands open: the author is looking at it, wherever the player is. */
const looked = () =>
  hooks
    .stack()
    ?.findLast((id) => id.startsWith('room:'))
    ?.slice('room:'.length);
/** That room, else the Book's: a new room beside it, a new person or item in it; greyed with why when there is none. */
function roomRows() {
  const r = find(looked() ?? known.here());
  const away = r && r.key !== known.here() ? nameOf(r.ref, known.story, known.rooms) : undefined;
  const here = (label: string, dir: 'npcs' | 'items') =>
    r
      ? act(label, () => void addTo(r, dir, known.nodes, held(), known.open))
      : greyed(label, WORDS.noRoom, label);
  return [
    line('room', <Text style={inRow}>{away ? WORDS.roomBy(away) : WORDS.room}</Text>),
    r
      ? grows(r, known.nodes, known.rooms, known.open)
      : line('grow', greyed('＋', WORDS.noRoom, '＋')),
    line('here', [
      here(away ? WORDS.personIn(away) : WORDS.person, 'npcs'),
      here(away ? WORDS.itemIn(away) : WORDS.item, 'items'),
    ]),
  ];
}

/** Conversation and Shop for the newest person sheet on the stack, else the one open in place; without one both are greyed (a
 * dialogue's speaker is required, and Contents' New would bind the world's first person). */
function personRow() {
  const person = [openIn(known.here() ?? ''), ...(hooks.stack() ?? [])]
    .findLast((id) => id.startsWith('npc:'))
    ?.slice('npc:'.length);
  return line('person', [
    person
      ? about(WORDS.conversation, () => void talk(person), WORDS.spoken(person))
      : greyed(WORDS.conversation, WORDS.noPerson, WORDS.conversation),
    person
      ? about(WORDS.shop, () => shop(person), WORDS.sold(person))
      : greyed(WORDS.shop, WORDS.noPerson, WORDS.shop),
  ]);
}

sheets.add = {
  title: () => WORDS.add,
  body: () => [
    refusal(),
    ...roomRows(),
    personRow(),
    line('new', [
      act(WORDS.cutscene, () => void made('cutscene')),
      act(WORDS.rule, () => void made('reactions')),
      act(WORDS.more, () => hooks.more()),
    ]),
  ],
};

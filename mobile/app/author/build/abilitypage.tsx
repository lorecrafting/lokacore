// A spell's, an action's, a skill's and a status's own page (loka-mgcff.8; the mock-up, docs/design/build-quiet.html): the words
// the player reads there, then what it is in a few sentences whose values change in place, and what teaches or gives it.
// A status is a path, as it begins, lasts and ends. Drawn with quiet.tsx's parts alone.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { space } from '../../book/tokens.ts';
import { ability, listsOf, sourceSaid } from './ability.tsx';
import {
  actionSaid,
  calledSaid,
  eachSaid,
  lastsSaid,
  repeats,
  skillSaid,
  statusSaid,
} from './abilitysaid.ts';
import { deep } from './first.tsx';
import { addRule, afterFields } from './homes.tsx'; // a cycle: read at render time only
import { opened, type Step } from './formwrite.ts';
import { refKey } from './given.ts';
import { restKey } from './itempage.tsx'; // a cycle: read at render time only
import type { Piece } from './itemsaid.ts';
import { known } from './known.ts';
import {
  aimed,
  clocked,
  ending,
  gap,
  followsSaid,
  inShort,
  naming,
  pathsOf,
  saying,
  told,
  valueAt,
  valued,
  type Made,
} from './madepage.tsx';
import { note } from './note.tsx';
import * as quiet from './quiet.tsx';
import { row } from './roomedit.tsx';
import { both, keyOf, words } from './saidline.tsx';
import { areaOf } from './thing.tsx'; // a cycle: read at render time only
import { openTray } from './tray.ts';

const WORDS = {
  is: 'Edit what it is',
  done: 'Edit the words when it is done',
  cannot: 'Edit the words when it cannot be done',
  fails: 'Edit the words when the test fails',
  asks: 'Edit what it asks',
  learned: 'Edit the words as it is learned',
  // what stands over the words of each, but for those of an action done
  over: {
    cannot: 'When it cannot be done:',
    fails: 'When the test fails:',
    learned: 'As it is learned:',
  },
  begins: 'It begins',
  begin: 'Edit how it begins',
  while: 'While it lasts',
  tick: 'Edit what they read while it lasts',
  ends: 'It ends',
  end: 'Edit how it ends',
};

/** The words at `path`, where the definition has them, under `over`, what they are for. */
export function wordsAt(m: Made, path: Step[], label: string, over?: string) {
  const { file, f, whole } = m;
  const theirs = valueAt(whole, path);
  if (theirs === undefined) return null;
  if (aimed(m, path)) opened.add(keyOf(file, path));
  const shown = (w: string) => [over && quiet.sentence([over], false), quiet.words(w)];
  // a pattern's page changes what it asks for here, and what is made from it only reads it
  if (told(f.at, theirs) === theirs) {
    const [key, asks] = [keyOf(file, path), valueAt(f.doc, path) !== undefined];
    const open = asks && opened.has(key);
    const turn = asks ? () => openTray(open ? undefined : key) : undefined;
    const body = open ? deep(f, path) : shown(theirs as string);
    return <View key={label}>{quiet.line(label, open, turn, body)}</View>;
  }
  return <View key={label}>{words({ file, f }, path, label, shown, { theirs }).line}</View>;
}
/** Where the page says its fields: `is` in the sentence of what it is, `words` each on a line of its own, `stops` in one of its
 * path's; and `said`, the paths its other lines open. */
type Own = {
  is: string[];
  words?: string[];
  stops?: Record<string, string>;
  said?: Step[][];
  also?: Piece[][];
};
/** What it is, `about`, then what the rest of the game does with it, and the end of the page. */
export function rest(m: Made, kind: string, is: Piece[][], own: Own, drop: ReactNode) {
  const { file, ref, whole } = m;
  const { named, leads } = naming(m);
  const about = ref ? ability(kind, ref) : { from: [] };
  const all = () => (opened.add(restKey(file)), known.redraw());
  const from = about.from.map((s) => sourceSaid(s, all));
  const go = Object.assign({}, ...from.map((s) => s.go));
  const v = valued(m);
  const boxed = !!nameless(m); // its box stands over all: said here, and pressed there alone
  const also =
    whole.name === undefined && (m.unread || !('name' in m.f.props))
      ? (own.also ?? [])
      : [calledSaid(whole, boxed ? (text) => text : v, named), ...(own.also ?? [])];
  const pieces = [...is, ...followsSaid(whole, v), ...from.map((s) => s.pieces)];
  const words = own.words ?? [];
  const places = {
    ...Object.fromEntries([...own.is, 'name', 'extends'].map((k) => [k, 'is'])),
    ...Object.fromEntries(words.map((k) => [k, ''])),
    ...own.stops,
  };
  const written = [...words.map((k) => [k]), ...(own.said ?? [])].filter(
    (p) => valueAt(m.f.doc, p) !== undefined,
  );
  const said = [...pathsOf([...pieces, ...also]), ...written, ...(boxed ? [['name']] : [])];
  // a rule may wait for an action of this world; a pattern has no `ref`, and a command never completes
  const makes =
    kind === 'actions' && ref && !m.unread && whole.command === undefined
      ? [addRule(areaOf(file), { event: 'action_completed', action: refKey(ref)! })]
      : [];
  return [
    saying(m, 'is', WORDS.is, pieces, { go, leads, also }).line,
    about.none && (
      <View key="none" style={NOTE}>
        {note(about.none)}
      </View>
    ),
    afterFields(m.f.at, m.f.doc, ref),
    ending(m, { places, said, makes }, [...listsOf(about.from), drop], about.now),
  ];
}
/** Its name's box over all, while it has none to read. */
export const nameless = ({ f }: Made) =>
  told(f.at, f.doc.name) === '~' && <View key="name">{deep(f, ['name'])}</View>;

export function actionPage(m: Made, drop: ReactNode): ReactNode[] {
  const { whole } = m;
  const { named } = naming(m);
  const all = actionSaid(whole, valued(m), named, inShort, clocked);
  const target = whole.target as { kind?: string } | undefined;
  // what it is done to is its pattern's, and not known yet
  const said = m.unread && !target?.kind && whole.command === undefined ? all.slice(1) : all;
  const [done, fails] = ['success', 'failure'].map((o) => ['outcomes', o, 'narration', 'actor']);
  const spell = target?.kind === 'spell';
  const own = ['policy', 'costs', 'check', 'craft', 'duration', 'cooldown', 'command'];
  return [
    nameless(m),
    wordsAt(m, done!, WORDS.done),
    wordsAt(m, ['reason'], WORDS.cannot, WORDS.over.cannot),
    wordsAt(m, fails!, WORDS.fails, WORDS.over.fails),
    ...rest(
      m,
      'actions',
      said,
      {
        is: spell ? own : [...own, 'aliases'],
        ...{ words: ['reason'], said: [done!, fails!] },
      },
      drop,
    ),
  ];
}
export function skillPage(m: Made, drop: ReactNode): ReactNode[] {
  const said = skillSaid(m.whole, valued(m), naming(m).named);
  const is = ['profession', 'prerequisite', 'hidden', 'qualification', 'growth'];
  return [
    nameless(m),
    wordsAt(m, ['requirement'], WORDS.asks),
    wordsAt(m, ['learned'], WORDS.learned, WORDS.over.learned),
    ...rest(m, 'skills', said, { is, words: ['requirement', 'learned'] }, drop),
  ];
}
/** Part `key` of a path of `m`: the words told then, and when that is, `pieces`. */
export function stopAt(
  m: Made,
  key: string,
  head: string,
  label: string,
  pieces: Piece[],
): quiet.Stop {
  const { file, f, whole } = m;
  const path = ['narration', key];
  const theirs = valueAt(whole, path);
  if (aimed(m, path)) opened.add(keyOf(file, pieces.length ? [key] : path));
  const read = (open: boolean) =>
    theirs === undefined ? null : words({ file, f }, path, '', quiet.words, { theirs, open });
  if (!pieces.length)
    return { key, head, children: theirs === undefined ? null : words({ file, f }, path, label, quiet.words, { theirs }).line }; // prettier-ignore
  return { key, head, children: both(saying(m, key, label, [pieces]), label, read) };
}
/** The path of `m`, under its title. */
export const pathOf = (stops: quiet.Stop[]) => (
  <View key="path" style={INSET}>
    {quiet.path(stops)}
  </View>
);
export function statusPage(m: Made, drop: ReactNode): ReactNode[] {
  const { whole } = m;
  const v = valued(m);
  const said = statusSaid(whole, v, naming(m).named);
  const is = 'kind modifies per_tick resource ticks resistances blocks allows fear concealment';
  const again = m.unread || repeats(whole); // one that never does keeps those fields under Everything else
  const stops = { ...(again && { tick_every: 'tick' }), duration: 'expired' };
  const heard = ['applied', ...(again ? ['tick'] : []), 'expired'].map((k) => ['narration', k]);
  /** When, `said` of field `k`; its pattern's while that is not known. */
  const when = (k: string, said: typeof eachSaid) =>
    whole[k] === undefined && gap(m, k) ? [gap(m, k)!] : said(whole, v, clocked);
  return [
    nameless(m),
    pathOf([
      stopAt(m, 'applied', WORDS.begins, WORDS.begin, []),
      ...(again ? [stopAt(m, 'tick', WORDS.while, WORDS.tick, when('tick_every', eachSaid))] : []),
      stopAt(m, 'expired', WORDS.ends, WORDS.end, when('duration', lastsSaid)),
    ]),
    ...rest(
      m,
      'statuses',
      said,
      { is: is.split(' '), stops, said: [...heard, ...Object.keys(stops).map((k) => [k])] },
      drop,
    ),
  ];
}
const INSET = { paddingHorizontal: space.md } as const; // mutate-skip: layout
const NOTE = { ...row, marginBottom: space.xl } as const; // clear of the foot's rule. mutate-skip: layout

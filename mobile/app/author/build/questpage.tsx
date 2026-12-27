// A quest's own page as a player goes through it (loka-mgcff.6; the mock-up, docs/design/build-quiet.html): a path read
// downwards, how it begins, its goal, and each way it ends. A stop has the journal's words there, then a sentence for what
// brings the player to it, each a pencil away. Drawn with quiet.tsx's parts alone; what an Add makes is quest.tsx's.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { plain } from '../../../../kernel/ts/play/card.ts';
import type { Ending } from '../../../../kernel/ts/play/questpath.ts';
import { space } from '../../book/tokens.ts';
import { dur } from '../../book/words.ts';
import { nameOf } from './captions.ts';
import { deep, type Form } from './first.tsx';
import { opened, toggle, type Obj, type Step } from './formwrite.ts';
import type { Row } from './homes.tsx';
import { inWords, told } from './itempage.tsx'; // a cycle: read at render time only
import type { Named, Piece } from './itemsaid.ts';
import { ownWords, rate } from './questjournal.tsx';
import {
  beginSaid,
  calledSaid,
  endSaid,
  goalSaid,
  isSaid,
  lateSaid,
  type Value,
} from './questsaid.ts';
import { shownWords } from './questshown.tsx';
import { spaced } from './questwalk.tsx';
import { kindOf, pathOf, wayRows } from './questways.ts';
import { known } from './known.ts';
import { leading, type Leads } from './leads.ts';
import * as quiet from './quiet.tsx';
import { both as shared, keyOf, sentence, words, type Words } from './saidline.tsx';
import { openTray } from './tray.ts';

const WORDS = {
  is: 'Edit what it is',
  begins: 'Begins',
  begin: 'Edit how it begins',
  met: 'Goal met',
  goal: 'Edit the goal',
  ways: (n: number) => `Then it ends one of ${n} ways`,
  ends: 'Ends',
  none: 'Nothing ends it yet.',
  unknown: 'What ends it shows once the game has it.',
  end: (e: string) => `Edit “${e}”`,
  every: 'Edit what every ending says',
  done: 'The goal is met.',
  shared: 'Every ending with no words of its own has these.',
  sharedFail: 'Every failure with no words of its own has these.',
  unwritten: 'Not written yet.',
};
export type Quest = { ref: string; key: string; file: string; f: Form; whole: Obj; unread: boolean; parent?: string }; // prettier-ignore
const at = (o: unknown, path: Step[]) => path.reduce<unknown>((v, k) => Object(v)[k], o);
const blank = (said?: string) => said === undefined || said === '~';
const named =
  (f: Form): Named =>
  (kind, v) => {
    if (kind === 'condition') return inWords(v);
    const said = kind === 'text' ? told(f.at, v) : nameOf(kind, v);
    return blank(said) ? '…' : said!;
  };
/** A value the quest's own file writes is a press; its parent's is read. */
const value =
  ({ f, whole }: Quest): Value =>
  (text, ...path) =>
    at(f.doc, path) === undefined && at(whole, path) !== undefined ? text : { path, text };

/** Opens the field at `path` under the sentence of stop `stop`. */
export const openAt = (file: string, stop: string, path: Step[]) =>
  openTray(keyOf(file, [stop, '', ...path]));
type Say = { pieces: Piece[][]; rows?: Row[]; leads?: Leads; also?: Piece[][] };
/** Sentence `stop` of the page; `rows`: what it leads to. */
function said(q: Quest, stop: string, label: string, { pieces, rows = [], leads, also }: Say) {
  const go = Object.fromEntries(rows.map((r) => [r.key, r.open]));
  const field = (path: Step[]) => {
    const has = at(q.f.doc, path);
    if (has === undefined) return path[1] ? null : known.first(q.file, path as string[]); // a goal still to be set; one just added is not here yet
    return deep(q.f, path, plain(has) || Array.isArray(has) ? 'open' : undefined);
  };
  return sentence({ file: q.file, go, leads, also }, pieces, label, [stop], field);
}
const ways = (rows: Row[]) => rows.map(({ key, words }) => ({ key, words, kind: kindOf(key) }));
/** Stop `stop`: the journal's words there, and the sentence for what brings the player to it. */
const both = (q: Quest, stop: string, label: string, say: Say, read: (open: boolean) => Words) =>
  shared(said(q, stop, label, say), label, read);
/** The journal's words at `stage`, where it has any. */
const journal =
  (q: Quest, stage: 'active' | 'objectives_met') =>
  (open: boolean): Words => {
    const path = ['journal', stage];
    const theirs = at(q.whole, path);
    return theirs === undefined ? null : words(q, path, '', quiet.words, { theirs, open });
  };
/** Whether two or more of its endings have the words every ending has: they stand once, over them all. */
const isShared = (q: Quest, ends: Ending[]) =>
  at(q.whole, ['journal', 'resolved']) !== undefined &&
  ends.filter((e) => at(q.whole, ['journal', 'outcomes', e.outcome]) === undefined).length > 1;
/** What the journal says once it ends as `e`: its own words, or those `every` ending with none has, where it can be given its
 * own; `over`: those are said over them all. */
const endWords =
  (q: Quest, e: string, every: 'resolved' | 'failed', over: boolean) =>
  (open: boolean): Words => {
    const [path, shared] = [
      ['journal', 'outcomes', e],
      ['journal', every],
    ];
    const own = at(q.whole, path);
    if (own !== undefined) return words(q, path, '', quiet.words, { theirs: own, open });
    const has = at(q.whole, shared);
    if (has === undefined) return null;
    const now = told(q.f.at, has);
    const mine = at(q.f.doc, ['journal']) !== undefined; // else its parent's whole
    const box = (
      <View key="shared" style={OUT}>
        {!over && deep(q.f, shared)}
        {!over && (
          <View style={INSET}>
            {quiet.sentence([every === 'failed' ? WORDS.sharedFail : WORDS.shared], false)}
          </View>
        )}
        {ownWords(q.f, e)}
      </View>
    );
    const read = blank(now) ? quiet.sentence([WORDS.unwritten], false) : quiet.words(now);
    return { body: open && mine ? box : !over && read, own: mine };
  };
/** Ending or failure `e`: the journal's words, what the player reads as it ends, and what brings it. */
function ending(q: Quest, e: Ending, every: 'resolved' | 'failed', over = false): quiet.Stop {
  const { outcome, by, own } = e;
  const rows = wayRows(by);
  const name = spaced(outcome);
  const itself =
    every === 'failed' ? lateSaid(q.whole.deadline as Obj, value(q), dur, rate()) : [WORDS.done];
  const say = { pieces: endSaid(ways(rows), own && itself), rows };
  const after = pathOf(q.ref)?.after ?? [];
  const read = (open: boolean) => ({
    body: [
      endWords(q, outcome, every, over)(open)?.body,
      shownWords(q, e, `quest_${every}`, after, open),
    ],
    own: true,
  });
  return {
    key: `end ${outcome}`,
    head: name[0]!.toUpperCase() + name.slice(1),
    children: both(q, `end ${outcome}`, WORDS.end(name), say, read),
  };
}
/** How it begins, and its goal. */
function firstStops(q: Quest, starts: Row[]): quiet.Stop[] {
  const [{ named: say, leads }, v] = [leading(named(q.f)), value(q)];
  const begins = beginSaid(q.whole, v, say, ways(starts), !!pathOf(q.ref), rate());
  const goal = goalSaid(q.whole, v, say, q.unread, rate());
  return [
    {
      ...{ key: 'begins', head: WORDS.begins },
      children: both(q, 'begins', WORDS.begin, { pieces: begins, rows: starts, leads }, journal(q, 'active')), // prettier-ignore
    },
    {
      ...{ key: 'goal', head: WORDS.met },
      children: both(q, 'goal', WORDS.goal, { pieces: goal, leads }, journal(q, 'objectives_met')),
    },
  ];
}
/** Each way it ends. */
function lastStops(q: Quest): quiet.Stop[] {
  const p = pathOf(q.ref); // none until the game holds it
  const late = (q.f.doc.deadline as Obj | undefined)?.outcome;
  const ends = p?.endings ?? [];
  const fails: Ending[] =
    p?.failures ?? (late ? [{ outcome: String(late), by: [], own: true }] : []);
  const n = ends.length + fails.length;
  const none = said(q, 'none', WORDS.ends, { pieces: [[p ? WORDS.none : WORDS.unknown]] }).line;
  const over = isShared(q, ends);
  const every = ['journal', 'resolved'];
  const once = () => words(q, every, WORDS.every, quiet.words, { theirs: at(q.whole, every) }).line;
  return [
    ...(!ends.length ? [{ key: 'none', head: WORDS.ends, children: none }] : []),
    ...(ends.length && n > 1
      ? [{ key: 'ways', head: WORDS.ways(n), children: over ? once() : null }]
      : []),
    ...ends.map((e) => ending(q, e, 'resolved', over)),
    ...fails.map((e) => ending(q, e, 'failed')),
  ];
}
/** What it is called, then its path. */
export function questStops(q: Quest): ReactNode[] {
  const starts = wayRows(pathOf(q.ref)?.starts ?? []);
  const nameless = told(q.f.at, q.f.doc.name) === '~';
  const is = isSaid(q.whole, value(q), q.parent, q.unread);
  const also = nameless ? [] : [calledSaid(q.whole, value(q), named(q.f))];
  return [
    nameless && <View key="name">{deep(q.f, ['name'])}</View>, // nothing to read yet: write it
    said(q, 'is', WORDS.is, { pieces: is, also }).line,
    <View key="path" style={INSET}>
      {quiet.path([...firstStops(q, starts), ...lastStops(q)])}
    </View>,
  ];
}
type Lists = { adds: ReactNode; rest: ReactNode; walk?: ReactNode };
/** The foot of the page: what plays it through, what it may also have, and all that is rare. */
export function questFoot({ file }: Quest, first: ReactNode, { adds, rest }: Lists) {
  const fold = (k: string, of: ReactNode) => ({
    ...{ open: opened.has(k), turn: () => toggle(k), body: () => of },
  });
  return quiet.foot(fold(addsKey(file), adds), fold(`${file} rest`, rest), first);
}
export const addsKey = (file: string) => `${file} adds`;
const INSET = { paddingHorizontal: space.md } as const; // mutate-skip: layout
const OUT = { marginHorizontal: -space.md } as const; // mutate-skip: layout

// An item's or a person's own page (loka-mgcff.2, .3): the words as the player reads them, then what it is in a few sentences
// whose values change in place, then, shut, what it may also be and everything else. Drawn with quiet.tsx's parts alone.
import type { ReactNode } from 'react';
import { nameOf } from './captions.ts';
import { deep, formOf, type Form } from './first.tsx';
import { id, opened, toggle, type At, type Obj, type Step } from './formwrite.ts';
import { plain } from '../../../../kernel/ts/play/card.ts';
import { lines, told as inOne } from '../../../../kernel/ts/play/say.ts';
import type { Named, Piece } from './itemsaid.ts';
import { known } from './known.ts';
import { leading } from './leads.ts';
import * as quiet from './quiet.tsx';
import { given } from './given.ts';
import { names } from './sentencepick.tsx';
import { openTray, trayKey } from './tray.ts';
import { calendar, hourOf } from './play.tsx';

const WORDS = {
  words: 'Edit the words',
  yet: 'anywhere yet',
  longer: 'a longer condition holds',
};
export const ITEM = {
  said: 'Edit what it is',
  starts: (inside: string) => ({ room: 'It starts in ', npc: '' })[inside] ?? 'It starts inside ',
  has: (inside: string) => (inside === 'npc' ? ' has it at the start.' : '.'),
  unplaced: 'It is not placed ',
};
export const PERSON = {
  said: 'Edit who they are',
  starts: () => 'They start in ',
  has: () => '.',
  unplaced: 'They are not placed ',
};
/** The fold over all that no sentence says; what leads to one of its parts opens it (thing.tsx `reach`). */
export const restKey = (file: string) => `${file} rest`;
export const addsKey = (file: string) => `${file} adds`;
/** The value that says where it starts. */
export const placeKey = (file: string) => trayKey({ file } as At, ['location'], 'said');

/** Where it is drawn: in the room, on the game's own page of it, which says its words, or on a sheet, beside either. */
export type On = 'room' | 'its own' | 'sheet';
type Page = {
  file: string;
  on: On;
  as: typeof ITEM | typeof PERSON;
  say: (named: Named, hour: number) => { said: Piece[] }[];
  go: (part: string) => { open: boolean; press: () => void }; // a part of the rest a sentence leads to
  whole: Obj; // it with what its parent gives it: said, but not its own to change
  place?: { kind: string; name?: string; open?: () => void; body: () => ReactNode }; // none for one a spawn or another item's pattern places
  adds?: () => ReactNode;
  rest: () => ReactNode;
  all: () => ReactNode; // the rest with where it starts, when its sentences cannot stand
};
/** A condition within a sentence: its one line, or how many it has where a count says it truly (one plain list, no `not`
 * over it). Short, as a value there is one button, which does not wrap with the words round it; its press shows it whole. */
export function inWords(v: unknown) {
  const [first, ...rest] = lines(v, names);
  if (!first) return '…';
  const any = first.group === 'any' && !first.not;
  const list = any ? rest : [first, ...rest];
  // one at another depth: a group first in the list, which reads as the root's own
  if (!list.length || list.some((l) => !l.pieces || l.depth !== +any)) return WORDS.longer;
  if (list.length === 1) return inOne(list[0]!.pieces!);
  return any ? `one of ${list.length} things is true` : `${list.length} things are true`;
}
/** The words of text `v` as written, `~` for none yet; undefined for no text. */
const wrote = (at: At, v: unknown) =>
  plain(v) ? String(v.prose) : typeof v === 'string' ? (at.words?.(v)?.words ?? '~') : undefined;
/** As the player reads it: the game's words where its files have none by that key (a parent's own words). */
export function told(at: At, v: unknown) {
  const own = wrote(at, v);
  return own === '~' && typeof v === 'string' ? (given?.game.text(v) ?? own) : own;
}
/** The field a press on the value at `path` opens: itself where the item's file writes it; where it is still to be written,
 * the nearest written over it, whose fields hold it; none for what its parent gives. */
function ownPath(f: Form, path: Step[]) {
  let at = writtenPath(f.doc, path);
  while (at?.length && !deep(f, at)) at = at.slice(0, -1); // one within a list has no field alone: the list's
  return at?.length ? at : undefined;
}
function writtenPath(doc: Obj, path: Step[]) {
  let v: unknown = doc;
  const own = path.findIndex((k) => !Object.hasOwn(Object(v), k) || ((v = (v as Obj)[k]), false));
  if (own < 0) return path;
  return own && doc.extends === undefined ? path.slice(0, own) : undefined;
}
/** Whether what is at `path` is a part with fields or a list, not a value. */
const half = (doc: Obj, path: Step[]) =>
  typeof path.reduce<unknown>((v, k) => Object(v)[k], doc) === 'object';
/** The sentences, each value the item's own writes a press away from its picker, one open at a time. */
function saying(f: Form, { file, place, as, say, go }: Page) {
  const key = (path: Step[]) => trayKey({ file } as At, path, 'said');
  const [whole, where] = [key([]), placeKey(file)];
  const { named, leads } = leading((kind, v) =>
    kind === 'text' ? (told(f.at, v) ?? '…') : kind === 'condition' ? inWords(v) : nameOf(kind, v),
  );
  const said = say(named, hourOf(calendar()));
  const paths = said.flatMap((s) =>
    s.said.flatMap((p) => (typeof p === 'string' || 'go' in p ? [] : [ownPath(f, p.path)])),
  );
  const now = paths.find((p) => p && opened.has(key(p)));
  const editing = opened.has(whole) || opened.has(where) || !!now;
  const value = (text: string, k: string, to = leads(text), one = ''): quiet.Value => ({
    ...{ text, key: k, open: opened.has(k), leads: to },
    press: () => (one && opened.add(one), openTray(opened.has(k) ? whole : k)),
  });
  const piece = (p: Piece) => {
    if (typeof p === 'string') return p;
    if ('go' in p) return { text: p.text, key: `go ${p.go}`, ...go(p.go), leads: go(p.go).press };
    const at = ownPath(f, p.path);
    const one = at && at.length < p.path.length ? p.path.slice(0, at.length + 1) : []; // which of a list it stands in
    return at ? value(p.text, key(at), undefined, one.length ? id(f.at, one) : '') : p.text;
  };
  const parts = said.map((s) => s.said.map(piece));
  const start = place && [
    ...(place.name
      ? [as.starts(place.kind), value(place.name, where, place.open), as.has(place.kind)]
      : [as.unplaced, value(WORDS.yet, where), '.']),
  ];
  const all = as === PERSON ? [start, ...parts] : [...parts, start]; // a person is first of all somewhere
  const pieces = all.flatMap((s) => (s ? [' ', ...s] : [])).slice(1);
  const any = pieces.some((p) => typeof p !== 'string'); // none: a spawned one, all of it its parent's
  const turn = any ? () => openTray(editing ? undefined : whole) : undefined;
  const line = quiet.line(as.said, editing, turn, [
    quiet.sentence(pieces, editing),
    now && quiet.picker(deep(f, now, half(f.doc, now) ? 'open' : undefined)),
    place && opened.has(where) && quiet.picker(place.body()),
  ]);
  return { line, resting: any && !editing };
}
export function thingPage(page: Page): ReactNode {
  const { file, whole, adds, rest, on } = page;
  const spot = on === 'sheet' ? '' : 'page'; // a sheet's copy of a field is not the page's: one takes the cursor
  const f = formOf(file, spot);
  if (!f) return page.all(); // its fields cannot be read: what there is
  const words = trayKey({ file } as At, ['words'], 'said');
  const open = opened.has(words);
  const look = told(f.at, whole.description);
  const own = ['name', 'description'].filter((k) => Object.hasOwn(f.doc, k)); // the rest are its parent's to change
  const blank = own.some((k) => wrote(f.at, f.doc[k]) === '~'); // nothing to read yet: write it
  const fields = () => known.first(file, undefined, spot);
  const fold = (k: string, body: () => ReactNode) => ({
    ...{ open: opened.has(k), turn: () => toggle(k), body },
  });
  const { line, resting } = saying(f, page);
  const more = [words, addsKey(file), restKey(file)];
  return [
    on !== 'its own' &&
      (blank
        ? fields()
        : quiet.line(
            WORDS.words,
            open,
            own.length ? () => openTray(open ? undefined : words) : undefined,
            open ? fields() : look && quiet.words(look),
          )),
    line,
    !(resting && !more.some((k) => opened.has(k))) && // they come with editing, and stay while one is open
      quiet.foot(adds && fold(addsKey(file), adds), fold(restKey(file), rest)),
  ];
}

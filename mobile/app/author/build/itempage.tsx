// An item's own page (loka-mgcff.2): its words as the player reads them, then what it is in a few sentences whose values
// change in place, then, shut, what it may also be and everything else. Drawn with quiet.tsx's parts alone.
import type { ReactNode } from 'react';
import { nameOf } from './captions.ts';
import { deep, formOf, type Form } from './first.tsx';
import { opened, toggle, type At, type Obj, type Step } from './formwrite.ts';
import { plain } from '../../../../kernel/ts/play/card.ts';
import { itemSaid, type Piece } from './itemsaid.ts';
import { known } from './known.ts';
import * as quiet from './quiet.tsx';
import { wordKey } from './sentence.tsx';
import { given } from './given.ts';
import { openOnly } from './sentencepick.tsx';
import { calendar, hourOf } from './play.tsx';

const WORDS = {
  words: 'Edit the words',
  said: 'Edit what it is',
  starts: (inside: string) => (inside === 'room' ? 'It starts in ' : 'It starts with '),
  unplaced: 'It is not placed ',
  yet: 'anywhere yet',
};
/** The fold over all that no sentence says; what leads to one of its parts opens it (thing.tsx `ownPage`). */
export const restKey = (file: string) => `${file} rest`;
export const addsKey = (file: string) => `${file} adds`;

type Page = {
  file: string;
  whole: Obj; // the item with what its parent gives it: said, but not the item's own to change
  place?: { kind: string; name?: string; body: () => ReactNode }; // none for one a spawn or another item's pattern places
  adds: () => ReactNode;
  rest: () => ReactNode;
  all: () => ReactNode; // the rest with where it starts, when its sentences cannot stand
  there: boolean; // on the game's own page of it, which says its words
};
/** The words of text `v` as written, `~` for none yet; undefined for no text. */
const wrote = (at: At, v: unknown) =>
  plain(v) ? String(v.prose) : typeof v === 'string' ? (at.words?.(v)?.words ?? '~') : undefined;
/** As the player reads it: the game's words where its files have none by that key (a parent's own words). */
function told(at: At, v: unknown) {
  const own = wrote(at, v);
  return own === '~' && typeof v === 'string' ? (given?.game.text(v) ?? own) : own;
}
/** The field a press on the value at `path` opens: itself where the item's file writes it; where it is still to be written,
 * the nearest written over it, whose fields hold it; none for what its parent gives. */
function ownPath(doc: Obj, path: Step[]) {
  let v: unknown = doc;
  const own = path.findIndex((k) => !Object.hasOwn(Object(v), k) || ((v = (v as Obj)[k]), false));
  if (own < 0) return path;
  return own && doc.extends === undefined ? path.slice(0, own) : undefined;
}
/** Whether what is at `path` is a part with fields still to fill, not a value. */
const half = (doc: Obj, path: Step[]) => plain(path.reduce<unknown>((v, k) => Object(v)[k], doc));
/** The sentences, each value the item's own writes a press away from its picker, one open at a time. */
function saying(f: Form, { file, whole: d, place }: Page) {
  const key = (path: Step[]) => wordKey({ file } as At, path, 'said');
  const [whole, where] = [key([]), key(['location'])];
  const named = (kind: string, v: unknown) =>
    kind === 'text' ? (told(f.at, v) ?? '…') : nameOf(kind, v);
  const said = itemSaid(d, named, hourOf(calendar()));
  const now = said
    .flatMap((s) => s.said.flatMap((p) => (typeof p === 'string' ? [] : [ownPath(f.doc, p.path)])))
    .find((p) => p && opened.has(key(p)));
  const editing = opened.has(whole) || opened.has(where) || !!now;
  const value = (text: string, k: string): quiet.Value => ({
    ...{ text, key: k, open: opened.has(k) },
    press: () => openOnly(opened.has(k) ? whole : k),
  });
  const piece = (p: Piece) => {
    const at = typeof p === 'string' ? undefined : ownPath(f.doc, p.path);
    return typeof p === 'string' ? p : at ? value(p.text, key(at)) : p.text;
  };
  const pieces = [
    ...said.flatMap((s, i) => [...(i ? [' '] : []), ...s.said.map(piece)]),
    ...(place && said.length ? [' '] : []),
    ...(place?.name ? [WORDS.starts(place.kind), value(place.name, where), '.'] : []),
    ...(place && !place.name ? [WORDS.unplaced, value(WORDS.yet, where), '.'] : []),
  ];
  const any = pieces.some((p) => typeof p !== 'string'); // none: a spawned one, all of it its parent's
  const line = quiet.line(
    WORDS.said,
    editing,
    any ? () => openOnly(editing ? undefined : whole) : undefined,
    [
      quiet.sentence(pieces, editing),
      now && quiet.picker(deep(f, now, half(f.doc, now) ? 'open' : undefined)),
      place && opened.has(where) && quiet.picker(place.body()),
    ],
  );
  return { line, resting: any && !editing };
}
export function itemPage(page: Page): ReactNode {
  const { file, whole, adds, rest, there } = page;
  const f = formOf(file, 'page');
  if (!f) return page.all(); // its fields cannot be read: what there is
  const words = wordKey({ file } as At, ['words'], 'said');
  const open = opened.has(words);
  const look = told(f.at, whole.description);
  const own = ['name', 'description'].filter((k) => Object.hasOwn(f.doc, k)); // the rest are its parent's to change
  const blank = own.some((k) => wrote(f.at, f.doc[k]) === '~'); // nothing to read yet: write it
  const fields = () => known.first(file, undefined, 'page');
  const fold = (k: string, body: () => ReactNode) => ({
    ...{ open: opened.has(k), turn: () => toggle(k), body },
  });
  const { line, resting } = saying(f, page);
  const more = [words, addsKey(file), restKey(file)];
  return [
    !there &&
      (blank
        ? fields()
        : quiet.line(
            WORDS.words,
            open,
            own.length ? () => openOnly(open ? undefined : words) : undefined,
            open ? fields() : look && quiet.words(look),
          )),
    line,
    !(resting && !more.some((k) => opened.has(k))) && // they come with editing, and stay while one is open
      quiet.foot(
        f.doc.extends === undefined ? fold(addsKey(file), adds) : undefined, // its parent says what it is
        fold(restKey(file), rest),
      ),
  ];
}

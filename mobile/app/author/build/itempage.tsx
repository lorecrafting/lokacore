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
  there: boolean; // on the game's own page of it, which says its words
};
/** The words at `field` of the item, as the player reads them. */
function told(at: At, doc: Obj, field: string) {
  const v = doc[field];
  const said = plain(v) ? v.prose : typeof v === 'string' ? at.words?.(v)?.words : undefined;
  return said === undefined ? undefined : String(said);
}
/** The sentences, each value the item's own writes a press away from its picker, one open at a time. */
function saying(f: Form, { file, whole: d, place }: Page) {
  const key = (path: Step[]) => wordKey({ file } as At, path, 'said');
  const [whole, where] = [key([]), key(['location'])];
  const said = itemSaid(d, nameOf, hourOf(calendar()));
  const mine = (path: Step[]) => Object.hasOwn(f.doc, path[0]!);
  const now = said
    .flatMap((s) => s.said.flatMap((p) => (typeof p === 'string' ? [] : [p.path])))
    .find((p) => mine(p) && opened.has(key(p)));
  const editing = opened.has(whole) || opened.has(where) || !!now;
  const value = (text: string, k: string): quiet.Value => ({
    ...{ text, key: k, open: opened.has(k) },
    press: () => openOnly(opened.has(k) ? whole : k),
  });
  const piece = (p: Piece) =>
    typeof p === 'string' ? p : mine(p.path) ? value(p.text, key(p.path)) : p.text;
  const pieces = [
    ...said.flatMap((s, i) => [...(i ? [' '] : []), ...s.said.map(piece)]),
    ...(place && said.length ? [' '] : []),
    ...(place?.name ? [WORDS.starts(place.kind), value(place.name, where), '.'] : []),
    ...(place && !place.name ? [WORDS.unplaced, value(WORDS.yet, where), '.'] : []),
  ];
  return quiet.line(WORDS.said, editing, () => openOnly(editing ? undefined : whole), [
    quiet.sentence(pieces, editing),
    now && quiet.picker(deep(f, now)),
    place && opened.has(where) && quiet.picker(place.body()),
  ]);
}
export function itemPage(page: Page): ReactNode {
  const { file, adds, rest, there } = page;
  const f = formOf(file, 'page');
  if (!f) return rest(); // its fields cannot be read: what there is
  const words = wordKey({ file } as At, ['words'], 'said');
  const open = opened.has(words);
  const look = told(f.at, f.doc, 'description');
  const blank = ['name', 'description'].some((k) => told(f.at, f.doc, k) === '~'); // nothing to read yet: write it
  const fields = () => known.first(file, undefined, 'page');
  const fold = (k: string, body: () => ReactNode) => ({
    ...{ open: opened.has(k), turn: () => toggle(k), body },
  });
  return [
    !there &&
      (blank
        ? fields()
        : quiet.line(
            WORDS.words,
            open,
            () => openOnly(open ? undefined : words),
            open ? fields() : look && quiet.words(look),
          )),
    saying(f, page),
    quiet.foot(
      f.doc.extends === undefined ? fold(addsKey(file), adds) : undefined, // its parent says what it is
      fold(restKey(file), rest),
    ),
  ];
}

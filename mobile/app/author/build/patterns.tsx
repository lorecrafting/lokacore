// What a pattern's page says over its kind's own (loka-mgcff.9): that it is one, and what is made from it, each a way there.
import type { ReactNode } from 'react';
import { listsOf, sourceSaid } from './ability.tsx';
import { madeFrom } from './find.tsx';
import type { Row } from './homes.tsx';
import { restKey } from './itempage.tsx';
import { known } from './known.ts';
import { opened } from './formwrite.ts';
import * as quiet from './quiet.tsx';
import { refOf, sheetFor, stem } from './refs.ts';
import { things } from './things.ts';

const WORDS = {
  is: 'It is a pattern, never in the game itself',
  made: '. Made from it: ',
  none: ', and nothing is made from it yet.',
};

const row = (file: string): Row => {
  const ref = refOf(file, known.files);
  const name = things().find((t) => t.ref === ref)?.name ?? stem(file); // one that is a pattern too is no thing
  const page = sheetFor(file, known.files);
  return { key: file, words: name.replaceAll('_', ' '), open: () => known.open(page) };
};
/** The line, and the whole of its list where the line cuts it short. */
export function patternSaid(file: string): { line: ReactNode; rest: ReactNode[] } {
  const rows = madeFrom(file)?.map(row);
  if (!rows?.length)
    return { line: quiet.sentence([WORDS.is + (rows ? WORDS.none : '.')], false), rest: [] };
  const made = { said: WORDS.is + WORDS.made, rows };
  const { pieces, go } = sourceSaid(made, () => (opened.add(restKey(file)), known.redraw()));
  const said = pieces.map((p) => {
    if (typeof p === 'string' || !('go' in p)) return p as string;
    const run = go[p.go]!;
    return { text: p.text, key: p.go, open: false, press: run, leads: run };
  });
  return { line: quiet.sentence(said, false), rest: listsOf([{ ...made, said: 'Made from it' }]) };
}

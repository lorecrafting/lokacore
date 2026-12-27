// What a pattern's page says over its kind's own (loka-mgcff.9): that it is one, and what is made from it, each a way there.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { madeFrom } from './find.tsx';
import { heading, listed, type Row } from './homes.tsx';
import { known } from './known.ts';
import * as quiet from './quiet.tsx';
import { sheetFor, stem } from './refs.ts';
import { things } from './things.ts';

const WORDS = {
  is: 'It is a pattern, never in the game itself.',
  none: 'It is a pattern, never in the game itself, and nothing is made from it yet.',
  made: 'Made from it',
};

export const FEW = 3; // so that what it is stands on the first screen
export const row = ({ by, file }: { by: string; file: string }): Row => {
  const ref = Object.keys(known.files).find(
    (r) => known.files[r] === file && r.endsWith(`/${stem(by)}`), // an area's one file holds many
  );
  const name = things().find((t) => t.ref === ref)?.name ?? stem(by); // no thing: a pattern too, or one kept in its area's file
  const page = sheetFor(file, known.files);
  return { key: by, words: name.replaceAll('_', ' '), open: () => known.open(page) };
};
/** The line, and the files made from it under it, a line each: a rule's name is a sentence itself. */
export function patternSaid(file: string): ReactNode {
  const rows = madeFrom(file)?.map(row);
  const said = quiet.sentence([rows && !rows.length ? WORDS.none : WORDS.is], false);
  return (
    <View key="pattern">
      {quiet.line('pattern', false, undefined, said)}
      {rows && rows.length > 0 && heading(WORDS.made)}
      {rows && listed(`made from ${file}`, rows, FEW)}
    </View>
  );
}

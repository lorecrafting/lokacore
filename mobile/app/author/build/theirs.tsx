// A typed box whose words another program, or another Build, changed under it (loka-mgcff.21): what is typed is not
// written over them unasked. The Book's lines ask the same (field.tsx `conflict`).
import { Text, View } from 'react-native';
import { cursor, drafts, elsewhere, over } from './formwrite.ts';
import { ink, inRow } from './build.ts';
import { known } from './known.ts';
import { pressing } from './press.ts';
import { row } from './roomedit.tsx';
import { act } from './sheet.tsx';

export const WORDS = {
  theirs: (words: string) => `Changed on disk since you opened it. ${words}`,
  mine: 'Keep mine',
  take: 'Take theirs',
  unsaved: 'Not saved.',
  save: 'Save',
  discard: 'Discard',
};
const taken = new Map<string, number>(); // how often a box took theirs: each time a new box, as one keeps what is typed in it
export const turn = (box: string) => taken.get(box) ?? 0;
/** Whether what is typed in `box` (draft `key`) was typed over words other than `shown`, the file's now. */
export const conflicts = (box: string, key: string, shown: string) =>
  drafts.has(key) && elsewhere(box, shown) && drafts.get(key)!.trim() !== shown;
const asking = new Set<string>(); // the boxes whose question is drawn
const later = () => void setTimeout(() => (pressing() ? later() : known.redraw()), 50);
/** The question under the box: `write` writes what is typed all the same. Words that could not be saved, their box left, are
 * said there too (loka-mgcff.32); not while either copy of the box, on the page or its sheet, is typed in. The question comes
 * once no press is down (press.ts): it moves what is under it. */
export function asks(box: string, key: string, shown: string, write: () => unknown) {
  const t = drafts.get(key)?.trim();
  const theirs = conflicts(box, key, shown);
  if (!theirs && (t === undefined || t === shown || cursor()?.startsWith(key)))
    return (asking.delete(box), null);
  if (pressing() && !asking.has(box)) return (later(), null);
  asking.add(box);
  const mine = () => (over.set(box, shown), write());
  const take = () => (
    drafts.delete(key),
    over.set(box, shown),
    taken.set(box, turn(box) + 1),
    known.redraw()
  );
  return (
    <View key={`theirs ${box}`} accessibilityRole="alert" style={{ ...row, paddingHorizontal: 0 }}>
      <Text style={{ ...inRow, color: ink('danger') }}>
        {theirs ? WORDS.theirs(shown) : WORDS.unsaved}
      </Text>
      {act(theirs ? WORDS.mine : WORDS.save, mine, undefined, `mine ${box}`)}
      {act(theirs ? WORDS.take : WORDS.discard, take, undefined, `take ${box}`)}
    </View>
  );
}

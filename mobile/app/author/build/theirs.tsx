// A typed box whose words another program, or another Build, changed under it (loka-mgcff.21): what is typed is not
// written over them unasked. The Book's lines ask the same (field.tsx `conflict`).
import { Text, View } from 'react-native';
import { drafts, elsewhere, over } from './formwrite.ts';
import { ink, inRow } from './build.ts';
import { known } from './known.ts';
import { row } from './roomedit.tsx';
import { act } from './sheet.tsx';

export const WORDS = {
  theirs: (words: string) => `Changed on disk since you opened it. ${words}`,
  mine: 'Keep mine',
  take: 'Take theirs',
};
const taken = new Map<string, number>(); // how often a box took theirs: each time a new box, as one keeps what is typed in it
export const turn = (box: string) => taken.get(box) ?? 0;
/** Whether what is typed in `box` (draft `key`) was typed over words other than `shown`, the file's now. */
export const conflicts = (box: string, key: string, shown: string) =>
  drafts.has(key) && elsewhere(box, shown) && drafts.get(key)!.trim() !== shown;
/** The question under the box: `write` writes what is typed all the same. */
export function asks(box: string, key: string, shown: string, write: () => unknown) {
  if (!conflicts(box, key, shown)) return null;
  const mine = () => (over.set(box, shown), write());
  const take = () => (
    drafts.delete(key),
    over.set(box, shown),
    taken.set(box, turn(box) + 1),
    known.redraw()
  );
  return (
    <View key={`theirs ${box}`} accessibilityRole="alert" style={{ ...row, paddingHorizontal: 0 }}>
      <Text style={{ ...inRow, color: ink('danger') }}>{WORDS.theirs(shown)}</Text>
      {act(WORDS.mine, mine, undefined, `mine ${box}`)}
      {act(WORDS.take, take, undefined, `take ${box}`)}
    </View>
  );
}

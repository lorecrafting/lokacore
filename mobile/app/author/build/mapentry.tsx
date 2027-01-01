// A map's new entry in the form (form.tsx `object`), and its numbers side by side.
import type { ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import { least } from '../../../../kernel/ts/play/generic.ts';
import { size, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { INPUT, WORDS } from './form.tsx'; // a cycle: read at render time only
import { BUSY, drafts, id, keep, sends, unsent, type At, type Obj, type Step } from './formwrite.ts'; // prettier-ignore
import { setNew } from './newstep.ts';
import { WORDS as QUEST } from './quest.tsx'; // a cycle: read at press time only
import { row, tell } from './roomedit.tsx';
import { act } from './sheet.tsx';

/** A map's new entry: its key typed, then Add writes the entry's least value (an existing key: nothing; none typed: says so). */
export function entry(at: At, path: Step[], each: Obj, map: Obj) {
  const key = id(at, [...path, '+key']);
  const text = unsent(key, (k) => Object.hasOwn(map, k));
  const add = () => {
    const k = (drafts.get(key) ?? '').trim();
    drafts.delete(key);
    if (!k) return void tell(QUEST.unnamed(WORDS.key, WORDS.add.replace('…', '')));
    if (!Object.hasOwn(map, k))
      void sends(
        setNew(at, [...path, k], at.fresh?.(path, k) ?? least(each, at.defs) ?? '', BUSY),
        { key, v: k, was: '' },
      )?.then(
        (ok) => ok || keep(key, k), // not written: the typed key waits for another Add
      );
  };
  return (
    <View key={key} style={row}>
      <TextInput
        key={Object.keys(map).length} // a new box once an Add lands: a native field keeps its typed text (audit F4.10)
        accessibilityLabel={WORDS.key}
        placeholder={WORDS.key}
        placeholderTextColor={ink('dim')}
        style={INPUT}
        defaultValue={text}
        onChangeText={(t) => void drafts.set(key, t)}
      />
      {act(WORDS.add, add, undefined, `entry ${key}`)}
    </View>
  );
}

// a few to a row, each wide enough for its name. mutate-skip: layout
const GRID = { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md } as const;
const CELL = {
  flexGrow: 1,
  flexShrink: 1,
  flexBasis: '20%',
  minWidth: size.touch * 3,
  maxWidth: size.touch * 5,
} as const;
/** `cells`, side by side as the width allows. */
export const grid = (cells: [key: string, cell: ReactNode][]) => (
  <View key="numbers" style={GRID}>
    {cells.map(([k, cell]) => (
      <View key={k} style={CELL}>
        {cell}
      </View>
    ))}
  </View>
);

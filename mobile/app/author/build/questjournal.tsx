// A quest's journal on its own page (quest.tsx): its five entries in the order a player meets them, each with what belongs
// to it under it: other words while it runs, hints, and the words for one ending.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { space } from '../../book/tokens.ts';
import { deep, type Form } from './first.tsx';
import { id, opened, set, type Obj, type Step } from './formwrite.ts';
import { known } from './known.ts';
import { lined, spaced } from './questwalk.tsx';
import { madeQuest } from './questways.ts';
import { refOf } from './refs.ts';
import { act } from './sheet.tsx';

const WORDS = {
  others: '＋ Add other words',
  hint: '＋ Add hint',
  wordsFor: (ending: string) => `＋ Add words for “${ending}”`,
};
/** Whether what a child leaves out at `path` is its parent's (extends.ex `merge`: a child's own words win). */
export function inherits(f: Form, path: Step[]) {
  const at = (doc: unknown) => path.reduce((v: any, k) => v?.[k], doc);
  const made = madeQuest(refOf(f.at.file, known.files) ?? '');
  return (
    f.doc.extends !== undefined && at(f.doc) === undefined && (!made || at(made) !== undefined)
  );
}
const blank = { prose: '~' };

/** A press called `label` that adds `value` to the journal at `what`, with the map it stands in where there is none; `list`:
 * its first entry stands open to be written. None where the parent has it: Fields can still write one over it. */
const adder = (f: Form) => (label: string, what: string[], value: unknown, list?: true) => {
  if (inherits(f, ['journal', ...what])) return null;
  const [map, last] = [['journal', ...what.slice(0, -1)], what.at(-1)!];
  const held = map.reduce((v: any, k) => v?.[k], f.doc) !== undefined;
  const press = () => {
    // before the write: web reloads on it
    if (list) for (const p of [what, [...what, 0]]) opened.add(id(f.at, ['journal', ...p]));
    void (held ? set(f.at, [...map, last], value) : set(f.at, map, { [last]: value }));
  };
  const key = `${label} ${what.join('.')}`;
  return lined(key, act(label, press, undefined, key));
};

/** The journal's five entries in the order they are met, each with what belongs to it. */
export function journal(f: Form, endings: string[], failures: string[]): ReactNode[] {
  const j = (f.doc.journal ?? {}) as Record<string, Obj | undefined>;
  const own = (...path: Step[]) => deep(f, ['journal', ...path]);
  const add = adder(f);
  const hints = (stage: string) =>
    own('hints', stage) ?? add(WORDS.hint, ['hints', stage], [{ after: 5, text: blank }], true);
  const words = (ending: string) =>
    own('outcomes', ending) ?? add(WORDS.wordsFor(spaced(ending)), ['outcomes', ending], blank);
  // words for an ending nothing brings stand with the endings
  const spare = Object.keys(j.outcomes ?? {}).filter((o) => ![...endings, ...failures].includes(o));
  return [
    own('active'),
    own('active_variants') ?? add(WORDS.others, ['active_variants'], [{ text: blank }], true),
    hints('active'),
    own('objectives_met'),
    hints('objectives_met'),
    own('resolved'),
    [...endings, ...spare].map(words),
    own('failed'),
    failures.map(words),
    own('abandoned'),
  ].map((of, i) => (
    <View key={`entry ${i}`} style={{ paddingRight: space.md }}>
      {/* a field inside another has no edge of its own */}
      {of}
    </View>
  ));
}

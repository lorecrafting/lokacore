// A quest's journal on its own page (quest.tsx): its five entries in the order a player meets them, each with what belongs
// to it under it: other words while it runs, hints, and the words for one ending.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { space } from '../../book/tokens.ts';
import { deep, type Form } from './first.tsx';
import { id, opened, set, type Obj, type Step } from './formwrite.ts';
import { lined, spaced } from './questwalk.tsx';
import { act } from './sheet.tsx';

const WORDS = {
  others: '＋ Add other words',
  hint: '＋ Add hint',
  wordsFor: (ending: string) => `＋ Add words for “${ending}”`,
};
const blank = { prose: '~' };

/** A press called `label` that adds `value` to the journal at `path`; `open`, the list it makes and its first entry, stands open to be written. */
const adder = (f: Form) => (label: string, path: string[], value: unknown, open?: string[]) => {
  const press = () => {
    if (open) for (const p of [open, [...open, 0]]) opened.add(id(f.at, ['journal', ...p])); // before the write: web reloads on it
    void set(f.at, ['journal', ...path], value);
  };
  return lined(
    `${label} ${path.join('.')}`,
    act(label, press, undefined, `${label} ${path.join('.')}`),
  );
};

/** The journal's five entries in the order they are met, each with what belongs to it. */
export function journal(f: Form, endings: string[], failures: string[]): ReactNode[] {
  const j = (f.doc.journal ?? {}) as Record<string, Obj | undefined>;
  const own = (...path: Step[]) => deep(f, ['journal', ...path]);
  const add = adder(f);
  const hints = (stage: string) => {
    if (j.hints?.[stage]) return own('hints', stage);
    const first = [{ after: 5, text: blank }];
    return j.hints
      ? add(WORDS.hint, ['hints', stage], first, ['hints', stage])
      : add(WORDS.hint, ['hints'], { [stage]: first }, ['hints', stage]);
  };
  const words = (ending: string) =>
    Object.hasOwn(j.outcomes ?? {}, ending)
      ? own('outcomes', ending)
      : j.outcomes
        ? add(WORDS.wordsFor(spaced(ending)), ['outcomes', ending], blank)
        : add(WORDS.wordsFor(spaced(ending)), ['outcomes'], { [ending]: blank });
  // words for an ending nothing brings stand with the endings
  const spare = Object.keys(j.outcomes ?? {}).filter((o) => ![...endings, ...failures].includes(o));
  return [
    own('active'),
    j.active_variants
      ? own('active_variants')
      : add(WORDS.others, ['active_variants'], [{ text: blank }], ['active_variants']),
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

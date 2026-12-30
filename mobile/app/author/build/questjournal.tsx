// What a quest's journal may have beside the words its page shows (questpage.tsx): the Adds for each, and the entries that
// are rare.
import type { ReactNode } from 'react';
import { deep, type Form } from './first.tsx';
import type { Obj, Step } from './formwrite.ts';
import { known } from './known.ts';
import { load } from './generic.tsx'; // a cycle: read at render time only
import { setNew } from './newstep.ts';
import { line, lined } from './questwalk.tsx';
import { madeQuest } from './questways.ts';
import { refOf } from './refs.ts';
import { act } from './sheet.tsx';

const WORDS = {
  only: 'Write words for this one only',
  others: 'Other words while it runs',
  hint: 'Hint while it runs',
  hintMet: 'Hint once the goal is met',
  noClock: 'Hints come after real minutes, so they need a world whose time follows the real clock.',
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
/** The game seconds that pass in a real one; undefined where the world's time does not follow the real clock. */
export const rate = () =>
  (load('cartridge.json')?.doc as { time_policy?: { rate: number } } | undefined)?.time_policy
    ?.rate;

/** A press called `label` that adds `value` to the journal at `what`, with the map it stands in where there is none; `first`
 * before it. None where it has one, or its parent has: All settings can still write one over that. */
function adder(f: Form, label: string, what: string[], value: unknown, first?: () => void) {
  if (inherits(f, ['journal', ...what]) || deep(f, ['journal', ...what])) return null;
  const [map, last] = [['journal', ...what.slice(0, -1)], what.at(-1)!];
  const held = map.reduce((v: any, k) => v?.[k], f.doc) !== undefined;
  const press = () => {
    first?.(); // before the write: web reloads on it
    void (held ? setNew(f.at, [...map, last], value) : setNew(f.at, map, { [last]: value }));
  };
  const key = `${label} ${what.join('.')}`;
  return lined(key, act(label, press, undefined, key));
}
/** Gives ending `e` words of its own. */
export const ownWords = (f: Form, e: string) => adder(f, WORDS.only, ['outcomes', e], blank);
/** What the journal may still have; `open`: opens the field at a path under the sentence of a stop. */
export function journalAdds(f: Form, open: (stop: string, path: Step[]) => void): ReactNode[] {
  const list = (label: string, stop: string, what: string[], value: Obj) =>
    adder(f, label, what, [value], () => open(stop, ['journal', ...what]));
  const others = list(WORDS.others, 'begins', ['active_variants'], { text: blank });
  if (!rate()) return [others, line(WORDS.noClock, 'no clock')]; // quests.ex refuses a hint in one
  const hint = { after: 5, text: blank };
  return [
    list(WORDS.hint, 'begins', ['hints', 'active'], hint),
    others,
    list(WORDS.hintMet, 'goal', ['hints', 'objectives_met'], hint),
  ];
}
/** The journal's words that no stop of its path has: for every ending, for one given up, and for one nothing brings. */
export function rareWords(f: Form, ends: string[]): ReactNode[] {
  const own = (f.doc.journal as { outcomes?: Obj } | undefined)?.outcomes ?? {};
  const spare = Object.keys(own).filter((o) => !ends.includes(o));
  return [['resolved'], ['failed'], ['abandoned'], ...spare.map((o) => ['outcomes', o])].map(
    (path) => deep(f, ['journal', ...path]),
  );
}

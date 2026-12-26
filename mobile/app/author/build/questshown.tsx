// What the player reads as a quest ends one way (final review F11): the show-text steps of the rules that bring that ending
// or answer it, read from the rules' own files, and the press that adds the first. The journal's words are questpage.tsx's.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Ending, Way } from '../../../../kernel/ts/play/questpath.ts';
import { formOf } from './first.tsx';
import { set, type Obj } from './formwrite.ts';
import { fileOf, newRule } from './homes.tsx'; // a cycle: read at render time only
import { kindOf, written } from './questways.ts';
import { lined } from './questwalk.tsx';
import * as quiet from './quiet.tsx';
import { words } from './saidline.tsx';
import { act } from './sheet.tsx';
import { areaOf } from './thing.tsx';

const WORDS = {
  reads: 'As it ends, the player reads:',
  add: 'Words when it ends this way',
};
type Rule = { on?: Obj; steps?: Obj[] };
const told = { op: 'narrate', text: { prose: '~' } };
/** The rules' own files behind `ways`, each once; `f` is undefined while one is read. */
const rulesOf = (ways: Way[]) =>
  [...new Set(ways.map((w) => fileOf(written(w.ref).ref)))]
    .filter(Boolean) // one the story has not listed yet
    .map((file) => ({ file, f: formOf(file) }));

/** Ending `by` (`outcome`) of quest `key`, kept in `file`; `after`: the rules that answer the quest. `open`: its pencil is.
 * ponytail: a rule kept in an area's one file, a person's or a behaviour has no steps of its own file to read, so its words are
 * on its page alone; read them by their path in that file once an author keeps an ending there. */
export function shownWords(
  { key, file }: { key: string; file: string },
  { outcome, by, own }: Ending,
  event: 'quest_resolved' | 'quest_failed',
  after: Way[],
  open: boolean,
): ReactNode {
  const brings = rulesOf(by.filter((w) => kindOf(w.ref) === 'reaction'));
  const answers = rulesOf(after);
  if ([...brings, ...answers].some((r) => r.f === undefined)) return null;
  const mine = answers.filter(({ f }) => {
    const on = (f?.doc as Rule | undefined)?.on;
    return on?.event === event && on.outcome === outcome;
  });
  const said = [...brings, ...mine].flatMap(({ file: at, f }) =>
    ((f?.doc as Rule | undefined)?.steps ?? []).flatMap((s, i) =>
      s.op === 'narrate'
        ? [
            <View key={`${at} ${i}`}>
              {words({ file: at, f: f! }, ['steps', i, 'text'], '', quiet.words, { open }).body}
            </View>,
          ]
        : [],
    ),
  );
  if (said.length) return [quiet.sentence([WORDS.reads], false), ...said];
  if (!open) return null;
  const only = !own && by.length === 1 ? brings[0]?.f : undefined; // else no one rule is the ending's
  const steps = (only?.doc as Rule | undefined)?.steps ?? [];
  const ends = steps.findIndex((s) => /^quest\.(resolve|fail)$/.test(String(s.op)) && s.quest === key && s.outcome === outcome); // prettier-ignore
  const add = () =>
    ends < 0
      ? void newRule(areaOf(file), { event, quest: key, outcome }, { steps: [told] })
      : void set(only!.at, ['steps'], steps.toSpliced(ends + 1, 0, told));
  return lined('shown', act(WORDS.add, add, undefined, `shown ${outcome}`));
}

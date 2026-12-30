// What the player reads as a quest ends one way (final review F11): the show-text steps of the rules that bring that ending
// or answer it, read from the rules' own files, or from the game where a rule has none, and the press that adds the first. The journal's words are questpage.tsx's.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Ending, Way } from '../../../../kernel/ts/play/questpath.ts';
import { ops, type Obj } from './formwrite.ts';
import { said } from './given.ts';
import { fileOf, newRule, ruleRows } from './homes.tsx'; // a cycle: read at render time only
import { madeOf } from './madepage.tsx';
import { newStep } from './newstep.ts';
import { kindOf, stepsOf, waitsFor, written } from './questways.ts';
import { lined } from './questwalk.tsx';
import * as quiet from './quiet.tsx';
import { words } from './saidline.tsx';
import { act } from './sheet.tsx';
import { areaOf } from './thing.tsx';

const WORDS = {
  reads: 'As it ends, the player reads:',
  add: 'Words when it ends this way',
  where: 'These words are in this rule: ',
};
type Rule = { steps?: Obj[] };
/** The step that shows words still to write. */
export const SHOW = { op: 'narrate', text: { prose: '~' } };
/** `ways`, each once: a rule of every room of an area is one (questways.ts `written`). */
const onceOf = (ways: Way[]) => [
  ...new Map(ways.map((w) => [`${written(w.ref).once} ${w.answer ?? ''}`, w])).values(),
];
/** The rules among `ways`; `m`: the rule's own file, none where it is kept in an area's one file, a person's or a
 * behaviour, undefined while it is read. */
const rulesOf = (ways: Way[]) =>
  onceOf(ways).flatMap((w) => {
    if (kindOf(w.ref) !== 'reaction') return [];
    const { ref } = written(w.ref);
    const file = fileOf(ref);
    const own = /(^|\/)reactions\//.test(file) ? madeOf(file, 'reactions', ref) : null;
    return [{ ref, file, m: own }];
  });

/** Ending `by` (`outcome`) of quest `key`, kept in `file`; `after`: the rules that answer the quest. `open`: its pencil is. */
export function shownWords(
  { key, file }: { key: string; file: string },
  { outcome, by, own }: Ending,
  event: 'quest_resolved' | 'quest_failed',
  after: Way[],
  open: boolean,
): ReactNode {
  const brings = rulesOf(by);
  const answers = rulesOf(after).filter((r) => waitsFor(r.ref, event, outcome));
  if ([...brings, ...answers].some((r) => r.m === undefined)) return null;
  const read = [...brings, ...answers].flatMap(({ ref, file: at, m }) => {
    const mine = (m?.f.doc as Rule | undefined)?.steps;
    const shown = (mine ?? stepsOf(ref)).flatMap((s, i) =>
      s.op === 'narrate'
        ? [
            <View key={`${ref} ${i}`}>
              {mine
                ? words({ file: at, f: m!.f }, ['steps', i, 'text'], '', quiet.words, { open }).body
                : quiet.words(heard(String(s.text)))}
            </View>,
          ]
        : [],
    );
    return shown.length && !mine ? [...shown, whereKept(ref)] : shown;
  });
  if (read.length) return [quiet.sentence([WORDS.reads], false), ...read];
  if (!open) return null;
  const only = !own && onceOf(by).length === 1 ? brings[0]?.m?.f : undefined; // else no one rule is the ending's
  const steps = (only?.doc as Rule | undefined)?.steps ?? [];
  const ends = steps.findIndex((s) => /^quest\.(resolve|fail)$/.test(String(s.op)) && s.quest === key && s.outcome === outcome); // prettier-ignore
  const add = () =>
    ends < 0
      ? void newRule(areaOf(file), { event, quest: key, outcome }, { steps: [SHOW] })
      : void newStep(
          only!.at,
          ['steps', ends + 1, 'text'],
          ops(['steps'], steps.toSpliced(ends + 1, 0, SHOW)),
        );
  return lined('shown', act(WORDS.add, add, undefined, `shown ${outcome}`));
}
/** Words `text` of the game; `…` for those it has not. */
const heard = (text: string) => (said(text) === text ? '…' : said(text));
/** Where words only read here are: a way to their rule. */
function whereKept(ref: string) {
  const { words: rule, open } = ruleRows([ref])[0]!;
  const it = {
    text: rule,
    key: ref,
    open: false,
    press: open!,
    leads: fileOf(ref) ? open : undefined,
  };
  return <View key={`where ${ref}`}>{quiet.sentence([WORDS.where, it, '.'], false)}</View>;
}

// What follows from what (loka-mgcff.10), each a page of lines with every thing by name: Trace says what sets, reads or
// uses a thing, Consequences what one leads to, Knowledge what a player may know by a beat, Pacing how much a part has to read.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import * as L from '../../../../kernel/ts/play/storylist.ts';
import { consequenceRows } from '../../../../kernel/ts/play/storyconseq.ts';
import { knowledge, pacing } from '../../../../kernel/ts/play/storyknow.ts';
import { answerWords } from './conversation.tsx';
import { known } from './known.ts';
import { note } from './note.tsx';
import * as quiet from './quiet.tsx';
import { refusal } from './roomedit.tsx';
import { sheets } from './sheet.tsx';
import { asName, plain } from './things.ts';

const WORDS = {
  trace: (what: string) => `Trace of ${what}`,
  consequences: (what: string) => `Consequences of ${what}`,
  knowledge: (n: string) => `Knowledge · Beat ${n}`,
  pacing: 'Pacing',
  nothing: 'Nothing here.',
  // what a row of Trace does to the thing: the kernel's label or the operation that names it
  traced: {
    'set at': 'Set by',
    'read at': 'Read by',
    'never set': 'Nothing sets it.',
    'never read': 'Nothing reads it.',
    unused: 'Nothing uses it.',
    'quest.activate': 'Started by',
    'quest.resolve': 'Finished by',
    'quest.fail': 'Failed by',
    'resource.adjust': 'Changed by',
    'status.apply': 'Put on by',
  } as Record<string, string>,
  used: 'Used by',
  beat: (n: number) => ` (Beat ${n})`,
  leads: {
    sets: 'Sets',
    then: 'Leads to',
    'then (failed)': 'If it fails, leads to',
    'quest.activate': 'Starts',
    'quest.resolve': 'Finishes',
    'quest.fail': 'Fails',
    reaches: 'Reaches',
  } as Record<string, string>,
  answer: 'Answer',
  read: 'Read by',
  settings: 'the world settings',
  unread: (fact: string) => `Nothing reads “${fact}”.`,
  value: { true: 'yes', false: 'no' } as Record<string, string>,
  knows: 'Knows',
  may: 'May know',
  not: 'Not yet',
  part: (n: number) => `Part ${n}`,
  words: (n: number) => (n === 1 ? '1 word' : `${n} words`),
  thin: 'thin',
};

type Said = (string | quiet.Value)[];
/** One line, `deep` set in under the one before it. */
const line = (said: Said, i: number, deep = false) => {
  const one = quiet.line('', false, undefined, quiet.sentence(said, false));
  return <View key={i}>{deep ? quiet.reply(one) : one}</View>;
};
/** A page of lines from the last /story; none yet (a refused compile), nothing listed. */
const page =
  (rows: (s: L.Story, arg: string) => ReactNode[]) =>
  (arg: string): ReactNode => {
    const lines = known.story ? rows(known.story, arg) : [];
    return [refusal(), ...(lines.length ? lines : [<View key="none">{note(WORDS.nothing)}</View>])];
  };

const traced = (r: L.TraceRow, i: number) => {
  const head = WORDS.traced[r.label] ?? WORDS.used;
  const by = r.ref && L.fromRef(r.ref) ? asName(r.ref) : r.ref && WORDS.settings;
  return line(by ? [`${head} `, by, r.beat ? WORDS.beat(r.beat) : ''] : [head], i);
};

type Row = ReturnType<typeof consequenceRows>[number];
/** What the kernel's row of what follows says: `fact` finds the fact a row names by its key alone. */
function followed(r: Row, fact: (key: string) => string): Said {
  const [key = '', given] = (r.key ?? '').split(' = ');
  const what = r.ref ? asName(r.ref) : key;
  if (r.label === 'choice') return [`${WORDS.answer} “${answerWords(r.at!.split('#')[0]!, key)}”`];
  if (r.label === 'never read') return [WORDS.unread(fact(key))];
  if (r.label === 'read via choice_resolved') return [`${WORDS.leads.then} `, what];
  if (r.label.startsWith('read via')) return [`${WORDS.read} `, r.ref ? what : WORDS.settings];
  if (!r.key && !r.ref) return [r.label]; // a condition's words, and how many more there are
  const value = given === undefined ? '' : `: ${WORDS.value[given] ?? given}`;
  return [`${WORDS.leads[r.label] ?? WORDS.leads.then} `, what, value];
}
const conseq = (s: L.Story, ref: string) => {
  const rows = consequenceRows(s, ref);
  const fact = (key: string) => {
    const of = rows.find((r) => r.ref && L.fromRef(r.ref)?.key === key)?.ref;
    return of ? plain(of) : key;
  };
  return rows.map((r, i) => line(followed(r, fact), i, !!r.depth));
};

sheets.trace = {
  title: (ref) => WORDS.trace(plain(ref)),
  body: page((s, ref) => L.trace(s, ref).map(traced)),
};
sheets.consequences = { title: (ref) => WORDS.consequences(plain(ref)), body: page(conseq) };
sheets.knowledge = {
  title: WORDS.knowledge,
  body: page((s, n) => {
    const { knows, may, not } = knowledge(s, Number(n));
    const all = [
      ...knows.map((ref) => [WORDS.knows, ref] as const),
      ...may.map((ref) => [WORDS.may, ref] as const),
      ...not.map((ref) => [WORDS.not, ref] as const),
    ];
    return all.map(([head, ref], i) => line([`${head}: `, asName(ref)], i));
  }),
};
sheets.pacing = {
  title: () => WORDS.pacing,
  body: page((s) =>
    pacing(s).map((p, i) => {
      const said = [WORDS.part(p.part + 1), p.title, WORDS.words(p.words), p.thin && WORDS.thin];
      return line([said.filter(Boolean).join(' · ')], i);
    }),
  ),
};
export { WORDS as FOLLOW };

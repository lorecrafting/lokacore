// What an answer does, in sentences (loka-mgcff.5), as itemsaid.ts says an item: each value a path within the answer, so a
// press opens its field there. Its words and its reply stand over them as the player reads them (talkpage.tsx).
import type { Step } from './formwrite.ts';
import { stat, type Named, type Piece } from './itemsaid.ts';
import { joined, times } from './personsaid.ts';

type Obj = Record<string, any>;
type Value = (text: unknown, ...path: Step[]) => Piece;
type Say = (c: Obj, v: Value, named: Named) => Piece[];
const ESCORT: Record<string, string> = {
  start: 'start following the player',
  rejoin: 'follow the player again',
  complete: 'stop following: the escort is done',
};
const PATROL: Record<string, string> = {
  start: 'start their patrol',
  continue: 'go on with their patrol',
  rejoin: 'take the player along on their patrol again',
  restart: 'start their patrol over',
};
const sum = (p: Obj, named: Named) => `${p.amount ?? '…'} ${named('resource', p.resource)}`;
/** What a test measures, and what it must reach. */
function test(c: Obj, named: Named) {
  const kind = ['skill', 'attribute', 'resource'].find((k) => c[k] !== undefined);
  const least = c.npc === undefined ? (c.rating ?? c.difficulty) : named('npc', c.npc);
  return `${kind ? stat(named(kind, c[kind])) : '…'} against ${least ?? '…'}`;
}
const within = ({ from, through }: Obj) =>
  from === undefined ? 'until a set time' : through === undefined ? 'from a set time' : 'between two set times'; // prettier-ignore

/** Each part of an answer, in the order it plays. */
export const SAY: Record<string, Say> = {
  policy: (c, v, named) => ['Offered only if ', v(named('condition', c.policy), 'policy'), '.'],
  availability: (c, v) => ['Offered only ', v(within(c.availability), 'availability'), '.'],
  check: (c, v, named) => ['It tests ', v(test(c.check, named), 'check'), '.'],
  once: (c, v) => c.check ? ['It ', v('cannot be picked again', 'once'), '.'] : ['It can be picked ', v('once', 'once'), '.'], // prettier-ignore
  asked: (c, v) => ['It ', v(c.check ? 'dims' : 'dims once picked', 'asked'), '.'],
  sitting: (_, v) => ['It ', v('hides until the next talk', 'sitting'), '.'],
  lesson_payment: (c, v, named) => ['The player pays ', v(sum(c.lesson_payment, named), 'lesson_payment'), '.'], // prettier-ignore
  payment: (c, v, named) => ['They pay the player ', v(sum(c.payment, named), 'payment'), '.'],
  hand_over: (c, v, named) => ['The player gives ', v(named('role', c.hand_over.item), 'hand_over'), '.'], // prettier-ignore
  receive: (c, v, named) => ['The player gets ', v(named('role', c.receive.item), 'receive'), '.'],
  exchange: (_, v) => ['It ', v('swaps the quest’s items', 'exchange'), '.'],
  accept: (c, v, named) => ['It starts ', v(named('quest', c.accept), 'accept'), '.'],
  steps: (c, v, named) => [
    'What happens: ',
    ...joined(c.steps.map((s: Obj, i: number) => [v(named('step', s), 'steps', i)])),
    '.',
  ],
  escort: (c, v) => ['They ', v(ESCORT[c.escort.transition] ?? '…', 'escort'), '.'],
  patrol: (c, v) => ['They ', v(PATROL[c.patrol.transition] ?? '…', 'patrol'), '.'],
  story_point: (c, v) => ['It reaches ', v(c.story_point.replace('/', ': ').replaceAll('_', ' '), 'story_point'), '.'], // prettier-ignore
  narration_variants: (c, v) => ['It has ', v(times(c.narration_variants.length, 'other reply', 'other replies'), 'narration_variants'), '.'], // prettier-ignore
};
const ALWAYS = ['policy', 'availability', 'check', 'narration_variants']; // the rest is done only once a test is passed
const ifPassed = ([first, ...more]: Piece[]): Piece[] => {
  const said = String(first).replace(/^What happens: /, '');
  return [`If passed, ${said.charAt(0).toLowerCase()}${said.slice(1)}`, ...more];
};
/** Where an answer leads: a line's first words, `back` to the answers, or the `end`. */
export type Way = { line?: string } | 'back' | 'end'; // none: a line not written yet
const quoted = (line: string) => /^["“]/.test(line); // speech, in its own marks
const way = (to: Way, v: Value, link: string, fails: boolean): Piece[] =>
  typeof to === 'object' && to.line === undefined
    ? [fails ? 'If failed, it leads to ' : 'It leads to ', v('an unwritten line', link), '.']
    : typeof to === 'object'
      ? [
          `${fails ? 'If failed, it leads to ' : 'It leads to '}${quoted(to.line!) ? '' : '“'}`,
          v(to.line, link),
          quoted(to.line!) ? '.' : '”.',
        ]
      : [
          fails ? 'If failed, ' : 'Then ',
          v(to === 'end' ? 'the talk ends' : 'back to the answers', link),
          '.',
        ];

/** What answer `c` does, a sentence a part it has, then where it leads, `failed` for a test's other way. */
export function answerSaid(c: Obj, name: Named, then: Way, failed?: Way): { said: Piece[] }[] {
  const named: Named = (kind, v) => (v === undefined ? '…' : name(kind, v)); // not given yet (held.ts)
  const v: Value = (text, ...path) => ({ path, text: String(text ?? '…') });
  return [
    ...Object.keys(SAY)
      .filter((k) => c[k] !== undefined && (!Array.isArray(c[k]) || c[k].length))
      .map((k) => {
        const said = SAY[k]!(c, v, named);
        return { said: c.check && !ALWAYS.includes(k) ? ifPassed(said) : said };
      }),
    { said: way(then, v, 'then', false) },
    ...(failed ? [{ said: way(failed, v, 'then_failed', true) }] : []),
  ];
}

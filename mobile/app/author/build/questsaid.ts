// What a quest is, in sentences (loka-mgcff.6), as itemsaid.ts says an item: how it begins, its goal, and what brings each of
// its ends. `v` is a value of the quest's own, whose press opens its field; what brings it from elsewhere is a `go`.
import type { Named, Piece } from './itemsaid.ts';
import { times } from './personsaid.ts';
import type { Step } from './formwrite.ts';

type Obj = Record<string, any>;
/** `text` as a value at `path`, or, its parent's to change, as plain words. */
export type Value = (text: string, ...path: Step[]) => Piece;
/** A thing of its own that starts or ends the quest: its kind, and its name in words. */
export type Way = { kind: string; words: string; key: string };

/** The end of speech, its own full stop kept as the sentence's. */
const close = (said: string) => (/[.!?…]$/.test(said) ? '”' : '”.');

/** What each of `ways` is, a sentence each. */
export const waysSaid = (ways: Way[]): Piece[][] =>
  ways.map(({ kind, words, key }) => {
    const it = { go: key, text: words };
    if (kind === 'dialogue') {
      const end = words.lastIndexOf('”') + 1; // the answer alone is the press; whom it is said to stands after it
      return ['The player says ', { go: key, text: words.slice(0, end) }, `${words.slice(end)}.`];
    }
    if (kind === 'action') return ['The player does ', it, '.'];
    if (kind === 'scene') return ['The cutscene ', it, ' plays.'];
    return /^(When|Every) /.test(words) ? [it, '.'] : ['The rule ', it, ' runs.'];
  });

/** What it is called: its page's title says it, so this is only for changing it. */
export const calledSaid = (q: Obj, v: Value, named: Named): Piece[] => [
  'The journal calls it “',
  v(named('text', q.name), 'name'),
  close(named('text', q.name)),
];
/** Whether it can be taken again, unless what it extends is not read yet (`unread`); a press only where that is
 * written, as only a swap of items may be taken again (kernel/ts/play/allowed.ts); `parent`: the quest it extends. */
export const isSaid = (q: Obj, v: Value, parent?: string, unread = false): Piece[][] => [
  ...(unread && q.repeatable === undefined
    ? []
    : [['It can be taken ', q.repeatable === undefined ? 'once' : v(q.repeatable ? 'again and again' : 'once', 'repeatable'), '.']]), // prettier-ignore
  ...(parent ? [[`What has no pencil is written in ${parent}.`]] : []),
];

/** The real minutes from its start until time runs out, at `rate` game seconds to a real one: its clock and its hints' are one
 * (kernel/ts/src/view/quest_journal.ts). One for the goal met counts from later still, so it too is late at these. */
const lasts = (q: Obj, rate?: number) =>
  rate && q.deadline?.after !== undefined ? q.deadline.after / rate / 60 : undefined;
/** `ends`: the real minutes it has before time runs out, where that is known. */
const hints = (j: Obj, v: Value, named: Named, stage: string, ends = Infinity): Piece[][] => {
  const all = (j.hints?.[stage] ?? []) as Obj[];
  const at = ['journal', 'hints', stage];
  if (all.length === 1) {
    const said = named('text', all[0]!.text);
    return [
      [`After ${times(all[0]!.after, 'real minute')}, a hint: “`, v(said, ...at), close(said)],
      ...(all[0]!.after >= ends ? [['Time runs out before the hint shows.']] : []),
    ];
  }
  const after = all.map((h) => h.after);
  const unseen = after.filter((n) => n >= ends);
  return all.length
    ? [
        ['It gives ', v(times(all.length, 'hint'), ...at), `, after ${after.slice(0, -1).join(', ')} and ${times(after.at(-1), 'real minute')}.`], // prettier-ignore
        ...(unseen.length ? [[`Time runs out before the hint after ${unseen[0]}.`]] : []),
      ]
    : [];
};

/** What starts it, and what the journal has beside its words while it runs; `held`: the game has it, so what starts it is known. */
export function beginSaid(
  q: Obj,
  v: Value,
  named: Named,
  ways: Way[],
  held: boolean,
  rate?: number,
): Piece[][] {
  const { offer, journal: j = {} } = q;
  const { npc, room } = offer?.target ?? {};
  const where = npc ? ` with ${named('npc', npc)}` : room ? ` in ${named('room', room)}` : '';
  const others = (j.active_variants ?? []).length;
  return [
    ...(offer
      ? [['The player picks “', v(named('text', offer.label), 'offer'), `”${where}.`]]
      : []),
    ...waysSaid(ways),
    ...(offer || ways.length
      ? []
      : [[held ? 'Nothing starts it yet.' : 'What starts it shows once the game has it.']]),
    ...(others ? [['Its words change with ', v(times(others, 'condition'), 'journal', 'active_variants'), '.']] : []), // prettier-ignore
    ...hints(j, v, named, 'active', lasts(q, rate)),
  ];
}

/** When its goal is met. `unread`: its parent has it, and the game does not hold the quest yet. */
function goal(q: Obj, v: Value, named: Named, unread: boolean): Piece[] {
  const { evidence, policy, item_acquired: item } = q.objective ?? {};
  const at = (text: string) => v(text, 'objective');
  if (q.exchange) return ['When ', v('its swap of items', 'exchange'), ' can be made.']; // the engine asks for nothing else
  if (evidence === 'patrol')
    return ['When ', at('a patrol'), ...(q.patrol ? [' led by ', v(named('npc', q.patrol.npc), 'patrol')] : []), ' is completed.']; // prettier-ignore
  if (evidence === 'expedition')
    return ['When ', at('an expedition'), ' is ', q.expedition ? v('walked to its end', 'expedition') : 'walked to its end', '.']; // prettier-ignore
  if (item !== undefined) return ['When ', at(`the player gets ${named('item', item)}`), ' after it starts.']; // prettier-ignore
  if (policy) return ['When ', at(named('condition', policy)), '.'];
  return unread
    ? ['Its goal is written in the quest it extends.']
    : ['The goal is ', at('not set yet'), '.'];
}
/** What its goal does not use: a condition beside a swap, or the walk of another kind of goal, which the compiler refuses. */
function unused(q: Obj, v: Value, named: Named, unread: boolean): Piece[][] {
  const { evidence, policy } = q.objective ?? {};
  if (unread && !evidence) return []; // its parent's goal may be the one that uses it
  const spare = [['patrol', 'a patrol'], ['expedition', 'an expedition']].filter(([k]) => q[k!] && k !== evidence); // prettier-ignore
  return [
    ...(q.exchange && policy ? [['It does not wait until ', v(named('condition', policy), 'objective'), ': a swap sets its own goal.']] : []), // prettier-ignore
    ...spare.map(([k, words]) => [
      'It also has ',
      v(words!, k!),
      ', which this goal does not use.',
    ]),
  ];
}
/** Its goal, and what the journal has beside its words once it is met. */
export const goalSaid = (
  q: Obj,
  v: Value,
  named: Named,
  unread: boolean,
  rate?: number,
): Piece[][] => [
  goal(q, v, named, unread),
  ...unused(q, v, named, unread),
  ...hints(q.journal ?? {}, v, named, 'objectives_met', lasts(q, rate)),
];

/** What brings an ending; `own`: the engine does, once the goal is met, or as time runs out. */
export const endSaid = (ways: Way[], own?: Piece[]): Piece[][] => [
  ...waysSaid(ways),
  ...(own ? [own] : []),
];
/** When time runs out: in game time, and in real time where `rate` game seconds pass in a real one. */
export const lateSaid = (
  limit: Obj | undefined,
  v: Value,
  dur: (n: number) => string,
  rate?: number,
): Piece[] =>
  limit?.after === undefined
    ? ['Time runs out at ', v('a set time', 'deadline'), '.']
    : [
        'Time runs out ',
        v(`${dur(limit.after)} of game time`, 'deadline'),
        ` after it starts${rate ? `, about ${dur(Math.ceil(limit.after / rate))} of real time` : ''}.`,
      ];

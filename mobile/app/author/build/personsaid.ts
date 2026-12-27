// Who a person is, a sentence for each part they have (loka-mgcff.3), as itemsaid.ts says an item. What is kept in files of
// its own (their conversations, their wares) is a piece that opens its part under Everything else.
import { often } from '../../../../kernel/ts/play/say.ts';
import type { Step } from './formwrite.ts';
import type { Named, Piece } from './itemsaid.ts';

type Obj = Record<string, any>;
export const times = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** `parts`, the last joined with `and`. */
export const joined = (parts: Piece[][]) =>
  parts.flatMap((p, i) => [...(i ? [i === parts.length - 1 ? ' and ' : ', '] : []), ...p]);
/** The rooms an hour may send them to: a key, a ref, or what a walk or its cases hold; the usual one first. */
const roomsOf = (v: any): unknown[] =>
  Array.isArray(v) ? [...v].reverse().flatMap(roomsOf) : [v?.room ?? v];

type Value = (text: unknown, ...path: Step[]) => Piece;
type Say = (d: Obj, v: Value, named: Named) => Piece[];
const SAY: Record<string, Say> = {
  daily_schedule: ({ daily_schedule, schedule_cases: compiled }, v, named) => {
    const hours = Object.keys(daily_schedule).sort((a, b) => Number(a) - Number(b));
    if (!hours.length) return ['Their day has no hours yet.'];
    // compiled (a parent's), an hour's cases stand apart from its usual room
    const rooms = (h: string) => [daily_schedule[h], compiled?.[h] ?? []].flatMap(roomsOf);
    const stop = (h: string) => [
      v([...new Set(rooms(h).map((x) => named('room', x)))].join(' or '), 'daily_schedule', h),
      ` from ${h}:00`,
    ];
    return ['Their day: ', ...joined(hours.map(stop)), '.'];
  },
  name_variants: ({ name_variants: all }, v, named) =>
    all.flatMap((n: Obj, i: number) => [
      ...[i ? ' If ' : 'If ', v(named('condition', n.when), 'name_variants', i, 'when')],
      ...[', they are called “', v(named('text', n.description), 'name_variants', i), '”.'],
    ]),
  hp: ({ hp, attack: a, unattackable }, v) => {
    const never = [v('cannot be attacked', 'unattackable'), '.'];
    if (!hp)
      return unattackable
        ? ['They ', ...never]
        : ['They have no hit points, so nobody can fight them.'];
    const has = [
      'They have ',
      v(hp.maximum, 'hp', 'maximum'),
      ` hit point${hp.maximum === 1 ? '' : 's'}`,
    ];
    if (unattackable) return [...has, ' and ', ...never];
    if (!a) return [...has, '.'];
    return [
      ...[...has, ' and can fight: '],
      ...(a.attacks === undefined
        ? []
        : ['they strike ', v(often(a.attacks), 'attack', 'attacks'), ' a round, ']),
      ...['they hit ', v(a.chance, 'attack', 'chance'), '% of the time and do '],
      ...[v(a.damage_min, 'attack', 'damage_min'), ' to '],
      ...[v(a.damage_max, 'attack', 'damage_max'), ' damage.'],
    ];
  },
  disposition: ({ disposition: t }, v, named) => {
    const on = (k: string, said: string) => [
      `${said} `,
      v(named('condition', t[k]), 'disposition', k),
    ];
    const can = [
      ...(t.hostile ? [on('hostile', 'They are hostile when')] : []),
      ...(t.friendly
        ? [on('friendly', `${t.hostile ? 'friendly' : 'They are friendly'} when`)]
        : []),
    ];
    return [
      ...(can.length ? joined(can) : ['They are wary of the player']),
      '.',
      ...(t.attacks_on_arrival ? [' They attack when they walk in.'] : []),
      ...(t.arrest
        ? [' They arrest the player and take them to ', v(named('room', t.arrest.to), 'disposition', 'arrest'), '.'] // prettier-ignore
        : []),
    ];
  },
  behaviours: ({ behaviours: all }, v, named) => [
    `They have the behaviour${all.length === 1 ? '' : 's'} `,
    ...joined(all.map((b: any, i: number) => [v(named('behaviour', b?.behaviour ?? b), 'behaviours', i)])), // prettier-ignore
    '.',
  ],
};

/** What other files hold of them: how many conversations and services, and whether a spawn brings them. */
export type Kept = { conversations: number; services: number; spawned: boolean };
/** Who person `d` is, a sentence a part they have. */
export function personSaid(d: Obj, named: Named, kept: Kept): { part: string; said: Piece[] }[] {
  const v: Value = (text, ...path) => ({ path, text: String(text ?? '…') });
  const has = [
    kept.conversations && {
      ...{ go: 'Conversations', text: times(kept.conversations, 'conversation') },
    },
    // a list in their file, by item once compiled (their parent's)
    d.shop && {
      ...{ go: 'Shop', text: `${times(Object.keys(d.shop.offers ?? {}).length, 'thing')} to sell` },
    },
    kept.services && { go: 'Services', text: times(kept.services, 'service') },
  ].filter(Boolean) as Piece[];
  return [
    ...(kept.spawned
      ? [{ part: 'spawned', said: ['They come by ', { go: 'Placement', text: 'a spawn' }, '.'] }]
      : []),
    ...(has.length
      ? [{ part: 'has', said: ['They have ', ...joined(has.map((p) => [p])), '.'] }]
      : []),
    ...Object.keys(SAY)
      .filter((k) => (k === 'hp' ? d.hp || d.attack || d.unattackable : d[k]))
      .filter((k) => !Array.isArray(d[k]) || d[k].length)
      .map((part) => ({ part, said: SAY[part]!(d, v, named) })),
  ];
}

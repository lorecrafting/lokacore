// What an item is, a sentence for each part it has (docs/design: loka-mgcff.2). A value in one is a path into its file, so
// a press can open the field there; what no sentence says stays under Everything else (thing.tsx).
import type { Step } from './formwrite.ts';

/** Words, a value at its path in the file, or (`go`) what opens a part of the page. */
export type Piece = string | { path: Step[]; text: string } | { go: string; text: string };
export type Named = (kind: string, value: unknown) => string;
type Obj = Record<string, any>;
const HELD: Record<string, string> = {
  wield: 'fights with it',
  off_hand: 'holds it in the other hand',
  light: 'holds it for light',
  cloak: 'wears it as a cloak',
};
/** How long `units` of game time are, `hour` of them an hour. */
function lasts(units: number, hour: number) {
  const [n, unit] = units >= hour ? [units / hour, 'hour'] : [(units * 60) / hour, 'minute'];
  const said = Math.round(n * 10) / 10;
  return `${said} ${unit}${said === 1 ? '' : 's'}`;
}
const list = (v: unknown, named: Named) =>
  (Array.isArray(v) ? v : []).map((x) => named('status', x?.status ?? x)).join(' and ') || '…';

/** A pool as the status line has it: HP, MV; a longer name as it is. */
export const pool = (name: string) => (name.length < 3 ? name.toUpperCase() : name);
const STATS: Record<string, string> = { str: 'strength', dex: 'dexterity', con: 'constitution', int: 'intelligence', wis: 'wisdom', cha: 'charisma' }; // prettier-ignore
/** An attribute whose key is a common short form, in full; any other as it is named. */
export const stat = (name: string) => STATS[name] ?? name;
/** One sentence, or none where the item has not that part. `v` is a value with its path. */
type Value = (text: unknown, ...path: Step[]) => Piece;
type Say = (d: Obj, v: Value, named: Named, hour: number) => Piece[];
const SAY: Record<string, Say> = {
  weapon: ({ weapon: { attack: a = {}, skill } }, v, named) => {
    const at = (k: string) => v(a[k], 'weapon', 'attack', k);
    return [
      'A weapon. It ',
      ...(a.attacks === undefined ? [] : ['strikes ', at('attacks'), ' times a round, ']),
      ...['hits ', at('chance'), '% of the time and does ', at('damage_min'), ' to '],
      ...[at('damage_max'), ...(a.kind === undefined ? [] : [' ', at('kind')]), ' damage.'],
      ...(skill === undefined
        ? []
        : [' It uses the ', v(named('skill', skill), 'weapon', 'skill'), ' skill.']),
    ];
  },
  edible: ({ edible: e }, v, named) => {
    const gives = [
      e.amount !== undefined && [
        ...['restores ', v(e.amount, 'edible', 'amount'), ' '],
        v(pool(named('resource', e.resource)), 'edible', 'resource'),
      ],
      e.applies && ['gives ', v(list(e.applies, named), 'edible', 'applies')],
      e.cures && ['cures ', v(list(e.cures, named), 'edible', 'cures')],
    ].filter(Boolean) as Piece[][];
    const said = gives.flatMap((g, i) => [
      i ? (i === gives.length - 1 ? ' and ' : ', ') : '',
      ...g,
    ]);
    return ['Food. Eating it ', ...(said.length ? said : ['does nothing yet']), '.'];
  },
  slot: ({ slot }, v) => [
    'The player ',
    v(HELD[slot] ?? `wears it on the ${String(slot).replace(/_/g, ' ')}`, 'slot'),
    '.',
  ],
  fuel: ({ fuel: f }, v, named, hour) => {
    const at = (k: string) => v(f[k], 'fuel', k);
    if (f.kind === 'supply')
      return ['It refills a light with ', at('capacity'), ' ', at('unit'), '.'];
    return [
      ...['A light. It holds ', at('capacity'), ' ', at('unit'), ' at most, '],
      ...[at('initial'), ' at the start'],
      ...(f.rate > 0
        ? ['; a full one burns for ', v(lasts(f.capacity / f.rate, hour), 'fuel', 'rate')]
        : []),
      '.',
      ...(f.supply === undefined
        ? []
        : [' ', v(named('item', f.supply), 'fuel', 'supply'), ' refills it.']),
    ];
  },
  vessel: ({ vessel: { capacity, unit_label, initial } }, v, named) => [
    ...['It holds up to ', v(capacity, 'vessel', 'capacity'), ' '],
    ...[v(named('text', unit_label), 'vessel', 'unit_label'), ' of liquid'],
    ...(initial
      ? [
          ...[', with ', v(initial.quantity, 'vessel', 'initial', 'quantity'), ' of '],
          ...[v(named('liquid', initial.kind), 'vessel', 'initial', 'kind'), ' at the start'],
        ]
      : []),
    '.',
  ],
  container: ({ capacity, barrier }, v, named) => [
    'It holds items',
    ...(capacity === undefined ? [] : [', ', v(capacity, 'capacity'), ' at most']),
    ...(barrier === undefined ? [] : [', behind ', v(named('barrier', barrier), 'barrier')]),
    '.',
  ],
  readable: ({ readable: { topic } }, v, named) => [
    'It can be read',
    ...(topic === undefined
      ? []
      : [', and teaches ', v(named('topic', topic), 'readable', 'topic')]),
    '.',
  ],
  bandage: ({ bandage: b }, v, named) => [
    ...['A bandage. It stops ', v(named('bleed', b.effect), 'bandage', 'effect'), ' and needs '],
    ...[v(named('skill', b.skill), 'bandage', 'skill'), '.'],
  ],
  mass_grams: ({ mass_grams }, v) => ['It weighs ', v(mass_grams, 'mass_grams'), ' g.'],
};

/** What item `d` is, a sentence a part it has, in one order; a value still to be written reads `…`. */
export function itemSaid(d: Obj, named: Named, hour = 3600): { part: string; said: Piece[] }[] {
  const v = (text: unknown, ...path: Step[]): Piece => ({ path, text: String(text ?? '…') });
  return Object.keys(SAY)
    .filter((k) => d[k] !== undefined && d[k] !== false)
    .map((part) => ({ part, said: SAY[part]!(d, v, named, hour) }));
}

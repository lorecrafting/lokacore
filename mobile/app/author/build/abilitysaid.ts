// What a spell, an action, a skill or a status is, in sentences (abilitypage.tsx), as itemsaid.ts says an item. A value in
// one is a path into its file, so a press opens its field there; what no sentence says stays under Everything else.
import { unwritten } from '../prose_rules.ts';
import { span } from '../../../../kernel/ts/play/say.ts';
import type { Step } from './formwrite.ts';
import { bare } from './refs.ts';
import { pool, stat, type Named, type Piece } from './itemsaid.ts';

export type Obj = Record<string, any>;
export type Value = (text: string, ...path: Step[]) => Piece;
type Short = (steps: unknown) => string;
export type Clock = (seconds: unknown) => string; // which clock a length of time is on (madepage.tsx `clocked`)
export const list = (all: string[], by = 'and') =>
  all.length < 2 ? (all[0] ?? '…') : `${all.slice(0, -1).join(', ')} ${by} ${all.at(-1)}`;
export const words = (key: unknown) => String(key ?? '…').replaceAll('_', ' ');
export const some = (v: unknown): any[] => (Array.isArray(v) ? v : []);
/** The names list `v` holds; one a pattern asks for, as it is said (madepage.tsx `filled`). */
export const each = (v: unknown): any[] => (typeof v === 'string' ? [v] : some(v));

const SCOPE: Record<string, string> = {
  room_occupants: 'someone there',
  room_contents: 'an item there',
  inventory: 'an item they carry',
};
/** The commands that belong to a thing of their own (fits.ts `ASKED`), in Build's words for it. */
const OWN: Record<string, string> = {
  use_transport: 'riding a way to travel',
  use_service: 'getting a service',
  harvest: 'gathering what is there',
  expedition: 'a step of an expedition',
};
/** What is done to what, and when it can be. */
function done(d: Obj, v: Value, named: Named): Piece[] {
  const only = d.policy ? [', if ', v(named('condition', d.policy), 'policy')] : [];
  // its condition is asked as it is lined up, and again as the round uses it
  if (d.command === undefined && d.target?.kind === 'move')
    return ['The player lines it up in a fight', ...only, ', and a round uses it'];
  return [...how(d, v, named), ...only];
}
function how(d: Obj, v: Value, named: Named): Piece[] {
  const t = (d.target ?? {}) as Obj;
  if (d.command !== undefined)
    return ['What it does is the game’s own: ', v(OWN[d.command] ?? words(d.command), 'command')];
  if (t.kind === 'spell')
    return [
      ...['The player says “', v(String(t.word ?? '…'), 'target', 'word'), '”'],
      ...(t.aimed
        ? [' at ', v(list(some(t.aimed.scopes).map((s) => SCOPE[s] ?? words(s)), 'or'), 'target', 'aimed')] // prettier-ignore
        : []),
    ];
  if (t.kind === 'use') {
    const { tag, liquid } = (t.tool ?? {}) as Obj;
    const tool = tag ? `an item tagged ${words(tag)}` : liquid ? `a container of ${named('liquid', liquid)}` : '…'; // prettier-ignore
    return ['The player does it with ', v(tool, 'target', 'tool')];
  }
  return [
    ...[
      'The player does it at the ',
      v(named('detail', { room: t.room, key: t.detail }), 'target', 'detail'),
    ],
    ...[' in ', v(named('room', t.room), 'target', 'room')],
  ];
}
/** What its test asks. */
function tests({ check: c }: Obj, named: Named) {
  const skill = c.skill ? named('skill', c.skill) : undefined;
  if (c.kind === 'luck') return `${c.chance ?? '…'}% luck`;
  if (c.kind === 'threshold') return `at least ${c.difficulty ?? '…'} ${pool(named('resource', c.resource))}`; // prettier-ignore
  if (c.kind === 'attribute_threshold')
    return `${stat(named('attribute', c.attribute))} of at least ${c.difficulty ?? '…'}`;
  const by = skill ?? (c.attribute ? stat(named('attribute', c.attribute)) : 'chance');
  if (c.kind === 'opposed') return c.npc ? `${by} against ${named('npc', c.npc)}` : by;
  return c.kind === 'track' ? `finding a trail${skill ? ` by ${skill}` : ''}` : '…';
}
/** A spell or an action. `short`: steps in one line. */
export function actionSaid(d: Obj, v: Value, named: Named, short: Short, clock: Clock): Piece[][] {
  const { success, failure } = (d.outcomes ?? {}) as Record<string, Obj | undefined>;
  const craft = d.craft as Obj | undefined;
  /** Items by name, those of one name once: which of them it is, the field says. */
  const items = (x: Obj | undefined) => {
    const names = some(x?.items).map((i) => bare(named('item', i)));
    return list([...new Set(names)], 'or');
  };
  const time = (k: string) => [v(length(d[k]), k), clock(d[k]), '.'];
  return [
    [...done(d, v, named), '.'],
    ...(d.target?.kind !== 'spell' && each(d.aliases).length
      ? [['The player can type ', v(list(each(d.aliases).map((a) => (a === d.aliases ? a : `“${a}”`)), 'or'), 'aliases'), '.']] // prettier-ignore
      : []),
    ...(each(d.costs).length
      ? [['It costs ', v(list(each(d.costs).map((c) => c === d.costs ? c : `${c.amount ?? '…'} ${pool(named('resource', c.resource))}`)), 'costs'), '.']] // prettier-ignore
      : []),
    ...(d.check ? [['Its test is ', v(tests(d, named), 'check'), '.']] : []),
    ...(some(success?.steps).length
      ? [[d.check ? 'When it works: ' : 'What it does: ', v(short(success!.steps), 'outcomes', 'success', 'steps'), '.']] // prettier-ignore
      : []),
    ...(some(failure?.steps).length
      ? [['When the test fails: ', v(short(failure!.steps), 'outcomes', 'failure', 'steps'), '.']]
      : []),
    ...(craft?.consume || craft?.yield
      ? [
          [
            ...(craft.consume ? ['It uses up ', v(`${craft.consume.quantity === 1 ? '' : `${craft.consume.quantity ?? '…'} of `}${items(craft.consume)}`, 'craft')] : []), // prettier-ignore
            ...(craft.yield ? [craft.consume ? ' and gives ' : 'It gives ', v(items(craft.yield), 'craft')] : []), // prettier-ignore
            '.',
          ],
        ]
      : []),
    // the engine moves the clock on as it is done: the player does not wait
    ...(d.duration === undefined ? [] : [['It takes ', v(length(d.duration), 'duration'), ' of game time, which passes at once.']]), // prettier-ignore
    ...(d.cooldown === undefined ? [] : [['It cannot be done again for ', ...time('cooldown')]]),
  ];
}

/** What it is called: its page's title says it, so this is only for changing it. */
export const calledSaid = (d: Obj, v: Value, named: Named): Piece[] => {
  const name = named('text', d.name);
  return unwritten(name) ? ['It has ', v('no name yet', 'name'), '.'] : ['It is called “', v(name, 'name'), '”.']; // prettier-ignore
};

export function skillSaid(d: Obj, v: Value, named: Named): Piece[][] {
  const levels = some(d.growth).length + 1;
  const if_ = (k: string) => v(named('condition', d[k]), k);
  return [
    ...(d.profession ? [['It is listed under ', v(named('text', d.profession), 'profession'), '.']] : []), // prettier-ignore
    ...(d.prerequisite ? [['They can learn it if ', if_('prerequisite'), '.']] : []),
    ...(d.hidden ? [['It is ', v('hidden', 'hidden'), ' until they can.']] : []),
    ...(d.qualification ? [['It works only if ', if_('qualification'), '.']] : []),
    ...(d.growth ? [['It grows with use, to ', v(`level ${levels}`, 'growth'), '.']] : []),
  ];
}

/** What a status does while it lasts, each a value over its field. */
function effects(d: Obj, v: Value, named: Named): Piece[][] {
  const size = (n: unknown) => (Number.isFinite(n) ? Math.abs(n as number) : '…'); // one Checks refuses is no number
  const change = (n: unknown) => `${size(n)} ${Number(n) < 0 ? 'lower' : 'higher'}`;
  const moves = (n: unknown) => `${Number(n) < 0 ? 'takes' : 'gives'} ${size(n)}`;
  const of = (resource: unknown) => pool(named('resource', resource));
  const does = (all: unknown) => list(some(all).map((a) => named('action', a)), 'or'); // prettier-ignore
  return [
    ...(some(d.modifies).length
      ? [[v(list(some(d.modifies).map((m) => `${stat(named('attribute', m.attribute))} is ${change(m.modifier)}`)), 'modifies')]] // prettier-ignore
      : []),
    ...(d.per_tick
      ? [
          [
            'it ',
            v(moves(d.per_tick), 'per_tick'),
            ' ',
            v(of(d.resource), 'resource'),
            ' each time',
          ],
        ]
      : []),
    ...(some(d.ticks).length
      ? [['it ', v(list(some(d.ticks).map((t) => `${moves(t.per_tick)} ${of(t.resource)}`)), 'ticks'), ' each time']] // prettier-ignore
      : []),
    ...(d.resistances
      ? [[v(list(Object.entries(d.resistances).map(([k, n]) => `${words(k)} damage is ${size(n)}% ${Number(n) < 0 ? 'higher' : 'lower'}`)), 'resistances')]] // prettier-ignore
      : []),
    ...(d.blocks ? [['they cannot do ', v(does(d.blocks), 'blocks')]] : []),
    ...(d.allows ? [['they can do only ', v(does(d.allows), 'allows')]] : []),
    ...(d.fear ? [['they ', v('flee a fight', 'fear')]] : []),
    ...(d.concealment ? [['they are ', v(words(d.concealment), 'concealment')]] : []),
  ];
}
export function statusSaid(d: Obj, v: Value, named: Named): Piece[][] {
  const kind = { buff: 'good', debuff: 'bad' }[String(d.kind)];
  const all = effects(d, v, named).flatMap((e, i) => [i ? '; ' : '', ...e]);
  return [
    ...(kind ? [['It is a ', v(kind, 'kind'), ' status.']] : []),
    ...(all.length ? [['While it lasts, ', ...all, '.']] : []),
  ];
}
/** Whether a status takes effect again and again: one that moves no pool never does, nor says its words for it (the engine's `ticksOf`). */
export const repeats = (d: Obj) => (d.ticks ? !!some(d.ticks).length : d.per_tick !== undefined);
/** How long; what a pattern asks for, as it is said. */
export const length = (s: unknown) => (typeof s === 'number' ? span(s) : String(s ?? '…'));
/** How often, as said: every hour, every 20 minutes. */
export const every = (s: unknown) =>
  typeof s === 'string' ? `As often as ${s}` : `Every ${length(s).replace(/^1 /, '')}`;
/** When a status takes effect, and when it ends. */
export const eachSaid = (d: Obj, v: Value, clock: Clock): Piece[] => [
  v(every(d.tick_every), 'tick_every'),
  `${clock(d.tick_every)}.`,
];
export const lastsSaid = (d: Obj, v: Value, clock: Clock): Piece[] =>
  d.duration === 'permanent'
    ? [v('When it is cured', 'duration'), '.']
    : [v(`After ${length(d.duration)}`, 'duration'), `${clock(d.duration)}.`];

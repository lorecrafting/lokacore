// What a spawn, a transport, a building, a liquid and a bleed are, in sentences (worldpage.tsx), as abilitysaid.ts says a
// spell. Each says what the engine does (kernel/ts/src/mechanics), so a field it leaves out in a case is under Everything else.
import {
  each,
  every,
  length,
  list,
  words,
  type Clock,
  type Obj,
  type Value,
} from './abilitysaid.ts';
import { bare } from './refs.ts';
import { otherwise } from './servicesaid.ts';
import { pool, weighs, type Named, type Piece } from './itemsaid.ts';

const n = (x: unknown) => String(x ?? '…');
const hour = (h: unknown) => (typeof h === 'number' ? `${h}:00` : n(h));
/** Whether condition `p` never holds: not all of nothing, as a spawn whose members stay is written. */
const never = (p: Obj | undefined) =>
  p?.op === 'not' && p.item?.op === 'all' && !p.item.items?.length;

/** Whether only a rule brings a spawn's members. */
const none = (d: Obj) => d.day_target === 0 && d.night_target === 0;
/** How many a spawn brings, and when. Its numbers are how far it fills up: none is taken away at dawn. */
function many(d: Obj, v: Value, named: Named): Piece[] {
  const [day, night] = [v(n(d.day_target), 'day_target'), v(n(d.night_target), 'night_target')];
  const cap = v(n(d.cap), 'cap');
  const who = d.npc === undefined ? [] : [' ', v(named('npc', d.npc), 'npc')];
  if (none(d))
    return ['Only a rule brings', ...(who.length ? who : [' them']), ': none comes by itself, ', day, ' by day and ', night, ' by night. There are never more than ', cap, ' at once.']; // prettier-ignore
  const hours = [v(hour(d.night_start), 'night_start'), ' to ', v(hour(d.night_end), 'night_end')];
  return ['It brings', ...who, who.length ? ': up to ' : ' up to ', day, ' by day and ', night, ' by night, from ', ...hours, ', never more than ', cap, ' at once.']; // prettier-ignore
}
/** Where a spawn's members walk, and when one comes by chance: both are at the same times. */
function moves(d: Obj, second: unknown, v: Value, named: Named, clock: Clock): Piece[][] {
  const often = [v(every(d.wander_interval), 'wander_interval'), clock(d.wander_interval)]; // prettier-ignore
  const to = v(named('room', second), 'area');
  const only = d.wander_when ? [', if ', v(named('condition', d.wander_when), 'wander_when')] : [];
  const stay = never(d.wander_when);
  const walk = stay
    ? ['They ', v('never', 'wander_when'), ' walk to ', to, '.']
    : [`they walk between ${d.home === undefined ? 'the room they come in at' : 'there'} and `, to, ...only, '.']; // prettier-ignore
  if (d.chance === undefined || none(d)) return [stay ? walk : [...often, ', ', ...walk]];
  const comes = [...often, ', one more comes by a ', v(`${d.chance}%`, 'chance'), ' chance.'];
  return [comes, stay ? walk : ['As often, ', ...walk]];
}
/** A spawn; `second`: the room its members walk to. */
export function spawnSaid(
  d: Obj,
  second: unknown,
  v: Value,
  named: Named,
  clock: Clock,
): Piece[][] {
  const who = d.npc === undefined ? 'the dead' : bare(named('npc', d.npc));
  const corpse = named('item', d.corpse).replace('{victim}', who); // as the game names it
  // by chance, the wait only lets the next one come (settle.ts `encounter`)
  const one = none(d) ? 'A rule can bring one' : d.chance !== undefined && 'One can come';
  const late = one ? `${one} in the place of a lost one after ` : 'A lost one is replaced after ';
  const wait = [v(length(d.replacement_delay), 'replacement_delay'), clock(d.replacement_delay)];
  return [
    many(d, v, named),
    ['They come in at ', v(named('room', d.home), 'home'), '.'],
    ...moves(d, second, v, named, clock),
    [late, ...wait, '.'],
    ...(d.birth_when && !none(d) ? [['One comes only if ', v(named('condition', d.birth_when), 'birth_when'), '.']] : []), // prettier-ignore
    ...(d.floor
      ? [['The first ', v(n(d.floor), 'floor'), `${d.floor === 1 ? ' is always kept: it' : ' are always kept: each'} is replaced without that wait${d.birth_when ? ' or that condition' : ''}.`]] // prettier-ignore
      : []),
    ...(d.item === undefined ? [] : [['Each carries ', v(named('item', d.item), 'item'), '.']]),
    ['Each leaves ', v(corpse, 'corpse'), ' when it dies.'],
  ];
}

export function transportSaid(d: Obj, v: Value, named: Named): Piece[][] {
  const rooms = each(d.recovery_rooms).map((r) => named('room', r));
  const costs = d.fare !== 0; // a free one asks for no coin, whoever it names
  return [
    ['The player boards it at the ', v(named('detail', { room: d.room, key: d.detail }), 'detail'), ' in ', v(named('room', d.room), 'room'), ' and goes to ', v(named('room', d.destination), 'destination'), '.'], // prettier-ignore
    d.fare === 1 // money is named for many of it (pennies), which one is not
      ? ['The fare is ', v('1', 'fare'), ', in ', v(pool(named('resource', d.currency)), 'currency'), ', paid to ', v(named('npc', d.recipient), 'recipient'), '.'] // prettier-ignore
      : costs
        ? ['It costs ', v(n(d.fare), 'fare'), ' ', v(pool(named('resource', d.currency)), 'currency'), ', paid to ', v(named('npc', d.recipient), 'recipient'), '.'] // prettier-ignore
        : ['It is ', v('free', 'fare'), '.'],
    ...(costs && rooms.length
      ? [['It is free while a corpse of theirs with something in it lies in ', v(list(rooms, 'or'), 'recovery_rooms'), '.']] // prettier-ignore
      : []),
    ['The way back is ', v(named('transport', d.reverse), 'reverse'), '.'],
  ];
}
/** The action it is boarded with. */
export const boardedSaid = (d: Obj, v: Value, named: Named): Piece[] => [
  'The action that boards it is ',
  v(named('action', d.action), 'action'),
  '.',
];

export function buildingSaid(d: Obj, v: Value, named: Named): Piece[][] {
  const status = (k: string) => v(named('status', d[k]), k);
  return [
    ['This is the room it becomes once it is raised.'],
    ...(d.locks?.enter ? [['The player can go in only if ', v(named('condition', d.locks.enter), 'locks', 'enter'), ...otherwise(d.locks.enter_reason && named('text', d.locks.enter_reason), v, 'locks', 'enter_reason')]] : []), // prettier-ignore
    ...(d.max_per_owner === undefined ? [] : [['The player can own at most ', v(n(d.max_per_owner), 'max_per_owner'), ' at once.']]), // prettier-ignore
    ...(d.weathering ? [['Raised or mended, it has the status ', status('weathering'), '.']] : []),
    ...(d.ruin ? [['It can be mended only while it has the status ', status('ruin'), ', which mending cures.']] : []), // prettier-ignore
    ...(each(d.tags).length ? [['It is tagged ', v(list(each(d.tags).map(words)), 'tags'), '.']] : []), // prettier-ignore
  ];
}

export function liquidSaid(d: Obj, v: Value, named: Named): Piece[][] {
  const status = (k: string) => v(list(each(d[k]).map((s) => named('status', s))), k);
  const does: Piece[][] = [
    ...(d.amount === undefined && d.resource === undefined
      ? []
      : [['restores ', v(n(d.amount), 'amount'), ' ', v(pool(named('resource', d.resource)), 'resource')]]), // prettier-ignore
    ...(each(d.applies).length ? [['gives them ', status('applies')]] : []),
    ...(each(d.cures).length ? [['cures ', status('cures')]] : []),
  ];
  const said = does.flatMap((x, i) => [i ? (i === does.length - 1 ? ' and ' : ', ') : '', ...x]);
  return [
    ['It is counted in ', v(named('text', d.unit_label), 'unit_label'), '. A drink uses ', v(n(d.drink_amount), 'drink_amount'), ', and one weighs ', v(weighs(d.grams_per_unit), 'grams_per_unit'), '.'], // prettier-ignore
    ...(does.length ? [['A drink ', ...said, '.']] : []),
  ];
}

/** What a bleed takes, each time it does. */
export const takesSaid = (d: Obj, v: Value, clock: Clock): Piece[] => [
  ...[v(every(d.tick_every), 'tick_every'), `${clock(d.tick_every)}, it takes `],
  ...[v(n(d.hp_loss), 'hp_loss'), ` hit point${d.hp_loss === 1 ? '' : 's'}.`],
];

// What a service, a door and a topic are, in sentences (servicepage.tsx), as abilitysaid.ts says a spell. Each says what the
// engine does (kernel/ts/src/mechanics/service, barrier), so a field it leaves out in a case is under Everything else.
import { each, length, list, words, type Clock, type Obj, type Value } from './abilitysaid.ts';
import { bare } from './refs.ts';
import { pool, type Named, type Piece } from './itemsaid.ts';

type Short = (steps: unknown) => string;
const n = (x: unknown) => String(x ?? '…');
/** What the player hands over for it, and what they get for that. */
function traded(d: Obj, v: Value, named: Named, clock: Clock): Piece[][] {
  const e = d.benefit?.escrow as Obj | undefined;
  if (!e) return [];
  const at = (text: string, k: string) => v(text, 'benefit', 'escrow', k);
  const items = [...new Set(each(e.items).map((i) => bare(named('item', i))))]; // four lumps of ore are one name
  const out = e.output && at(named('item', e.output), 'output');
  const wait = [at(length(e.ready_after), 'ready_after'), clock(e.ready_after)];
  return [
    ['The player hands over ', at(n(e.quantity), 'quantity'), ' of these: ', at(list(items, 'or'), 'items'), '. It is kept in ', at(named('room', e.custody), 'custody'), '.'], // prettier-ignore
    ...(e.ready_after === undefined
      ? out ? [['They get ', out, ' at once.']] : []
      : [out ? ['After ', ...wait, ', ', out, ' is ready to fetch.'] : ['The work is done after ', ...wait, '.']]), // prettier-ignore
  ];
}
/** Bought once: until the fact it sets is no longer true. */
const once = (b: Obj) => b.fact !== undefined && (b.op === 'entitlement' || b.op === 'build');
/** What it does for them, but what `traded` and the sentence for `once` say. */
function done(b: Obj, v: Value, short: Short): Piece[] {
  const { escrow, fact, ...step } = b;
  const own = once(b) ? step : { ...step, fact };
  if (b.op === 'entitlement') {
    const what = !escrow?.output ? 'a right to use' : escrow.ready_after === undefined ? 'a trade' : 'an order'; // prettier-ignore
    return ['It is ', v(what, 'benefit'), '.'];
  }
  const gives = b.op === 'meal' || b.op === 'drink';
  return [gives ? 'The player gets ' : 'It will ', v(b.op ? short([own]) : '…', 'benefit'), '.'];
}
/** A service; `short`: its step in one line. */
export function serviceSaid(d: Obj, v: Value, named: Named, short: Short, clock: Clock): Piece[][] {
  const b = (d.benefit ?? {}) as Obj;
  const [price, coin] = [
    v(n(d.price), 'price'),
    v(pool(named('resource', d.currency)), 'currency'),
  ];
  const from = ['The player gets it from ', v(named('npc', d.provider), 'provider'), ', in the same room']; // prettier-ignore
  return [
    // money is named for many of it (pennies), which one is not
    ...(d.price === 1 || d.price === 0
      ? [[...from, '.'], ...(d.price ? [['The price is ', price, ', in ', coin, '.']] : [])]
      : [[...from, ', for ', price, ' ', coin, '.']]),
    done(b, v, short),
    ...traded(d, v, named, clock),
    ...(once(b)
      ? [['They can have it only once. After that this is true: ', v(named('fact', b.fact), 'benefit', 'fact'), '. If that stops being true, they can have it again.']] // prettier-ignore
      : []),
  ];
}

/** What the player reads when a condition fails: the author's words, or the game's own. */
export function otherwise(words: string | undefined, v: Value, ...path: string[]): Piece[] {
  const said = v(words ? `“${words}”` : 'the game’s own words', ...path);
  return ['. If not, they read ', said, /[.!?…]$/.test(words ?? '') ? '' : '.'];
}

/** What must hold for a door to open or close, and the words the player reads when it does not. */
function gate(d: Obj, v: Value, named: Named, verb: 'open' | 'close'): Piece[][] {
  const [when, why] = [`${verb}s_when`, `${verb}s_reason`];
  if (!d[when]) return [];
  const words = d[why] && named('text', d[why]);
  return [[`The player can ${verb} it only if `, v(named('condition', d[when]), when), ...otherwise(words, v, why)]]; // prettier-ignore
}

/** A door or a lid. */
export function barrierSaid(d: Obj, v: Value, named: Named): Piece[][] {
  const key = d.key_item
    ? ['The player locks and unlocks it with ', v(named('item', d.key_item), 'key_item'), '.']
    : ['The player cannot lock or unlock it: it has ', v('no key', 'key_item'), '.'];
  return [
    ['It starts ', v(n(d.initial), 'initial'), '.'],
    key,
    ...gate(d, v, named, 'open'),
    ...gate(d, v, named, 'close'),
    ...(each(d.tags).length
      ? [['It is tagged ', v(list(each(d.tags).map(words)), 'tags'), '.']]
      : []),
  ];
}

/** What makes a topic known, and what it is used up by. */
export const topicSaid = (d: Obj, v: Value, named: Named): Piece[][] => {
  const until = d.used_when && v(named('condition', d.used_when), 'used_when');
  return [
    ['The player knows it once this is true: ', v(named('fact', d.fact), 'fact'), '.'],
    ...(until ? [['It is used, and no longer listed, once ', until, '.']] : []),
  ];
};

// What Build's Checks is told to mend (docs/system/book-ui.md#author-mode; kernel/ts/play/mend.ts) on a hand-written
// cartridge literal holding only the fields it reads.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mend } from '../play/mend.ts';
import { contentGraph, type reachReport } from '../play/reach.ts';
import type { Obj } from '../src/content/cartridge_refs.ts';

const R = (kind: string, key: string) => ({ cartridge_id: 'f', cartridge_version: '1', kind, key });
const S = (kind: string, key: string) => `f@1:${kind}/${key}`;
const defs = (kind: string, d: Obj) =>
  Object.fromEntries(Object.entries(d).map(([k, v]) => [S(kind, k), v]));
const world = (d: Obj): Obj => ({
  manifest: { id: 'f', version: '1' },
  resources: defs('resource', { pennies: { key: 'pennies', start: 5, maximum: 50, gain: 0 } }),
  ...d,
});
const found = (d: Obj, rooms: string[] = []) => {
  const c = world(d);
  const report = { unreachable: { rooms } } as unknown as ReturnType<typeof reachReport>;
  return mend(c, contentGraph(c), report);
};
const shop = (offers: Obj[], more: Obj = {}) => ({
  npcs: defs('npc', { pell: { shop: { resource: R('resource', 'pennies'), offers, ...more } } }),
});
const offer = (key: string, buy: number, sell: number, more: Obj = {}) => ({
  item: R('item', key),
  buy,
  sell,
  ...more,
});
const ferry = (fare: number) => ({
  transports: defs('transport', {
    ferry: { currency: R('resource', 'pennies'), fare, recipient: R('npc', 'pell') },
  }),
  npcs: defs('npc', { pell: {} }),
});
const purse = (start: number, gain = 0) => ({
  resources: defs('resource', { pennies: { key: 'pennies', start, maximum: 50, gain } }),
});

// Breaks: a room nobody goes to because things are kept there, or because the person who keeps them stands there, is
// called a fault; a room only a way back out of it names is not.
test('a room no way leads to is one to mend, unless something works from there', () => {
  const rooms = ['attic', 'vault', 'smithy'].map((k) => S('room', k));
  const d = {
    npcs: defs('npc', {
      smith: { room: R('room', 'smithy') },
      ghost: { room: R('room', 'attic') },
    }),
    items: defs('item', { hat: { location: { in: 'room', room: R('room', 'attic') } } }),
    replenish: defs('replenish', {
      shelf: { from: { in: 'room', room: R('room', 'vault') }, to: { npc: R('npc', 'smith') } },
    }),
  };
  assert.deepEqual(found(d, rooms).rooms, [S('room', 'attic')]);
});

// Breaks: a room past the one a ride, a dive, an arrest or a death brings the player to is called a fault, and an ending
// there, or one behind a door whose key they can bring; or one past a store, or past a door whose key is nowhere, is not.
test('the ways out of a room the player is brought to are open', () => {
  const to = (key: string, barrier?: string) => ({
    to: R('room', key),
    ...(barrier && { barrier: R('barrier', barrier) }),
  });
  const locked = (key: string) => ({ initial: 'locked', key_item: R('item', key) });
  const [isle, ending] = [R('room', 'isle'), {}];
  const d = {
    entry: R('room', 'hall'),
    rooms: defs('room', {
      hall: {},
      isle: { exits: { east: to('den') } },
      den: { exits: { east: to('cell', 'gate'), up: to('loft', 'hatch') } },
      cell: {},
      loft: {},
      vault: { exits: { east: to('nook') } },
      nook: {},
    }),
    barriers: defs('barrier', { gate: locked('lost'), hatch: locked('latchkey') }),
    items: defs('item', { latchkey: { location: { in: 'room', room: R('room', 'hall') } } }),
    replenish: defs('replenish', { shelf: { from: { in: 'room', room: R('room', 'vault') } } }),
    reactions: defs('reaction', {
      a: { on: { event: 'action_completed', action: 'close' }, steps: [{ op: 'end_story' }] },
    }),
    scripted_actions: defs('action', {
      close: { key: 'close', target: { kind: 'detail', room: R('room', 'loft'), detail: 'book' } },
    }),
  };
  const at = (...keys: string[]) => keys.map((k) => S('room', k));
  const past = at('isle', 'den', 'cell', 'loft', 'vault', 'nook');
  const of = (more: Obj) => {
    const { rooms, unended } = found({ ...d, world: { ending }, ...more }, past);
    return [rooms, unended];
  };
  assert.deepEqual(of({}), [at('isle', 'den', 'cell', 'loft', 'nook'), [S('reaction', 'a')]]);
  const { transports, npcs } = ferry(2);
  const cart = { ...transports[S('transport', 'ferry')], destination: isle };
  const guard = { disposition: { arrest: { to: isle } } };
  for (const way of [
    { npcs, transports: defs('transport', { cart }) },
    { world: { ending, death: { shrine: isle } } },
    { world: { ending, water: { routes: [{ surface: R('room', 'hall'), bottom: isle }] } } },
    { npcs: defs('npc', { guard }) },
  ])
    assert.deepEqual(of(way), [at('cell', 'nook'), []]);
});

// Breaks: a price up to the most a person can hold is called too dear; the discount, or the least price of a shop that asks by
// how many it has left, is not counted; the press goes to the wrong offer.
test('a price is too dear only when nobody could ever hold it', () => {
  const pell = S('npc', 'pell');
  const offers = [offer('cup', 50, 1), offer('crown', 60, 1)];
  const crown = { at: pell, path: ['shop', 'offers', 1, 'buy'], of: S('item', 'crown') };
  assert.deepEqual(found(shop(offers)).dear, [crown]);
  const buy_discount = { numerator: 5, denominator: 10, minimum: 1 };
  assert.deepEqual(found(shop(offers, { buy_discount })).dear, []);
  const last = shop([offer('crown', 60, 1, { stock: { items: [], buy: [60, 50] } })]);
  assert.deepEqual(found(last).dear, []);
  assert.deepEqual(found(ferry(51)).dear, [{ at: S('transport', 'ferry'), path: ['fare'] }]);
});

// Breaks: a money the player starts with, that grows, or that some rule or person gives is said to come from nowhere;
// or a rule that only asks how much there is, or takes some, or a shop that pays nothing, is held to give it.
test('a money is missing only when things cost it and nothing gives it', () => {
  const pennies = [S('resource', 'pennies')];
  const paid = shop([offer('cup', 2, 1)]);
  const money = { resource: R('resource', 'pennies') };
  const rule = (d: Obj) => ({ ...ferry(2), ...purse(0), reactions: defs('reaction', { toll: d }) });
  const step = (by: number) => rule({ steps: [{ op: 'resource.adjust', ...money, by }] });
  assert.deepEqual(found({ ...ferry(2), ...purse(0) }).ungiven, pennies);
  assert.deepEqual(found({ ...ferry(1), ...purse(0) }).ungiven, pennies);
  assert.deepEqual(found({ ...ferry(0), ...purse(0) }).ungiven, []);
  assert.deepEqual(found({ ...ferry(2), ...purse(1) }).ungiven, []);
  assert.deepEqual(found({ ...ferry(2), ...purse(0, 1) }).ungiven, []);
  assert.deepEqual(found({ ...paid, ...purse(0) }).ungiven, []);
  assert.deepEqual(found({ ...shop([offer('cup', 2, 0)]), ...purse(0) }).ungiven, pennies);
  assert.deepEqual(found(step(1)).ungiven, []);
  assert.deepEqual(found(step(0)).ungiven, pennies);
  assert.deepEqual(found(step(-1)).ungiven, pennies);
  const enough = { op: 'resource_compare', ...money, at_least: 1 };
  assert.deepEqual(found(rule({ when: { op: 'all', of: [enough] } })).ungiven, pennies);
  assert.deepEqual(found(rule({ costs: [{ ...money, amount: 1 }] })).ungiven, pennies);
  const world = { group: { wage: { ...money, amount: 1 } } };
  assert.deepEqual(found({ ...rule({}), world }).ungiven, pennies);
});

// Breaks: an even trade is a loss; the shop's own discount, or its price while it has many, is missed; a fence, who
// never buys back what it sold, is accused.
test('a shop loses money on what it buys back for more than it asks', () => {
  const at = { at: S('npc', 'pell'), of: S('item', 'cup') };
  const loss = [{ ...at, path: ['shop', 'offers', 0, 'sell'] }];
  assert.deepEqual(found(shop([offer('cup', 2, 3)])).loss, loss);
  assert.deepEqual(found(shop([offer('cup', 0, 3)])).loss, loss);
  assert.deepEqual(found(shop([offer('cup', 3, 3)])).loss, []);
  const buy_discount = { numerator: 5, denominator: 10, minimum: 1 };
  assert.deepEqual(found(shop([offer('cup', 4, 3)], { buy_discount })).loss, loss);
  const many = { stock: { items: [], buy: [4, 2] } };
  assert.deepEqual(found(shop([offer('cup', 4, 3, many)])).loss, loss);
  assert.deepEqual(found(shop([offer('cup', 0, 3, { stolen: true })])).loss, []);
});

// Break: a line the engine says itself, or one a definition names, is said to be never said.
test('a line is never said when nothing names its key', () => {
  const text = { 'room.hall.name': 'Hall', 'old.song': 'La', 'service.no_funds': 'No.' };
  const rooms = defs('room', { hall: { name: 'room.hall.name' } });
  assert.deepEqual(found({ text, rooms }).unsaid, ['old.song']);
});

// Breaks: a world with an ending that nothing brings, or that waits where nobody can go, is told nothing; one with no
// ending, or with one way left to it (a talk with one of a band that a rule sends to a room), is.
test('an ending is one to mend while no rule the player can set off brings it', () => {
  const act = (key: string, room: string) => ({
    key,
    target: { kind: 'detail', room: R('room', room), detail: 'book' },
  });
  const ends = (on: Obj) => ({ on, steps: [{ op: 'end_story' }] });
  const d = (rules: Obj, ending: Obj = { ending: { afterword: ['one'] } }) => ({
    world: ending,
    reactions: defs('reaction', rules),
    scripted_actions: defs('action', {
      close: act('close', 'attic'),
      shut: act('shut', 'hall'),
      up: act('either', 'attic'),
      down: act('either', 'hall'),
      pry: { ...act('pry', 'attic'), check: { key: 'pried' } },
      force: { ...act('force', 'attic'), check: { key: 'won' } },
      poke: { key: 'poke', target: { kind: 'npc', npc: R('npc', 'ghost') } },
    }),
    npcs: defs('npc', {
      ghost: { room: R('room', 'attic') },
      host: { room: R('room', 'hall') },
      roamer: { room: R('room', 'attic'), daily_schedule: [{ room: R('room', 'hall') }] },
    }),
    dialogues: defs('dialogue', {
      haunt: { npc: R('npc', 'ghost'), choices: { fade: {} } },
      greet: { npc: R('npc', 'host'), choices: { leave: {}, plead: { check: { key: 'won' } } } },
      pass: { npc: R('npc', 'roamer'), choices: { nod: {} } },
    }),
  });
  const of = (world: Obj) => {
    const { endless, unended } = found(world, [S('room', 'attic')]);
    return [endless.length, unended];
  };
  const does = (action: string) => ends({ event: 'action_completed', action });
  const says = (choice: string) => ends({ event: 'choice_resolved', choice });
  const other = { on: { event: 'spoken' }, steps: [{ op: 'end_talk' }] };
  assert.deepEqual(of(d({ other })), [1, []]);
  assert.deepEqual(of(d({ other }, {})), [0, []]);
  const [a, b] = ['a', 'b'].map((k) => S('reaction', k));
  const [pried, won] = ['pried', 'won'].map((check) => ends({ event: 'check_resolved', check }));
  for (const no of [says('fade'), does('poke'), pried!])
    assert.deepEqual(of(d({ a: does('close'), b: no })), [0, [a, b]]);
  const any = ends({ event: 'action_completed' });
  for (const way of [does('shut'), does('either'), says('leave'), says('nod'), won!, any])
    assert.deepEqual(of(d({ a: does('close'), b: way })), [0, []]);
  const band = {
    populations: defs('population', {
      band: { npc: R('npc', 'ghost'), home: R('room', 'attic'), area: [], corpse: R('item', 'corpse') }, // prettier-ignore
    }),
  };
  const out = { op: 'npc.move', plan: R('population', 'band'), room: R('room', 'hall') };
  const sends = { on: { event: 'spoken' }, steps: [out] };
  assert.deepEqual(of({ ...d({ a: says('fade'), b: sends }), ...band }), [0, []]);
  assert.deepEqual(of({ ...d({ a: says('fade') }), ...band }), [0, [a]]);
});

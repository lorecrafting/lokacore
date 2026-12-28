// The writes one gesture in Build makes beside its own (build/turns.ts; docs/system/book-ui.md "Author mode").
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { At, Obj, Ops } from './build/formwrite.ts';
import { leading, turns } from './build/turns.ts';

const CART = { doc: { requires: { capabilities: {} } }, was: 'c' } as never;
/** What writing `ops` to `file`, now `doc`, writes in it and in text.json, which holds `text`. */
function wrote(file: string, kind: string, doc: Obj, ops: Ops, text: Obj = {}) {
  const at = { file, kind, was: 'w', defs: {}, seen: [] } as unknown as At;
  const to = (name: string) =>
    Object.fromEntries(
      turns(at, doc, ops, CART, { doc: text, was: 't' })
        .filter(([f]) => f === name)
        .flatMap(([, , o]) =>
          o.map((x) => [
            x.path.join('.'),
            'delete' in x ? 'gone' : (x as { value?: unknown }).value,
          ]),
        ),
    );
  return { own: to(file), text: to('text.json'), cart: to('cartridge.json') };
}

// Breaks: words typed for a setting whose text key already stands thrown away, or a fresh `~` written over words there.
test('words typed over a setting that has some are written, and an unwritten one leaves them', () => {
  const miss = (prose: string) =>
    wrote('cartridge.json', 'cartridge', {}, [{ path: ['world', 'combat', 'narration', 'miss'], value: { prose } }], { 'combat.miss': 'old' }); // prettier-ignore
  assert.deepEqual(miss('new').text, { 'combat.miss': 'new' });
  assert.deepEqual(miss('~').text, {});
  assert.equal(miss('~').own['world.combat.narration.miss'], 'combat.miss');
});

// Breaks: what else a definition must then say left out where it stands in an area's file, not its own: the compiler
// refuses the area.
test("a definition in an area's file gets what one in its own file gets", () => {
  const area = (kind: string, doc: Obj, path: string[], value: unknown) =>
    wrote('areas/x.json', 'areas', { [kind]: { it: doc } }, [{ path: [kind, 'it', ...path], value }]).own; // prettier-ignore
  const talk = { npc: 'bo', roles: { bo: { role: 'npc', npc: 'bo' } }, choices: { a: {}, b: {} } };
  const held = area('dialogues', talk, ['choices', 'a', 'receive'], { item: 'coin' });
  assert.deepEqual(held['dialogues.it.roles.coin'], { role: 'item', item: 'coin' });
  const ticks = [{ resource: 'mv', per_tick: 1 }];
  const status = area('statuses', { resource: 'hp', per_tick: -1 }, ['ticks'], ticks);
  assert.deepEqual(status['statuses.it.ticks'], [{ resource: 'hp', per_tick: -1 }, ...ticks]);
  assert.equal(status['statuses.it.resource'], 'gone');
  const rule = area('reactions', { zone: 'z', on: {} }, ['on'], { event: 'time_passed' });
  assert.equal(rule['reactions.it.zone'], 'gone');
  const doc = { reactions: { it: { zone: 'z', on: {} } } };
  const op = { path: ['reactions', 'it', 'on'], value: { event: 'time_passed' } };
  const { own } = wrote('behaviours/x.json', 'behaviours', doc, [op]);
  assert.equal(own['reactions.it.zone'], 'gone', "a behaviour's rule too");
});

// Breaks: an offer's list by how many are left that does not start with the offer's own item and price, or has an item
// with no price: the compiler refuses the world (commerce.ex `stock_shape`).
test('what an offer priced by how many are left sells and costs leads its list', () => {
  const offers = [{ item: 'a', buy: 2 }, { item: 'b', buy: 3, stock: { items: ['b', 'c'], buy: [3, 4] } }]; // prettier-ignore
  /** What else is written with `value` at `f` of offer `i`. */
  const own = (i: number, f: string, value?: unknown) => {
    const path = ['shop', 'offers', i, ...f.split('.').map((s) => (/^\d/.test(s) ? Number(s) : s))];
    const op = value === undefined ? { path, delete: true as const } : { path, value };
    const more = leading({ shop: { offers } }, [op as never]).slice(1);
    return Object.fromEntries(more.map((x) => [x.path.slice(3).join('.'), x.value]));
  };
  assert.deepEqual(own(1, 'item', 'd'), { 'stock.items': ['d', 'c'] });
  assert.deepEqual(own(1, 'buy', 5), { 'stock.buy': [5, 4] });
  assert.deepEqual(own(1, 'sell', 1), {});
  assert.deepEqual(own(0, 'item', 'd'), {});
  assert.deepEqual(own(0, 'stock', { items: [], buy: [] }), { 'stock.items': ['a'], 'stock.buy': [2] }); // prettier-ignore
  assert.deepEqual(own(1, 'stock.items.2', 'e'), { 'stock.buy': [3, 4, 4] });
  assert.deepEqual(own(1, 'stock.buy.2', 6), { 'stock.items': ['b', 'c', ''] });
  assert.deepEqual(own(1, 'stock.items.0', 'd'), { item: 'd' });
  assert.deepEqual(own(1, 'stock.items', ['c', 'b']), { item: 'c' });
  assert.deepEqual(own(1, 'stock.items.0'), { item: 'c', 'stock.buy': [3] });
  // a price removed takes no item with it
  assert.deepEqual(own(1, 'stock.buy.0'), { buy: 4, 'stock.buy': [4, 4] });
  // one of an area's people whose key is `offers`
  const at = ['npcs', 'offers', 'shop', 'offers', 0];
  const its = leading({ npcs: { offers: { shop: { offers: [offers[1]] } } } }, [{ path: [...at, 'item'], value: 'd' }]); // prettier-ignore
  assert.deepEqual(its[1], { path: [...at, 'stock', 'items'], value: ['d', 'c'] });
});

// Breaks: a behaviour's rule given how often it runs, or a new one that says it, in a world without the modules that needs:
// the compiler refuses the world.
test("a behaviour's rule turns on what it needs, as a rule of its own file does", () => {
  const rule = { on: { event: 'time_passed' }, steps: [] };
  const on = (path: string[], value: unknown) =>
    Object.keys(wrote('behaviours/x.json', 'behaviours', { reactions: { it: rule } }, [{ path, value }]).cart); // prettier-ignore
  const both = ['requires.capabilities.policy', 'requires.capabilities.fact'];
  assert.deepEqual(on(['reactions', 'it', 'cooldown'], 60), both);
  assert.deepEqual(on(['reactions', 'new'], { ...rule, cooldown: 60 }), both);
});

// Breaks: an answer hidden until the next talk that comes to give something left with both `sitting` and `once`, which
// the compiler refuses together.
test('an answer that comes to give something is once, and no longer once a talk', () => {
  const roles = { coin: { role: 'item', item: 'coin' } };
  const doc = { roles, choices: { a: { sitting: true }, b: {} } };
  const { own } = wrote('dialogues/d.json', 'dialogues', doc, [{ path: ['choices', 'a', 'receive'], value: { item: 'coin' } }]); // prettier-ignore
  assert.deepEqual([own['choices.a.sitting'], own['choices.a.once']], ['gone', true]);
});

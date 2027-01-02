// An NPC's shop write in the generic sheet (author/build/generic.tsx `pair`, seed.ts `funded`):
// the start of the resource it is paid in rides along (loka-hcnlh.127).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { story } = await import('./build/room.tsx');
const { holding } = await import('./build/formwrite.ts');
const { worded } = await import('./build/lacks.ts');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx'); // the app's registration of the def: sheet

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r));
const every = (read('protocol/capability_registry.json') as { key: string; version: number }[]).map(
  (c) => [c.key, c.version],
);
const files = new Map<string, unknown>([
  ['cartridge.json', { requires: { capabilities: Object.fromEntries(every) } }],
  ['resources.json', { resources: { coin: { minimum: 0, maximum: 9, start: 3, gain: 0 } } }],
]);
// h and k each hold a basket (stock: the first held item is Add shop's offer); e holds nothing
const held = { 't@1:npc/h': 'npcs/h.json', 't@1:npc/k': 'npcs/k.json' };
const edges = Object.keys(held).map((to) => ({
  from: 't@1:item/basket',
  to,
  path: '.location.npc',
}));
const wares = ['basket', 'pike'].map((k) => ({ ref: `t@1:item/${k}`, kind: 'item', key: k }));
const posts: { ops: { path: unknown[]; value?: unknown }[] }[] = [];
/** The builder api: each file's source, its kind's `/schema/<dir>`, and each /change kept. */
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (posts.push(sent), [200, { id: posts.length }]);
  if (path === '/story') return [200, { map: [], graph: { nodes: wares, edges }, files: { ...held, 't@1:item/pike': 'items/pike.json' } }]; // prettier-ignore
  if (path === '/templates' || path.startsWith('/users?')) return [200, []];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1] ?? '');
  return files.has(file)
    ? [200, { bytes: JSON.stringify(files.get(file)), sha256: 'S', kind: file.split(/[/.]/)[0] }]
    : [404, null];
}
story(
  api,
  () => {},
  () => {},
  () => {},
);
await settle();

let n = 0;
/** NPC `doc` opened at `file` and each key pressed (`@` is the file): the ops sent and the sheet's nodes. */
async function pressed(doc: object, keys: string[], file = `npcs/s${n++}.json`) {
  files.set(file, doc);
  for (let i = 0; i < 3; i++) (sheets.def.body(file), await settle());
  const at = (key: string) => {
    const top = nodes(sheets.def.body(file));
    const shop = top.find((x) => x.key === `${file}:["shop"]`)?.props.children;
    return [...top, ...(shop ? nodes(shop) : [])].find(
      (x) =>
        String(x.key).startsWith(key.replace('@', file)) && x.props?.accessibilityRole === 'button', // a key's button (a menu option's key goes on), not its row
    );
  };
  posts.splice(0);
  for (const k of keys) (at(k).props.onPress({ stopPropagation() {} }), await settle());
  return { ops: posts.flatMap((p) => p.ops), at };
}
const removed = async (doc: object, path: unknown[]) =>
  (
    await pressed(doc, [
      ...path.map((_, i) => `fold @:${JSON.stringify(path.slice(0, i + 1))}`), // its Remove is in it
      `remove @:${JSON.stringify(path)}`,
    ])
  ).ops;

const shop = { resource: 'coin', offers: [{ item: 'x', buy: 1, sell: 1 }], buy_discount: {} };
const cut = (path: unknown[]) => ({ path, delete: true });
const D = ['shop', 'buy_discount']; // Shop's one optional field

// Break: a shop write sent without its resource's start (funded() not applied), a delete of the start
// turned back into a write of it, an authored start overwritten, or an extending NPC's inherited start overridden (pair's guard).
test("a shop write brings its resource's start; a delete of the start or an extending NPC's does not", async () => {
  const start = { path: ['resource_starts'], value: { coin: 3 } };
  assert.deepEqual(await removed({ shop }, D), [cut(D), start]);
  const kept = { shop, resource_starts: { coin: 7 } };
  assert.deepEqual(await removed(kept, ['resource_starts']), [cut(['resource_starts'])]);
  assert.deepEqual(await removed(kept, D), [cut(D)]); // the author's start 7 stands
  files.set('npcs/x.json', { shop });
  assert.deepEqual(await removed({ extends: 'x', shop }, D), [cut(D)]); // the shop and its start are x's
});

// Break: Add shop offered to an NPC that holds no item (the gate skips a whole shop without offers, or
// takes resource-or-offers), a nested shop write refused as if it were the whole shop, or an extending
// NPC whose parent has no shop seeded the empty partial shop, or sent without its start (ownShop).
test('Add shop is not offered to an NPC holding nothing; a nested shop write is sent; a shopless parent seeds a whole shop', async () => {
  const menu = 'add @:["+"]';
  const e = await pressed({}, [menu], 'npcs/e.json');
  const add_shop = 'mechanic shop @:["+"]'; // h below presses it: the key is right
  assert.equal(e.at(add_shop), undefined); // form.tsx offers no field the gate refuses
  const { buy_discount: _, ...bare } = shop;
  const add = ['fold @:["shop"]', 'add @:["shop","+"]', 'add buy_discount @:["shop","+"]'];
  assert.deepEqual((await pressed({ shop: bare }, add)).ops, [], 'it still needs a condition');
  assert.deepEqual(
    holding.splice(0).map((h) => h.ops[0]!.path),
    [D],
  ); // held, not refused
  files.set('npcs/p.json', {});
  const [op, start] = (await pressed({ extends: 'p' }, [menu, add_shop], 'npcs/h.json')).ops;
  assert.deepEqual(
    [op.path, (op.value as any).resource, (op.value as any).offers[0].item, start],
    [['shop'], 'coin', 'basket', { path: ['resource_starts'], value: { coin: 3 } }],
  ); // its own shop: funded like any other
});

// Breaks: Add shop kept from a person given an item since the last build that ran, or its offer led by one they had then.
test('while the world does not compile, Add shop asks which item', async () => {
  const { known } = await import('./build/known.ts');
  const first = async (file: string) => {
    known.said = [{ severity: 'error' }] as never;
    const { ops } = await pressed({}, ['add @:["+"]', 'mechanic shop @:["+"]'], file);
    const all = [...ops, ...holding.splice(0).flatMap((h) => h.ops)] as { value?: any }[];
    return [ops.length, all.find((o) => o.value?.offers)?.value.offers[0].item];
  };
  try {
    assert.deepEqual([await first('npcs/bare.json'), await first('npcs/k.json')], [[0, ''], [0, '']]); // prettier-ignore
  } finally {
    known.said = [];
  }
});

// Breaks (audit F4.8): an offer headed by its place (0), not its item and prices; its list's add reads Add item;
// or an offer with a `Copy`, whose duplicate the compiler refuses (commerce.ex), so the world stops.
test('an offer is headed by its item, with no Copy; its list adds by Add offer', async () => {
  const { at } = await pressed({ shop }, ['fold @:["shop"]', 'fold @:["shop","offers"]']);
  assert.deepEqual(
    [words(at('fold @:["shop","offers",0]')), words(at('item @:["shop","offers"]'))],
    ['x: the player pays 1, gets 1', 'Add offer'],
  );
  assert.equal(at('copy 0'), undefined);
});

// Breaks: a `Copy` on an item of a list priced by how many are left: the shop sells it twice, and the world stops.
test('an item sold by how many are left has no Copy', async () => {
  const [o, path] = ['["shop","offers",0', '["shop","offers",0,"stock"'];
  const stock = { items: ['basket', 'pike'], buy: [1, 2], sell: [1, 2] };
  const doc = { shop: { currency: 'coin', offers: [{ stock }] } };
  const keys = ['fold @:["shop"]', 'fold @:["shop","offers"]', `fold @:${o}]`, `fold @:${path}]`, `fold @:${path},"items"]`]; // prettier-ignore
  const { at } = await pressed(doc, keys);
  assert.ok(at(`remove @:${path},"items",0]`), 'the list is open');
  assert.equal(at('copy 0'), undefined);
});

// Breaks: `Price by how many are left` written with an empty list, not led by the offer's own item and price.
test('a list by how many are left starts with its offer’s own item and price', async () => {
  const o = '["shop","offers",0';
  const keys = ['fold @:["shop"]', 'fold @:["shop","offers"]', `fold @:${o}]`, `add @:${o},"+"]`, `add stock @:${o},"+"]`]; // prettier-ignore
  await pressed({ shop, resource_starts: { coin: 3 } }, keys);
  // held until a second item is named: a list of one is no list
  const held = holding.splice(0).flatMap((h) => h.ops) as { path: unknown[]; value?: unknown }[];
  const lists = held.slice(1).map((x) => [x.path.at(-1), x.value]);
  assert.deepEqual(lists, [['items', ['x']], ['buy', [1]]]); // prettier-ignore
});

// Breaks (F11.2, loka-hcnlh.132, .184.36): All settings Remove writing with no Undo chip, a chip not naming the field
// removed as the sheet labels it, or its Undo not putting back that write's journal id.
test('Remove gives one Undo named by the field; it puts back that write', async () => {
  const kept = new Map<string, string>();
  const getItem = (k: string) => kept.get(k) ?? null;
  const setItem = (k: string, v: string) => void kept.set(k, v);
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem, setItem },
    configurable: true,
  });
  const { Strip } = await import('./build/Build.tsx');
  const chip = () =>
    nodes(Strip({ children: 'book' })).find(
      (x) => x.type === 'Pressable' && /^Undo/.test(x.props.accessibilityLabel ?? ''),
    );
  assert.deepEqual(await removed({ shop }, ['shop']), [cut(['shop'])]);
  const id = posts.length; // the api's journal id for that /change
  // whole for who hears it; a phone has room for the one word
  assert.deepEqual([chip()?.props.accessibilityLabel, words(chip())], ['Undo Shop', 'Undo']);
  chip().props.onPress();
  await settle();
  assert.deepEqual(posts.at(-1), { id });
  assert.equal(chip(), undefined, 'the chip stays after its Undo');
});

// Breaks: a condition removed without the words of its refusal, which then stop the world; or its words by a second
// write, so one Undo leaves half; or a removal taking the words of another condition, or a
// change of the condition its own.
test('a condition is removed with its words, in one write', async () => {
  const when = { op: 'all', items: [] };
  const locks = { get: when, get_reason: 'No.' };
  const get = await pressed({ locks }, ['fold @:["locks"]', 'remove @:["locks","get"]']);
  assert.deepEqual(get.ops, [cut(['locks', 'get']), cut(['locks', 'get_reason'])]);
  assert.equal(posts.length, 1);
  const door = { opens_when: when, opens_reason: 'No.', closes_when: when, closes_reason: 'No.' };
  const keys = ['Edit what it is', '9 tray', 'remove @:["opens_when"]'];
  const opens = await pressed(door, keys, 'barriers/d.json');
  assert.deepEqual(opens.ops, [cut(['opens_when']), cut(['opens_reason'])]);
  const changed = [{ path: ['opens_when'], value: when }];
  assert.deepEqual(worded(door, changed), changed, 'a changed condition keeps them');
});

// Breaks: a list that is a map entry's value named from the author's key (`Add guard.greet`).
test("a list under a map's key adds by Add item", async () => {
  const doc = { alternates: { 'guard.greets': ['a'] } };
  const keys = ['fold @:["alternates"]', 'fold @:["alternates","guard.greets"]'];
  const { partOf, show } = await import('./build/settings.tsx');
  show(partOf(['alternates'])); // its part of the world's settings
  const { at } = await pressed(doc, keys, 'cartridge/a.json');
  assert.equal(words(at('item @:["alternates","guard.greets"]')), 'Add item');
});

// Breaks: an offer's items cut to what the seller starts with, and nothing said of the rest or how to add one.
test('an offer says how to sell what the seller does not start with', async () => {
  const { give } = await import('./build/given.ts');
  const { WORDS } = await import('./build/world.tsx');
  const [s, o, i] = ['["shop"]', '["shop","offers"]', '["shop","offers",0]'];
  const by = (npc: string) => ({ location: npc ? { npc: { key: npc } } : {} });
  /** The line said on `seller`'s offer of a basket they hold, the pike `other`'s. */
  const said = async (seller: string, other: string, more = {}, ...also: object[]) => {
    const items = { 't@1:item/basket': by(seller), 't@1:item/pike': by(other) };
    give({ canon: () => ({ items }) } as never);
    const doc = {
      shop: { ...shop, offers: [{ item: 'basket', buy: 1, sell: 1, ...more }, ...also] },
    };
    await pressed(doc, [s, o, i].map((p) => `fold @:${p}`), `npcs/${seller}.json`); // prettier-ignore
    const all = nodes(sheets.def.body(`npcs/${seller}.json`)).map((x) => words(x));
    return [WORDS.sold, WORDS.fence].filter((w) => all.includes(w));
  };
  assert.deepEqual(await said('ann', 'k'), [WORDS.sold]);
  assert.deepEqual(await said('bea', 'bea'), []);
  // the pike is left out as another offer sells it, not for who holds it
  assert.deepEqual(await said('dot', 'dot', {}, { item: 'pike', buy: 1, sell: 1 }), []);
  assert.deepEqual(await said('cat', '', { stolen: true }), [WORDS.fence]);
  const { known } = await import('./build/known.ts');
  known.said = [{ severity: 'error' }] as never; // the last build that ran may be wrong of who holds the pike now
  try {
    assert.deepEqual(await said('ivy', 'k'), []);
  } finally {
    known.said = [];
  }
});

// Breaks: an item that is there but the shop cannot sell, told as no item at all, or for the wrong reason.
test('an item typed in an offer that cannot be sold there is refused with why', async () => {
  const { give } = await import('./build/given.ts');
  const { WORDS } = await import('./build/world.tsx');
  /** What is said of `text` typed in the first offer of `file`, whose person holds the basket and `other` the pike. */
  const typed = async (file: string, text: string, other: string, more = {}, ...also: object[]) => {
    const by = (npc: string) => ({ location: npc ? { npc: { key: npc } } : {} });
    const items = { 't@1:item/basket': by(file), 't@1:item/pike': by(other) };
    give({ canon: () => ({ items }) } as never);
    const offers = [{ item: 'basket', buy: 1, sell: 1, ...more }, ...also];
    const folds = ['["shop"]', '["shop","offers"]', '["shop","offers",0]'].map(
      (p) => `fold @:${p}`,
    );
    await pressed({ shop: { ...shop, offers } }, folds, `npcs/${file}.json`);
    const all = () => nodes(sheets.def.body(`npcs/${file}.json`));
    const box = all().find((x) => x.props?.onChangeText && x.props.value === 'basket');
    box!.props.onChangeText(text);
    return words(all().filter((x) => String(x.key).startsWith('no ')));
  };
  assert.equal(await typed('eve', 'pike', 'k'), WORDS.unheld('pike'));
  assert.equal(await typed('fay', 'pike', '', { stolen: true }), WORDS.unowned('pike'));
  assert.equal(await typed('gil', 'pike', 'gil', {}, { item: 'pike', buy: 1, sell: 1 }), WORDS.already('pike')); // prettier-ignore
  assert.match(await typed('hal', 'spoon', 'k'), /^No item/);
});

// Breaks: the line on an offer naming a way to an item's place that its page does not have (it left out All settings).
test('the way the line names leads from an item to where it starts', async () => {
  const { known } = await import('./build/known.ts');
  const { WORDS } = await import('./build/world.tsx');
  const way = ['Everything else', 'All settings', 'Where it starts'];
  assert.match(WORDS.sold, new RegExp(way.join('.*')));
  files.set('items/pike.json', { location: { npc: 'k' } });
  const { open } = known;
  let at = '';
  known.open = (id) => (at = id);
  try {
    for (const label of way.slice(0, 2)) {
      for (let i = 0; i < 3; i++) (sheets.item.body('pike'), await settle());
      const all = nodes(sheets.item.body('pike')).filter((x) => x.props?.onPress);
      all.find((x) => words(x) === label)!.props.onPress();
    }
  } finally {
    known.open = open;
  }
  assert.equal(at, 'def:items/pike.json');
  for (let i = 0; i < 3; i++) (sheets.def.body('items/pike.json'), await settle());
  assert.match(words(sheets.def.body('items/pike.json')), /Where it starts/);
});

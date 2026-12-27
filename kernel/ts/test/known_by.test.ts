// Naming a new thing gives the words a player types for it (loka-mgcff.21, finding F40).
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { sha256 } from '../play/guard.ts';
import { writer } from '../play/write.ts';

const NEW = { prose: '~' };
/** The write routes over `files`, with the two ways a name is written: the Book's line and a form. */
function world(t: TestContext, files: Record<string, object>, indent = 2) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'loka-known-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [rel, doc] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), `${JSON.stringify(doc, null, indent)}\n`);
  }
  const routes = writer(root, () => {});
  const bytes = (rel: string) => readFileSync(join(root, rel), 'utf8');
  const post = async (url: string, sent: object) => {
    const [status, body] = await routes.post(url, sent);
    assert.equal(status, 200, JSON.stringify(body));
    return body as { id: number };
  };
  return {
    bytes,
    read: (rel: string) => JSON.parse(bytes(rel)),
    post,
    change: (file: string, path: string[], value: unknown) =>
      post('/change', { file, was: sha256(bytes(file)), ops: [{ op: 'set', path, value }] }),
    line: (file: string, words: string) => {
      const lines = bytes(file).split('\n');
      const n = lines.findIndex((l) => l.includes('"~"'));
      return post('/edit', { file, line: n + 1, was: lines[n], words });
    },
  };
}

test("a new thing's name writes the words it is known by, in the one write its Undo takes back", async (t) => {
  // Breaks: a player types `open barrier_1`; the words written apart, so Undo leaves them behind.
  const thing = (key: string) => ({ keywords: [key], name: NEW });
  const w = world(t, {
    'items/item_1.json': thing('item_1'),
    'areas/town/barriers/barrier_1.json': thing('barrier_1'),
    'areas/town.json': { items: { item_2: thing('item_2'), item_3: thing('item_3') } },
  });
  const before = w.bytes('items/item_1.json');
  const { id } = await w.line('items/item_1.json', 'The Miller’s Brass Key');
  assert.deepEqual(w.read('items/item_1.json').keywords, ['key']);
  await w.post('/undo', { id });
  assert.equal(w.bytes('items/item_1.json'), before);
  await w.change('areas/town/barriers/barrier_1.json', ['name'], { prose: 'a gate' });
  assert.deepEqual(w.read('areas/town/barriers/barrier_1.json').keywords, ['gate']);
  await w.change('areas/town.json', ['items', 'item_2', 'name'], { prose: 'an old stone' });
  const { items } = w.read('areas/town.json');
  assert.deepEqual([items.item_2.keywords, items.item_3.keywords], [['stone', 'old_stone'], ['item_3']]); // prettier-ignore
});

test('words the author gave stay, and a name with no word to type leaves the key', async (t) => {
  // Breaks: a rename that takes away the word a player already types.
  const w = world(t, {
    'items/item_1.json': { keywords: ['blade'], name: NEW },
    'items/lantern.json': { keywords: ['lantern'], name: { prose: 'a lantern' } },
    'items/item_2.json': { keywords: ['item_2'], name: NEW },
    'items/item_3.json': { keywords: ['item_3'], name: NEW },
    'items/item_4.json': { keywords: ['item_4'], name: NEW },
    'items/item_5.json': { keywords: ['item_5'], name: { prose: 'a stone' } },
    'items/item_6.json': { keywords: ['item_6'], name: NEW },
    'items/rope.json': { keywords: ['rope'], name: NEW },
  });
  await w.line('items/item_1.json', 'a sword');
  await w.change('items/lantern.json', ['name'], { prose: 'a tin lamp' });
  await w.line('items/item_2.json', 'the …');
  const longest = 'x'.repeat(64); // the most an Alias holds (defs.schema.json)
  await w.line('items/item_3.json', longest);
  await w.line('items/item_4.json', `${longest}x 57`);
  await w.line('items/item_6.json', `${'x'.repeat(62)} 57`); // 65 joined
  await w.change('items/item_5.json', ['name'], { prose: 'a pebble' }); // named before this rule
  await w.line('items/rope.json', 'a coil');
  const words = (key: string) => w.read(`items/${key}.json`).keywords;
  assert.deepEqual(['item_1', 'lantern', 'item_2'].map(words), [
    ['blade'],
    ['lantern'],
    ['item_2'],
  ]);
  const given = ['item_3', 'item_4', 'item_6', 'item_5', 'rope'].map(words);
  assert.deepEqual(given, [[longest], ['57'], ['57'], ['pebble'], ['coil']]);
});

test('a line with no words to write beside it keeps the file as its author laid it out', async (t) => {
  // Breaks: one changed word rewrites a whole file's layout, which the author then reads in git.
  const w = world(t, { 'items/blade.json': { keywords: ['steel'], name: NEW } }, 4);
  const before = w.bytes('items/blade.json');
  await w.line('items/blade.json', 'a sword');
  assert.equal(w.bytes('items/blade.json'), before.replace('~', 'a sword'));
});

test("a transport detail's name writes its words, less any another detail of the room holds", async (t) => {
  // Breaks: two details of a room with one first word, which the compiler refuses (UNREACHABLE_DETAIL).
  const boat = (title: object) => ({ aliases: ['transport_1'], transport: { title } });
  const w = world(t, {
    'rooms/quay.json': { details: { boat: { aliases: ['boat'] }, transport_1: boat(NEW) } },
    'rooms/pier.json': { details: { boat: { aliases: ['boat'] }, transport_1: boat(NEW) } },
  });
  const title = ['details', 'transport_1', 'transport', 'title'];
  await w.change('rooms/quay.json', title, { prose: 'the old boat' });
  await w.change('rooms/pier.json', title, { prose: 'the boat' });
  assert.deepEqual(w.read('rooms/quay.json').details.transport_1.aliases, ['old_boat']);
  assert.deepEqual(w.read('rooms/pier.json').details.transport_1.aliases, ['transport_1']);
});

test('a word no player can type is left out whole, never cut to a piece', async (t) => {
  // Breaks: `Straße` known as `e` and `stra_e`; `keepers_coat`, which `take keeper's coat` does not match.
  const NAMES = [
    ['Straße', ['item_0']],
    ['Łódź cap', ['cap']],
    ['the keeper’s coat', ['coat']],
    ['a well-worn map', ['map']],
    ['an élan stone', ['stone']],
    ['at the A frame', ['frame', 'a_frame']],
    ['Lamp, the', ['item_6']], // never `the`
    ['lamp the', ['lamp', 'lamp_the']],
    ['the A', ['item_8']],
  ] as const;
  const at = (i: number) => `items/item_${i}.json`;
  const files = NAMES.map((_, i) => [at(i), { keywords: [`item_${i}`], name: NEW }]);
  const w = world(t, Object.fromEntries(files));
  for (const [i, [name]] of NAMES.entries()) await w.line(at(i), name);
  assert.deepEqual(
    NAMES.map(([name], i) => [name, w.read(at(i)).keywords]),
    NAMES,
  );
});

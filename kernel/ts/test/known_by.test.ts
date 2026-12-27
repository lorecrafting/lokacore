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
function world(t: TestContext, files: Record<string, object>) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'loka-known-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [rel, doc] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), `${JSON.stringify(doc, null, 2)}\n`);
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
  assert.deepEqual(w.read('items/item_1.json').keywords, ['key', 'millers_brass_key']);
  await w.post('/undo', { id });
  assert.equal(w.bytes('items/item_1.json'), before);
  await w.change('areas/town/barriers/barrier_1.json', ['name'], { prose: 'a gate' });
  assert.deepEqual(w.read('areas/town/barriers/barrier_1.json').keywords, ['gate']);
  await w.change('areas/town.json', ['items', 'item_2', 'name'], { prose: 'an élan stone' });
  const { items } = w.read('areas/town.json');
  assert.deepEqual([items.item_2.keywords, items.item_3.keywords], [['stone', 'elan_stone'], ['item_3']]); // prettier-ignore
});

test('words the author gave stay, and a name with no word to type leaves the key', async (t) => {
  // Breaks: a rename that takes away the word a player already types.
  const w = world(t, {
    'items/item_1.json': { keywords: ['blade'], name: NEW },
    'items/lantern.json': { keywords: ['lantern'], name: { prose: 'a lantern' } },
    'items/item_2.json': { keywords: ['item_2'], name: NEW },
    'items/item_3.json': { keywords: ['item_3'], name: NEW },
    'items/item_4.json': { keywords: ['item_4'], name: NEW },
  });
  await w.line('items/item_1.json', 'a sword');
  await w.change('items/lantern.json', ['name'], { prose: 'a tin lamp' });
  await w.line('items/item_2.json', 'the …');
  const longest = 'x'.repeat(64); // the most an Alias holds (defs.schema.json)
  await w.line('items/item_3.json', longest);
  await w.line('items/item_4.json', `${longest}x 57`);
  const all = ['item_1', 'lantern', 'item_2', 'item_3', 'item_4'];
  const words = all.map((k) => w.read(`items/${k}.json`).keywords);
  assert.deepEqual(words, [['blade'], ['lantern'], ['item_2'], [longest], ['57']]);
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

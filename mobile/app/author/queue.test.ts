// A typed field left while another still saves (final review F18): Name, Tab, Description, Tab was refused, "another change
// was still saving", and the description was not on the disk. One world of one file, whose hash moves with each write.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

const { story } = await import('./build/room.tsx');
await import('./build/things.ts');
const { BUSY, drafts, id, keep, set } = await import('./build/formwrite.ts');
const { anew, latest, moved } = await import('./build/latest.ts');
const { ed, refused, run } = await import('./build/roomedit.tsx');

const settle = () => new Promise((r) => setTimeout(r, 5));
let doc: Record<string, unknown> = { name: '~', description: '~' };
let sha = 0;
const written: unknown[] = [];
let slow: Promise<void> | undefined;
let refuses = 0; // the next write's status, when it is not taken
const holds: boolean[] = []; // the author server's Hold, as asked for
globalThis.fetch = (async (_: string, sent: { body: string }) =>
  void holds.push(JSON.parse(sent.body).on)) as never;
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (path === '/story')
    return [200, { map: [], graph: { nodes: [], edges: [] }, files: { 'c:item/lamp': 'items/lamp.json' } }]; // prettier-ignore
  if (!sent) return [200, { bytes: JSON.stringify(doc), sha256: `${sha}`, kind: 'items' }];
  if (path !== '/change') return [404, null];
  await slow;
  if (refuses) return [refuses, ((refuses = 0), null)];
  if (sent.was !== `${sha}`) return [409, { file: sent.file }];
  for (const o of sent.ops) doc = { ...doc, [o.path[0]]: o.value };
  written.push(sent.ops[0].path[0]);
  return [200, { id: written.length, file: sent.file, sha256: `${++sha}` }];
}
const no = () => {};
story(api, no, no, no);
await settle();
/** The file as a page drew it now. */
const at = () => ({ file: 'items/lamp.json', was: `${sha}`, defs: {}, seen: [] }) as never;

test('fields left one after another are all written, each over the last', async () => {
  let release = no;
  slow = new Promise((r) => (release = r));
  const page = at(); // all three boxes were drawn before the first was saved
  const saves = [
    set(page, ['name'], 'Lamp', BUSY),
    set(page, ['description'], 'A brass lamp.', BUSY),
    set(page, ['weight'], 4, BUSY),
  ];
  await settle();
  assert.equal(refused(), '');
  release();
  assert.deepEqual(await Promise.all(saves), [true, true, true]);
  assert.deepEqual(doc, { name: 'Lamp', description: 'A brass lamp.', weight: 4 });
  await settle();
  assert.deepEqual(
    holds,
    [true, false],
    'a reload was let in between them, over the words that wait',
  );
});

// Breaks (review of #976): a refused write said for no longer than it takes the next field, waiting behind it, to be written.
test('a refusal stays said when the field behind it is written', async () => {
  let release = no;
  slow = new Promise((r) => (release = r));
  refuses = 502;
  const page = at();
  const both = [set(page, ['weight'], 9, BUSY), set(page, ['description'], 'A lamp.', BUSY)];
  await settle();
  release();
  assert.deepEqual(await Promise.all(both), [false, true]);
  assert.notEqual(refused(), '');
  assert.equal(await set(at(), ['weight'], 4.5, BUSY), true);
  assert.equal(refused(), '', 'till the next one is written');
  doc = { ...doc, weight: 4 };
});

// Breaks (review of #976): a field that waited behind one that took a thing out of a list written over the new list, where its
// place is another's; or a value changed and changed back sending the hashes round for ever.
test('the hash a waiting field writes over', () => {
  anew();
  moved({ file: 'a', was: '1', ops: [{ delete: true }] }, { sha256: '2' });
  assert.equal(latest('a', '1'), '1', 'refused, as the file has moved');
  moved({ file: 'b', was: '1', ops: [{}] }, { sha256: '2' });
  assert.equal(latest('b', '1'), '2');
  moved({ file: 'b', was: '2', ops: [{}] }, { sha256: '1' });
  assert.deepEqual([latest('b', '1'), latest('b', '2')], ['1', '1']);
  anew();
});

// Breaks: a field that waited written over a change made outside Build meanwhile, or a page drawn at an old hash let past
// that check by an earlier save.
test('a file changed outside is still refused', async () => {
  const page = at();
  assert.equal(await set(page, ['name'], 'Lantern', BUSY), true);
  assert.equal(
    await set(page, ['name'], 'Torch', BUSY),
    false,
    'an old page wrote over a newer file',
  );
  let release = no;
  slow = new Promise((r) => (release = r));
  const both = [set(at(), ['name'], 'Candle', BUSY), set(at(), ['weight'], 5, BUSY)];
  await settle();
  sha += 10; // another program saves it
  release();
  assert.deepEqual(await Promise.all(both), [false, false]);
  assert.equal(doc.name, 'Lantern');
});

// Breaks: a field pressed while an act (not a field) writes let through, as the act may have moved what it is in.
test('a field left while an act writes is refused, and says so', async () => {
  let release = no;
  void run(() => new Promise<void>((r) => (release = r)));
  assert.equal(await set(at(), ['weight'], 6, BUSY), false);
  release();
  await settle();
  assert.equal(refused(), BUSY);
});

// Breaks (final review B1): the choice that stands pressed again writing the file, with an Undo chip, a compile and a reload.
test('a value already there is not written', async () => {
  const n = written.length;
  assert.equal(await set(at(), ['name'], 'Lantern'), true);
  assert.equal(await ed.change(['items/lamp.json', `${sha}`, [{ path: ['fresh'], value: null }]]).then(() => true), true); // prettier-ignore
  assert.deepEqual(written.slice(n), ['fresh'], 'one that is not there yet is');
});

// Breaks: words refused first coming back over the newer ones that waited behind them and were written.
test('what was refused is forgotten once the same field is written', async () => {
  const key = id(at(), ['name']);
  keep(key, 'Old try');
  assert.equal(drafts.get(key), 'Old try');
  await set(at(), ['name'], 'Lamp again', BUSY);
  assert.equal(drafts.get(key), undefined);
  assert.equal(doc.name, 'Lamp again');
});

// Breaks (final review F22, B4): a refusal naming source files and lines; its names leading nowhere, or the world's own
// start to a room with the key `entry`.
test('a refusal says things by their names', async () => {
  const { known } = await import('./build/known.ts');
  known.files = { 'w@1:item/lamp': 'items/lamp.json', 'w@1:room/entry': 'rooms/entry.json' };
  known.nodes = [{ ref: 'w@1:item/lamp', kind: 'item' }] as never;
  known.story = { names: { 'w@1:item/lamp': 'lamp' } } as never;
  const still = 'start is still named by entry, items/lamp.json:14, items/lamp.json:20, world: change those first'; // prettier-ignore
  const said = (why: string) =>
    known.inParts(why).map((p) => (typeof p === 'string' ? p : p.leads ? `[${p.text}]` : p.text)).join(''); // prettier-ignore
  assert.equal(said(still), 'Still used by [World settings] and [lamp]. Change those first.');
  // one the server knows no line of is named by its section and key
  assert.equal(said('a is still named by items/lamp: change those first'), 'Still used by [lamp]. Change that first.'); // prettier-ignore
  assert.equal(said('no such line'), 'no such line');
});

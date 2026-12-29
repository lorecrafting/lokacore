// A typed field left while another still saves (final review F18): Name, Tab, Description, Tab was refused, "another change
// was still saving", and the description was not on the disk. One world of one file, whose hash moves with each write.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

const { story } = await import('./build/room.tsx');
await import('./build/things.ts');
const { BUSY, drafts, id, keep, set } = await import('./build/formwrite.ts');
const { anew, latest, moved } = await import('./build/latest.ts');
const { load } = await import('./build/generic.tsx');
const { field } = await import('./build/form.tsx');
const { dropIn, ed, io, refused, run, runNew } = await import('./build/roomedit.tsx');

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
  if (path === '/undo') return [200, void sha--]; // the bytes, so the hash, from before the last write
  if (path === '/delete') return [409, { set: [{ file: 'items/oar.json', sha256: '1' }] }];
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
const FILE = 'items/lamp.json';
/** The file as a page drew it now. */
const at = () => ({ file: FILE, was: `${sha}`, defs: {}, seen: [] }) as never;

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
  anew()();
  moved({ file: 'a', was: '1', ops: [{ path: [], delete: true }] }, { sha256: '2' });
  assert.equal(latest('a', '1'), '1', 'refused, as the file has moved');
  moved({ file: 'b', was: '1', ops: [{ path: [] }] }, { sha256: '2' });
  assert.equal(latest('b', '1'), '2');
  moved({ file: 'b', was: '2', ops: [{ path: [] }] }, { sha256: '1' });
  assert.deepEqual([latest('b', '1'), latest('b', '2')], ['1', '1']);
  moved({ file: 'a', was: '1', ops: [{ path: [] }] }, { sha256: '2' });
  anew('b')();
  assert.deepEqual([latest('a', '1'), latest('b', '2')], ['2', '2'], 'only the file read again');
  anew()();
});

// Breaks: a button pressed before the compile draws the page again refused for the typed words this page itself saved, so
// a second press was lost (a new quest's name, then Time limit).
test('a button pressed after a field is written over what the field left', async () => {
  const page = at();
  assert.equal(await set(page, ['name'], 'Lantern', BUSY), true);
  assert.equal(await set(page, ['fuel'], 3), true);
  assert.deepEqual([doc.name, doc.fuel, refused()], ['Lantern', 3, '']);
});

// Breaks: the file read again after that save, and what the page still draws taken for the newest till the bytes are in: the
// next field left meanwhile was refused.
test('a field left while the file is read again is over what the page wrote', async () => {
  const page = at();
  assert.equal(await set(page, ['name'], 'Candle', BUSY), true);
  load('items/lamp.json');
  assert.equal(await set(page, ['description'], 'Of tin.', BUSY), true);
});

// Breaks (loka-mgcff.29): the bytes read, the page not drawn from them yet (a busy computer): the box left just then refused,
// though nobody else wrote; or, the file put back outside Build, every write refused from then on.
test('a box left before the page draws the bytes read is over what the page wrote', async () => {
  const page = at();
  assert.equal(await set(page, ['name'], 'Taper', BUSY), true);
  anew(FILE)(`${sha}`);
  assert.equal(await set(page, ['name'], 'Tapers', BUSY), true);
  sha -= 2; // the file as the page first drew it
  anew(FILE)(`${sha}`);
  assert.equal(await set(page, ['name'], 'Tapir', BUSY), true);
});

// Breaks: the page back at what an Undo left, its next write sent over the write taken back, and refused for ever while the
// world does not compile.
test('after an Undo a page writes over what it left', async () => {
  const page = at();
  assert.equal(await set(page, ['name'], 'Lamp', BUSY), true);
  await io.post('undo', { id: 1 });
  assert.equal(await set(page, ['name'], 'Lantern', BUSY), true);
});

// Breaks (loka-mgcff.29): a box drawn anew after its save, the file not read again yet (a compile's hot update), made with
// the words from before that save, which the next letter then writes back; or with words an Undo took back.
test('a box drawn anew before the file is read again has the words just saved', async () => {
  const page = at();
  const box = (el: any): any => (el?.props?.onChangeText ? el : [el, el?.props?.children].flat().filter((x) => x && x !== el).map(box).find(Boolean)); // prettier-ignore
  const shows = () => box(field(page, ['name'], { type: 'string' }, 'old café')).props.defaultValue;
  assert.equal(shows(), 'old café');
  assert.equal(await set(page, ['name'], 'old cafés', BUSY), true);
  assert.equal(shows(), 'old cafés');
  assert.equal(await set(page, ['name'], 'my old cafés', BUSY), true);
  assert.equal(shows(), 'my old cafés', 'the last of two');
  await io.post('undo', { id: 1 });
  assert.equal(shows(), 'old café', 'as the file drawn has it, once undone');
});

// Breaks: a whole list drawn before one of its words was typed let past, which puts the old word back.
test('a button that would undo the words just typed is refused', async () => {
  doc = { ...doc, words: ['old', 'lamp'] };
  const page = at();
  assert.equal(await set(page, ['words', 0], 'oil', BUSY), true);
  assert.equal(await set(page, ['words'], ['lamp', 'old']), false);
  assert.equal(await set(page, ['words'], ['old', 'lamp', 'wick'], BUSY), false);
  assert.notEqual(refused(), '');
  assert.equal(await set(page, ['words', 0], 'tin', BUSY), true, 'the same box again');
  assert.equal(doc.words, 'tin'); // this server writes a path's first step alone
});

// Breaks: another program's change counted as the newest, and written over: by a field, by one that waited, by a button,
// or by either after this page's own save.
test('a file changed outside is still refused', async () => {
  const page = at();
  assert.equal(await set(page, ['name'], 'Lantern', BUSY), true);
  sha += 10; // another program saves it
  assert.equal(await set(page, ['name'], 'Torch', BUSY), false);
  assert.equal(await set(page, ['fuel'], 9), false);
  let release = no;
  slow = new Promise((r) => (release = r));
  const both = [set(at(), ['name'], 'Candle', BUSY), set(at(), ['weight'], 5, BUSY)];
  await settle();
  sha += 10;
  release();
  assert.deepEqual(await Promise.all(both), [false, false]);
  assert.deepEqual([doc.name, doc.fuel], ['Lantern', 3]);
});

// Breaks: a button pressed while the field just left still saves dropped without a word, or of two such only the first
// done and the second not said; a double-tap is one press.
test('a button waits behind the field just left, and a second one is told', async () => {
  let release = no;
  slow = new Promise((r) => (release = r));
  const n = written.length;
  const page = at();
  const all = [
    set(page, ['smell'], 'Oil', BUSY),
    set(page, ['fuel'], 6),
    set(page, ['fuel'], 6),
    set(page, ['light'], 2),
  ];
  await settle();
  release();
  assert.deepEqual(await Promise.all(all), [true, true, false, false]);
  assert.deepEqual([written.slice(n), refused()], [['smell', 'fuel'], BUSY]);
});

// Breaks (review of #991, N3): the second press of a double-tap behind a save told off, though the first was done; or the
// same button dropped when it is pressed again behind a later save.
test('a double-tap behind a save is one press, and the button works again behind the next', async () => {
  const n = written.length;
  for (const [smell, fuel] of [
    ['Wax', 11],
    ['Tar', 12],
  ] as const) {
    let release = no;
    slow = new Promise((r) => (release = r));
    const page = at();
    const press = () => set(page, ['fuel'], fuel);
    const all = [set(page, ['smell'], smell, BUSY), press(), press()];
    await settle();
    release();
    assert.deepEqual(await Promise.all(all), [true, true, false]);
    await settle();
    assert.equal(refused(), '');
  }
  assert.deepEqual(written.slice(n), ['smell', 'fuel', 'smell', 'fuel']);
});

// Breaks: that button sent though the field before it was refused, or dropped with nothing said of it. The words of a field
// left after the refused one are still saved.
test('a button is not done after a field that was refused, and says so', async () => {
  let release = no;
  slow = new Promise((r) => (release = r));
  refuses = 409;
  const n = written.length;
  const page = at();
  const all = [
    set(page, ['smell'], 'Tin', BUSY),
    set(page, ['weight'], 7, BUSY),
    set(page, ['fuel'], 8),
  ];
  await settle();
  release();
  assert.deepEqual(await Promise.all(all), [false, true, false]);
  assert.deepEqual(written.slice(n), ['weight']);
  assert.match(refused(), /^\S.+ What was pressed after it was not done\. Press it again\.$/);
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

// Breaks (review of #991, S4): a second thing asked for while the first is being made dropped with no word; or the second press
// of a double-tap told off.
test('a second thing asked for while one is made is told so', async () => {
  let release = no;
  const making = new Promise<void>((r) => (release = r));
  const first = runNew(() => making, 'Item here');
  await settle();
  assert.equal(await runNew(async () => {}, 'Item here'), false);
  assert.equal(refused(), '', 'a double-tap');
  assert.equal(await runNew(async () => {}, 'Person here'), false);
  assert.equal(refused(), BUSY);
  release();
  assert.equal(await first, true);
});

// Breaks: a new thing asked for while a Delete waits for its Yes or Cancel not made.
test('a new thing answers a waiting Delete question Cancel, and is made', async () => {
  const asked = dropIn('lamp', 'items/lamp.json', 'item:lamp');
  await settle();
  let made = false;
  assert.equal(await runNew(async () => void (made = true), 'Item here'), true);
  assert.equal(await asked, false);
  assert.deepEqual([made, refused()], [true, '']);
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

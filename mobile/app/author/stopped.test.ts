// What the strip says while the author server is stopped (author/build/known.ts DOWN); that it says so until the server answers
// again is page.test.ts's. And what a call hears of an answer cut short.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

let answer: { status: number; folder: string | null };
Object.assign(globalThis, {
  fetch: async () => ({
    status: answer.status,
    json: async () => ({}),
    headers: { get: (h: string) => (h === 'x-loka-folder' ? answer.folder : null) },
  }),
});
const { api } = await import('./build/page.ts');
const { strip } = await import('./build/source.ts');

// Breaks: the line without the command that starts the server, or naming a folder no answer named.
test('the strip says the command that starts the stopped server', async () => {
  for (const end of ['bin/author.sh', 'bin/author.sh cartridges/mill']) {
    answer = { status: 502, folder: null };
    await api('/todo');
    assert.ok(strip.note.endsWith(`: ${end}`), strip.note);
    answer = { status: 200, folder: 'cartridges/mill' };
    await api('/todo');
  }
});

// Breaks: an answer cut short in its body taken as an empty one: Build then knows no thing of the world, and New picks a name
// that is taken. One that is whole and no JSON is still a refusal without words.
test('an answer cut short is a lost call, not an empty one', async () => {
  const { fetch } = globalThis;
  const cut = new ReadableStream({ start: (c) => c.error(new TypeError('network error')) });
  try {
    globalThis.fetch = async () => new Response(cut);
    await assert.rejects(api('/story'), TypeError);
    globalThis.fetch = async () => new Response('<h1>', { status: 500 });
    assert.deepEqual(await api('/story'), [500, null]);
  } finally {
    globalThis.fetch = fetch;
  }
});

// Breaks: a /new that landed with its answer cut taken as unsent, so that New pressed again makes a second thing; or one
// that never landed taken as made, for an older row of the journal.
test('a /new whose answer was cut is asked after in the journal', async () => {
  const { io, wire } = await import('./build/roomedit.tsx');
  const cut = new TypeError('cut');
  const [mine, older] = ['item_2', 'item_1'].map((name, id) => ({
    ...{ id, what: `new items ${name}`, files: [`items/${name}.json`] },
  }));
  let rows: object[] | null = [mine!, older!];
  const none = () => {};
  wire(async (path) => (path === '/journal' ? [200, rows] : Promise.reject(cut)), none, none);
  const made = (name: string) => io.post('new', { kind: 'items', name });
  assert.deepEqual(await made('item_2'), { ok: true, told: mine });
  await assert.rejects(made('item_1'), cut);
  rows = null; // the server stopped too
  await assert.rejects(made('item_2'), cut);
});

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

// What the strip says while the author server is stopped (author/build/known.ts DOWN); that it says so until the server answers
// again is page.test.ts's.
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

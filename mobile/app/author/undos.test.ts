// What Undo goes back through (author/build/undos.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

const kept = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
});
const { before, keepLast, moved, restored, setBehind, standing } = await import('./build/undos.ts');

// Breaks (final review F24): Undo offering a write already taken back, losing the one before it, or not offering one
// whose undo was itself taken back.
test('the writes that stand are those no undo took back, newest first', () => {
  const row = (id: number, of?: number, by = 'editor') => ({ id, by, ...(of && { of }) });
  assert.deepEqual(standing([row(3), row(2, undefined, 'outside'), row(1)]), [3, 1]);
  assert.deepEqual(standing([row(4, 3), row(3), row(1)]), [1]);
  assert.deepEqual(standing([row(5, 4), row(4, 3), row(3), row(1)]), [3, 1]);
});

// Breaks (review of #976): Undo offering a gesture that Recent changes took back already, or one it took back in part.
test('the write before is the newest that stands whole', async () => {
  const [a, b, c, d] = [[1], [2, 3], [4], [5]].map((ids) => ({ ids, what: `${ids}` }));
  for (const w of [a, b, c, d]) (keepLast(w!), setBehind(w));
  const row = (id: number, of?: number) => ({ id, by: 'editor', ...(of && { of }) });
  // the last taken back by its chip; the one before it, and one write of the one before that, in Recent changes
  const rows = [row(8, 3), row(7, 4), row(6, 5), row(5), row(4), row(3), row(2), row(1)];
  assert.equal(await before(async () => [200, rows] as never, d!), a);
});

// Breaks (loka-5vqgw): a Move to area, stored as it is written, takes the chip out of storage; or a damaged entry fails the write.
test('a move is stored beside the chip, over a damaged entry too', async () => {
  const w = { ids: [7], what: 'shop' };
  const journal = async () => [200, [{ id: 7, by: 'editor' }]] as [number, any];
  keepLast(w);
  moved(8, { from: 'a', to: 'b' });
  assert.deepEqual(await restored(journal), w);
  localStorage.setItem('loka-build-undo', '{');
  moved(9, { from: 'b', to: 'a' });
  assert.equal(await restored(journal), undefined);
});

// Break (review of #1040): a tab that stores its chip drops the moves another tab stored, and the words waiting there go with Undo.
test('a move stored by another tab stays', async () => {
  const other = (await import(
    `./build/undos.ts?${'other tab'}`
  )) as typeof import('./build/undos.ts');
  other.moved(20, { from: 'a', to: 'b' });
  keepLast({ ids: [21], what: 'shop' });
  const anew = (await import(`./build/undos.ts?${'anew'}`)) as typeof import('./build/undos.ts');
  await anew.restored(async () => [200, []]);
  assert.deepEqual(anew.moves.get(20), { from: 'a', to: 'b' });
});

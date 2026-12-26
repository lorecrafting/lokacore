// What Undo goes back through (author/build/undos.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { standing } from './build/undos.ts';

// Breaks (final review F24): Undo offering a write already taken back, losing the one before it, or not offering one
// whose undo was itself taken back.
test('the writes that stand are those no undo took back, newest first', () => {
  const row = (id: number, of?: number, by = 'editor') => ({ id, by, ...(of && { of }) });
  assert.deepEqual(standing([row(3), row(2, undefined, 'outside'), row(1)]), [3, 1]);
  assert.deepEqual(standing([row(4, 3), row(3), row(1)]), [1]);
  assert.deepEqual(standing([row(5, 4), row(4, 3), row(3), row(1)]), [3, 1]);
});

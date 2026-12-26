// What Build holds back in a list whose rows come and go meanwhile (held.ts; docs/system/book-ui.md "Author mode").
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { change } from '../../../kernel/ts/play/edit_model.ts';
import type { Ops, Step } from './build/formwrite.ts';
import '../book/__tests__/combat-book.test.ts'; // reads .tsx
const { holding } = await import('./build/formwrite.ts');
const { overlaid, whole } = await import('./build/held.ts');

const row = { type: 'object', required: ['to'], properties: { to: {}, by: {}, tags: { type: 'array', items: { type: 'string' }, minItems: 1 } } }; // prettier-ignore
const ROOT = { type: 'object', properties: { rows: { type: 'array', items: row } } };
let disk: { rows: object[] };
const write = (path: Step[], value: unknown) => sent([{ path, value }]);
/** Writes `o` as Build does: what goes to the disk, or undefined when it is held. */
function sent(o: Ops) {
  const ops = whole('a/b.json', disk, ROOT, {}, o);
  if (ops) change(disk, ops as never);
  return ops?.map((x) => x.path.join('.'));
}
const seen = () => (overlaid('a/b.json', { doc: disk }).doc as typeof disk).rows;
beforeEach(() => {
  holding.length = 0;
  disk = { rows: [{ to: 'x' }, { to: 'y' }] };
});

// Breaks: a second row begun after one still held written past the list's end, which the server refuses, or the two
// changing places as one is filled in.
test('rows begun one after another are written as each is whole, where the list ends', () => {
  assert.equal(write(['rows', 2], { by: 'first' }), undefined);
  assert.equal(write(['rows', 3], { by: 'second' }), undefined);
  assert.equal(write(['rows', 2, 'by'], 'one'), undefined);
  assert.deepEqual(seen().slice(2), [{ by: 'one' }, { by: 'second' }]);
  assert.deepEqual(write(['rows', 3, 'to'], 'z'), ['rows.2', 'rows.2.to']);
  assert.deepEqual(seen().slice(2), [{ by: 'second', to: 'z' }, { by: 'one' }]);
  assert.deepEqual(write(['rows', 4], { to: 'w' }), ['rows.3'], 'a whole one goes at once');
  assert.deepEqual(write(['rows', 4, 'to'], 'v'), ['rows.4', 'rows.4.by', 'rows.4.to']);
  assert.deepEqual(disk.rows, [{ to: 'x' }, { to: 'y' }, { by: 'second', to: 'z' }, { to: 'w' }, { by: 'one', to: 'v' }]); // prettier-ignore
});

// Breaks: Remove on a row held because another lacks something, or because the rows close up over one that did; the held
// row then written over the one that moved up.
test('a row is taken away at once, and one begun follows the list up', () => {
  disk.rows = [{ to: 'x' }, {}, {}];
  write(['rows', 3], { by: 'new' });
  assert.deepEqual(sent([{ path: ['rows', 0], delete: true }]), ['rows.0']);
  assert.deepEqual(seen(), [{}, {}, { by: 'new' }]);
  assert.deepEqual(write(['rows', 2, 'to'], 'z'), ['rows.2', 'rows.2.to']);
});

// Breaks: a part begun in a row written into the row after it, once one above both is gone.
test('a part held in a row that moves up is let go, one in a row above stays', () => {
  disk.rows.push({ to: 'z' });
  write(['rows', 1, 'tags'], []);
  assert.deepEqual(sent([{ path: ['rows', 0], delete: true }]), ['rows.0']);
  assert.deepEqual(seen(), [{ to: 'y' }, { to: 'z' }]);
  write(['rows', 0, 'tags'], []);
  sent([{ path: ['rows', 1], delete: true }]);
  assert.deepEqual(seen(), [{ to: 'y', tags: [] }]);
});

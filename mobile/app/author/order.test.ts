// A field's caption in Build's generic sheet (build/order.ts, audit F4.8).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { caption } from './build/order.ts';

// Breaks: an area's one file, whose `items` section reads as a talk's `They hand over`.
test('a section of a file keeps its own name; the same name inside a sentence reads as its words', () => {
  assert.deepEqual([caption(['items']), caption(['effect', 'items'])], ['items', 'They hand over']);
});

// Break (#896 review): the list-item check dropped, so a field that is no list item but holds a
// tagged value (a reaction's `on: {event: 'entered'}`) is headed `entered` instead of `on`.
test('only a list item is headed by its tag; another field keeps its name', () => {
  assert.equal(caption(['steps', 0], { op: 'narrate' }), 'narrate');
  assert.equal(caption(['on'], { event: 'entered' }), 'on');
  assert.equal(caption(['name_variants', 1], {}), 'Other name 2'); // never `1`
});

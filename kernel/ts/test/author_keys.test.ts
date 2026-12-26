// kernel/ts/play/keys.ts: the free key a dropped template's child takes. Expected keys are written by hand.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { childKey, keyOf, untaken } from '../play/keys.ts';

test("a dropped template's child takes the first free <template>_<n>", () => {
  // Breaks: a child key reusing a compiled one (the starter refuses the drop), or starting past _1.
  // Also: an item's key counted against an NPC child, or a template's key (no node holds it) missed.
  const nodes = ['npc/wild', 'npc/wild_1', 'item/wild_2', 'npc/wild_4'].map((r) => ({
    kind: r.split('/')[0],
    ref: `cart@0:${r}`,
  }));
  const wild = (held: string[], on = nodes) => childKey('npcs', 'wild', on, held); // each call mints its key
  assert.deepEqual([wild([], []), wild([]), wild(['wild_3'])], ['wild_1', 'wild_2', 'wild_5']);
});

// Breaks: a name the author types giving a key or a folder the compiler refuses (a capital, an accent, a digit first,
// none at all, one too long), or one that stands already.
test('a name as typed gives a key the files take', () => {
  const said = ['The Quay', 'Café à  côté', "Pell's 2nd Shop!", '12 Steps', '海', 'x'.repeat(60)];
  const keys = ['the_quay', 'cafe_a_cote', 'pells_2nd_shop', 'steps', 'room', 'x'.repeat(28)];
  assert.deepEqual(
    said.map((s) => keyOf(s, 'room')),
    keys,
  );
  assert.equal(untaken('quay', ['pier']), 'quay');
  assert.equal(untaken('quay', ['quay', 'quay_2']), 'quay_3');
});

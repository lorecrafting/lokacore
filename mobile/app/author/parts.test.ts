// A thing's parts by what they hold (author/build/parts.ts), and the scroll to one asked for (arrive.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins

const { arrive, ask } = await import('./build/arrive.ts');
const { partsOf } = await import('./build/parts.ts');
const HEN = 's@1:npc/hen';
const at = (kind: string, key: string) => ({
  cartridge_id: 's',
  cartridge_version: '1',
  kind,
  key,
});

// Breaks: a schedule counted by its hours or without its cases' rooms, one part's fields each a line, or
// a temper alone called Combat.
test('parts are counted by what they hold', () => {
  const [hall, loft, yard] = ['hall', 'loft', 'yard'].map((k) => at('room', k));
  const lines = (d: object, kind: 'npc' | 'item' = 'npc') =>
    partsOf(kind, d as never).map((p) => p.line);
  assert.deepEqual(
    lines({
      daily_schedule: { 6: hall, 9: loft, 18: hall },
      schedule_cases: { 9: [{ when: {}, room: yard }] },
      attack: { damage_min: 1, damage_max: 3 },
      hp: { maximum: 8 },
      disposition: { hostile: {}, engage: 'x' },
      name_variants: [{}],
      description_variants: [{}, {}],
    }),
    [
      'Schedule: 3 rooms',
      'Combat: 8 hit points, 1 to 3 damage',
      'Attitude: can be hostile',
      'Other names and looks: 3',
    ],
  );
  assert.deepEqual(lines({ disposition: {}, shop: { offers: { a: {} } } }), [
    'Shop: 1 item',
    'Attitude: wary',
  ]);
  assert.deepEqual(lines({ slot: 'head', equip: {}, edible: {} }, 'item'), [
    'Equipment: head',
    'Food: none',
    'Other text: none',
    'Weight and tags: none',
  ]);
  // the pools by the names the game gives them, the words counted, not the fields that hold them
  assert.deepEqual(lines({ resource_starts: { hp: 5, pennies: 2 } }), [
    'Coin and pools: HP and pennies',
  ]);
  const said = { room_line: 'x', keywords: ['pie'], name_variants: [{}, {}] };
  assert.ok(lines(said, 'item').includes('Other text: 4'), lines(said, 'item').join('|'));
});

// Breaks: the page scrolled back to the part at every redraw after its first, a write's too; or to a part no
// press asked for, as a reload draws; or the page behind its sheet scrolled with it.
test('a part asked for is scrolled to once', () => {
  Object.assign(globalThis, { getComputedStyle: () => ({ overflowY: 'auto' }) });
  const behind = { scrollTop: 0, getBoundingClientRect: () => ({ top: 0 }) };
  const over = {
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 100 }),
    parentElement: behind,
  };
  const part = { parentElement: over, getBoundingClientRect: () => ({ top: 340 }) };
  const drawn = (at: string) => (arrive(at)(part), over.scrollTop);
  assert.equal(drawn('npc:hen:Shop'), 0, 'not asked');
  ask('npc:hen:Shop');
  assert.equal(drawn('npc:hen:Placement'), 0, 'another part');
  assert.equal(drawn('npc:hen:Shop'), 240);
  assert.equal(drawn('npc:hen:Shop'), 240, 'once');
  assert.equal(behind.scrollTop, 0);
});

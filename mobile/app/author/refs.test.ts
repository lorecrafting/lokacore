// A reference pick's order and names (loka-hcnlh.128).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ordered } from './build/refs.ts';

// break: the Book's room's people not first, the rest not by name, a key without a name or a room
// with an unwritten title not shown by its key, another room's placement counted as here, or with no
// room known a key no node holds (a pool) put first
test('people in the Book’s room first, then the rest, each by name; rooms by title, this room first', () => {
  const nodes = [
    'npc/hen',
    'npc/cat',
    'npc/ox',
    'npc/elk',
    'room/hall',
    'room/loft',
    'room/den',
  ].map((r) => ({
    ref: `s:${r}`,
    kind: r.split('/')[0],
  }));
  const rooms = [
    { ref: 's:room/hall', key: 'hall', title: 'Great Hall' },
    { ref: 's:room/loft', key: 'loft', title: 'Attic' },
    { ref: 's:room/den', key: 'den', title: '' }, // unwritten: shown by its key
  ];
  const story = {
    names: { 's:npc/hen': 'Zelda', 's:npc/cat': 'Mog', 's:npc/ox': 'Bram' },
    graph: {
      edges: [
        { from: 's:npc/hen', to: 's:room/hall', path: '.room' },
        { from: 's:npc/cat', to: 's:room/loft', path: '.room' },
        { from: 's:npc/ox', to: 's:room/hall', path: '.exits' }, // not a placement
      ],
    },
  };
  const npc = ordered('npc', ['ox', 'cat', 'hen', 'elk'], nodes, story, rooms, 'hall');
  assert.deepEqual(npc.keys, ['hen', 'ox', 'elk', 'cat']); // Zelda here; then Bram, elk, Mog
  assert.equal(npc.name('elk'), 'elk');
  const room = ordered('room', ['loft', 'den', 'hall'], nodes, story, rooms, 'loft');
  assert.deepEqual(
    [room.keys, room.keys.map(room.name)],
    [
      ['loft', 'den', 'hall'],
      ['Attic', 'den', 'Great Hall'],
    ],
  );
  const pools = ordered(
    'resource',
    ['ma', 'hp'],
    [{ ref: 's:resource/hp', kind: 'resource' }],
    story,
    rooms,
  );
  assert.deepEqual(pools.keys, ['hp', 'ma']); // by name only: ma, no node, not first
});

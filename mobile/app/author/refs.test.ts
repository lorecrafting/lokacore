// A reference pick's order and names (loka-hcnlh.128).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileName, lineName, oneName, ordered } from './build/refs.ts';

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
  assert.deepEqual(pools.keys.map(pools.name), ['HP', 'MA']); // break: `hp`, `str` offered as their keys
  assert.equal(ordered('attribute', ['str'], [], story, rooms).name('str'), 'strength');
});

// break: two of a kind in the same words drawn alike in a title or Checks (five cellar rats), an only one
// given a number, a room and an item of one name taken for twins, or a text key drawn as a key
test('two of a kind with one name are told apart by where they are, then by number; a text key reads as its thing and the part', () => {
  const files = {
    's:npc/rat_1': 'npcs/rat_1.json',
    's:npc/rat_2': 'npcs/rat_2.json',
    's:npc/cook': 'npcs/cook.json',
    's:item/cook': 'items/cook.json',
    's:room/hall': 'rooms/hall.json',
  };
  const names = {
    's:npc/rat_1': 'a rat',
    's:npc/rat_2': 'a rat',
    's:npc/cook': 'Cook',
    's:item/cook': 'Cook',
  };
  const rooms = [{ ref: 's:room/hall', key: 'hall', title: 'The Hall' }];
  assert.equal(oneName('s:npc/rat_1', files, { names }, rooms), 'a rat (1 of 2)');
  assert.equal(fileName('npcs/rat_2.json', files, { names }, rooms), 'a rat (2 of 2)');
  const edges = [
    { from: 's:npc/rat_1', to: 's:room/hall', path: '.room' },
    { from: 's:population/rats', to: 's:npc/rat_2', path: '.npc' }, // a spawn brings it, where that comes in
    { from: 's:population/rats', to: 's:room/barn', path: '.home' },
  ];
  const told = { names, graph: { edges } };
  assert.equal(oneName('s:npc/rat_1', files, told, rooms), 'a rat (The Hall)');
  assert.equal(oneName('s:npc/rat_2', files, told, rooms), 'a rat (barn)');
  const both = {
    names,
    graph: { edges: [{ ...edges[0]!, to: 's:room/barn' }, ...edges.slice(1)] },
  };
  assert.equal(oneName('s:npc/rat_2', files, both, rooms), 'a rat (2 of 2, barn)');
  assert.equal(oneName('s:npc/cook', files, { names }, rooms), 'Cook');
  assert.equal(
    lineName('npc.rat_2.room_line', files, { names }, rooms),
    'a rat (2 of 2) › room line',
  );
  // picked from only some of them, each has the number its page has
  const nodes = ['rat_2', 'rat_0', 'rat_1', 'cook'].map((k) => ({
    ref: `s:npc/${k}`,
    kind: 'npc',
  }));
  const three = { names: { ...names, 's:npc/rat_0': 'a rat' } };
  const some = ordered('npc', ['rat_1', 'rat_2', 'cook'], nodes, three, rooms);
  assert.deepEqual(some.keys.map(some.name), ['a rat (2 of 3)', 'a rat (3 of 3)', 'Cook']);
  assert.equal(
    ordered('npc', ['rat_1'], nodes, three, rooms).name('rat_1'),
    'a rat',
    'alone there',
  );
  assert.equal(lineName('room.hall.title', files, { names }, rooms), 'The Hall › title');
  assert.equal(lineName('narration.dawn', files, { names }, rooms), 'narration.dawn');
});

// The builder-label lint (loka-hcnlh.131; audit F3.2, F4.2, F11.3, F14.3; #850 review S1): under a
// prologue-shaped /story (refs `prologue@0.0.1:…`, files `rooms/room_4.json`, an unwritten title and
// name), no sheet title, sheet head, Referred to by row, Recent row or map box shows a ref, a
// schema path, a file name or `~`, and a named thing is called by its name.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { known } = await import('./build/known.ts');
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/generic.tsx'); // sheets.def
await import('./build/thing.tsx'); // sheets.npc, sheets.item
const { inspected } = await import('./build/inspected.tsx');
const { referredBy } = await import('./build/find.tsx');
const { recentRows } = await import('./build/recent.tsx');
const { titled } = await import('./build/mapcontrols.tsx');

const settle = () => new Promise((r) => setTimeout(r, 0));
const R = (k: string) => `prologue@0.0.1:${k}`;
const room = (key: string, title: string) => {
  const file = `rooms/${key}.json`;
  return { ref: R(`room/${key}`), key, file, area: 'a', title, exits: [], at: [0, 0, 0] };
};
const told = {
  map: [room('room_4', '~'), room('room_5', 'The Gate')],
  graph: {
    nodes: [
      { ref: R('room/room_4'), kind: 'room' },
      { ref: R('room/room_5'), kind: 'room' },
      { ref: R('npc/npc_2'), kind: 'npc' },
      { ref: R('item/item_7'), kind: 'item' },
    ],
    edges: [],
  },
  files: {
    [R('room/room_4')]: 'rooms/room_4.json',
    [R('room/room_5')]: 'rooms/room_5.json',
    [R('npc/npc_2')]: 'npcs/npc_2.json',
    [R('item/item_7')]: 'items/item_7.json',
  },
  names: { [R('npc/npc_2')]: 'Old Bram' }, // item_7's name unwritten: /story omits it
};
const routes: Record<string, [number, unknown]> = {
  '/story': [200, told],
  '/users?file=rooms%2Froom_4.json': [
    200,
    [
      { kind: 'room', by: 'room/room_5', at: 'rooms/room_5.json:3' },
      { kind: 'room', by: 'dialogue/talk_1', at: 'dialogues/talk_1.loka:2' },
      { kind: 'room', by: 'rule/fire.json' },
      { kind: 'extends', by: 'npcs/npc_2', at: 'npcs/npc_2.json:1' }, // an extending file keeps the word
    ],
  ],
  '/journal': [
    200,
    ['change rooms/room_4.json title exits', 'new npc npc_2', 'delete room room_9'].map(
      (what, id) => ({ id, at: 0, what, by: 'editor', files: ['rooms/room_4.json'] }),
    ),
  ],
};

// Breaks: any of those labels drawing a raw ref (`prologue@0.0.1:room/room_4`), a path
// (`rooms/room_4.json`, `schemas/…`) or the unwritten mark `~` instead of a name (ruling 9).
test('no builder label shows a ref, a schema path, a file name or ~', async () => {
  story(
    async (path: string) => routes[path] ?? [404, null],
    () => {},
    () => {},
    () => {},
  );
  await settle();
  assert.equal(known.files, told.files, 'the stub /story was taken');
  const foot = () => referredBy('rooms/room_4.json');
  nodes(foot())
    .find((n) => words(n) === 'Referred to by')!
    .props.onPress();
  recentRows();
  await settle();
  const labels = [
    sheets.def.title('rooms/room_4.json'),
    sheets.def.title('schemas/room.schema.json'), // a file no /story ref defines
    sheets.npc.title('npc_2'),
    sheets.item.title('item_7'),
    ...nodes(inspected('rooms/room_4.json')).map(words),
    ...nodes(inspected('npcs/npc_2.json')).map(words),
    ...nodes(foot()).map(words),
    ...nodes(recentRows()).map(words),
    ...told.map.map(titled),
  ];
  const bad = labels.filter((l) => /prologue@|schemas\/|\.json\b|\.loka\b|~/.test(l));
  assert.deepEqual(bad, [], labels.join(' | '));
  for (const named of [
    'Old Bram',
    'person',
    'The Gate (room)',
    'talk 1 (room)',
    'fire (room)',
    'Old Bram (extends)',
  ])
    assert.ok(labels.includes(named), `${named} in ${labels.join(' | ')}`);
});

// Breaks: a behaviour's head without the lines still to write, which /story lists by its file as no node defines it.
test("a behaviour's head counts its unwritten lines", () => {
  const [file, was] = ['behaviours/hums.json', known.story!];
  const todo = { [file]: [{ file, key: null, placeholders: ['a', 'b'], notes: [] }] };
  known.story = { ...was, todo } as never;
  try {
    assert.match(words(inspected(file)), /behaviour.*2 unwritten/);
  } finally {
    known.story = was;
  }
});

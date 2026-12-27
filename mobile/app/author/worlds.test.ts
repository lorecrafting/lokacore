// World settings' Worlds rows (worlds.tsx) where the current world is a sampler: a process of its own, since worlds.tsx
// asks GET /world once (notebook.test.ts: the presses, a real world current).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { story } = await import('./build/room.tsx');
const { worldRows } = await import('./build/worlds.tsx');

// Breaks: the current world, a sampler, not said as the one this is, or offered to open; two worlds of one title alike,
// or a folder said where the titles tell them apart.
test('the row says this world, and tells two of one title apart by their folder', async () => {
  const worlds = [
    { name: 'farm', title: 'Farm' },
    { name: 'mill', title: 'Mill' },
    { name: 'mill_2', title: 'Mill' },
    { name: 'cellar_sampler', title: 'Cellar' },
  ];
  const api = async (path: string): Promise<[number, any]> =>
    path === '/world'
      ? [200, { current: 'cellar_sampler', worlds }]
      : [200, { map: [], graph: { nodes: [] }, files: {} }];
  const no = () => {};
  story(api, no, no, no);
  worldRows();
  await new Promise((r) => setTimeout(r));
  const row = nodes(worldRows()).find((n) => n?.key === 'row Worlds');
  assert.equal(
    words(row),
    'This is Cellar. Open Farm, Mill (mill) or Mill (mill_2), or start a blank world, a copy of this one or a copy of another.',
  );
});

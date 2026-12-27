// The kinds the world has, as the search finds them (author/build/kindlist.ts, search.tsx; loka-mgcff.27).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

const { known } = await import('./build/known.ts');
const { opened } = await import('./build/formwrite.ts');
const { found, seek, sought } = await import('./build/search.tsx');
const { pick } = await import('./build/palette.tsx');

const KINDS = { quests: 'quest', skills: 'skill', replenish: 'replenish', services: 'service' };
const refs = Object.entries(KINDS).map(([dir, kind]) => ({ ref: `t@1:${kind}/x`, kind, dir }));
const files = Object.fromEntries(refs.map(({ ref, dir }) => [ref, `${dir}/x.json`]));
known.story = { graph: { nodes: refs, edges: [] }, files, names: {}, facts: [] } as never;
Object.assign(known, { nodes: refs, files, api: () => Promise.resolve([404, null]) });
let page = '';
known.open = (id) => void (page = id);

const row = (of: string, label: string) => {
  seek(of);
  return found(() => true).find((i) => i.label === label && i.detail === 'Project');
};
const press = (of: string, label: string) => {
  pick(row(of, label)!);
  return [sought(), ...[...opened].filter((k) => k.startsWith('project '))];
};

// Breaks: a kind's name finds none of the rows Project has for it, or a press leaves that row, or the one it stands
// under, shut, the search still in its place, or another open.
test('search finds each kind the world has, and opens its row on Project', () => {
  assert.equal(row('spawns', 'Spawns'), undefined); // it has none
  assert.deepEqual(press('quests', 'Quests'), ['', 'project kind quests']);
  assert.deepEqual(press('restocks', 'Restocks'), [
    '',
    'project kind rest',
    'project kind replenish',
  ]);
});

// Breaks: the page that opens, starts and copies a world is found by none of those words, or its row stays shut.
test('search finds the worlds by what is done with them, and opens their row', () => {
  for (const word of ['worlds', 'open', 'copy']) {
    opened.clear();
    seek(word);
    const it = found(() => true)[0]!;
    assert.equal(`${it.label} | ${it.detail}`, 'Worlds | World settings', word);
    pick(it);
    assert.deepEqual([page, opened.has('settings Worlds')], ['def:cartridge.json', true]);
  }
});

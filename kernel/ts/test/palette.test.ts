import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GROUPS, KINDS } from '../play/kinds.ts';
import { COMMANDS, lines, rank, type Item } from '../play/palette.ts';
import { content } from './showcase_fixture.ts';
import { contentGraph } from '../play/reach.ts';

const row = (label: string, over: Partial<Item> = {}): Item => ({
  ...{ kind: 'thing', label, detail: '', id: label },
  ...over,
});
const ids = (q: string, all: Item[], max?: number) => rank(q, all, max).map((i) => i.id);

// Breaks: a name holding what is typed ranked over one that starts with it, or that over one that is it; a key not
// matched; a detail matched over a name; a row matching nothing kept; a command above a thing that matches as well.
test('the best match stands first: the very name, one it starts, one that holds it, a detail', () => {
  const all = [
    row('b', { detail: 'by the hut' }),
    row('the hut'),
    row('huts', { kind: 'command' }),
    row('hut keeper'),
    row('Hut'),
    row('barn', { key: 'hut_2' }),
    row('mill'),
  ];
  assert.deepEqual(ids(' HUT ', all), ['Hut', 'hut keeper', 'barn', 'huts', 'the hut', 'b']);
  assert.deepEqual(ids('hut', all, 2), ['Hut', 'hut keeper']);
});

// Breaks: a text.json line without its key, or found for its key alone; another file's words without their file; a key, a
// reference or a path taken for words; an index or a transcript searched; a line that is no JSON of its own throwing.
test('the words /find answers with are the player’s, not keys', () => {
  const hits = [
    ['text.json:2', '"room.hut.title": "A hut.",'],
    ['text.json:3', '"room.hut.door": "A door.",'],
    ['rooms/hut.json:2', '"name": "room.hut.title",'],
    ['rooms/hut.json:9', '"prose": "Say \\"hut\\" twice.",'],
    ['npcs/ann.json:4', '"behaviours": ["hut_keeper", "Hut, sweet hut"]'],
    ['npcs/ann.json:5', '"half a hut'],
    ['dialogues/ann.scene:3', 'Come into the hut.'],
    ['dialogues/ann.scene:1', 'npc: hut_keeper'],
    ['dialogues/ann.scene:5', 'sets: hut_seen'],
    ['dialogues/ann.scene:6', 'withy: My hut.'],
    ['npcs/ann.json:7', '"prose": "Huts",'],
    ['areas/INDEX.md:7', 'the hut <- rooms/hut'],
    ['text.json:1', '{'],
  ].map(([at, text]) => ({ at: at!, text: text! }));
  assert.deepEqual(lines(hits, 'hut'), [
    { words: 'A hut.', key: 'room.hut.title' },
    { words: 'Say "hut" twice.', file: 'rooms/hut.json' },
    { words: 'Hut, sweet hut', file: 'npcs/ann.json' },
    { words: 'Come into the hut.', file: 'dialogues/ann.scene' },
    { words: 'withy: My hut.', file: 'dialogues/ann.scene' },
    { words: 'Huts', file: 'npcs/ann.json' },
  ]);
});

// Breaks: a kind of thing a world holds, or New makes, that the Project panel has no group for, or two groups for.
test('every kind stands in one group: New’s, and the graph’s of the showcase', () => {
  const made = JSON.parse(readFileSync(new URL('../play/new.json', import.meta.url), 'utf8'));
  const dirs = GROUPS.flatMap(([, kinds]) => kinds.map((k) => k.dir));
  assert.equal(new Set(dirs).size, dirs.length);
  assert.deepEqual(made.filter((k: string) => !dirs.includes(k)), []); // prettier-ignore
  const nodes = new Set(KINDS.map((k) => k.node));
  const held = new Set(contentGraph(content as any).nodes.map((n) => n.kind));
  assert.ok(held.size > 15);
  assert.deepEqual([...held].filter((k) => !nodes.has(k)), []); // prettier-ignore
  assert.ok(COMMANDS.some((c) => c.id === 'new-npcs' && c.label === 'New person'));
});

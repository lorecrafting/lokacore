// The Build sheets' fields as an author uses them (loka-hcnlh.133, audit F4.1, F4.4, F4.5, F4.6): the
// expected orders are the audit's proposals, written out by hand here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx'); // the app's registration of the def:, npc: and room: sheets

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = async () => {
  for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r));
};
const every = (read('protocol/capability_registry.json') as { key: string; version: number }[]).map(
  (c) => [c.key, c.version],
);
const WREN = {
  capacity: 3,
  room: 'hut',
  room_line: { prose: '[Wren] waits.' },
  description: { prose: 'A small bird.' },
  keywords: ['wren'],
  name: { prose: 'Wren' },
}; // file order: a mechanic, its place, its words, its name last
const files = new Map<string, unknown>([
  ['cartridge.json', { requires: { capabilities: Object.fromEntries(every) } }], // every gate open
  ['npcs/wren.json', WREN],
  ['npcs/chick.json', { extends: 'wren', name: { prose: 'Chick' } }], // its description is Wren's
  ['rooms/hut.json', { exits: {}, description: { prose: 'A hut.' }, name: { prose: 'Hut' } }],
]);
const posts: { file: string; ops: unknown[] }[] = [];
let refuse = false; // the next writes answer 409: not written
/** The builder api: /story, each file's source and its kind's `/schema/<dir>`, as write.ts answers them. */
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return refuse ? [409, { bytes: '{}', sha256: 'T' }] : (posts.push(sent), [200, {}]);
  if (path === '/story')
    return [
      200,
      {
        map: [
          { ref: 'hut', key: 'hut', file: 'rooms/hut.json', area: null, title: 'Hut', exits: [] },
        ],
        graph: {
          nodes: [
            { kind: 'npc', ref: 's:npc/wren' },
            { kind: 'npc', ref: 's:npc/chick' },
          ],
          edges: [],
        },
        files: { 's:npc/wren': 'npcs/wren.json', 's:npc/chick': 'npcs/chick.json' },
      },
    ];
  if (path === '/templates' || path.startsWith('/users?')) return [200, []];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1] ?? '');
  return files.has(file)
    ? [200, { bytes: JSON.stringify(files.get(file)), sha256: 'S', kind: file.split('/')[0] }]
    : [404, null];
}
story(
  api,
  () => {},
  () => {},
  () => {},
);
await settle();

/** The root fields `body` draws, in order, by their blocks' keys (form.tsx `block`). */
const fields = (body: () => unknown, file: string) => {
  const head = `${file}:["`;
  const keys = nodes(body())
    .map((n) => String(n.key))
    .filter(
      (k) => k.startsWith(head) && k.endsWith('"]') && !k.slice(head.length, -2).includes('"'),
    );
  return [...new Set(keys)].map((k) => k.slice(head.length, -2));
};
const def = (file: string) => () => sheets.def.body(file);
const input = (file: string, label: string) =>
  nodes(sheets.def.body(file)).find(
    (n) => n.props?.accessibilityLabel === label && n.props.onBlur,
  ) as { props: Record<string, any> };
const captions = (file: string) =>
  nodes(sheets.def.body(file))
    .filter((n) => n.type === 'Text' || n.type?.displayName === 'Text' || n.props?.style?.color)
    .map(words);

// Breaks (audit F4.4): the Fields sheet listing a person's fields in its file's order, its name and
// description under its mechanics; or its top-level `name` captioned by the schema's word.
test("a person's Fields sheet lists name, description, words, place, then mechanics; name reads Name", async () => {
  def('npcs/wren.json')();
  await settle();
  assert.deepEqual(fields(def('npcs/wren.json'), 'npcs/wren.json'), [
    'name',
    'description',
    'room_line',
    'keywords',
    'room',
    'capacity',
  ]);
  assert.ok(captions('npcs/wren.json').includes('Name'));
  assert.ok(!captions('npcs/wren.json').includes('name'));
});

// Breaks (audit F4.1): the Room and Person sheets opening on a summary, their name and description
// only behind Fields; or a person extending another shown an empty description it inherits.
test('the Room and Person sheets show Name and Description first, written as the Fields sheet writes them', async () => {
  for (let i = 0; i < 2; i++) {
    // the first draw reads the sheet's file, the second its fields' file and schema
    sheets.room.body('hut');
    sheets.npc.body('wren');
    sheets.npc.body('chick');
    await settle();
  }
  assert.deepEqual(
    fields(() => sheets.room.body('hut'), 'rooms/hut.json'),
    ['name', 'description'],
  );
  const person = nodes(sheets.npc.body('wren'));
  assert.deepEqual(
    fields(() => sheets.npc.body('wren'), 'npcs/wren.json'),
    ['name', 'description'],
  );
  const at = (k: string) => person.findIndex((n) => String(n.key).startsWith(k));
  assert.ok(at('npcs/wren.json:["name"]') < at('summary'), 'above the summary');
  const name = person.find((n) => n.props?.accessibilityLabel === 'name' && n.props.onBlur);
  name.props.onChangeText('Jenny Wren');
  name.props.onBlur();
  await settle();
  assert.deepEqual(posts.at(-1), {
    file: 'npcs/wren.json',
    was: 'S',
    ops: [{ path: ['name'], value: { prose: 'Jenny Wren' } }],
  });
  assert.deepEqual(
    fields(() => sheets.npc.body('chick'), 'npcs/chick.json'),
    ['name'],
  );
});

// Breaks (audit F4.5): a written field showing nothing, so the author cannot tell a blur wrote it; or
// Saved staying past its 2 s, or shown for a write the server refused.
test('a typed field written says Saved in its caption for 2 s; a refused one does not', async () => {
  const file = 'rooms/hut.json';
  def(file)();
  await settle();
  const saved = () => nodes(sheets.def.body(file)).filter((n) => words(n) === 'Saved').length;
  refuse = true;
  let f = input(file, 'description');
  f.props.onChangeText('A cold hut.');
  f.props.onBlur();
  await settle();
  assert.equal(saved(), 0, 'refused: no Saved');
  refuse = false;
  f = input(file, 'description');
  f.props.onChangeText('A warm hut.');
  f.props.onBlur();
  await settle();
  assert.equal(saved(), 1, 'written: Saved once, in its caption');
  const now = Date.now;
  Date.now = () => now() + 2001;
  try {
    assert.equal(saved(), 0, 'gone after 2 s');
  } finally {
    Date.now = now;
  }
});

// Breaks (audit F4.6): focusing a number field leaving its old value under the cursor, so typing 12
// into `3` writes 312; or a draft brought back by a reload selected, so the next key replaces it.
test('a number field selects its whole value on focus; a word field and a kept draft do not', async () => {
  const file = 'npcs/wren.json';
  def(file)();
  await settle();
  assert.equal(input(file, 'capacity').props.selectTextOnFocus, true);
  assert.equal(input(file, 'name').props.selectTextOnFocus, false);
  input(file, 'capacity').props.onChangeText('12');
  assert.equal(input(file, 'capacity').props.selectTextOnFocus, false, 'a kept draft');
});

// The Build sheets' fields as an author uses them (loka-hcnlh.133, audit F4.1, F4.4, F4.5, F4.6): the
// expected orders are the audit's proposals, written out by hand here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { field } = await import('./build/form.tsx');
const { opened } = await import('./build/formwrite.ts');
const { pageOf } = await import('./build/thing.tsx');
const { known } = await import('./build/known.ts');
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
  ['cartridge.json', { requires: { capabilities: Object.fromEntries(every) }, title: 'Tale' }], // every gate open
  ['npcs/wren.json', WREN],
  [
    'npcs/chick.json',
    {
      capacity: 2,
      resource_starts: { zeta: 1, name: 2 },
      extends: 'wren',
      name: { prose: 'Chick' },
    },
  ], // its description is Wren's; a map keyed `name`
  ['rooms/hut.json', { exits: {}, name: { prose: 'Hut' }, description: { prose: 'A hut by a [well](old_well).' } }], // prettier-ignore
  ['npcs/hob.json', { room: 'hut', name: 'npc.hob.short', description: 'npc.hob.look' }], // text keys
  ['text.json', { 'npc.hob.short': 'Hob' }], // his look's words are missing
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
            { kind: 'npc', ref: 's:npc/hob' },
          ],
          edges: [],
        },
        files: {
          's:npc/wren': 'npcs/wren.json',
          's:npc/chick': 'npcs/chick.json',
          's:npc/hob': 'npcs/hob.json',
        },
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
    ? [200, { bytes: JSON.stringify(files.get(file)), sha256: 'S', kind: file.split(/[/.]/)[0] }]
    : [404, null];
}
let redraws = 0; // the Book's redraws: a Saved goes only when one comes after its 2 s
const reread = () =>
  story(
    api,
    () => void redraws++,
    () => {},
    () => {},
  );
reread();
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
/** The file's sheet drawn, the rows of `at` open. */
const open = (file: string, ...at: string[]) => {
  for (const k of at) opened.add(`${file}:["${k}"]`);
  def(file)();
};
const input = (file: string, label: string) =>
  nodes(sheets.def.body(file)).find(
    (n) => n.props?.accessibilityLabel === label && n.props.onBlur,
  ) as { props: Record<string, any> };
const captions = (file: string) =>
  nodes(sheets.def.body(file))
    .filter((n) => n.type === 'Text' || n.type?.displayName === 'Text' || n.props?.style?.color)
    .map(words);

// Breaks (audit F4.4): the All settings sheet listing a person's fields in its file's order, its name and
// description under its mechanics; or its top-level `name` captioned by the schema's word.
test("a person's All settings sheet lists name, description, words, place, then mechanics; name reads Name", async () => {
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
  assert.ok(captions('npcs/wren.json').some((c) => c.startsWith('Name: ')));
  assert.ok(!captions('npcs/wren.json').includes('name'));
});

// Breaks (audit F4.4): a field no mechanic offers (`extends`) listed among or after the mechanics;
// an author-keyed map's key `name` moved first like a definition's name; the cartridge's root `title`
// not first, or captioned `title` rather than Name.
test('the rest come before the mechanics; a map keeps its keys in order; a root title is Name', async () => {
  const file = 'npcs/chick.json';
  (await import('./build/settings.tsx')).show('Name');
  opened.add(`${file}:["resource_starts"]`);
  def(file)();
  def('cartridge.json')();
  await settle();
  assert.deepEqual(fields(def(file), file), ['name', 'extends', 'capacity', 'resource_starts']);
  const head = `${file}:["resource_starts","`;
  const keys = nodes(def(file)())
    .map((n) => String(n.key))
    .filter((k) => k.startsWith(head) && k.endsWith('"]') && !k.startsWith(`${head}+`)); // not its new key's box
  assert.deepEqual([...new Set(keys)], [`${head}zeta"]`, `${head}name"]`]);
  assert.equal(fields(def('cartridge.json'), 'cartridge.json')[0], 'title');
  assert.ok(captions('cartridge.json').includes('Name'));
  assert.ok(!captions('cartridge.json').includes('title'));
});

// Breaks (audit F4.1): a room's page and a person's page opening on a summary or its parts, their name and description
// only behind All settings; a room with no name or words yet not offered them to write; one extending another
// drawn with a pencil and no words; or a person extending another
// shown an empty description it inherits; or a name's long words cut at the edge of a one-line box.
test('the Room and Person sheets show Name and Description first, written as the All settings sheet writes them', async () => {
  for (let i = 0; i < 2; i++) {
    // the first draw reads the sheet's file, the second its fields' file and schema
    sheets.room.body('hut');
    sheets.npc.body('wren');
    sheets.npc.body('chick');
    await settle();
  }
  const hut = () => nodes(sheets.room.body('hut'));
  const button = (name: string) => hut().find((n) => n.props?.accessibilityRole === 'button' && [words(n), n.props.accessibilityLabel].includes(name)); // prettier-ignore
  assert.deepEqual(fields(hut, 'rooms/hut.json'), [], 'read, until its pencil is pressed');
  assert.ok(hut().map(words).includes('A hut by a well.'), 'as the player reads them');
  button('Edit the words').props.onPress({ stopPropagation() {} });
  assert.deepEqual(fields(hut, 'rooms/hut.json'), ['name', 'description']);
  opened.clear();
  const { name: _, ...unnamed } = files.get('rooms/hut.json') as Record<string, unknown>;
  files.set('rooms/hut.json', unnamed);
  (reread(), await settle(), hut(), await settle());
  assert.deepEqual(fields(hut, 'rooms/hut.json'), ['name', 'description'], 'no name: one to write');
  const as = async (doc: object) => {
    files.set('rooms/hut.json', doc);
    (reread(), await settle(), hut(), await settle());
    return [
      fields(hut, 'rooms/hut.json').length,
      hut().map(words).includes('A cot like the rest.'),
    ];
  };
  const { give } = await import('./build/given.ts');
  const game = { text: (k: string) => (k === 'cot.words' ? 'A cot like the rest.' : undefined) };
  give({ canon: () => ({ rooms: { hut: { description: 'cot.words' } } }), game } as never);
  assert.deepEqual(await as({ exits: {}, extends: 'cot' }), [0, true], 'its parent’s words, read');
  assert.deepEqual(await as({ ...unnamed, name: { prose: 'Hut' }, description: { prose: '~' } }), [
    2,
    false,
  ]);
  give(undefined as never);
  opened.add('tray npcs/wren.json:["words"] said'); // its pencil pressed
  assert.deepEqual(
    fields(() => sheets.npc.body('wren'), 'npcs/wren.json'),
    ['name', 'description'],
  );
  const name = nodes(sheets.npc.body('wren')).find(
    (n) => n.props?.accessibilityLabel === 'Name' && n.props.onBlur,
  );
  assert.ok(
    name.props.multiline && name.props.blurOnSubmit,
    'long words are cut at the box’s edge',
  );
  name.props.onChangeText('Jenny Wren');
  name.props.onBlur();
  await settle();
  assert.deepEqual(posts.at(-1), {
    file: 'npcs/wren.json',
    was: 'S',
    ops: [{ path: ['name'], value: { prose: 'Jenny Wren' } }],
  });
  const about = nodes(sheets.npc.body('wren')).find(
    (n) => n.props?.accessibilityLabel === 'Description' && n.props.onBlur,
  );
  assert.ok(
    about.props.multiline && !about.props.blurOnSubmit,
    'a one-line box joins its paragraphs',
  );
  about.props.onChangeText('She hops.\n\nShe sings.\n');
  about.props.onBlur();
  await settle();
  assert.deepEqual(posts.at(-1)!.ops, [
    { path: ['description'], value: { prose: 'She hops.\n\nShe sings.' } }, // its paragraphs stand
  ]);
  opened.add('tray npcs/chick.json:["words"] said');
  assert.deepEqual(
    fields(() => sheets.npc.body('chick'), 'npcs/chick.json'),
    ['name'],
  );
});

// Breaks: a name kept in text.json shown as its key; its new words written over the key in his own file, or
// their Undo named by the key; or a box kept when its words change elsewhere, so it shows the old ones.
test('a text key shows its words, written where they stand; new words bring a new box', async () => {
  const box = (label: string) =>
    nodes(sheets.npc.body('hob')).find(
      (n) => n.props?.accessibilityLabel === label && n.props.onBlur,
    )!;
  for (let i = 0; i < 2; i++) (sheets.npc.body('hob'), await settle());
  assert.equal(box('Description').props.placeholder, 'Unwritten: Description', 'none yet');
  box('Description').props.onChangeText('He wipes the bar.');
  box('Description').props.onBlur();
  await settle();
  const ops = [{ path: ['npc.hob.look'], value: 'He wipes the bar.' }];
  assert.deepEqual(posts.at(-1), { file: 'text.json', was: 'S', ops });
  const was = box('Name');
  assert.equal(was.props.defaultValue, 'Hob');
  was.props.onChangeText('Old Hob');
  was.props.onBlur();
  await settle();
  assert.deepEqual(posts.at(-1), {
    file: 'text.json',
    was: 'S',
    ops: [{ path: ['npc.hob.short'], value: 'Old Hob' }],
  });
  files.set('text.json', { 'npc.hob.short': 'Old Hob' });
  reread();
  await settle();
  sheets.npc.body('hob');
  await settle();
  assert.equal(box('Name').props.defaultValue, 'Old Hob');
  assert.notEqual(box('Name').key, was.key);
});

// Breaks: words refused for a name lost, or All settings showing the key they stand under as if it were the name; the box
// being typed in replaced when the words come back changed; or the page's copy of it taking the cursor too.
test("a text key's words keep their own draft; the box with the cursor stays, and alone has it", async () => {
  const name = (tree: unknown) =>
    nodes(tree).find((n) => n.props?.accessibilityLabel === 'Name' && n.props.onBlur)!;
  opened.add('tray npcs/hob.json:["words"] said');
  const page = () => name(sheets.npc.body('hob'));
  page();
  await settle();
  refuse = true;
  page().props.onChangeText('Hobb');
  page().props.onBlur();
  await settle();
  refuse = false;
  assert.equal(page().props.defaultValue, 'Hobb', 'kept for another try');
  open('npcs/hob.json', 'name');
  await settle();
  // All settings shows the words too, never their key, and the same draft of them (loka-hcnlh.184.44)
  assert.equal(input('npcs/hob.json', 'Name').props.defaultValue, 'Hobb');
  page().props.onFocus();
  const was = page().key;
  files.set('text.json', { 'npc.hob.short': 'Hob again' });
  reread();
  await settle();
  page();
  await settle();
  assert.equal(page().key, was);
  const here = name(pageOf('npc', 'hob')); // open in the room as well
  assert.deepEqual([page().props.autoFocus, here.props.autoFocus], [true, false]);
  page().props.onBlur();
});

// Breaks: with text.json unreadable a key drawn as a field, so words typed there are written over it.
test('a text key whose words cannot be read is no field', () => {
  const at = { file: 'npcs/hob.json', was: 'S', defs, seen: [], words: () => undefined };
  const drawn = nodes(field(at, ['name'], { $ref: '#/$defs/TextKey' }, 'npc.hob.short'));
  assert.deepEqual(drawn.map(words), ['npc.hob.short']);
  assert.ok(!drawn.some((n) => n.props.onBlur));
});

// Breaks (audit F4.5): a written field showing nothing, so the author cannot tell a blur wrote it; or
// Saved staying past its 2 s (no redraw scheduled for then), or shown for a write the server refused.
test('a typed field written says Saved in its caption for 2 s; a refused one does not', async (t) => {
  const file = 'rooms/hut.json';
  open(file, 'description');
  await settle();
  const saved = () =>
    nodes(sheets.def.body(file)).filter((n) => n.type === 'Text' && words(n) === 'Saved').length;
  refuse = true;
  let f = input(file, 'Description');
  f.props.onChangeText('A cold hut.');
  f.props.onBlur();
  await settle();
  assert.equal(saved(), 0, 'refused: no Saved');
  refuse = false;
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  t.after(() => mock.timers.reset());
  f = input(file, 'Description');
  f.props.onChangeText('A warm hut.');
  f.props.onBlur();
  for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); // the write's answer
  assert.equal(saved(), 1, 'written: Saved once, in its caption');
  const before = redraws;
  mock.timers.tick(1999);
  assert.equal([redraws - before, saved()].join(), '0,1', 'still Saved, no redraw yet');
  mock.timers.tick(1);
  assert.equal([redraws - before, saved()].join(), '1,0', 'at 2 s: one redraw, Saved gone');
});

// Breaks (audit F4.6): focusing a number field leaving its old value under the cursor, so typing 12
// into `3` writes 312; or a draft brought back by a reload selected, so the next key replaces it.
test('a number field selects its whole value on focus; a word field and a kept draft do not', async () => {
  const file = 'npcs/wren.json';
  open(file, 'name', 'capacity');
  await settle();
  assert.equal(input(file, 'Most items they hold').props.selectTextOnFocus, true);
  assert.equal(input(file, 'Name').props.selectTextOnFocus, false);
  input(file, 'Most items they hold').props.onChangeText('12');
  assert.equal(input(file, 'Most items they hold').props.selectTextOnFocus, false, 'a kept draft');
});

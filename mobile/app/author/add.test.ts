// The strip's Add list (author/build/add.tsx; audit F2.3, F7.1, F8.1, F10.1): which row sends which
// write over the builder's api and opens which sheet. Each row reuses a path roomedit.test.ts,
// contents.test and talk.test pin; this pins only that Add reaches them for the right room and person.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { known } = await import('./build/known.ts');
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
const { addWith } = await import('./build/add.tsx');
const { id, opened } = await import('./build/formwrite.ts');
await import('./build/thing.tsx');

const room = (key: string, exits: { dir: string; to: string }[]) => ({
  ref: key,
  key,
  file: `rooms/${key}.json`,
  area: 'yard',
  title: key,
  exits,
});
const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
const settle = () => new Promise((r) => setTimeout(r));
const posts: [string, any][] = [];
const opens: string[] = [];
let mores = 0;
let hen: object = {};
const GOLD = { gold: { gain: 0, start: 3 } }; // a pool a shop can be paid in
let pools: object | undefined = GOLD; // resources.json's
let stack: string[] = [];
let called: Record<string, string> = {}; // /story's `names`
async function api(path: string, sent?: { kind?: string; name?: string }): Promise<[number, any]> {
  if (sent) {
    posts.push([path, sent]);
    return path === '/new'
      ? [200, { files: [`${sent.kind}/${sent.name}.json`] }]
      : [200, { id: 1 }];
  }
  if (path === '/story')
    return [
      200,
      {
        map: [
          room('hall', [{ dir: 'north', to: 'loft' }]),
          room('loft', [{ dir: 'south', to: 'hall' }]),
        ],
        graph: { nodes: [{ kind: 'npc', ref: 's:npc/hen' }], edges: [] },
        files: { 's:npc/hen': 'npcs/hen.json' },
        names: called,
      },
    ];
  if (path === '/templates' || path.startsWith('/users?')) return [200, []];
  if (path === '/schema/npcs') return [200, { $defs: defs, $ref: '#/$defs/source.npcs' }];
  if (path.includes('resources.json'))
    return pools
      ? [200, { bytes: JSON.stringify({ resources: pools }), sha256: 'R', kind: 'resources' }]
      : [404, null];
  return /(npcs|items|dialogues)\/|cartridge/.test(decodeURIComponent(path))
    ? [200, { bytes: JSON.stringify(hen), sha256: 'S', kind: 'npcs' }]
    : [404, null];
}
const reread = () =>
  story(
    api,
    () => {},
    () => {},
    (id) => opens.push(id),
  );
reread();
await settle();
known.sheets = () => stack;
addWith(() => void mores++);

const button = (sheet: unknown, label: string) =>
  nodes(sheet).find((n) => n.props?.accessibilityRole === 'button' && words(n).startsWith(label)); // a row's words run on into its about line
/** Presses `label` in the Add list, the Book in room `here` and `top` on the sheet stack. */
async function press(label: string, here?: string, top: string[] = []) {
  ((known.here = () => here), (stack = top), (posts.length = 0), (opens.length = 0));
  button(sheets.add.body(), label)!.props.onPress();
  for (let i = 0; i < 3; i++) await settle();
}

// Breaks: Add's Person here or Item here making the thing in another room or of the other kind, a
// room row growing from no room, or the rows pressable when the Book shows no room.
test("Add's room rows make a person or item in the Book's room, and grey out with no room", async () => {
  await press('Person here', 'loft');
  assert.deepEqual(posts[0], ['/new', { kind: 'npcs', name: 'npc_1', area: 'yard' }]);
  assert.deepEqual(posts[1][1].ops, [{ path: ['room'], value: 'loft' }]);
  assert.deepEqual(opens, ['npc:npc_1']);
  await press('Item here', 'hall');
  assert.equal(posts[0][1].kind, 'items');
  ((known.here = () => undefined), (stack = []));
  for (const label of ['Person here', 'Item here', '＋'])
    assert.equal(
      button(sheets.add.body(), label)?.props.disabled,
      true,
      `${label} pressable with no room`,
    );
  known.here = () => 'hall';
  assert.equal(button(sheets.add.body(), '＋')?.props.disabled, undefined, 'hall has no ＋');
});

// Breaks: Conversation or Shop for the wrong person (the oldest, not the newest on the stack), Shop
// not opening the person's All settings with Add… open, or either pressable with no person open
// (a Conversation from Contents' New would bind the world's first person as its speaker).
test('Conversation and Shop are for the newest person sheet; without one both grey out', async () => {
  const menu = id({ file: 'npcs/hen.json' } as never, ['+']);
  opened.delete(menu);
  await press('Shop', 'hall', ['npc:cat', 'room:hall', 'npc:hen', 'def:x']);
  assert.ok(opened.has(menu), 'the Add… menu is shut');
  assert.deepEqual(opens, ['def:npcs/hen.json']);
  await press('Conversation', 'hall', ['npc:cat', 'npc:hen']);
  assert.deepEqual(posts[1][1].ops[0], { path: ['npc'], value: 'hen' });
  assert.deepEqual(opens, ['talking:hen']);
  for (stack of [[], ['room:hall', 'def:x']])
    for (const label of ['Conversation', 'Shop'])
      assert.equal(
        button(sheets.add.body(), label)?.props.disabled,
        true,
        `${label} with ${stack}`,
      );
});

// Breaks (final use F45): Conversation and Shop saying a person's key, which the author never typed, where they have a name.
test('Conversation and Shop say the person by name', async (t) => {
  t.after(() => (called = {}));
  called = { 's:npc/hen': 'Old Maren' };
  reread();
  await settle();
  [known.here, stack] = [() => 'hall', ['npc:hen']];
  const said = (label: string) => words(button(sheets.add.body(), label));
  assert.match(said('Conversation'), /spoken by Old Maren$/);
  assert.match(said('Shop'), /sold by Old Maren$/);
});

// Breaks: Cutscene or Rule making another kind, or More… not reaching Build's Contents.
test('Cutscene and Rule make their kind; More… asks Build for Contents', async () => {
  await press('Cutscene', 'hall');
  assert.equal(posts[0][1].kind, 'cutscene');
  await press('Rule', 'hall');
  assert.equal(posts[0][1].kind, 'reactions');
  await press('More…', 'hall');
  assert.equal(mores, 1);
});

// Breaks (audit F8.1): Shop missing from what a person's page adds; making a second shop over the one there; making
// one on a person whose parent may hold it (that one opens at Add…); or opening All settings, not their page.
test("Shop on a person's page makes one, or opens the one there; one that extends opens at Add…", async () => {
  const at = (path: string[]) => id({ file: 'npcs/hen.json' } as never, path);
  const press = async (doc: object) => {
    hen = doc;
    reread();
    for (let i = 0; i < 3; i++) (sheets.npc.body('hen'), await settle());
    [opened.delete(at(['+'])), (opens.length = 0), (posts.length = 0)];
    opened.add('npcs/hen.json adds');
    // the narrow word ends its row: anywhere else its 44 px box leaves a wide gap before the next
    const row = nodes(sheets.npc.body('hen')).filter((n) => n.props?.accessibilityRole === 'button').map(words); // prettier-ignore
    assert.ok(row.indexOf('Add rule') > 0 && row.indexOf('Shop') > row.indexOf('Add rule'), `${row}`); // prettier-ignore
    button(sheets.npc.body('hen'), 'Shop')!.props.onPress();
    for (let i = 0; i < 20; i++) await settle();
    return [opens.join(), opened.has(at(['+'])), posts.length > 0];
  };
  assert.deepEqual(await press({ shop: {} }), ['npc:hen', false, false]);
  assert.deepEqual(await press({ extends: 'bird' }), ['def:npcs/hen.json', true, false]);
  assert.deepEqual(await press({}), ['npc:hen', false, true]);
});

// Breaks (final use F40): a shop made in a world with no money calling it `resource_1`, the only name a pool ever has; the
// box that asks opened without the cursor, so what is typed next goes nowhere.
test('Shop in a world with no money asks what it is called, then makes it by that name', async (t) => {
  t.after(() => (pools = GOLD));
  [pools, hen, posts.length] = [undefined, {}, 0];
  reread();
  const settled = async () => {
    for (let i = 0; i < 20; i++) (sheets.npc.body('hen'), await settle());
  };
  await settled();
  opened.add('npcs/hen.json adds');
  const shop = () => button(sheets.npc.body('hen'), 'Shop')!.props.onPress();
  (shop(), await settled());
  assert.deepEqual(posts, []);
  const box = () =>
    nodes(sheets.npc.body('hen')).find((n) => n.props?.accessibilityLabel === 'money name');
  assert.equal(box().props.autoFocus, true);
  box().props.onChangeText('Gold Crowns');
  (shop(), await settled());
  assert.deepEqual(
    posts.find(([route]) => route === '/new'),
    ['/new', { kind: 'resources', name: 'gold_crowns' }],
  );
});

// Breaks (final review F13): a person or item added from a room's open page landing in the room the player stands in.
test("with another room's page open, Add names that room and makes things there", async () => {
  await press('Person in loft', 'hall', ['add', 'room:loft']);
  assert.deepEqual(posts[1][1].ops, [{ path: ['room'], value: 'loft' }]);
  await press('Person here', 'hall', ['add', 'room:hall']);
  assert.deepEqual(posts[1][1].ops, [{ path: ['room'], value: 'hall' }]);
});

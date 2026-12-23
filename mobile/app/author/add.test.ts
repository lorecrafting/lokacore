// The strip's Add list (author/build/add.tsx; audit F2.3, F7.1, F8.1, F10.1): which row sends which
// write over the builder's api and opens which sheet. Each row reuses a path roomedit.test.ts,
// contents.test and talk.test pin; this pins only that Add reaches them for the right room and person.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { known } = await import('./build/known.ts');
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
const { addWith } = await import('./build/add.tsx');
const { aim, id, opened } = await import('./build/formwrite.ts');
await import('./build/thing.tsx');

const room = (key: string, exits: { dir: string; to: string }[]) => ({
  ref: key,
  key,
  file: `rooms/${key}.json`,
  area: 'yard',
  title: key,
  exits,
});
const settle = () => new Promise((r) => setTimeout(r));
const posts: [string, any][] = [];
const opens: string[] = [];
let mores = 0;
let hen: object = {};
let refuse = false; // every write a 422
let stack: string[] | undefined;
async function api(path: string, sent?: { kind?: string; name?: string }): Promise<[number, any]> {
  if (sent) {
    posts.push([path, sent]);
    if (refuse) return [422, 'no'];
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
      },
    ];
  if (path === '/templates' || path.startsWith('/users?')) return [200, []];
  return /(npcs|items|dialogues)\/|cartridge/.test(decodeURIComponent(path))
    ? [200, { bytes: JSON.stringify(hen), sha256: 'S' }]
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
addWith({ stack: () => stack, more: () => void mores++ });

const button = (sheet: unknown, label: string) =>
  nodes(sheet).find((n) => n.props?.accessibilityRole === 'button' && words(n).startsWith(label)); // a row's words run on into its about line
/** Presses `label` in the Add list, the Book in room `here` and `top` on the sheet stack. */
async function press(label: string, here?: string, top?: string[]) {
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
  ((known.here = () => undefined), (stack = undefined));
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
// not opening the person's Fields with Add… open, or either pressable with no person open
// (a Conversation from Contents' New would bind the world's first person as its speaker).
test('Conversation and Shop are for the newest person sheet; without one both grey out', async () => {
  const menu = id({ file: 'npcs/hen.json' } as never, ['+']);
  opened.delete(menu);
  await press('Shop', 'hall', ['npc:cat', 'room:hall', 'npc:hen', 'def:x']);
  assert.ok(opened.has(menu), 'the Add… menu is shut');
  assert.deepEqual(opens, ['def:npcs/hen.json']);
  await press('Conversation', 'hall', ['npc:cat', 'npc:hen']);
  assert.deepEqual(posts[1][1].ops[0], { path: ['npc'], value: 'hen' });
  assert.deepEqual(opens, ['npc:hen']);
  for (stack of [undefined, ['room:hall', 'def:x']])
    for (const label of ['Conversation', 'Shop'])
      assert.equal(
        button(sheets.add.body(), label)?.props.disabled,
        true,
        `${label} with ${stack}`,
      );
});

// Breaks: Cutscene or Rule making another kind, or More… not reaching Build's Contents.
test('Cutscene and Rule make their kind; More… asks Build for Contents', async () => {
  await press('Cutscene', 'hall');
  assert.equal(posts[0][1].kind, 'cutscene');
  await press('Rule (when X happens, do Y)', 'hall');
  assert.equal(posts[0][1].kind, 'reactions');
  await press('More…', 'hall');
  assert.equal(mores, 1);
});

// Breaks (audit F8.1): a person's page's Add shop missing; making a second shop over the one there; making
// one on a person whose parent may hold it (that one opens at Add…); not opening the sheet at the shop;
// or a refused one still due its scroll, so a later shop jumps there.
test("Add shop on a person's page makes one, or opens the one there; one that extends opens at Add…", async () => {
  const at = (path: string[]) => id({ file: 'npcs/hen.json' } as never, path);
  const press = async (doc: object) => {
    hen = doc;
    reread();
    for (let i = 0; i < 3; i++) (sheets.npc.body('hen'), await settle());
    [opened.delete(at(['+'])), opened.delete(at(['shop'])), (opens.length = 0), (posts.length = 0)];
    button(sheets.npc.body('hen'), '＋ Add shop')!.props.onPress();
    for (let i = 0; i < 20; i++) await settle();
    assert.deepEqual(opens, ['def:npcs/hen.json']);
    return [opened.has(at(['+'])), opened.has(at(['shop'])), posts.length > 0];
  };
  assert.deepEqual(await press({ shop: {} }), [false, true, false]);
  assert.deepEqual(await press({ extends: 'bird' }), [true, false, false]);
  assert.deepEqual(await press({}), [false, true, true]);
  assert.equal(aim.due, true);
  refuse = true;
  await press({});
  assert.equal(aim.due, false);
});

// A union branch switch in the generic sheet (author/build/rules.tsx, generic.ts `picked`) on an
// item's location, against the compiled world's nodes (loka-hcnlh.118, walk 2 N5).
// mutate-covers: author/build/rules.tsx
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { story } = await import('./build/room.tsx');
const { holding } = await import('./build/formwrite.ts');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx'); // the app's registration of the def: sheet

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r));
const every = (read('protocol/capability_registry.json') as { key: string; version: number }[]).map(
  (c) => [c.key, c.version],
);
const files = new Map<string, unknown>([
  ['cartridge.json', { requires: { capabilities: Object.fromEntries(every) } }],
]);
let graph: { ref: string; kind: string }[] = [];
const posts: { ops: { path: unknown[]; value?: unknown }[] }[] = [];
/** The builder api: each file's source, its kind's `/schema/<dir>`, and each /change kept. */
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (posts.push(sent), [200, { id: posts.length }]);
  if (path === '/story') return [200, { map: [], graph: { nodes: graph }, files: {} }];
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

let n = 0;
/** Item `location` opened in a world of `graph`'s nodes; the press on its branch `j`; what it sent. */
async function switched(world: typeof graph, location: object, j: number, area?: string) {
  graph = world;
  story(
    api,
    () => {},
    () => {},
    () => {},
  );
  await settle();
  const [file, item] = area ? [`areas/${area}.json`, `u${n++}`] : [`items/u${n++}.json`, ''];
  const doc = { name: 'x', location };
  files.set(file, item ? { items: { [item]: doc } } : doc);
  for (let i = 0; i < 3; i++) (sheets.def.body(file), await settle());
  const shown = () => nodes(sheets.def.body(file));
  for (const at of item ? [['items'], ['items', item]] : []) {
    const fold = shown().find((x) => String(x.key) === `fold ${file}:${JSON.stringify(at)}`);
    (fold.props.onPress(), await settle()); // a bundle's sections draw folded
  }
  const row = shown().find((x) => String(x.key) === `fold ${file}:["location"]`);
  if (row) (row.props.onPress(), await settle());
  const b = shown().find((x) => x.props?.onPress && String(x.key) === `branch ${j}`);
  posts.splice(0);
  (b.props.onPress(), await settle());
  return { sent: posts.flatMap((p) => p.ops), shown };
}

const ROOM = 0; // ItemLocation's branches: room, npc, item, template
const NPC = 1;
const ITEM = 2;
const world = [
  { ref: 'r1', kind: 'room' },
  { ref: 'n1', kind: 'npc' },
];

// Break (N5): room -> npc writes a bare {in: npc} the compiler refuses (npc required), and back the
// same for room; or the first key is taken from another kind's nodes.
test("a location switch seeds the new branch's holder with the world's first room or npc", async () => {
  const toRoom = await switched(world, { in: 'npc', npc: 'n1' }, ROOM);
  assert.deepEqual(toRoom.sent, [{ path: ['location'], value: { in: 'room', room: 'r1' } }]);
  const toNpc = await switched(world, { in: 'room', room: 'r1' }, NPC);
  assert.deepEqual(toNpc.sent, [{ path: ['location'], value: { in: 'npc', npc: 'n1' } }]);
});

// Break: the item branch seeds the first item even when it is the item being edited (an item in itself).
test('an item branch switch seeds the first other item, never the file itself', async () => {
  const self = { ref: `u${n}`, kind: 'item' };
  const s = await switched(
    [...world, self, { ref: 'i2', kind: 'item' }],
    { in: 'room', room: 'r1' },
    ITEM,
  );
  assert.deepEqual(s.sent, [{ path: ['location'], value: { in: 'item', item: 'i2' } }]);
});

// Break (loka-hcnlh.123): in an area bundle the item's own key is taken as the file's name (`a`), so
// the switch seeds the item itself as its holder.
test('in an area bundle, an item branch switch seeds the first other item, never the item itself', async () => {
  const self = { ref: `u${n}`, kind: 'item' };
  const s = await switched(
    [...world, self, { ref: 'i2', kind: 'item' }],
    { in: 'room', room: 'r1' },
    ITEM,
    'a',
  );
  const value = { in: 'item', item: 'i2' };
  assert.deepEqual(s.sent, [{ path: ['items', self.ref, 'location'], value }]);
});

// Break (N5): with no npc to seed, the required npc field hides behind Add… ('npc (required)').
test('a switch to npc in a world with no npc writes nothing yet and draws the npc field open', async () => {
  const s = await switched([world[0]], { in: 'room', room: 'r1' }, NPC);
  const file = `items/u${n - 1}.json`;
  assert.deepEqual(s.sent, []); // the compiler refuses a location of no one
  assert.deepEqual(
    holding.map((h) => h.ops),
    [[{ path: ['location'], value: { in: 'npc' } }]],
  );
  const keys = s.shown().map((x) => String(x.key));
  assert.ok(keys.includes(`${file}:["location","npc"]`), 'the npc field is drawn');
  assert.ok(!keys.some((k) => k.startsWith('add npc ')), 'npc is not an Add… entry');
  holding.length = 0;
});

// Break (F5.4, loka-hcnlh.131): the location picks read the engine's tags (`room`, `npc`, `item`).
test("an item's location picks are in words", async () => {
  const s = await switched(world, { in: 'room', room: 'r1' }, ROOM);
  const picks = s.shown().filter((x) => String(x.key).startsWith('branch '));
  const label = (x: any) => x.props.children.props.children; // act's one Text
  const tags = ['room', 'npc', 'item', 'template'];
  assert.equal(picks.length, tags.length, 'one pick per location');
  const raw = picks.map(label).filter((l: string) => tags.includes(l.toLowerCase()));
  assert.deepEqual(raw, [], 'no pick reads an engine tag');
});

// Break (loka-hcnlh.57): the picked branch's tag (`in: room`) drawn again as a field under its picker.
test("a location's picked tag is not drawn again under its picker", async () => {
  const s = await switched(world, { in: 'room', room: 'r1' }, ROOM);
  const keys = s.shown().map((x) => String(x.key));
  const at = (k: string) => `items/u${n - 1}.json:["location","${k}"]`;
  assert.ok(keys.includes(at('room')), 'the branch’s own field is drawn');
  assert.ok(!keys.includes(at('in')), 'its tag is not');
});

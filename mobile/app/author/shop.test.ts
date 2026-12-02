// An NPC's shop write in the generic sheet (author/build/generic.tsx `pair`, seed.ts `funded`):
// the start of the resource it is paid in rides along (loka-hcnlh.127).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { story } = await import('./build/room.tsx');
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
  ['resources.json', { resources: { coin: { minimum: 0, maximum: 9, start: 3, gain: 0 } } }],
]);
const posts: { ops: { path: unknown[]; value?: unknown }[] }[] = [];
/** The builder api: each file's source, its kind's `/schema/<dir>`, and each /change kept. */
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (posts.push(sent), [200, { id: posts.length }]);
  if (path === '/story') return [200, { map: [], graph: { nodes: [] }, files: {} }];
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
story(
  api,
  () => {},
  () => {},
  () => {},
);
await settle();

let n = 0;
/** NPC `doc` opened, its `path` removed (the shop unfolded first): the ops of that one write. */
async function removed(doc: object, path: unknown[]) {
  const file = `npcs/s${n++}.json`;
  files.set(file, doc);
  for (let i = 0; i < 3; i++) (sheets.def.body(file), await settle());
  const all = () => {
    const top = nodes(sheets.def.body(file));
    const shop = top.find((x) => x.key === `${file}:["shop"]`)?.props.children;
    return [...top, ...(shop ? nodes(shop) : [])];
  };
  const press = async (key: string) => (
    all()
      .find((x) => String(x.key) === key)
      .props.onPress(),
    await settle()
  );
  if (path.length > 1) await press(`fold ${file}:["shop"]`);
  posts.splice(0);
  await press(`remove ${file}:${JSON.stringify(path)}`);
  return posts.flatMap((p) => p.ops);
}

const shop = { resource: 'coin', offers: [{ item: 'x', buy: 1, sell: 1 }], buy_discount: {} };
const cut = (path: unknown[]) => ({ path, delete: true });
const D = ['shop', 'buy_discount']; // Shop's one optional field

// Break: a shop write sent without its resource's start (funded() not applied), a delete of the start
// turned back into a write of it, or an extending NPC's inherited start overridden (pair's guard).
test("a shop write brings its resource's start; a delete of the start or an extending NPC's does not", async () => {
  const start = { path: ['resource_starts'], value: { coin: 3 } };
  assert.deepEqual(await removed({ shop }, D), [cut(D), start]);
  const kept = { shop, resource_starts: { coin: 7 } };
  assert.deepEqual(await removed(kept, ['resource_starts']), [cut(['resource_starts'])]);
  assert.deepEqual(await removed({ extends: 'x', shop }, D), [cut(D)]);
});

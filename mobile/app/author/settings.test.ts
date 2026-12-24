// The world's settings in parts (settings.tsx) and the plain names of its kinds (worldcaptions.ts), slice 19.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} } });
await import('./build/Build.tsx'); // the app's registration of the def: sheet
const { ownCaption } = await import('./build/captions.ts');
const { aimAt, opened } = await import('./build/formwrite.ts');
const { known } = await import('./build/known.ts');
const { story } = await import('./build/room.tsx');
const { NAMES, partOf, show } = await import('./build/settings.tsx');
const { sheets } = await import('./build/sheet.tsx');
const { worldRows } = await import('./build/worldtab.tsx');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r, 2));

type Node = Record<string, any>;
// what a field holds that has a page or a sentence of its own, or is one typed value
const WHOLE = ['DefinitionRef', 'Policy', 'TextKey', 'partial.Policy'];
/** Every field of schema node `s`, by its path; a map's under `k`, a list's under 0. */
function fields(s: Node, path: (string | number)[] = []): (string | number)[][] {
  const ref = s.$ref?.split('/').at(-1);
  if (WHOLE.includes(ref) || path.length > 9) return [];
  if (ref) return fields(defs[ref], path);
  const at = (k: string | number, v: Node) => [[...path, k], ...fields(v, [...path, k])];
  return [
    ...Object.entries((s.properties ?? {}) as Node).flatMap(([k, v]) => at(k, v)),
    ...(typeof s.additionalProperties === 'object' ? fields(s.additionalProperties, [...path, 'k']) : []), // prettier-ignore
    ...(s.items ? fields(s.items, [...path, 0]) : []),
    ...['oneOf', 'anyOf', 'allOf', 'then', 'else'].flatMap((k) =>
      [s[k] ?? []].flat().flatMap((v: Node) => fields(v, path)),
    ),
  ];
}
// Breaks: a field an engine change adds, or one missed here, shown under its schema name.
const KINDS = ['cartridge', 'resources', 'attributes', 'liquids', 'bleeds', 'transports', 'structures']; // prettier-ignore
for (const kind of KINDS)
  test(`every field of ${kind} has a plain name`, () => {
    const all = fields(defs[`source.${kind}`]);
    assert.ok(all.length > 0);
    const engine = ['abstract', 'extends', 'with', 'key', 'cartridge_id', 'cartridge_version', 'kind', 'prose']; // prettier-ignore
    const bare = all.filter(
      (p) => !engine.includes(String(p.at(-1))) && !ownCaption(kind, p, undefined),
    );
    assert.deepEqual(bare.map((p) => p.join('.')), []); // prettier-ignore
  });

// Breaks: an answer that has them follow or walk a patrol naming its quest `Settles a quest`, as an answer's own field is.
test('an answer that leads names who, the quest and what happens', () => {
  for (const lead of ['escort', 'patrol'])
    assert.deepEqual(
      ['npc', 'quest', 'transition'].map((f) =>
        ownCaption('dialogues', ['choices', 'go', lead, f]),
      ),
      ['Who', 'For quest', 'What it does'],
    );
  assert.equal(ownCaption('dialogues', ['choices', 'go', 'quest']), undefined);
});

let cart: Node;
let others: Node = {}; // the other root files there are
const posts: Node[] = [];
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (posts.push(...sent.ops), [200, { id: posts.length }]);
  if (path === '/story')
    return [200, { map: [], graph: { nodes: [], edges: [] }, files: {}, bundled: {} }];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1] ?? '');
  return file === 'cartridge.json'
    ? [200, { bytes: JSON.stringify(cart), sha256: JSON.stringify(cart), kind: 'cartridge' }]
    : others[file]
      ? [200, { bytes: JSON.stringify(others[file]), sha256: 'S', kind: file.split('.')[0] }]
      : [404, null];
}
/** The settings of `doc`, its sheet's buttons and blocks by key. */
async function page(doc: Node, more: Node = {}) {
  [cart, others] = [doc, more];
  known.api = api as typeof known.api;
  const no = () => {};
  story(api as never, no, no, no);
  await settle();
  sheets.def!.body('cartridge.json');
  await settle();
  const drawn = () => nodes(sheets.def!.body('cartridge.json'));
  const has = (path: string[]) =>
    drawn().some((n) => n?.key === `cartridge.json:${JSON.stringify(path)}`);
  const press = async (said: string) => {
    const at = drawn().find((n) => n?.props?.onPress && words(n) === said);
    assert.ok(at, said);
    at.props.onPress();
    await settle();
  };
  return { drawn, has, press };
}
const CART = {
  title: 'Mill',
  requires: { capabilities: { combat: 1, levelling: 1 } },
  world: { mount: { riding: 'rides' }, identity: { name: 'k' } },
};

// Breaks: a part drawn with another's fields or without its own, two open at once, a field named in none of them lost,
// or one of `world` shown twice as `World`.
test('each part shows its own fields, one part at a time', async () => {
  show('Levels');
  const s = await page(CART);
  const all = [['title'], ['requires'], ['world'], ['world', 'mount'], ['world', 'identity']];
  const seen = async (name: string) => (await s.press(name), all.filter(s.has));
  assert.deepEqual(await seen('Movement'), [['world', 'mount']]);
  assert.deepEqual(await seen('The game'), [['title'], ['requires'], ['world', 'identity']]);
  const at = s.drawn().filter((n) => n?.props?.accessibilityState?.selected);
  assert.deepEqual(at.map(words), ['The game']);
  opened.clear();
  assert.ok(s.has(['title']), 'the first, until one is picked');
  assert.equal(partOf(['a_new_field']), 'The game');
  const world = Object.keys(defs['source.cartridge'].properties.world.properties ?? defs.WorldSettings.properties); // prettier-ignore
  const rest = world.filter((k) => partOf(['world', k]) === 'The game');
  assert.deepEqual(rest.sort(), ['construction', 'identity'], 'a new one needs its part');
});

// Breaks: Stats without its way to the pools and attributes, or one to a file the world has not, which opens empty.
test('Stats leads to the pools and attributes there are', async () => {
  show('Stats');
  const links = async (more: Node) => {
    const s = await page(CART, more);
    (s.drawn(), await settle());
    return ['Pools', 'Attributes'].filter((l) => s.drawn().some((n) => n?.props?.onPress && words(n) === l)); // prettier-ignore
  };
  assert.deepEqual(await links({}), []);
  assert.deepEqual(await links({ 'resources.json': { resources: {} } }), ['Pools']);
});

// Breaks: a Checks row's field the file has not, so drawn in no box, holding its part against every press of another.
test('a part can be left for another while a missing field is pointed at', async () => {
  const s = await page(CART);
  aimAt('cartridge.json', ['world', 'death']);
  const tab = () => s.drawn().find((n) => n?.props?.accessibilityState?.selected);
  assert.equal(words(tab()), 'Combat and death');
  await s.press('Movement');
  assert.equal(words(tab()), 'Movement');
});

// Breaks: a Checks row's field in a part that stays shut, or the tab's name opening another.
test('a part opens for the field a Checks row points at, and from Project', async () => {
  const s = await page(CART);
  show('Levels');
  aimAt('cartridge.json', ['world', 'mount', 'riding']);
  assert.ok(s.has(['world', 'mount']));
  Object.assign((await import('./build/formwrite.ts')).aim, { key: '', due: false });
  const opens: string[] = [];
  const open = known.open;
  known.open = (id) => void opens.push(id);
  const tab = nodes(
    worldRows((f) => (f === 'cartridge.json' ? { doc: CART, was: '' } : undefined)),
  );
  tab.find((n) => n?.props?.onPress && words(n) === 'The game').props.onPress();
  known.open = open;
  assert.equal(sheets.def!.title('cartridge.json'), 'World settings');
  assert.deepEqual([opens, NAMES.filter((n) => opened.has(`settings ${n}`))], [['def:cartridge.json'], ['The game']]); // prettier-ignore
});

// Breaks: the first setting of `world` sent into a `world` that is not there, which the server refuses, or a later
// one written over all the others; or its last one removed leaving `world` empty.
test('the first setting makes `world`, the last takes it away', async () => {
  const writes = () =>
    posts.splice(0).map(({ path, value, delete: gone }) => [path, gone ?? value]);
  const { world: _, ...bare } = CART;
  show('Movement');
  let s = await page(bare);
  await s.press('Add…');
  const riding = s.drawn().find((n) => n?.key?.startsWith?.('add mount '));
  riding.props.onPress();
  await settle();
  const [[path, value]] = writes() as [[string[], Node]];
  assert.deepEqual([path, Object.keys(value)], [['world'], ['mount']]);
  s = await page(CART); // one more goes beside those there
  if (!s.drawn().some((n) => n?.key?.startsWith?.('add trails '))) await s.press('Add…');
  s.drawn().find((n) => n?.key?.startsWith?.('add trails ')).props.onPress(); // prettier-ignore
  await settle();
  assert.deepEqual(writes().map(([at]) => at), [['world', 'trails']]); // prettier-ignore
  const remove = 'remove cartridge.json:["world","mount"]';
  for (const [world, gone] of [
    [CART.world, ['world', 'mount']],
    [{ mount: CART.world.mount }, ['world']],
  ] as const) {
    s = await page({ ...CART, world });
    s.drawn().find((n) => n?.key === remove).props.onPress(); // prettier-ignore
    await settle();
    assert.deepEqual(writes(), [[gone, true]]);
  }
});

// A field's schema description in the generic sheet (form.tsx `about`, loka-hcnlh.84). The expected words are the schema's own, read here. Also
// Add…'s two groups (mechanic.tsx, audit F4.7).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader
import { space } from '../book/tokens.ts';

const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
const { opened: folds } = await import('./build/formwrite.ts');
await import('./build/Build.tsx'); // the app's registration of the def: sheet

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r));
const every = (read('protocol/capability_registry.json') as { key: string; version: number }[]).map(
  (c) => [c.key, c.version],
);
const files = new Map<string, unknown>([
  ['cartridge.json', { requires: { capabilities: Object.fromEntries(every) } }], // every gate open
]);
const posts: { file: string; ops: unknown[] }[] = []; // each /change
/** The builder api: each file's source and its kind's `/schema/<dir>`, as write.ts answers them. */
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (posts.push(sent), [200, { id: 1 }]);
  if (path === '/story') return [200, { map: [], graph: { nodes: [] }, files: {} }];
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

/** `doc` opened as `file`'s sheet; `press` the button whose key starts with `key`. */
async function opened(file: string, doc: unknown) {
  files.set(file, doc);
  sheets.def.body(file);
  await settle();
  await settle();
  const shown = () => nodes(sheets.def.body(file));
  const press = async (key: string) => {
    const b = shown().find((x) => x.props?.onPress && String(x.key).startsWith(key));
    assert.ok(b, `no button ${key}`);
    b.props.onPress({ stopPropagation() {} });
    await settle();
  };
  return { shown, press };
}
const at = (s: { shown: () => any[] }, key: string) =>
  s.shown().find((x) => x.props?.onPress && String(x.key).startsWith(key));
/** A button's hint as native reads it, and its web `aria-description` (set by its ref). */
function hint(b: any) {
  const set = new Map<string, string>();
  b.props.ref?.({ setAttribute: (k: string, v: string) => set.set(k, v) });
  return [b.props.accessibilityHint, set.get('aria-description')];
}

// Break (:44, :104): Add…'s Mechanics shows bare field names, so the author cannot tell what `edible` or
// `sanctuary` does; or it shows the definition's words (ItemEdible's) for the field's own beside its `$ref`; or its options show with the menu closed; or the hint is dropped (web: aria-description).
test("Add…'s Mechanics options show their field's description", async () => {
  for (const [file, f, def, name] of [
    ['items/lute.json', 'edible', 'source.ItemDefinition', 'Food'],
    ['rooms/top.json', 'sanctuary', 'source.RoomDefinition', 'No fighting'],
  ]) {
    const s = await opened(file, { name: 'x' });
    assert.equal(at(s, `mechanic ${f} `), undefined); // the menu opens closed
    await s.press(`add ${file}:["+"]`);
    const option = at(s, `mechanic ${f} `);
    const d = defs[def].properties[f].description;
    assert.equal(words(option), `${name}${d}`);
    assert.equal(option.props.accessibilityLabel, name); // the description is its hint, not its name
    assert.deepEqual(hint(option), [d, d]);
  }
});

// Break: a schema's own paragraph on a page that reads as sentences; or `The words for its name.` drawn again under every `Name`.
test('a page of sentences draws no schema description, nor the form one that only repeats its field', async () => {
  folds.add('tray reactions/hum.json:["often","","cooldown"] talk'); // its value pressed
  const s = await opened('reactions/hum.json', { on: { event: 'clock_hour' }, cooldown: 5 });
  const said = (list: any[]) => list.map(words).join('|');
  const more = defs['source.ReactionRule'].properties.cooldown.description;
  assert.ok(
    s.shown().some((x) => String(x.key).includes('"cooldown"')),
    'its field is not open',
  );
  assert.ok(more && !said(s.shown()).includes(more), said(s.shown()));
  const t = await opened('items/drum.json', { name: 'drum' });
  const same = defs['source.ItemDefinition'].properties.name.description;
  assert.ok(same && !said(t.shown()).includes(same), same);
});

// Break: a nested Add… menu (an object field's absent fields) shows bare names, or a field's own words
// beside its `$ref` (topic's, a DefinitionRef) give way to the definition's.
test("an Add… option shows its field's description", async () => {
  const s = await opened('items/bun.json', { readable: { label: 'l', text: 't' } });
  await s.press('fold items/bun.json:["readable"]');
  await s.press('add items/bun.json:["readable","+"]');
  const topic = at(s, 'add topic items/bun.json:["readable","+"]');
  assert.equal(words(topic), `Topic it teaches${defs.ItemReadable.properties.topic.description}`);
});

// Break (:70): a list item hides its description; the harp's one entry is a bare `{$ref: AmbientSet}`, so the
// words are the definition's.
test('a list item shows its description', async () => {
  const s = await opened('items/harp.json', { ambient: [{}] });
  await s.press('fold items/harp.json:["ambient"]');
  const item = s.shown().find((x) => x.key === 'items/harp.json:["ambient",0]');
  assert.ok(nodes(item).some((x) => words(x) === defs.AmbientSet.description));
});

// Break: a root Add… Settings or Mechanics option loses the sheet's sides (space.md) and runs to the edge (each
// file has its own menus: the first test left lute's open).
test('root Add… Settings and Mechanics options sit inside the sheet sides', async () => {
  const s = await opened('items/fig.json', { name: 'x' });
  await s.press('add items/fig.json:["+"]');
  const inset = (b: { key: string }) =>
    s.shown().some((x) => x.props?.style?.marginHorizontal === space.md && x.key === b.key);
  assert.ok(inset(at(s, 'add extends ')));
  assert.ok(inset(at(s, 'mechanic edible ')));
});

const keys = (s: { shown: () => any[] }) => s.shown().map((x) => String(x.key));
const shut = (s: { shown: () => any[] }, file: string) =>
  at(s, `add ${file}:["+"]`).props.accessibilityState.expanded === false;

// Breaks (audit F4.7): Add… losing a group or its heading, Mechanics drawn before Settings, a mechanic
// listed under Settings, or a nested Add… (no mechanics there) headed as if it had groups.
test('the root Add… draws Settings then Mechanics, each headed; a nested Add… has none', async () => {
  const s = await opened('items/oak.json', { name: 'x', edible: { label: 'l', narration: 'n' } });
  await s.press('add items/oak.json:["+"]');
  const menu = 'items/oak.json:["+"]';
  const k = keys(s);
  const order = ['Settings ', 'add extends ', 'Mechanics ', 'mechanic container '].map((x) =>
    k.indexOf(`${x}${menu}`),
  );
  assert.ok(
    order.every((i, j) => i > (order[j - 1] ?? -1)),
    `${order} in ${k}`,
  );
  for (const title of ['Settings', 'Mechanics']) {
    const h = s.shown().find((x) => x.key === `${title} ${menu}` && x.props.accessibilityRole);
    assert.deepEqual([h?.props.accessibilityRole, words(h)], ['header', title]); // inside side()'s inset
  }
  assert.ok(!k.some((x) => x.startsWith('add container ')), 'a mechanic under Settings');
  await s.press('fold items/oak.json:["edible"]');
  await s.press('add items/oak.json:["edible","+"]');
  const nested = keys(s).filter((x) => x.endsWith('items/oak.json:["edible","+"]'));
  assert.ok(
    nested.some((x) => x.startsWith('add resource ')),
    nested.join(),
  );
  assert.ok(!nested.some((x) => /^(Settings|Mechanics) /.test(x)), nested.join());
});

// Breaks: `abstract` listed as a mechanic (audit F4.7: it headed that list) or not offered at all; an
// abstract definition (a template) offered Mechanics.
test('abstract is a Settings pick; an abstract definition offers no Mechanics', async () => {
  const s = await opened('items/elm.json', { name: 'x' });
  await s.press('add items/elm.json:["+"]');
  assert.ok(at(s, 'add abstract ') && !at(s, 'mechanic abstract '), keys(s).join());
  const t = await opened('items/ash.json', { name: 'x', abstract: true });
  assert.ok(!keys(t).some((x) => /^(mechanic|Mechanics) /.test(x)), keys(t).join());
});

// Breaks (loka-hcnlh.168): an abstract definition offers no Add… (its schema branch declares only
// `abstract`), or a field it has (corpse.json's `location`, `container`) is not drawn or is drawn as
// required though a template is never validated (cartridge.md `abstract`), or its Add… cannot add a
// field its children inherit (`location`), or greys one or turns one on (a template is never checked).
test('an abstract definition draws its fields, none required, and Add… offers every field of its kind', async () => {
  const s = await opened('items/hazel.json', {
    abstract: true,
    location: { in: 'template' },
    container: true,
  });
  for (const f of ['location', 'container'])
    assert.ok(keys(s).includes(`fold items/hazel.json:["${f}"]`), f); // its row
  const t = await opened('items/rowan.json', { abstract: true, container: true });
  await t.press('add items/rowan.json:["+"]');
  const k = keys(t);
  for (const f of ['location', 'name', 'extends'])
    assert.ok(at(t, `add ${f} `), `${f}: ${k.join()}`);
  assert.ok(!k.some((x) => /^(mechanic|Mechanics) /.test(x)), k.join());
});

// Breaks: a pick leaving Add… open (audit F4.7), or the one list writing a field or a mechanic other
// than before: one /change of the schema's value (both `const: true`) at the field's own path.
test('a Settings pick and a Mechanics pick each write their field and close Add…', async () => {
  for (const [file, key, f] of [
    ['items/yew.json', 'add abstract ', 'abstract'],
    ['items/box.json', 'mechanic container ', 'container'],
  ]) {
    const s = await opened(file, { name: 'x' });
    await s.press(`add ${file}:["+"]`);
    posts.length = 0;
    await s.press(key);
    assert.deepEqual(
      posts.map((p) => [p.file, p.ops]),
      [[file, [{ path: [f], value: true }]]],
    );
    assert.ok(shut(s, file), `${key} left Add… open`);
  }
});

// Break (review): a refused mechanic, greyed with why, drops its description where the author decides
// whether to turn it on; or its name is not name then reason, or its hint is dropped.
test("a greyed Mechanics row shows its field's description", async () => {
  files.set('cartridge.json', { requires: { capabilities: {} }, world: {} }); // every gate shut
  story(
    api,
    () => {},
    () => {},
    () => {},
  ); // a new /story reads cartridge.json again
  (await settle(), await settle());
  const s = await opened('items/flute.json', { name: 'x' });
  await s.press('add items/flute.json:["+"]');
  const row = at(s, 'mechanic edible ');
  const d = defs['source.ItemDefinition'].properties.edible.description;
  assert.ok(nodes(row).some((x) => words(x) === d));
  assert.equal(row.props.accessibilityLabel, `Food, ${words(row).slice(4, -d.length)}`);
  assert.deepEqual(hint(row), [d, d]);
});

// Breaks (audit F4.7): a greyed mechanic's Turn on leaving Add… open after its write.
test('a Mechanics turn-on closes Add…', async () => {
  const s = await opened('items/pear.json', { name: 'x' }); // the gates above still shut
  await s.press('add items/pear.json:["+"]');
  posts.length = 0;
  await s.press('mechanic readable ');
  assert.ok(
    posts.some((p) => p.file === 'cartridge.json'),
    'no turn-on written',
  );
  assert.ok(shut(s, 'items/pear.json'));
});

// Breaks (F18 of loka-hcnlh.101): a lone `~` drawn as a word field's text, so typing on a phone
// keyboard (no select-all) writes `~Wren`.
test('a word field holding a lone ~ is empty, its placeholder naming it unwritten', async () => {
  const s = await opened('items/wren.json', { name: { prose: '~' } });
  await s.press('fold items/wren.json:["name"]');
  const f = s.shown().find((x) => x.props?.accessibilityLabel === 'Name' && x.props.onBlur);
  assert.deepEqual([f?.props.defaultValue, f?.props.placeholder], ['', 'Unwritten: Name']);
});

// Breaks (loka-hcnlh.102 F11): a required field's option unmarked, or an optional one marked.
test('Add… marks a required field', async () => {
  const s = await opened('npcs/variants.json', { shop: {} });
  const id = (...p: unknown[]) => `npcs/variants.json:${JSON.stringify(p)}`;
  await s.press(`fold ${id('shop')}`);
  await s.press(`add ${id('shop', '+')}`);
  const option = (k: string) =>
    words(s.shown().find((x) => x.key === `add ${k} ${id('shop', '+')}`));
  assert.ok(option('resource').startsWith('Currency (required)'));
  assert.ok(option('buy_discount').startsWith('Discount'));
  assert.ok(!option('buy_discount').includes('(required)'));
});

// Breaks (loka-mgcff.15 B5): a condition whose module the game lacks sent without it, which the compiler refuses, or
// refused in place, the author left to find the module.
test('a condition picked at the root of a rule turns on the module it needs, in the same press', async () => {
  const caps = Object.fromEntries(every.filter(([k]) => k !== 'light'));
  files.set('cartridge.json', { requires: { capabilities: caps } });
  (story(
    api,
    () => {},
    () => {},
    () => {},
  ),
    await settle());
  const s = await opened('barriers/gate.json', { opens_when: { op: 'all', of: [] } });
  await s.press('Edit what it is');
  const value = s
    .shown()
    .find((x) => x.props?.onPress && /opens_when"\] talk$/.test(String(x.key)));
  await s.press(String(value.key)); // the condition's box
  await s.press('say '); // Add condition: its picker
  posts.length = 0;
  await s.press('branch light_off');
  await settle();
  assert.deepEqual(
    posts.map((p) => [p.file, p.ops]),
    [
      ['cartridge.json', [{ path: ['requires', 'capabilities', 'light'], value: 1 }]],
      ['barriers/gate.json', [{ path: ['opens_when'], value: { op: 'light_off' } }]],
    ],
  );
});

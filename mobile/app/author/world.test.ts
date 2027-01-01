// size: allow 750, one mocked /story serves World settings, the root files and Turn on commerce's Add shop
// The world's settings' modules and files, and the World card's block (author/build/worldtab.tsx and world.tsx): a resource's
// new entry, a cartridge field picking a root file's key, and a capability's Turn on, after which Add… offers its field.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { addable, blocked } from '../../../kernel/ts/play/card.ts';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { known } = await import('./build/known.ts');
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} } }); // Build's Undo chip
const { hear } = await import('./build/Build.tsx'); // the app's registration of the def: and contents sheets
const { WORDS } = await import('./build/form.tsx');
const { adding } = await import('./build/contents.tsx');
const { gate, load } = await import('./build/generic.tsx');
const { give } = await import('./build/given.ts');
const { WORDS: WORLD, matches, refs } = await import('./build/world.tsx');
const { needs } = await import('./build/mechanic.tsx');
const { refused, run } = await import('./build/roomedit.tsx');
const { show } = await import('./build/settings.tsx');
const { openCard } = await import('./build/settingsrows.tsx');
const { WORDS: TURN } = await import('./build/worldtab.tsx');
const { found, seek } = await import('./build/search.tsx');
const { pick } = await import('./build/palette.tsx');
const { BUSY, drafts, opened: trays } = await import('./build/formwrite.ts');
const { keyOf } = await import('./build/saidline.tsx');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r));
const no = () => {};

const caps = Object.fromEntries(
  (read('protocol/capability_registry.json') as { key: string; version: number }[]).map((c) => [
    c.key,
    c.version,
  ]),
);
// the fixture lacks commerce, and dev, which Turn on never offers (the host's, loka-hcnlh.65)
const { commerce, dev, ...lacking } = caps;
const files = new Map<string, any>([
  [
    'cartridge.json',
    {
      requires: { capabilities: lacking },
      entry: 'r1',
      world: { movement: { cost: { resource: 'mv' } } },
    },
  ],
  ['facts.json', { facts: {} }],
  ['resources.json', { resources: { gold: {} } }],
]);
let storyNames: Record<string, string> = {};
let storyFiles: Record<string, string> = {}; // the /story's node files (the world files test names its own)
let storyBundled: Record<string, string> = {}; // the /story's area-bundled node files
let storyNodes = [{ ref: 'r1', kind: 'room' }]; // the last good compile's nodes
let storyEdges: { from: string; to: string; path: string }[] = []; // its edges: an item an NPC holds
let stale: Promise<void> | undefined; // when set, the next write waits here, then is refused as stale
const posts: { file: string; ops: { path: string[]; value?: unknown; delete?: true }[] }[] = [];
/** The builder api: a /change lands in `files` (as write.ts writes it), so the next /story rereads it. */
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) {
    posts.push(sent);
    if (sent.kind) return [200, { files: ['resources.json'] }]; // /new
    if (stale) return (await stale, (stale = undefined), [409, 'stale']);
    for (const { path: p, value } of sent.ops) {
      let o = files.get(sent.file);
      for (const k of p.slice(0, -1)) o = o[k] ??= {};
      o[p.at(-1)] = structuredClone(value);
    }
    return [200, { id: posts.length }];
  }
  if (path === '/story')
    return [
      200,
      {
        map: [],
        graph: { nodes: storyNodes, edges: storyEdges },
        files: { ...storyFiles },
        names: storyNames,
        bundled: storyBundled, // a fresh map per /story (load rereads on a new one); no root file
        diagnostics: {},
      },
    ];
  if (path === '/templates' || path.startsWith('/fights')) return [200, []];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1]);
  return files.has(file)
    ? [
        200,
        {
          bytes: JSON.stringify(files.get(file)),
          sha256: 'S',
          kind: /^areas\/\w+\/(\w+)/.exec(file)?.[1] ?? file.split(/[/.]/)[0],
        },
      ]
    : [404, null];
}
story(
  api,
  () => {},
  () => {},
  () => {},
);
await settle();

/** Sheet `id`'s nodes once its reads settle, and a press on the button whose key starts `key`. */
async function opened(id: string) {
  const [name, arg] = id.startsWith('def:') ? ['def', id.slice(4)] : [id, undefined];
  const shown = () => nodes((sheets as any)[name].body(arg));
  const drawn = async () => {
    for (let i = 0; i < 4; i++) (shown(), await settle()); // each read a file's sheet starts
  };
  await drawn();
  const find = (key: string) =>
    shown().find((x) => x.props?.accessibilityRole === 'button' && String(x.key).startsWith(key));
  const press = async (key: string) => (find(key).props.onPress(), await drawn());
  return { shown, find, press };
}
/** The world's settings, with what it leaves out to be turned on. */
const settings = () => (show('The game'), openCard(TURN.on), opened('def:cartridge.json'));
/** The cartridge sheet with world.movement.cost unfolded. */
async function cartridge() {
  show('Movement');
  const s = await opened('def:cartridge.json');
  for (const path of [['world', 'movement', 'cost']])
    if (
      s.find(`fold cartridge.json:${JSON.stringify(path)}`)?.props.accessibilityState?.expanded ===
      false
    )
      await s.press(`fold cartridge.json:${JSON.stringify(path)}`);
  return s;
}
const sent = () => posts.splice(0).flatMap((p) => p.ops.map((o) => [o.path.join('.'), o.value]));
/** Key `k` typed into sheet `s`'s new-entry field (its map unfolded at `fold` first), then Add. */
async function added(s: Awaited<ReturnType<typeof opened>>, fold: string, k: string) {
  const id = `${fold.slice(0, -1)},"+key"]`;
  const key = () =>
    nodes(s.shown().find((x) => x.key === id)?.props.children).find(
      (x) => x.props?.accessibilityLabel === WORDS.key,
    );
  if (!key()) await s.press(`fold ${fold}`);
  const typed = key();
  typed.props.onChangeText(k);
  await s.press(`entry ${id}`);
  return [typed.key, key().key]; // the Key box before Add and after
}

// break: a world with no resources.json draws a bare key box, which saves a pool nothing has
test('with no resources.json, a cartridge resource field refuses gold and offers New pool', async () => {
  const [kept, cart] = [files.get('resources.json'), structuredClone(files.get('cartridge.json'))];
  files.delete('resources.json'); // before any test reads it
  const s = await cartridge();
  sent();
  const input = s.shown().find((x) => x.props?.value === 'MV' && x.props.onBlur);
  input.props.onChangeText('gold');
  input.props.onBlur();
  await settle();
  assert.deepEqual(sent(), []);
  const make = () => s.shown().find((x) => x.props?.onPress && words(x) === 'New pool');
  // break (final use F40): New pool making a `resource_1`, whose key is the only name a player ever sees
  input.props.onChangeText('');
  (make().props.onPress(), await settle());
  assert.deepEqual(posts, []);
  assert.ok(s.shown().some((x) => /^Type the name first, in .+, then press/.test(words(x))));
  input.props.onChangeText('Gold Crowns');
  (make().props.onPress(), await settle());
  assert.deepEqual(posts[0], { kind: 'resources', name: 'gold_crowns' });
  assert.deepEqual(posts.splice(0)[1]!.ops[0]!.value, 'gold_crowns');
  files.set('resources.json', kept).set('cartridge.json', cart);
  input.props.onChangeText('mv');
  input.props.onBlur();
  known.files = { ...known.files }; // as a new /story does: both are read again
});

// break: a resource's new entry is the schema's least value, not the World card's (newEntry), or an
// entry's fields are an untyped map's free keys (Build draws no number inputs); the Key box is the
// same mounted input after Add, so it keeps the typed key (audit F4.10), or a new one on every draw
test('a resource New hp writes {}, focus the blank row; gold offers its typed fields, no free key', async () => {
  const s = await opened('def:resources.json');
  sent();
  const [typed, after] = await added(s, 'resources.json:["resources"]', 'hp');
  assert.notEqual(after, typed, 'the Key box kept hp after Add');
  const [kept, same] = await added(s, 'resources.json:["resources"]', 'gold'); // writes nothing
  assert.equal(same, kept, 'the Key box is a new input though no Add landed');
  await added(await opened('def:resources.json'), 'resources.json:["resources"]', 'focus');
  assert.deepEqual(sent(), [
    ['resources.hp', {}],
    ['resources.focus', { minimum: 0, maximum: 0, start: 0, gain: 0 }],
  ]);
  const t = await opened('def:resources.json');
  await t.press('fold resources.json:["resources","gold"]');
  const keys = t.shown().map((x) => String(x.key));
  assert.ok(keys.includes('add resources.json:["resources","gold","+"]')); // its typed fields, by Add…
  assert.ok(
    !keys.some((k) => k.startsWith('resources.json:["resources","gold"') && k.endsWith('"+key"]')),
  );
});

// Breaks: the name of a mechanic the world leaves out, or what a part sets, finds nothing; one it has is found as if it
// did not; or a press does not open it.
test('search finds a mechanic not turned on, or a part of World settings, and opens it there', async (t) => {
  const cart = structuredClone(files.get('cartridge.json'));
  t.after(() => ((storyFiles = {}), seek(''), files.set('cartridge.json', cart)));
  const { patrol: _p, escort: _e, ...on } = cart.requires.capabilities;
  files.set('cartridge.json', { ...cart, requires: { capabilities: on } });
  (story(api, no, no, no), await settle());
  await opened('def:cartridge.json'); // read
  const rows = (of: string) => (seek(of), found(() => true).map((i) => `${i.label} | ${i.detail}`));
  assert.ok(rows('patrols').includes('Patrols | Not turned on · World settings'));
  assert.ok(rows('escort').includes('Escorts | Not turned on · World settings'));
  assert.ok(!rows('quests').some((r) => r.includes('Not turned on')));
  const parts = { levelling: 'Levels', riding: 'Movement', 'hit chance': 'Combat and death' };
  for (const [of, part] of Object.entries(parts))
    assert.ok(rows(of).includes(`${part} | World settings`), of);
  const open = async (of: string, label: string) => {
    show('The game');
    seek(of);
    pick(found(() => true).find((i) => i.label === label)!);
    return (await opened('def:cartridge.json')).shown().map((x) => String(x.key));
  };
  assert.ok((await open('patrols', 'Patrols')).includes('on patrol'));
  assert.ok(!(await open('levelling', 'Levels')).includes('on patrol'));
  assert.ok((await open('balance', 'Balance')).includes('run'));
});

// break: Turn on writes elsewhere, or the cartridge is not read again, so shop stays greyed
test('Turn on commerce: one op at requires.capabilities.commerce, then npcs.shop is offered', async () => {
  files.set('npcs/n.json', {});
  const kept = files.get('resources.json');
  files.set('resources.json', { resources: { gold: { gain: 0, start: 0 } } }); // one conserved: Add shop seeds it
  storyFiles = { 't@1:npc/n': 'npcs/n.json' }; // n holds a basket: Add shop seeds its offer
  storyEdges = [{ from: 't@1:item/basket', to: 't@1:npc/n', path: '.location.npc' }];
  story(
    api,
    () => {},
    () => {},
    () => {},
  );
  await settle();
  const shop = async () => {
    const s = await opened('def:npcs/n.json');
    if (!s.find('mechanic shop ')) await s.press('add npcs/n.json:["+"]');
    return s.find('mechanic shop ').props.accessibilityState;
  };
  assert.ok('disabled' in (await shop()), 'greyed before');
  const c = await settings();
  const keys = (pre: string) =>
    c
      .shown()
      .filter((x) => String(x.key).startsWith(pre))
      .map((x) => String(x.key));
  assert.deepEqual(keys('on '), ['on commerce']); // only what the cartridge lacks
  sent();
  await c.press('on commerce');
  assert.deepEqual(sent(), [['requires.capabilities.commerce', commerce]]);
  assert.ok(!('disabled' in ((await shop()) ?? {})), 'offered after');
  await (await opened('def:npcs/n.json')).press('mechanic shop '); // generic.tsx passes resources to added
  assert.equal(posts.at(-1)?.ops[0].value.resource, 'gold');
  assert.equal(posts.at(-1)?.ops[0].value.offers[0].item, 'basket');
  ((storyFiles = {}), (storyEdges = []));
  (files.set('resources.json', kept), story(api, no, no, no), await settle()); // reread for the next test
});

// break: what is left out listed with nothing this world needs first, in a module's key, not at all, or with one no kernel
// rule runs yet; or a module turned on from it writes elsewhere
test('World settings offer commerce, which npcs.shop needs, then patrol, in words', async (t) => {
  const cart = structuredClone(files.get('cartridge.json'));
  t.after(() => ((storyFiles = {}), files.set('cartridge.json', cart)));
  assert.ok(caps.tide, 'a registry row no kernel rule runs yet: never offered (loka-hcnlh.188)');
  const { commerce: _c, patrol: _p, tide: _t, ...on } = cart.requires.capabilities;
  files.set('cartridge.json', { ...cart, requires: { capabilities: on } });
  storyFiles = { 't@1:npc/n': 'npcs/n.json' }; // patrol owns only quests.patrol (allowed.ts OWNERS); no quest here
  (story(api, no, no, no), await settle());
  const c = await settings();
  const keys = () =>
    c
      .shown()
      .filter((x) => String(x.key).startsWith('on '))
      .map((x) => String(x.key));
  assert.deepEqual(keys(), ['on commerce', 'on patrol']);
  const row = c.shown().find((x) => x.key === 'row leaves');
  assert.match(words(row), /^It leaves out shops and patrols\. Turn one on ?shops ?patrols$/);
  sent();
  await c.press('on patrol');
  assert.deepEqual(sent(), [['requires.capabilities.patrol', caps.patrol]]);
});

// break: a bundled member's kind (no file of its own) or a new file's UNDECLARED_CAPABILITY (the pushed compile's,
// which /story drops: no node of that file compiled) needs nothing, so its module stands among the rest;
// or another code's row naming a capability puts it first
test("World settings offer a bundled NPC's commerce and the patrol a new file's refusal names", async (t) => {
  const cart = structuredClone(files.get('cartridge.json'));
  t.after(() => {
    storyNodes = [{ ref: 'r1', kind: 'room' }];
    (hear({ text: {}, said: [] }), story(api, no, no, no)); // hear's story has no api here
    files.set('cartridge.json', cart);
  });
  const { commerce: _c, patrol: _p, liquid: _l, ...on } = cart.requires.capabilities;
  files.set('cartridge.json', { ...cart, requires: { capabilities: on } });
  storyNodes = [{ ref: 't@1:npc/b', kind: 'npc' }]; // in areas/a.json: storyFiles names none
  // the row `mix loka.compile --json` writes (explain.ex entries) for a quests/q.json no compile has kept
  const row = {
    severity: 'error',
    code: 'UNDECLARED_CAPABILITY',
    path: 'quests/q.patrol',
    rel: 'quests/q.json',
  };
  hear({
    text: {},
    said: [],
    diagnostics: [
      { ...row, words: 'This needs…', capability: 'patrol' },
      { ...row, code: 'UNKNOWN_FIELD', words: 'Not a field…', capability: 'liquid' },
    ],
  });
  (story(api, no, no, no), await settle());
  const c = await settings();
  const keys = c.shown().filter((x) => String(x.key).startsWith('on '));
  assert.deepEqual(
    keys.map((x) => String(x.key)),
    ['on commerce', 'on patrol', 'on liquid'],
  ); // liquid, needed by none, last
});

// break: a resource field offers no keys, offers a room's, or takes a key no resources.json entry has
test('a cartridge resource field picks hp, ma, mv and resources.json keys', async () => {
  files.get('resources.json').resources.focus ??= {}; // its own, so it runs alone
  const s = await cartridge();
  const at = (path: string[]) =>
    s.shown().find((x) => x.key === `picks cartridge.json:${JSON.stringify(path)}`);
  const picks = nodes(at(['world', 'movement', 'cost', 'resource'])?.props.children).filter(
    (x) => x.props?.onPress,
  );
  assert.deepEqual(picks.map(words), ['focus', 'gold', 'HP', 'MA', 'MV', 'New pool']); // by name
  sent();
  const input = s.shown().find((x) => x.props?.value === 'MV' && x.props.onBlur);
  input.props.onChangeText('nope');
  input.props.onBlur();
  await settle();
  assert.deepEqual(sent(), []);
  assert.ok(
    s.shown().some((x) => words(x) === 'No pool is called “nope”.'),
    'the refusal shown',
  );
  input.props.onChangeText('mv'); // the next test finds no typed word held
  input.props.onBlur();
});

// break: a world file's sheet writes the wrong path or value (a number as text, opens_when not the least Policy)
test('a world file’s sheet writes cap 3, fare 5 and opens_when (a Mechanics row)', async (t) => {
  const was = known.open;
  t.after(() => ((storyFiles = {}), (known.open = was))); // the next /story names none again, even on a failure
  files
    .set('populations/p.json', { cap: 1 })
    .set('transports/t.json', { fare: 0 })
    .set('barriers/b.json', { keywords: ['gate'], name: 'x', initial: 'locked' });
  storyFiles = {
    'x@1/population/p': 'populations/p.json',
    'x@1/transport/t': 'transports/t.json',
    'x@1/barrier/b': 'barriers/b.json',
    'x@1/npc/n': 'npcs/n.json',
  };
  story(api, no, no, no);
  await settle();
  sent();
  const type = async (file: string, k: string, was: string, t: string) => {
    trays.add(keyOf(file, ['is', '', k])); // the value in its sentence, pressed
    const s = await opened(`def:${file}`);
    const input = s.shown().find((x) => x.props?.defaultValue === was && x.props.onBlur);
    input.props.onChangeText(t);
    input.props.onBlur();
    await settle();
  };
  await type('populations/p.json', 'cap', '1', '3');
  await type('transports/t.json', 'fare', '0', '5');
  const b = await opened('def:barriers/b.json');
  await b.press('add'); // the page's Add to it
  await b.press('mechanic opens_when ');
  assert.deepEqual(sent(), [
    ['cap', 3], // PopulationPlan.cap: an integer, not the words '3'
    ['fare', 5],
    ['opens_when', { op: 'all', items: [] }], // the least Policy (anyOf's first: all of nothing)
  ]);
});

// break: a resource refused (picked) while resources.json is unread, against the spec's free text
// (book-ui.md World block); not picked once read, the pools dropped, an empty field unpicked, or a
// room taken for a root kind
test('a resource reference is typed while resources.json is unread, then picked with the pools; a room picks its nodes', () => {
  const s = { as: 'claimed', claim: 'DefinitionRef' } as Parameters<ReturnType<typeof refs>>[3];
  const picks = (kind: string, doc?: unknown) =>
    (
      refs((f) => (f === 'resources.json' ? doc : undefined))(
        { file: 'statuses/a.json' },
        [kind],
        undefined,
        s,
      ) as { key?: string; props: { children: object } }[] | undefined
    )
      ?.filter((e) => e?.key?.startsWith('picks'))
      .flatMap((e) => nodes(e.props.children))
      .filter((c) => c.props?.onPress && c.key !== 'make')
      .map((c) => c.key);
  assert.equal(picks('resource'), undefined);
  assert.deepEqual(picks('resource', { resources: { gold: {} } }), ['gold', 'hp', 'ma', 'mv']);
  assert.deepEqual(picks('room'), ['r1']);
});

// break: a group out of order (prefix before the equal key), case not ignored, the cap not six, N off by
// the cap, or a name not matched
test('matches: the equal key, then those starting with the text, then those containing it; six, then how many more', () => {
  const keys = ['xa', 'a2', 'A', 'ba', 'a1', 'ca', 'da', 'ea', 'b'];
  assert.deepEqual(matches(keys, 'a'), { shown: ['A', 'a2', 'a1', 'xa', 'ba', 'ca'], more: 2 });
  assert.deepEqual(matches(keys, ''), { shown: keys.slice(0, 6), more: 3 }); // an emptied field matches every key
  assert.deepEqual(matches(keys, 'b'), { shown: ['b', 'ba'], more: 0 });
  const name = (k: string) => ({ xa: 'Bell', ca: 'Abbot' })[k] ?? k; // a key's tier is its key's or its name's best
  assert.deepEqual(matches(['ca', 'b', 'xa'], 'b', name), { shown: ['b', 'xa', 'ca'], more: 0 });
});

/** Story nodes `n` (with files and bundles) read again; the sheet of `file`, its field `label`. */
async function compiled(n: typeof storyNodes, file: string, label: string) {
  if (label === 'entry') trays.add('tray cartridge.json:["Beginning","","entry"] talk');
  storyNodes = n;
  story(
    api,
    () => {},
    () => {},
    () => {},
  );
  await settle();
  trays.add(keyOf(file, ['is', '', label])); // a spawn's, under its sentences
  const s = await opened(`def:${file}`);
  // each as its caption says, never its key
  const name =
    { entry: 'Room the player starts in', corpse: 'What each leaves behind', npc: 'Who' }[label] ??
    label;
  const input = () => s.shown().find((x) => x.props?.accessibilityLabel === name && x.props.onBlur);
  const typed = async (t: string, blur = true) => {
    input().props.onChangeText(t);
    if (blur) input().props.onBlur();
    await settle();
  };
  const picks = (path: string[]) =>
    nodes(s.shown().find((x) => x.key === `picks ${file}:${JSON.stringify(path)}`)?.props.children)
      .filter((x) => x.props?.onPress && x.key !== 'make') // its New … is adds.test.ts's
      .map(words);
  const said = () =>
    s
      .shown()
      .filter(
        (x) => typeof x.props?.children === 'string' && /^No .* is called/.test(x.props.children),
      )
      .map((x) => [x.props.children, x.props['aria-live']]);
  return { s, input, typed, picks, said };
}

// break: the Book offers another area's item or one its area bundles (not in the reachable list),
// a non-key leaves the field or refuses at the sheet's top, or a field with no keys of its kind writes one that names nothing
test('a population corpse picks the reachable keys; nope stays at the field, with items or none', async (t) => {
  t.after(
    () => ((storyFiles = {}), (storyBundled = {}), (storyNodes = [{ ref: 'r1', kind: 'room' }])),
  );
  const file = 'areas/a/populations/p.json';
  files.set(file, { cap: 1, corpse: 'i_a', item: 'i_a' });
  storyFiles = { i_a: 'areas/a/items/i.json', i_b: 'areas/b/items/i.json', i_top: 'items/x.json' };
  storyBundled = { i_in_b: 'areas/b.json' };
  const n = ['r1', 'i_a', 'i_b', 'i_in_b', 'i_top'].map((ref) => ({
    ref,
    kind: ref[0] === 'r' ? 'room' : 'item',
  }));
  const f = await compiled(n, file, 'corpse');
  // the list for these files: reachable() in kernel/ts/play/world_card.ts, which world.tsx calls too
  assert.deepEqual(f.picks(['corpse']), ['i a', 'i top']);
  sent();
  await f.typed('nope');
  assert.deepEqual(sent(), []);
  assert.deepEqual(f.said(), [['No item is called “nope”.', 'polite']]);
  assert.equal(refused(), '');
  await f.typed('i_top');
  assert.deepEqual(sent(), [['corpse', 'i_top']]);
  const free = await compiled([{ ref: 'r1', kind: 'room' }], file, 'corpse');
  await free.typed('anything');
  assert.deepEqual([sent(), free.said()], [[], [['No item is called “anything”.', 'polite']]]);
});

// break: a press on another field's match drops this field's blur write
test('a click on another field’s match keeps what was typed here', async (t) => {
  t.after(() => ((storyFiles = {}), (storyNodes = [{ ref: 'r1', kind: 'room' }])));
  const file = 'areas/a.json';
  files.set(file, { populations: { p: { cap: 1, npc: 'n_a', item: 'i_a' } } });
  storyFiles = {
    n_a: 'areas/a/npcs/a.json',
    n_b: 'npcs/b.json',
    i_a: 'areas/a/items/i.json',
    i_top: 'items/x.json',
  };
  trays.add(`${file}:["populations"]`).add(`${file}:["populations","p"]`);
  const n = Object.keys(storyFiles).map((ref) => ({ ref, kind: ref[0] === 'n' ? 'npc' : 'item' }));
  const f = await compiled(n, file, 'npc');
  sent();
  f.input().props.onChangeText('n_b');
  const other = f.s.shown().find((x) => x.key === `picks ${file}:["populations","p","item"]`);
  other.props.onPointerDown();
  f.input().props.onBlur();
  await settle();
  nodes(other.props.children)
    .find((x) => words(x) === 'i top')
    .props.onPress();
  await settle();
  assert.deepEqual(sent(), [
    ['populations.p.npc', 'n_b'],
    ['populations.p.item', 'i_top'],
  ]);
});

// break: focus leaves the field unscrolled, the first six by name or +N more
// missing before a keystroke or +0 more shows, the held key is not marked, the typed key is sent before the pressed one
// in a click's or a tap's event order, a non-key leaves the field, the refusal is read per keystroke
// (also after a refused leave) or at the sheet's top, +N more is off, or the typed text stays after a press on the held key
/** A press on field `g`'s match `k`, its events in `steps` order; any polite line after each step. */
async function picked(g: Awaited<ReturnType<typeof compiled>>, k: string, steps: string) {
  const row = g.s.shown().find((x) => String(x.key).startsWith('picks '));
  const press = g.s.find(k);
  const on: Record<string, () => void> = {
    down: () => row.props.onPointerDown(),
    in: () => press.props.onPressIn(),
    out: () => press.props.onPressOut?.(),
    blur: () => g.input().props.onBlur(),
    press: () => press.props.onPress(),
  };
  const told: string[] = [];
  for (const step of steps.split(' '))
    (on[step](), told.push(...g.said().flatMap(([w, l]) => (l ? [w] : []))));
  await settle();
  return told;
}
const CLICK = 'down blur in out press'; // a browser click: the blur on mousedown, RN-web's press-in 50 ms later
const TAP = 'down in out blur press'; // a touch tap: pointerup and touchend before the compat mousedown's blur

test('a cartridge entry with 11 rooms: room_1 then a press on room_12 writes only room_12; zz refuses at the field', async (t) => {
  const cart = structuredClone(files.get('cartridge.json'));
  t.after(() => ((storyNodes = [{ ref: 'r1', kind: 'room' }]), files.set('cartridge.json', cart)));
  const rooms = ['r1', ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 12].map((i) => `room_${i}`)];
  const g = await compiled(
    rooms.map((ref) => ({ ref, kind: 'room' })),
    'cartridge.json',
    'entry',
  );
  const shown = () => g.picks(['entry']);
  const more = () =>
    g.s.shown().filter((x) => /^Type a name to find \d+ more\.$/.test(words(x))).length;
  const first = ['r1', 'room 1', 'room 12', 'room 2', 'room 3', 'room 4']; // the first six by name
  assert.deepEqual([shown(), more()], [first, 1]); // before a keystroke
  const scrolled: unknown[] = [];
  g.input().props.onFocus({ target: { scrollIntoView: (o: unknown) => scrolled.push(o) } });
  assert.deepEqual(scrolled, [{ block: 'start' }], 'focus brings the field to the top');
  sent();
  await g.typed('room_1', false);
  assert.deepEqual([shown(), more()], [['room 1', 'room 12'], 0]);
  await picked(g, 'room_12', CLICK); // the typed key is not sent before the press's
  assert.deepEqual(sent(), [['entry', 'room_12']]);
  assert.deepEqual(shown(), first); // written: the untouched list again
  await g.typed('zz', false);
  assert.deepEqual(g.said(), [['No room is called “zz”.', undefined]]); // shown while typing, not read
  assert.deepEqual(shown(), []);
  g.input().props.onBlur();
  await settle();
  assert.deepEqual(sent(), []);
  assert.deepEqual(g.said(), [['No room is called “zz”.', 'polite']]); // read once it leaves the field
  assert.equal(refused(), '');
  await g.typed('zzz', false);
  assert.deepEqual(g.said(), [['No room is called “zzz”.', undefined]]); // typing again: shown, not read per keystroke
  await g.typed('room_1', false);
  const held = (k: string) => g.s.find(k).props.accessibilityState?.selected;
  assert.deepEqual([held('room_1'), held('room_12')], [false, true]);
  await picked(g, 'room_12', TAP); // the key it already holds: the typed room_1 is not sent either
  assert.deepEqual([sent(), g.input().props.value], [[], 'room 12']);
  await g.typed('', false);
  g.input().props.onBlur(); // emptied, then left: the key shows again, nothing told or sent
  await settle();
  assert.deepEqual([sent(), g.input().props.value, g.said()], [[], 'room 12', []]);
  await g.typed('room', false);
  assert.deepEqual(shown(), ['room 1', 'room 12', 'room 2', 'room 3', 'room 4', 'room 5']);
  assert.ok(g.s.shown().some((x) => words(x) === WORLD.more(4)));
  await g.typed('room_3');
  assert.deepEqual(sent(), [['entry', 'room_3']]);
});

// break: a field of exactly six keys hides any of them, a click on one after zz reads the
// refusal as the blur comes first, or one match past six shows no +1 more
test('a cartridge entry with 6 rooms offers all six; with 7, r shows six and +1 more', async (t) => {
  t.after(() => (storyNodes = [{ ref: 'r1', kind: 'room' }]));
  const rooms = (n: number) =>
    ['r1', ...Array.from({ length: n - 1 }, (_, i) => `room_${i + 1}`)].map((ref) => ({
      ref,
      kind: 'room',
    }));
  const six = await compiled(rooms(6), 'cartridge.json', 'entry');
  assert.equal(six.picks(['entry']).length, 6);
  sent();
  await six.typed('zz', false);
  assert.deepEqual(
    await picked(six, 'room_1', CLICK),
    [],
    'zz is not read as the press takes the focus',
  );
  assert.deepEqual(sent(), [['entry', 'room_1']]);
  const seven = await compiled(rooms(7), 'cartridge.json', 'entry');
  await seven.typed('r', false);
  assert.equal(seven.picks(['entry']).length, 6);
  assert.ok(seven.s.shown().some((x) => words(x) === WORLD.more(1)));
});

// Breaks (audit 2026-12-25, finding 6): a room picked by its name only on a press, a typed name refused as no key; the box or a
// pick showing the key; or two of one name not told apart.
test('a room is typed, shown and picked by its name', async (t) => {
  const cart = structuredClone(files.get('cartridge.json'));
  t.after(() => ((storyNames = {}), (storyNodes = [{ ref: 'r1', kind: 'room' }]), files.set('cartridge.json', cart))); // prettier-ignore
  (drafts.clear(), (storyNames = { room_1: 'Barn', room_2: 'The Mill', room_3: 'Barn' })); // the last test left letters typed
  const rooms = ['r1', 'room_1', 'room_2', 'room_3'].map((ref) => ({ ref, kind: 'room' }));
  const g = await compiled(rooms, 'cartridge.json', 'entry');
  assert.deepEqual(g.picks(['entry']), ['Barn (1 of 2)', 'Barn (2 of 2)', 'r1', 'The Mill']);
  sent();
  g.input().props.onFocus({ target: { scrollIntoView() {} } }); // the last test ended on a press
  await g.typed('the mill');
  for (let i = 0; i < 4; i++) (g.input(), await settle()); // the file read again
  assert.deepEqual([sent(), g.input().props.value], [[['entry', 'room_2']], 'The Mill']);
  await g.typed('Barn');
  assert.deepEqual(
    [sent(), g.said()],
    [[], [['No room is called “Barn”.', 'polite']]],
    'which of the two?',
  );
  assert.equal(g.input().props.dataSet?.box, 'cartridge.json:["entry"]'); // a tray's box: Escape leaves it
  g.input().props.ref({ value: 'Barn', setSelectionRange: (at: number) => assert.equal(at, 4) }); // drawn anew by a reload, its caret before its words
  (drafts.clear(), (storyNames = { room_1: 'The Barn', room_2: 'the barn', room_3: 'room_2' })); // as another world
  const h = await compiled(rooms, 'cartridge.json', 'entry');
  assert.deepEqual(h.picks(['entry']).toSorted(), ['The Barn (1 of 2)', 'r1', 'room_2', 'the barn (2 of 2)']); // prettier-ignore
  for (const t of ['The Barn', 'THE BARN']) await h.typed(t);
  assert.deepEqual(sent(), []);
  await h.typed('THE BARN (1 of 2)');
  assert.deepEqual(sent(), [['entry', 'room_1']]);
  await h.typed('room_2'); // what one is called, before the key of another
  assert.deepEqual(sent(), [['entry', 'room_3']]);
});

// Breaks (loka-x1frg): a room key typed and left while another gesture writes is forgotten, so
// leaving the field again writes nothing; a pick pressed mid-gesture told something or left typed.
test('a room key left while another gesture writes stays typed; leaving it again writes it', async (t) => {
  const cart = structuredClone(files.get('cartridge.json'));
  storyNames = { room_2: 'Mill' };
  t.after(() => ((storyNames = {}), (storyNodes = [{ ref: 'r1', kind: 'room' }]), files.set('cartridge.json', cart))); // prettier-ignore
  const rooms = ['r1', 'room_2'].map((ref) => ({ ref, kind: 'room' }));
  const g = await compiled(rooms, 'cartridge.json', 'entry');
  let release = () => {};
  t.after(() => release());
  void run(() => new Promise<void>((r) => (release = r)));
  const before = (sent(), refused());
  nodes(g.s.shown().find((x) => x.key === 'picks cartridge.json:["entry"]').props.children)
    .find((x) => words(x) === 'Mill')
    .props.onPress();
  await settle();
  assert.deepEqual([sent(), refused()], [[], before], 'a press mid-gesture told something');
  assert.notEqual(g.input().props.value, 'Mill', 'a press mid-gesture left the key typed');
  g.input().props.onFocus({ target: null });
  await g.typed('mill');
  assert.deepEqual(sent(), [], 'written mid-gesture');
  assert.deepEqual([refused(), g.input().props.value], [BUSY, 'Mill'], 'not kept and said');
  release();
  await settle();
  g.input().props.onBlur();
  await settle();
  assert.deepEqual(sent(), [['entry', 'room_2']], 'the typed key was forgotten');
});

// Breaks (loka-x1frg review): a late refusal puts its key back over newer typing, which waited behind it and is written;
// leaving again writes the old.
test('a room key refused after newer typing gives way to the newer key, which is written', async (t) => {
  const cart = structuredClone(files.get('cartridge.json'));
  t.after(() => ((storyNodes = [{ ref: 'r1', kind: 'room' }]), files.set('cartridge.json', cart)));
  const rooms = ['r1', 'room_2', 'room_3'].map((ref) => ({ ref, kind: 'room' }));
  const g = await compiled(rooms, 'cartridge.json', 'entry');
  let release = () => {};
  stale = new Promise((r) => (release = r));
  t.after(() => release());
  await g.typed('room_2');
  await g.typed('room_3');
  (release(), await settle(), await settle());
  assert.deepEqual(sent().at(-1), ['entry', 'room_3'], 'the newer key was not written');
  (g.input().props.onBlur(), await settle());
  assert.deepEqual(sent(), [], 'the refused key overwrote the newer one');
});

// Breaks: a name told as wrong while the world's things are not read yet, or none told so once they are.
test('a name is refused only once the things it may be are read', async (t) => {
  const { story: read } = known;
  t.after(() => ((known.story = read), (storyNodes = [{ ref: 'r1', kind: 'room' }])));
  const g = await compiled([], 'cartridge.json', 'entry');
  await g.typed('hall', false);
  known.story = undefined;
  assert.deepEqual(g.said(), []);
  known.story = { graph: { nodes: [], edges: [] }, facts: {} } as never;
  assert.deepEqual(
    g.said().map(([w]) => w),
    ['No room is called “hall”.'],
  );
});

// Breaks: a mechanic Add… greys for want of a module no words were given to, or a module said by its key.
test('every module a greyed row waits for is said in words', () => {
  const rows = read('kernel/ts/play/registry.json');
  const lacks = (k: string) => blocked(k, addable(k, rows, {}, []), {}).flatMap((b) => b.caps);
  const kinds = Object.keys(rows).map((p) => p.split('.')[0]!);
  const said = [...new Set(kinds.flatMap(lacks))].map((c) => [c, needs([c])]);
  assert.deepEqual([said.length > 20, said.filter(([, w]) => !/^needs [a-z][a-z ]* in this game$/.test(w!) || /undefined/.test(w!))], [true, []]); // prettier-ignore
  assert.equal(needs(['commerce']), 'needs shops in this game');
});

// Breaks (review of PR #980, S7 and S8): Fights or New spawn starting the clock with no word that the player's wait goes;
// the game's own wait taken as an action's command beside a clock, which the compiler then refuses.
test('a clock and the wait: said before Fights and New spawn, and refused beside each other', async () => {
  const was = files.get('cartridge.json');
  const canon = { manifest: {}, lock: { capabilities: { schedule: 1 } } };
  give({ canon: () => canon, game: {}, here: () => 'r1' } as never);
  const about = async (sheet: Promise<Awaited<ReturnType<typeof opened>>>, key: string) =>
    words((await sheet).find(key));
  trays.add('cartridge.json adds');
  adding();
  assert.match(await about(settings(), 'add combat'), /the player can no longer wait/);
  assert.match(await about(opened('contents'), 'new populations'), /the player can no longer wait/);
  const waits = () => gate('actions', {}, 'rest')([{ path: ['command'], value: 'wait' }]);
  assert.equal(waits(), undefined);
  const world = async (doc: unknown) => {
    (files.set('cartridge.json', doc), story(api, no, no, no), await settle());
    (load('facts.json'), await settle()); // the first read of a new /story reads cartridge.json again
  };
  await world({ ...was, time_policy: { profile: 'real_elapsed', rate: 50 } });
  assert.equal(waits(), WORDS.waits);
  assert.equal(gate('actions', {}, 'rest')([{ path: ['command'], value: 'look' }]), undefined);
  await world(was);
  give({ canon: () => undefined } as never);
});

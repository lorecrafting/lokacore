// A spawn's own fields (author/build/spawn.tsx, captions.ts, order.ts): who and where are picked from what
// compiles, and written together. What compiles is kernel/ts/play/spawns.ts's to say (kernel/ts/test/spawns.test.ts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

Object.assign(globalThis, {
  addEventListener() {},
  localStorage: { getItem: () => null, setItem() {} },
  sessionStorage: { getItem: () => null, setItem() {} },
  fetch: async () => new Response('{}'), // the Hold
});
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { refused, wire } = await import('./build/roomedit.tsx');
const { drafts, holding, opened } = await import('./build/formwrite.ts');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/generic.tsx'); // the import cycle's root
const { keyOf } = await import('./build/saidline.tsx');

const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
const at = (kind: string, key: string) => `w@1:${kind}/${key}`;
const FILE = 'populations/rats.json';
const PLAN = {
  corpse: 'bones',
  wander_interval: 3600,
  replacement_delay: 7200,
  night_start: 20,
  night_end: 6,
  day_target: 1,
  night_target: 2,
  cap: 2,
  area: ['hall', 'loft'],
  home: 'hall',
  item: 'tail',
  npc: 'rat',
};
let source: Record<string, unknown>;
let canon: any;
let writes: [file: string, ops: unknown][] = [];
const settle = () => new Promise((r) => setTimeout(r, 5));
const api = async (path: string, sent?: any): Promise<[number, any]> => {
  // as the server: a write names the hash of the file it was built on
  if (sent && path === '/change' && sent.was !== `sha of ${sent.file}`) return [409, sent.file];
  if (sent) return (writes.push([sent.file, sent.ops]), [200, { id: writes.length }]);
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) return [200, { $defs: defs, $ref: `#/$defs/source.${dir}` }];
  if (path.startsWith('/users')) return [200, []];
  const file = decodeURIComponent(/file=(.*)$/.exec(path)?.[1] ?? '');
  const doc = file === FILE ? source : {};
  const kind = file.includes('/') ? file.split('/')[0] : file.replace('.json', '');
  return [200, { bytes: JSON.stringify(doc), sha256: `sha of ${file}`, kind }];
};
const room = (key: string, title: string, ...exits: [string, string, string?][]) => ({
  ref: at('room', key),
  key,
  title,
  file: `rooms/${key}.json`,
  exits: exits.map(([dir, to, barrier]) => ({ dir, to, barrier })),
});
beforeEach(() => {
  writes = [];
  source = structuredClone(PLAN);
  opened.clear();
  drafts.clear();
  wire(
    api,
    () => {},
    () => {},
  );
  const npc = (key: string, more = {}) => ({
    spawn_template: true,
    hp: {},
    attack: {},
    room: { key },
    ...more,
  });
  canon = {
    calendar: { units_per_hour: 3600, hours_per_day: 24 },
    npcs: {
      [at('npc', 'rat')]: npc('hall'),
      [at('npc', 'bat')]: npc('pit'),
      [at('npc', 'owl')]: npc('cell'), // no way out without a door
      [at('npc', 'hob')]: npc('hall', { attack: undefined }),
    },
    populations: { [at('population', 'rats')]: { npc: { key: 'rat' } } },
    items: {
      [at('item', 'tail')]: { location: { in: 'template' } },
      [at('item', 'bones')]: { location: { in: 'template' }, container: true },
      [at('item', 'chest')]: { location: { in: 'template' }, container: true, capacity: 4 },
      [at('item', 'loaf')]: { location: { in: 'room' } },
    },
  };
  give({ canon: () => canon, here: () => 'hall', game: undefined } as never);
  const keys = ['rat', 'bat', 'owl', 'hob'];
  const named: Record<string, string> = { rat: 'a rat', bat: 'a bat', owl: 'an owl', hob: 'Hob' };
  Object.assign(known, {
    redraw() {},
    api,
    open() {},
    here: () => 'hall',
    rooms: [
      room('hall', 'The Hall', ['north', 'loft'], ['east', 'cell', 'gate'], ['down', 'pit'], ['west', 'bog']), // prettier-ignore
      room('loft', 'The Loft', ['south', 'hall']),
      room('cell', 'The Cell', ['west', 'hall', 'gate']),
      room('pit', 'The Pit', ['up', 'hall']),
      room('bog', 'The Bog'),
    ],
    nodes: [
      ...keys.map((k) => ({ kind: 'npc', ref: at('npc', k) })),
      ...['tail', 'bones', 'chest', 'loaf', 'new'].map((k) => ({
        kind: 'item',
        ref: at('item', k),
      })),
      ...['hall', 'loft', 'cell', 'pit', 'bog'].map((k) => ({ kind: 'room', ref: at('room', k) })),
    ],
    files: {
      [at('population', 'rats')]: FILE,
      [at('item', 'loaf')]: 'items/loaf.json',
      ...Object.fromEntries(keys.map((k) => [at('npc', k), `npcs/${k}.json`])),
    },
    story: {
      names: Object.fromEntries(keys.map((k) => [at('npc', k), named[k]])),
      homes: {},
      graph: { nodes: [], edges: [] },
    },
  });
});
const drawn = () => sheets.def!.body(FILE);
const page = async () => {
  known.files = { ...known.files }; // a new /story: each file is read again
  for (let i = 0; i < 4; i++) (drawn(), await settle());
  return words(drawn());
};
/** The page with the value of `k` open under its sentence. */
const turned = (k: string) => {
  opened.clear();
  opened.add(keyOf(FILE, ['is', '', k]));
  return drawn();
};
/** Field `k`'s picks, by key. */
const picks = (k: string) =>
  nodes(nodes(turned(k)).find((n) => n.key === `picks ${FILE}:["${k}"]`)).filter(
    (n) => n.props?.accessibilityRole === 'button',
  );
const press = async (k: string, key: string) => {
  const b = picks(k).find((n) => n.key === key);
  assert.ok(b, `${key} among ${picks(k).map((n) => n.key)}`);
  (b.props.onPress(), await settle());
  return writes.splice(0);
};

// Breaks: a spawn's numbers read as how many are there, where they only say how far it fills up; a value said by its key,
// or with no control of its own; a floor said with no word of the wait it skips; what it has none of, said.
test('a spawn reads who, how many and when, where and what each leaves', async () => {
  const plain =
    /^spawn✎It brings a rat: up to 1 by day and 2 by night, from 20:00 to 6:00, never more than 2 at once\. They come in at The Hall\. Every hour, they walk between there and The Loft\. A lost one is replaced after 2 hours\. Each carries tail\. Each leaves bones when it dies\.＋ Add to itEverything else$/;
  assert.match(await page(), plain);
  const never = { op: 'not', item: { op: 'all', items: [] } };
  source = { ...PLAN, day_target: 0 };
  assert.match(
    await page(),
    /It brings a rat: up to 0 by day and 2 by night, from .* A lost one is replaced after/,
  );
  source = { ...PLAN, item: undefined, floor: 1, chance: 5, wander_when: never };
  const said = await page();
  assert.match(said, /one more comes by a 5% chance\. They never walk to The Loft\./);
  assert.match(said, /One can come in the place of a lost one after 2 hours\./);
  assert.doesNotMatch(said, /A lost one is replaced/);
  assert.match(said, /The first 1 is always kept: it is replaced without that wait\./);
  assert.doesNotMatch(said, /carries|undefined|…/);
  source = { ...PLAN, day_target: 0, night_target: 0, chance: 5 };
  const none = await page();
  assert.match(none, /Only a rule brings a rat: none comes by itself, 0 by day and 0 by night\./);
  assert.match(none, /A rule can bring one in the place of a lost one after 2 hours\./);
  assert.doesNotMatch(none, /is replaced|by a 5% chance/);
  source = { ...PLAN, corpse: 'dead' };
  known.story!.names![at('npc', 'bat')] = 'a rat'; // two of one name
  known.nodes.push({ kind: 'item', ref: at('item', 'dead') });
  known.story!.names![at('item', 'dead')] = 'the corpse of {victim}';
  assert.match(
    await page(),
    /It brings a rat \(2 of 2\): .*Each leaves the corpse of a rat when it dies\./,
  );
});

// Breaks: a room no spawn may walk to offered, or left out with no reason; the home listed twice or lost from the pair.
test('they walk to a room joined with no door, and the others say why not', async () => {
  await page();
  assert.deepEqual(
    picks('area').map((n) => n.key),
    ['loft', 'pit'],
  );
  const said = words(turned('area'));
  assert.match(said, /Not The Cell: there is a door between\./);
  assert.match(said, /Not The Bog: there is no way straight back\./);
  assert.deepEqual(await press('area', 'pit'), [
    [FILE, [{ path: ['area'], value: ['hall', 'pit'] }]],
  ]);
  source.home = 'cell';
  assert.match(await page(), /No room is joined to this one both ways without a door/);
});

// Breaks: someone who cannot be spawned offered; or one placed elsewhere picked without the rooms, which the compiler refuses.
test('whoever is picked brings the rooms they are placed for', async () => {
  await page();
  assert.deepEqual(
    picks('npc').map((n) => n.key),
    ['bat', 'rat'],
  );
  assert.deepEqual(await press('npc', 'bat'), [
    [
      FILE,
      [
        { path: ['npc'], value: 'bat' },
        { path: ['home'], value: 'pit' },
        { path: ['area'], value: ['pit', 'hall'] },
      ],
    ],
  ]);
  canon.npcs = {};
  assert.match(await page(), /Nobody here can be spawned yet/);
});

// Breaks: the room moved without the person, whose own place must be the same; or moved from under another spawn of them.
test('another room moves the person too, unless another spawn brings them there', async () => {
  await page();
  assert.deepEqual(
    picks('home')
      .map((n) => n.key)
      .sort(),
    ['hall', 'loft', 'pit'],
  );
  assert.deepEqual(await press('home', 'loft'), [
    [
      FILE,
      [
        { path: ['home'], value: 'loft' },
        { path: ['area'], value: ['loft', 'hall'] },
      ],
    ],
    ['npcs/rat.json', [{ path: ['room'], value: 'loft' }]],
  ]);
  canon.populations = { [at('population', 'more')]: { npc: { key: 'rat' } } }; // its own is not in the game yet
  assert.match(await page(), /Another spawn brings a rat in here/);
  assert.deepEqual(picks('home'), []);
});

// Breaks: an item no spawn may carry or leave behind offered; one that stands in a room named and left there, which the
// compiler refuses; the one it needs taken away; or one only it uses left with no use and no word of it.
test('what each carries and leaves is picked from what can be', async () => {
  await page();
  const keys = (k: string) => picks(k).map((n) => n.key);
  assert.deepEqual(
    [keys('item'), keys('corpse')],
    [
      ['new', 'tail', 'loaf'],
      ['bones', 'new'],
    ],
  );
  assert.match(words(turned('item')), /Only this spawn uses tail\./);
  assert.match(words(turned('item')), /taken from there/);
  assert.deepEqual(await press('item', 'loaf'), [
    [FILE, [{ path: ['item'], value: 'loaf' }]],
    ['items/loaf.json', [{ path: ['location'], value: { in: 'template' } }]],
  ]);
  const cut = () => nodes(drawn()).some((n) => n.key === `remove ${FILE}:["item"]`);
  assert.ok((turned('item'), !cut()));
  source.scavenge = {};
  canon.populations[at('population', 'more')] = { npc: { key: 'bat' }, item: { key: 'tail' } };
  assert.doesNotMatch(await page(), /Only this spawn uses tail/);
  assert.ok(cut(), 'one that picks things up carries none');
  canon.populations = {};
  turned('corpse');
  canon.world = { death: { npc_corpse: { key: 'bones' }, npc_corpse_decay: 9 } };
  assert.doesNotMatch(await page(), /Only this spawn uses bones/);
  known.story!.graph.edges.push({
    from: at('quest', 'bread'),
    to: at('item', 'loaf'),
    path: '.when',
  });
  await page();
  assert.deepEqual(keys('item'), ['new', 'tail'], 'a quest wants the loaf where it stands');
  known.story!.graph.edges = [];
  delete known.files[at('item', 'loaf')];
  await page();
  assert.deepEqual(keys('item'), ['new', 'tail'], 'kept in its area’s one file');
});

// Breaks: one that brings things to a nest sent off its way there; a pack moved with no words for its new ways; full
// references drawn as text and written over.
test('what else a spawn does moves with it, or keeps it', async () => {
  source.scavenge = { corridor: ['loft', 'hall'] };
  await page();
  assert.deepEqual(
    picks('home')
      .map((n) => n.key)
      .sort(),
    ['hall', 'loft'],
  );
  assert.deepEqual(
    picks('npc').map((n) => n.key),
    ['rat'],
    'the bat is placed off the way',
  );
  source = { ...PLAN, pack: { narration: { enemy_fled: { north: 'k', south: 'k' } } } };
  await page();
  const words_ = ['down', 'up'].map((d) => ({
    path: ['pack', 'narration', 'enemy_fled', d],
    value: { prose: '~' },
  }));
  assert.deepEqual(await press('area', 'pit'), [
    [FILE, [{ path: ['area'], value: ['hall', 'pit'] }, ...words_]],
  ]);
  const push = async (label: string) => {
    const b = nodes(drawn()).find((n) => n.props?.onPress && words(n).startsWith(label));
    assert.ok(b, label);
    (b.props.onPress(), await settle());
  };
  await push('＋ Add to it');
  await push('Picks things up');
  assert.deepEqual(writes.splice(0), [], 'it still needs its rooms and words');
  const ops = holding.splice(0).flatMap((h) => h.drawn!);
  assert.deepEqual([ops[0]!.path, ops[1]], [['scavenge'], { path: ['item'], delete: true }]);
  source = { ...PLAN, home: { cartridge_id: 'w', cartridge_version: '1.0.0', kind: 'room', key: 'hall' } }; // prettier-ignore
  assert.doesNotMatch(await page(), /object Object|No room is joined/);
});

// Breaks: numbers that do not compile sent, or refused with no reason; those of a spawn from a template held to rules
// its parent may meet.
test('numbers that would not compile are not written, and say why', async () => {
  await page();
  turned('day_target');
  const day = () => nodes(drawn()).find((n) => n.props?.accessibilityLabel === 'Alive by day')!;
  const type = async (n: string) => {
    (day().props.onChangeText(n), day().props.onBlur(), await settle());
    return writes.splice(0);
  };
  assert.deepEqual(await type('3'), []);
  assert.match(String(refused()), /Alive by day is at most alive by night/);
  assert.deepEqual(await type('2'), [[FILE, [{ path: ['day_target'], value: 2 }]]]);
});

// Breaks: one that extends another picked for from the half it writes; or the room they walk to changed though it still serves.
test('a spawn of a template keeps its plain fields, and a room that still serves stays', async () => {
  source = { extends: 'vermin', home: 'hall' };
  await page();
  assert.ok(
    picks('home').some((n) => n.key === 'bog'),
    'any room: the rest is its parent’s',
  );
  source = { ...PLAN, abstract: true };
  await page();
  assert.ok(
    picks('home').some((n) => n.key === 'bog'),
    'nor is a template held to what compiles',
  );
  source = { ...PLAN, area: ['hall', 'pit'] };
  canon.npcs[at('npc', 'bat')].room.key = 'loft';
  known.rooms.find((r) => r.key === 'loft')!.exits.push({ dir: 'west', to: 'pit' });
  known.rooms.find((r) => r.key === 'pit')!.exits.push({ dir: 'east', to: 'loft' });
  await page();
  const [[, ops]] = (await press('npc', 'bat')) as [[string, unknown[]]];
  assert.deepEqual(ops.at(-1), { path: ['area'], value: ['loft', 'pit'] });
  source = { ...PLAN, home: 'loft', area: ['loft', 'pit'] };
  await page();
  const [[, swapped]] = (await press('home', 'pit')) as [[string, unknown[]]];
  assert.deepEqual(
    swapped.at(-1),
    { path: ['area'], value: ['pit', 'loft'] },
    'the two change places',
  );
});

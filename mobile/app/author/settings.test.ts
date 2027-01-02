// size: allow 615, the settings parts share one mocked world and page (loka-czoln, loka-325f8)
// The world's settings in parts (settings.tsx).
// mutate-covers: author/build/settings.tsx
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} } });
await import('./build/Build.tsx'); // the app's registration of the def: sheet
const { aimAt, drafts, holding, opened } = await import('./build/formwrite.ts');
const { give } = await import('./build/given.ts');
const { known } = await import('./build/known.ts');
const { story } = await import('./build/room.tsx');
const { onSaved, refused } = await import('./build/roomedit.tsx');
const { NAMES, partOf, show } = await import('./build/settings.tsx');
const { SECTIONS } = await import('./build/settingssaid.ts');
const { sheets } = await import('./build/sheet.tsx');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const CAPS: Node[] = read('protocol/capability_registry.json');
const settle = () => new Promise((r) => setTimeout(r, 2));

type Node = Record<string, any>;
let cart: Node;
let others: Node = {}; // the other root files there are
const posts: Node[] = [];
const kept = { nodes: [] as Node[], files: {} as Record<string, string>, bundled: {} }; // what has a file of its own, or its area's
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (posts.push(...sent.ops), [200, { id: posts.length }]);
  if (path === '/story')
    return [
      200,
      { ...kept, map: [], graph: { nodes: kept.nodes, edges: [] }, files: { ...kept.files } },
    ];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1] ?? '');
  return file === 'cartridge.json'
    ? [200, { bytes: JSON.stringify(cart), sha256: JSON.stringify(cart), kind: 'cartridge' }]
    : others[file]
      ? [200, { bytes: JSON.stringify(others[file]), sha256: 'S', kind: file.split(/[./]/)[0] }]
      : [404, null];
}
/** A button's name: a value's holds no stop, which stands in its box. */
const called = (n: any) => n.props.accessibilityLabel ?? words(n);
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
    const at = drawn().find((n) => n?.props?.onPress && called(n) === said);
    assert.ok(at, said);
    at.props.onPress({ stopPropagation() {} });
    await settle();
  };
  return { drawn, has, press };
}
const CART = {
  title: 'Mill',
  requires: { capabilities: { combat: 1, levelling: 1 } },
  world: { mount: { riding: 'rides' }, identity: { name: 'k' } },
};

// Breaks: a part drawn with another's fields or without its own, two open at once, one open unasked, a field named in
// none of them lost, or one of `world` shown twice as `World`.
test('each part shows its own fields, one part at a time', async () => {
  opened.clear();
  opened.add('cartridge.json rest');
  const s = await page(CART);
  const all = [['title'], ['requires'], ['world'], ['world', 'mount'], ['world', 'identity']];
  assert.deepEqual(all.filter(s.has), [], 'rows alone, until one is pressed');
  const seen = async (said: string) => (await s.press(said), all.filter(s.has));
  assert.deepEqual(await seen('Movement'), [['world', 'mount']]);
  assert.deepEqual(await seen('Mill'), [['title']]);
  assert.deepEqual(await seen('Change'), [['requires']]);
  assert.deepEqual(await seen("the player's name"), [['world', 'identity']]);
  assert.deepEqual(open(s), ["the player's name"]);
  assert.deepEqual(await seen("the player's name"), [], 'a second press shuts it');
  assert.equal(partOf(['a_new_field']), 'The game');
  const world = Object.keys(defs['source.cartridge'].properties.world.properties ?? defs.WorldSettings.properties); // prettier-ignore
  const rest = world.filter((k) => partOf(['world', k]) === 'The game');
  assert.deepEqual(rest.sort(), ['construction', 'ending', 'identity'], 'a new one needs its part');
});
// Breaks (review of #983): `Also set` naming what a sentence above says, whose card has no field for it.
test('the row of the rest names what its card has a field for, and nothing a sentence says', async () => {
  opened.clear();
  opened.add('cartridge.json rest');
  const row = (s: { drawn: () => any[] }) => words(s.drawn().find((n) => n?.key === 'row more'));
  const s = await page({ ...CART, entry: 'inn' });
  assert.equal(row(s), "Also set: the player's name.");
  const none = await page({ title: 'Mill', entry: 'inn' });
  assert.ok(!none.drawn().some((n) => n?.key === 'row more'));
});
// Breaks: words refused in a part, or its rows, out of sight once it is shut (review of #983, N2).
test('a shut part says what is typed in it and not saved', async (t) => {
  t.after(() => drafts.clear());
  opened.clear();
  opened.add('cartridge.json rest');
  const s = await page(CART);
  const says = () => s.drawn().map(words).join('|');
  assert.doesNotMatch(says(), /Not saved/);
  for (const [path, typed] of [
    ['["title"]', 't'],
    ['["world","identity","name"]', 'i'],
    ['["world","mount","riding"]', 'm'],
    ['["requires","engine"]', 'f'],
  ] as const)
    drafts.set(`cartridge.json:${path}`, typed);
  for (const said of [
    /It is called Mill\. Not saved: “t”/,
    /Also set: the player's name\. Not saved: “i”/,
    /Movement Not saved: “m”/,
    /file cartridge\.json\. Not saved: “f”/,
  ])
    assert.match(says(), said);
  await s.press('Movement');
  assert.doesNotMatch(says(), /“m”/);
  // words of its own are kept in text.json, and only its part says them
  drafts.clear();
  drafts.set('text.json:["woke"]', 'w');
  const died = await page({ ...CART, world: { ...CART.world, death: { text: { woke: 'woke' } } } });
  const all = died.drawn().map(words).join('|');
  assert.match(all, /Combat and death Not saved: “w”/);
  assert.doesNotMatch(all, /(Movement|name\.|Mill\.) Not saved/);
});
// Breaks: a part started and not written yet hidden by shutting the row it stands under, with nothing to say it waits.
test('a shut part says that something started in it is not in the game yet', async (t) => {
  t.after(() => holding.splice(0));
  opened.clear();
  opened.add('cartridge.json rest');
  const s = await page(CART);
  const says = () => s.drawn().map(words).join('|');
  assert.doesNotMatch(says(), /Not in the game yet/);
  const at = ['world', 'mount'];
  holding.push({
    file: 'cartridge.json',
    at,
    ops: [],
    lacks: [{ path: at, need: 'pick' }],
  } as never);
  assert.match(says(), /Movement Not in the game yet\./);
  assert.doesNotMatch(says(), /Combat and death Not/);
});
const open = (s: { drawn: () => any[] }) =>
  s.drawn().filter((n) => n?.props?.accessibilityState?.expanded && !/Everything else/.test(words(n))).map(called); // prettier-ignore

// Breaks: a pool or an attribute reached on a page of its own only, a count that is not the file's, or a row for a file
// the world has not, which opens empty; or the card naming its file.
test('the pools and attributes there are open under the line that counts them', async () => {
  opened.clear();
  opened.add('cartridge.json rest');
  const row = (s: { drawn: () => any[] }) => words(s.drawn().find((n) => n?.key === 'row keeps'));
  const none = await page(CART);
  assert.ok(!none.drawn().some((n) => n?.key === 'row keeps'));
  const pool = { gain: 0, start: 0 };
  const s = await page(CART, {
    'resources.json': { resources: { gold: pool, luck: pool } },
    'attributes.json': { attributes: { str: { start: 10 } } },
    'text.json': { a: 'one' },
  });
  (s.drawn(), await settle());
  assert.equal(row(s), 'It keeps 2 pools, 1 attribute and its own words for 1 line.');
  const at = (path: string) => s.drawn().some((n) => n?.key === path);
  await s.press('2 pools');
  assert.ok(at('resources.json:["resources","gold"]'));
  assert.ok(!s.drawn().some((n) => /resources\.json/.test(words(n))), 'its file is not named');
  await s.press('1 attribute');
  assert.ok(at('attributes.json:["attributes","str"]'));
  assert.ok(!at('resources.json:["resources","gold"]'), 'one card at a time');
});

// Breaks (review of #983): pools said to be kept in one row and left out in the next; or their turning on lost with the word.
test('what the world keeps and has not turned on is said to be so, not left out', async () => {
  opened.clear();
  opened.add('cartridge.json rest');
  const all = Object.fromEntries(CAPS.map((c) => [c.key, c.version]));
  const [{ resource: _r, ...on }, { resource: _, patrol: _p, ...less }] = [all, all];
  const file = { 'resources.json': { resources: { gold: { gain: 0, start: 0 } } } };
  const said = async (capabilities: Node, more = file as Node) => {
    const s = await page({ ...CART, requires: { capabilities } }, more);
    (s.drawn(), await settle());
    return [s, words(s.drawn().find((n) => n?.key === 'row leaves'))] as const;
  };
  assert.equal(
    (await said(less, { 'resources.json': { resources: {} } }))[1],
    'It leaves out pools and patrols. Turn one on',
  );
  assert.equal((await said(on))[1], 'It has not turned on the pools it keeps. Turn one on');
  const [s, both] = await said(less);
  assert.equal(
    both,
    'It leaves out patrols, and has not turned on the pools it keeps. Turn one on',
  );
  await s.press('Turn one on');
  await s.press('pools');
  assert.deepEqual(posts.splice(0).map((p) => p.path), [['requires', 'capabilities', 'resource']]); // prettier-ignore
});

// Breaks: an empty pools or attributes file with no row, so that its first is added nowhere.
test('a file that is there and empty is still a way in', async () => {
  opened.clear();
  opened.add('cartridge.json rest');
  const s = await page(CART, { 'resources.json': { resources: {} } });
  (s.drawn(), await settle());
  assert.match(words(s.drawn().find((n) => n?.key === 'row keeps')), /It keeps no pools/);
  await s.press('no pools');
  assert.ok(s.drawn().some((n) => String(n?.key).startsWith('resources.json:')));
});

// Breaks: what an area's one file holds counted nowhere, or opened as a file that is not there.
test("a restock in an area's one file is counted and leads to that file", async (t) => {
  const [open, opens] = [known.open, [] as string[]];
  t.after(() => (Object.assign(kept, { nodes: [], bundled: {} }), (known.open = open)));
  kept.nodes = [{ ref: 't@1:replenish/coins', kind: 'replenish' }];
  kept.bundled = { 't@1:replenish/coins': 'areas/village.json' };
  opened.clear();
  opened.add('cartridge.json rest');
  const s = await page(CART);
  known.open = (to) => void opens.push(to);
  await s.press('1 restock');
  s.drawn()
    .find((n) => n?.props?.onPress && n.key === 'kept t@1:replenish/coins')
    .props.onPress();
  assert.deepEqual(opens, ['def:areas/village.json']);
});

// Breaks: a restock or an ambient line reached on a page of its own only, or all of them open at once.
test('each restock and ambient line opens under its own words, in World settings', async (t) => {
  t.after(() => Object.assign(kept, { nodes: [], files: {} }));
  const two = ['coins', 'bread'].map((k) => [`t@1:replenish/${k}`, `replenish/${k}.json`]);
  const all = [...two, ['t@1:emote/crow', 'emotes/crow.json']];
  kept.nodes = all.map(([ref]) => ({ ref, kind: ref!.split(/[:/]/)[1] }));
  kept.files = Object.fromEntries(all);
  opened.clear();
  opened.add('cartridge.json rest');
  const files = Object.fromEntries(two.map(([, f]) => [f, { every: 60 }]));
  const s = await page(CART, { ...files, 'emotes/crow.json': { lines: ['~'], every: [1, 2] } });
  const rows = () => s.drawn().flatMap((n) => (/^kept /.test(n?.key) && !n.props.onPress ? [n.key] : [])); // prettier-ignore
  const shown = (file: string) => s.drawn().some((n) => String(n?.key).startsWith(`${file}:`));
  await s.press('2 restocks');
  assert.deepEqual(rows(), two.map(([ref]) => `kept ${ref}`)); // prettier-ignore
  assert.deepEqual(two.map(([, f]) => shown(f!)), [false, false]); // prettier-ignore
  const first = s.drawn().find((n) => n?.props?.onPress && n.key === `kept ${two[0]![0]}`);
  (first.props.onPress(), s.drawn(), await settle(), s.drawn(), await settle());
  assert.deepEqual(two.map(([, f]) => shown(f!)), [true, false]); // prettier-ignore
  await s.press('1 ambient line');
  assert.deepEqual(rows(), ['kept t@1:emote/crow']);
});

// Breaks: a file's name, a key or a version said anywhere but in the last row.
test('only the last row names a file, a key and a version', async () => {
  opened.clear();
  opened.add('cartridge.json rest');
  const s = await page({ ...CART, id: 'mill_key', version: '0.0.7', api_version: 'loka/v3' });
  const lines = s.drawn().filter((n) => /^row /.test(n?.key));
  const raw = lines.filter((n) => /mill_key|0\.0\.7|\.json|loka\/v3/.test(words(n)));
  assert.deepEqual(raw.map((n) => n.key), ['row programmer']); // prettier-ignore
  assert.equal(lines.at(-1).key, 'row programmer');
});

// Breaks: a Checks row's field the file has not, so drawn in no box, holding its part against every press of another.
test('a part can be left for another while a missing field is pointed at', async () => {
  const s = await page(CART);
  aimAt('cartridge.json', ['world', 'death']);
  assert.deepEqual(open(s), ['Combat and death']);
  await s.press('Movement');
  assert.deepEqual(open(s), ['Movement']);
});

// Breaks: a Checks row's field in a part that stays shut, or behind the shut Everything else.
test('a part opens for the field a Checks row points at', async () => {
  const s = await page(CART);
  show('Levels');
  opened.delete('cartridge.json rest');
  aimAt('cartridge.json', ['world', 'mount', 'riding']);
  assert.ok(s.has(['world', 'mount']));
  Object.assign((await import('./build/formwrite.ts')).aim, { key: '', due: false });
  assert.equal(sheets.def!.title('cartridge.json'), 'World settings');
});

// Breaks: a setting that no sentence says and no part holds, so the author cannot change it: every field of cartridge.json's
// `world`, written there and an Add where it is not.
test('every setting can be reached, written or not', async () => {
  const OWN = [
    ...[
      'title',
      'entry',
      'calendar',
      'time_policy',
      'chapters',
      'ancestries',
      'alternates',
      'speech',
    ],
    ...['id', 'version', 'requires', 'supported_profiles', 'api_version'],
  ];
  const WORLD = [
    ...['derived', 'carry', 'water', 'combat', 'bands', 'death', 'death_credit', 'theft', 'group'],
    ...[
      'gear_budget',
      'levelling',
      'movement',
      'mount',
      'trails',
      'bell_cue',
      'identity',
      'construction',
      'ending',
    ],
  ];
  const paths = [...OWN.map((k) => [k]), ...WORLD.map((k) => ['world', k])];
  const least = (ks: string[]) => Object.fromEntries(ks.map((k) => [k, {}]));
  let s = await page({ ...least(OWN), entry: 'hall', world: least(WORLD) });
  const reached = new Set<string>();
  for (const name of NAMES) {
    show(name);
    for (const p of paths) if (s.has(p)) reached.add(p.join('.'));
  }
  const names = paths.map((p) => p.join('.'));
  assert.deepEqual(names.filter((n) => !reached.has(n)), ['entry']); // prettier-ignore
  assert.ok(
    s.drawn().some((n) => /^The player starts in hall at/.test(words(n))),
    'its sentence',
  );
  s = await page({ title: 'Mill' });
  opened.add('cartridge.json adds');
  const adds = s
    .drawn()
    .flatMap((n) => (/^(add|mechanic) /.test(n?.key) ? [n.key.split(' ')[1]] : []));
  const wrote = ['id', 'version', 'title', 'requires', 'supported_profiles', 'api_version'];
  assert.deepEqual(
    [...OWN, ...WORLD].filter((k) => !adds.includes(k) && !wrote.includes(k)),
    [],
  );
});

// Breaks: the first setting of `world` sent into a `world` that is not there, which the server refuses, or a later
// one written over all the others; or its last one removed leaving `world` empty.
test('the first setting makes `world`, the last takes it away', async () => {
  const writes = () =>
    posts.splice(0).map(({ path, value, delete: gone }) => [path, gone ?? value]);
  const { world: _, ...bare } = CART;
  opened.clear();
  show('Movement');
  let s = await page(bare);
  await s.press('＋ Add to it');
  const first = s.drawn().find((n) => n?.key?.match?.(/^(add|mechanic) trails /));
  first.props.onPress();
  await settle();
  const [[path, value]] = writes() as [[string[], Node]];
  assert.deepEqual([path, Object.keys(value)], [['world'], ['trails']]);
  s = await page(CART); // one more goes beside those there
  if (!opened.has('cartridge.json adds')) await s.press('＋ Add to it');
  s.drawn().find((n) => n?.key?.match?.(/^(add|mechanic) carry /)).props.onPress(); // prettier-ignore
  await settle();
  // its module goes first
  assert.deepEqual(writes().map(([at]) => at), [['requires', 'capabilities', 'containment'], ['world', 'carry']]); // prettier-ignore
  const remove = 'remove cartridge.json:["world","mount"]';
  show('Movement');
  for (const [world, gone] of [
    [CART.world, ['world', 'mount']],
    [{ mount: CART.world.mount }, ['world']],
  ] as const) {
    opened.add('cartridge.json:["world","mount"]'); // its Remove is in it
    s = await page({ ...CART, world });
    s.drawn().find((n) => n?.key === remove).props.onPress(); // prettier-ignore
    await settle();
    assert.deepEqual(writes(), [[gone, true]]);
  }
});

// Breaks: a new row of what adds to a blow sent before it says whose value it reads, with a resource's least number for
// both of its own, which the compiler refuses: the world stops compiling at the press. Or the row held out of sight, the
// table of skills alone taken for one the Fights sentence says.
test('a new row of what adds to a hit waits for its attribute or skill', async () => {
  posts.splice(0);
  opened.clear();
  show('Stats');
  const terms = ['world', 'derived', 'damage', 'terms'];
  const ids = [terms.slice(0, 2), terms.slice(0, 3), terms].map((p) => `cartridge.json:${JSON.stringify(p)}`); // prettier-ignore
  for (const id of ids) opened.add(id);
  const row = { skill: 'blade', per_point: 5, pivot: 1 };
  const combat = { player_attack: { chance: 40, damage_min: 1, damage_max: 1 } };
  const s = await page({ ...CART, world: { combat, derived: { damage: { terms: [row] } } } });
  s.drawn().find((n) => n?.key === `item ${ids[2]}`).props.onPress(); // prettier-ignore
  await settle();
  assert.deepEqual(posts, []);
  const said = s.drawn().map(words);
  assert.match(said.join('|'), /Not in the game yet\. It still needs: .*Attribute/);
  assert.ok(said.includes('blade'), 'the row there is, by its skill');
  holding.splice(0);
});

// Breaks: a number of another field, unit or default in a sentence, or a press that opens another field. Each value is
// `[as said](the field it opens)`. A game hour is 3600 units and a day 24 of them unless the calendar says; `rate` is the
// calendar's units in a real second; no `attacks` is one swing (combat/swings.ts); the attributes in `derived` add to the chance and to
// both damages (combat/round_attack.ts). Or {place} is offered where the compiler refuses it.
test('each section says what the engine does with its values, and opens the field of each', () => {
  const swing = { chance: 50, damage_min: 1, damage_max: 3 };
  const fight = (attack: Node, derived?: Node) => ({ world: { combat: { flee_multiplier: 3, player_attack: attack }, ...(derived && { derived }) } }); // prettier-ignore
  const at = (k: string) => `world.combat.player_attack.${k}`;
  const hits = `[50%](${at('chance')})`;
  const hurts = `[1](${at('damage_min')}) to [3](${at('damage_max')}) damage`;
  const flee = 'Moving in a fight costs [3 times](world.combat.flee_multiplier) as much.';
  const by = (k: string, what: string) => `Their attributes change [${what}](world.derived.${k}).`;
  const carry = { max_grams: 40000 };
  const holds = 'The player can carry [40 kg](world.carry.max_grams)';
  const wakes = 'The player wakes in [the shrine](world.death.shrine)';
  const back = 'world.death.restore';
  const later =
    'The player wakes [3 hours](world.death.wake_after) after dying: the clock moves on at once.';
  const clock = 'Time follows the real clock:';
  const cases: [string, Node, ...string[]][] = [
    ['Beginning', {}],
    ['Beginning', { entry: 'inn' }, 'The player starts in [the inn](entry).'],
    ['Beginning', { entry: 'inn', calendar: { start: 0 } }, 'The player starts in [the inn](entry) at [0:00](calendar.start).'], // prettier-ignore
    ['Beginning', { entry: 'inn', calendar: { start: 113700 } }, 'The player starts in [the inn](entry) at [7:35 on day 2](calendar.start).'], // prettier-ignore
    ['Beginning', { entry: 'inn', calendar: { start: 25, units_per_hour: 10, hours_per_day: 2 } }, 'The player starts in [the inn](entry) at [0:30 on day 2](calendar.start).'], // prettier-ignore
    ['Time', {}],
    ['Time', { time_policy: { rate: 1 } }, `${clock} [1 minute](time_policy.rate) passes in each real one.`], // prettier-ignore
    ['Time', { time_policy: { rate: 50, recap_after_minutes: 5 } }, `${clock} [50 minutes](time_policy.rate) pass in each real one.`, 'After [5 minutes](time_policy.recap_after_minutes) away, the player reads what they missed.'], // prettier-ignore
    ['Time', { time_policy: { rate: 50 }, calendar: { units_per_hour: 100 } }, `${clock} [1800 minutes](time_policy.rate) pass in each real one.`], // prettier-ignore
    ['Weather and seasons', { calendar: { start: 0 } }],
    ['Weather and seasons', { calendar: { weather: [{ phase: 'rain' }, { phase: 'fog' }, { phase: 'rain' }] } }, 'The weather can be [rain or fog](calendar.weather).'], // prettier-ignore
    ['Weather and seasons', { calendar: { season: { period: 172800, phases: [{ phase: 'spring' }, { phase: 'autumn' }, { phase: 'winter' }] } } }, 'A year of [spring, autumn and winter](calendar.season.phases) lasts [2 days](calendar.season.period).'], // prettier-ignore
    ['Carrying', { world: { derived: { carry_grams: {} } } }],
    ['Carrying', { world: { carry } }, `${holds}.`],
    ['Carrying', { world: { carry, derived: { damage: {} } } }, `${holds}.`],
    ['Carrying', { world: { carry, derived: { carry_grams: {} } } }, `${holds}.`, by('carry_grams', 'how much')], // prettier-ignore
    ['Fights', { world: { derived: { damage: {} } } }],
    ['Fights', fight(swing), `With bare hands the player swings once a round. Each swing hits ${hits} of the time, for ${hurts}.`, flee], // prettier-ignore
    ['Fights', fight({ chance: 0, damage_min: 2, damage_max: 2, attacks: 2 }, { carry_grams: {} }), `With bare hands the player swings [twice](${at('attacks')}) a round. Each swing hits [0%](${at('chance')}) of the time, for [2](${at('damage_min')}) damage.`, flee], // prettier-ignore
    ['Fights', fight(swing, { damage: {} }), `With bare hands the player swings once a round. Each swing hits ${hits} of the time, for ${hurts}.`, by('damage', 'how hard'), flee], // prettier-ignore
    ['Fights', fight(swing, { hit_chance: {} }), `With bare hands the player swings once a round. Each swing hits ${hits} of the time, for ${hurts}.`, by('hit_chance', 'how often it hits'), flee], // prettier-ignore
    ['Fights', fight({ ...swing, skill: 'fists' }, { damage: { terms: [{ skill: 'blade' }] } }), `With bare hands the player swings once a round. Each swing hits ${hits} of the time, for ${hurts}.`, `A win with them trains [fists](${at('skill')}).`, flee], // prettier-ignore
    ...([[3, '3 moves'], [1, '1 move']] as const).map(([queue, said]): (typeof cases)[0] => // prettier-ignore
      ['Fights', { world: { combat: { queue, flee_multiplier: 3, player_attack: swing } } }, `With bare hands the player swings once a round. Each swing hits ${hits} of the time, for ${hurts}.`, `The player can line up [${said}](world.combat.queue).`, flee]), // prettier-ignore
    ['Death', {}],
    ['Death', { world: { death: { shrine: 'shrine', restore: { hp: 5, mv: 0 } } } }, `${wakes} with [5 HP](${back}.hp) and [0 MV](${back}.mv).`], // prettier-ignore
    ['Death', { world: { death: { shrine: 'shrine', restore: {}, revival: { seconds: 1 } } } }, `${wakes}.`, 'The words they read before they wake show for [1 second](world.death.revival.seconds).'], // prettier-ignore
    ['Death', { world: { death: { shrine: 'shrine', player_corpse_decay: 1 } } }, `${wakes}.`], // prettier-ignore
    ['Death', { world: { death: { shrine: 'shrine', wake_after: 10800, player_corpse_decay: 10801 } } }, `${wakes}.`, later], // prettier-ignore
    ['Death', { world: { death: { shrine: 'shrine', wake_after: 10800, player_corpse_decay: 10800 } } }, `${wakes}.`, later, 'What they leave behind lasts [3 hours](world.death.player_corpse_decay), so it is gone when they wake.'], // prettier-ignore
    ['Death', { world: { death: { shrine: 'shrine', narration: { woke: 'w' } } } }, `${wakes}.`, 'In the words as they wake, {place} is the room where the body lies.'], // prettier-ignore
    ['Death', { world: { death: { shrine: 'shrine', wake_after: 10800, player_corpse_decay: 10800, narration: { woke: 'w' } } } }, `${wakes}.`, later, 'What they leave behind lasts [3 hours](world.death.player_corpse_decay), so it is gone when they wake.'], // prettier-ignore
  ];
  const v = (text: unknown, ...path: unknown[]) => `[${text}](${path.join('.')})`;
  const named = (kind: string, key: string) => (kind === 'room' ? `the ${key}` : key);
  for (const [name, doc, ...said] of cases) {
    const say = SECTIONS.find(([n]) => n === name)![1];
    const told = say(doc, v as never, named as never).filter((p) => p.length);
    assert.deepEqual(told.map((p) => p.join('')), said, `${name} ${JSON.stringify(doc)}`); // prettier-ignore
  }
});

// Breaks: a box with nothing to do in Everything else: the one clock there is, or `Pools they wake with` over no pool; one
// with a pool still to give hidden; the Facts row on a page whose only line leads to Facts.
test('Everything else draws no box with nothing to do, and leads straight to Facts', async () => {
  const time_policy = { profile: 'real_elapsed', rate: 50 };
  const death = { shrine: 'hall', restore: { hp: 5, mv: 5 } };
  opened.clear();
  opened.add('cartridge.json rest').add('cartridge.json:["world","death"]');
  const facts = { 'facts.json': { facts: { met: {} } } };
  let s = await page({ ...CART, time_policy, world: { death } }, facts);
  show('Time and weather');
  assert.deepEqual([s.has(['time_policy']), s.has(['time_policy', 'profile'])], [true, false]);
  show('Combat and death');
  assert.deepEqual([s.has(['world', 'death']), s.has(['world', 'death', 'restore'])], [true, false]); // prettier-ignore
  const { open } = known;
  const opens: string[] = [];
  known.open = (id) => void opens.push(id);
  await s.press('1 fact');
  known.open = open;
  assert.deepEqual(opens, ['facts']);
  s = await page({ ...CART, world: { death: { shrine: 'hall', restore: { hp: 5 } } } });
  assert.ok(s.has(['world', 'death', 'restore']), 'one pool is still to give');
});

// Breaks: an ending begun with no line, which the compiler refuses, or with words the owner did not write.
test('Add starts an ending with one line to write, each line under its own pencil', async () => {
  opened.clear();
  opened.add('cartridge.json rest').add('cartridge.json adds');
  let s = await page({ ...CART, world: {} });
  posts.length = 0;
  s.drawn().find((n) => n?.key?.match?.(/^add ending /)).props.onPress(); // prettier-ignore
  await settle();
  const line = 'ending.afterword.0'; // both in the one change, so that one Undo takes back both
  assert.deepEqual(posts.splice(0), [{ path: [line], value: '~' }, { path: ['world', 'ending'], value: { afterword: [line] } }]); // prettier-ignore
  opened.clear();
  const text = { a: 'One.', b: 'Two.', c: '~' };
  s = await page({ ...CART, world: { ending: { afterword: ['a', 'b', 'c'] } } }, { 'text.json': text }); // prettier-ignore
  const box = (i: number) => s.has(['world', 'ending', 'afterword', i as never]);
  assert.deepEqual([0, 1, 2].map(box), [false, false, true], 'a line still to write stands open');
  assert.equal(s.drawn().filter((n) => n?.key === 'Ending').length, 1, 'one heading over them all');
  await s.press('Edit afterword line 2');
  assert.deepEqual([0, 1, 2].map(box), [false, true, true]);
});

// Breaks: a second afterword line only from the list deep in Everything else, offered with no ending, or
// as two gestures, so that one Undo leaves the list naming no line (loka-mgcff.35).
test('Add gives an ending one more line, one Undo takes it back', async () => {
  const more = async (world: object, text = {}) => {
    opened.clear();
    opened.add('cartridge.json adds');
    const s = await page({ ...CART, world }, { 'text.json': text });
    return { chip: s.drawn().find((n) => n?.key === 'add afterword line') };
  };
  assert.equal((await more({})).chip, undefined);
  const { chip } = await more({ ending: { afterword: ['a'] } }, { a: 'One.' });
  const undoes: number[][] = [];
  onSaved((ids) => undoes.push(ids));
  posts.length = 0;
  (chip.props.onPress(), await settle());
  const line = 'ending.afterword.1';
  assert.deepEqual(posts.splice(0), [{ path: [line], value: '~' }, { path: ['world', 'ending', 'afterword', 1], value: line }]); // prettier-ignore
  assert.equal(undoes.at(-1)!.length, 2, 'both are taken back');
});

// Breaks: the number of moves not offered by Add to it in a world of fights that says none, offered in one without fights
// or with moves, its list left open or its box shut once it is added, an empty box
// where that is refused or undone, or its number drawn again under Everything else.
test('Add to it lets a world of fights have moves, and its sentence then opens how many', async () => {
  const at = ['world', 'combat', 'queue'];
  const combat = { flee_multiplier: 2, player_attack: { chance: 40, damage_min: 1, damage_max: 1 } }; // prettier-ignore
  const draw = async (world: Node) => {
    opened.clear();
    opened.add('cartridge.json adds').add('cartridge.json rest').add('cartridge.json:["world","combat"]'); // prettier-ignore
    show('Combat and death');
    const s = await page({ ...CART, world });
    return { s, add: s.drawn().find((n) => n?.key === `add queue cartridge.json:["+",${at.map((k) => `"${k}"`)}]`) }; // prettier-ignore
  };
  assert.ok(!(await draw({})).add);
  const without = await draw({ combat });
  assert.ok(!without.s.drawn().some((n) => /line up/.test(words(n))));
  posts.length = 0;
  (without.add.props.onPress(), await settle());
  assert.deepEqual(posts.splice(0), [{ path: at, value: 1 }]);
  assert.ok(!opened.has('cartridge.json adds'), 'the list shuts');
  const open = [...opened].filter((k) => k.startsWith('tray '));
  assert.deepEqual(open, ['tray cartridge.json:["Fights","","world","combat","queue"] talk']);
  const empty = without.s.drawn().some((n) => n?.key === 'picker' && !n.props.children);
  assert.ok(!empty, 'refused or undone, no empty box');
  const { s, add } = await draw({ combat: { ...combat, queue: 3 } });
  assert.deepEqual([!!add, s.has(at)], [false, false]);
  await s.press('Edit fights');
  await s.press('3 moves');
  assert.ok(s.has(at));
});

// Breaks: a wait after dying offered in a world with no clock, or its clock taken away from under it: neither world runs
// (death.ex `waking`).
// Also breaks: Add starting it at the schema's least, a second, or at hours of another length than the world's.
test('a wait after dying needs a clock, which cannot go while there is one', async (t) => {
  const time_policy = { profile: 'real_elapsed', rate: 50 };
  const death = { shrine: 'hall', restore: { hp: 5, mv: 5 } };
  const add = 'add wake_after cartridge.json:["world","death","+"]';
  const offer = async (doc: Node) => {
    opened.clear();
    opened.add('cartridge.json rest').add('cartridge.json:["world","death"]').add('cartridge.json:["world","death","+"]'); // prettier-ignore
    show('Combat and death');
    const s = await page({ ...CART, ...doc });
    return { s, at: s.drawn().find((n) => n?.key === add) };
  };
  posts.length = 0;
  const none = await offer({ world: { death } });
  assert.equal(called(none.at), 'They wake aftera wait after dying needs How time passes');
  t.after(() => give(undefined as never));
  for (const [calendar, value] of [
    [undefined, 10800],
    [{ units_per_hour: 100 }, 300],
  ] as const) {
    give({ canon: () => ({ calendar, manifest: { time_policy } }) } as never);
    (await offer({ time_policy, world: { death } })).at.props.onPress();
    await settle();
    assert.deepEqual(posts.splice(0), [{ path: ['world', 'death', 'wake_after'], value }]);
  }
  const held = await page({ ...CART, time_policy, world: { death: { ...death, wake_after: 60 } } });
  opened.add('cartridge.json:["time_policy"]');
  show('Time and weather');
  await held.press('Remove how time passes');
  assert.deepEqual([posts.length, refused()], [0, 'a wait after dying needs How time passes']);
});

// Breaks: real time said beside the wait after dying, which takes none, or lost beside the corpse's time, which passes.
test('the box of the wait after dying says no real time', async () => {
  const death = { shrine: 'hall', wake_after: 10800, player_corpse_decay: 21600 };
  opened.clear();
  opened.add('cartridge.json:["world","death"]');
  show('Combat and death');
  const time_policy = { profile: 'real_elapsed', rate: 50 };
  const s = await page({ ...CART, time_policy, world: { death } });
  for (const said of ['Edit death', '3 hours']) {
    const at = s.drawn().find((n) => n?.props?.onPress && called(n) === said);
    at.props.onPress({ stopPropagation() {} });
    await settle();
  }
  const boxes = s.drawn().filter((n) => n?.props?.onChangeText);
  assert.ok(boxes.some((n) => n.props.defaultValue === '3 hours'));
  const real = s.drawn().filter((n) => / of real time\.$/.test(words(n)) && n.props?.['aria-live']);
  assert.deepEqual(real.map(words), ['About 7 minutes of real time.']);
});

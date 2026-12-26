// The world's settings in parts (settings.tsx).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} } });
await import('./build/Build.tsx'); // the app's registration of the def: sheet
const { aimAt, opened } = await import('./build/formwrite.ts');
const { known } = await import('./build/known.ts');
const { story } = await import('./build/room.tsx');
const { NAMES, partOf, show } = await import('./build/settings.tsx');
const { SECTIONS } = await import('./build/settingssaid.ts');
const { sheets } = await import('./build/sheet.tsx');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r, 2));

type Node = Record<string, any>;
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
  opened.add('cartridge.json rest');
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
    s = await page({ ...CART, world });
    s.drawn().find((n) => n?.key === remove).props.onPress(); // prettier-ignore
    await settle();
    assert.deepEqual(writes(), [[gone, true]]);
  }
});

// Breaks: a number of another field, unit or default in a sentence, or a press that opens another field. Each value is
// `[as said](the field it opens)`. A game hour is 3600 units and a day 24 of them unless the calendar says; `rate` is the
// calendar's units in a real second; no `attacks` is one swing (combat/swings.ts); the attributes in `derived` add to the chance and to
// both damages (combat/round_attack.ts).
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
    ['Death', {}],
    ['Death', { world: { death: { shrine: 'shrine', restore: { hp: 5, mv: 0 } } } }, `${wakes} with [5 HP](${back}.hp) and [0 MV](${back}.mv).`], // prettier-ignore
    ['Death', { world: { death: { shrine: 'shrine', restore: {}, revival: { seconds: 1 } } } }, `${wakes}.`, 'The words they read before they wake show for [1 second](world.death.revival.seconds).'], // prettier-ignore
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
  const facts = { 'facts.json': { facts: {} } };
  let s = await page({ ...CART, time_policy, world: { death } }, facts);
  show('Time and weather');
  assert.deepEqual([s.has(['time_policy']), s.has(['time_policy', 'profile'])], [true, false]);
  show('Combat and death');
  assert.deepEqual([s.has(['world', 'death']), s.has(['world', 'death', 'restore'])], [true, false]); // prettier-ignore
  const { open } = known;
  const opens: string[] = [];
  known.open = (id) => void opens.push(id);
  await s.press('Facts');
  known.open = open;
  assert.deepEqual(opens, ['facts']);
  s = await page({ ...CART, world: { death: { shrine: 'hall', restore: { hp: 5 } } } });
  assert.ok(s.has(['world', 'death', 'restore']), 'one pool is still to give');
});

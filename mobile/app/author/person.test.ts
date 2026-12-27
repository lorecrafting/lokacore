// A person's own page (author/build/person.tsx, captions.ts, schedule.tsx, combat.tsx): their fields in plain
// words in the part that holds them, the Adds they lack, and what stands with a shop, a service and a spawn.
// size: allow 543, a person's page and its sentences share one mocked world
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

const PART = 'loka-build-part'; // which part stands open (thing.tsx)
let side = '';
Object.assign(globalThis, {
  addEventListener() {},
  localStorage: { getItem: () => null, setItem() {} },
  sessionStorage: {
    getItem: (k: string) => (k === PART && side) || null,
    setItem: (k: string, id: string) => void (k === PART && (side = id)),
  },
  fetch: async () => new Response('{}'), // the Hold
});
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { wire } = await import('./build/roomedit.tsx');
const { opened } = await import('./build/formwrite.ts');
const { sheets } = await import('./build/sheet.tsx');
const { ownCaption } = await import('./build/captions.ts');
const { personSaid } = await import('./build/personsaid.ts');
const often = (n: number) => ({ 1: 'once', 2: 'twice' })[n] ?? `${n} times`;
const { inWords } = await import('./build/itempage.tsx');
const quiet = await import('./build/quiet.tsx');
await import('./build/generic.tsx'); // the import cycle's root

const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
const at = (kind: string, key: string) => `w@1:${kind}/${key}`;
const ref = (kind: string, key: string) => ({
  cartridge_id: 'w',
  cartridge_version: '1',
  kind,
  key,
});
const [HOB, HALL, LOFT, PIE] = [
  at('npc', 'hob'),
  at('room', 'hall'),
  at('room', 'loft'),
  at('item', 'pie'),
];
const FILE = 'npcs/hob.json';
const NAMED = { name: { prose: 'Hob' }, description: { prose: 'Tall.' }, room: 'hall' };
const caps = { schedule: 1, combat: 1, policy: 1, commerce: 1, fact: 1 };

let source: Record<string, unknown>;
let compiled: Record<string, unknown>;
let cart: any;
let canon: object;
let bundle: unknown; // an area's one file
let writes: { path: unknown[]; value?: unknown }[][] = [];
let opens: string[] = [];
const settle = () => new Promise((r) => setTimeout(r, 5));
const api = async (path: string, sent?: any): Promise<[number, any]> => {
  if (sent) return (writes.push(sent.ops), [200, { id: writes.length }]);
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) return [200, { $defs: defs, $ref: `#/$defs/source.${dir}` }];
  if (path.startsWith('/users')) return [200, []];
  const file = decodeURIComponent(/file=(.*)$/.exec(path)?.[1] ?? '');
  const area = file.startsWith('areas/');
  const doc = file === FILE ? source : area ? bundle : file === 'cartridge.json' ? cart : {};
  return [
    200,
    {
      bytes: JSON.stringify(doc),
      sha256: 'S',
      kind: file === FILE ? 'npcs' : area ? 'areas' : file.replace('.json', ''),
    },
  ];
};
beforeEach(() => {
  [writes, opens, side] = [[], [], ''];
  source = structuredClone(NAMED);
  compiled = { room: ref('room', 'hall') };
  cart = { requires: { capabilities: caps }, world: { combat: { narration: {} } } };
  opened.clear();
  wire(
    api,
    () => {},
    () => {},
  );
  const service = (name: string, price: number) => ({
    name,
    price,
    currency: ref('resource', 'pennies'),
  });
  canon = {
    ...{ manifest: {}, lock: {}, npcs: { [HOB]: compiled } }, // no clock, and no wait
    services: { [at('service', 'mend')]: service('Mending', 3), [at('service', 'sweep')]: service('Sweeping', 1) }, // prettier-ignore
    populations: { [at('population', 'hobs')]: { home: ref('room', 'loft') } },
    replenish: { [at('replenish', 'shelf')]: { items: [ref('item', 'pie')] } },
  };
  give({
    canon: () => canon,
    here: () => 'hall',
    game: { text: (k: string) => k, view: () => ({ view: { entities: [] } }) },
  } as never);
  const room = (key: string, title: string) => ({
    ref: at('room', key),
    key,
    title,
    file: `rooms/${key}.json`,
    exits: [],
  });
  Object.assign(known, {
    redraw() {},
    api,
    open: (id: string) => opens.push(id),
    here: () => 'hall',
    rooms: [room('hall', 'The Hall'), room('loft', 'The Loft')],
    nodes: [HOB, HALL, LOFT, PIE].map((r) => ({ kind: /:(\w+)\//.exec(r)![1], ref: r })),
    files: {
      [HOB]: FILE,
      [at('service', 'mend')]: 'services/mend.json',
      [at('population', 'hobs')]: 'populations/hobs.json',
      [at('replenish', 'shelf')]: 'replenish/shelf.json',
    },
    story: {
      names: { [HOB]: 'Hob', [PIE]: 'a pie' },
      homes: { [at('replenish', 'shelf')]: { at: HOB } },
      graph: { nodes: [], edges: [{ from: at('population', 'hobs'), to: HOB, path: '.npc' }] },
    },
  });
});
const drawn = () => sheets.npc!.body('hob');
const buttons = () => nodes(drawn()).filter((n) => /button|link/.test(n.props?.accessibilityRole));
const labels = () => buttons().map(words);
const press = async (label: string) => {
  const b = buttons().find((n) => [words(n), n.props.accessibilityLabel].includes(label));
  assert.ok(b, `${label} among ${labels().join(' | ')}`);
  b.props.onPress({ stopPropagation() {} });
  await settle();
};
/** The page with `part` open under Everything else, or with what may be added, once its file, schema and the world's modules are read. */
const page = async (part = '') => {
  side = `npc:hob:${part}`;
  opened.add(`${FILE} ${part ? 'rest' : 'adds'}`);
  known.files = { ...known.files }; // a new /story: each file is read again
  for (let i = 0; i < 4; i++) (drawn(), await settle());
  return words(drawn());
};
const inputs = () => nodes(drawn()).filter((n) => n.props?.onChangeText);

// Breaks: an hour or a case shown by its engine shape or a raw key; where an hour sends them typed, not picked; the words
// told as they leave offering rooms; an hour just added or moved shut again.
test('a schedule reads as hours, rooms and cases', async () => {
  const day = { 6: ref('room', 'hall') };
  compiled.daily_schedule = day;
  const late = {
    room: 'loft',
    goal: 'hob.goes', // a text key, its words not written yet
    when: { op: 'fact_compare', fact: 'fog', equals: true },
  };
  source.daily_schedule = { 6: 'hall', 20: [late, 'hall'] };
  await page('Schedule');
  assert.ok(!labels().includes('Goes to'), 'an hour is one line until pressed');
  await press('From 6: The Hall');
  await press('From 20: The Loft, if fog is yes; otherwise: The Hall');
  const said = words(drawn());
  for (const w of [
    'From',
    'Goes to',
    'It depends',
    'The Loft, if fog is yes',
    'Otherwise: The Hall',
  ])
    assert.ok(said.includes(w), `${w} in ${said}`);
  assert.doesNotMatch(said, /room key|room ref|daily_schedule|cases/);
  assert.match(said, /a change takes hold at the next one/);
  const loft = buttons().filter((n) => words(n) === 'The Loft'); // its name, never its key
  assert.equal(loft.length, 3, 'a room to pick for 6:00, and for each case');
  const goal = inputs().find((n) => n.props.placeholder === 'Unwritten: Words as they leave');
  assert.ok(goal, 'the words are typed');
  const open = (h: string) => opened.has(`${FILE}:${JSON.stringify(['daily_schedule', h, '#'])}`);
  const six = inputs().find((n) => n.props.accessibilityLabel === 'hour 6')!;
  (six.props.onChangeText('7'), six.props.onBlur(), await settle());
  await press('Add hour');
  assert.deepEqual([open('7'), open('0'), open('9')], [true, true, false], 'shut on the author');
  writes = [];
  await press('Remove schedule');
  assert.deepEqual(writes, [[{ path: ['daily_schedule'], delete: true }]]);
});

// Breaks: an Add missing for a part they lack or offered for one they have; one not opening its part; a schedule started
// with no hour, or away from where they start; one offered on a person whose parent may have it.
test('Add gives the parts they lack, and opens each', async () => {
  compiled.hp = { maximum: 8 };
  source.hp = { minimum: 0, maximum: 8, start: 8, gain: 0 };
  await page();
  const adds = () => labels().filter((l) => /^(schedule|combat|attitude)$/i.test(l));
  assert.deepEqual(adds(), ['Schedule', 'Attitude']);
  await press('Schedule');
  assert.deepEqual(writes, [[{ path: ['daily_schedule'], value: { 0: 'hall' } }]]);
  assert.equal(side, 'npc:hob:Schedule');
  delete source.room;
  await page();
  const none = nodes(drawn()).find((n) => words(n).startsWith('Schedule'))!;
  assert.match(words(none), /place the NPC in a room first/);
  source = { ...NAMED, extends: 'folk' };
  await page();
  assert.deepEqual(adds(), []);
});

// Breaks: a fight or a schedule written for someone who leads a patrol, which the compiler refuses (patrol.ex:81-90), or
// silence about why not; either lost for someone who leads none.
test('someone who leads a patrol is given no fight and no schedule', async () => {
  const led = (npc: string) =>
    (canon = {
      ...canon,
      quests: { [at('quest', 'round')]: { patrol: { npc: ref('npc', npc) } } },
    });
  led('hob');
  await page();
  const dims = nodes(drawn()).filter((n) => n.props?.accessibilityState?.disabled);
  assert.deepEqual(dims.map(words), [
    'Schedulenot for someone who leads a patrol',
    'Combatnot for someone who leads a patrol',
  ]);
  assert.ok(labels().includes('Attitude'));
  led('ann');
  await page();
  await press('Combat');
  assert.equal(writes.length, 1);
});

// Breaks: a fight's fields folded or by their engine names; its Adds missing; a world with no combat silent about why
// there is no attack to add; an attitude counted as a fight, or lost for a person with none.
test('a fight and an attitude are parts of their own, in plain words', async () => {
  compiled.hp = { maximum: 8 };
  compiled.disposition = { hostile: {} };
  source.hp = { minimum: 0, maximum: 8, start: 8, gain: 0 };
  source.disposition = { hostile: { op: 'fact_compare', fact: 'fog', equals: true } };
  let said = await page('Combat');
  assert.match(said, /Combat: 8 hit points.*Hit points.*Highest.*Regains each hour/);
  assert.ok(labels().includes('＋ Add attack') && labels().includes('＋ Add immunities'));
  assert.doesNotMatch(said, /needs fights/);
  assert.match(await page('Attitude'), /Attitude: can be hostile.*Hostile if.*fog/);
  cart = { requires: { capabilities: { policy: 1 } } }; // no combat at all, as a new game
  said = await page('Combat');
  assert.match(said, /needs fights in this game\. Turn on/);
  assert.ok(!labels().includes('＋ Add attack'));
  canon = { ...canon, lock: { capabilities: { schedule: 1 } } }; // the player can wait: turning fights on ends that
  assert.match(await page('Combat'), /this game\. .*the player can no longer wait\. Turn on/);
});

// Breaks: a case added after the room for when none holds, or one of an hour in an area's one file by the engine's words;
// an hour's Remove taking the whole schedule.
test('an added case is one to fill in, and Remove takes one hour', async () => {
  compiled.daily_schedule = { 6: ref('room', 'hall') };
  const late = { room: 'loft', when: { op: 'fact_compare', fact: 'fog', equals: true } };
  source.daily_schedule = { 6: 'hall', 20: [late, 'hall'] };
  await page('Schedule');
  await press('From 20: The Loft, if fog is yes; otherwise: The Hall');
  await press('Add case');
  const blank = { room: 'hall', when: { op: 'all', items: [] } };
  assert.deepEqual(writes.pop(), [
    { path: ['daily_schedule', '20'], value: [late, blank, 'hall'] },
  ]);
  const hour = nodes(drawn()).find((n) => n.key === `remove ${FILE}:["daily_schedule","20","#"]`)!;
  (hour.props.onPress(), await settle());
  assert.deepEqual(writes, [[{ path: ['daily_schedule', '20'], delete: true }]]);
  // someone kept in an area's one file reads and writes the same
  const file = 'areas/keep.json';
  bundle = { npcs: { ann: { ...NAMED, daily_schedule: { 20: [late, 'hall'] } } } };
  const area = () => sheets.def.body(file);
  const day = ['npcs', 'ann', 'daily_schedule', '20'];
  for (let i = 1; i <= day.length; i++) opened.add(`${file}:${JSON.stringify(day.slice(0, i))}`);
  for (let i = 0; i < 4; i++) (area(), await settle());
  assert.match(words(area()), /Goes to.*It depends/);
  const otherwise = nodes(area()).find(
    (n) => n.key === `picks ${file}:${JSON.stringify([...day, 1])}`,
  );
  assert.match(words(otherwise), /The Loft/, 'a room to pick, not to type');
  const add = nodes(area()).find((n) => words(n) === 'Add case' && n.props?.onPress)!;
  (add.props.onPress(), await settle());
  assert.deepEqual(writes.pop(), [{ path: day, value: [late, blank, 'hall'] }]);
});

// Breaks: a hostile person with an attack left without the line said as they attack, which the compiler refuses; one the
// author wrote dropped or overwritten; an unwritten one left once they no longer fight.
test('the words as they attack come with a hostile fighter, and go unless written', async () => {
  const attack = { chance: 50, damage_min: 1, damage_max: 2 };
  const [hostile, engage] = [{ op: 'fact_compare', fact: 'fog', equals: true }, { prose: '~' }];
  compiled.hp = { maximum: 8 };
  compiled.disposition = {};
  source.hp = { minimum: 0, maximum: 8, start: 8, gain: 0 };
  source.disposition = { hostile };
  await page('Combat');
  await press('＋ Add attack');
  const attitude = () => writes.pop()!.find((o) => o.path[0] === 'disposition')?.value;
  assert.deepEqual(attitude(), { hostile, engage });
  const gone = async (disposition: object) => {
    [source.attack, source.disposition] = [attack, disposition];
    await page('Attitude');
    const all = nodes(drawn()).filter((n) =>
      /^remove .*\["disposition","hostile"\]/.test(String(n.key)),
    );
    (all[0]!.props.onPress(), await settle());
    return writes.pop();
  };
  assert.deepEqual(await gone({ hostile, engage }), [{ path: ['disposition'], value: {} }]);
  assert.deepEqual(await gone({ hostile, engage: { prose: 'Ha!' } }), [
    { path: ['disposition', 'hostile'], delete: true },
  ]);
  source.disposition = { hostile, engage };
  await page('Attitude');
  const line = nodes(drawn()).find((n) => /^remove .*"engage"\]/.test(String(n.key)))!;
  (line.props.onPress(), await settle());
  assert.deepEqual(
    writes,
    [[{ path: ['disposition', 'engage'], delete: true }]],
    'put back at once',
  );
});

// Breaks: a ware by its place, not its name and prices; a shop's restock in a part away from it.
test('a shop says each ware with its prices, and what restocks it', async () => {
  compiled.shop = { offers: { pie: {} } };
  source.shop = { resource: 'pennies', offers: [{ item: 'pie', buy: 4, sell: 1 }] };
  const said = await page('Shop');
  assert.match(said, /a pie: the player pays 4, gets 1/);
  assert.ok(!labels().includes('Restock: 1'));
  await press('Restock: a pie');
  assert.deepEqual(opens, ['def:replenish/shelf.json']);
});

// Breaks: an area's own file calling each hour `Schedule`, so no hour can be told from another.
test('a field is named alike wherever it is drawn', () => {
  assert.equal(ownCaption('npcs', ['daily_schedule', '6'], 'hall'), 'From 6: The Hall');
  assert.equal(ownCaption('npcs', ['daily_schedule', '6', 1, 'goal']), 'Words as they leave');
  assert.equal(ownCaption('items', ['shop']), undefined);
});

// Breaks: a free service said as `for goods` (#982); a service by its key, without its price, at `1 pennies`, or opening nothing; someone a spawn brings given a schedule to add, or
// no attitude, or no way to that spawn.
test('a service and a spawn each lead to their own', async () => {
  compiled.services = ['mend', 'sweep', 'bless', 'trade'].map((k) => ref('service', k));
  source.services = ['mend', 'sweep', 'bless', 'trade'];
  const none = { price: 0, currency: ref('resource', 'pennies') };
  canon.services[at('service', 'bless')] = { ...none, name: 'Blessing', benefit: { restore: {} } };
  canon.services[at('service', 'trade')] = { ...none, name: 'Trading', benefit: { escrow: {} } };
  await page('Services');
  assert.ok(labels().includes('Blessing, free') && labels().includes('Trading, for goods'), labels().join()); // prettier-ignore
  assert.ok(labels().includes('Sweeping: the price is 1, in pennies'), labels().join());
  await press('Mending, for 3 pennies');
  source = { ...NAMED, spawn_template: true };
  compiled.spawn_template = true;
  assert.match(await page('Placement'), /come by a spawn, so they have no schedule/);
  opened.delete(`${FILE} rest`);
  assert.equal(labels().filter((l) => l === '✎').length, 1); // their words': who they are is all the spawn's
  await press('a spawn'); // leads to where the rest says which
  await press('Spawns in The Loft');
  assert.deepEqual(opens, ['def:services/mend.json', 'def:populations/hobs.json']);
  await page();
  assert.ok(labels().includes('Attitude') && !labels().includes('Schedule'), labels().join());
});

// Breaks: a person's behaviours not said, or no way from one to its rules.
test('a person says their behaviours, each a way to its page', async () => {
  source = { ...source, behaviours: ['walks_out', { behaviour: 'greets', with: { line: 'hi' } }] };
  await page();
  known.story!.behaviours = ['behaviours/walks_out.json', 'areas/a/behaviours/greets.json', 'areas/b/behaviours/greets.json']; // prettier-ignore
  assert.match(words(drawn()), /They have the behaviours walks out and greets\./);
  const link = (name: string) =>
    nodes(drawn()).find((n) => n.props?.accessibilityRole === 'link' && words(n) === name);
  assert.ok(!link('greets'), 'two areas each have one: which it is, no one can say');
  link('walks out').props.onPress({ stopPropagation() {} });
  assert.deepEqual(opens, ['def:behaviours/walks_out.json']);
});

const NONE = { conversations: 0, services: 0, spawned: false };
const namer = (kind: string, v: any) =>
  kind === 'condition' && v?.op ? inWords(v) : String(v?.key ?? v?.prose ?? v);
const told = (d: object, kept = NONE) =>
  personSaid(d, namer, kept)
    .map((s) => s.said.map((p) => (typeof p === 'string' ? p : p.text)).join(''))
    .join(' ');
// Breaks (audit 2026-12-25, finding 5): a value that stands in a list (another name they go by) opening an empty tray, or its
// list folded, one press more away.
test('a value within a list opens the list', async () => {
  source = { ...source, name_variants: [{ when: { op: 'has_item', item: 'pie' }, description: { prose: 'Hob, asleep' } }] }; // prettier-ignore
  await page();
  await press('Edit who they are');
  await press('Hob, asleep');
  assert.ok(
    inputs().some((n) => n.props.defaultValue === 'Hob, asleep'),
    words(drawn()),
  );
});

// Breaks: another name told without when they go by it, which only a press on it then says.
test('another name says when they go by it, and each value opens its own box', async () => {
  const when = { op: 'has_item', item: 'pie' };
  const d = {
    name_variants: [
      { when, description: 'x.asleep' },
      { when, description: 'x.awake' },
    ],
  };
  const said = personSaid(d, namer, NONE).flatMap((s) => s.said);
  assert.match(
    told(d),
    /If [^“]*pie[^“]*, they are called “x\.asleep”\. If .*, they are called “x\.awake”\./,
  );
  assert.deepEqual(
    said.flatMap((p) => (typeof p === 'string' || 'go' in p ? [] : [p.path.join('.')])),
    ['name_variants.0.when', 'name_variants.0', 'name_variants.1.when', 'name_variants.1'],
  );
});

// Breaks: a person of the sample world said with a value missing or a key shown as an object, or a number that a press
// opens at another's field.
test('every person of the sample world is said', () => {
  const root = new URL('../../../cartridges/toolbox_showcase/', import.meta.url);
  const files = globSync('**/npcs/*.json', { cwd: root });
  assert.ok(files.length > 40);
  const bad = files.filter((f) => {
    const d = JSON.parse(readFileSync(new URL(f, root), 'utf8'));
    for (const p of personSaid(d, namer, NONE).flatMap((s) => s.said)) {
      const at = typeof p === 'string' || 'go' in p ? undefined : p.path.reduce((v, k) => v[k], d);
      if (typeof at === 'number')
        assert.equal((p as any).text, (p as any).path.at(-1) === 'attacks' ? often(at) : String(at), f); // prettier-ignore
    }
    return /…|undefined|\[object/.test(told(d));
  });
  assert.deepEqual(bad, []);
});

// Breaks: an hour's rooms out of the order of the day, or the usual one after the one it depends on; a shop their parent
// gives, compiled by item, counted as none; an hour of theirs without the rooms it depends on; one who can never be fought
// said to fight; one a spawn brings not saying so; a wary person said as friendly.
test('who a person is, in sentences', () => {
  const late = { room: 'loft', when: { op: 'all', items: [] } };
  assert.equal(
    told({ daily_schedule: { 20: [late, 'hall'], 6: 'hall', 9: { room: 'yard' } } }),
    'Their day: hall from 6:00, yard from 9:00 and hall or loft from 20:00.',
  );
  assert.equal(
    told({ shop: { offers: { pie: {}, ale: {} } } }, { ...NONE, conversations: 1, services: 2 }),
    'They have 1 conversation, 2 things to sell and 2 services.',
  );
  assert.equal(
    told({ daily_schedule: { 13: 'gate' }, schedule_cases: { 13: [{ room: 'green' }] } }),
    'Their day: gate or green from 13:00.',
  );
  const attack = { chance: 60, damage_min: 1, damage_max: 2, attacks: 2 };
  assert.equal(
    told({ hp: { maximum: 5 }, attack }, { ...NONE, spawned: true }),
    'They come by a spawn. They have 5 hit points and can fight: they strike twice a round, they hit 60% of the time and do 1 to 2 damage.',
  );
  assert.deepEqual(
    [{ hp: { maximum: 1 }, attack, unattackable: true }, { unattackable: true }, { attack }].map(
      (d) => told(d),
    ),
    [
      'They have 1 hit point and cannot be attacked.',
      'They cannot be attacked.',
      'They have no hit points, so nobody can fight them.',
    ],
  );
  const dispositions = [
    { hostile: 'fog', friendly: 'sun', attacks_on_arrival: true },
    { friendly: 'sun', arrest: { to: 'cell' } },
    { refuse: 'no' },
  ];
  assert.deepEqual(
    dispositions.map((disposition) => told({ disposition })),
    [
      'They are hostile when fog and friendly when sun. They attack when they walk in.',
      'They are friendly when sun. They arrest the player and take them to cell.',
      'They are wary of the player.',
    ],
  );
});

// Breaks: a condition counted where the count is false: a group within a group, or a `not` over one (its opposite); a `not`
// over a single line lost.
test('a condition is counted only where the count says it truly', () => {
  const is = (fact: string) => ({ op: 'fact_compare', fact, equals: true });
  const group = (op: string, ...items: object[]) => ({ op, items });
  const not = (item: object) => ({ op: 'not', item });
  const [a, b, c] = [is('fog'), is('rain'), is('snow')];
  const cases: [object, string][] = [
    [a, 'fog is yes'],
    [group('all', a), 'fog is yes'],
    [group('all', a, not(b)), '2 things are true'],
    [group('any', a, b, c), 'one of 3 things is true'],
    [group('any', group('all', a, b), group('all', b, c)), 'a longer condition holds'],
    [group('all', a, group('any', b, c)), 'a longer condition holds'],
    [group('all', group('any', a, b), c), 'a longer condition holds'],
    [group('all', group('any', a), c), 'a longer condition holds'],
    [not(group('any', a, b)), 'a longer condition holds'],
    [not(group('all', a, b)), 'a longer condition holds'],
    [not(group('any', a)), 'a longer condition holds'],
  ];
  assert.deepEqual(
    cases.map(([v]) => inWords(v)),
    cases.map(([, said]) => said),
  );
  // Breaks (#982): a fact with a meaning said by its key, or one whose meaning is the engine's own said with a key in it
  const facts = [['fog', 'The fog is in'], ['rain', "Scene rain_1's line"]].map(([key, meaning]) => ({ ref: `w@1:fact/${key}`, key, meaning })); // prettier-ignore
  known.story = { ...known.story, facts } as never;
  assert.deepEqual([a, b].map(inWords), ['The fog is in is yes', 'rain is yes']);
});

// Breaks: a long value held on one line past a phone's edge while it is only read.
test('a sentence at rest is plain words, which wrap', () => {
  const said = ['Called “', { text: 'a long name', key: 'n', open: false, press() {} }, '”.'];
  const parts = (editing: boolean) => nodes(quiet.sentence(said, editing)).length;
  assert.equal(words(quiet.sentence(said, false)), 'Called “a long name”.');
  assert.equal(words(quiet.sentence(said, true)), 'Called “a long name”.');
  assert.ok(parts(false) === 1 && parts(true) > 1);
});

// Breaks (loka-mgcff.11): a name that leads drawn as a button, which the web lays out as a box: one that wraps
// leaves the full stop after it at the far edge.
test('a name that leads is a link within its line', () => {
  const role = (v: object, editing: boolean) =>
    nodes(quiet.sentence([{ text: 'fog', key: 'n', open: false, press() {}, ...v }], editing))
      .map((n) => n.props?.accessibilityRole)
      .filter(Boolean);
  assert.deepEqual(role({ leads: true }, false), ['link']);
  assert.deepEqual(role({}, true), ['button'], 'a value being changed opens in place');
});

// Breaks (loka-mgcff.5): a press on a word of the condition in a value's box shutting the box, so it cannot be changed there.
test('a condition is changed in the box its value opens', async () => {
  compiled.disposition = { hostile: {} };
  source.disposition = { hostile: { op: 'fact_compare', fact: 'fog', equals: true } };
  await page();
  opened.clear();
  await press('Edit who they are');
  await press('fog is yes');
  const was = labels().length;
  await press('and…');
  assert.ok(labels().includes('and…') && labels().length > was, labels().join());
});

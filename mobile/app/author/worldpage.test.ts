// size: allow 619, eight kinds' pages are read and pressed over one mocked /story
// A spawn's, a transport's, a building's, a liquid's, a bleed's, a service's, a door's, a topic's, an area's and a pattern's own
// page (loka-mgcff.9, .23; author/build/worldpage.tsx, servicepage.tsx, area.tsx, patterns.tsx): each says only what the game does, and every field is still in reach.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: () => {} } });
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx'); // the app's registration of the def: sheet
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { aimAt, opened: folds } = await import('./build/formwrite.ts');
const { things, whose } = await import('./build/things.ts');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r));
const none = () => {};
const KEY = { op: 'has_item', item: 'key' };
const SHOWN = { applied: 'cut', refreshed: 'anew', tick: 'drip', expired: 'heal' };
/** One of each kind with every field, but a spawn's chance: the kernel takes no floor with it. */
const WHOLE = {
  barriers: { name: 'gate', initial: 'locked', keywords: ['gate', 'bars'], key_item: 'key', opens_when: KEY, opens_reason: 'worn', closes_when: KEY, closes_reason: 'plain', tags: ['iron'] }, // prettier-ignore
  bleeds: { duration: 60, hp_loss: 1, tick_every: 6, narration: SHOWN },
  liquids: { name: 'ale', applies: ['merry'], cures: ['chill'], drink_amount: 1, resource: 'hp', amount: 2, grams_per_unit: 1, unit_label: 'cups' }, // prettier-ignore
  populations: { npc: 'bram', area: ['hall', 'yard'], home: 'hall', cap: 3, day_target: 1, night_target: 2, night_start: 20, night_end: 6, replacement_delay: 60, wander_interval: 60, birth_when: KEY, wander_when: KEY, floor: 1, item: 'key', corpse: 'body', pack: { assist: true }, scavenge: { chance: 5, narration: 'cut' }, sight: 'day', hunts: ['flock'], member_role: 'prey', trail: 'spoor', walks: true }, // prettier-ignore
  services: { provider: 'bram', action: 'buy', name: 'ride', narration: 'cut', currency: 'coin', price: 3, benefit: { op: 'entitlement', fact: 'paid', escrow: { items: ['key', 'pole'], quantity: 2, custody: 'yard', output: 'boat', ready_after: 3600 } } }, // prettier-ignore
  structures: { name: 'hut', description: 'plain', variants: [{ when: KEY, description: 'worn' }], locks: { enter: KEY, enter_reason: 'plain' }, ruin: 'fallen', weathering: 'new', max_per_owner: 1, tags: ['shelter'] }, // prettier-ignore
  topics: { name: 'hut', fact: 'heard', used_when: KEY },
  transports: { room: 'hall', detail: 'cart', destination: 'yard', reverse: 'back', fare: 5, currency: 'coin', recipient: 'bram', recovery_rooms: ['hall'], name: 'ride', narration: 'cut', action: 'board' }, // prettier-ignore
} as const;
type Kind = keyof typeof WHOLE;
const KINDS = Object.keys(WHOLE) as Kind[];
/** What each must have (schemas/source/*.schema.json). */
const NEEDED: Partial<Record<Kind, string>> = {
  barriers: 'name initial keywords',
  liquids: 'name unit_label grams_per_unit drink_amount',
  populations: 'npc area home cap day_target night_target night_start night_end wander_interval replacement_delay corpse', // prettier-ignore
  structures: 'name description',
};
const TEXT = Object.fromEntries('hut ale cups gate plain worn ride cut anew drip heal'.split(' ').map((k) => [k, k])); // prettier-ignore
const files = new Map<string, unknown>();
const ref = (kind: string, key: string) => `w@1:${kind}/${key}`;
const ROOMS = 'hall yard mill lane loft'.split(' ');
const NAMES: Record<string, string> = {
  ...{ [ref('npc', 'bram')]: 'Old Bram', [ref('item', 'key')]: 'a key' },
  ...{
    [ref('item', 'body')]: 'the body of {victim}',
    [ref('transport', 'my_transport')]: 'the cart home',
  },
};
const NODE = { barriers: 'barrier', services: 'service', topics: 'topic', bleeds: 'bleed', liquids: 'liquid', populations: 'population', structures: 'structure', transports: 'transport' }; // prettier-ignore
/** Where each kind's one thing is kept, by ref; it is called by the file's key. */
const HOMES: Record<string, string> = Object.fromEntries(KINDS.map((k) => [ref(NODE[k], `my_${NODE[k]}`), `${k}/my_${NODE[k]}.json`])); // prettier-ignore
const writes: any[] = [];
let used: object[] = []; // what names a file, as the author server tells it
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (writes.push(sent), [200, { id: 1 }]);
  if (path === '/story') {
    const all = [...Object.keys(NAMES), ...Object.keys(HOMES)].map((r) => ({ ref: r, kind: /:(\w+)\//.exec(r)![1] })); // prettier-ignore
    return [200, { map: [], graph: { nodes: all, edges: [] }, names: NAMES, files: { ...HOMES } }];
  }
  if (path === '/templates') return [200, []];
  if (path.startsWith('/users?')) return [200, used];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1] ?? '');
  return files.has(file)
    ? [
        200,
        {
          bytes: JSON.stringify(files.get(file)),
          sha256: 'S',
          kind: file.replace(/^areas\/\w+\//, '').split(/[/.]/)[0],
        },
      ]
    : [404, null];
}
const went: string[] = [];
/** The game runs a build of these definitions. */
const runs = (built: object) =>
  give({ canon: () => built, here: () => 'hall', game: { text: () => undefined } } as never);
runs({});
beforeEach(() => (folds.clear(), void went.splice(0), (used = [])));

let n = 0;
type Page = Awaited<ReturnType<typeof page>>;
/** `doc` opened as a file of `kind`; a world with the policy module, for the conditions. */
async function page(kind: string, doc: object, file = `${kind}/p${n++}.json`, capabilities = {}) {
  files.set('cartridge.json', { requires: { capabilities }, time_policy: { rate: 50 } });
  files.set('text.json', TEXT);
  story(api, none, none, none);
  await settle();
  known.open = (id) => void went.push(id);
  files.set(file, doc);
  for (let i = 0; i < 5; i++) (sheets.def.body(file), await settle());
  return drawn(file, () => sheets.def.body(file));
}
function drawn(file: string, body: () => unknown) {
  const all = () => nodes(body());
  const buttons = () => all().filter((x) => /button|link/.test(x.props?.accessibilityRole));
  const named = (x: any) => x.props.accessibilityLabel ?? words(x);
  const says = () => all().filter((x) => x.type === 'Text').map(words).join(' | '); // prettier-ignore
  return {
    ...{ file, all, says, labels: () => buttons().map(named) },
    press: async (label: string) => {
      const b = buttons().find((x) => named(x) === label || words(x) === label);
      assert.ok(b, `no ${label}: ${says()}`);
      (b.props.onPress({ stopPropagation: none }), await settle());
    },
  };
}

/** The fields of `p` whose box is on the page after each pencil, each value of a sentence and Everything else. */
async function reached(p: Page) {
  const seen = new Set<string>();
  const look = () => {
    for (const { key } of p.all()) {
      const field = String(key).startsWith(`${p.file}:[`) && /\["(\w+)"/.exec(String(key));
      if (field) seen.add(field[1]!);
    }
  };
  for (const pencil of p.labels().filter((l) => l.startsWith('Edit '))) {
    folds.clear();
    await p.press(pencil);
    look();
    const values = () => p.all().filter((x) => /^\d+ tray /.test(String(x.key)));
    for (const key of values().map((x) => x.key)) {
      const value = values().find((x) => x.key === key);
      const press = [value, ...nodes(value)].find((x) => x?.props?.onPress);
      assert.ok(press, `${key} is no control`);
      const led = went.length;
      (press.props.onPress({ stopPropagation: none }), await settle());
      look();
      if (went.length > led) continue; // a name at rest leads to its thing
      const path = JSON.parse(String(key).replace(/^\d+ tray [^:]*:| talk$/g, '')) as unknown[];
      const box = `${p.file}:${JSON.stringify(path.slice(path.indexOf('') + 1)).slice(0, -1)}`;
      const opens = p.all().some((x) => String(x.key).startsWith(box));
      assert.ok(opens, `${key} opens nothing`);
    }
  }
  folds.clear();
  await p.press('Everything else');
  look();
  return seen;
}

/** Every field of these kinds, by hand. `abstract` and `extends` are in the Add. */
const COVERED: Record<Kind, string> = {
  barriers: 'name initial keywords key_item opens_when opens_reason closes_when closes_reason tags',
  services: 'provider action name narration currency price benefit',
  topics: 'name fact used_when',
  bleeds: 'duration hp_loss narration tick_every',
  liquids: 'name applies cures drink_amount resource amount grams_per_unit unit_label',
  populations: 'npc area home cap day_target night_target night_start night_end replacement_delay wander_interval birth_when wander_when floor item corpse pack scavenge sight hunts member_role trail walks', // prettier-ignore
  structures: 'name description variants locks ruin weathering max_per_owner tags',
  transports: 'room detail destination reverse fare currency recipient recovery_rooms name narration action', // prettier-ignore
};
// Breaks: a field of one of these kinds the author can no longer change on its page, or a value whose press opens nothing.
for (const kind of KINDS)
  test(`every field of ${kind} is in reach`, async () => {
    const seen = await reached(await page(kind, WHOLE[kind]));
    const fields = COVERED[kind].split(' ');
    if (kind === 'populations') {
      const { floor, ...rest } = WHOLE.populations;
      if ((await reached(await page(kind, { ...rest, chance: 5 }))).has('chance'))
        seen.add('chance');
      fields.push('chance');
    }
    assert.deepEqual(fields.filter((f) => !seen.has(f)), []); // prettier-ignore
  });

/** `s` without how long each is in real time. */
const bare = (s: string) => s.replaceAll(/, about [^,.]*real time/g, '');
/** `doc`'s fields `keys` alone. */
const only = (doc: object, keys: string) =>
  Object.fromEntries(Object.entries(doc).filter(([k]) => keys.split(' ').includes(k)));
const ADDS: Partial<Record<Kind, string[]>> = {
  barriers: ['Opens only if', 'Closes only if', 'Tags'],
  liquids: ['Statuses it gives', 'Statuses it cures'],
  populations: ['Chance one comes at each move', 'Always kept alive', 'Item each carries', 'Hunter or prey', 'Fights as a pack', 'Picks things up', 'Goes through doors', 'Spawns only if', 'Moves only if'], // prettier-ignore
  structures: ['Who can go in', 'Most one player can own', 'Status that mending cures', 'Tags', 'Other descriptions', 'Status it has when new or mended'], // prettier-ignore
};
/** What the page of one with no more than it needs says: nothing of what it lacks. */
const BARE: Partial<Record<Kind, string>> = {
  barriers: 'It starts locked. The player cannot lock or unlock it: it has no key.', // prettier-ignore
  liquids: 'It is counted in cups. A drink uses 1, and one weighs 1 g.',
  populations: 'It brings Old Bram: up to 1 by day and 2 by night, from 20:00 to 6:00, never more than 3 at once. They come in at hall. Every minute of game time, they walk between there and yard. A lost one is replaced after 1 minute of game time. Each leaves the body of Old Bram when it dies.', // prettier-ignore
  structures: 'This is the room it becomes once it is raised.',
};
// Breaks: a sentence about a field that is not there, or a field left out with no way to add it.
for (const kind of Object.keys(NEEDED) as Kind[])
  test(`${kind} with no more than they need`, async () => {
    const p = await page(kind, only(WHOLE[kind], NEEDED[kind]!));
    assert.ok(bare(p.says()).includes(BARE[kind]!), p.says()); // prettier-ignore
    await p.press('＋ Add to it');
    const left = [...ADDS[kind]!, 'Pattern', 'Is a pattern'].filter(
      (a) => !p.labels().some((l) => l.startsWith(a)),
    );
    assert.deepEqual(left, []);
    // Breaks: a drink offered a pool the compiler refuses: this world has no movement points.
    if (kind === 'liquids') assert.doesNotMatch(p.says(), /Pool a drink restores/);
  });

// Breaks: a free transport that asks for coins, or one that costs with no word of the fare, who is paid and when it is free.
test('a transport says what it costs, and a free one that it is free', async () => {
  const paid = (await page('transports', WHOLE.transports)).says();
  assert.match(paid, /boards it at the cart in hall and goes to yard\. It costs 5 coin, paid to Old Bram\. It is free while a corpse of theirs with something in it lies in hall\. The way back is back\./); // prettier-ignore
  const free = (await page('transports', { ...WHOLE.transports, fare: 0 })).says();
  assert.match(free, /goes to yard\. It is free\. The way back/);
  const one = (await page('transports', { ...WHOLE.transports, fare: 1 })).says(); // Breaks: `It costs 1 pennies`
  assert.match(one, /goes to yard\. The fare is 1, in coin, paid to Old Bram\. It is free while/);
});

// Breaks: a hit point's loss, its times or its end told wrong, and a part of the bleed's path left out.
// Breaks: how a free transport is paid drawn as fields under Everything else (findings-DE change 2), or no longer reached
// once it costs something.
test('a free transport shows nothing of a payment, one that costs something all of it', async () => {
  const paid = ['Paid in', 'Paid to', 'Free while their corpse is in'];
  const shown = async (doc: object) => {
    folds.clear();
    const p = await page('transports', { ...WHOLE.transports, ...doc });
    await p.press('Everything else');
    const free = p.says();
    if (p.labels().includes('＋ Add to it')) await p.press('＋ Add to it');
    return paid.filter((k) => `${free}${p.says()}${p.labels()}`.includes(k));
  };
  assert.deepEqual(await shown({ fare: 0 }), []);
  assert.deepEqual(await shown({ fare: 0, recovery_rooms: undefined }), []);
  assert.deepEqual(await shown({ fare: 5, recovery_rooms: undefined }), [paid[2]]); // the two others are its sentence's
});

test('a bleed reads along its path', async () => {
  const p = await page('bleeds', WHOLE.bleeds);
  assert.match(bare(p.says()), /It begins.*When a hit starts it again.*While it lasts.*Every 6 seconds of game time, it takes 1 hit point\..*It ends.*After 1 minute of game time\..*Only the player can have it/); // prettier-ignore
});

// Breaks: who gives a service, its price, what is handed over, where that is kept or when the thing is ready told wrong or left
// out; or a service bought once that does not say so.
test('a service says who gives it, what for, and what it does', async () => {
  const p = await page('services', WHOLE.services);
  assert.match(bare(p.says()), /The player gets it from Old Bram, in the same room, for 3 coin\. It is an order\. The player hands over 2 of these: a key or pole\. It is kept in yard\. After 1 hour of game time, boat is ready to fetch\. They can have it only once\. After that this is true: paid\. If that stops being true, they can have it again\./); // prettier-ignore
  const { escrow: _, ...right } = WHOLE.services.benefit;
  const sold = (await page('services', { ...WHOLE.services, benefit: right })).says();
  assert.match(
    sold,
    /It is a right to use\. They can have it only once\. After that this is true: paid\./,
  );
  const mends = { op: 'repair', fact: 'paid', amount: 2 };
  const mended = (await page('services', { ...WHOLE.services, benefit: mends })).says();
  assert.match(mended, /for 3 coin\. It will repair the wielded weapon by 2, kept as paid\./);
  assert.doesNotMatch(mended, /only once|hands over/);
});

// Breaks: a free service `for 0 pennies`, or its price then out of reach; one that costs one `for 1 pennies`.
test('a service that is free asks no price, and one of a money is not said as many', async () => {
  const free = await page('services', { ...WHOLE.services, price: 0 });
  assert.match(free.says(), /in the same room\. It is an order/);
  assert.ok((await reached(free)).has('price'));
  // its price of none is its pattern's: Price in ＋ Add to it has no sentence to open
  const mine = ref('service', 'my_service');
  runs({ services: { [mine]: { ...WHOLE.services, price: 0 } } });
  const like = await page('services', { extends: 'free' }, HOMES[mine]!);
  await like.press('＋ Add to it');
  await like.press('Price');
  assert.ok(folds.has(`${like.file} rest`), 'Price opens a sentence that is not there');
  runs({});
  const one = (await page('services', { ...WHOLE.services, price: 1 })).says();
  assert.match(one, /in the same room\. The price is 1, in coin\. It is an order/);
});

// Breaks: a fact by its key, a topic that does not say what uses it, or a topic's fact with no way to what sets and
// reads it. A service's own fact is the engine's to write, so /story's facts leave it out (reach.ts factUsage): only
// the build says what it means.
test('a topic and a service call a fact what it means, a topic a way to it', async () => {
  const facts = [{ key: 'heard', ref: ref('fact', 'heard'), meaning: 'The heard one. More.' }];
  runs({ facts: { [ref('fact', 'paid')]: { meaning: 'The paid one. More.' } } });
  const read = async (kind: Kind) => {
    const p = await page(kind, WHOLE[kind]);
    (known.story as any).facts = facts; // the page read the story again
    return p;
  };
  const topic = await read('topics');
  assert.match(topic.says(), /once this is true: The heard one\. It is used, .*, once /);
  await topic.press('The heard one');
  assert.deepEqual(went, [`facts:${ref('fact', 'heard')}`]);
  const service = await read('services');
  assert.match(service.says(), /After that this is true: The paid one\. If that/);
  runs({});
});

// Breaks: what uses a topic, added, opens under Everything else, away from the sentence that says it; or is written
// before it has a condition, so that the topic is used at once and gone from the game.
test('what uses a topic is added to what it is', async () => {
  const p = await page('topics', { name: 'hut', fact: 'heard' }, undefined, { policy: 1 });
  writes.splice(0);
  await p.press('＋ Add to it');
  await p.press('Used when');
  assert.equal(folds.has(`${p.file} rest`), false);
  assert.match(p.says(), /Used when \| Not in the game yet\./);
  assert.deepEqual(writes, []);
  await p.press('Add condition');
  await p.press('the player holds no lit light');
  const wrote = writes.splice(0).flatMap((w) => (w.file === p.file ? w.ops : []));
  assert.deepEqual(wrote, [{ path: ['used_when'], value: { op: 'light_off' } }]);
});

// Breaks: a door that does not say which rooms it is between, one said twice for its two ways, a lid with no word of its item, or a pattern said to stand on every way with no door.
test('a door says what it stands between, a lid what it is on', async () => {
  const p = await page('barriers', WHOLE.barriers, HOMES[ref('barrier', 'my_barrier')]!);
  assert.match(p.says(), /It is on no way and no item yet\. It starts locked/);
  known.said = [{ severity: 'error' }] as never; // the last build cannot say what the files now have it on
  assert.doesNotMatch(p.says(), /on no way/);
  known.said = [];
  const way = (key: string, to: string) => ({ key, title: key, exits: [{ direction: 'north', to, barrier: 'my_barrier' }] }); // prettier-ignore
  known.rooms = [way('yard', 'hall'), way('hall', 'yard')] as never;
  assert.match(p.says(), /\| It stands between hall and yard\. It starts locked/);
  const open = { key: 'mill', title: 'mill', exits: [{ direction: 'up', to: 'loft' }] };
  const like = await page('barriers', { ...WHOLE.barriers, abstract: true });
  known.rooms = [open] as never; // the page read the story again
  assert.doesNotMatch(like.says(), /It stands between/);
  known.rooms = [];
  runs({ items: { [ref('item', 'key')]: { barrier: { key: 'my_barrier' } } } });
  assert.match(p.says(), /It is the lid of a key\. It starts locked/);
  runs({});
});

// Breaks: “no key” opens an empty band, or a door with no name yet is “called “~””.
test('a door with no key and no name yet says so, and “no key” opens the key', async () => {
  const p = await page('barriers', { name: { prose: '~' }, initial: 'locked', keywords: ['gate'] });
  await reached(p); // every value opens its field
  folds.clear();
  await p.press('Edit what it is');
  assert.match(p.says(), /It has no name yet\./);
});

// Breaks: opened at its missing name, as Checks opens it, a door asks for the name a second time or opens all its fields.
test('a door opened at its missing name asks for it once', async () => {
  const [file, named] = ['barriers/unnamed.json', 'barriers/unnamed.json:["name"]'];
  aimAt(file, ['name']);
  const p = await page(
    'barriers',
    { name: { prose: '~' }, initial: 'locked', keywords: ['gate'] },
    file,
  );
  assert.equal(p.all().filter((x) => x.key === named).length, 1);
  assert.equal(folds.has(`${file} rest`), false);
});

// Breaks: a line under a key of no kind (`reason.lux`) told by that key, or by one of two things that share it; or one of a
// kind (`npc.my_transport`) told as another kind's.
test('a text key of no kind is the one thing with that key', async () => {
  const ride = ref('item', 'my_transport');
  await page('topics', WHOLE.topics);
  assert.equal(whose('reason.my_transport.away').words, 'the cart home › away');
  assert.equal(whose('npc.my_transport.away').thing, undefined);
  Object.assign(HOMES, { [ride]: 'items/my_transport.json' });
  await page('topics', WHOLE.topics);
  delete HOMES[ride];
  assert.equal(whose('reason.my_transport.away').thing, undefined);
});

// Breaks: a drink's effect left out, or joined to the wrong word.
test('a liquid says what a drink does', async () => {
  const said = (await page('liquids', WHOLE.liquids)).says();
  assert.match(said, /A drink restores 2 HP, gives them merry and cures chill\./);
});

// Breaks: how a building reads otherwise not on its page, its pencil opening only one of them, or the schema's own paragraph over them.
test('a building reads otherwise when its condition holds, all changed in one list', async () => {
  const variants = [{ when: KEY, description: 'worn' }, { when: KEY, description: { prose: 'fallen in' } }]; // prettier-ignore
  const p = await page('structures', { ...WHOLE.structures, variants });
  assert.match(
    p.says(),
    /plain.*If the player has a key:.*worn.*If the player has a key:.*fallen in/,
  );
  await p.press('Edit how it reads otherwise');
  const boxes = p.all().filter((x) => new RegExp(`^${p.file}:\\["variants",\\d,"description"`).test(String(x.key))); // prettier-ignore
  assert.doesNotMatch(p.says(), /Prose selected by a condition/);
  assert.deepEqual(new Set(boxes.map((x) => /\d/.exec(String(x.key).slice(p.file.length))![0])), new Set(['0', '1'])); // prettier-ignore
});

// Breaks: a pattern read as a thing of the game, a value it leaves to what is made from it said as nothing, no way to what is made from it, or none to stop it being one.
test('a pattern says it is one, what is made from it, and reads as its kind', async () => {
  const alone = await page('transports', { abstract: true, fare: { param: 'cost' } });
  assert.match(alone.says(), /^It is a pattern, never in the game itself, and nothing is made from it yet\./); // prettier-ignore
  assert.match(alone.says(), /It costs the given cost/);
  assert.doesNotMatch(alone.says(), /undefined|NaN|object/);
  used = [{ kind: 'extends', by: 'liquids/my_liquid', at: 'liquids/my_liquid.json:1' }];
  const p = await page('liquids', { ...WHOLE.liquids, abstract: true });
  assert.match(p.says(), /^It is a pattern, never in the game itself\. \| Made from it/);
  assert.match(p.says(), /A drink restores 2 HP/);
  await p.press('Everything else');
  assert.match(p.says(), /Is a pattern/); // where it stops being one
  await p.press('my liquid');
  assert.deepEqual(went, ['def:liquids/my_liquid.json']);
});

// Breaks: a value a pattern asks for said as nothing, as NaN, or as one letter of its name.
test('what a pattern asks for reads as given, a time, a list and two rooms too', async () => {
  const [wait, x, rooms] = [{ param: 'wait' }, { param: 'effects' }, { param: 'rooms' }];
  const said = async (kind: string, doc: object) => (await page(kind, { abstract: true, ...doc })).says(); // prettier-ignore
  const spawn = await said('populations', { area: rooms, home: 'hall', replacement_delay: wait, wander_interval: wait }); // prettier-ignore
  assert.match(spawn, /As often as the given wait, they walk between there and the given rooms\. A lost one is replaced after the given wait\./); // prettier-ignore
  assert.match(await said('populations', { area: ['hall', 'yard'], wander_interval: 60 }), /between the room they come in at and /); // prettier-ignore
  assert.match(await said('liquids', { applies: x }), /A drink gives them the given effects\./);
  assert.match(await said('reactions', { cooldown: wait }), /happen again for the given wait\./);
  const deed = await said('actions', { target: { kind: 'use' }, aliases: x, costs: x });
  assert.match(deed, /can type the given effects\..*It costs the given effects\./);
});

// Breaks: a field only a pattern can leave half written, hidden from its page as though a line of it said it.
test('a pattern keeps what no line of its page says under Everything else', async () => {
  const bleed = await page('bleeds', { abstract: true, hp_loss: 2, narration: { applied: 'cut' } });
  assert.match(bleed.says(), /it takes 2 hit points\./);
  await bleed.press('Everything else');
  await bleed.press('Add…');
  assert.ok(bleed.labels().includes('As it starts again (required)'));
  const hut = await page('structures', { abstract: true, variants: { param: 'looks' } });
  assert.ok((await reached(hut)).has('variants'));
});

// Breaks: a press of a person's name opening the pattern called the same, or the world's one where the area has its own, or two things of one area's file said as one.
test('a pattern and a thing of one name are each their own way', async () => {
  files.set('populations/Old_Bram.json', { abstract: true });
  const p = await page('populations', { ...WHOLE.populations, extends: 'Old_Bram' });
  await p.press('Old Bram');
  await p.press('the pattern Old Bram');
  assert.deepEqual(went.splice(0), ['npc:bram', 'def:populations/Old_Bram.json']);
  files.set('areas/keep/populations/Old_Bram.json', { abstract: true });
  const its = await page('populations', { extends: 'Old_Bram' }, 'areas/keep/populations/p.json');
  await its.press('the pattern Old Bram');
  assert.deepEqual(went, ['def:areas/keep/populations/Old_Bram.json'], 'its own area’s first');
  used = ['rats', 'bats'].map((k) => ({ kind: 'extends', by: `populations/${k}`, at: 'areas/keep.json:3' })); // prettier-ignore
  assert.match(
    (await page('populations', { abstract: true })).says(),
    /Made from it \| rats \| bats/,
  );
});

// Breaks: what is made from a pattern saying a value it does not have, or nothing of the pattern.
for (const kind of KINDS)
  test(`${kind} made from a pattern say so, and nothing untrue`, async () => {
    const said = (await page(kind, { extends: 'old_way', with: { cost: 1 } })).says();
    assert.match(said, /It follows the pattern old way\./);
    assert.doesNotMatch(said, /undefined|NaN|…|\b0\b/);
  });

// Breaks: one of these kinds not in Project, or its row opening another page.
test('each opens from Project', async () => {
  await page('bleeds', WHOLE.bleeds);
  const pages = things().flatMap((t) => (HOMES[t.ref] ? [[t.ref, t.page]] : []));
  assert.deepEqual(new Map(pages as never), new Map(Object.entries(HOMES).map(([r, f]) => [r, `def:${f}`]))); // prettier-ignore
});

// Breaks (loka-mgcff.11): a spawn or a bleed headed by its key, where Project and the pages that name it say words.
test('each is headed by the name Project gives it', async () => {
  await page('populations', WHOLE.populations);
  const own = things().filter((t) => HOMES[t.ref]);
  const heads = own.map((t) => sheets.def!.title(HOMES[t.ref]!));
  assert.deepEqual(heads, ['my barrier', 'my bleed', 'my liquid', 'my population', 'my service', 'my structure', 'my topic', 'the cart home']); // prettier-ignore
  assert.deepEqual(own.map((t) => t.name), heads); // prettier-ignore
});

// Breaks: a name on one page that is no way to the page of what it names.
test('each opens from what names it', async () => {
  const back = await page('transports', { ...WHOLE.transports, reverse: 'my_transport' });
  for (const name of ['hall', 'yard', 'Old Bram', 'the cart home']) await back.press(name);
  const own = `def:${HOMES[ref('transport', 'my_transport')]}`;
  assert.deepEqual(went.splice(0), ['room:hall', 'room:yard', 'npc:bram', own]);
  const { leadTo } = await import('./build/leads.ts');
  for (const [r, file] of Object.entries(HOMES)) {
    const [, kind, key] = /:(\w+)\/(\w+)/.exec(r)!;
    leadTo(kind!, key)!();
    assert.deepEqual(went.splice(0), [`def:${file}`]);
  }
});

// Breaks: a bleed that a person's attack causes said to be caused by nothing.
test('a bleed says whose hit gives it', async () => {
  const bleed = ref('bleed', 'my_bleed');
  const file = HOMES[bleed]!;
  const p = await page('bleeds', WHOLE.bleeds, file);
  assert.match(p.says(), /Nothing gives this yet\. The attack of a person who comes in a spawn can\./); // prettier-ignore
  const edges = [{ from: ref('npc', 'bram'), to: bleed, path: '.attack.on_positive_hit.effect' }];
  known.files = { ...known.files, [ref('npc', 'bram')]: 'npcs/bram.json' };
  known.story = { ...known.story!, graph: { ...known.story!.graph, edges } } as never;
  assert.match(p.says(), /It comes from a hit by the person Old Bram\./); // prettier-ignore
});

// Breaks: an area not called one, its things not named, one called many, a way that opens another page, or an empty area drawn as nothing.
test('an area names its rooms, its people and its items, each a way there', async () => {
  await page('bleeds', WHOLE.bleeds);
  const area = drawn('', () => sheets.area!.body('mill'));
  known.files = {};
  assert.match(area.says(), /^area \| .*Nothing is in this area yet\./);
  known.files = Object.fromEntries(ROOMS.map((r) => [ref('room', r), `areas/mill/rooms/${r}.json`])); // prettier-ignore
  known.files[ref('npc', 'bram')] = 'areas/mill/npcs/bram.json';
  known.files[ref('item', 'key')] = 'items/key.json';
  assert.match(area.says(), /Its rooms are hall, yard, mill and 2 more\. \|.*\| Its one person is Old Bram\./); // prettier-ignore
  assert.doesNotMatch(area.says(), /a key|loft/);
  await area.press('Old Bram');
  assert.deepEqual(went, ['npc:bram']);
  await area.press('2 more');
  await area.press('loft');
  assert.deepEqual(went, ['npc:bram', 'room:loft']);
});
const HOLDER = { param: 'holder' };
const TAKE = {
  on: { event: 'item_acquired', item: HOLDER },
  steps: [{ op: 'status.apply', status: 'spoiling', item: HOLDER }],
};
const LINE = [{ op: 'narrate', text: { param: 'line' } }];
const OFTEN = { once: true, cooldown: 60, after: 5, silent: true, zone: 'mill' };
/** The boxes on `p`, each by its place in the file. */
const boxes = (p: Page) =>
  p.all().flatMap((x) => (String(x.key).startsWith(`${p.file}:[`) ? [String(x.key).slice(p.file.length + 1)] : [])); // prettier-ignore

// Breaks: a behaviour's rule not said, or a pencil that opens another rule's fields.
test('each rule of a behaviour reads as a rule does, under its own pencils', async () => {
  const reactions = { take: TAKE, on_drop: { ...TAKE, when: { op: 'has_item', item: HOLDER }, steps: LINE } }; // prettier-ignore
  const p = await page('behaviours', { params: ['line', 'the_cost'], reactions });
  const said = p.says().replaceAll('✎ | ', '');
  assert.ok(said.includes('It has 2 rules. The holder is each person or item that has it. | take | When | Someone takes the holder. | Only if | Always. | Then | Apply spoiling to the holder. | on drop | When | Someone takes the holder. | Only if | The player has the holder. | Then | the given line | It asks each holder for line and the cost.'), said); // prettier-ignore
  for (const [label, field] of [['when it happens', 'on'], ['only if', 'when'], ['what it does', 'steps']]) {
    folds.clear();
    await p.press(`Edit ${label}, on drop`);
    assert.ok(boxes(p).includes(`["reactions","on_drop","${field}"]`), `${boxes(p)}`);
  } // prettier-ignore
});

// Breaks (review of #982, R3): before its pencil is opened, a group whose list each holder gives read as `Always.` or as an
// empty `One of these:`.
test('a list of conditions each holder gives is said on a behaviour’s page', async () => {
  for (const [op, words] of [['all', 'All'], ['any', 'One']]) {
    const when = { op, items: { param: 'conds' } };
    const p = await page('behaviours', { params: ['conds'], reactions: { take: { ...TAKE, when } } });
    assert.ok(p.says().replaceAll('✎ | ', '').includes(`Only if | ${words} of the given conds. | Then`), p.says());
  } // prettier-ignore
});

// Breaks: how often a behaviour's rule runs read with no way to change it, or a field of a rule no longer to be added.
test('what a rule of a behaviour may have is in reach', async () => {
  const p = await page('behaviours', { params: ['line'], reactions: { take: { ...TAKE, ...OFTEN } } }); // prettier-ignore
  assert.deepEqual([...(await reached(p))].sort(), ['params', 'reactions']); // each value of its sentences opens its box
  assert.match(
    p.says(),
    /It happens only once\. It does not happen again for 1 minute of game time.*It is quiet: it tells the player nothing\./,
  );
  const enter = { ...TAKE, on: { event: 'entity_entered_room' } };
  const bare = await page('behaviours', { reactions: { enter } });
  await rules(bare);
  await bare.press('enter');
  await bare.press('Add…');
  for (const add of ['Once', 'Not again for', 'After', 'Quiet', ZONED, 'Only if'])
    assert.ok(bare.labels().includes(add), `${add}: ${bare.labels()}`);
});
const ZONED = 'Every room of zone';

// Breaks: a rule whose event is told of no room offered as one for every room of a zone, which the compiler refuses.
test("a behaviour's rule is one for a zone only where its event has a room", async () => {
  const p = await page('behaviours', { reactions: { take: TAKE } });
  await rules(p);
  await p.press('take');
  await p.press('Add…');
  assert.ok(p.labels().includes('Once'), `${p.labels()}`);
  assert.ok(!p.labels().includes(ZONED), `${p.labels()}`);
});
/** Opens the card of how many rules `p` has. */
async function rules(p: Page) {
  await p.press('Edit its rules');
  const count = p.all().find((x) => String(x.key).endsWith('["rules","","reactions"] talk'));
  const press = [count, ...nodes(count)].find((x) => x?.props?.onPress);
  (press!.props.onPress({ stopPropagation: none }), await settle());
}

// Breaks: a behaviour with no rule yet that says nothing, or a first rule written before it is whole, which the compiler refuses.
test('a behaviour with no rule says so, and takes one', async () => {
  const p = await page('behaviours', { reactions: {} });
  assert.match(p.says(), /^behaviour \| /); // Break: the one page with no word of what kind of thing it is
  assert.match(p.says(), /It has no rule yet, so it does nothing\./);
  await rules(p);
  await p.press('Add…');
  assert.match(p.says(), /Type the name first, in Key, then press Add\./); // Break: a press with no name that says nothing
  p.all().find((x) => x.props?.accessibilityLabel === 'Key')!.props.onChangeText('drop'); // prettier-ignore
  await settle();
  writes.splice(0);
  p.all().find((x) => String(x.key).startsWith('entry '))!.props.onPress({ stopPropagation: none }); // prettier-ignore
  await settle();
  assert.match(p.says(), /drop \| Not in the game yet\. It still needs: When\..* \| Remove drop/);
  assert.match(p.says(), /^(?!.*enters any room).*When \| …/); // Break: an event said before one is given, or no pick for one
  await p.press('…');
  await p.press('the player enters any room');
  assert.match(p.says(), /When \| the player enters any room \|/); // Break: an event the author gave, still said as `…`
  assert.deepEqual(writes, [], 'no rule the compiler refuses is written');
});

// Breaks: a behaviour that does not say who has it, or a holder that is no way to its page.
test('a behaviour names who has it, each a way there', async (t) => {
  HOMES[ref('npc', 'bram')] = 'npcs/bram.json';
  t.after(() => delete HOMES[ref('npc', 'bram')]);
  used = [
    { kind: 'behaviour', by: 'npcs/bram', at: 'npcs/bram.json:behaviours' },
    { kind: 'text', by: 'npcs/bram', at: 'text.json:x' },
  ];
  const p = await page('behaviours', { reactions: { take: TAKE } });
  assert.match(p.says(), /Who has it \| Old Bram \| ＋ Add/);
  await p.press('Old Bram');
  assert.deepEqual(went, ['def:npcs/bram.json']);
  used = [];
  assert.match((await page('behaviours', { reactions: {} })).says(), /No person and no item has it yet\./); // prettier-ignore
});

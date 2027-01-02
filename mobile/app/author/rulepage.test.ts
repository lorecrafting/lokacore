// size: allow 620, every page and box here is drawn from this file's one stubbed builder api
// mutate-covers: author/build/abilitypage.tsx
// A rule's, a spell's, an action's, a skill's and a status's own page (loka-mgcff.8; author/build/rulepage.tsx, abilitypage.tsx,
// madepage.tsx): each reads as it plays, a pencil opens the one part it stands at, and nothing is said twice.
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
const { sentence } = await import('./build/quiet.tsx');
const { aim, opened: folds } = await import('./build/formwrite.ts');
const { actionSaid, eachSaid, lastsSaid, skillSaid, statusSaid } =
  await import('./build/abilitysaid.ts');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r));
const CART = { requires: { capabilities: { policy: 1, fact: 1 } }, time_policy: { rate: 50 } };
const files = new Map<string, unknown>([
  ['text.json', { bolt: 'A bolt slides back.', blank: '~' }],
]);
const ref = (kind: string, key: string) => `w@1:${kind}/${key}`;
const NAMES = { [ref('npc', 'bram')]: 'Old Bram', [ref('item', 'key')]: 'a key' };
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (posts.push(...(sent.ops ?? [])), [200, { id: posts.length }]);
  if (path === '/story') {
    const all = Object.keys(NAMES).map((r) => ({ ref: r, kind: /:(\w+)\//.exec(r)![1] }));
    return [200, { map: [], graph: { nodes: all, edges: [] }, names: NAMES, files: {} }];
  }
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
const none = () => {};
const posts: object[] = []; // what is written
const went: string[] = [];
let canon: object = {};
give({ canon: () => canon, here: () => 'hall', game: { text: () => undefined } } as never);
beforeEach(() => ((canon = {}), folds.clear(), void went.splice(0)));

let n = 0;
/** `doc` opened as a new file of `kind`, in a world with cartridge `cart`. */
async function page(kind: string, doc: object, cart: object = CART) {
  files.set('cartridge.json', cart);
  story(api, none, none, none);
  await settle();
  known.open = (id) => void went.push(id);
  const file = `${kind}/p${n++}.json`;
  files.set(file, doc);
  for (let i = 0; i < 4; i++) (sheets.def.body(file), await settle());
  const all = () => nodes(sheets.def.body(file));
  const button = (name: string) =>
    all().find((x) => x.props?.accessibilityRole === 'button' && [words(x), x.props.accessibilityLabel].includes(name)); // prettier-ignore
  return {
    ...{ file, all, button },
    says: () => all().filter((x) => x.type === 'Text').map(words), // prettier-ignore
    pencils: () => all().flatMap((x) => (x.props?.accessibilityLabel?.startsWith('Edit ') ? [x.props.accessibilityLabel] : [])), // prettier-ignore
    press: async (name: string) => {
      assert.ok(button(name), `no ${name}`);
      (button(name).props.onPress({ stopPropagation: none }), await settle());
    },
  };
}
const LEVER = {
  on: { event: 'entity_entered_room', npc: 'bram' },
  when: { op: 'has_item', item: 'key' },
  steps: [
    { op: 'narrate', text: 'bolt' },
    { op: 'wait', seconds: 300 },
    { op: 'experience.grant', amount: 5 },
  ],
};

const LUX = {
  ...{ name: { prose: 'Lux' }, aliases: ['lux'], priority: 0, reason: { prose: 'Not here.' } },
  target: { kind: 'spell', word: 'lux', learned: 'lux_known' },
  outcomes: { success: { steps: [{ op: 'light.ignite' }], narration: { actor: 'bolt' } } },
};
const MIGHT = {
  ...{ name: { prose: 'mighty' }, duration: 3600, tick_every: 1800, per_tick: -2, resource: 'hp' },
  narration: { applied: 'bolt', tick: { prose: 'It burns.' }, expired: { prose: 'It drains.' } },
};

// Breaks: a rule's words shown as a step's, a part with no pencil or two, a field said by a line and drawn again under
// Everything else, the page's title also the frame's, or a named person leading nowhere.
test('a rule reads as it plays, each part a pencil away', async () => {
  const p = await page('reactions', { ...LEVER, once: true });
  const said = p.says();
  for (const w of [
    'When Old Bram enters any room',
    'The player has a key.',
    'A bolt slides back.',
    'Give 5 XP.',
    'It happens only once.',
  ])
    assert.ok(said.includes(w), `${w}: ${said.join(' | ')}`);
  assert.ok(sheets.def.heads!(p.file) && !sheets.def.heads!('scenes/x.json'));
  const pencils = ['Edit when it happens', 'Edit only if', 'Edit what it does', 'Edit how often'];
  assert.deepEqual(p.pencils(), pencils);
  await p.press('Everything else');
  assert.ok(!p.says().some((w) => /Once|Only if$|show text/.test(w) && w !== 'Only if'), p.says().join(' | ')); // prettier-ignore
  await p.press('Edit what it does');
  assert.ok(p.says().includes('show text'));
  assert.ok(p.says().includes('The player has a key.'), 'the rest stays as it reads');
});

// Breaks: a length of time in a rule with no word of which clock it is on, or a real time told where the two are one.
test('a wait and a pause say how long they are in real time', async () => {
  const doc = { ...LEVER, cooldown: 3600 };
  const real = (await page('reactions', doc)).says();
  assert.ok(real.includes('Later, after 5 minutes of game time, about 6 seconds of real time.'), real.join(' | ')); // prettier-ignore
  assert.ok(real.includes('It does not happen again for 1 hour of game time, about 72 seconds of real time.')); // prettier-ignore
  for (const cart of [{ requires: CART.requires }, { ...CART, time_policy: { rate: 1 } }]) {
    const said = (await page('reactions', doc, cart)).says();
    assert.ok(said.includes('Later, after 5 minutes.'), said.join(' | '));
  }
});

// Breaks: a rule with words still to write, or that does nothing yet, reading as if it were whole.
test('what is still to be written stands open', async () => {
  for (const steps of [[], [{ op: 'narrate', text: 'blank' }]]) {
    const p = await page('reactions', { on: { event: 'clock_hour' }, steps });
    assert.ok(p.button('Add step'), JSON.stringify(steps));
    assert.ok(p.says().includes('Always.'));
  }
});

// Breaks: a rule that follows a pattern said to hold always, or to do nothing, before the game has it; what its pattern
// gives it changed as if it were its own.
test('a rule that follows a pattern says the pattern’s, with no pencil at it', async () => {
  const doc = { extends: 'shows', with: { n: 5 } };
  const p = await page('reactions', doc);
  assert.ok(p.says().includes('As in its pattern.') && !p.says().includes('Always.'));
  known.files = { [ref('reaction', 'lever')]: p.file };
  canon = { reactions: { [ref('reaction', 'lever')]: LEVER } };
  for (let i = 0; i < 4; i++) (sheets.def.body(p.file), await settle());
  assert.ok(p.says().includes('A bolt slides back.'), p.says().join(' | '));
  assert.ok(p.says().includes('It follows the pattern shows.'));
  assert.deepEqual(p.pencils(), ['Edit how often']);
  await p.press('Everything else');
  assert.ok(p.button('What the pattern asks for: n'), p.says().join(' | '));
  assert.ok(!p.all().some((x) => x.key === `${p.file}:["when"]`), 'its lines are above');
});

// Breaks: a part just added standing nowhere in sight; one the file has offered again.
test('what is added opens where the page says it', async () => {
  const p = await page('reactions', LEVER);
  await p.press('＋ Add to it');
  assert.ok(!p.button('Then'));
  await p.press('Not again for');
  assert.ok(folds.has(`tray ${p.file}:["often","","cooldown"] talk`));
  assert.ok(!folds.has(`${p.file} adds`));
  const child = await page('statuses', { extends: 'p' });
  await child.press('＋ Add to it');
  await child.press('Lasts');
  assert.ok(folds.has(`tray ${child.file}:["expired","","duration"] talk`));
});

// Breaks: a refusal from Checks at one of these opening nothing, or all the rest of the page with it.
test('a refusal opens the line it is at', async (t) => {
  t.after(() => Object.assign(aim, { key: '', due: false }));
  const rule = await page('reactions', { ...LEVER, cooldown: 0, silent: true });
  const at = (path: unknown[], p = rule) => {
    folds.clear();
    Object.assign(aim, { key: `${p.file}:${JSON.stringify(path)}`, due: true });
    p.all();
    return [...folds].filter((k) => k.startsWith('tray ') || k.endsWith(' rest'));
  };
  assert.deepEqual(at(['steps', 0, 'text']), [`tray ${rule.file}:["steps"] talk`]);
  assert.deepEqual(at(['cooldown']), [`tray ${rule.file}:["often","","cooldown"] talk`]);
  const spell = await page('actions', LUX);
  const actor = ['outcomes', 'success', 'narration', 'actor'];
  assert.deepEqual(at(actor, spell), [`tray ${spell.file}:${JSON.stringify(actor)} talk`]);
  assert.deepEqual(at(['target', 'learned'], spell), [`${spell.file} rest`], 'no line says it');
  const status = await page('statuses', MIGHT);
  assert.deepEqual(at(['narration', 'tick'], status), [`tray ${status.file}:["tick"] talk`]);
  assert.deepEqual(at(['narration', 'applied'], status), [
    `tray ${status.file}:["narration","applied"] talk`,
  ]);
});

// Breaks: what a move does said by its sentence too, and so gone from Everything else; its kind shown as the engine's `move`.
test('a move has each field at one place, its kind in plain words', async (t) => {
  t.after(() => Object.assign(aim, { key: '', due: false }));
  const strike = { attacks: 1, chance: 5, damage: 3 };
  const target = { kind: 'move', at: 'foe', strike };
  const p = await page('actions', { ...LUX, target, policy: { op: 'has_item', item: 'key' }, cooldown: 600 }); // prettier-ignore
  const opens = (...path: string[]) => {
    folds.clear();
    Object.assign(aim, { key: `${p.file}:${JSON.stringify(path)}`, due: true });
    p.all();
    return [...folds].filter((k) => k.startsWith('tray ') || k.endsWith(' rest'));
  };
  const rest = [`${p.file} rest`];
  for (const path of [
    ['target', 'kind'],
    ['target', 'at'],
    ['target', 'strike', 'damage'],
  ])
    assert.deepEqual(opens(...path), rest, path.join('.'));
  const drawn = () => p.all().map((x) => x.key).filter((k) => k === `${p.file}:["target"]`); // prettier-ignore
  assert.equal(drawn().length, 1);
  folds.add(`${p.file}:["target"]`);
  const said = p.says();
  assert.ok(!said.includes('move') && said.includes('a move in a fight'), said.join(' | '));
  for (const k of ['policy', 'cooldown'])
    assert.deepEqual(opens(k), [`tray ${p.file}:["is","","${k}"] talk`]);
});

// Breaks: a spell whose words, price, test or teacher is not on its page; a status that does not say when it takes effect.
test('a spell and a status read as they play', async () => {
  const spell = await page('actions', LUX);
  const said = spell.says().join(' | ');
  for (const w of [
    'A bolt slides back.',
    'When it cannot be done:',
    'Not here.',
    'The player says “lux”. What it does: light the target.',
  ])
    // prettier-ignore
    assert.ok(said.includes(w), `${w}: ${said}`);
  assert.ok(!said.includes('It is called'), 'its title says that');
  assert.equal(spell.pencils().length, 3);
  const status = await page('statuses', MIGHT);
  assert.ok(!sheets.def.heads!(status.file), 'its title is the frame’s');
  const all = status.says();
  for (const w of [
    'It burns.',
    'Every 30 minutes of game time, about 36 seconds of real time.',
    'After 1 hour of game time, about 72 seconds of real time.',
  ])
    // prettier-ignore
    assert.ok(all.includes(w), `${w}: ${all.join(' | ')}`);
  assert.ok(all.join().includes('While it lasts, it takes 2 HP each time.'), all.join(' | '));
  assert.equal(status.pencils().length, 4);
  await status.press('Everything else');
  assert.ok(!status.button('Remove change each time') && status.says().includes('Messages'));
  assert.ok(!status.says().includes('As it starts'), 'its words are on the page');
  assert.ok(!status.says().includes('Pool it changes'), 'the line says it');
});

// Breaks: a status that moves no pool said to take effect every so often, which the engine never does, or its fields lost.
test('a status that never takes effect does not say it does', async () => {
  const { per_tick, resource, ...still } = MIGHT;
  const p = await page('statuses', { ...still, modifies: [{ attribute: 'str', modifier: 2 }] });
  assert.ok(
    !p.says().some((w) => /Every \d|While it lasts$|It burns/.test(w)),
    p.says().join(' | '),
  );
  assert.ok(p.says().includes('It ends'));
  await p.press('Everything else');
  assert.ok(
    p.says().some((w) => /^Takes effect every/.test(w)),
    p.says().join(' | '),
  );
  assert.ok(p.says().includes('Each time it takes effect'), p.says().join(' | '));
  const many = await page('statuses', { ...still, ticks: [{ resource: 'hp', per_tick: 1 }] });
  assert.ok(many.says().includes('While it lasts'), 'one with a list of pools does');
});

// Breaks: a child's sentence that offers what its pattern gives as its own to change, or says a number no one gave before the
// game has it.
test('a status that follows a pattern changes only what is its own', async () => {
  const p = await page('statuses', { extends: 'might', duration: 7200 });
  const before = p.says().join(' | ');
  assert.ok(before.includes('As in its pattern.') && !/NaN|cured|…/.test(before), before);
  assert.ok(before.includes('It follows the pattern might.'), before);
  known.files = { [ref('status', 'burn')]: p.file };
  canon = { statuses: { [ref('status', 'burn')]: { ...MIGHT, duration: 7200 } } };
  for (let i = 0; i < 4; i++) (sheets.def.body(p.file), await settle());
  assert.ok(p.says().join().includes('Every 30 minutes'), p.says().join(' | '));
  assert.deepEqual(p.pencils(), ['Edit how it ends', 'Edit what it is']);
  await p.press('Edit how it ends');
  assert.ok(p.button('After 2 hours'));
  await p.press('Edit what it is');
  assert.ok(p.button('the pattern might') && !p.button('takes 2'), p.says().join(' | '));
  const action = (await page('actions', { extends: 'dig', cooldown: 60 })).says().join(' | ');
  assert.ok(!/NaN|…/.test(action) && action.includes('It follows the pattern dig.'), action);
});

// Breaks: the rules that live with a status, a skill or an action nowhere on its page.
test('the rules that wait for it are on its page', async () => {
  const p = await page('statuses', MIGHT);
  known.files = { [ref('status', 'might')]: p.file, [ref('reaction', 'fade')]: 'reactions/fade.json' }; // prettier-ignore
  known.story = {
    ...known.story!,
    names: { ...NAMES, [ref('reaction', 'fade')]: 'When mighty ends' },
    homes: { [ref('reaction', 'fade')]: { at: ref('status', 'might') } },
  };
  await p.press('When mighty ends');
  assert.deepEqual(went, ['def:reactions/fade.json']);
});

const v = (text: string) => text;
const named = (kind: string, x: unknown) =>
  kind === 'condition' ? 'it is night' : String((x as { key?: string })?.key ?? x ?? '…');
const told = (said: unknown[][]) => said.map((s) => s.join('')).join(' ');
const clock = (s: unknown) => (typeof s === 'number' ? ' (game)' : '');
const act = (d: object) => told(actionSaid(d, v, named, () => 'ring it', clock));

// Breaks: any part of one of these unsaid, said of the wrong thing, or its number turned round.
test('each sentence says its own part', () => {
  const at = { kind: 'detail', room: 'yard', detail: 'old_well' };
  assert.equal(
    act({ target: at, aliases: ['dig', 'delve'], policy: {}, costs: [{ resource: 'mv', amount: 3 }], check: { kind: 'luck', chance: 40 }, duration: 60, cooldown: 120, outcomes: { success: { steps: [{}] }, failure: { steps: [{}] } } }), // prettier-ignore
    'The player does it at the old_well in yard, if it is night. The player can type “dig” or “delve”. It costs 3 MV. ' +
      'Its test is 40% luck. When it works: ring it. When the test fails: ring it. It takes 1 minute of game time, which passes at once. ' +
      'It cannot be done again for 2 minutes (game).',
  );
  const craft = { consume: { quantity: 2, items: ['eel (eel_1)', 'eel (eel_2)', 'cod'] }, yield: { items: ['stew'] } }; // prettier-ignore
  assert.match(act({ target: { kind: 'use', tool: { tag: 'rod' } }, craft }), /with an item tagged rod\. It uses up 2 of eel or cod and gives stew\./); // prettier-ignore
  const one = (side: object) => act({ target: { kind: 'use', tool: { tag: 'axe' } }, craft: side });
  assert.match(one({ yield: { items: ['log'] } }), /tagged axe\. It gives log\.$/);
  assert.match(one({ consume: craft.consume }), /It uses up 2 of eel or cod\.$/);
  assert.match(act({ target: { kind: 'spell', word: 'lux', aimed: { scopes: ['room_occupants', 'inventory'] } } }), /says “lux” at someone there or an item they carry\./); // prettier-ignore
  assert.match(
    act({ command: 'use_service' }),
    /^What it does is the game’s own: getting a service\./,
  );
  const move = { kind: 'move', strike: {} };
  assert.equal(act({ target: move }), 'The player lines it up in a fight, and a round uses it.');
  assert.equal(act({ target: move, policy: {} }), 'The player lines it up in a fight, if it is night, and a round uses it.'); // prettier-ignore
  const test = (check: object) => /Its test is (.*?)\. */.exec(act({ target: at, check }))![1];
  assert.deepEqual(
    [
      test({ kind: 'threshold', resource: 'mv', difficulty: 5 }),
      test({ kind: 'attribute_threshold', attribute: 'wits', difficulty: 6 }),
      test({ kind: 'attribute_threshold', attribute: 'str', difficulty: 6 }),
      test({ kind: 'opposed', skill: 'stealth', npc: 'bess' }),
      test({ kind: 'track', skill: 'hunting' }),
    ],
    [
      'at least 5 MV',
      'wits of at least 6',
      'strength of at least 6',
      'stealth against bess',
      'finding a trail by hunting',
    ],
  );
  assert.equal(
    told(skillSaid({ profession: 'Woodcraft', prerequisite: {}, hidden: true, growth: [1, 2] }, v, named)), // prettier-ignore
    'It is listed under Woodcraft. They can learn it if it is night. It is hidden until they can. It grows with use, to level 3.',
  );
  assert.equal(
    told(statusSaid({ kind: 'debuff', modifies: [{ attribute: 'str', modifier: -2 }], ticks: [{ resource: 'hp', per_tick: 4 }], resistances: { fire: 50, cold: -20 }, blocks: ['cast'], fear: true, concealment: 'hidden' }, v, named)), // prettier-ignore
    'It is a bad status. While it lasts, strength is 2 lower; it gives 4 HP each time; fire damage is 50% lower and cold damage is 20% higher; they cannot do cast; they flee a fight; they are hidden.',
  );
  assert.equal(told([lastsSaid({ duration: 'permanent' }, v, clock), eachSaid({ tick_every: 60 }, v, clock)]), 'When it is cured. Every minute (game).'); // prettier-ignore
});

// Breaks: a scripted action offered `command` (or a command action `check`) by Add…'s Settings or Mechanics
test("an action's Add… offers no field of the other action definition", async () => {
  for (const [doc, other] of [
    [{ outcomes: { success: {} } }, 'command'],
    [{ command: { verb: 'x' } }, 'check'],
  ] as const) {
    const s = await page('actions', doc);
    await s.press('＋ Add to it');
    const offers = s
      .all()
      .map((x) => String(x.key))
      .filter((k) => /^(add|mechanic) /.test(k));
    assert.ok(offers.length > 2, offers.join());
    assert.ok(
      !offers.some((k) => k.startsWith(`add ${other} `) || k.startsWith(`mechanic ${other} `)),
      offers.join(),
    );
  }
});

// Breaks: a number the file cannot hold written and the world refused, letters dropped without a word, or an hour typed as
// the clock shows it not taken.
test('a number field says why it does not take what was typed, and writes nothing', async () => {
  const { field } = await import('./build/form.tsx');
  const { file } = await page('reactions', LEVER);
  const hours = defs.Policy.anyOf.find((x: any) => x.properties?.from).properties;
  const { fare } = defs['source.TransportDefinition'].properties;
  const typed = async (k: string, node: object, t: string) => {
    const at = { file, kind: 'reactions', defs, seen: [] } as never;
    const drawn = () => nodes(field(at, [k], node as never, 5));
    const box = () => drawn().find((x) => x.props?.onChangeText)!.props;
    (box().onChangeText(t), box().onBlur(), await settle());
    const said = drawn().filter((x) => x.type === 'Text').map(words); // prettier-ignore
    return [posts.splice(0).map((o: any) => o.value), said, box().defaultValue];
  };
  posts.length = 0;
  assert.deepEqual(await typed('fare', fare, '-3'), [[], ['It is 0 or more.'], '-3']);
  assert.deepEqual(await typed('fare', fare, 'free'), [[], ['Type a whole number.'], 'free']);
  assert.deepEqual(await typed('fare', fare, '2.5'), [[], ['Type a whole number.'], '2.5']);
  assert.deepEqual(await typed('fare', fare, '20:00'), [[], ['Type a whole number.'], '20:00']);
  assert.deepEqual(await typed('fare', fare, '7'), [[7], [], '5']);
  const hour = 'Type a whole hour, such as 20:00.';
  assert.deepEqual(await typed('from', hours.from, '20:30'), [[], [hour], '20:30']);
  assert.deepEqual(await typed('from', hours.from, '20:00'), [[20], [], '5']);
  assert.deepEqual(await typed('fare', fare, '-3'), [[], ['It is 0 or more.'], '-3']);
  let redrawn = 0;
  known.redraw = () => void redrawn++;
  assert.deepEqual(await typed('fare', fare, '5'), [[], [], '5'], 'its own again: nothing to say');
  assert.ok(redrawn, 'and the line about -3 goes');
});

// Breaks (loka-mgcff.25): a word its field cannot hold sent for the server to refuse, with nothing said under its box; one it
// can hold refused; a fact started at a word or a number it may never
// hold, or refused one by what its last build held.
test('a word its field cannot hold is said under its box, and not sent', async () => {
  const { field } = await import('./build/form.tsx');
  const { rootDoc } = await import('./build/generic.tsx');
  const { file } = await page('reactions', LEVER);
  const typed = async (
    path: string[],
    node: unknown,
    t: string,
    was: unknown = 'was',
    of = file,
  ) => {
    // prettier-ignore
    const at = { file: of, kind: 'reactions', defs, seen: [] } as never;
    const drawn = () => nodes(field(at, path, node as never, was));
    const box = () => drawn().find((x) => x.props?.onChangeText)!.props;
    (box().onChangeText(t), box().onBlur(), await settle());
    const said = drawn().filter((x) => x.type === 'Text').map(words); // prettier-ignore
    return [posts.splice(0).map((o: any) => o.value), said, box().defaultValue === t];
  };
  posts.length = 0;
  const { weather } = defs.Policy.anyOf.find((x: any) => x.properties?.weather).properties;
  const release = { $ref: '#/$defs/ReleaseVersion' };
  const kernel = { $ref: '#/$defs/KernelApiVersion' };
  const keyword = { $ref: '#/$defs/SpokenKeyword' };
  const key = 'Type lowercase letters, digits and _, with a letter first.';
  for (const [name, node, bad, why, good] of [
    ['weather', weather, 'Heavy rain', key, 'heavy_rain'],
    ['keyword', keyword, 'old mill', 'Type one word of up to 32 lowercase letters.', 'mill'],
    ['version', release, '1.4', 'Type three numbers with dots, such as 1.4.0.', '1.4.1'],
    ['at_least', kernel, '1', 'Type two numbers with a dot, such as 1.2.', '1.3'],
  ] as const) {
    assert.deepEqual(await typed([name], node, bad), [[], [why], true]);
    assert.deepEqual(await typed([name], node, good), [[good], [], false]);
  }
  const turned = { value_type: { type: 'int', maximum: 99, default: 0 } }; // since the last build
  files.set('facts.json', { facts: { coins: turned } });
  for (const _ of [1, 2]) (rootDoc('facts.json'), await settle());
  const was = known.story;
  const fact = (k: string, value_type: object) => ({ key: k, ref: k, value_type });
  const built = () =>
    // again after each write, which reads the story anew
    (known.story = {
      ...was,
      facts: [
        fact('mood', { type: 'enum', values: ['calm', 'angry'], default: 'calm' }),
        fact('coins', { type: 'int', minimum: 0, maximum: 9, default: 0 }),
      ],
    } as never);
  built();
  const start = (k: string) => ['facts', k, 'value_type', 'default'];
  const word = { $ref: '#/$defs/Key' };
  const no = 'This fact does not take that.';
  assert.deepEqual(await typed(start('mood'), word, 'happy', 'calm'), [[], [no], true]);
  const whole = { type: 'integer' };
  assert.deepEqual(await typed(start('coins'), whole, '12', 0), [[], ['It is 9 or less.'], true]);
  assert.deepEqual(await typed(start('mood'), word, 'angry', 'calm'), [['angry'], [], false]);
  built();
  assert.deepEqual(await typed(start('coins'), whole, '12', 0, 'facts.json'), [[12], [], false]);
  known.story = was;
});

// Breaks (loka-jh7pl): a length of time shown or written as a bare count of seconds; one that is no length written, or thrown
// away with no word why; real time said where the world keeps none, or of a moment; our hours in a world with its own; a wait
// in bare seconds.
test('a length of time is typed and shown in words, with what it is in real time', async () => {
  const open = async (cart?: object) => {
    const p = await page('reactions', { ...LEVER, cooldown: 7200 }, cart);
    await p.press('Edit how often');
    await p.press('2 hours');
    return p;
  };
  const p = await open();
  const box = () => p.all().find((x) => x.props?.onChangeText)!.props;
  const typed = async (t: string) => {
    (box().onChangeText(t), box().onBlur(), await settle());
    return posts.splice(0);
  };
  assert.deepEqual([box().accessibilityLabel, box().defaultValue], ['Not again for', '2 hours']);
  assert.ok(p.says().includes('About 2 minutes of real time.'), p.says().join(' | '));
  posts.length = 0;
  assert.deepEqual(await typed('1 day'), [{ path: ['cooldown'], value: 86400 }]);
  assert.deepEqual([await typed('a while'), box().defaultValue], [[], 'a while']);
  assert.ok(p.says().includes('Type a time, such as 2 days, 3 hours or 90 minutes.'));
  let drawn = 0;
  known.redraw = () => void drawn++;
  assert.deepEqual(
    [await typed('2 hours'), drawn],
    [[], 1],
    'its own again: the page drawn without that line',
  );
  assert.ok(!p.says().some((w) => /^Type a time/.test(w)));
  await typed('');
  assert.ok(
    p.says().some((w) => /^Type a time/.test(w)),
    'emptied is no length',
  );
  assert.deepEqual(await typed('0 minutes'), [], 'a rule cannot wait no time');
  assert.ok(p.says().includes('It is 1 second or more.'));
  assert.deepEqual(await typed('45'), [{ path: ['cooldown'], value: 45 }]);
  const { lengthAt } = await import('./build/lasting.tsx');
  const field = (kind: string, path: string[], value?: number) =>
    lengthAt({ file: 'a.json', kind } as never, path, {}, { as: 'scalar', type: 'integer' } as never, value) as any[]; // prettier-ignore
  field('statuses', ['duration'])[0].props.onChangeText('');
  assert.ok(!field('statuses', ['duration'])[1], 'an optional one may be left empty');
  assert.ok(field('quests', ['deadline', 'after'], 7200)[1]);
  assert.ok(!field('quests', ['deadline', 'at'], 7200)[1], 'a moment is not so long');
  canon = { calendar: { units_per_hour: 100, hours_per_day: 10 } };
  assert.equal(field('reactions', ['cooldown'], 1200)[0].props.defaultValue, '1 day 2 hours');
  assert.deepEqual(
    await typed('3 hours'),
    [{ path: ['cooldown'], value: 300 }],
    'by its own calendar',
  );
  const { length } = await import('./build/abilitysaid.ts');
  assert.deepEqual([1000, 300, 1200].map(length), ['1 day', '3 hours', '12 hours'], 'and so in a sentence'); // prettier-ignore
  canon = {};
  const wait = await page('reactions', LEVER);
  await wait.press('Edit what it does');
  await wait.press('5 minutes');
  assert.ok(wait.all().some((x) => x.props?.onChangeText && x.props.defaultValue === '5 minutes'));
  const none = await open({ requires: CART.requires });
  assert.ok(!none.says().some((w) => /real time/.test(w)));
});

// Breaks: a whole When, Only if, Then or one line of them that each holder gives read as `Always.`, `undefined` or nothing, or a
// press there that writes over it unasked.
test('a part of a rule that each holder gives is said by its name, and no press writes over it', async () => {
  const given = (param: string) => ({ param });
  const rule = (r: object) =>
    page('behaviours', { params: ['ev', 'cond', 'do'], reactions: { r } });
  const p = await rule({ on: given('ev'), when: given('cond'), steps: given('do') });
  const all = p.says().join(' | ');
  for (const w of ['The given ev.', 'The given cond.', 'The given do.'])
    assert.ok(p.says().includes(w), `${w}: ${all}`);
  assert.doesNotMatch(all, /Always|undefined|…/i);
  posts.length = 0;
  const names = (p: Awaited<ReturnType<typeof page>>) => p.all().filter((x) => x.props?.accessibilityRole === 'button').map((x) => x.props.accessibilityLabel ?? words(x)); // prettier-ignore
  /** What pencil `at`, then the words it opens on, offer that was not there. */
  const offered = async (at: string, given: string, on = p) => {
    const before = names(on);
    await on.press(at);
    if (on.button(given)) await on.press(given);
    return names(on).filter((x) => !before.includes(x) && x !== given);
  };
  assert.deepEqual(await offered('Edit when it happens', 'the given ev'), []);
  assert.deepEqual(await offered('Edit what it does', 'the given do'), []);
  assert.deepEqual(await offered('Edit only if', 'the given cond'), [
    'Not',
    'Remove',
    'and…',
    'or…',
  ]);
  assert.deepEqual(posts, []);

  // Also breaks: a list a holder gives read as no condition, or offered another verb, which writes over it; what is
  // written over a part a holder gives held for ever, as the schema of a rule knows no such part.
  for (const [when, said] of [
    [{ op: 'all', items: given('cond') }, 'all of the given cond'],
    [given('cond'), 'the given cond'],
  ] as const) {
    const it = await rule({ on: { event: 'clock_hour' }, when, steps: [{ op: 'narrate', text: 'bolt' }] }); // prettier-ignore
    assert.deepEqual(await offered('Edit only if', said, it), ['Not', 'Remove', 'and…', 'or…']);
    await it.press('Not');
    assert.deepEqual(posts.splice(0).map((o: any) => o.value), [{ op: 'not', item: when }]); // prettier-ignore
  }

  const one = await rule({
    on: { event: 'clock_hour' },
    when: { op: 'any', items: [{ op: 'has_item', item: 'key' }, given('cond')] },
    steps: [{ op: 'narrate', text: 'bolt' }, given('do')],
  });
  const said = one.says();
  for (const w of ['or the given cond.', 'The given do.']) assert.ok(said.includes(w), `${w}: ${said.join(' | ')}`); // prettier-ignore
});

// Breaks: the stop after a value that takes the whole line on a phone left alone at the far right, outside the value's box.
test('a stop after a value that is being changed stands in its box', () => {
  const value = { text: 'a long fact', key: 'v', open: false, press: none };
  const box = nodes(sentence(['It needs “', value, '”.'], true)).find((x) => x.props?.onPress);
  assert.equal(words(box), '“a long fact”.');
  assert.equal(box.props.accessibilityLabel, 'a long fact');
});

// Breaks: an action's own page with no way to a rule that waits for it, or with one that never runs: a command's, or a
// pattern's (loka-mgcff.35).
test("an action's Add starts a rule that waits for it, not a command's or a pattern's", async () => {
  const waits = async (doc: object, named = true) => {
    const p = await page('actions', doc);
    if (named) known.files = { [ref('action', 'ring')]: p.file };
    await p.press('＋ Add to it');
    return p.all().map((x) => String(x.key)).filter((k) => k.startsWith('rule ')); // prettier-ignore
  };
  const own = { outcomes: { success: {} } };
  assert.deepEqual(await waits(own), ['rule {"event":"action_completed","action":"ring"}']);
  assert.deepEqual(await waits({ command: { verb: 'x' } }), []);
  assert.deepEqual(await waits(own, false), []);
  assert.deepEqual(await waits({ ...own, extends: 'unread' }), []); // it may run a command
});

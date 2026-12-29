// size: allow 750, the quest page: its cases share one compiled world and the page over it
// A quest's own page (author/build/quest.tsx, questpage.tsx, questwalk.tsx, questjournal.tsx, questways.ts). Its sentences are
// questsaid.test.ts's. What acts on a quest is the kernel's to say (questpath.test.ts); here, how the page says it, where a line leads and what an Add writes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

let side = '';
Object.assign(globalThis, {
  addEventListener() {},
  localStorage: { getItem: () => null, setItem() {} },
  sessionStorage: {
    getItem: () => side || null,
    setItem: (_: string, id: string) => void (side = id),
  },
  fetch: async () => new Response('{}'), // the Hold
});
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { run, wire } = await import('./build/roomedit.tsx');
const { cursor, opened } = await import('./build/formwrite.ts');
const { conversations } = await import('./build/conversation.tsx');
const { happens } = await import('./build/homes.tsx');
const { sheets } = await import('./build/sheet.tsx');
const { sheetOf } = await import('./build/story.tsx');
await import('./build/generic.tsx'); // the import cycle's root
await import('./build/quest.tsx');
await import('./build/area.tsx');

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
const [RING, OLD, HOB, HALL] = [
  at('quest', 'ring'),
  at('quest', 'old'),
  at('npc', 'hob'),
  at('room', 'hall'),
];
const FILE = 'areas/keep/quests/ring.json';
const quest = ref('quest', 'ring');
const has = { op: 'has_item', item: 'ring' };
const active = { op: 'quest_state', quest: 'ring', state: 'active' };
const ready = { op: 'quest_ready', quest: 'ring' }; // its goal, read from it as the world is built: no copy to go stale
const SOURCE = {
  name: { prose: 'The ring' },
  objective: { evidence: 'current_state', policy: has },
  offer: { label: { prose: 'Offer' }, target: { kind: 'npc', npc: 'hob' } },
  deadline: { after: 7200, outcome: 'late' },
  journal: {
    active: { prose: 'Look.' },
    objectives_met: { prose: '~' },
    resolved: { prose: '~' },
    failed: { prose: '~' },
    abandoned: { prose: '~' },
    outcomes: { kept: { prose: 'Mine.' } },
  },
};
const enters = (key: string) => ({ event: 'entity_entered_room', room: ref('room', key) });
const canon = (): any => ({
  calendar: { units_per_hour: 100, hours_per_day: 10 },
  quests: {
    [RING]: {
      ...SOURCE,
      objective: {
        evidence: 'current_state',
        policy: { op: 'has_item', item: ref('item', 'ring') },
      },
      offer: { label: 'x', target: { kind: 'npc', npc: ref('npc', 'hob') } },
    },
    [OLD]: {
      objective: { evidence: 'current_state' },
      offer: { label: 'x', target: { kind: 'detail', room: ref('room', 'hall'), detail: 'sign' } },
    },
  },
  dialogues: {
    [at('dialogue', 'ask')]: {
      npc: ref('npc', 'hob'),
      quest,
      prompt: 'p',
      choices: { given: { label: 'l' } },
    },
  },
  scripted_actions: {
    [at('action', 'sell')]: {
      outcomes: { success: { steps: [{ op: 'quest.resolve', quest, outcome: 'sold' }] } },
    },
  },
  reactions: {
    [at('reaction', 'keep')]: {
      on: enters('hall'),
      steps: [{ op: 'quest.resolve', quest, outcome: 'kept' }],
    },
    [at('reaction', 'glad')]: { on: { event: 'quest_resolved', quest }, steps: [] },
    [at('reaction', 'hint')]: { on: enters('yard'), steps: [] },
  },
});
const hall = {
  ref: HALL,
  key: 'hall',
  file: 'areas/keep/rooms/hall.json',
  area: 'keep',
  title: 'The Hall',
  exits: [],
};
const yard = { ...hall, ref: at('room', 'yard'), key: 'yard', area: 'moor', title: 'The Yard' };

let [posts, opens]: [[string, any][], string[]] = [[], []];
let source: Record<string, unknown>;
let shown: string; // the quest whose page it is
let clock: object; // the world's time_policy, or none
let game: any; // the compiled one
let played: { state: string; remaining?: number } | undefined;
const settle = () => new Promise((r) => setTimeout(r, 5));
const api = async (path: string, sent?: any): Promise<[number, any]> => {
  if (sent) {
    posts.push([path, sent]);
    return [200, { id: posts.length, files: [`areas/keep/${sent.kind}/${sent.name}.json`] }];
  }
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) return [200, { $defs: defs, $ref: `#/$defs/source.${dir}` }];
  if (path.startsWith('/users')) return [200, []];
  const file = decodeURIComponent(/file=(.*)$/.exec(path)?.[1] ?? '');
  const doc =
    file === FILE
      ? source
      : file === 'cartridge.json'
        ? { requires: { capabilities: {} }, ...clock }
        : {};
  const kind = /(\w+)\/\w+\.json$/.exec(file)?.[1] ?? file.replace('.json', '');
  return [200, { bytes: JSON.stringify(doc), sha256: 'S', kind }];
};
beforeEach(() => {
  [posts, opens, side, played, shown] = [[], [], '', undefined, 'ring'];
  source = structuredClone(SOURCE);
  clock = { time_policy: { profile: 'real_elapsed', rate: 50 } };
  game = canon();
  opened.clear();
  wire(
    api,
    () => {},
    () => {},
  );
  const world = { entityIds: {}, state: {}, cartridge: {} };
  give({
    canon: () => game,
    here: () => 'yard',
    game: {
      text: () => undefined,
      view: () => ({ view: { entities: [], journal: played ? [{ quest, ...played }] : [] } }),
      world: () => world,
    },
  } as never);
  Object.assign(known, {
    redraw() {},
    api,
    open: (id: string) => opens.push(id),
    here: () => 'yard',
    rooms: [yard, hall],
    nodes: [RING, OLD, HOB, at('npc', 'ann')].map((r) => ({
      kind: /:(\w+)\//.exec(r)![1],
      ref: r,
    })),
    files: {
      [RING]: FILE,
      [HOB]: 'areas/keep/npcs/hob.json',
      [at('reaction', 'keep')]: 'areas/keep/reactions/keep.json',
      [at('action', 'sell')]: 'areas/keep/actions/sell.json',
    },
    story: {
      names: {
        [RING]: 'The ring',
        [HOB]: 'Hob',
        [at('reaction', 'keep')]: 'When anyone enters The Hall',
      },
      bundled: { [OLD]: 'areas/keep.json' },
      homes: {},
      graph: {
        nodes: [],
        edges: ['hint', 'keep', 'glad'].map((k) => ({
          from: at('reaction', k),
          to: RING,
          path: '.when',
        })),
      },
    },
  });
});
const buttons = (el: unknown) => nodes(el).filter((n) => /button|link/.test(n.props?.accessibilityRole)); // prettier-ignore
const name = (n: any) => n.props.accessibilityLabel ?? words(n);
const labels = (el: unknown) => buttons(el).map(name);
const press = async (el: unknown, label: string) => {
  const b = buttons(el).find((n) => name(n) === label);
  assert.ok(b, `${label} among ${labels(el).join(' | ')}`);
  b.props.onPress({ stopPropagation() {} });
  await settle();
};
/** The page once its file, words and schema are read, its foot's lists open. */
const page = async (...folds: string[]) => {
  for (const f of folds.length ? folds : ['adds', 'rest'])
    opened.add(`areas/keep/quests/${shown}.json ${f}`);
  known.files = { ...known.files }; // a new /story: each file is read again
  for (let i = 0; i < 4; i++) (sheets.quest.body(shown), await settle());
  return () => sheets.quest.body(shown);
};
const type = (el: unknown, label: string, text: string) =>
  nodes(el)
    .find((n) => n.props?.accessibilityLabel === label)!
    .props.onChangeText(text);
const LOFT = { ...hall, ref: at('room', 'loft'), key: 'loft', title: 'The Loft' };
/** What rule the Add `label` writes, its box typed in first. */
const rule = async (label: string, box?: string) => {
  const draw = await page();
  if (box) type(draw(), box, 'x');
  await press(draw(), label);
  const ops = posts.length ? wrote().at(-1) : [];
  return Object.fromEntries(ops.map((o: any) => [o.path.join('.'), o.value]));
};
const wrote = () => posts.flatMap(([p, s]) => (p === '/change' ? [s.ops] : []));

// Breaks: a quest still opening its plain form, or one kept in its area's one file a page it has no file for.
test('a quest opens its own page from every list, one in an area file its fields', async () => {
  assert.equal(sheetOf(RING), 'quest:ring');
  assert.equal(sheetOf(at('reaction', 'keep')), 'def:areas/keep/reactions/keep.json');
  await press(sheets.area.body('keep'), 'The ring');
  await press(sheets.area.body('keep'), 'old');
  assert.deepEqual(opens, ['quest:ring', 'def:areas/keep.json']);
});

// Breaks: an ending with no way to it shown, the time limit unsaid, a way that opens nothing, or an answer without its words.
test('its endings each say what brings them, and lead there', async () => {
  const draw = await page();
  const said = words(draw());
  assert.match(said, /Given.*The player says “unwritten answer” to Hob\./);
  assert.match(
    said,
    /Late.*Time runs out 2h of game time after it starts, about 2m of real time\./,
  );
  await press(draw(), 'Edit “kept”');
  await press(draw(), 'When anyone enters The Hall');
  await press(draw(), 'sell');
  assert.deepEqual(opens, [
    'def:areas/keep/reactions/keep.json',
    'def:areas/keep/actions/sell.json',
  ]);
});

// Breaks: a new ending that says nothing in play and asks for no words, the cursor in them (loka-mgcff.24), its rule
// with the typed words for a key, on another quest's play or in a room its area may not name, an ending no key can be
// made of written, a press with no name typed that says nothing (as when a field is being written), or not beside its box, or a rule whose condition's module is off.
test('a typed ending makes the rule that brings it, in a room of its own area', async () => {
  const draw = await page();
  void run(settle); // a field's words, still being written
  await press(draw(), 'Add ending');
  assert.match(words(draw()), /Add ending.*Type the name first, in New ending, then press Add/s);
  type(draw(), 'New ending', ' 9 lives ');
  await press(draw(), 'Add ending');
  assert.equal(posts.length, 0);
  assert.match(words(draw()), /Add ending.*Start the name with a letter/s);
  type(draw(), 'New ending', " Ring's Sold ");
  await press(draw(), 'Add ending');
  assert.equal(posts[0]![1].area, 'keep');
  const [on, own] = wrote().map((ops) =>
    Object.fromEntries(ops.map((o: any) => [o.path.join('.'), o.value])),
  );
  assert.deepEqual(on, { 'requires.capabilities.policy': 1 });
  assert.deepEqual(own, {
    on: { event: 'entity_entered_room', room: 'hall', player: true },
    when: ready,
    steps: [
      { op: 'quest.resolve', outcome: 'rings_sold', quest: 'ring' },
      { op: 'narrate', text: { prose: '~' } },
    ],
  });
  assert.match(cursor()!, /"steps",1,"text"\]$/); // the cursor in the words' box
  assert.ok(!nodes(draw()).some((n) => /New ending/.test(n.props?.accessibilityLabel) && n.props.defaultValue)); // prettier-ignore
});

// Breaks: a new rule that ends the quest while its goal is not met, whose step the engine refuses with the player's move, or
// that waits for a state the quest has left; or an ending offered for a quest the engine ends itself.
test('a new ending waits for the goal, however the goal is met', async () => {
  const when = async (add: string, box: string) => {
    const draw = await page();
    type(draw(), box, 'x');
    await press(draw(), add);
    return wrote()
      .at(-1)
      .find((o: any) => o.path[0] === 'when').value;
  };
  assert.deepEqual(await when('Add ending', 'New ending'), ready);
  source.objective = { evidence: 'post_activation_event', item_acquired: 'ring' };
  const met = { ...active, state: 'objectives_complete' };
  assert.deepEqual(await when('Add ending', 'New ending'), ready);
  assert.deepEqual(await when('Add way to fail', 'New way to fail'), {
    op: 'any',
    items: [active, met],
  });
  game.quests[RING].patrol = { npc: ref('npc', 'hob') };
  const draw = await page();
  assert.ok(!labels(draw()).includes('Add ending'));
  assert.match(words(draw()), /Completed.*The goal is met\./);
});

// Breaks: a rule that starts the quest and one that ends it both set off by one move, which the engine refuses with the move,
// so the room is shut for good: from the game's rules, or from two made before it compiles.
test('no one move both starts and ends it', async () => {
  known.rooms = [yard, hall, LOFT];
  const start = await rule('Rule that starts it'); // `keep` ends it in the hall
  assert.deepEqual(start.on, { event: 'entity_entered_room', room: 'loft', player: true });
  assert.deepEqual(start.steps, [{ op: 'quest.activate', quest: 'ring' }]);
  for (const [add, box] of [
    ['Add ending', 'New ending'],
    ['Add way to fail', 'New way to fail'],
  ])
    assert.equal((await rule(add!, box)).on.room, 'hall');
  known.rooms = [yard, LOFT];
  const sent = posts.length;
  await rule('Add way to fail', 'New way to fail');
  assert.equal(posts.length, sent);
  const draw = await page();
  assert.match(words(draw()), /Add a room first/);
  const box = nodes(draw()).find((n) => n.props?.accessibilityLabel === 'New way to fail')!;
  assert.equal(box.props.defaultValue, 'x', 'what was typed is lost');
  // once the game holds that rule, what it waits for there is what counts
  const key = posts.find(([, s]) => s.kind === 'reactions')![1].name;
  game.reactions[at('reaction', key)] = {
    on: enters('yard'),
    steps: [{ op: 'quest.activate', quest }],
  };
  assert.equal((await rule('Add way to fail', 'New way to fail')).on.room, 'loft');
  // nor does it start where a rule fails it
  game.reactions = {
    [at('reaction', 'slip')]: {
      on: enters('den'), // where no rule was made here, so only the game says it is taken
      steps: [{ op: 'quest.fail', quest, outcome: 'fled' }],
    },
  } as never;
  known.rooms = [{ ...hall, ref: at('room', 'den'), key: 'den' }];
  const now = posts.length;
  await rule('Rule that starts it');
  assert.equal(posts.length, now, 'started where it fails');
  game.reactions[at('reaction', 'begin')] = {
    on: { event: 'entity_entered_room' },
    steps: [{ op: 'quest.activate', quest }],
  };
  known.rooms = [yard, hall];
  await rule('Add ending', 'New ending');
  assert.equal(posts.length, now, 'a rule for any room takes them all');
});

// Breaks: two endings set off by the same thing, so that the second never comes; or none at all once each room has one.
test('each new ending waits in a room of its own while there is one', async () => {
  const at_ = (key: string) => ({ ...hall, ref: at('room', key), key, title: key });
  known.rooms = [hall, at_('nook'), at_('well')]; // `keep` ends it in the hall
  const next = async (add: string) => (await rule(add, add.replace('Add', 'New'))).on.room;
  assert.deepEqual(
    [await next('Add ending'), await next('Add way to fail'), await next('Add ending')],
    ['nook', 'well', 'hall'],
  );
});

// Breaks: the endings taking every room of a quest that nothing starts yet, so that Add rule that starts it is refused; or the
// rules that start it, so that no ending can be added.
test('the last free room is left for what the quest still lacks', async () => {
  const START = 'Rule that starts it';
  const rooms = async (key: string, offer: unknown, ...adds: string[]) => {
    shown = key; // a quest no other test makes rules for
    game.quests[at('quest', key)] = { ...game.quests[RING], offer };
    known.nodes = [...known.nodes, { kind: 'quest', ref: at('quest', key) }] as never;
    known.files = { ...known.files, [at('quest', key)]: `areas/keep/quests/${key}.json` };
    const got = [];
    for (const add of adds)
      got.push((await rule(add, add === START ? undefined : add.replace('Add', 'New'))).on.room);
    return got;
  };
  known.rooms = [hall, LOFT];
  const [end, fail] = ['Add ending', 'Add way to fail'];
  assert.deepEqual(await rooms('lamp', undefined, end, fail, START), ['hall', 'hall', 'loft']);
  assert.deepEqual(await rooms('bell', undefined, START, START, end), ['hall', 'hall', 'loft']);
  const { offer } = game.quests[RING]; // starts it, so no room is kept
  assert.deepEqual(await rooms('book', offer, end, fail), ['hall', 'loft']);
  known.rooms = [hall];
  assert.deepEqual(await rooms('coin', undefined, end, fail), ['hall', 'hall']); // the only room is no reason to refuse
});

// Breaks: an ending whose rule leaves out what its parent asks for, or names it as the compiled game does.
test('a new ending of a quest that extends another waits for the whole goal', async () => {
  source = { extends: 'old_ring', name: SOURCE.name, objective: { evidence: 'current_state' } };
  assert.deepEqual((await rule('Add ending', 'New ending')).when, ready);
  delete (source as any).objective;
  assert.match(words((await page())()), /When the player has ring\./, 'read from its parent');
  delete game.quests[RING]; // not compiled yet: what its parent asks for is not known
  known.made = { 'quest:ring': FILE };
  const draw = await page();
  assert.match(words(draw()), /Its goal is written in the quest it extends\./);
  assert.ok(
    !labels(draw()).some((l) => /Add ending|Add way to fail/.test(l)),
    labels(draw()).join(),
  );
});

// Breaks: an ending offered for a swap, which the engine ends itself; an offer by no one, which does not compile.
test('an Add the compiler or the engine would refuse is not there', async () => {
  known.nodes = known.nodes.filter((n) => n.kind !== 'npc');
  delete (source as any).offer;
  game.quests[RING].exchange = {};
  const draw = await page();
  assert.ok(!labels(draw()).some((l) => /^(Add ending|Offer)$/.test(l)), labels(draw()).join());
  assert.match(words(draw()), /add a person first/);
  game.quests[RING].expedition = {};
  source = { name: SOURCE.name, objective: { evidence: 'expedition' }, expedition: {} };
  assert.doesNotMatch(
    words((await page())()),
    /add a person first/,
    'an expedition takes no offer',
  );
});

// Breaks: a new rule about its end that names no ending, which the schema refuses.
test('Add rule waits for its first ending, or with none its start', async () => {
  await press((await page())(), 'Add rule');
  const on = { event: 'quest_resolved', quest: 'ring', outcome: 'given' };
  assert.deepEqual(wrote().at(-1)[0].value, on);
  game.dialogues = game.scripted_actions = game.reactions = {} as never;
  await press((await page())(), 'Add rule');
  assert.deepEqual(wrote().at(-1)[0].value, { event: 'quest_activated', quest: 'ring' });
});

// Breaks: what its parent wrote not shown, behind a pencil that writes blanks over it, or offered again; words it gives one
// ending written over the others'.
test('what its parent wrote is read here, not changed or offered again', async () => {
  source = { extends: 'old_ring', name: SOURCE.name };
  let draw = await page('adds');
  const adds = () => labels(draw()).filter((l) => /Journal|Offer|Time limit|Hint|Other/.test(l));
  const pencils = () => labels(draw()).filter((l) => /^Edit (?!what it is)/.test(l));
  const ends = ['given', 'kept', 'sold', 'late'].map((e) => `Edit “${e}”`);
  assert.deepEqual([adds(), pencils()], [[], ends]);
  await press(draw(), 'Edit “late”');
  assert.ok(!labels(draw()).includes('Write words for this one only'), 'a rule’s words alone');
  assert.ok(!nodes(draw()).some((n) => /Mine|Look/.test(n.props?.defaultValue ?? '')));
  await press(draw(), 'Edit “late”');
  assert.ok(!labels(draw()).includes('Edit how it begins'), 'nothing in it is its own');
  for (const its of [/Begins.*Look\./, /with Hob\./, /Mine\./, /What has no pencil is written in old ring\./])
    assert.match(words(draw()), its); // prettier-ignore
  source = { ...source, journal: { active: { prose: 'Now.' } } };
  draw = await page('adds');
  assert.match(words(draw()), /Now\./);
  assert.doesNotMatch(words(draw()), /Look\./);
  await press(draw(), 'Edit “late”');
  await press(draw(), 'Write words for this one only');
  assert.deepEqual(wrote()[0], [
    { path: ['journal', 'outcomes'], value: { late: { prose: '~' } } },
  ]);
});

// Breaks: a child that changes one part of what its parent wrote shown without the rest of it.
test('a part it changes keeps the rest of its parent’s', async () => {
  const offer = { label: { prose: 'Ask' } };
  source = { extends: 'old_ring', name: SOURCE.name, offer, deadline: { outcome: 'late' } };
  const said = words((await page('none'))());
  assert.match(
    said,
    /The player picks “Ask” with Hob\..*Time runs out 2h of game time after it starts, about 2m of real time\./,
  );
});

// Breaks: how many ways it ends counted wrong, or counted for one; a pencil beside words that stand open to be written.
test('it counts its ways to end, and words to write need no pencil', async () => {
  const draw = await page('none');
  const pencils = labels(draw()).filter((l) => l.startsWith('Edit '));
  // a stop's words and its sentence share one
  assert.deepEqual(pencils, ['Edit what it is', 'Edit how it begins', 'Edit the goal', 'Edit “given”', 'Edit “kept”', 'Edit “sold”', 'Edit “late”']); // prettier-ignore
  game.dialogues = game.scripted_actions = {} as never;
  assert.match(words((await page('none'))()), /Then it ends one of 2 ways/);
  delete game.quests[RING].deadline; // `keep` alone ends it now
  const one = words((await page('none'))());
  assert.match(one, /Kept/);
  assert.doesNotMatch(one, /Then it ends one of/);
});

// Breaks: a rule told once for each room of its area or each stretch after a wait, or leading to a file that is not there.
test('a rule for every room, or with a wait, is one line to its own file', async () => {
  const step = { op: 'quest.resolve', quest, outcome: 'kept' };
  const parts = ['keep_wait_1', 'drip_hall', 'drip_yard'];
  for (const k of parts) game.reactions[at('reaction', k)] = { on: enters('hall'), steps: [step] };
  const drip = { at: 'area:keep', from: 'areas/keep/reactions/drip.json', rule: 'drip' };
  for (const k of ['hall', 'yard'])
    known.story!.homes![at('reaction', `drip_${k}`)] = { ...drip, room: at('room', k) };
  const draw = await page();
  await press(draw(), 'Edit “kept”');
  const kept = () => {
    const all = nodes(draw()).filter((n) => n.props?.testID === 'loka-line');
    return buttons(all.find((n) => labels(n).includes('Edit “kept”'))).filter((n) =>
      /^When/.test(name(n)),
    );
  };
  assert.equal(kept().length, 2, kept().map(name).join());
  for (const i of [0, 1]) (kept()[i].props.onPress(), await settle());
  assert.deepEqual(opens, [
    'def:areas/keep/reactions/keep.json',
    'def:areas/keep/reactions/drip.json',
  ]);
});

// Breaks: a quest just made shown as nothing at all while the world does not compile, or said to have no end when that is not known.
test('a quest not in the game yet shows its fields', async () => {
  (known.files as any) = {};
  known.nodes = [];
  known.made = { 'quest:ring': FILE };
  const draw = await page();
  assert.match(words(draw()), /Not in the game yet: see Checks/);
  assert.ok(labels(draw()).includes('All settings'));
  assert.match(
    words(draw()),
    /What ends it shows once the game has it\..*Late.*Time runs out 2h of game time after/,
  );
  assert.doesNotMatch(words(draw()), /Nothing (starts|ends) it/);
});

// Breaks: a child not compiled yet said to have no start or end, which its parent or a rule may give it; or a quest the game
// holds with neither, said to be waiting for the game.
test('a quest with no start or end says so only once the game holds it', async () => {
  source = { extends: 'old_ring', name: SOURCE.name };
  const kept = game.quests[RING];
  delete game.quests[RING];
  const nodes = known.nodes;
  [known.nodes, known.made] = [[], { 'quest:ring': FILE }];
  const waits = words((await page('none'))());
  assert.match(waits, /What starts it shows once.*What ends it shows once/);
  assert.doesNotMatch(waits, /Nothing (starts|ends) it/);
  known.nodes = nodes;
  source = { name: SOURCE.name, objective: SOURCE.objective };
  game = { ...game, quests: { [RING]: { ...kept, offer: undefined, deadline: undefined } } };
  game.dialogues = game.scripted_actions = game.reactions = {};
  const held = words((await page('none'))());
  assert.match(held, /Nothing starts it yet\..*Nothing ends it yet\./);
  assert.doesNotMatch(held, /once the game has it/);
});

// Breaks: a room kept in its area's one file opening the area's fields.
test("an area's room opens its own page, wherever it is kept", async () => {
  known.story!.bundled![HALL] = 'areas/keep.json';
  await press(sheets.area.body('keep'), 'The Hall');
  assert.deepEqual(opens, ['room:hall']);
});

// Breaks: an Add of a field the file has, or a first value the compiler refuses: an offer by no one, a limit with no end, or one that is over in minutes of play.
test('Add offer and Add time limit start as ones that compile', async () => {
  let draw = await page();
  assert.ok(!labels(draw()).some((l) => /^(Offer|Time limit)$/.test(l)));
  source = { name: SOURCE.name, objective: SOURCE.objective };
  clock = { time_policy: { profile: 'real_elapsed', rate: 1 } };
  draw = await page();
  await press(draw(), 'Offer');
  assert.ok(
    [...opened].some((k) => k.includes('"begins","","offer"')),
    'open over the reload its compile brings',
  );
  assert.ok(!labels(draw()).includes('Time limit'), 'a pick shuts the list');
  draw = await page();
  await press(draw(), 'Time limit');
  assert.deepEqual(
    wrote().map((o) => o[0]),
    [
      { path: ['offer'], value: { label: { prose: '~' }, target: { kind: 'npc', npc: 'ann' } } },
      { path: ['deadline'], value: { after: 4000, outcome: 'late' } },
    ],
    'whole days of 1000 that last a real hour',
  );
  clock = {};
  draw = await page();
  await press(draw(), 'Time limit');
  assert.equal(wrote().at(-1)![0].value.after, 1000, 'no real clock: a day');
});

// Breaks: a stop out of the order a player meets it, or without the journal's words there.
test('it reads as the player lives it', async () => {
  const said = words((await page('none'))());
  const order = ['Begins', 'Look.', 'Goal met', 'Once the goal is met', 'one of 4 ways', 'Given', 'Kept', 'Mine.', 'Late']; // prettier-ignore
  const found = order.map((p) => said.indexOf(p));
  assert.ok(!found.includes(-1), said);
  assert.deepEqual(found, found.toSorted((a, b) => a - b), said); // prettier-ignore
  assert.doesNotMatch(
    said,
    /All settings|New ending|Once it is given up/,
    'its rare parts wait at its foot',
  );
});

// Breaks: a pencil or a value that opens or writes another's field, or two boxes open at once.
test('each of its words and values is changed where it stands', async () => {
  const draw = await page('none');
  const boxes = () => nodes(draw()).filter((n) => n.props?.onBlur);
  const at_rest = boxes().length; // the words still to write
  await press(draw(), 'Edit “kept”');
  await press(draw(), 'Edit how it begins');
  assert.equal(boxes().length, at_rest + 1);
  const box = boxes()[0];
  (box.props.onChangeText('Seek.'), box.props.onBlur());
  await settle();
  assert.deepEqual(wrote().at(-1), [{ path: ['journal', 'active'], value: { prose: 'Seek.' } }]);
  await press(draw(), 'Edit “late”');
  await press(draw(), '2h of game time');
  assert.match(words(draw()), /Runs out after/);
  await press(draw(), '2h of game time');
  assert.doesNotMatch(words(draw()), /Runs out after/, 'a second press shuts it');
  await press(draw(), '2h of game time');
  await press(draw(), 'Edit the goal');
  assert.doesNotMatch(words(draw()), /Runs out after/);
  delete (source as any).objective;
  await press((await page('none'))(), 'not set yet');
  assert.match(
    words(draw()),
    /Goal.*Something is true/,
    'a goal still to be set has nothing to set it',
  );
});

// Breaks: `once` a press where nothing is written, which opened a box that said the opposite (review of #978); or no press where it is.
test('that it can be taken once is a press only where its file says so', async () => {
  delete (source as any).repeatable;
  const draw = await page('none');
  assert.match(words(draw()), /It can be taken once\./);
  await press(draw(), 'Edit what it is');
  const once = () => nodes(draw()).filter((n) => n.props?.onPress && words(n) === 'once');
  assert.equal(once().length, 0);
  (source as any).repeatable = false;
  const own = await page('none'); // its pencil still open
  await press(own(), 'once');
  assert.match(words(own()), /Can be taken againOnOff/);
});

// Breaks: a failure said in the endings’ words; the words every ending has said, or asked for, again under each (final review F11).
test('an ending with no words of its own has the shared ones', async () => {
  const own = { resolved: { prose: 'It is done.' }, failed: { prose: 'You failed.' } };
  source.journal = { ...(source.journal as object), ...own };
  const draw = await page('none');
  assert.match(words(draw()), /Late✎You failed\./);
  assert.match(words(draw()), /one of 4 ways✎It is done\.Given✎The player says/, 'said once, over them all'); // prettier-ignore
  const all = source.journal as any;
  const mine = Object.fromEntries(['kept', 'sold', 'given', 'late'].slice(1).map((k) => [k, { prose: `${k} so.` }])); // prettier-ignore
  source.journal = { ...all, outcomes: mine };
  assert.doesNotMatch(
    words((await page('none'))()),
    /ways✎It is done\./,
    'one alone has them under it',
  );
  source.journal = all;
  await page('none');
  await press(draw(), 'Edit “given”');
  assert.doesNotMatch(words(draw()), /Every ending with no words of its own has these\./);
  await press(draw(), 'Write words for this one only');
  assert.deepEqual(wrote()[0], [{ path: ['journal', 'outcomes', 'given'], value: { prose: '~' } }]);
});

// Breaks: a hint written over the others, for the wrong stage, or not open to be written; words for an ending nothing brings,
// and for one given up, that no part of the page has.
test('its foot adds hints, and has the words no stop has', async () => {
  let draw = await page();
  await press(draw(), 'Hint once the goal is met');
  assert.deepEqual(wrote()[0], [
    { path: ['journal', 'hints'], value: { objectives_met: [{ after: 5, text: { prose: '~' } }] } },
  ]);
  assert.ok([...opened].some((k) => k.includes('"goal","","journal","hints","objectives_met"')));
  assert.doesNotMatch(
    words(draw()),
    /Journal(Remove|Add)/,
    'the whole journal, for a hint not there yet',
  );
  (source.journal as any).outcomes.gone = { prose: 'Lost.' };
  draw = await page('rest');
  assert.doesNotMatch(words(draw()), /Words for “kept”/, 'its stop has them');
  for (const l of [/Words for “gone”/, /Once it ends/, /Once it is given up/, /What follows.*glad/])
    assert.match(words(draw()), l);
});

// Breaks: a hint offered in a world with no real clock, which the compiler refuses, and the world with it.
test('hints are added only where time follows the real clock', async () => {
  const journal = source.journal as object;
  for (const stage of ['active', 'objectives_met']) {
    source.journal = { ...journal, hints: { [stage]: [{ after: 3, text: { prose: 'Dig.' } }] } };
    assert.match(words((await page())()), /Time runs out before the hint shows/, stage); // two hours are 2.4 minutes
  }
  source.journal = journal;
  clock = {};
  known.files = {};
  known.files = { [RING]: FILE };
  const draw = await page('adds');
  assert.ok(!labels(draw()).some((l) => /^Hint/.test(l)), labels(draw()).join());
  assert.ok(labels(draw()).includes('Other words while it runs'));
  assert.match(words(draw()), /need a world whose time follows the real clock/);
});

// Breaks: the walkthrough open unasked, a part out of order, a rule that starts or ends it told again as one between, or
// the part the play stands at unmarked.
test('the walkthrough tells it in order and marks where the playtest is', async () => {
  const draw = await page();
  assert.doesNotMatch(words(draw()), /the playtest is here/);
  assert.match(words(draw()), /In the playtest: not started\. Hob is/);
  await press(draw(), 'Walkthrough');
  const walk = () => words(nodes(draw()).find((n) => n.props?.testID === 'loka-walkthrough'));
  const order = [
    'Start · the playtest is here',
    'Hob offers it',
    'While it runs',
    'hint',
    'Goal',
    'Endings',
    'Failure',
    'What follows',
    'glad',
  ];
  const found = order.map((w) => walk().indexOf(w));
  assert.ok(!found.includes(-1), walk());
  assert.deepEqual(
    found,
    found.toSorted((a, b) => a - b),
    walk(),
  );
  assert.equal(
    walk().split('When anyone enters The Hall').length,
    2,
    'the rule that ends it, once',
  );
  played = { state: 'objectives_complete', remaining: 7200 };
  assert.match(walk(), /Endings · the playtest is here/);
  assert.match(words(draw()), /the goal is met, 2h left/);
});

// Breaks: a quest found nowhere on the person or room that offers it or in the conversation that ends it, or on another room.
test('whoever offers it and the conversation that ends it lead to it', async () => {
  side = 'npc:hob:Quests offered';
  opened.add('areas/keep/npcs/hob.json rest');
  sheets.npc.body('hob');
  await settle();
  sheets.npc.body('hob');
  await settle();
  await press(sheets.npc.body('hob'), 'The ring');
  await press(conversations(HOB), 'Quest: The ring');
  await press(happens(hall), 'Quest: old');
  assert.deepEqual(opens, ['quest:ring', 'quest:ring', 'def:areas/keep.json']);
  assert.ok(!labels(happens(yard)).some((l) => l.startsWith('Quest')));
});

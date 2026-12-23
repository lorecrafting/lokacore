// A quest's own page (author/build/quest.tsx, questwalk.tsx, questjournal.tsx, questways.ts; slice 9). What acts on a quest is
// the kernel's to say (kernel/ts/test/questpath.test.ts); here, how the page says it, where a line leads and what an Add writes.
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
const { wire } = await import('./build/roomedit.tsx');
const { opened } = await import('./build/formwrite.ts');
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
const canon = () => ({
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
    file === FILE ? source : file === 'cartridge.json' ? { requires: { capabilities: {} } } : {};
  const kind = /(\w+)\/\w+\.json$/.exec(file)?.[1] ?? file.replace('.json', '');
  return [200, { bytes: JSON.stringify(doc), sha256: 'S', kind }];
};
beforeEach(() => {
  [posts, opens, side, played] = [[], [], '', undefined];
  source = structuredClone(SOURCE);
  opened.clear();
  wire(
    api,
    () => {},
    () => {},
  );
  const world = { entityIds: {}, state: {}, cartridge: {} };
  give({
    canon,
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
const buttons = (el: unknown) => nodes(el).filter((n) => n.props?.accessibilityRole === 'button');
const labels = (el: unknown) => buttons(el).map(words);
const press = async (el: unknown, label: string) => {
  const b = buttons(el).find((n) => words(n) === label);
  assert.ok(b, `${label} among ${labels(el).join(' | ')}`);
  b.props.onPress();
  await settle();
};
/** The page once its file, words and schema are read. */
const page = async () => {
  known.files = { ...known.files }; // a new /story: each file is read again
  for (let i = 0; i < 4; i++) (sheets.quest.body('ring'), await settle());
  return () => sheets.quest.body('ring');
};
const type = (el: unknown, label: string, text: string) =>
  nodes(el)
    .find((n) => n.props?.accessibilityLabel === label)!
    .props.onChangeText(text);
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
  assert.match(said, /given: “unwritten answer” to Hob/);
  assert.match(said, /late: time runs out 2h after it starts/);
  await press(draw(), 'kept: When anyone enters The Hall');
  await press(draw(), 'sold: sell');
  assert.deepEqual(opens, [
    'def:areas/keep/reactions/keep.json',
    'def:areas/keep/actions/sell.json',
  ]);
});

// Breaks: a new ending's rule with the typed words for a key, on another quest's play or in a room its area may not name,
// or an ending no key can be made of written.
test('a typed ending makes the rule that brings it, in a room of its own area', async () => {
  const draw = await page();
  type(draw(), 'New ending', ' 9 lives ');
  await press(draw(), 'Add ending');
  assert.equal(posts.length, 0);
  type(draw(), 'New ending', ' Ring Sold ');
  await press(draw(), 'Add ending');
  assert.equal(posts[0]![1].area, 'keep');
  const fields = Object.fromEntries(wrote()[0].map((o: any) => [o.path.join('.'), o.value]));
  assert.deepEqual(fields, {
    on: { event: 'entity_entered_room', room: 'hall' },
    when: { op: 'quest_state', quest: 'ring', state: 'active' },
    steps: [{ op: 'quest.resolve', outcome: 'ring_sold', quest: 'ring' }],
  });
});

// Breaks: an Add of a field the file has, or a first value the compiler refuses: an offer by no one, a limit with no end.
test('Add offer and Add time limit start as ones that compile', async () => {
  let draw = await page();
  assert.ok(!labels(draw()).some((l) => /Add offer|Add time limit/.test(l)));
  source = { name: SOURCE.name, objective: SOURCE.objective };
  draw = await page();
  await press(draw(), '＋ Add offer');
  await press(draw(), '＋ Add time limit');
  assert.deepEqual(
    wrote().map((o) => o[0]),
    [
      { path: ['offer'], value: { label: { prose: '~' }, target: { kind: 'npc', npc: 'ann' } } },
      { path: ['deadline'], value: { after: 1000, outcome: 'late' } },
    ],
  );
});

// Breaks: an ending's words under another entry, asked for again when written, or written over the others'.
test("the journal keeps each ending's words under the entry they belong to", async () => {
  const draw = await page();
  const said = words(draw());
  const places = [
    'While it runs',
    'Once it ends',
    '“given”',
    'Words for “kept”',
    'Once it fails',
    '“late”',
  ];
  const found = places.map((p) => said.indexOf(p, said.indexOf('Journal')));
  assert.deepEqual(
    found,
    found.toSorted((a, b) => a - b),
    said,
  );
  assert.ok(!found.includes(-1), said);
  await press(draw(), '＋ Add words for “late”');
  assert.deepEqual(wrote()[0], [{ path: ['journal', 'outcomes', 'late'], value: { prose: '~' } }]);
  await press(draw(), '＋ Add hint');
  assert.deepEqual(wrote()[1], [
    { path: ['journal', 'hints'], value: { active: [{ after: 5, text: { prose: '~' } }] } },
  ]);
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
  played = { state: 'objectives_met', remaining: 7200 };
  assert.match(walk(), /Endings · the playtest is here/);
  assert.match(words(draw()), /the goal is met, 2h left/);
});

// Breaks: a quest found nowhere on the person or room that offers it or in the conversation that ends it, or on another room.
test('whoever offers it and the conversation that ends it lead to it', async () => {
  side = 'npc:hob:Quests offered';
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

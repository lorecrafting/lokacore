// What lives where, as Build draws it (author/build/homes.tsx, area.tsx, about.tsx). Which home a thing has is
// the server's (kernel/ts/test/home.test.ts); here, what a page lists, where a line leads and what an Add sends.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

let side = '';
Object.assign(globalThis, {
  addEventListener() {},
  localStorage: { getItem: () => null, setItem() {} },
  sessionStorage: {
    getItem: () => side || null,
    setItem: (_: string, id: string) => void (side = id),
  }, // the side open
  fetch: async () => new Response('{}'), // the Hold
});
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { wire, tell } = await import('./build/roomedit.tsx');
const { opened, aim } = await import('./build/formwrite.ts');
const { counted, happens, afterFields } = await import('./build/homes.tsx');
const { about } = await import('./build/about.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/generic.tsx'); // the import cycle's root
await import('./build/area.tsx');

const at = (kind: string, key: string) => `w@1:${kind}/${key}`;
const ref = (kind: string, key: string) => ({
  cartridge_id: 'w',
  cartridge_version: '1',
  kind,
  key,
});
const [HALL, GATE] = [at('room', 'hall'), at('barrier', 'gate')];
const hall = {
  ref: HALL,
  key: 'hall',
  file: 'areas/keep/rooms/hall.json',
  area: 'keep',
  title: 'The Hall',
  exits: [{ dir: 'north', to: 'yard', barrier: 'gate' }],
};
const enters = { event: 'entity_entered_room', room: ref('room', 'hall') };
const rule = (on: object, step?: object) => ({ on, steps: step ? [step] : [] });
const CANON = {
  rooms: { [HALL]: { name: 'x', details: { well: { title: 'well.title' }, old_oak: {} } } },
  reactions: {
    [at('reaction', 'a')]: rule(enters, {
      op: 'fact.assign',
      fact: ref('fact', 'seen'),
      value: true,
    }),
    [at('reaction', 'b')]: rule(enters, {
      op: 'fact.assign',
      fact: ref('fact', 'told'),
      value: true,
    }),
    [at('reaction', 'c')]: rule({ event: 'barrier_changed', barrier: ref('barrier', 'gate') }),
    [at('reaction', 'drip_hall')]: rule(enters),
    [at('reaction', 'drip_yard')]: rule({ ...enters, room: ref('room', 'yard') }),
  },
  populations: { [at('population', 'rats')]: { npc: ref('npc', 'rat') } },
};
const every = { at: 'area:keep', from: 'areas/keep/reactions/drip.json', rule: 'drip' };
let [posts, opens]: [[string, any][], string[]] = [[], []];
const settle = () => new Promise((r) => setTimeout(r, 5));
const api = async (path: string, sent?: any): Promise<[number, any]> => {
  if (!sent) return [200, { bytes: '{}', sha256: 'S' }];
  posts.push([path, sent]);
  return [200, { id: posts.length, files: [`areas/keep/${sent.kind}/${sent.name}.json`] }];
};
beforeEach(() => {
  [posts, opens, side] = [[], [], ''];
  opened.clear();
  wire(
    api,
    () => {},
    () => {},
  );
  give({
    canon: () => CANON,
    here: () => 'yard', // no game is played here
    game: { text: (k: string) => (k === 'well.title' ? 'The well' : undefined) },
  } as never);
  Object.assign(known, {
    redraw() {},
    api,
    open: (id: string) => opens.push(id),
    here: () => 'hall',
    first: () => [],
    rooms: [hall],
    nodes: [
      { kind: 'barrier', ref: GATE },
      { kind: 'npc', ref: at('npc', 'rat') },
      { kind: 'npc', ref: at('npc', 'hen') },
    ],
    files: {
      [HALL]: hall.file,
      [at('reaction', 'a')]: 'areas/keep/reactions/a.json',
      [at('action', 'ring')]: 'areas/keep/actions/ring.json',
      [at('npc', 'hen')]: 'areas/keep/npcs/hen.json',
      [at('npc', 'fox')]: 'areas/moor/npcs/fox.json',
    },
    story: {
      names: {
        [at('reaction', 'a')]: 'When anyone enters The Hall',
        [at('reaction', 'b')]: 'When anyone enters The Hall',
        [at('reaction', 'c')]: 'When the gate changes',
        [at('reaction', 'drip_hall')]: 'When anyone enters The Hall',
        [at('action', 'ring')]: 'Ring the bell',
        [at('npc', 'rat')]: 'a rat',
        [at('npc', 'hen')]: 'Old Hen',
        [at('replenish', 'eggs')]: 'Eggs',
        [at('reaction', 'peck_hen')]: 'When someone enters',
      },
      homes: {
        [at('reaction', 'a')]: { at: HALL },
        [at('reaction', 'b')]: { at: HALL },
        [at('reaction', 'c')]: { at: GATE },
        [at('reaction', 'drip_hall')]: { ...every, room: HALL },
        [at('reaction', 'drip_yard')]: { ...every, room: at('room', 'yard') },
        [at('reaction', 'far')]: { at: at('room', 'yard') },
        [at('action', 'ring')]: { at: HALL },
        [at('reaction', 'peck_hen')]: {
          at: at('npc', 'hen'),
          from: 'areas/pen.json',
          rule: 'peck',
          by: 'peck',
        },
        [at('replenish', 'eggs')]: { at: at('npc', 'hen') },
        [at('population', 'rats')]: { at: HALL },
      },
    },
  });
});
const buttons = (el: unknown) =>
  nodes(el).filter((n) => /button|link/.test(n.props?.accessibilityRole));
/** What a press reads as: a part's row is its whole line, though its value alone is pressed. */
const called = (n: any): string => {
  const [line, value] = [n.props.accessibilityLabel, words(n)];
  return line?.endsWith(`: ${value}`) ? line : value;
};
const labels = (el: unknown) => buttons(el).map(called);
const press = async (el: unknown, label: string) => {
  buttons(el)
    .find((n) => called(n) === label)!
    .props.onPress();
  await settle();
};

// Breaks: a rule on the room's own door left out, two rules of one *when* told apart by nothing, an area's rule passed
// off as this room's, another room's listed, spawns or a detail with no name shown by its key, or a long list unfolded.
test('a room lists what lives there, a line each, folded past five', async () => {
  const five = [
    'When anyone enters The Hall: set seen to yes',
    'When anyone enters The Hall: set told to yes',
    'When the gate changes',
    'When anyone enters any room · in every room of Keep',
    'Action: Ring the bell',
  ];
  const adds = ['Add rule', 'Add action'];
  assert.deepEqual(labels(happens(hall)), [...five, 'All 8', ...adds]);
  await press(happens(hall), 'All 8');
  const rest = ['Spawns: a rat', 'Detail: The well', 'Detail: old oak'];
  assert.deepEqual(labels(happens(hall)), [...five, ...rest, 'Show fewer', ...adds]);
});

// Breaks (review of #958): the page's one line counting nothing, or a kind wrong, or many as one.
test('what lives in a room is counted by kind', () => {
  assert.deepEqual(counted(hall), ['4 rules', '1 action', '1 spawn', '2 details']);
});

// Breaks: a line leading nowhere, a copy the compiler made opening a file that is not there, or a detail's room at its top.
test('a line opens the file its thing is written in', async () => {
  await press(happens(hall), 'Action: Ring the bell');
  await press(happens(hall), 'When anyone enters any room · in every room of Keep');
  await press(happens(hall), 'All 8');
  await press(happens(hall), 'Detail: old oak');
  assert.deepEqual(opens, [
    'def:areas/keep/actions/ring.json',
    'def:areas/keep/reactions/drip.json',
    'def:areas/keep/rooms/hall.json',
  ]);
  assert.match(aim.key, /details.*old_oak/, 'its own fields, not the top of the room');
});

// Breaks: a rule or action made in another room or outside its area, or its sheet not open before the write whose
// compile reloads the Book.
test('Add rule and Add action make theirs in this room, open at once', async () => {
  await press(happens(hall), 'Add rule');
  await press(happens(hall), 'Add action');
  const from = { from: 'hall', area: 'keep' };
  assert.deepEqual(posts, [
    ['/new', { kind: 'reactions', name: 'rule_1', ...from }],
    ['/new', { kind: 'actions', name: 'action_1', ...from }],
  ]);
  assert.deepEqual(opens, [
    'def:areas/keep/reactions/rule_1.json',
    'def:areas/keep/actions/action_1.json',
  ]);
});

// Breaks: a name an area's rule holds offered again, which the server refuses (the game has only its copies).
test("Add rule passes over a name an area's rule has", async () => {
  known.story!.homes![at('reaction', 'rule_2_hall')] = { ...every, room: HALL, rule: 'rule_2' };
  await press(happens(hall), 'Add rule');
  assert.notEqual(posts[0]![1].name, 'rule_2');
});

// Breaks: rules kept in an area's one file shown as one, or a detail there aimed at the file's top.
test("an area's one file holds many rules and rooms, each its own", async () => {
  const file = 'areas/keep.json';
  for (const rule of ['drip', 'leak'])
    for (const room of ['hall', 'yard'])
      known.story!.homes![at('reaction', `${rule}_${room}`)] = {
        at: 'area:keep',
        from: file,
        room: at('room', room),
        rule,
      };
  const rules = labels(sheets.area.body('keep')).filter((l) => /^When|leak/.test(l));
  assert.equal(rules.length, 2, rules.join());
  opened.add(`here ${HALL}`);
  await press(happens({ ...hall, file }), 'Detail: old oak');
  assert.match(aim.key, /rooms.*hall.*details.*old_oak/);
});

// Breaks: an area's rule listed once per room, called by one room's name, or a new one that is not for every room.
test("an area's page holds its rooms, its people and its rules once each", async () => {
  const page = () => sheets.area.body('keep');
  assert.deepEqual(labels(page()), [
    'The Hall',
    'Old Hen',
    'When anyone enters any room',
    'Add rule',
  ]);
  await press(page(), 'The Hall');
  await press(page(), 'Old Hen');
  assert.deepEqual(opens, ['room:hall', 'npc:hen']);
  await press(page(), 'Add rule');
  assert.deepEqual(posts.at(-1)![1].ops, [
    { path: ['on'], value: { event: 'entity_entered_room', player: true } },
    { path: ['zone'], value: 'keep' },
  ]);
});

// Breaks: the rest of a room drawn before it is asked for, or no way from it to its area.
test('About this room is shut until pressed, and leads to its area', async () => {
  assert.deepEqual(labels(about(hall)), ['About this room']);
  await press(about(hall), 'About this room');
  assert.ok(labels(about(hall)).includes('No area'));
  await press(about(hall), 'Area: Keep');
  assert.deepEqual(opens, ['area:keep']);
});

// Breaks: a rule that changes the game unseen passed over, one that tells or is marked asked about, or a rule about a
// quest or a status that its own page does not show.
test('a silent rule is asked about; any other definition lists its rules', () => {
  const asked = (doc: object) => labels(afterFields({ kind: 'reactions' } as never, doc as never));
  const [write, tell] = [{ op: 'fact.assign' }, { op: 'narrate' }];
  assert.deepEqual(asked({ steps: [write] }), ['Quiet']);
  for (const doc of [
    { steps: [write, tell] },
    { steps: [write], silent: true },
    { steps: [{ op: 'custom' }] },
    {},
  ])
    assert.deepEqual(asked(doc), [], JSON.stringify(doc));
  assert.deepEqual(labels(afterFields({ kind: 'barriers' } as never, {}, GATE)), [
    'When the gate changes',
  ]);
  // Breaks: a behaviour's rule passed off as this one's own
  const hen = afterFields({ kind: 'npcs' } as never, {}, at('npc', 'hen'));
  // or what restocks it on no page
  assert.deepEqual(labels(hen), ['When someone enters · from peck', 'Restock: Eggs']);
});

// Breaks: what restocks a person found on no page.
test("a person's own page has a line for what restocks them, and lists it", async () => {
  side = 'npc:hen:Restock';
  const page = () => sheets.npc.body('hen');
  page(); // reads the file
  await settle();
  const all = labels(page());
  assert.ok(all.includes('Restock: 1') && all.includes('Restock: Eggs'), all.join());
});

// Breaks: what happens in a room missing from its own page, or a refusal said nowhere, or twice, there.
test("a room's own page holds what happens there, and says a refusal once", async () => {
  known.rooms = [{ ...hall, file: undefined }] as never; // one its area's one file holds: read here, with no pencil
  const page = () => sheets.room.body('hall');
  await press(page(), '＋ Add to it');
  assert.ok(labels(page()).includes('Add rule'));
  tell('No such room');
  await settle();
  const said = () =>
    nodes(page())
      .filter((n) => n.props?.accessibilityRole === 'alert')
      .map(words);
  assert.deepEqual(said(), ['No such room']);
  await press(page(), 'south');
  tell('No such room');
  await settle();
  assert.deepEqual(said(), ['No such room'], 'under the open side');
});

// Breaks (loka-vssri): who and what starts in another room not said on its page, by key, or as no way to theirs; one that starts
// elsewhere counted; Add making a person in the room the player is in; what is rare of it standing open.
test('another room’s page says who starts there, and adds one there', async () => {
  const yard = { ref: at('room', 'yard'), key: 'yard', title: 'The Yard', area: null, exits: [] };
  known.rooms = [{ ...hall, file: undefined }, yard] as never;
  const [HEN, FOX, EGGS] = [at('npc', 'hen'), at('npc', 'fox'), at('item', 'eggs')];
  const edges = [
    { from: HEN, to: HALL, path: '.room' },
    { from: at('reaction', 'a'), to: HALL, path: '.room' }, // a rule about it starts nowhere
    { from: FOX, to: at('room', 'yard'), path: '.room' },
    { from: EGGS, to: HALL, path: '.location.room' }, // as the server sends it
    { from: at('item', 'broom'), to: at('room', 'yard'), path: '.location.room' },
  ];
  Object.assign(known.story!, { graph: { nodes: [], edges } });
  known.story!.names![EGGS] = 'some eggs';
  known.here = () => 'yard';
  const page = () => sheets.room.body('hall');
  assert.ok(words(page()).includes('Here at the start: Old Hen and some eggs.'), words(page()));
  await press(page(), 'some eggs');
  assert.deepEqual(opens, ['item:eggs']);
  // two of one name there are told apart, but not by the room they are all in
  const more = at('item', 'eggs_2');
  Object.assign(known.files, { [EGGS]: 'items/eggs.json', [more]: 'items/eggs_2.json' });
  known.story!.names![more] = 'some eggs';
  known.story!.graph = { nodes: [], edges: [...edges, { from: more, to: HALL, path: '.location.room' }] } as never; // prettier-ignore
  assert.match(words(page()), /Old Hen, some eggs \(1 of 2\) and some eggs \(2 of 2\)\./);
  assert.ok(!labels(page()).includes('No area'));
  await press(page(), 'Everything else');
  assert.ok(labels(page()).includes('No area'));
  await press(page(), '＋ Add to it');
  assert.ok(!labels(page()).includes('No area'), 'one at a time');
  await press(page(), 'Person');
  assert.ok(JSON.stringify(posts).includes('"kind":"npcs"'), JSON.stringify(posts));
  assert.ok(posts.some(([, s]) => JSON.stringify(s.ops ?? '').includes('hall')), JSON.stringify(posts)); // prettier-ignore
});

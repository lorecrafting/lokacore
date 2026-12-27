// size: allow 611, every case opens the one hall this file sets up
// People and things open in place, and their own page's parts (author/build/here.tsx, thing.tsx, parts.ts,
// loka-hcnlh.184.4). The writes' own rules are mapedit's (kernel/ts/test/author_mapedit.test.ts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

const kept = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: { getItem: () => null, setItem() {} },
  addEventListener() {},
  sessionStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
});
const { stand } = await import('./build/conversation.tsx');
const { beside, goBack, itsTitle, onItsPage, still, under, wasOn } =
  await import('./build/here.tsx');
const { opened } = await import('./build/formwrite.ts');
await import('./build/add.tsx');
const { ways } = await import('./build/ways.tsx');
const { known } = await import('./build/known.ts');
const { run, wire } = await import('./build/roomedit.tsx');
const { sheets } = await import('./build/sheet.tsx');
const store = await import('./build/given.ts'); // `given` is swapped by `give`
const { give, roomLine } = store;
const { tagged } = await import('./prose_rules.ts');

const at = (kind: string, key: string) => ({
  cartridge_id: 's',
  cartridge_version: '1',
  kind,
  key,
});
const HEN = 's@1:npc/hen';
const canon = {
  npcs: { [HEN]: { key: 'hen', room: at('room', 'hall'), shop: { offers: { a: {}, b: {} } } } },
  items: { 's@1:item/cup': { key: 'cup', location: { in: 'room', room: at('room', 'hall') } } },
  dialogues: { 's@1:dialogue/hello': { key: 'hello', npc: at('npc', 'hen'), choices: {} } },
};
const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
const HALL = {
  ref: 's@1:room/hall',
  key: 'hall',
  file: 'rooms/hall.json',
  area: 'yard',
  title: 'The Hall',
  exits: [{ dir: 'north', to: 'loft' }],
};
let posts: [string, any][] = [];
let opens: string[] = [];
let refuse = false;
let read: Set<string>; // the files whose words are read
let source = ''; // each file's bytes
/** The world holds `e9`, which a spawn made from `key`; none: no world, as most cases here have none. */
const spawned = (kind?: string, key?: string) => {
  const definition = { cartridge_id: 's', cartridge_version: '1', kind, key };
  (store.given!.game as { world?: unknown }).world = kind
    ? () => ({ state: { created: { e9: { definition } } } })
    : undefined;
};
let entities: { id: string; name: string; room_line?: string }[] = []; // who the page shows
const settle = () => new Promise((r) => setTimeout(r, 5));
const buttons = (tree: unknown) =>
  nodes(tree).filter((n) => /button|link/.test(n.props?.accessibilityRole));
const named = (tree: unknown, label: string) =>
  buttons(tree).find((n) => (n.props.accessibilityLabel ?? words(n)) === label);
/** The page of `it` with its source and schema read. */
const drawn = async (it: string) => {
  const [kind, key] = it.split(':') as ['npc', string];
  for (let i = 0; i < 4; i++) (sheets[kind].body(key), await settle());
};
const pencil = (...ids: string[]) =>
  buttons(beside(ids))[0]?.props.onPress({ stopPropagation() {} });
const press = async (label: string) => {
  named(under(), label)!.props.onPress({ stopPropagation() {} });
  await settle();
};
const ROOM = ['Add rule', 'Add action', 'About this room']; // what else Behind this page holds (homes.test.ts)
const labels = () =>
  buttons(under())
    .filter((n) => !/, edit$/.test(n.props.accessibilityLabel ?? '')) // one of the room not on its page now (seeas.test.ts)
    .map(words)
    .filter((w) => !ROOM.includes(w) && !w.startsWith('Behind this page'));
const OPEN = 'loka-build-way';

beforeEach(() => {
  kept.clear();
  opened.clear();
  opened.add('behind hall');
  [posts, opens, refuse, read] = [[], [], false, new Set(['npcs/hen.json', 'items/cup.json'])];
  source = '{"room":"hall"}';
  give({
    game: {
      view: () => ({ view: { entities, actions: [], place: { description: {} } } }) as never,
      text: () => undefined,
      entityIds: () => ({
        [HEN]: 'e1',
        's@1:item/cup': 'e2',
        'player:me': 'e3',
        's@1:npc/far': 'e4',
      }),
    },
    canon: () => canon as never,
    here: () => 'hall',
  });
  const api = async (path: string, sent?: any): Promise<[number, any]> => {
    if (path === '/templates') return [200, known.held];
    const kind = /items|npcs/.exec(path)?.[0];
    if (path.startsWith('/schema/'))
      return [200, kind ? { $defs: defs, $ref: `#/$defs/source.${kind}` } : { $defs: {} }];
    if (!sent) return [200, { bytes: source, sha256: 'S', kind }];
    posts.push([path, sent]);
    if (refuse) return [422, 'no'];
    return path === '/new'
      ? [200, { files: [`${sent.kind}/${sent.name}.json`] }]
      : [200, { id: posts.length }];
  };
  wire(
    api,
    () => {},
    () => {},
  );
  Object.assign(known, {
    redraw() {},
    api,
    open: (id: string) => opens.push(id),
    here: () => 'hall',
    first: (file: string, fields = ['name', 'description']) =>
      read.has(file) ? fields.map((f) => `the ${f} of ${file}`) : undefined,
    story: { names: { [HEN]: 'Old Hen' }, graph: { nodes: [], edges: [] } },
    rooms: [HALL],
    nodes: [
      { kind: 'npc', ref: HEN },
      { kind: 'room', ref: HALL.ref },
      { kind: 'item', ref: 's@1:item/cup' },
    ],
    files: { [HEN]: 'npcs/hen.json', 's@1:item/cup': 'items/cup.json' },
    held: [{ dir: 'npcs', key: 'goose' }],
  });
});

// Breaks: two things open at once (a person over an open exit, an item over a person), the open one not
// kept for the reload a compile brings, a second press not shutting it, or an exit's acts drawn for a person.
test('a pencil opens its person or item in place, one at a time with the exits', async () => {
  for (const it of ['npc:hen', 'item:cup']) await drawn(it);
  kept.set(OPEN, 'hall:north');
  assert.ok(named(ways('map', 'hall'), 'Remove'), 'the exit is open');
  pencil('e1');
  assert.equal(kept.get(OPEN), 'hall:npc:hen');
  assert.ok(!named(ways('map', 'hall'), 'Remove') && !named(ways('map', 'hall'), 'Add exit'));
  assert.match(words(under()), /They start in The Hall\./);
  pencil('e2');
  assert.match(words(under()), /^cup(?!.*They start)/s);
  buttons(ways('map', 'hall'))[0].props.onPress();
  assert.deepEqual(labels(), ['Add a person or item'], 'the exit shut the item');
  pencil('e1');
  pencil('e1');
  assert.deepEqual(labels(), ['Add a person or item']);
});

// Breaks: what is open drawn at the foot of the list, away from the words it was opened from, or there as well; or one
// the page does not name (just made, or hidden now) drawn nowhere.
test('what is open stands under the sentence that names it, else over Add', () => {
  entities = [
    { id: 'e1', name: 'Hen' },
    { id: 'e2', name: 'Cup' },
  ];
  const open = (ids?: string[]) =>
    nodes(under(ids)).filter((n) => n.props?.testID === 'loka-open').length;
  const at = () => [open(['e1']), open(['e2']), open()];
  assert.deepEqual(at(), [0, 0, 0]);
  pencil('e2');
  assert.deepEqual(at(), [0, 1, 0]);
  pencil('e1');
  assert.deepEqual(at(), [1, 0, 0]);
  entities = [];
  assert.deepEqual([open(['e1']), open()], [0, 1], 'gone, its name still fading');
});

// Breaks: a pencil on what no file here makes: the player, or a thing the compiled game lacks.
test('only what the story defines has a pencil', () => {
  assert.deepEqual(
    ['e1', 'e2', 'e3', 'e4'].map((id) => !!beside([id])),
    [true, true, false, false],
  );
});
const FOOT = ['＋ Add to it', 'Everything else', 'Close', 'Add a person or item'];

// Breaks: a count of what she keeps elsewhere wrong, or its press not opening that part, there and on her own page, or not
// shutting it again, or not opening it once its fold is shut; something to add that she has, or a line saying what she has not.
test('her sentence leads to what is kept elsewhere; Add to it has what she lacks', async () => {
  source = '{"room":"hall","shop":{"offers":[{},{}]}}';
  await drawn('npc:hen');
  pencil('e1');
  const said = /They start in The Hall\. They have 1 conversation and 2 things to sell\./;
  assert.match(words(under()), said);
  assert.deepEqual(labels(), ['✎', 'The Hall', '1 conversation', '2 things to sell', ...FOOT]);
  await press('The Hall');
  assert.equal(opens.at(-1), 'room:hall', 'a name leads to its page with no pencil first');
  const open = (tree: unknown) =>
    buttons(tree)
      .filter((n) => n.props.accessibilityState?.expanded)
      .flatMap((n) => n.props.accessibilityLabel?.match(/^[A-Z]\w+: .*/) ?? []);
  const part = ['Shop: 2 items'];
  for (const first of ['Edit who they are', 'Everything else']) {
    await press(first); // the second folds it away with the part still open in there
    await press('2 things to sell');
    assert.deepEqual([open(under()), open(sheets.npc.body('hen'))], [part, part]);
  }
  await press('2 things to sell');
  assert.deepEqual(open(under()), []);
  await press('1 conversation');
  assert.equal(opens.at(-1), 'talking:hen', 'a page of its own');
  assert.ok(labels().includes('All settings'), 'Everything else is open');
  await press('＋ Add to it');
  assert.ok(!labels().includes('All settings'), 'one list at a time');
  assert.ok(labels().includes('Conversation') && !labels().includes('Shop'), labels().join());
});

// Breaks: an item opened in the room drawn as rows, or without its name where the page does not say it, or no way to shut it.
test('an item open in the room is its own page, there', async () => {
  pencil('e2');
  for (let i = 0; i < 4; i++) (under(), await settle());
  assert.deepEqual(labels(), ['✎', ...FOOT]);
  assert.match(words(under()), /^cup.*It is not placed anywhere yet\./s);
  entities = [{ id: 'e2', name: 'the cup' }];
  const named = under(['e2']); // its sentence names it, and its pencil shuts it
  assert.deepEqual(buttons(named).map(words), ['✎', ...FOOT.slice(0, 2)]);
  assert.ok(!words(named).startsWith('cup'));
  entities = [];
});

// Breaks: a write on the game's own page of an item reloading onto the room; a start over opening on the item; a reload
// after Leave going back to it; an unlisted thing's page drawn as an item's; or a person's page with no way to
// their parts.
test("the game's own page of an item says what it is, and a reload comes back to it once", async () => {
  assert.ok(nodes(onItsPage('e2')).length);
  assert.equal(goBack(true), 'e2');
  assert.equal(goBack(true), undefined);
  assert.equal(nodes(onItsPage('e9')).length, 0);
  await drawn('npc:hen');
  assert.ok(named(onItsPage('e1'), 'Edit who they are'));
  assert.equal(wasOn(), 'e1', 'a write on her page comes back to it');
  onItsPage('e2');
  under();
  assert.equal(kept.get('loka-build-on'), '');
  const items = canon.items as Record<string, object>;
  items['s@1:item/mug'] = { key: 'mug', name: 'item.mug.short', spawn_template: true };
  entities = [{ id: 'e9', name: 'item.mug.short' }];
  spawned('item', 'mug');
  onItsPage('e9');
  assert.equal(wasOn(), 'e9', 'a spawned one, which the story lists no id for');
  delete items['s@1:item/mug'];
  spawned();
  entities = [];
});

// Breaks (review of #958): a room line several things share drawn once for each, so a press opens a box in every one and
// each takes the focus from the last; two made from one file offered twice; two of the same name not told apart; one
// sentence's pencil shutting what stands open under the other; or a thing's name shutting its whole sentence.
test('several things in one sentence: a shared line once, twins by number, each sentence its own', () => {
  const items = canon.items as Record<string, object>;
  const ids: Record<string, string> = { [HEN]: 'e1' };
  const line = 'item.log.room';
  for (const k of ['log_1', 'log_2']) items[`s@1:item/${k}`] = { key: k, room_line: line };
  ids['s@1:item/log_1'] = 'l1';
  ids['s@1:item/log_2'] = 'l2';
  const game = store.given!.game as any;
  const was = game.entityIds;
  game.entityIds = () => ids;
  known.story = { names: { 's@1:item/log_1': 'a log', 's@1:item/log_2': 'a log' } } as never;
  known.files = { 's@1:item/log_1': 'items/log_1.json', 's@1:item/log_2': 'items/log_2.json' };
  known.nodes = ['log_1', 'log_2'].map((k) => ({ kind: 'item', ref: `s@1:item/${k}` })) as never;
  const under2 = () => under(['l1', 'l2', 'l2']);
  const labels2 = () => buttons(under2()).map(words);
  try {
    pencil('e1');
    pencil('l1', 'l2');
    assert.equal(kept.get(OPEN), 'hall:npc:hen', 'she stays open');
    assert.deepEqual(labels2(), ['a log (1 of 2)', 'a log (2 of 2)']);
    assert.equal(
      nodes(under2()).filter((n) => n.type === 'Text' && words(n) === 'Words in the room').length,
      1,
    );
    pencil('l1', 'l2');
    assert.equal(kept.get(OPEN), 'hall:npc:hen', 'nor does it shut her');
    kept.set(OPEN, 'hall:item:log_2'); // as a Checks row opens it
    named(under2(), 'a log (2 of 2)')!.props.onPress();
    assert.equal(kept.get(OPEN), '');
    assert.deepEqual(labels2(), ['a log (1 of 2)', 'a log (2 of 2)'], 'the sentence stays open');
  } finally {
    game.entityIds = was;
    for (const k of ['log_1', 'log_2']) delete items[`s@1:item/${k}`];
  }
});

// Breaks (loka-mgcff.4): a person's or an item's own page with no pencil at its name; a talk's page, titled by its
// speaker, taken for one; or two things in the same words, where either's name could be meant.
test("a page titled by a thing's name has the name's key, unless a talk waits or two share it", () => {
  const at = store.given!.game as any;
  const view = at.view;
  const show = (entities: object[], choice?: object) =>
    (at.view = () => ({ view: { entities, inventory: [], choice } }));
  try {
    at.text = (k: string) => (k ? 'a bird' : undefined);
    const [hen, cup] = [
      { id: 'e1', name: 'npc.hen.short' },
      { id: 'e2', name: 'item.cup.short' },
    ];
    show([hen]);
    assert.deepEqual([itsTitle('A bird'), itsTitle('A cup')], ['npc.hen.short', undefined]);
    show([cup]);
    assert.equal(itsTitle('A bird'), 'item.cup.short');
    show([hen, cup]);
    assert.equal(itsTitle('A bird'), undefined);
    show([hen], { prompt: {} });
    assert.equal(itsTitle('A bird'), undefined);
    at.text = () => '~'; // both still to write: the Book tells them apart by marks no one sees
    show([hen, cup]);
    assert.equal(itsTitle(tagged('item.cup.short', '~')), 'item.cup.short');
  } finally {
    at.view = view;
  }
});

// Breaks: the Add line coming only once the story is read, so it pushes what is under it; or the words
// coming late to a block that shut its room meanwhile, on the reload after a write.
test('Add stands before the story is read, and late words keep the room they had', () => {
  const room = () => nodes(under()).find((n) => n.props?.testID === 'loka-open')!.props;
  pencil('e1');
  room().onLayout({ nativeEvent: { layout: { height: 240 } } });
  assert.equal(room().style.minHeight, undefined, 'free to shrink once read');
  read.clear();
  assert.equal(room().style.minHeight, 240);
  assert.deepEqual(labels(), ['Add a person or item'], 'no acts to push from under a finger');
  pencil('e2');
  assert.equal(room().style.minHeight, undefined, "another's height");
  kept.clear();
  known.rooms = [];
  assert.deepEqual(labels(), ['Add a person or item']);
});

// Breaks: Add making the person outside this room or with no area, an item under the person's kind, a
// template's act missing or making a plain person, or the new one not left open here.
test('Add makes a person, an item or a child of a template in this room, open in place', async (t) => {
  const was = source;
  t.after(() => void (source = was));
  source = '{}'; // one just made is in no room yet
  await press('Add a person or item');
  assert.deepEqual(labels(), ['Person', 'Item', 'goose', 'Close', 'Add a person or item']);
  await press('Person');
  assert.deepEqual(posts[0], ['/new', { kind: 'npcs', name: 'npc_1', area: 'yard' }]);
  assert.deepEqual(
    [posts[1][1].file, posts[1][1].ops],
    ['npcs/npc_1.json', [{ path: ['room'], value: 'hall' }]],
  );
  assert.equal(kept.get(OPEN), 'hall:npc:npc_1');
  await press('Add a person or item');
  await press('goose');
  assert.deepEqual(posts[2][1], { kind: 'npcs', name: 'goose_1', area: 'yard', extends: 'goose' });
  await press('Add a person or item');
  await press('Item');
  assert.equal(kept.get(OPEN), 'hall:item:item_1');
});

// Breaks: a refused Add leaving a person open that does not exist, its reason nowhere, or no way to try again.
test('a refused Add says why, with its choices still there', async () => {
  await press('Add a person or item');
  refuse = true;
  await press('Person');
  assert.equal(kept.get(OPEN), 'hall:add');
  assert.ok(nodes(under()).some((n) => n.props?.accessibilityRole === 'alert'));
  refuse = false;
  await press('Person');
  assert.match(kept.get(OPEN)!, /^hall:npc:npc_\d$/);
});

// Breaks: Add's Conversation and Shop greyed while their person's page is the Book's (loka-mgcff.24) or open in place, left
// open once it is not, or made for whoever else.
test("the Add sheet's Conversation and Shop are for the person open", async () => {
  known.sheets = () => ['add:'];
  const rows = () =>
    buttons(sheets.add.body('')).filter((n) => /^(Conversation|Shop)/.test(words(n)));
  const greyed = () => rows().map((n) => !!n.props.disabled);
  assert.deepEqual(greyed(), [true, true]);
  onItsPage('e1');
  assert.deepEqual(greyed(), [false, false]);
  under();
  assert.deepEqual(greyed(), [true, true]);
  pencil('e1');
  rows()[0]!.props.onPress();
  await settle();
  assert.deepEqual(posts.find(([p]) => p === '/change')?.[1].ops[0], {
    path: ['npc'],
    value: 'hen',
  });
});

// Breaks: a parent's room read as none on her own page, or offered for removal there, where her file has none.
test('a room only her parent gives is where she starts, not hers to remove', async () => {
  source = '{"extends":"fowl"}';
  known.files = { ...known.files }; // a new /story: her source is read again
  await drawn('npc:hen');
  pencil('e1');
  await press('Edit who they are');
  await press('The Hall');
  const body = () => sheets.npc.body('hen');
  assert.match(words(body()), /They start in The Hall\./);
  assert.ok(!named(body(), 'Remove placement'));
  source = '{"extends":"fowl","room":"hall"}';
  known.files = { ...known.files };
  body();
  await settle();
  assert.ok(named(body(), 'Remove placement'), 'her own is');
});

// Breaks: a person an area's one file holds opening an empty block, or an empty page of her own; or that file, which no
// page reads but by its fields, offered as a page of hers.
const BUNDLE = 'For a programmer: areas/yard.json';
test("an area bundle's person leads to the file that holds her", () => {
  known.files = {};
  known.story = { ...known.story, bundled: { [HEN]: 'areas/yard.json' } } as never;
  pencil('e1');
  assert.deepEqual(labels(), [BUNDLE, 'Close', 'Add a person or item']);
  assert.ok(nodes(under()).some((n) => words(n) === 'Old Hen'));
  for (const tree of [under(), sheets.npc.body('hen')]) named(tree, BUNDLE)!.props.onPress();
  assert.deepEqual(opens, ['def:areas/yard.json', 'def:areas/yard.json']);
});

// Breaks: a spawned creature, whose id the story does not list, left with no pencil, or given the file of another of its
// name (the showcase has four goblins).
test('a spawned one has the pencil of what it was made from', () => {
  const RAT = 's@1:npc/rat';
  entities = [{ id: 'e9', name: 'npc.rat.short' }];
  const npcs = canon.npcs as Record<string, object>;
  try {
    npcs[RAT] = { key: 'rat', name: 'npc.rat.short', spawn_template: true };
    npcs['s@1:npc/big_rat'] = { key: 'big_rat', name: 'npc.rat.short', spawn_template: true };
    spawned('npc', 'big_rat');
    pencil('e9');
    assert.equal(kept.get(OPEN), 'hall:npc:big_rat');
  } finally {
    delete npcs[RAT];
    delete npcs['s@1:npc/big_rat'];
    spawned();
    entities = [];
  }
});

// Breaks: an Add the server cut short after making the file showing nothing: no reason and no way to shut it;
// or an undone thing leaving an empty block.
test('a thing not in the game yet says what went wrong, and only then', async () => {
  kept.set(OPEN, 'hall:npc:npc_1');
  await run(async () => undefined);
  assert.deepEqual(labels(), ['Add a person or item'], 'undone');
  const says = (what: string) => nodes(under()).some((n) => words(n) === what);
  const waits = 'npc_1 is not in the game yet: see Checks.';
  known.said = [{ severity: 'warning' }];
  assert.ok(!says(waits), 'a warning compiles');
  known.said = [{ severity: 'error' }];
  assert.ok(says(waits), 'the world is refused');
  known.said = [];
  await run(async () => 'The author server has stopped.');
  assert.ok(says('The author server has stopped.'));
  await press('Close');
  assert.equal(kept.get(OPEN), '');
});

// Breaks: a conversation an area's one file holds opening a sheet of no file.
test('a conversation opens the file that holds it', async () => {
  known.story = { ...known.story, bundled: { 's@1:dialogue/hello': 'areas/yard.json' } } as never;
  pencil('e1');
  const talk = () => sheets.talking.body('hen');
  assert.equal(sheets.talking.title('hen'), 'Talking to Old Hen');
  talk();
  await settle();
  named(talk(), BUNDLE)!.props.onPress(); // her one conversation stands open
  assert.equal(opens.at(-1), 'def:areas/yard.json');
  assert.ok(!named(talk(), 'Close'), 'nothing else to go to');
  // Breaks: her conversation shut for good, or by another person's shut one
  stand('-s@1:dialogue/hello');
  named(talk(), 'unwritten line')!.props.onPress();
  assert.ok(named(talk(), BUNDLE));
  stand('-s@1:dialogue/of_another');
  assert.ok(named(talk(), BUNDLE));
});

// Breaks: a press on a pencil or in its block taken as one on the page, or a press on the page as one of them.
test('a pencil and what it opened are told from the rest of the page', () => {
  const inside = (id: string) => ({ closest: (css: string) => css.includes(`=${id}]`) || null });
  assert.deepEqual(
    [inside('loka-pen'), inside('loka-here'), inside('loka-book'), undefined].map(still),
    [true, true, false, false],
  );
});

// Breaks (owner 2026-12-24, a line for each stop): a person away from where they start shown the line of that other room, so
// writing it changes the wrong one; no way to give this room its own; it written over the lines they have; or one offered
// where they start, or for a line this room has already.
test('a person elsewhere is offered a line for this room, not the one of where they start', async () => {
  const hen = canon.npcs[HEN] as Record<string, unknown>;
  const was = { ...hen };
  const has = (label: string) => nodes(under(['e1'])).some((n) => words(n) === label);
  /** The key of the line its pencil has here. */
  const line = () => roomLine('e1')?.key;
  const ADD = 'Add a line for this room';
  Object.assign(hen, { room: at('room', 'loft'), room_line: 'npc.hen.room' });
  source = '{"room":"loft","room_line_variants":[{"description":{"prose":"A [hen] sleeps."}}]}';
  try {
    pencil('e1');
    assert.deepEqual([has(ADD), has('Words in the room')], [true, false]);
    named(under(['e1']), ADD)!.props.onPress();
    await settle();
    const [, sent] = posts.find(([, sent]) => sent.file === 'npcs/hen.json')!;
    assert.deepEqual(sent.ops, [
      {
        path: ['room_line_variants'],
        value: [
          { room: 'hall', description: { prose: '~' } }, // before the one for every room, which would hide it
          { description: { prose: 'A [hen] sleeps.' } },
        ],
      },
    ]);
    hen.room_line_variants = [{ room: at('room', 'hall'), description: 'npc.hen.hall' }];
    assert.deepEqual([has(ADD), has('Words in the room')], [false, true]);
    // Breaks: the pencil on another line than the one read: the hour's own shown, the plain one opened; or an hour's, not in
    // force, opened as if it were what she has here
    const night = { room: at('room', 'hall'), when: {}, description: 'npc.hen.night' };
    hen.room_line_variants = [night, ...(hen.room_line_variants as object[])];
    entities = [{ id: 'e1', name: 'npc.hen.short', room_line: 'npc.hen.night' }];
    assert.equal(line(), 'npc.hen.night');
    entities = [];
    assert.equal(line(), 'npc.hen.hall');
    hen.room_line_variants = [night];
    assert.deepEqual([has(ADD), line()], [true, undefined]);
    Object.assign(hen, { room: at('room', 'hall'), room_line_variants: undefined });
    assert.deepEqual([has(ADD), has('Words in the room')], [false, true]);
  } finally {
    for (const k of Object.keys(hen)) delete hen[k];
    Object.assign(hen, was);
  }
});

// Breaks (review of the per-room lines): one with no such line yet refused, as if a template held theirs; or one whose lines
// are only in a template given a list of their own, which drops them.
test('a line for this room is added for one who has none, and refused for one whose lines a template holds', async () => {
  const hen = canon.npcs[HEN] as Record<string, unknown>;
  const was = { ...hen };
  const add = async () => {
    named(under(['e1']), 'Add a line for this room')!.props.onPress();
    await settle();
    return posts.filter(([, sent]) => sent.file === 'npcs/hen.json').length;
  };
  Object.assign(hen, { room: at('room', 'loft'), room_line: 'npc.hen.room' });
  source = '{"room":"loft"}';
  try {
    entities = [{ id: 'e1', name: 'npc.hen.short' }];
    pencil('e1');
    assert.equal(await add(), 1);
    posts = [];
    hen.room_line_variants = [{ room: at('room', 'loft'), when: {}, description: 'npc.hen.night' }];
    assert.equal(await add(), 0);
    assert.match(JSON.stringify(nodes(under(['e1'])).map(words)), /in another file, a template/);
  } finally {
    for (const k of Object.keys(hen)) delete hen[k];
    Object.assign(hen, was);
  }
});

// Breaks (review of the per-room lines): of two people away from their rooms only the first offered a line; or a spawned
// creature, which has its line wherever it roams, offered one for this room.
test('each person away from their room is offered a line, a spawned one none', async () => {
  const [hen, npcs] = [canon.npcs[HEN] as Record<string, unknown>, canon.npcs as object];
  const was = { ...hen };
  const ADD = 'Add a line for this room';
  const adds = (...ids: string[]) =>
    nodes(under(ids)).filter((n) => words(n) === ADD && n.props?.onPress).length;
  Object.assign(hen, { room: at('room', 'loft'), room_line: 'npc.hen.room' });
  Object.assign(npcs, { 's@1:npc/far': { key: 'far', room: at('room', 'loft') } });
  entities = [
    { id: 'e1', name: 'npc.hen.short' },
    { id: 'e4', name: 'npc.far.short' },
    { id: 'e9', name: 'npc.hen.short' },
  ];
  known.files['s@1:npc/far'] = 'npcs/far.json';
  known.nodes.push({ kind: 'npc', ref: 's@1:npc/far' } as never);
  try {
    pencil('e1', 'e4');
    assert.equal(adds('e1', 'e4'), 2);
    // Breaks: a refused one saying nothing while none of them is the one open, or the page saying it twice
    refuse = true;
    named(under(['e1', 'e4']), ADD)!.props.onPress();
    await settle();
    const page = [under(['e1', 'e4']), under(['e9']), under(), ways('map', 'hall')];
    const said = page.flatMap(nodes).filter((n) => n.props?.accessibilityRole === 'alert');
    assert.deepEqual(said.map(words), ['no']);
    spawned('npc', 'hen');
    pencil('e9');
    assert.deepEqual([adds('e9'), roomLine('e9')?.key], [0, 'npc.hen.room']);
  } finally {
    spawned();
    for (const k of Object.keys(hen)) delete hen[k];
    Object.assign(hen, was);
    delete (npcs as Record<string, unknown>)['s@1:npc/far'];
  }
});

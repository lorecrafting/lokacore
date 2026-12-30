// size: allow 560, the Project page's rows, search and New, over one world
// The Project page (author/build/contents.tsx, search.tsx, things.ts, loka-mgcff.10): every kind of thing with its
// count, opening to names, one search over all, and what was opened last. Its ranks: kernel/ts/test/palette.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const kept = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
});
const { story } = await import('./build/room.tsx');
const { known } = await import('./build/known.ts');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/contents.tsx');
const { paletteWith } = await import('./build/palette.tsx');
const { give } = await import('./build/given.ts');
const { visited } = await import('./build/things.ts');
const { aim, cursor, opened: folds } = await import('./build/formwrite.ts');
const { keyOf } = await import('./build/saidline.tsx');
const { openTray } = await import('./build/tray.ts');

const settle = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const R = (kind: string, key: string) => `y@1:${kind}/${key}`;
const place = (key: string, title: string, area: string | null) => ({
  ref: R('room', key),
  ...{ key, title, area, exits: [], file: `rooms/${key}.json` },
});
const files = {
  [R('room', 'hall')]: 'rooms/hall.json',
  [R('room', 'loft')]: 'rooms/loft.json',
  [R('npc', 'nell')]: 'npcs/nell.json',
  [R('npc', 'rat_1')]: 'npcs/rat_1.json',
  [R('npc', 'rat_3')]: 'npcs/rat_3.json', // out of order: its number is by its key, as its page's is
  [R('npc', 'rat_2')]: 'npcs/rat_2.json',
  [R('dialogue', 'nell_talk')]: 'dialogues/nell_talk.json',
  [R('quest', 'bread')]: 'quests/bread.json',
  [R('scene', 'dawn')]: 'scenes/dawn.json',
};
const at = (key: string, room: string) => ({
  from: R('npc', key),
  to: R('room', room),
  path: '.room',
});
let compiles = 0; // each world is a compile of its own, by its hash
const world = (more: object = {}, over: object = {}) => ({
  hash: String(++compiles),
  map: [place('hall', 'The Hall', 'mill'), place('loft', 'The Loft', 'farm')],
  files: { ...files, ...more },
  graph: {
    nodes: [
      ...Object.keys({ ...files, ...more }),
      R('fact', 'met_nell'),
      R('resource', 'coin'),
    ].map((ref) => ({ ref, kind: /:(\w+)\//.exec(ref)![1] })),
    edges: [at('nell', 'hall'), at('rat_1', 'hall'), at('rat_2', 'loft'), at('rat_3', 'loft')],
  },
  names: {
    [R('npc', 'nell')]: 'Nell, the baker',
    ...Object.fromEntries(['rat_1', 'rat_2', 'rat_3'].map((k) => [R('npc', k), 'a rat'])),
    [R('quest', 'bread')]: 'Warm bread',
  },
  ...{ report: { unreachable: {} }, diagnostics: {}, todo: {} },
  outline: {
    parts: [null],
    beats: [{ part: 0, n: 1, title: 'Meet Nell', status: 'built', nodes: [] }],
  },
  ...over,
});
const source = (doc: object): [number, unknown] => [200, { bytes: JSON.stringify(doc), sha256: 'x', kind: 'resources' }]; // prettier-ignore
let pools = source({ resources: { coin: {}, silver: {} } });
type Route = (sent?: any) => [number, unknown] | Promise<[number, unknown]>;
const FOOT = ['＋ Add something', 'Recent changes'];
/** The panel over `told`'s /story; `asked` each GET, `posts` as sent, `opens` as opened. */
async function panel(told: object = world(), routes: Record<string, Route> = {}) {
  const [asked, posts, opens]: [string[], [string, any][], string[]] = [[], [], []];
  const api = async (path: string, sent?: object): Promise<[number, any]> => {
    sent ? posts.push([path, sent]) : asked.push(path);
    if (path === '/story') return [200, told];
    if (path === '/source?file=resources.json') return pools;
    if (path.startsWith('/schema/')) return [200, { $defs: {}, $ref: '' }];
    return routes[path]?.(sent) ?? [404, null];
  };
  const no = () => {};
  story(api, no, no, (id) => void (opens.push(id), visited(id)));
  let undoable = false;
  paletteWith({ state: () => ({ on: true, undoable }), undo: () => true, hold: { toggle() {} } });
  await settle();
  sheets.contents!.body(''); // asks for the pools' file
  await settle();
  folds.clear();
  kept.clear();
  const drawn = () => nodes(sheets.contents!.body(''));
  // a kind and a command are buttons, a name in a line of text a press on its words
  const buttons = () => drawn().filter((n) => /^(button|link)$/.test(n.props?.accessibilityRole) || (n.type === 'Text' && n.props?.onPress)); // prettier-ignore
  const label = (n: any) => (n.props['aria-expanded'] === undefined ? words(n) : (n.props.accessibilityLabel ?? words(n))); // prettier-ignore
  const field = () => drawn().find((n) => n.props?.onSubmitEditing)!.props;
  field().onChangeText('');
  return {
    ...{ asked, posts, opens, drawn, field },
    labels: () =>
      buttons()
        .map(label)
        .filter((l) => !FOOT.includes(l)), // which always stands last
    said: () => drawn().map(words),
    press: async (of: string, ms = 0) => {
      const b = buttons().find((n) => label(n) === of);
      assert.ok(b, `${of} in ${buttons().map(label).join(' | ')}`);
      b.props.onPress({ stopPropagation() {} });
      await settle(ms);
    },
    type: async (text: string, ms = 0) => (field().onChangeText(text), await settle(ms)),
    undoable: (is: boolean) => void (undoable = is),
  };
}

// Breaks: a kind open before it is pressed (audit 2026-12-22: 58 rooms, 10,000 px on a phone), its count wrong, or one with
// nothing in it listed; two kinds open at once; a thing under another kind, not by its name, or not opening its own page; two of one name in two
// places not told apart by them, or by their keys; an area counted among its rooms.
test('each kind stands shut with its count; People lists each by name', async () => {
  const p = await panel();
  assert.deepEqual(
    p.labels(),
    ['Story', 'Facts', 'World settings', 'Rooms 2', 'People 4', 'Conversations 1', 'Quests 1', 'Cutscenes 1', 'Areas 2', 'Pools 1'], // prettier-ignore
  );
  await p.press('People 4');
  const people = p.labels().slice(5, 9);
  assert.deepEqual(people, ['a rat (The Hall)', 'a rat (1 of 2, The Loft)', 'a rat (2 of 2, The Loft)', 'Nell, the baker']); // prettier-ignore
  for (const one of ['Nell, the baker', 'a rat (1 of 2, The Loft)']) await p.press(one);
  await p.press('Quests 1');
  assert.ok(!p.labels().includes('a rat (The Hall)'), 'one kind open at a time');
  await p.press('Warm bread');
  await p.press('Cutscenes 1');
  await p.press('dawn');
  await p.press('Areas 2');
  await p.press('Mill');
  await p.press('Rooms 2');
  await p.press('The Hall');
  await p.press('Pools 1');
  await p.press('coin');
  for (const way of ['Story', 'Facts', 'World settings']) await p.press(way);
  assert.deepEqual(p.opens, ['npc:nell', 'npc:rat_2', 'quest:bread', 'def:scenes/dawn.json', 'area:mill', 'room:hall', 'def:resources.json', 'story', 'facts', 'def:cartridge.json']); // prettier-ignore
});

// Breaks: the kinds seldom opened a wall of rows again, their things not reached; a long kind one run of names, not by area,
// or one of no area lost; Tab stopping at every name of an open kind.
test('the rarer kinds stand under one row; a long kind stands by area', async () => {
  const more = {
    [R('status', 's_1')]: 'statuses/s_1.json',
    [R('skill', 'k_1')]: 'skills/k_1.json',
  };
  const loft = Array.from({ length: 21 }, (_, i) => [R('npc', `n_${i}`), `npcs/n_${i}.json`]);
  const w = world({ ...more, ...Object.fromEntries(loft) });
  for (const [from] of loft.slice(1))
    w.graph.edges.push({ ...at('', 'loft'), from: from!, path: '.location.room' });
  const p = await panel(w);
  assert.deepEqual(p.labels().slice(-2), ['Cutscenes 1', '4 more kinds 5']);
  await p.press('4 more kinds 5');
  await p.press('Statuses 1');
  assert.deepEqual(p.labels().slice(-5), ['Statuses 1', 's 1', 'Skills 1', 'Areas 2', 'Pools 1']); // prettier-ignore
  await p.press('People 25');
  const heads = p
    .drawn()
    .filter((n) => n.props?.accessibilityRole === 'header')
    .map(words);
  assert.deepEqual(heads, ['Farm', 'Mill', 'In no area']);
  const stops = p.drawn().filter((n) => n.props?.accessibilityRole === 'link' && n.props.tabIndex === 0); // prettier-ignore
  assert.equal(stops.length, 1);
});

const NEW = { '/templates': () => [200, []] as [number, unknown] };
// Breaks: a name's field standing loose among New before New asks for it, or left once another asks; the cursor not in it, or
// taken again at a later draw; Enter in it making nothing.
test('New asks for a name in a field of its own, and only then', async () => {
  const p = await panel(world(), {
    ...NEW,
    '/new': (sent) => [200, { id: 1, files: [`${sent.kind}/${sent.name}.json`] }],
  });
  const boxes = () => p.drawn().filter((n) => / name$|word that casts/.test(n.props?.accessibilityLabel) && n.props.onChangeText); // prettier-ignore
  const called = () => boxes().map((n) => n.props.accessibilityLabel);
  await p.press('＋ Add something');
  assert.deepEqual(called(), []);
  await p.press('New spell');
  assert.deepEqual(called(), ['the word that casts it']);
  await p.press('New text');
  assert.deepEqual(called(), ['text name']);
  await p.press('New world');
  assert.deepEqual(called().sort(), ['text name', 'the new world’s name']);
  const box = () => boxes().find((n) => n.props.accessibilityLabel === 'text name')!;
  let taken = 0;
  for (const _ of [1, 2]) (box().ref ?? box().props.ref)({ focus: () => taken++ });
  assert.equal(taken, 1);
  box().props.onChangeText('intro');
  box().props.onSubmitEditing();
  await settle(5);
  assert.deepEqual(p.posts.map(([, s]) => s.name), ['intro']); // prettier-ignore
  await p.press('＋ Add something');
  assert.ok(!called().includes('text name'));
  await p.press('＋ Add something'); // shut
});

// Breaks: what the starter guessed of a new transport or quest left to be found, or a kind it guesses nothing of opening a box;
// a new transport opening its action's page, which has the same key and comes first; the cursor not sent to a quest's or a
// person's name, or to that of a transport, which its place names.
test('a new transport opens at where it goes, a new quest at its name, its goal open', async () => {
  const p = await panel(world(), {
    ...NEW,
    '/new': (sent) => [200, { id: 1, files: [`actions/${sent.name}.json`, `${sent.kind}/${sent.name}.json`] }], // prettier-ignore
  });
  const trays = () => [...folds].filter((k) => k.startsWith('tray '));
  const made = async (kind: string) => {
    openTray();
    for (const it of ['＋ Add something', `New ${kind}`]) await p.press(it, 5);
    const sent = p.posts.at(-1)![1];
    const name = cursor() === `${sent.kind}/${sent.name}.json:["name"]` ? ['its name'] : [];
    return [...trays(), ...name].map((k) => k.replace(/_\d+/, ''));
  };
  assert.deepEqual(await made('transport'), [
    keyOf('transports/transport.json', ['is', '', 'destination']),
  ]);
  const goal = keyOf('quests/quest.json', ['goal', '', 'objective']);
  assert.deepEqual(await made('quest'), [goal, 'its name']);
  assert.deepEqual(await made('person'), ['its name']);
});

// Breaks: New making a named kind with no name, or not opening what it made: a person's page, a file's sheet.
test('New makes a person and opens it; a text needs its name', async () => {
  const p = await panel(world(), {
    ...NEW,
    '/new': (sent) => [200, { id: 1, files: [`${sent.kind}/${sent.name}.json`] }],
  });
  await p.press('＋ Add something');
  await p.press('New text');
  assert.deepEqual(p.posts, []);
  assert.ok(
    p.said().includes('Type the text name first, then press New text.'),
    p.said().join('|'),
  );
  // found by its words, it leads to its field (review of slice 13)
  await p.type('new spell');
  await p.press('New spellCommand', 5);
  assert.deepEqual([p.posts, p.opens.splice(0)], [[], ['contents', 'contents']]);
  assert.ok(p.said().includes('Type the word that casts it first, then press New spell.'));
  assert.ok(p.drawn().some((n) => n.props?.accessibilityLabel === 'the word that casts it'));
  await p.press('New text', 5); // its field went when another was asked for
  p.drawn().find((n) => n.props?.accessibilityLabel === 'text name')!.props.onChangeText('intro'); // prettier-ignore
  p.opens.length = 0;
  await p.press('New text', 5);
  for (const it of ['＋ Add something', 'New person']) await p.press(it, 5); // once made, the kinds stand again
  assert.deepEqual(p.posts.map(([, s]) => [s.kind, s.name.replace(/\d+/, 'n')]), [['text', 'intro'], ['npcs', 'npc_n']]); // prettier-ignore
  assert.deepEqual(
    p.opens.map((o) => o.replace(/\d+/, 'n')),
    ['def:text/intro.json', 'npc:npc_n'],
  );
  assert.equal(known.born, p.opens.at(-1), 'its page waits for it');
});

const hits = (...found: [string, string][]) => ({
  hits: found.map(([at, text]) => ({ at, text })),
  total: found.length,
  refs: [],
});
// Breaks: a thing not found by its name or its key, or without what and where it is; words asked for at each letter, or
// not found, or without whose they are; a thing's page not opened, or another's; a text no thing owns opening its file at
// no line; its own name listed again as words, an unwritten line at all; the kinds still under the results; a key drawn for
// a thing or a field that has a name, or a text no thing owns with none at all.
test('one search finds a thing by its name, its key or its words', async () => {
  const lamp = world({ [R('item', 'lamp')]: 'items/lamp.json' });
  lamp.graph.edges.push({ ...at('', 'loft'), from: R('item', 'lamp'), path: '.location.room' });
  const lit = await panel(lamp);
  await lit.type('lamp');
  assert.equal(lit.labels()[1], 'lampItem · The Loft');
  const found = hits(
    ['text.json:4', '"npc.nell.greeting": "Mind the oven, it is hot.",'],
    ['text.json:5', '"sign.door": "The oven is shut.",'],
    ['npcs/rat_1.json:3', '"prose": "It sleeps by the oven."'],
  );
  const p = await panel(world(), {
    '/find?q=oven': () => [200, found],
    '/find?q=nell': () => [200, hits(['text.json:6', '"npc.nell.short": "Nell, the baker",'])],
    '/find?q=~': () => [200, hits(['text.json:7', '"oven.new": "~",'])],
  });
  for (const none of ['nell', '~']) {
    await p.type(none, 200);
    assert.ok(!p.labels().some((l) => l.startsWith('“')), p.labels().join('|'));
  }
  await p.type('NELL');
  assert.ok(!p.labels().includes('World settings'));
  assert.deepEqual(p.labels().slice(1, 3), ['Nell, the bakerPerson · The Hall', 'nell talk, nothing written yetConversation']); // prettier-ignore
  assert.ok(p.labels().includes('met nellFact') && p.labels().includes('Beat 1: Meet NellBeat'));
  await p.type('rat_2');
  assert.match(p.labels()[1]!, /^a rat.*Person · The Loft$/);
  await p.type('ove');
  await p.type('oven', 200);
  assert.deepEqual(
    p.asked.filter((a) => a.startsWith('/find?q=o')),
    ['/find?q=oven'],
  );
  assert.deepEqual(p.labels().slice(1), ['“Mind the oven, it is hot.”Nell, the baker', '“The oven is shut.”door', '“It sleeps by the oven.”a rat']); // prettier-ignore
  await p.press('“Mind the oven, it is hot.”Nell, the baker');
  await p.press('“The oven is shut.”door');
  assert.deepEqual([p.opens, aim.key], [['npc:nell', 'def:text.json'], 'text.json:["sign.door"]']);
  await p.press('Clear');
  assert.ok(p.labels().includes('World settings'));
});

// Breaks: a slow answer to an older search shown under a newer one, or a refused one shown as nothing found; a search that
// finds nothing a dead end, or a page of Build's not found by its name.
test('words found late or not at all are not shown as another search’s', async () => {
  let answer = (_: [number, unknown]) => {};
  const p = await panel(world(), {
    '/find?q=slow': () => new Promise((r) => (answer = r)),
    '/find?q=nope': () => [500, null],
    '/find?q=zzz': () => [200, hits()],
  });
  await p.type('slow', 200);
  await p.type('nope', 200);
  assert.ok(p.said().includes('The words could not be searched: 500'), p.said().join('|'));
  answer([200, hits(['text.json:1', '"a.b": "A slow line."'])]);
  await settle();
  assert.ok(!p.said().some((s) => s.includes('A slow line')));
  assert.ok(p.said().includes('The words could not be searched: 500'), 'the newer answer stays');
  await p.type('zzz', 200);
  assert.ok(p.said().includes('Nothing is called “zzz”.'));
  assert.deepEqual(
    p.labels().slice(1),
    ['New room', 'New person', 'New item'],
    'and it may be made',
  );
  for (const page of ['World settings', 'Facts', 'Story', 'Checks', 'Map']) {
    await p.type(page.toLowerCase());
    assert.equal(p.labels()[1], `${page}Page`);
  }
});

// Breaks: a long speech cut before what was found in it, or shown whole.
test('a long line is shown from a little before what is found', async () => {
  const long = `${'Far away and long ago. '.repeat(6)}The miller hid a silver key. ${'And so on. '.repeat(12)}`;
  const p = await panel(world(), { '/find?q=silver': () => [200, hits(['text.json:1', `"a.b": "${long}"`])] }); // prettier-ignore
  await p.type('silver', 200);
  assert.match(p.labels()[1]!, /^“….{10,30}silver key\. .{20,60}…”b$/);
});

// Breaks: words that arrive late moving another row under the choice, so Enter opens what was not chosen.
test('late words put the choice back on the first row', async () => {
  let answer = (_: [number, unknown]) => {};
  const p = await panel(world(), { '/find?q=person': () => new Promise((r) => (answer = r)) });
  await p.type('person', 200);
  for (let i = 0; i < 9; i++) p.field().onKeyPress({ nativeEvent: { key: 'ArrowDown' } });
  answer([200, hits(['text.json:1', '"a.b": "A person."'])]);
  await settle();
  p.field().onSubmitEditing();
  assert.deepEqual(p.opens, ['npc:rat_1']);
});

// Breaks: Down not moving the row Enter opens, or past the last one; a new search keeping it; Undo offered with nothing to
// undo; a command above a thing it matches as well as.
test('Enter opens the chosen row: the first, till Down chooses another', async () => {
  const p = await panel();
  const key = (k: string) => p.field().onKeyPress({ nativeEvent: { key: k } });
  await p.type('nell');
  p.field().onSubmitEditing();
  key('ArrowUp');
  key('ArrowDown');
  p.field().onSubmitEditing();
  assert.deepEqual(p.opens, ['npc:nell', 'def:dialogues/nell_talk.json']);
  await p.type('nell');
  p.field().onSubmitEditing();
  assert.equal(p.opens.at(-1), 'npc:nell', 'a new search starts at the first');
  await p.type('bread');
  for (let i = 0; i < 9; i++) key('ArrowDown');
  p.field().onSubmitEditing();
  assert.equal(p.opens.at(-1), 'quest:bread');
  await p.type('undo');
  assert.ok(!p.labels().includes('Undo the last editCommand'));
  p.undoable(true);
  assert.ok(p.labels().includes('Undo the last editCommand'));
  await p.type('beat 1');
  p.field().onSubmitEditing();
  assert.equal(p.opens.at(-1), 'story');
});

// Breaks: what was opened last not first, listed twice, more than five of them, or one that is gone or no thing.
test('the last five things opened stand first', async () => {
  const p = await panel();
  for (const id of [
    'map',
    'npc:gone',
    'npc:rat_1',
    'quest:bread',
    'room:hall',
    'room:loft',
    'npc:nell',
    'npc:rat_2',
    'room:hall',
  ])
    // prettier-ignore
    visited(id);
  assert.deepEqual(p.labels().slice(3, 8), ['The Hall', 'a rat (1 of 2)', 'Nell, the baker', 'The Loft', 'Warm bread']); // prettier-ignore
});

// Breaks (review of slice 10): a page several things share remembered as the last of them; a conversation as its speaker.
test('what was opened from the panel is remembered as itself', async () => {
  kept.clear();
  const nodes = world({ [R('resource', 'silver')]: undefined });
  const p = await panel(nodes);
  await p.press('Pools 2');
  await p.press('coin');
  await p.press('Conversations 1');
  await p.press('nell talk, nothing written yet');
  assert.deepEqual(p.labels().slice(3, 5), ['nell talk, nothing written yet', 'coin']);
  visited('def:resources.json'); // from elsewhere: which of them is not known
  assert.deepEqual(p.labels().slice(3, 5), ['nell talk, nothing written yet', 'coin']);
});

// Breaks: two conversations of one person told apart by their keys, or by words read only once their files have come.
test('two conversations of one person are told apart by their first words', async (t) => {
  t.after(() => give(undefined as never));
  const [talk, more] = [R('dialogue', 'nell_talk'), R('dialogue', 'nell_more')];
  const w = world({ [more]: 'dialogues/nell_more.json' });
  w.graph.edges.push(...[talk, more].map((from) => ({ from, to: R('npc', 'nell'), path: '.npc' })));
  const lines: Record<string, string> = { a: 'Mind the oven, it is hot.', b: '~' };
  give({
    game: { text: (key: string) => lines[key], view: () => ({}), entityIds: () => ({}) },
    canon: () => ({ dialogues: { [talk]: { prompt: 'a' }, [more]: { prompt: 'b' } } }),
  } as never);
  const p = await panel(w);
  await p.press('Conversations 2');
  assert.deepEqual(
    p.labels().filter((l) => l.startsWith('Talking')),
    [
      'Talking to Nell, the baker: “Mind the oven, it is hot.”',
      'Talking to Nell, the baker: nell more, nothing written yet',
    ],
  );
});

// Breaks (review of slice 10): a rule of a whole area listed once for each room; choices the compiler names within another's
// line, or a pool every world has and no file holds, opening an empty page.
test('each thing is listed once, and none opens an empty page', async () => {
  const at = { at: 'area:mill', rule: '0', from: ['areas/mill.json'] };
  const rules = [R('reaction', 'z_hall'), R('reaction', 'z_loft')];
  const refs = [...rules, R('dialogue', 'nell_talk_mill'), R('resource', 'hp')];
  const base = world({}, { homes: Object.fromEntries(rules.map((r) => [r, at])) });
  const more = refs.map((ref) => ({ ref, kind: /:(\w+)\//.exec(ref)![1]! }));
  base.graph.nodes.push(...more);
  const p = await panel(base);
  assert.ok(p.labels().includes('Rules 1'), p.labels().join('|'));
  assert.ok(p.labels().includes('Conversations 1'));
  await p.press('Pools 2');
  await p.press('HP');
  assert.equal(p.opens.at(-1), `trace:${R('resource', 'hp')}`);
});

// Breaks (review of slice 10): a cutscene's words opening its .cut as fields; more lines than were read, unsaid.
test('a cutscene’s words lead to it, and lines left unread are said', async () => {
  const [status, body] = [200, { ...hits(['scenes/dawn.cut:3', 'The sun is late.']), total: 140 }];
  const p = await panel(world(), { '/find?q=late': () => [status, body] });
  await p.type('late', 200);
  assert.ok(p.said().includes('Only the first 1 of 140 lines were looked at.'), p.said().join('|'));
  await p.press('“The sun is late.”dawn');
  assert.deepEqual(p.opens, ['def:scenes/dawn.json']);
});

// Breaks (review of slice 10): a behaviour left out, as is one nobody has if they are read from who has them, or an area's page opened as a room's.
test('areas and behaviours, which the graph does not hold, are listed and open their pages', async () => {
  const p = await panel(world({}, { behaviours: ['areas/mill/behaviours/greets.json'] }));
  await p.press('3 more kinds 4');
  await p.press('Behaviours 1');
  await p.press('greets');
  await p.type('mill');
  await p.press('MillArea');
  assert.deepEqual(p.opens, ['def:areas/mill/behaviours/greets.json', 'area:mill']);
});

// Breaks (review of slice 10): a thing written in its area's one file left out of the list.
test('a thing written in an area’s one file opens that file', async () => {
  const told = world({}, { bundled: { [R('quest', 'flour')]: 'areas/mill.json' } });
  told.graph.nodes.push({ ref: R('quest', 'flour'), kind: 'quest' });
  const p = await panel(told);
  await p.type('flour');
  await p.press('flourQuest');
  assert.deepEqual(p.opens, ['def:areas/mill.json']);
});

// Breaks: Project before the world is read, its search over nothing; or that word left standing over a world that will not
// compile (never read; the strip says why), or over one that is read.
test('Project says it is loading only until the world is read', async (t) => {
  const p = await panel();
  const { said } = known;
  t.after(() => void (known.said = said));
  const loading = () => p.said().includes('Loading…');
  assert.ok(!loading(), 'read');
  known.story = undefined;
  assert.ok(loading(), 'not yet read');
  known.said = [{ severity: 'error', path: 'text', words: 'Broken.' }] as any;
  assert.ok(!loading(), 'refused');
});

// Breaks: `Loading…` standing for good when the world itself could not be asked for: the server refuses, or is down.
test('a world that could not be read is said so, not as loading', async (t) => {
  const p = await panel();
  t.after(() => void (known.failed = false));
  const no = () => {};
  for (const answer of [
    async (): Promise<[number, any]> => [500, null],
    () => Promise.reject(new Error('down')),
  ]) {
    // prettier-ignore
    [known.story, known.failed] = [undefined, false];
    let drawn = 0;
    story(answer, () => void drawn++, no);
    await settle();
    assert.ok(p.said().includes('The world could not be read.'), p.said().join('|'));
    assert.deepEqual([p.said().includes('Loading…'), drawn], [false, 1]);
  }
});

// Breaks: a fact found by a later word of what it means opening the page of all facts; or, found by its name, listed again;
// or, of two facts that mean the same, the first opened for either.
test('the words of a fact lead to it', async () => {
  const ref = R('fact', 'met_nell');
  const meaning = 'Nell knows the player; she asks no more.';
  const told = { ...world(), facts: [{ ref, meaning }] };
  const at = (q: string) => ({ [`/find?q=${q}`]: () => [200, hits(['facts.json:9', `"meaning": "${meaning}"`])] }) as Record<string, Route>; // prettier-ignore
  const p = await panel(told, { ...at('asks'), ...at('knows') });
  await p.type('asks', 200);
  await p.press('“…the player; she asks no more.”Fact');
  assert.deepEqual(p.opens, [`facts:${ref}`]);
  await p.type('knows', 200);
  assert.deepEqual(p.labels().slice(1), ['Nell knows the playerFact']);
  known.story = { ...told, facts: [...told.facts, { ref: R('fact', 'knows_too'), meaning }] };
  await p.type('asks', 200);
  await p.press('“…the player; she asks no more.”Facts');
  assert.equal(p.opens.at(-1), 'def:facts.json');
  await p.type('');
});

// Breaks (review of slice 10): the words found kept as they were when typed, after a write changed them; or the row the
// author chose lost when they are searched again.
test('a change to the world is searched again', async () => {
  let line = 'The oven is hot.';
  const p = await panel(world(), { '/find?q=oven': () => [200, hits(['text.json:4', `"npc.nell.greeting": "${line}"`], ['npcs/rat_1.json:3', '"prose": "Behind the oven."'])] }); // prettier-ignore
  await p.type('oven', 200);
  assert.ok(p.said().includes('“The oven is hot.”'));
  p.drawn();
  await settle();
  assert.equal(p.asked.filter((a) => a.startsWith('/find')).length, 1, 'once for each world');
  p.field().onKeyPress({ nativeEvent: { key: 'ArrowDown' } });
  line = 'The oven is cold.';
  known.story = { ...known.story! };
  p.drawn();
  await settle();
  assert.ok(p.said().includes('“The oven is cold.”'), p.said().join('|'));
  p.field().onSubmitEditing();
  assert.deepEqual(p.opens, ['npc:rat_1'], 'the row chosen, not the first');
});

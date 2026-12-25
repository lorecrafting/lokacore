// The Project panel (author/build/contents.tsx, search.tsx, things.ts; slice 10): every thing of the world by its name in
// shut groups, one search over names, words and commands, and what was opened last. How rows are ranked and which lines
// hold words: kernel/ts/test/palette.test.ts.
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
const { storySheet } = await import('./build/story.tsx');
const { paletteWith } = await import('./build/palette.tsx');
const { visited } = await import('./build/things.ts');
const { aim, opened: folds } = await import('./build/formwrite.ts');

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
  [R('npc', 'rat_2')]: 'npcs/rat_2.json',
  [R('npc', 'rat_3')]: 'npcs/rat_3.json',
  [R('dialogue', 'nell_talk')]: 'dialogues/nell_talk.json',
  [R('quest', 'bread')]: 'quests/bread.json',
  [R('scene', 'dawn')]: 'scenes/dawn.json',
};
const at = (key: string, room: string) => ({
  from: R('npc', key),
  to: R('room', room),
  path: '.room',
});
const world = (more: object = {}, over: object = {}) => ({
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
  const drawn = () => nodes(sheets.contents!.body(''));
  const buttons = () => drawn().filter((n) => n.props?.accessibilityRole === 'button');
  const field = () => drawn().find((n) => n.props?.onSubmitEditing)!.props;
  field().onChangeText('');
  return {
    ...{ asked, posts, opens, drawn, field },
    labels: () => buttons().map((n) => words(n)),
    said: () => drawn().map(words),
    press: async (label: string, ms = 0) => {
      const b = buttons().find((n) => words(n) === label);
      assert.ok(b, `${label} in ${buttons().map(words).join(' | ')}`);
      b.props.onPress();
      await settle(ms);
    },
    type: async (text: string, ms = 0) => (field().onChangeText(text), await settle(ms)),
    undoable: (is: boolean) => void (undoable = is),
  };
}

// Breaks: a group open before it is pressed (audit 2026-12-22: 58 rooms, 10,000 px on a phone) or its count wrong; a thing
// under another group, not by its name, without its place, or not opening its own page; two in the same words told apart
// by nothing, or by their keys where their places already do; an area counted among its rooms.
test('the groups stand shut with their counts; People lists each by name and place', async () => {
  const p = await panel();
  assert.deepEqual(
    p.labels().filter((l) => !/^Undo/.test(l)),
    ['Story', 'Places · 2', 'People · 4', 'Items · 0', 'Conversations · 1', 'Quests and cutscenes · 2', 'Rules · 0', 'Actions · 0', 'Effects · 0', 'Facts and topics · 1', 'World', 'Recent changes'], // prettier-ignore
  );
  await p.press('People · 4');
  const people = p.labels();
  assert.deepEqual(people.slice(3, 9), ['a rat', 'a rat (rat_2)', 'a rat (rat_3)', 'Nell, the baker', 'New person', 'New spawn']); // prettier-ignore
  assert.ok(p.said().includes('The Hall'));
  await p.press('Nell, the baker');
  await p.press('Quests and cutscenes · 2');
  await p.press('Warm bread');
  await p.press('dawn');
  await p.press('Facts and topics · 1');
  await p.press('met_nell');
  await p.press('World');
  await p.press('coin');
  assert.deepEqual(p.opens, ['npc:nell', 'quest:bread', 'def:scenes/dawn.json', `trace:${R('fact', 'met_nell')}`, 'def:resources.json']); // prettier-ignore
});

// Breaks: rooms not folded by area, an area with no way to its page, a room with no Go there (read aloud with its name) or
// one that starts in another; one area's rooms folded for nothing.
test('Places folds the rooms by area, each with the way there', async () => {
  const gone: string[] = [];
  storySheet((room) => void gone.push(room));
  const p = await panel();
  await p.press('Places · 2');
  assert.ok(!p.labels().includes('The Hall'));
  await p.press('Mill · 1');
  await p.press('The Hall');
  await p.press('About Mill');
  await p.press('Go there');
  const go = p.drawn().find((n) => n.props?.accessibilityLabel === 'Go there: The Hall');
  assert.ok(go);
  assert.deepEqual([p.opens, gone], [['room:hall', 'area:mill'], ['hall']]);
  const one = await panel(
    world({}, { map: [place('hall', 'The Hall', 'mill'), place('loft', 'The Loft', 'mill')] }),
  );
  await one.press('Places · 2');
  assert.ok(
    one.labels().includes('The Loft') && !one.labels().includes('Mill · 2'),
    one.labels().join('|'),
  );
});

// Breaks: a long kind all listed at once, the rest not said or not reached.
test('a group shows twenty at a time', async () => {
  const many = Array.from({ length: 45 }, (_, i) => [
    R('status', `s_${i}`),
    `statuses/s_${i}.json`,
  ]);
  const p = await panel(world(Object.fromEntries(many)));
  const listed = () => p.labels().filter((l) => /^s_\d+$/.test(l));
  await p.press('Effects · 45');
  assert.deepEqual([listed().length, listed()[2]], [20, 's_2'], 'in number order');
  await p.press('Show 20 more');
  await p.press('Show 5 more');
  assert.equal(listed().length, 45);
  assert.ok(!p.labels().some((l) => l.startsWith('Show')));
});

const NEW = { '/templates': () => [200, []] as [number, unknown] };
// Breaks: New making a named kind with no name, or not opening what it made: a person's page, a file's sheet.
test('New makes a person and opens it; a text needs its name', async () => {
  const p = await panel(world(), {
    ...NEW,
    '/new': (sent) => [200, { id: 1, files: [`${sent.kind}/${sent.name}.json`] }],
  });
  await p.press('World');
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
  p.drawn().find((n) => n.props?.accessibilityLabel === 'text name')!.props.onChangeText('intro'); // prettier-ignore
  await p.press('New text', 5);
  await p.press('People · 4');
  await p.press('New person', 5);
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
// no line; its own name listed again as words, an unwritten line at all; the groups still under the results.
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
  assert.ok(!p.labels().includes('World'));
  assert.deepEqual(p.labels().slice(1, 3), ['Nell, the bakerPerson · The Hall', 'nell_talkConversation']); // prettier-ignore
  assert.ok(p.labels().includes('met_nellFact') && p.labels().includes('Beat 1: Meet NellBeat'));
  await p.type('rat_2');
  assert.match(p.labels()[1]!, /^a rat.*Person · The Loft$/);
  await p.type('ove');
  await p.type('oven', 200);
  assert.deepEqual(
    p.asked.filter((a) => a.startsWith('/find?q=o')),
    ['/find?q=oven'],
  );
  assert.deepEqual(p.labels().slice(1), ['“Mind the oven, it is hot.”Nell, the baker › greeting', '“The oven is shut.”sign.door', '“It sleeps by the oven.”a rat']); // prettier-ignore
  await p.press('“Mind the oven, it is hot.”Nell, the baker › greeting');
  await p.press('“The oven is shut.”sign.door');
  assert.deepEqual([p.opens, aim.key], [['npc:nell', 'def:text.json'], 'text.json:["sign.door"]']);
  await p.press('Clear');
  assert.ok(p.labels().includes('World'));
});

// Breaks: a slow answer to an older search shown under a newer one, or a refused one shown as nothing found.
test('words found late or not at all are not shown as another search’s', async () => {
  let answer = (_: [number, unknown]) => {};
  const p = await panel(world(), {
    '/find?q=slow': () => new Promise((r) => (answer = r)),
    '/find?q=nope': () => [500, null],
  });
  await p.type('slow', 200);
  await p.type('nope', 200);
  assert.ok(p.said().includes('The words could not be searched: 500'), p.said().join('|'));
  answer([200, hits(['text.json:1', '"a.b": "A slow line."'])]);
  await settle();
  assert.ok(!p.said().some((s) => s.includes('A slow line')));
  assert.ok(p.said().includes('The words could not be searched: 500'), 'the newer answer stays');
  await p.type('zzz');
  assert.ok(p.said().includes('Nothing found.'));
});

// Breaks: a long speech cut before what was found in it, or shown whole.
test('a long line is shown from a little before what is found', async () => {
  const long = `${'Far away and long ago. '.repeat(6)}The miller hid a silver key. ${'And so on. '.repeat(12)}`;
  const p = await panel(world(), { '/find?q=silver': () => [200, hits(['text.json:1', `"a.b": "${long}"`])] }); // prettier-ignore
  await p.type('silver', 200);
  assert.match(p.labels()[1]!, /^“….{10,30}silver key\. .{20,60}…”a\.b$/);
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
  assert.ok(
    p.labels().some((l) => l.startsWith('1  Meet Nell')),
    'the Story group, open',
  );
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
  const last = p
    .labels()
    .slice(0, p.labels().indexOf('Story'))
    .filter((l) => l !== 'Go there');
  assert.deepEqual(last, [
    'The Hall',
    'a rat (rat_2)',
    'Nell, the baker',
    'The Loft',
    'Warm bread',
  ]);
});

// Breaks (review of slice 10): a page several things share remembered as the last of them; a conversation as its speaker.
test('what was opened from the panel is remembered as itself', async () => {
  kept.clear();
  const nodes = world({ [R('resource', 'silver')]: undefined });
  const p = await panel(nodes);
  await p.press('World');
  await p.press('coin');
  await p.press('Conversations · 1');
  await p.press('nell_talk');
  assert.deepEqual(p.labels().slice(0, 2), ['nell_talk', 'coin']);
  visited('def:resources.json'); // from elsewhere: which of them is not known
  assert.deepEqual(p.labels().slice(0, 2), ['nell_talk', 'coin']);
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
  assert.ok(p.labels().includes('Rules · 1'), p.labels().join('|'));
  assert.ok(p.labels().includes('Conversations · 1'));
  await p.press('World');
  await p.press('hp');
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

// Breaks (review of slice 10): a behaviour left out, or an area's page opened as a room's.
test('areas and behaviours, which the graph does not hold, are listed and open their pages', async () => {
  const from = { at: 'npc:nell', rule: '0', from: ['areas/mill/behaviours/greets.json'] };
  const p = await panel(world({}, { homes: { [R('reaction', 'nell_0')]: from } }));
  await p.press('Rules · 1');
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

// size: allow 559, one mocked /story and outline.json harness serves the tab's rows, edits and sheets
// The Story page (author/build/story.tsx): each part's beats and how far they are, which press sends
// which outline.json write, what Trace lists and Go there starts in. The rules of each beat edit are
// outlineedit's (kernel/ts/test/author_mapedit.test.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { BUILD } from './build/build.ts';

const kept = new Map([[BUILD, '{"on":true}']]);
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
  addEventListener() {},
  removeEventListener() {},
});
const R = (kind: string, key: string) => `w@1:${kind}/${key}`;
const story = {
  hash: 'h',
  graph: {
    nodes: [
      { ref: R('dialogue', 'greet'), kind: 'dialogue' },
      { ref: R('dialogue', 'farewell'), kind: 'dialogue' },
      { ref: R('fact', 'met_nell'), kind: 'fact' },
      { ref: R('npc', 'nell'), kind: 'npc' },
      { ref: R('item', 'lamp'), kind: 'item' },
    ],
    edges: [
      // the reader first: Trace lists the setters before the readers whatever the edges' order
      { from: R('dialogue', 'farewell'), to: R('fact', 'met_nell'), path: '.when', op: 'fact_is' },
      {
        from: R('dialogue', 'greet'),
        to: R('fact', 'met_nell'),
        path: '.on',
        op: 'fact.set',
        set: true,
      },
      // not a placement: Go there on nell must skip it for her `.room`
      { from: R('npc', 'nell'), to: R('room', 'cellar'), path: '.flees_to' },
      { from: R('npc', 'nell'), to: R('room', 'hall'), path: '.room' },
      { from: R('item', 'cup'), to: R('room', 'hall'), path: '.location.room' },
      { from: R('item', 'lamp'), to: R('room', 'cellar'), path: '.location.room' },
    ],
  },
  report: {
    unreachable: { start: [R('dialogue', 'farewell')] },
    behind_lock: { rooms: [] },
    orphan_facts: { unused: [], write_only: [], read_only: [] },
  },
  outline: {
    parts: ['Arrival', null],
    beats: [
      {
        part: 0,
        n: 1,
        title: 'Meet Nell',
        status: 'built',
        nodes: [R('dialogue', 'greet'), R('fact', 'met_nell'), R('npc', 'nell'), R('item', 'lamp')],
      },
      { part: 1, n: 2, status: '~', nodes: [R('dialogue', 'farewell')] },
    ],
    unpaid: [],
    unseeded: [],
  },
  facts: [],
  todo: {
    [R('dialogue', 'farewell')]: [
      { file: 'dialogues/farewell.json', words: 0, placeholders: ['~', '~'] },
    ],
  },
  diagnostics: { [R('dialogue', 'greet')]: [{ code: 'no_line' }] },
  files: {
    [R('dialogue', 'greet')]: 'dialogues/greet.json',
    [R('dialogue', 'farewell')]: 'dialogues/farewell.json',
    [R('npc', 'nell')]: 'npcs/nell.json',
  },
  bundled: { [R('item', 'lamp')]: 'areas/castle.json' },
  map: [
    {
      ref: R('room', 'hall'),
      key: 'hall',
      area: null,
      title: 'Hall',
      exits: [],
      file: 'areas/castle.json', // a bundle member: not in files
    },
    { ref: R('room', 'cellar'), key: 'cellar', area: null, title: 'Cellar', exits: [] },
  ],
  words: { [R('dialogue', 'greet')]: 1 },
  names: { [R('npc', 'nell')]: 'Nell, the baker' },
  choices: {},
  hidden: [],
  unlinkable: {},
  shorts: ['dialogues/greet', 'facts/met_nell', 'npcs/nell', 'dialogues/farewell'],
  triggers: {},
};
const outline = {
  parts: [
    {
      beats: [
        {
          n: 1,
          title: 'Meet Nell',
          nodes: ['dialogues/greet', 'facts/met_nell', 'npcs/nell', 'items/lamp'],
        },
      ],
    },
    { beats: [{ n: 2, nodes: ['dialogues/farewell'] }] },
  ],
};
let posts: [string, any][] = [];
let id = 0;
let answer: [number, unknown] | undefined; // a write's, when not taken
const api = async (path: string, sent?: object): Promise<[number, any]> => {
  if (sent) return (posts.push([path, sent]), answer ?? [200, { id: ++id }]);
  if (path === '/story') return [200, story];
  return path === '/source?file=outline.json'
    ? [200, { bytes: JSON.stringify(outline), sha256: 'S' }]
    : [404, null];
};
const started: string[] = [];
const build = await import('./build/Build.tsx');
const { known } = await import('./build/known.ts');
const roomedit = await import('./build/roomedit.tsx');
build.place({
  place: () => ({ steps: [] }),
  canon: () => ({}),
  here: () => 'hall',
  goTo: (r: string) => (started.push(r), ''),
} as never);
build.install({ seen: new Map(), said: new Map(), redraw() {}, api } as never);
const settle = () => new Promise((r) => setTimeout(r));
await settle(); // /story

const sheet = () => nodes(build.sheets.story.body(''));
const label = (e: any) => e.props.accessibilityLabel ?? e.props.children?.props?.children;
const all = (name: string, n = sheet()) => n.filter((e) => e.props?.onPress && label(e) === name);
const press = async (name: string, i = 0, n = sheet()) => (
  all(name, n)[i].props.onPress({ stopPropagation() {} }),
  settle()
);
const field = (name: string) =>
  sheet().find((e) => e.type === 'TextInput' && e.props.accessibilityLabel === name);
const type = (name: string, v: string) => field(name)!.props.onChangeText(v);
const top = () => JSON.parse(kept.get(BUILD)!).sheets.at(-1);
const read = (c: any): string =>
  Array.isArray(c)
    ? c.map(read).join('')
    : c?.props
      ? read(c.props.children)
      : (c || '').toString();
/** Each line drawn, as it is read: its words and its names together, without the pencils. */
const lines = (n = sheet()) =>
  n
    .filter((e) => e.type === 'Text' && !e.props.onPress && !e.props['aria-hidden'])
    .map((e) => read(e.props.children));
const change = (ops: object[]) => ['/change', { file: 'outline.json', was: 'S', ops }];
const FAREWELL = 'farewell, nothing written yet';
const GREET = 'greet, nothing written yet';

// Breaks: a beat's things told by key where one has a name; what is wrong, unwritten or unreached left out of its state, or
// a finished beat's said to be anything but written; a ~ or a whole ref on the page.
test('a part is its beats in order, each with its things by name and how far it is', () => {
  const drawn = lines();
  for (const row of [
    'Part 1. Arrival',
    'Meet Nell',
    `${GREET} · met nell · Nell, the baker · lamp`,
    '1 thing to fix',
    'Part 2',
    'Beat 2',
    FAREWELL,
    '2 lines to write · cannot be reached',
  ])
    assert.ok(drawn.includes(row), `${row}\nis not in\n${drawn.join('\n')}`);
  assert.doesNotMatch(drawn.join('\n'), /~|w@1:|met_nell/);
  const s = known.story;
  known.story = { ...story, diagnostics: {} } as never;
  assert.ok(lines().includes('written'), 'nothing left to do');
  known.story = s;
});

// Breaks: Add a beat here ignoring the typed number (the computed next here is 3), or adding it to another part.
test('a beat of a typed number is added on the part whose pencil is open', async () => {
  posts = [];
  await press('Edit part 2');
  type('Number of the new beat', '5');
  await press('Add a beat here');
  assert.deepEqual(posts, [
    change([
      {
        path: ['parts', 1, 'beats'],
        value: [{ n: 2, nodes: ['dialogues/farewell'] }, { n: 5 }],
      },
    ]),
  ]);
});

// Breaks: a beat added with the number left empty doing nothing (Number(undefined) is NaN, refused off
// screen), or taking the next number in its own part only (beat numbers are unique across the outline).
test('a beat added on part 1 with no number is beat 3, the next across the outline', async () => {
  posts = [];
  await press('Edit part 1');
  await press('Add a beat here');
  const [, { ops }] = posts[0] ?? [, {}];
  assert.deepEqual(
    ops?.[0]?.value?.map((b: { n: number }) => b.n),
    [1, 3],
  );
});

// Break: the foot's Add a beat adding to the first part, or doing nothing.
test("the foot's Add a beat adds the next one to the last part", async () => {
  posts = [];
  await press('＋ Add a beat');
  const [{ path, value }] = posts[0][1].ops;
  assert.deepEqual([path, value.at(-1)], [['parts', 1, 'beats'], { n: 3 }]);
});

test("Rename with the field emptied removes beat 1's title; one Undo puts back that gesture", async () => {
  await press('Edit beat 1');
  posts = [];
  type('title', '');
  await press('Rename');
  assert.deepEqual(posts, [change([{ path: ['parts', 0, 'beats', 0, 'title'], delete: true }])]);
  const last = id;
  posts = [];
  await press('Undo Rename', 0, nodes(build.Strip({ children: 'book' })));
  assert.deepEqual(posts, [['/undo', { id: last }]]);
});

// Breaks (review of #1040): a title typed and never renamed goes with the tab unasked; or the browser asks for one typed back to
// what it was, or renamed and not read again yet.
test('closing the tab asks for a title until its Rename, and not for its own again', async () => {
  const { asksFirst } = await import('./build/linedraft.ts');
  Object.assign(globalThis, { document: { activeElement: null } });
  const asks = () => {
    let asked = false;
    asksFirst({ preventDefault: () => (asked = true) } as never);
    return asked;
  };
  await press('Edit part 1');
  type('title', 'psi');
  assert.equal(asks(), true);
  type('title', 'Arrival');
  assert.equal(asks(), false, 'typed back');
  type('title', 'psi');
  answer = [409, 'outline.json changed'];
  await press('Rename');
  assert.equal(asks(), true, 'refused');
  answer = undefined;
  await press('Rename');
  assert.equal(asks(), false, 'renamed');
  type('title', 'Arrival');
  assert.equal(asks(), true, 'typed on, to what the story still shows');
  await press('Rename'); // nothing typed
  for (const now of ['phi', 'chi']) {
    story.outline.parts[0] = now; // another, as its Undo brings
    type('title', 'Arrival');
    assert.equal(asks(), true, `over ${now}`);
    await press('Rename');
    story.outline.parts[0] = 'Arrival';
    sheet(); // the story shows it
  }
  Object.assign(globalThis, { document: undefined });
});

// Breaks: Link… offering what the beat already holds, or sending the name (or the whole ref) it shows.
test('Link… offers by name what beat 2 does not hold yet, and adds the short ref of the one pressed', async () => {
  await press('Edit beat 2');
  const links = () =>
    sheet()
      .filter((e) => e.type === 'Pressable' && /^Link /.test(label(e)))
      .map(label);
  assert.deepEqual(links(), []);
  await press('Link…');
  assert.deepEqual(links(), [`Link ${GREET}`, 'Link met nell', 'Link Nell, the baker']);
  posts = [];
  await press('Link Nell, the baker');
  assert.deepEqual(posts, [
    change([
      { path: ['parts', 1, 'beats', 0, 'nodes'], value: ['dialogues/farewell', 'npcs/nell'] },
    ]),
  ]);
});

/** What may be done with thing `ref`, as drawn in the open tray. */
const actsOf = (ref: string) =>
  nodes(sheet().find((e) => e.key === `acts ${ref}`)).filter((e) => e.type === 'Pressable');

test("Trace of met_nell lists its setter then its reader; a listed name opens that thing's page", async () => {
  await press('Edit beat 1');
  await press('Trace', 0, actsOf(R('fact', 'met_nell')));
  assert.equal(top(), `trace:${R('fact', 'met_nell')}`);
  const listed = nodes(build.sheets.trace.body(R('fact', 'met_nell')));
  assert.deepEqual(lines(listed), [`Set by ${GREET} (Beat 1)`, `Read by ${FAREWELL} (Beat 2)`]);
  await press(GREET, 0, listed);
  assert.equal(top(), 'def:dialogues/greet.json');
});

// Break: Edit on a person opening her file's fields instead of her own page, no File beside it, or a
// File on a conversation, whose fields are its only page.
test("a person's Edit opens her own page and File her file; a conversation has its fields only", async () => {
  const nell = () => actsOf(R('npc', 'nell'));
  await press('Edit', 0, nell());
  assert.equal(top(), 'npc:nell');
  await press('File', 0, nell());
  assert.equal(top(), 'def:npcs/nell.json');
  const greet = actsOf(R('dialogue', 'greet'));
  assert.equal(all('File', greet).length, 0);
  await press('Edit', 0, greet);
  assert.equal(top(), 'def:dialogues/greet.json');
});

// Break: a sheet's head losing its kind, saying a count of none, counting another node's unwritten or diagnostics, marking a
// reached node unreached or that in another colour than the rest, or a World file (no ref) showing one; each sheet kind
// draws it.
test("each node sheet's head names its kind, what is unwritten or refused, and unreached", (t) => {
  const head = (kind: string, arg: string) =>
    nodes(build.sheets[kind].body(arg))
      .filter((e) => e.type === 'Text')
      .map((e) => e.props.children)
      .slice(0, 1);
  assert.deepEqual(head('def', 'dialogues/farewell.json'), [
    'conversation · 2 unwritten · unreachable from the start',
  ]);
  assert.equal(head('def', 'dialogues/greet.json')[0], 'conversation · 1 problem');
  assert.deepEqual(head('def', 'cartridge.json'), [], 'no ref: its title says it all');
  assert.equal(head('npc', 'nell')[0], 'person');
  assert.deepEqual(head('npc', 'nobody'), [], "another person's head is not hers");
  assert.deepEqual(head('item', 'lamp')[0], 'item', 'a bundle member: a ref, no file');
  assert.equal(head('room', 'hall')[0], 'room');
  const s = known.story;
  t.after(() => (known.story = s)); // a failed assert would leave every later test with no /story
  known.story = undefined;
  assert.equal(head('def', 'dialogues/farewell.json')[0], '\u00a0', 'its line keeps its room');
});

test('Go there starts in the room a story edge joins the thing to, either way: nell to the hall, the lamp to its cellar', async () => {
  await press('Go there', 0, actsOf(R('npc', 'nell')));
  assert.deepEqual(started, ['hall']);
  await press('Go there', 0, actsOf(R('item', 'lamp')));
  assert.deepEqual(started, ['hall', 'cellar']);
});

// Breaks: Flow drawn on a thing the walk has no node for, or opening a walk on another ref.
test('Flow on a thing opens its walk; a person, not a node of the walk, has none', async () => {
  const nell = actsOf(R('npc', 'nell')); // drawn: the beat that holds her is open
  assert.deepEqual([all('Go there', nell).length, all('Flow', nell).length], [1, 0]);
  await press('Edit beat 2');
  await press('Flow');
  assert.equal(top(), `flow:${R('dialogue', 'farewell')}`);
});

const shown = (head: string, arg: string) => lines(nodes(build.sheets[head].body(arg)));
test('Knowledge at beat 2 lists met_nell, set at beat 1', () => {
  assert.deepEqual(shown('knowledge', '2'), ['Knows: met nell']);
});

test('Pacing lists the thin part (under half the median) first, numbered from 1, untitled parts bare', () => {
  assert.deepEqual(shown('pacing', ''), ['Part 2 · 0 words · thin', 'Part 1 · Arrival · 1 word']);
});

// Breaks: two trays open at once, or a pencil that does not shut its own.
test("one part's or beat's tray is open at a time; its pencil shuts it", async () => {
  await press('Edit beat 1');
  await press('Edit part 1');
  assert.deepEqual([all('Rename').length, all('Link…').length], [1, 0]);
  await press('Edit part 1');
  assert.equal(all('Rename').length, 0);
});

test('a world with no outline says what to add and offers no beat; Add a part asks /new for the outline starter', async () => {
  // Breaks: a world with quests told it has no story, not that no part holds them; a beat offered on a part that
  // does not exist; or Add a part over no outline.json
  // writing a /change to a file that is not there instead of creating it.
  const s = known.story;
  known.story = { ...story, outline: null } as never;
  try {
    assert.match(lines().join(' '), /No parts yet\. Add a part, .*link the quests/);
    assert.equal(all('＋ Add a beat').length, 0);
    posts = [];
    await press('＋ Add a part');
    assert.deepEqual(posts, [['/new', { kind: 'outline', name: 'outline' }]]);
  } finally {
    known.story = s;
  }
});

test('an outline.json the last /story refused says why and offers no part', () => {
  // Breaks: Add a part offered, or told of, over the author's broken outline.json, writing on a file play cannot read.
  const s = known.story;
  known.story = { ...story, outline: { refused: 'outline.json: x' } } as never;
  try {
    assert.deepEqual([lines().includes('outline.json: x'), all('＋ Add a part').length], [true, 0]);
    assert.doesNotMatch(lines().join(' '), /Add a part/);
  } finally {
    known.story = s;
  }
});

test('a titled part opens with its title in the field, and an untouched Rename keeps it', async () => {
  // Breaks: the field opening blank on a titled part, so an untouched Rename sends '' and deletes the title.
  await press('Edit part 1');
  const now = field('title')!.props.defaultValue;
  posts = [];
  await press('Rename');
  assert.deepEqual(
    [now, posts],
    ['Arrival', [change([{ path: ['parts', 0, 'title'], value: 'Arrival' }])]],
  );
});

test('Add a part appends an empty one; Rename writes the typed title on part 1, Remove deletes part 2', async () => {
  // Breaks: an add that replaces the parts, or a part's edits landing on another part or a beat.
  posts = [];
  await press('＋ Add a part');
  type('title', 'Placeholder one'); // part 1's tray is still open
  await press('Rename');
  await press('Edit part 2');
  await press('Remove');
  assert.deepEqual(posts, [
    change([{ path: ['parts'], value: [...outline.parts, { beats: [] }] }]),
    change([{ path: ['parts', 0, 'title'], value: 'Placeholder one' }]),
    change([{ path: ['parts', 1], delete: true }]),
  ]);
});

test("after Remove, a later part's typed title and beat number do not follow its old id", async () => {
  // Breaks: drafts keyed `part:<i>` kept after a remove shifts every later part down one id,
  // so Rename or Add a beat here on what is now part 2 sends what was typed for the old part 2.
  await press('Edit part 2');
  type('title', 'Typed for old part 2');
  type('Number of the new beat', '7');
  await press('Edit part 1');
  await press('Remove');
  posts = [];
  await press('Edit part 2');
  await press('Rename');
  await press('Add a beat here');
  const sent = JSON.stringify(posts);
  assert.ok(posts.length);
  assert.deepEqual([sent.includes('Typed for old part 2'), sent.includes('"n":7')], [false, false]);
});

test('a refused Remove keeps the part open and its typed title', async () => {
  // Breaks: the tray and drafts cleared before the remove is known to have happened.
  const s = known.story;
  const parts = ['Arrival', null, 'Gone'];
  const three = { ...story, outline: { ...story.outline, parts } } as never;
  known.story = three;
  try {
    await press('Edit part 3');
    type('title', 'Kept');
    await press('Remove'); // outline.json has no part 3
    known.story = three; // the refusal's run fetched /story again
    assert.equal(field('title')?.props.defaultValue, 'Kept');
  } finally {
    known.story = s;
    roomedit.tell(''); // clear the refusal for the tests after
    await settle();
  }
});

// Breaks: a typed title kept apart from the pages' drafts, which a reload brings back (formwrite.ts), lost
// to a refused Rename; the old title written back by a second Rename before /story has the new one; or
// a title kept over the story's once it shows it, its tray open or (as after a reload) not.
test('a typed title is kept with the pages’ drafts until the story shows it', async () => {
  const { drafts } = await import('./build/formwrite.ts');
  const kept = () => [...drafts.values()].includes('The cellar');
  await press('Edit part 2');
  type('title', 'The cellar');
  assert.ok(kept(), 'a reload loses the title');
  answer = [409, 'changed on disk'];
  await press('Rename');
  assert.ok(kept(), 'a refused Rename dropped the title');
  answer = undefined;
  posts = [];
  await press('Rename');
  await press('Rename');
  const write = change([{ path: ['parts', 1, 'title'], value: 'The cellar' }]);
  assert.deepEqual(posts, [write, write]);
  await press('Edit part 2');
  assert.ok(!field('title'), 'its tray is still open');
  const s = known.story;
  known.story = {
    ...story,
    outline: { ...story.outline, parts: ['Arrival', 'The cellar'] },
  } as never;
  try {
    sheet();
    assert.ok(!kept(), 'a title the story shows is still kept');
  } finally {
    known.story = s;
  }
});

// Breaks: a beat's title kept once the story shows it; or a new beat takes the removed beat's number again, and Rename sends the old one's typed title (or a removed part's).
test('a removed beat leaves no typed title', async () => {
  const { drafts } = await import('./build/formwrite.ts');
  const kept = (words: string) => [...drafts.values()].includes(words);
  await press('Edit beat 1');
  type('title', 'Meet Nell');
  sheet();
  assert.ok(!kept('Meet Nell'), 'a title the story shows is still kept');
  type('title', 'Gone beat');
  assert.ok(kept('Gone beat'));
  await press('Remove');
  assert.ok(!kept('Gone beat'));
  await press('Edit beat 1');
  type('title', 'Gone with its part');
  await press('Edit part 1');
  await press('Remove');
  assert.ok(!kept('Gone with its part'));
});

// Breaks: the page losing a thing no beat holds, or what may be done with it; a seed nothing pays off told by its beat's
// number where that has a title.
test('Everything else has the seeds with no payoff and the things no beat holds, each with its acts', async () => {
  const s = known.story;
  const [first] = story.outline.beats;
  const beats = [{ ...first, nodes: first.nodes.slice(0, 2) }];
  known.story = {
    ...story,
    outline: { ...story.outline, beats, unpaid: [{ seed: 'lamp', n: 1 }] },
  } as never;
  try {
    await press('Everything else');
    const drawn = lines();
    assert.ok(
      drawn.includes('“lamp”, planted in Meet Nell, is never paid off.'),
      drawn.join(' | '),
    );
    assert.ok(drawn.includes('Not in the story yet · 2'), drawn.join(' | '));
    await press('Nell, the baker');
    await press('Edit', 0, actsOf(R('npc', 'nell')));
    assert.equal(top(), 'npc:nell');
  } finally {
    known.story = s;
  }
});

test('before /story arrives a page restored says Nothing here, the Story that it is loading, and either why a write was refused', async () => {
  const s = known.story;
  known.story = undefined;
  try {
    assert.deepEqual(shown('story', ''), ['Loading…']);
    roomedit.tell('refused: x');
    await settle();
    known.story = undefined; // the refusal's run fetched /story again
    assert.deepEqual(shown('story', ''), ['refused: x', 'Loading…']);
    for (const head of ['trace', 'consequences', 'knowledge', 'pacing'])
      assert.deepEqual(shown(head, '1').slice(-1), ['Nothing here.'], head);
  } finally {
    known.story = s;
  }
});

// The notebook's Find, Recent and Worlds (author/build/find.tsx, recent.tsx, worlds.tsx; slice 6.3b):
// which press asks which route over the builder's api, and what the answer shows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { story } = await import('./build/room.tsx');
const { known } = await import('./build/room.tsx');
const { stack } = await import('./build/sheet.tsx');
const { ink } = await import('./build/build.ts');
const { findRows, referredBy } = await import('./build/find.tsx');
const { recentRows } = await import('./build/recent.tsx');
const roomedit = await import('./build/roomedit.tsx');
const { drafts } = await import('./build/formwrite.ts');
const { worldRows } = await import('./build/worlds.tsx');

const settle = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const removed: string[] = [];
let reloads = 0;
Object.assign(globalThis, {
  localStorage: {
    getItem: () => null,
    setItem: () => {},
    removeItem: (k: string) => removed.push(k),
  },
  location: { reload: () => void reloads++ },
});

/** A builder api answering `routes` (GET by path, POST by path); `posts` as sent, `opens` as opened
 * (a child pushed) or jumped to (the top sheet replaced, `swap <id>`). */
async function opened(routes: Record<string, (sent?: any) => [number, unknown]>) {
  const posts: [string, any][] = [];
  const opens: string[] = [];
  const api = async (path: string, sent?: object): Promise<[number, any]> => {
    if (sent) posts.push([path, sent]);
    if (path === '/story') return [200, { map: [], graph: { nodes: [] }, files: {} }];
    return routes[path]?.(sent) ?? [404, null];
  };
  story(
    api,
    () => {},
    () => {},
    (id) => opens.push(id),
  );
  stack.swap = (id) => opens.push(`swap ${id}`);
  await settle();
  const press = async (rows: () => unknown[], label: string, ms = 0) => {
    nodes(rows())
      .find((n) => n.props?.accessibilityRole === 'button' && words(n) === label)!
      .props.onPress();
    await settle(ms);
  };
  return { posts, opens, press };
}

// Breaks: the refusal naming the entry's first file (rooms/hall.json) rather than the one the 409
// says changed, or the put-back sending no id or another entry's.
test('a put-back of a changed file shows `<name> changed since; not undone.`', async () => {
  const s = await opened({
    '/journal': () => [
      200,
      [
        {
          id: 7,
          at: 0,
          what: 'change rooms/hall.json',
          by: 'editor',
          files: ['rooms/hall.json', 'rooms/loft.json'],
        },
      ],
    ],
    '/undo': () => [409, { file: 'rooms/loft.json', bytes: '{}', sha256: 'S' }],
  });
  recentRows();
  await settle();
  await s.press(recentRows, 'Undo');
  assert.deepEqual(s.posts, [['/undo', { id: 7 }]]);
  const said = nodes(recentRows()).map(words);
  assert.ok(said.includes('loft changed since; not undone.'), said.join('|'));
});

// Breaks: Find asking for other words than typed, dropping a referrer, or a referrer not opening its
// definition's sheet (a .loka one through POST /open at its key), or opening it as a child pushed
// over the top sheet rather than a jump in its place (loka-hcnlh.159: Back would return to Find).
test('Find `cellar` lists the two referrers; each opens its sheet', async () => {
  const s = await opened({
    '/find?q=cellar': () => [
      200,
      {
        hits: [{ at: 'rooms/cellar.json:1', text: '"key": "cellar"' }],
        total: 1,
        refs: [
          { kind: 'room', by: 'hall', at: 'rooms/hall.json:4' },
          { kind: 'npc', by: 'rat', at: 'areas/cellar/rat.loka:2' },
        ],
      },
    ],
  });
  const field = nodes(findRows()).find((n) => n.props?.accessibilityLabel === 'key or words')!;
  field.props.onChangeText('cellar');
  await s.press(findRows, 'Find');
  await s.press(findRows, 'hall (room)');
  await s.press(findRows, 'rat (npc)');
  assert.ok(nodes(findRows()).map(words).includes('Lines: 1'));
  assert.deepEqual(s.opens, ['swap def:rooms/hall.json']);
  assert.deepEqual(s.posts, [['/open', { file: 'areas/cellar/rat.loka', key: 'rat' }]]);
});

// Breaks: a world press posting the current world's key or none, or the Book reloading before
// /world names the picked world, or keeping the world left's place, or a refused GET never asked again,
// or the keys cleared before the POST, or a switch polling with no line or swallowing a press, or a
// sampler among the real worlds or their copies, or the Samples fold open unasked or not toggling
// on a press (worlds.test.ts: open).
test('switching worlds posts the picked key, then reloads once /world names it', async () => {
  let current = 'farm';
  let gets = 0;
  const s = await opened({
    '/world': (sent) =>
      sent
        ? s.posts.length === 1
          ? [409, 'busy']
          : ((current = sent.name), [200, { ok: true }])
        : gets++ === 0
          ? [503, null] // a refusal is asked again on the next draw
          : [
              200,
              {
                current,
                worlds: [
                  { name: 'farm', title: 'Farm' },
                  { name: 'mill', title: 'Mill' },
                  { name: 'cellar_sampler', title: 'Cellar' },
                ],
              },
            ],
  });
  drafts.set('npcs/rat.json:name', 'Ratty'); // Breaks: a switch losing what was typed (formkeep.test.ts)
  worldRows();
  await settle();
  worldRows();
  await settle();
  const marked = nodes(worldRows()).filter((n) => n.props?.accessibilityState?.selected);
  assert.deepEqual(marked.map(words), ['Farm']);
  const buttons = () =>
    nodes(worldRows())
      .filter((n) => n.props?.accessibilityRole === 'button')
      .map(words);
  const copies = ['New blank world', 'New copy of Farm', 'New copy of Mill'];
  assert.deepEqual(buttons(), ['Farm', 'Mill', 'Samples', ...copies]); // the sampler under the fold, closed
  await s.press(worldRows, 'Samples');
  assert.deepEqual(buttons(), [
    'Farm',
    'Mill',
    'Samples',
    'Cellar',
    ...copies,
    'New copy of Cellar',
  ]);
  await s.press(worldRows, 'Samples');
  assert.deepEqual(buttons(), ['Farm', 'Mill', 'Samples', ...copies]);
  await s.press(worldRows, 'Mill');
  assert.ok(nodes(worldRows()).map(words).includes('busy'));
  assert.equal(reloads, 0);
  assert.deepEqual(removed, []); // the world left's keys go only right before the reload
  await s.press(worldRows, 'Mill');
  assert.ok(nodes(worldRows()).map(words).includes('Opening mill…'));
  await s.press(worldRows, 'Mill'); // a press while it polls is told to wait, not sent
  assert.ok(
    nodes(worldRows()).map(words).includes('One world at a time: wait for this one to open'),
  );
  for (let i = 0; i < 50 && !reloads; i++) await settle(100); // go polls every 300 ms
  assert.deepEqual(s.posts, [
    ['/world', { name: 'mill' }],
    ['/world', { name: 'mill' }],
  ]);
  assert.equal(reloads, 1);
  assert.ok(removed.includes('loka-place'));
  assert.equal(drafts.size, 1);
  drafts.clear();
});

// Breaks: a put-back that worked still showing a refusal, the outside writer read as you, a Find
// refusal shown as nothing, or a sheet's referrers not asked, not listed, or kept past a new /story.
test("the edges: a clean put-back, an outside entry, a refused Find, a sheet's referrers", async () => {
  const s = await opened({
    '/journal': () => [
      200,
      [
        { id: 9, at: 0, what: 'outside', by: 'outside', files: ['rooms/hall.json'] },
        { id: 8, at: 0, what: 'change rooms/hall.json', by: 'editor', files: ['rooms/hall.json'] },
      ],
    ],
    '/undo': () => [200, { file: 'rooms/hall.json' }],
    '/find?q=nope': () => [500, null],
    '/users?file=rooms%2Fhall.json': () => [200, [{ kind: 'room', by: 'loft' }]],
  });
  recentRows();
  await settle();
  roomedit.compiled();
  // Breaks: a slow server's write showing nothing until it answers, so the author presses again.
  const slow = roomedit.io.post('undo', {});
  assert.ok(roomedit.working(), 'from the press');
  await slow;
  roomedit.compiled();
  assert.ok(!roomedit.working());
  await s.press(recentRows, 'Undo');
  assert.ok(roomedit.working(), "Recent's Undo dims under Building…, as any Build write (#864 S2)");
  const said = nodes(recentRows()).map(words);
  assert.ok(!said.some((w) => w.includes('not undone')), said.join('|'));
  const first = nodes(recentRows()).find((n) => n.type === 'Text' && words(n).includes(' · '))!;
  assert.match(words(first), / · hall: changed outside$/); // entry 9, the outside one
  assert.equal(first.props.style.color, ink('warning'));

  nodes(findRows())
    .find((n) => n.props?.accessibilityLabel === 'key or words')!
    .props.onChangeText('nope');
  await s.press(findRows, 'Find');
  assert.ok(nodes(findRows()).map(words).includes('Find failed: 500'));

  const foot = () => referredBy('rooms/hall.json');
  await s.press(foot, 'Referred to by');
  assert.ok(nodes(foot()).map(words).includes('loft (room)'));
  known.files = {}; // a new /story: asked again
  assert.ok(nodes(foot()).map(words).includes('Referred to by'));
});

// Breaks (audit F2.5): the notebook keeping a Checks tab beside the strip's Checks, two doors to one list.
test('the notebook has no Checks tab: Contents, Story, World, Recent, Tools', async () => {
  const { sheets } = await import('./build/sheet.tsx');
  await import('./build/contents.tsx');
  await opened({});
  const tabs = nodes(sheets.contents.body(''))
    .find((n) => n.key === 'tabs')
    .props.children.map(words);
  assert.deepEqual(tabs, ['Contents', 'Story', 'World', 'Recent', 'Tools']);
});

// Breaks: the cutscene row listing no files (filesOf matching the kind name, not its `scenes/` directory).
test('the Contents tab lists a cutscene file under New cutscene', async () => {
  const { sheets } = await import('./build/sheet.tsx');
  await import('./build/contents.tsx');
  const { opens, press } = await opened({});
  await press(() => sheets.contents.body(''), 'Contents');
  known.files = { 's:scene/x': 'scenes/x.json', 's:room/y': 'rooms/y.json' };
  await press(() => sheets.contents.body(''), 'x');
  assert.deepEqual(opens, ['def:scenes/x.json']);
});

// Breaks: a Recent row naming only its file, so a delete reads as an edit of it (F15), a move as
// an edit, or a row delete as the whole file deleted; or naming the file, not the thing in it, or
// not the fields a change touched (F11.3, loka-hcnlh.131).
test('Recent says what each change did to what: new, edit, delete, move, undo', async () => {
  const at = (id: number, what: string) => ({ id, at: 0, what, by: 'editor', files: ['r.json'] });
  const ws = [
    'new reactions r',
    'set r.json:2',
    'delete r.json',
    'move r.json to x',
    'delete r k',
    'undo delete r.json',
    'change r.json name exits',
  ];
  await opened({ '/journal': () => [200, ws.map((w, i) => at(i, w))] });
  known.files = { 'p@1:room/r': 'r.json' }; // a new /story: Recent asks /journal again
  known.story = { names: { 'p@1:room/r': 'Hall' } } as typeof known.story;
  recentRows();
  await settle();
  const said = nodes(recentRows())
    .filter((n) => n.type === 'Text')
    .map(words)
    .filter((w) => w.includes(' · '));
  assert.deepEqual(
    said.map((w) => w.split(' · ')[1]),
    [
      'Hall: new',
      'Hall: changed',
      'Hall: deleted',
      'Hall: moved',
      'k: deleted',
      'Hall: undone',
      'Hall: name, exits changed',
    ],
  );
  known.story = undefined;
});

// Breaks: Contents New making a fact or cutscene silently, with no sheet opened, or opening a
// cutscene's quest or its `.cut` rather than its scene JSON (F14; the sheet edits JSON).
test("Contents New opens the new thing's file: facts.json, a cutscene's scene", async () => {
  const { sheets } = await import('./build/sheet.tsx');
  await import('./build/contents.tsx');
  const wrote: Record<string, string[]> = {
    facts: ['facts.json'],
    cutscene: ['quests/cutscene_1_quest.json', 'scenes/cutscene_1.cut', 'scenes/cutscene_1.json'],
  };
  const { opens, posts, press } = await opened({
    '/templates': () => [200, []],
    '/new': (sent) => [
      200,
      { id: 1, files: wrote[sent.kind].map((f) => f.replace('cutscene_1', sent.name)) },
    ],
  });
  known.here = () => 'hall'; // the Book's room
  await press(() => sheets.contents.body(''), 'Contents');
  // no file of any kind yet: every kind is folded, and More kinds opens exactly that many
  const buttons = () =>
    nodes(sheets.contents.body(''))
      .filter((n) => n.props?.accessibilityRole === 'button')
      .map(words);
  const more = buttons().find((w) => /^More kinds \(\d+\)$/.test(w))!;
  assert.equal(buttons().filter((w) => w.startsWith('New ')).length, 0);
  await press(() => sheets.contents.body(''), more);
  const n = Number(more.match(/\d+/)![0]);
  assert.ok(n > 1);
  assert.equal(buttons().filter((w) => w.startsWith('New ')).length, n);
  await press(() => sheets.contents.body(''), 'New facts', 5);
  await press(() => sheets.contents.body(''), 'New cutscene', 5); // hall is no room of this world
  known.rooms = [{ key: 'hall' }] as typeof known.rooms;
  await press(() => sheets.contents.body(''), 'New cutscene', 5);
  assert.deepEqual(opens.slice(0, 2), ['def:facts.json', 'def:scenes/cutscene_1.json']);
  assert.match(opens[2], /^def:scenes\/cutscene_\d+\.json$/);
  // Breaks (loka-hcnlh.136): a cutscene not made in the room the player stands in, another kind
  // sending it, or a room this world does not define sent (the starter refuses it)
  const from = posts.filter(([path]) => path === '/new').map(([, b]) => [b.kind, b.from]);
  assert.deepEqual(from, [
    ['facts', undefined],
    ['cutscene', undefined],
    ['cutscene', 'hall'],
  ]);
});

// Breaks: a definition sheet with no source footer.
test("a definition sheet's foot names its file", async () => {
  const { sheets } = await import('./build/sheet.tsx');
  await import('./build/generic.tsx');
  assert.equal(sheets.def.file?.('rooms/hall.json'), 'rooms/hall.json');
});

// Breaks: a long kind's files all listed (audit 2026-12-22: 58 rooms, 10,000 px on a phone), a short one's hidden, or
// the long one not opening, or not shutting again.
test('a kind with more than eight files is shut under its count', async () => {
  const { sheets } = await import('./build/sheet.tsx');
  await import('./build/contents.tsx');
  const { opened: formOpen } = await import('./build/formwrite.ts');
  const { press } = await opened({});
  known.files = Object.fromEntries(
    [...'abcdefghi'].map((k) => [`s:reaction/${k}`, `reactions/${k}.json`]),
  );
  const draw = () => sheets.contents.body('');
  const listed = () =>
    nodes(draw()).filter((n) => n.props?.onPress && String(n.key).startsWith('reactions/')).length;
  await press(draw, 'Contents');
  assert.equal(listed(), 0);
  await press(draw, 'All 9 reactions');
  assert.equal(listed(), 9);
  assert.ok(
    formOpen.has('long reactions'),
    'kept over the reload an edit brings, as the folds are',
  );
  await press(draw, 'All 9 reactions');
  assert.equal(listed(), 0);
  delete known.files['s:reaction/i'];
  assert.equal(listed(), 8);
});

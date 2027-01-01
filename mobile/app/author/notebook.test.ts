// Project's Recent changes and Worlds, and a sheet's referrers (author/build/find.tsx, recent.tsx, worlds.tsx; slice 6.3b):
// which press asks which route over the builder's api, and what the answer shows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { story } = await import('./build/room.tsx');
const { known } = await import('./build/known.ts');
const { stack } = await import('./build/sheet.tsx');
const { ink } = await import('./build/build.ts');
const { referredBy } = await import('./build/find.tsx');
const { recentRows } = await import('./build/recent.tsx');
const roomedit = await import('./build/roomedit.tsx');
const { drafts } = await import('./build/formwrite.ts');
const { askWorld, newWorld, worldRows } = await import('./build/worlds.tsx');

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

/** A button's name: in a sentence its words hold the stop after them too. */
const named = (n: any) => n.props.accessibilityLabel ?? words(n);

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
      .find((n) => n.props?.accessibilityRole === 'button' && named(n) === label)!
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
  const said = nodes(roomedit.refusal()).map(words);
  assert.ok(said.includes('loft changed since; not undone.'), said.join('|'));
  // Breaks (final review F24): said only at the top of a panel whose foot this is
  assert.ok(nodes(recentRows()).map(words).includes('loft changed since; not undone.'));
});

// Breaks: a world press posting the current world's key or none, or the Book reloading before
// /world names the picked world, or keeping the world left's place, or a refused GET never asked again,
// or the keys cleared before the POST, or a switch polling with no line or swallowing a press, or a
// sampler among the real worlds, or a card open unasked or not shutting on a press.
test('switching worlds posts the picked key, then reloads once /world names it', async () => {
  let current = 'farm';
  let gets = 0;
  const s = await opened({
    '/world': (sent) =>
      sent
        ? sent.new || s.posts.length === 1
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
  const buttons = () =>
    nodes(worldRows())
      .filter((n) => n.props?.accessibilityRole === 'button')
      .map(named);
  const start = ['a blank world', 'a copy of this one', 'a copy of another'];
  const shut = ['Mill', 'a sample', ...start, 'New world'];
  assert.deepEqual(buttons(), shut); // the world this is, not pressed; the sampler in its card, closed
  await s.press(worldRows, 'a sample');
  assert.deepEqual(buttons(), [...shut.slice(0, -1), 'Cellar', 'New world']);
  await s.press(worldRows, 'a copy of another'); // one card at a time
  assert.deepEqual(buttons(), [...shut.slice(0, -1), 'Mill', 'Cellar', 'New world']);
  await s.press(worldRows, 'a copy of another');
  assert.deepEqual(buttons(), shut);
  askWorld(); // Project's own field stands too, asked for before this page's
  // Breaks: a new world asking for a folder's name, or taking one that stands (F38); one with no name sent, or silent.
  await s.press(worldRows, 'New world');
  assert.ok(nodes(worldRows()).map(words).includes('Type the new world’s name first.'));
  assert.deepEqual(s.posts, []);
  const box = (rows: unknown[]) => nodes(rows).find((n) => n.props?.onChangeText)!.props;
  // Break: the cursor taken by the other of the two name fields (#981's re-check, R3)
  let taken = '';
  const place = (n: any, at: string) => (n.ref ?? n.props.ref)({ focus: () => (taken += at) });
  const field = (rows: unknown[]) => nodes(rows).find((n) => n.props?.onChangeText)!;
  place(field(newWorld()), 'project');
  place(field(worldRows()), 'worlds');
  assert.equal(taken, 'worlds');
  box(newWorld()).onChangeText('Elsewhere'); // Project's own, not this page's
  box(worldRows()).onChangeText('Mill');
  await s.press(worldRows, 'New world');
  assert.deepEqual(s.posts.splice(0), [['/world', { name: 'mill_2', new: true, title: 'Mill' }]]);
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
  const off: string[] = []; // Break: the browser asks "Leave this page?" as a world opens (loka-skkwo)
  Object.assign(globalThis, { removeEventListener: (of: string) => off.push(of) });
  for (let i = 0; i < 50 && !reloads; i++) await settle(100); // go polls every 300 ms
  assert.deepEqual(s.posts, [
    ['/world', { name: 'mill' }],
    ['/world', { name: 'mill' }],
  ]);
  assert.equal(reloads, 1);
  assert.deepEqual(off, ['beforeunload']);
  assert.ok(removed.includes('loka-place'));
  assert.equal(drafts.get('npcs/rat.json:name'), 'Ratty');
  drafts.clear();
});

// Breaks: a put-back that worked still showing a refusal, the outside writer read as you, or a sheet's referrers
// not asked, not listed, not opening theirs, or kept past a new /story.
test("the edges: a clean put-back, an outside entry, a sheet's referrers", async () => {
  const s = await opened({
    '/journal': () => [
      200,
      [
        { id: 9, at: 0, what: 'outside', by: 'outside', files: ['rooms/hall.json'] },
        { id: 8, at: 0, what: 'change rooms/hall.json', by: 'editor', files: ['rooms/hall.json'] },
      ],
    ],
    '/undo': () => [200, { file: 'rooms/hall.json' }],
    '/users?file=rooms%2Fhall.json': () => [
      200,
      [
        { kind: 'room', by: 'loft' },
        { kind: 'npc', by: 'cat', at: 'npcs/cat.json:4' },
        { kind: 'npc', by: 'rat', at: 'areas/cellar/rat.loka:2' },
      ],
    ],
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
  const said = nodes(roomedit.refusal()).map(words);
  assert.ok(!said.some((w) => w.includes('not undone')), said.join('|'));
  const first = nodes(recentRows()).find((n) => n.type === 'Text' && words(n).includes(' · '))!;
  assert.match(words(first), / · hall: changed outside$/); // entry 9, the outside one
  assert.equal(first.props.style.color, ink('warning'));

  const foot = () => referredBy('rooms/hall.json');
  await s.press(foot, 'Referred to by');
  assert.ok(nodes(foot()).map(words).includes('loft (room)'));
  await s.press(foot, 'cat (person)'); // a jump in the sheet's place (loka-hcnlh.159)
  await s.press(foot, 'rat (person)');
  assert.deepEqual(s.opens, ['swap def:npcs/cat.json']);
  assert.deepEqual(s.posts.at(-1), ['/open', { file: 'areas/cellar/rat.loka', key: 'rat' }]);
  known.files = {}; // a new /story: asked again
  assert.ok(nodes(foot()).map(words).includes('Referred to by'));
});

// Breaks: a Recent row naming only its file, so a delete reads as an edit of it (F15), a move as
// an edit, or a row delete as the whole file deleted; or naming the file, not the thing in it, or
// not the fields a change touched (F11.3, loka-hcnlh.131), in the words its page has for them.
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
  await import('./build/captions.ts'); // the captions her page uses
  const fields = { ...at(9, 'change npcs/n.json hp short_desc'), files: ['npcs/n.json'] };
  const scene = { ...at(10, 'change scenes/s.json control'), files: ['scenes/s.json'] };
  await opened({ '/journal': () => [200, [...ws.map((w, i) => at(i, w)), fields, scene]] });
  known.files = { 'p@1:room/r': 'r.json', 'p@1:npc/n': 'npcs/n.json', 'p@1:cutscene/s': 'scenes/s.json' }; // prettier-ignore
  // a new /story: Recent asks /journal again
  known.story = {
    names: { 'p@1:room/r': 'Hall', 'p@1:npc/n': 'Nell', 'p@1:cutscene/s': 'The storm' },
  } as typeof known.story;
  known.nodes = [{ ref: 'p@1:npc/n', kind: 'npc' }, { ref: 'p@1:cutscene/s', kind: 'cutscene' }] as typeof known.nodes; // prettier-ignore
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
      'Nell: hit points, short desc changed', // as her page calls them
      'The storm: kind of cutscene changed',
    ],
  );
  [known.story, known.nodes] = [undefined, []];
});

// Breaks: New making a fact or cutscene silently, with no sheet opened, or opening a
// cutscene's quest or its `.cut` rather than its scene JSON (F14; the sheet edits JSON).
test("New opens the new thing: the fact's own line in Facts, a cutscene's scene", async () => {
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
  const body = () => sheets.contents.body('');
  const add = () => press(body, '＋ Add something');
  await add();
  await press(body, 'New fact', 5);
  await add(); // made, so the page shows what the world has again
  await press(body, 'New cutscene', 5); // hall is no room of this world
  await add();
  known.rooms = [{ key: 'hall', ref: 'c@1:room/hall', title: 'Hall' }] as typeof known.rooms;
  await press(body, 'New cutscene', 5);
  assert.deepEqual(opens.slice(0, 2), ['facts:fact_1', 'def:scenes/cutscene_1.json']);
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

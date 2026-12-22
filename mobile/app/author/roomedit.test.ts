// size: allow 723, one mocked /story and /write harness serves the Room, Person and Item sheets' edits
// The Room sheet's edits (author/build/roomedit.tsx; design §7, slice 2.1): which press sends which
// write-route calls over the builder's api. The gestures' own rules are mapedit's
// (kernel/ts/test/author_mapedit.test.ts) and drop's (author_drop.test.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ink } from './build/build.ts';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { known, story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
const { foot, onSaved } = await import('./build/roomedit.tsx');
const { focusing, id } = await import('./build/formwrite.ts');
const { thingPen } = await import('./build/thing.tsx');
await import('./build/contents.tsx');
const { storySheet } = await import('./build/story.tsx');

const room = (key: string, exits: { dir: string; to: string }[], area: string | null = 'yard') => ({
  ref: key,
  key,
  file: `rooms/${key}.json`,
  area,
  title: key,
  exits,
});
const hall = room('hall', [{ dir: 'north', to: 'loft' }]);
const loft = room('loft', [{ dir: 'south', to: 'hall' }]);
let finds = 0; // GET /find?q=hen asks
const doc = {
  'rooms/hall.json': { exits: { north: { to: 'loft' } } },
  'rooms/loft.json': { exits: { south: { to: 'hall' } } },
  'npcs/hen.json': { room: 'hall' },
  'npcs/npc_1.json': {},
  'areas/yard/npcs/goat.json': {},
  'items/cup.json': { location: { in: 'room', room: 'hall' } },
  'areas/a/items/jar.json': { location: { in: 'item', item: 'cup' } },
};
const settle = () => new Promise((r) => setTimeout(r));

/** A builder api: /story's map, each file's source, `answer` for the posts; `posts` as sent. */
async function opened(
  answer: (path: string, sent: any) => [number, unknown] = made,
  down = { on: false }, // the author server: every read a 502
) {
  const posts: [string, any][] = [];
  const api = async (path: string, sent?: object): Promise<[number, any]> => {
    if (sent) return (posts.push([path, sent]), answer(path, sent));
    if (path === '/story')
      return [
        200,
        {
          map: [hall, loft],
          graph: {
            nodes: [
              { kind: 'room', ref: 'rooms/room_1' },
              { kind: 'room', ref: 's:room/loft' },
              { kind: 'npc', ref: 's:npc/cat' }, // no file: a sheet must find hen's own node
              { kind: 'npc', ref: 's:npc/hen' },
              { kind: 'item', ref: 's:item/cup' },
              { kind: 'npc', ref: 's:npc/goat' },
              { kind: 'item', ref: 's:item/jar' },
            ],
            edges: [{ from: 's:npc/goat', to: 'hall', path: '.room' }], // goat stands in hall
          },
          files: {
            's:room/hall': 'rooms/hall.json',
            's:npc/hen': 'npcs/hen.json',
            's:item/cup': 'items/cup.json',
            's:npc/goat': 'areas/yard/npcs/goat.json',
            's:item/jar': 'areas/a/items/jar.json',
            's:dialogue/hen': 'dialogues/hen.scene',
          },
        },
      ];
    if (path === `/users?file=${encodeURIComponent('npcs/hen.json')}` && ++finds)
      // the server's delete gate: one extends, one ref left outside the set
      return [200, [{ kind: 'extends' }, { kind: 'npc' }]];
    if (path === `/users?file=${encodeURIComponent('items/cup.json')}`)
      return [500, [{ kind: 'npc' }]]; // a failed gate: its body is no count
    if (path === `/users?file=${encodeURIComponent('areas/yard/npcs/goat.json')}`) return [200, []];
    if (path === '/templates')
      return [
        200,
        [
          { dir: 'npcs', key: 'goose' },
          { dir: 'items', key: 'item_1' }, // an item template's key: a new item is item_2
        ],
      ];
    if (down.on) return [502, null];
    const file = decodeURIComponent(path.split('file=')[1]) as keyof typeof doc;
    return doc[file] ? [200, { bytes: JSON.stringify(doc[file]), sha256: 'S' }] : [404, null];
  };
  const closed: string[] = [];
  const opens: string[] = [];
  story(
    api,
    () => {},
    (id) => closed.push(id),
    (id) => opens.push(id),
  );
  await settle();
  for (const file of Object.keys(doc)) known.first(file); // read, as each sheet's rows wait for it
  await settle();
  let sheet = () => sheets.room.body('hall');
  const shown = () => nodes(sheet());
  const on = (next: () => unknown) => void (sheet = next as typeof sheet);
  const press = async (label: string) => {
    shown()
      .find((n) => n.props?.accessibilityRole === 'button' && words(n) === label)!
      .props.onPress();
    await settle();
  };
  return { posts, shown, press, closed, opens, on };
}

// Breaks: a `＋` on a side that has an exit, a new room taking a key the graph holds or outside this
// room's area, a second press while one runs sending a second room, its file said as a refusal with
// no Undo chip, its sheet not opened over the Room sheet on its name (F3.4), or One-way and Delete swapped.
test('＋ grows a new room on a free side only; One-way and Delete reach their own legs', async () => {
  const chips: number[][] = [];
  onSaved((ids) => chips.push(ids));
  const s = await opened();
  const plus = s
    .shown()
    .filter((n) => n.props?.accessibilityRole === 'button' && words(n).startsWith('＋'));
  assert.deepEqual(plus.map(words), ['＋ south', '＋ east', '＋ west', '＋ up', '＋ down']);
  void s.press('＋ east');
  await s.press('＋ east');
  const from = { room: 'hall', direction: 'east' };
  assert.deepEqual(s.posts, [['/new', { kind: 'rooms', name: 'room_2', from, area: 'yard' }]]);
  assert.ok(!s.shown().some((n) => n.props?.accessibilityRole === 'alert'), 'no refusal shown');
  assert.equal(chips.length, 1, 'the Undo chip');
  assert.deepEqual(s.opens, ['def:rooms/room_2.json'], 'its sheet, on top');
  assert.deepEqual(s.closed, [], 'the Room sheet stays under it, for Back');
  const name = focusing(id({ file: 'rooms/room_2.json' } as never, ['name']), () => {});
  assert.ok(name.autoFocus, 'on its name');
  name.onBlur();
  const changed = () => s.posts.splice(0).map(([path, sent]) => `${path} ${sent.file}`);
  changed();
  await s.press('One-way');
  assert.deepEqual(changed(), ['/change rooms/loft.json']);
  await s.press('Remove');
  assert.deepEqual(changed(), ['/change rooms/hall.json', '/change rooms/loft.json']);
});

// Breaks: a gesture of several writes sent with no Hold, or released before its last: in a small world
// the first write's compile reloads the page and cuts the rest (a lock on one side of its door).
test('a gesture holds compiles from before its first write until after its last', async () => {
  const asks = { set: [{ file: 'rooms/loft.json', sha256: 'L' }] };
  const s = await opened((path, b) => (path === '/delete' ? [409, asks] : made(path, b)));
  const asked: string[] = [];
  const [on, off] = [true, false].map((o) => `/__author/hold {"on":${o}}`);
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: string, sent: { body: string }) => {
    asked.push(`${url} ${sent.body} after ${s.posts.length} writes`);
    return new Response('{}');
  }) as typeof fetch;
  try {
    await s.press('One-way');
    await settle();
    await s.press('Delete hall'); // asks: compiles go on while the author thinks
    await settle();
    assert.deepEqual(asked.splice(2), [`${on} after 1 writes`, `${off} after 2 writes`]);
    await s.press('Cancel');
    await settle();
    assert.deepEqual(asked.splice(2), [`${on} after 2 writes`, `${off} after 2 writes`]);
  } finally {
    globalThis.fetch = real;
  }
  assert.deepEqual(asked, [`${on} after 0 writes`, `${off} after 1 writes`]);
});

// Breaks: Door or Lock naming the barrier on one face only, Lock leaving the barrier closed, or either
// offered on an exit with no way back (mapedit `barrier` refuses it).
test('Door and Lock name a new barrier on both faces; Lock starts it locked; one-way greys both', async () => {
  const made = (path: string, b: any): [number, unknown] =>
    path === '/new' ? [200, { files: [`areas/yard/${b.kind}/${b.name}.json`] }] : [200, { id: 1 }];
  const s = await opened(made);
  const sent = () => s.posts.splice(0).map(([path, b]) => [path, b.file ?? b.name, b.ops]);
  await s.press('Door');
  const faces = [
    ['/change', 'rooms/hall.json', [{ path: ['exits', 'north', 'barrier'], value: 'barrier_1' }]],
    ['/change', 'rooms/loft.json', [{ path: ['exits', 'south', 'barrier'], value: 'barrier_1' }]],
  ];
  assert.deepEqual(sent(), [['/new', 'barrier_1', undefined], ...faces]);
  // the new barrier's and its key's sources
  Object.assign(doc, {
    'areas/yard/barriers/barrier_2.json': {},
    'areas/yard/items/barrier_2_key.json': {},
  });
  await s.press('Lock');
  const locked = [
    { path: ['initial'], value: 'locked' },
    { path: ['key_item'], value: 'barrier_2_key' },
  ];
  const keyed = [{ path: ['location'], value: { in: 'room', room: 'hall' } }]; // on this side
  const two = (o: unknown) => (o as object[]).map((x) => ({ ...x, value: 'barrier_2' }));
  assert.deepEqual(sent(), [
    ['/new', 'barrier_2', undefined],
    ['/new', 'barrier_2_key', undefined],
    ['/change', 'areas/yard/items/barrier_2_key.json', keyed],
    ['/change', 'areas/yard/barriers/barrier_2.json', locked],
    ...faces.map(([p, f, o]) => [p, f, two(o)]),
  ]);
  const door = () =>
    s.shown().find((n) => n.props?.accessibilityRole === 'button' && words(n).startsWith('Door'));
  for (const [r, to] of [
    [hall, 'nowhere'],
    [loft, 'cellar'],
  ] as const) {
    r.exits[0].to = to; // no way back: no room there, or its south leads elsewhere
    try {
      assert.equal(door().props.accessibilityState?.disabled, true, to);
      const why = nodes(door()).at(-1).props.children; // the reason, under Door only
      assert.equal(
        s.shown().filter((n) => n.type === 'Text' && n.props.children === why).length,
        1,
        to,
      );
    } finally {
      r.exits[0].to = r === hall ? 'loft' : 'hall';
    }
  }
});

// Breaks: the header dropping dark, counting a variant that is absent or miscounting one, a dark word that opens no Fields,
// or its plain words and dots padded inside the row's own padding (an indent, uneven gaps) or not dim.
test('the header reads dark · 1 exit for a dark one-exit room; dark opens its Fields', async () => {
  const was = doc['rooms/hall.json'];
  (doc as Record<string, object>)['rooms/hall.json'] = { ...was, dark: true };
  try {
    const s = await opened();
    s.shown(); // the first draw reads the source
    await settle();
    const head = s.shown().find((n) => n.key === 'summary');
    assert.equal(words(head), 'dark · 1 exit');
    const plain = nodes(head).filter(
      (n) => n.type === 'Text' && typeof n.props.children === 'string',
    );
    assert.deepEqual(
      plain
        .filter((n) => n.props.style.color === ink('dim'))
        .map((n) => [n.props.children, n.props.style.paddingHorizontal]),
      [
        [' · ', 0],
        ['1 exit', 0],
      ],
    );
    await s.press('dark');
    await s.press('Fields');
    assert.deepEqual(s.opens, ['def:rooms/hall.json', 'def:rooms/hall.json']);
    (doc as Record<string, object>)['rooms/hall.json'] = { ...was, dark: true, variants: [{}] };
    const v = await opened();
    v.shown();
    await settle();
    assert.equal(words(v.shown().find((n) => n.key === 'summary')), 'dark · 1 variant · 1 exit');
  } finally {
    doc['rooms/hall.json'] = was;
  }
});

// Breaks: a placed room offering `＋` toward a cell another placed room holds (the server would set
// the new room elsewhere on the level, not that way).
test('a placed room offers no ＋ toward a held cell', async () => {
  Object.assign(hall, { at: { x: 0, y: 0, z: 0 } });
  Object.assign(loft, { at: { x: 1, y: 0, z: 0 } }); // east of hall
  const s = await opened();
  const plus = s
    .shown()
    .filter((n) => n.props?.accessibilityRole === 'button' && words(n).startsWith('＋'));
  delete (hall as { at?: unknown }).at;
  delete (loft as { at?: unknown }).at;
  assert.deepEqual(plus.map(words), ['＋ south', '＋ west', '＋ up', '＋ down']);
});

// Breaks: Move sending the root when the field is left as shown, the typed area ignored, or a
// redrawn field showing the room's area while Move sends the old draft.
test('Move to area sends the area as shown, or the typed one; an empty field is the root', async () => {
  const s = await opened();
  await s.press('Move to area');
  const field = () => s.shown().find((n) => n.props?.accessibilityLabel === 'Area');
  field().props.onChangeText(' cellar ');
  assert.equal(field().props.defaultValue, ' cellar '); // the sheet drawn again shows what Move sends
  await s.press('Move to area');
  field().props.onChangeText('');
  await s.press('Move to area');
  assert.deepEqual(
    s.posts.map(([, sent]) => sent.area),
    ['yard', 'cellar', null],
  );
});

// Breaks: Join writing one face
// only or the wrong way back, needing layout cells or one level (map.ts toward), offering a taken
// side, or writing an exit to a room that is not there.
test('Join writes the exit and its way back, up to down, with no layout; an unknown room refuses', async () => {
  const s = await opened();
  const joins = s
    .shown()
    .filter((n) => n.props?.accessibilityRole === 'button' && words(n).startsWith('Join'));
  assert.deepEqual(joins.map(words), [
    'Join south',
    'Join east',
    'Join west',
    'Join up',
    'Join down',
  ]);
  const field = () => s.shown().find((n) => n.props?.accessibilityLabel === 'Exit to');
  await s.press('Join up'); // nothing typed: nothing sent
  field().props.onChangeText(' nowhere ');
  await s.press('Join up');
  assert.deepEqual(s.posts, []);
  assert.ok(
    s.shown().some((n) => n.props?.accessibilityRole === 'alert' && words(n) === 'No room nowhere'),
  );
  field().props.onChangeText('loft');
  await s.press('Join up');
  assert.deepEqual(
    s.posts.map(([path, sent]) => [path, sent.file, sent.ops]),
    [
      ['/change', 'rooms/hall.json', [{ path: ['exits', 'up'], value: { to: 'loft' } }]],
      ['/change', 'rooms/loft.json', [{ path: ['exits', 'down'], value: { to: 'hall' } }]],
    ],
  );
});

const made = (path: string, sent: { kind: string; name: string }): [number, unknown] =>
  path === '/new' ? [200, { files: [`${sent.kind}/${sent.name}.json`] }] : [200, { id: 1 }];

// Breaks: Add here making the person outside this room (no `room`, another room, no area), under
// a key the graph holds or an item under an item template's key, or not opening the sheet.
test('Add here makes a person in this room under a free key and opens its sheet', async () => {
  const s = await opened(made);
  await s.press('Person');
  assert.deepEqual(s.posts[0], ['/new', { kind: 'npcs', name: 'npc_1', area: 'yard' }]);
  assert.equal(s.posts[1][0], '/change');
  assert.equal(s.posts[1][1].file, 'npcs/npc_1.json');
  assert.deepEqual(s.posts[1][1].ops, [{ path: ['room'], value: 'hall' }]);
  assert.deepEqual(s.opens, ['npc:npc_1']);
  s.shown(); // asks /templates
  await settle();
  await s.press('Item');
  assert.equal(s.posts[2][1].name, 'item_2');
});

// Breaks: a template's act missing from Add here, or making a plain person instead of the
// template's child (no `extends`, a key not the template's).
test("Add here offers each template, whose act makes the template's child here", async () => {
  const s = await opened(made);
  s.shown(); // asks /templates
  await settle();
  await s.press('goose');
  assert.deepEqual(s.posts[0], [
    '/new',
    { kind: 'npcs', name: 'goose_1', area: 'yard', extends: 'goose' },
  ]);
});

// Breaks: a typed holder no compiled node holds written (or an emptied one), a person's move writing
// anything but its `room`, the sheet showing another person's node, an item's holder kinds, the
// field not holding today's room, or the sheet not reading the file again after the move.
test("a person's sheet refuses a room no node holds without writing, and moves to one that is", async () => {
  const hen = doc['npcs/hen.json'];
  const s = await opened(
    (path) => ((doc['npcs/hen.json'] = { room: 'loft' }), [200, { id: path }]),
  );
  s.on(() => sheets.npc.body('hen'));
  s.shown(); // reads its source
  await settle();
  const field = () => s.shown().find((n) => n.props?.accessibilityLabel === 'Room');
  assert.equal(field().props.value, 'hall');
  assert.ok(!s.shown().some((n) => words(n) === 'Person'), 'a person has no holder kinds');
  const left = async (t: string) => (
    field().props.onChangeText(t),
    field().props.onBlur(),
    settle()
  );
  await left(''); // emptied: nothing sent, nothing refused
  assert.ok(!s.shown().some((n) => words(n).includes('no room')));
  await left('attic');
  assert.deepEqual(s.posts, []);
  assert.ok(s.shown().some((n) => words(n).includes('no room attic')));
  await left('loft');
  assert.deepEqual(
    s.posts.map(([path, sent]) => [path, sent.file, sent.ops]),
    [['/change', 'npcs/hen.json', [{ path: ['room'], value: 'loft' }]]],
  );
  s.shown(); // read again under the move's /story
  await settle();
  assert.ok(s.shown().some((n) => words(n) === 'Room · loft'));
  doc['npcs/hen.json'] = hen;
});

// Breaks (loka-hcnlh.128): the holder a typed field with no pick, a pick for a key no node holds, the
// people in the player's room (known.here) not first, a press writing another key or path, a typed wrong
// key written, an object ref holder not shown by its key, or its refused text or cursor lost on reload.
test("the Item sheet's Person pick moves the cup to hen with no typing; a typed fox is refused", async () => {
  const cup = doc['items/cup.json'];
  doc['items/cup.json'] = { location: { in: 'room', room: { kind: 'room', key: 'hall' } } };
  known.here = () => 'hall';
  const s = await opened(() => [200, { id: 1 }]);
  s.on(() => sheets.item.body('cup'));
  s.shown(); // reads its source
  await settle();
  assert.ok(s.shown().some((n) => words(n) === 'Room · hall'));
  await s.press('Person');
  const picks = () =>
    s.shown().find((n) => String(n.key).startsWith('picks put:items:cup:npc'))?.props.children;
  assert.deepEqual(
    picks()?.map((n: any) => words(n)),
    ['goat', 'cat', 'hen'],
    'the people a root file may name: those in hall first, then by name',
  );
  await s.press('hen');
  assert.deepEqual(
    s.posts.map(([path, sent]) => [path, sent.file, sent.ops]),
    [['/change', 'items/cup.json', [{ path: ['location'], value: { in: 'npc', npc: 'hen' } }]]],
  );
  await s.press('Person'); // the move clears the picked kind (this stub's file is not rewritten)
  const field = () => s.shown().find((n) => n.props?.accessibilityLabel === 'Person');
  field().props.onFocus({ target: null }); // a web reload gives the cursor back to this field:
  assert.equal(field().props.autoFocus, true);
  field().props.onChangeText('fox');
  field().props.onBlur();
  await settle();
  assert.equal(s.posts.length, 1, 'fox is not sent');
  assert.ok(s.shown().some((n) => /no \w+ fox/.test(words(n))));
  const { drafts } = await import('./build/formwrite.ts');
  assert.equal(drafts.get('put:items:cup:npc'), 'fox', 'the refused fox outlives a web reload');
  doc['items/cup.json'] = cup;
  known.here = () => undefined;
});

// Breaks (loka-hcnlh.128 review): the holder picks not the file's reachable list (another area's person
// offered, area_rules.ex:27), or an item offered as its own holder (CONTAINMENT_CYCLE).
test("an item in areas/a picks no other area's person, and not itself as its holder", async () => {
  const s = await opened();
  s.on(() => sheets.item.body('jar'));
  s.shown();
  await settle();
  const picks = (kind: string) =>
    s
      .shown()
      .find((n) => n.key === `picks put:items:jar:${kind}`)
      ?.props.children.map((n: any) => words(n));
  await s.press('Person');
  assert.deepEqual(picks('npc'), ['cat', 'hen'], "yard's goat is not offered");
  await s.press('Item');
  assert.deepEqual(picks('item'), ['cup']);
});

// Breaks: Remove placement deleting the wrong field (a person's `location`, an item's `room`) or
// still offered once nothing places it; Fields opening a file other than the sheet's own.
test("Remove placement drops a person's room and an item's location; Fields opens the sheet's file", async () => {
  const was = { ...doc };
  const s = await opened(
    (path, sent: any) => ((doc[sent.file as 'npcs/hen.json'] = {}), [200, { id: path }]),
  );
  const unput = () => s.shown().some((n) => words(n) === 'Remove placement');
  for (const [kind, key] of [
    ['npc', 'hen'],
    ['item', 'cup'],
  ] as const) {
    s.on(() => sheets[kind].body(key));
    s.shown();
    await settle();
    await s.press('Remove placement');
    await s.press('Fields');
    s.shown(); // read again under the delete's /story
    await settle();
    assert.ok(!unput(), `${key} placed nowhere offers no Remove placement`);
  }
  assert.deepEqual(
    s.posts.map(([path, sent]) => [path, sent.file, sent.ops]),
    [
      ['/change', 'npcs/hen.json', [{ path: ['room'], delete: true }]],
      ['/change', 'items/cup.json', [{ path: ['location'], delete: true }]],
    ],
  );
  assert.deepEqual(s.opens, ['def:npcs/hen.json', 'def:items/cup.json']);
  Object.assign(doc, was);
});

// Breaks: the count not the server's gate's (/users), Delete with referrers plain or not pressable (the refusal must
// name them), a failed /users showing a count, a count kept across a new /story, or a deleted sheet left open
// (a nested file's too).
test("a person's Delete is greyed with its referrer count and still sends; with /users failing it shows no count", async () => {
  const s = await opened(() => [200, {}]);
  s.on(() => sheets.npc.body('hen'));
  s.shown();
  await settle();
  const drop = s
    .shown()
    .find((n) => n.props?.accessibilityRole === 'button' && words(n).startsWith('Delete hen'))!;
  assert.equal(words(drop), 'Delete hen2 referrers');
  assert.equal(drop.props.accessibilityState.disabled, false, 'greyed but pressable');
  await s.press(words(drop));
  assert.deepEqual(
    s.posts.map(([path, sent]) => [path, sent.file]),
    [['/delete', 'npcs/hen.json']],
  );
  assert.deepEqual(s.closed, ['npc:hen', 'def:npcs/hen.json']);
  const asked = finds;
  s.on(() => sheets.npc.body('hen')); // the delete's new /story asks again
  s.shown();
  assert.equal(finds, asked + 1);
  s.on(() => sheets.item.body('cup')); // /users answers 500 for cup
  s.shown();
  await settle();
  const cup = s
    .shown()
    .find((n) => n.props?.accessibilityRole === 'button' && words(n).startsWith('Delete cup'));
  assert.equal(words(cup), 'Delete cup');
  s.on(() => sheets.npc.body('goat')); // nested under an area: its kind is its own dir's
  s.shown();
  await settle();
  s.shown(); // the read sheet asks /users
  await settle();
  s.closed.length = 0;
  await s.press('Delete goat · 0 referrers'); // zero agrees in number
  assert.deepEqual(s.closed, ['npc:goat', 'def:areas/yard/npcs/goat.json']);
});

// Breaks: the pencil after a person's or item's name opening another sheet, or one after a room's
// own title (the Room pencil's) or another field of the person opening a person's.
test("the pencil after a person's name opens that person's sheet; no other key gets one", () => {
  const opened: string[] = [];
  const pen = thingPen('npc.hen.name', (id) => opened.push(id)) as any;
  pen.props.onPress({ stopPropagation() {} });
  (thingPen('item.cup.name', (id) => opened.push(id)) as any).props.onPress({
    stopPropagation() {},
  });
  assert.deepEqual(opened, ['npc:hen', 'item:cup']);
  assert.equal(
    thingPen('room.hall.title', () => {}),
    undefined,
  );
  assert.equal(
    thingPen('npc.hen.description', () => {}),
    undefined,
    'only the name',
  );
});

// Breaks: Contents' New making a named kind under a free key or an item under an item template's
// key, a new person or item not opening its sheet, or a made named kind not opening its file's.
test("Contents' New makes a person under a free key and opens it; a named kind needs its name", async () => {
  const s = await opened(made);
  s.on(() => sheets.contents.body(''));
  await s.press(words(s.shown().find((n) => /^More kinds/.test(words(n))))); // text and items have no file yet
  await s.press('New text');
  await s.press('New npcs');
  const [[path, sent], ...more] = s.posts; // New text, unnamed, sent nothing
  assert.deepEqual([path, sent.kind, more], ['/new', 'npcs', []]);
  assert.match(sent.name, /^npc_\d+$/); // free: the key Add here made before is taken
  s.shown()
    .find((n) => n.props?.accessibilityLabel === 'text')
    .props.onChangeText('intro');
  await s.press('New text'); // a named kind made: its file's sheet opens
  await s.press('New items');
  assert.deepEqual(
    s.posts.slice(1).map(([, sent]) => sent.name),
    ['intro', 'item_3'], // item_2 is Add here's
  );
  assert.deepEqual(s.opens, [`npc:${sent.name}`, 'def:text/intro.json', 'item:item_3']);
  await s.press('Fewer kinds'); // folded again for the next test
});

// Breaks: Contents listing no file, a file under the wrong kind (an area's by `areas`), a `.scene`
// (no schema sheet), or a file row not opening its `def:<file>` sheet; a kind with files not under its
// group's heading, or a kind with none not folded under More kinds (audit F11.4); two in the same words
// told apart by nothing.
test("Contents lists each kind's JSON files after its New; a file opens its sheet", async () => {
  const s = await opened();
  s.on(() => sheets.contents.body(''));
  const labels = s
    .shown()
    .filter((n) => n.props?.accessibilityRole === 'button')
    .map(words);
  const after = (w: string) => labels[labels.indexOf(w) + 1];
  assert.deepEqual([after('New npcs'), after('goat')], ['goat', 'hen']);
  const heads = s
    .shown()
    .filter((n) => n.props?.accessibilityRole === 'header')
    .map(words);
  assert.ok(heads.includes('People and things') && !labels.includes('New dialogues'));
  known.story = { ...known.story!, names: { 's:npc/hen': 'Old Hen', 's:npc/goat': 'Old Hen' } };
  await s.press('Old Hen (hen)');
  assert.deepEqual(s.opens.at(-1), 'def:npcs/hen.json');
});

// Breaks: a room file's Go to missing, naming a room the file does not define, or not starting there.
test("Contents' room file offers Go to each room it defines", async () => {
  const gone: string[] = [];
  storySheet((room) => void gone.push(room));
  const s = await opened();
  s.on(() => sheets.contents.body(''));
  const labels = s
    .shown()
    .filter((n) => n.props?.accessibilityRole === 'button')
    .map((n) => String(n.props.accessibilityLabel)); // the words are `Go there`, beside its name
  assert.deepEqual(
    labels.filter((w) => w.startsWith('Go ')),
    ['Go there: hall'], // rooms/hall.json holds hall; loft's file is not a node's
  );
  await s.press('Go there');
  assert.deepEqual(gone, ['hall']);
});

// Breaks: a delete that takes two of one name asking about them in the same words (#921's review).
test('Delete tells two things of one name apart', async () => {
  const both = ['npcs/hen.json', 'areas/yard/npcs/goat.json'];
  const s = await opened(() => [409, { set: both.map((file) => ({ file, sha256: 'x' })) }]);
  await s.press('Delete hall');
  known.story = { ...known.story!, names: { 's:npc/hen': 'Old Hen', 's:npc/goat': 'Old Hen' } };
  assert.ok(words(s.shown()).includes('Also deletes Old Hen (hen) · npc, Old Hen (goat) · npc'));
  await s.press('Cancel');
});

// Breaks: the other files a delete takes sent without asking, a Cancel still deleting, or a refusal
// (the route's, or a source that cannot be read) not shown in the sheet.
test('Delete room asks in the sheet about the files it also takes; refusals show', async () => {
  let n = 0;
  const set = { set: [{ file: 'rooms/loft.json', sha256: 'L' }] };
  const s = await opened(() => (++n === 3 ? [400, 'start still names hall'] : [409, set]));
  const alert = () => s.shown().find((n) => n.props?.accessibilityRole === 'alert');
  await s.press('Delete hall');
  assert.ok(words(s.shown()).includes('Also deletes loft'));
  assert.ok(!words(nodes(sheets.room.body('loft'))).includes('Also deletes')); // hall's question
  await s.press('Cancel');
  assert.equal(s.posts.length, 1);
  await s.press('Delete hall');
  await s.press('Delete all');
  assert.deepEqual(s.posts.at(-1)![1].also, { 'rooms/loft.json': 'L' });
  assert.equal(words(alert()), 'start still names hall');
  delete (doc as Record<string, unknown>)['rooms/hall.json'];
  await s.press('Delete hall');
  assert.equal(words(alert()), 'rooms/hall.json: not found');
  const bare = nodes(foot('hall', undefined, 'room:hall')).find(
    (n) => n.props?.accessibilityRole === 'button' && words(n) === 'Delete hall',
  );
  bare!.props.onPress();
  await settle();
  assert.equal(words(alert()), 'hall: no source file');
});

// Breaks: a stopped author server read as the room's file being gone, or as a refusal, whose put-back
// takes away the writes that landed before it stopped.
test('with the author server stopped a press says so', async () => {
  Object.assign(doc, { 'rooms/hall.json': { exits: { north: { to: 'loft' } } } });
  const down = { on: false };
  const s = await opened(() => [502, null], down);
  for (down.on of [false, true]) {
    await s.press('One-way'); // the write unanswered, then its read
    const alert = s.shown().find((n) => n.props?.accessibilityRole === 'alert');
    assert.match(words(alert), /server has stopped/);
  }
  // the barrier lands, then the server stops
  const cut = await opened((path) => (path === '/new' ? [200, { id: 1, files: [] }] : [502, null]));
  await cut.press('Door');
  assert.deepEqual(
    cut.posts.map(([path]) => path),
    ['/new', '/change'],
  );
});

// Breaks: a Delete question left unanswered locking every later press (the code-review lock), the
// press that answers it Cancel being spent, a deleted room's sheet or its definition's left open (or another closed),
// a file the delete also took keeping its sheets open (audit F12.3), or a Cancel closing it.
test('a confirmed delete closes its own sheet; another press answers a pending question Cancel and goes on', async () => {
  let deletes = 0;
  const set = { set: [{ file: 'rooms/loft.json', sha256: 'L' }] };
  const s = await opened((path) =>
    path !== '/delete' ? [200, { id: 1 }] : ++deletes === 3 ? [200, { id: 2 }] : [409, set],
  );
  (doc as Record<string, unknown>)['rooms/hall.json'] = { exits: { north: { to: 'loft' } } };
  await s.press('Delete hall');
  await s.press('One-way'); // answers Cancel, then goes on
  assert.ok(!words(s.shown()).includes('Also deletes'));
  assert.deepEqual(
    s.posts.map(([path]) => path),
    ['/delete', '/change'],
  );
  assert.deepEqual(s.closed, []);
  await s.press('Delete hall');
  await s.press('Delete all');
  const loft = ['room:loft', 'def:rooms/loft.json']; // the file Delete all also took
  assert.deepEqual(s.closed, ['room:hall', 'def:rooms/hall.json', ...loft]);
});

// Breaks: a /story that does not answer 200 (a compile error) leaving a refusal or a Delete
// question undrawn.
test('the sheet redraws when /story fails', async () => {
  let drew = 0;
  story(
    async () => [500, null],
    () => drew++,
    () => {},
  );
  await settle();
  assert.equal(drew, 1);
});

// Breaks (loka-4ndk5): a Room or Person sheet drawing its buttons before its name and description are read,
// so the fields push One-way from under a finger; one whose file cannot be read never drawing them; or a
// room moved to another area losing its rows while its new path is read.
test('a sheet draws its buttons once its fields are read, or cannot be', async () => {
  await opened();
  known.rooms = [...known.rooms, room('attic', [{ dir: 'down', to: 'hall' }])];
  Object.assign(doc, { 'npcs/fox.json': { room: 'hall' } });
  known.nodes = [...known.nodes, { kind: 'npc', ref: 's:npc/fox' }];
  known.files['s:npc/fox'] = 'npcs/fox.json';
  const buttons = (kind: string, key: string) =>
    nodes(sheets[kind].body(key)).filter((n) => n.props?.accessibilityRole === 'button').length;
  assert.deepEqual([buttons('room', 'attic'), buttons('npc', 'fox')], [0, 0]);
  const fox: number[] = [];
  known.redraw = () => void fox.push(buttons('npc', 'fox'));
  await settle(); // this api has no /schema: neither can be read
  assert.equal(fox[0], 0, "the person's file is read, its fields are not yet");
  assert.ok(buttons('room', 'attic') && fox.at(-1), 'drawn, and by a redraw of its own');
  known.rooms.at(-1)!.file = 'areas/loft/rooms/attic.json'; // Move to area: a path not read yet
  assert.ok(buttons('room', 'attic'), 'a moved room keeps its rows');
});

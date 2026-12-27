// The ways out on the page (author/build/ways.tsx, loka-hcnlh.184.3): what the cross says of each side, and
// which writes a side's acts send. The gestures' own rules are mapedit's (kernel/ts/test/author_mapedit.test.ts).
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';
import { BUILD } from './build/build.ts';

const kept = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem() {} },
  addEventListener() {},
  sessionStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
  fetch: async () => new Response('{}'), // the Hold
});
type Exit = { dir: string; to: string; barrier?: string };
const room = (key: string, title: string, exits: Exit[], at?: object) =>
  ({ ref: `s:room/${key}`, key, file: `rooms/${key}.json`, area: null, title, exits, at }) as never;
const { ways } = await import('./build/ways.tsx');
const { known } = await import('./build/known.ts');
const { storySheet } = await import('./build/story.tsx');
const { wire } = await import('./build/roomedit.tsx');

let posts: string[] = [];
const doc: Record<string, unknown> = {
  'rooms/hall.json': { exits: { north: { to: 'loft' }, east: { to: 'yard' } } },
  'rooms/loft.json': { exits: { south: { to: 'hall' } } },
  'rooms/yard.json': {},
  'rooms/barn.json': {},
};
const api = async (path: string, sent?: any): Promise<[number, any]> => {
  if (sent)
    return (
      posts.push(`${path} ${sent.file ?? sent.kind}`),
      [200, { id: posts.length, files: [] }]
    );
  const file = decodeURIComponent(path.split('file=')[1] ?? '');
  return doc[file] ? [200, { bytes: JSON.stringify(doc[file]), sha256: 'S' }] : [404, null];
};
const drawn = () => nodes(ways('the map', 'hall'));
const buttons = () => drawn().filter((n) => n.props?.accessibilityRole === 'button');
const named = (label: string) =>
  buttons().find((n) => (n.props.accessibilityLabel ?? words(n)) === label);
const press = async (label: string) => {
  named(label)!.props.onPress();
  await new Promise((r) => setTimeout(r, 5));
};
beforeEach(() => {
  kept.clear();
  posts = [];
  wire(
    api,
    () => {},
    () => {},
  );
  Object.assign(known, {
    redraw() {},
    api,
    nodes: [],
    story: undefined,
    files: { 's:barrier/gate': 'barriers/gate.json' },
  });
  known.rooms = [
    room(
      'hall',
      'The Hall',
      [
        { dir: 'north', to: 'loft', barrier: 'gate' },
        { dir: 'east', to: 'yard' },
      ],
      { x: 0, y: 0, z: 0 },
    ),
    room('loft', 'The Loft', [{ dir: 'south', to: 'hall' }], { x: 0, y: -1, z: 0 }),
    room('yard', 'The Yard', [], { x: 1, y: 0, z: 0 }),
    room('barn', 'The Barn', [], { x: 0, y: 1, z: 0 }),
  ];
});

// Breaks: a side naming a file or key for its room, a way without a return or with a door not saying so,
// or a side with no exit missing, so nothing can be joined there.
test('each side says where it leads, or that nothing is there', () => {
  assert.deepEqual(
    buttons().map((n) => [n.props.accessibilityLabel, words(n)]),
    [
      ['North leads to The Loft, a door.', 'The Lofta door'],
      ['No exit west.', 'west'],
      ['East leads to The Yard, one way.', 'The Yardone way'],
      ['No exit up.', 'up'],
      ['No exit south.', 'south'],
      ['No exit down.', 'down'],
    ],
  );
  assert.equal(ways('the map', 'elsewhere'), undefined, 'a room the story does not know');
  // an ordinary exit, with its way back and no door, is marked neither when shut nor when open
  kept.set('loka-build-way', 'loft:south');
  const loft = nodes(ways('the map', 'loft'));
  assert.ok(loft.some((n) => n.props?.accessibilityLabel === 'South leads to The Hall.'));
  assert.ok(loft.some((n) => words(n) === 'South leads to The Hall.'));
});

// Breaks: a door with a name called `a door` on the cross, on its card, or on the press to its page
test('a way names its door', async () => {
  known.story = { names: { 's:barrier/gate': 'the oak door' } } as never;
  await press('North leads to The Loft, through the oak door.');
  assert.ok(drawn().some((n) => words(n) === 'The Loftthrough the oak door'));
  assert.ok(drawn().some((n) => words(n) === 'North leads to The Loft, through the oak door.'));
  assert.ok(named('The oak door'));
});

// Breaks: Go there starting in another room than the exit's; a side opening another's acts, a second press not closing it, the open side lost to the reload a
// gesture's compile brings, or Remove leaving the way back.
test('a way opens under the cross and is removed on both sides', async () => {
  await press('North leads to The Loft, a door.');
  assert.ok(named('A door') && named('Remove'));
  const gone: string[] = [];
  storySheet((r) => void gone.push(r));
  await press('Go there');
  assert.deepEqual(gone, ['loft']);
  assert.ok(
    !buttons().some((n) => /^(Door|Lock|One-way)/.test(words(n))),
    'refused while a door stands',
  );
  assert.equal(kept.get('loka-build-way'), 'hall:north', 'kept for the reload');
  await press('Remove');
  assert.deepEqual(posts, ['/change rooms/hall.json', '/change rooms/loft.json']);
  await press('North leads to The Loft, a door.');
  assert.equal(named('Go there'), undefined);
});

// Breaks: a new room offered on a cell another room holds (the server would set it elsewhere), that room not
// offered, a typed name finding nothing, or a room whose way back is taken pressable and then refused.
test('an empty side takes a new room, the one beside it, or one by name', async () => {
  await press('No exit south.');
  assert.equal(named('New room'), undefined, 'the Barn stands there');
  await press('The Barn');
  assert.deepEqual(posts.splice(0), ['/change rooms/hall.json', '/change rooms/barn.json']);
  const type = (v: string) =>
    drawn()
      .find((n) => n.props?.onChangeText)!
      .props.onChangeText(v);
  type('the y'); // its title, not its key
  assert.ok(named('The Yard') && !named('The Barn'));
  type('zzz');
  assert.ok(drawn().some((n) => words(n) === 'No room by that name.'));
  assert.equal(named('New room “zzz”'), undefined, 'the Barn stands there');
  await press('No exit west.');
  await press('New room');
  assert.deepEqual(posts.splice(0), ['/new rooms']);
  await press('No exit up.');
  known.rooms.find((r) => r.key === 'barn')!.exits.push({ dir: 'down', to: 'yard' });
  type('barn');
  const barn = buttons().find((n) => words(n).startsWith('The Barn'))!;
  assert.ok(barn.props.disabled && words(barn).includes('its exit down leads to The Yard'));
});

// Breaks (the last look): Enter in the room-name field doing nothing though one thing is offered, or picking one of several.
test('Enter by a name does the one thing offered', async () => {
  const enter = async (typed?: string) => {
    const box = () => drawn().find((n) => n.props?.onSubmitEditing)!.props;
    if (typed) box().onChangeText(typed);
    box().onSubmitEditing();
    await new Promise((r) => setTimeout(r, 5));
    return posts.splice(0);
  };
  await press('No exit west.');
  assert.deepEqual(await enter('barn'), [], 'the Barn, or a new room called that');
  assert.deepEqual(await enter('the barn'), ['/change rooms/hall.json', '/change rooms/barn.json']);
  await press('No exit up.');
  assert.deepEqual(await enter(), ['/new rooms']);
});

// Breaks: a typed name of no room lost, so the author makes a room and types it again (F39); it written to another
// file or under a key a room, or a pattern of one, has (or passing one only another kind's has); one offered for a name a room has; or one with no name not opened at its name.
test('a name no room has makes a room called that', async () => {
  known.rooms.push(room('the_quay', 'A Shed', []));
  known.held = ['rooms/the_quay_3', 'items/the_quay_4'].map((k) => ({ dir: k.split('/')[0], key: k.split('/')[1] })) as never; // prettier-ignore
  const opens: string[] = [];
  known.open = (id) => void opens.push(id);
  const sent: any[] = [];
  const answer = async (path: string, body?: any): Promise<[number, any]> => {
    if (!body) return [200, { bytes: '{"exits":{}}', sha256: 'S' }];
    sent.push([path, body]);
    // stands in the files, and the last compile did not take it (#981's review, S2)
    if (body.name === 'the_quay_2')
      return [400, 'rooms/the_quay_2 exists in rooms/the_quay_2.json'];
    return [200, { id: 1, files: [`rooms/${body.name}.json`] }];
  };
  wire(
    answer,
    () => {},
    () => {},
  );
  await press('No exit west.');
  const type = (v: string) =>
    drawn()
      .find((n) => n.props?.onChangeText)!
      .props.onChangeText(v);
  type('the hall');
  assert.equal(named('New room “the hall”'), undefined, 'it is this one');
  assert.ok(drawn().some((n) => words(n) === 'That is this room.'));
  type('the yard');
  assert.equal(named('New room “the yard”'), undefined, 'one stands');
  type(' The Quay ');
  assert.equal(named('New room'), undefined, 'one way to make it');
  await press('New room “The Quay”');
  assert.deepEqual(
    sent.map(([path, b]) => [path, b.name ?? b.file, b.ops?.[0]]),
    [
      ['/new', 'the_quay_2', undefined],
      ['/new', 'the_quay_4', undefined],
      ['/change', 'rooms/the_quay_4.json', { path: ['name'], value: { prose: 'The Quay' } }],
    ],
  );
  assert.deepEqual(opens, ['room:the_quay_4']);
});

// Breaks: no way to walk from a way's card, so a playtest has only the jump past its door; Walk there offered on a room's
// own page, where the player is not, or live on a way hidden from them, where it does nothing; or a door's jump not saying what it passes.
test('a way walks as the player does, first, where the footer hands its walk', async () => {
  const card = () =>
    nodes(ways('the map', 'hall', (dir) => (shown ? () => void gone.push(dir) : undefined)));
  let shown = true;
  const gone: string[] = [];
  const acts = (all: any[]) =>
    all.filter((n) => /^(Walk|Go) there$/.test(n.props?.accessibilityLabel ?? words(n)));
  await press('North leads to The Loft, a door.');
  const [walk] = acts(card()).filter((n) => n.props.onPress);
  assert.equal(words(walk), 'Walk there');
  walk.props.onPress();
  assert.deepEqual(gone, ['north']);
  shown = false;
  assert.ok(!acts(card()).some((n) => words(n) === 'Walk there' && n.props.onPress));
  assert.ok(card().some((n) => words(n) === 'the player does not see this way'));
  const says = (all: any[]) =>
    all.some((n) => words(n) === 'Go there passes the door, locked or not.');
  assert.ok(says(card()));
  assert.ok(!named('Walk there') && named('Go there'), 'without a walk');
  await press('East leads to The Yard, one way.');
  assert.ok(named('Go there') && !says(card()));
});

// Breaks: the cross drawn with Build off, or in play, where no builder is installed; or the names
// round the map drawn over it as it zooms.
test('the footer is the small map alone unless Build is on', async () => {
  const { aroundMap } = await import('../book/Text.tsx');
  const build = await import('./build/Build.tsx');
  assert.equal(
    aroundMap('the map', () => {}),
    undefined,
    'in play',
  );
  build.place({ place: () => ({ steps: [] }), here: () => 'hall' } as never);
  const rooms = known.rooms;
  const at = (on: boolean) => {
    kept.set(BUILD, JSON.stringify({ on }));
    build.install({ seen: new Map(), said: new Map(), redraw() {}, api, world: 's' } as never);
    known.rooms = rooms;
    return aroundMap('the map', () => {});
  };
  assert.equal(at(false), undefined);
  assert.ok(nodes(at(true)).length);
  // its row stands over the names round it, so a zoomed map is not drawn through them (#924's review)
  const row = nodes(at(true)).find((n) => [n.props?.children].flat().includes('the map'));
  assert.equal(row.props.style.zIndex, 1);
});

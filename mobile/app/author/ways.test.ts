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
const { known } = await import('./build/room.tsx');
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
      ['Nothing west yet.', 'west'],
      ['East leads to The Yard, one way.', 'The Yardone way'],
      ['Nothing up yet.', 'up'],
      ['Nothing south yet.', 'south'],
      ['Nothing down yet.', 'down'],
    ],
  );
  assert.equal(ways('the map', 'elsewhere'), undefined, 'a room the story does not know');
});

// Breaks: a side opening another's acts, a second press not closing it, the open side lost to the reload a
// gesture's compile brings, or Remove leaving the way back.
test('a way opens under the cross and is removed on both sides', async () => {
  await press('North leads to The Loft, a door.');
  assert.ok(named('Go there') && named('A door') && named('Remove'));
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
  await press('Nothing south yet.');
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
  await press('Nothing west yet.');
  await press('New room');
  assert.deepEqual(posts.splice(0), ['/new rooms']);
  await press('Nothing up yet.');
  known.rooms.find((r) => r.key === 'barn')!.exits.push({ dir: 'down', to: 'yard' });
  type('barn');
  const barn = buttons().find((n) => words(n).startsWith('The Barn'))!;
  assert.ok(barn.props.disabled && words(barn).includes('its way down leads to The Yard'));
});

// Breaks: the cross drawn with Build off, or in play, where no builder is installed.
test('the footer is the small map alone unless Build is on', async () => {
  const { aroundMap } = await import('../book/Text.tsx');
  const build = await import('./build/Build.tsx');
  assert.equal(aroundMap('the map'), undefined, 'in play');
  build.place({ place: () => ({ steps: [] }), here: () => 'hall' } as never);
  const rooms = known.rooms;
  const at = (on: boolean) => {
    kept.set(BUILD, JSON.stringify({ on }));
    build.install({ seen: new Map(), said: new Map(), redraw() {}, api, world: 's' } as never);
    known.rooms = rooms;
    return aroundMap('the map');
  };
  assert.equal(at(false), undefined);
  assert.ok(nodes(at(true)).length);
});

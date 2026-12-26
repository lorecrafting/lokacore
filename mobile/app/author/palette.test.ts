// Build's commands and keys (slice 6.5b; found by the Project panel's search, project.test.ts): a gesture for every command, Cmd-Z as the Undo chip,
// and the map's keys on its ground (mapcontrols.tsx `mapKey`). The rows' ranking: kernel/ts/test/palette.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { BUILD } from './build/build.ts';

const sent: [string, unknown][] = [];

// a reload after a field's write: its chip kept
const kept = new Map([
  [BUILD, '{"on":true}'],
  [
    'loka-build-undo',
    JSON.stringify({
      w: { id: 7, key: 'gate', words: 'Old', file: 'text.json' },
      end: Date.now() + 60_000,
    }),
  ],
]);
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
  addEventListener() {},
  // Cmd-E's /open goes through page.ts `api`, which fetches
  fetch: async (url: string, init?: { body: string }) => (
    sent.push([url, init && JSON.parse(init.body)]),
    { status: 200, json: async () => null }
  ),
});
const build = await import('./build/Build.tsx');
const { COMMANDS, RUN, keys, pick } = await import('./build/palette.tsx');
const { nodes } = await import('../book/__tests__/combat-book.test.ts');
const { sheets } = await import('./build/sheet.tsx');
const { mapKey } = await import('./build/mapcontrols.tsx');
const { known } = await import('./build/known.ts');
const api = async (path: string, body?: unknown): Promise<[number, any]> => (
  sent.push([path, body]),
  // the kept chip's write, the newest; and the worlds, whose folders New world keeps clear of
  [
    200,
    path === '/journal'
      ? [{ id: 7, by: 'editor' }]
      : path === '/world'
        ? { current: 'a', worlds: [] }
        : null,
  ]
);
build.install({ seen: new Map(), said: new Map(), redraw() {}, api } as never);
await new Promise((r) => setTimeout(r)); // the kept chip waits on /journal

const key = (k: string, mods: Partial<KeyboardEvent> = {}) => {
  let taken = false;
  const e = {
    key: k,
    target: { tagName: 'DIV' },
    preventDefault: () => void (taken = true),
    stopPropagation() {},
    ...mods,
  };
  keys(e as never);
  return taken;
};
const top = () => JSON.parse(kept.get(BUILD)!).sheets?.at(-1);

test('every command runs one Builder gesture: one handler per COMMANDS id, none else', () => {
  assert.deepEqual(Object.keys(RUN).sort(), COMMANDS.map((c) => c.id).sort());
});

test('Cmd-Z presses the Undo chip: one /undo of the last write, then nothing', async () => {
  key('z', { metaKey: true });
  key('z', { metaKey: true }); // the chip is gone
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(
    sent.filter(([p]) => p === '/undo'),
    [['/undo', { id: 7, key: 'gate', words: 'Old' }]],
  );
});

const room = (key: string, x: number, y: number, z = 0) =>
  ({ ref: key, key, area: null, title: key, exits: [], at: { x, y, z } }) as const;
const rooms = [room('hall', 0, 0), room('east', 2, 0), room('west', -1, 0), room('north', 0, -1)];
const acts = () => {
  const did: unknown[] = [];
  const a = {
    pick: (k: string) => void did.push(['pick', k]),
    goTo: (k: string) => void did.push(['go', k]),
    step: (by: number) => void did.push(['step', by]),
    zoom: (f: number) => void did.push(['zoom', f]),
    fit: () => void did.push(['fit']),
  };
  return { did, a };
};
const press = (k: string, mods: object = {}, z = 0, from = 'hall') => {
  const { did, a } = acts();
  const e = {
    key: k,
    preventDefault: () => void did.push(['taken']),
    stopPropagation() {},
    ...mods,
  };
  const below = [room('cellar', 0, 0, -1), room('vault', -2, 0, -1)];
  mapKey(e as never, [...rooms, ...below] as never, z, from, undefined, a);
  return did.filter((d) => (d as string[])[0] !== 'taken');
};
const takes = (k: string) => {
  const { did, a } = acts();
  mapKey(
    { key: k, preventDefault: () => void did.push('taken'), stopPropagation() {} } as never,
    rooms as never,
    0,
    'hall',
    undefined,
    a,
  );
  return did.includes('taken');
};

// Breaks: an arrow reaching a room on another level (the vault, west of west a floor down).
test('map keys: ArrowRight selects the east neighbour, Enter selects, Shift-Enter goes', () => {
  assert.deepEqual(press('ArrowRight'), [['pick', 'east']]);
  assert.deepEqual(
    press('ArrowLeft', {}, 0, 'west'),
    [],
    'west is the last room that way on its level',
  );
  assert.deepEqual(press('Enter'), [['pick', 'hall']]);
  assert.deepEqual(press('Enter', { shiftKey: true }), [['go', 'hall']]);
});

test("map keys: + and - zoom by M.step (1.25), 0 fits; Cmd-0 and Cmd-+ stay the browser's", () => {
  assert.deepEqual(
    [...press('+'), ...press('-'), ...press('0')],
    [['zoom', 1.25], ['zoom', 1 / 1.25], ['fit']],
  );
  assert.deepEqual([...press('0', { metaKey: true }), ...press('+', { ctrlKey: true })], []);
});

test('map keys: PageDown steps down to the cellar and no further, PageUp back up and no further; other keys pass', () => {
  assert.deepEqual([...press('PageDown'), ...press('PageUp')], [['step', -1]]);
  assert.deepEqual([...press('PageUp', {}, -1), ...press('PageDown', {}, -1)], [['step', 1]]);
  assert.equal(takes('x'), false);
  assert.equal(takes('+'), true);
});

// Breaks: Cmd-K not opening Project with the cursor in its search, or not taking it back there once open; Esc not clearing
// the search, or kept from the Book when there is none.
test('Cmd-K puts the cursor in the search, Esc clears it; Cmd-E posts /open for the top sheet; other keys pass', async () => {
  let focused = 0;
  const draw = () => nodes(sheets.contents!.body('')).find((n) => n.props?.onSubmitEditing)!.props;
  assert.equal(key('k', { metaKey: true }), true);
  assert.equal(top(), 'contents');
  const field = { tagName: 'INPUT', focus: () => focused++ };
  draw().ref(field);
  assert.equal(focused, 1, 'as soon as it is drawn');
  assert.equal(key('k', { metaKey: true }), true);
  assert.equal(focused, 2, 'and while it is');
  assert.equal(key('Escape', { target: field as never }), false, 'nothing to clear');
  draw().onChangeText('hall');
  // Breaks (review of slice 10): Esc in another field, or on the Book, clearing the search and stopped there
  assert.equal(key('Escape'), false);
  assert.equal(key('Escape', { target: { tagName: 'TEXTAREA' } as never }), false);
  assert.equal(draw().value, 'hall');
  assert.equal(key('Escape', { target: field as never }), true, 'in the search itself');
  assert.equal(draw().value, '');
  assert.equal(key('Escape'), false, "Esc with no search is the Book's");
  assert.equal(key('k'), false, 'a plain k is typing');
  known.open('def:rooms/hall.json');
  assert.equal(key('e'), false);
  assert.equal(key('e', { metaKey: true, altKey: true }), false);
  assert.equal(key('e', { ctrlKey: true }), true);
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(
    sent.filter(([p]) => p === '/__author/open'),
    [['/__author/open', { file: 'rooms/hall.json' }]],
  );
});

test("Cmd-Z in a text field is the field's own undo", () => {
  kept.set(
    'loka-build-undo',
    JSON.stringify({
      w: { id: 8, key: 'g', words: 'x', file: 'text.json' },
      end: Date.now() + 60_000,
    }),
  );
  assert.equal(key('z', { metaKey: true, target: { tagName: 'INPUT' } as never }), false);
  assert.equal(key('z', { metaKey: true, shiftKey: true }), false, 'Shift-Cmd-Z is redo, not ours');
});

test('a command is run by its row', () => {
  pick({ kind: 'command', id: 'map-grow', label: '', detail: '' });
  assert.equal(top(), 'map');
});

test('the room commands wait for a selected room on the map', () => {
  const posts = sent.length;
  RUN['map-npc']!();
  assert.equal(top(), 'map');
  assert.equal(sent.length, posts, 'no room selected: no write');
});
test('New npcs makes an NPC', async () => {
  const posts = sent.length;
  RUN['new-npcs']!();
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(
    sent.slice(posts).find(([p]) => p === '/new'),
    ['/new', { kind: 'npcs', name: 'npc_1' }],
  );
});

// Breaks: New world found by its words and its name left to look for, or a world made with no name; the cursor taken again at a later draw.
test('New world asks for its name in the Project panel', async () => {
  const posts = sent.length;
  RUN['new-world']!();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(top(), 'contents');
  const field = () =>
    nodes(sheets.contents!.body('')).find((n) => /new world/.test(n.props?.accessibilityLabel));
  let taken = 0;
  for (const _ of [1, 2]) (field().ref ?? field().props.ref)({ focus: () => taken++ });
  assert.equal(taken, 1);
  const made = sent.slice(posts).filter(([to, body]) => body && /\/(new|world)$/.test(to));
  assert.deepEqual(made, []);
});

// Breaks: with Build off, Cmd-K opening the panel, or Esc, Cmd-Z and Cmd-E taken from the Book.
test("off Build, the keys are the Book's", () => {
  nodes(build.Strip({ children: 'book' }))
    .find((n) => n.type === 'Pressable')
    .props.onPress(); // Build off
  assert.equal(key('k', { metaKey: true }), false);
});

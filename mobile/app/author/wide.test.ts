// Wide layout and Open source (docs/system/book-ui.md, Page and pane, #open-source; slice 6.5a): the
// pane beside the page, and each Open source route sending one /open.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const settle = () => new Promise((r) => setTimeout(r));
const stored = new Map([['loka-build-tab', 'World']]); // a tab left open before this page loaded
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => void stored.set(k, v),
    removeItem: (k: string) => void stored.delete(k),
  },
  addEventListener() {},
  matchMedia: () => ({ matches: false }),
  document: { activeElement: null },
});
const sent: unknown[] = [];
let answer: [number, unknown] = [200, {}];
Object.assign(globalThis, {
  fetch: async (url: string, init?: { body: string }) => {
    sent.push([url, init && JSON.parse(init.body)]);
    return { status: answer[0], json: async () => answer[1] };
  },
});
const { Strip, install, open, altClick, hear } = await import('./build/Build.tsx');
const { Foot } = await import('./build/sheet.tsx');
const { type } = await import('../book/tokens.ts');
const { BUILD, closed, opened, restored, shown, swapped } = await import('./build/build.ts');
const { strip } = await import('./build/source.ts');
const label = (n: any) => n.props?.children?.props?.children;
const press = (all: any[], name: string) =>
  all.find((n) => n.type === 'Pressable' && label(n) === name).props.onPress();

// Breaks: a route sending no /open or two (a relay kept beside the Book's own post, or the
// Book line's own press also firing), Alt-click outside the Book or on touch, a refusal unsaid
// or outliving the next press, or the foot's path drawn in small caps (its case lost).
test('the foot and Alt-click each send one /open; a refusal shows until the next press', async () => {
  let note = '';
  const state = Symbol.for('combat-state');
  const was = (globalThis as any)[state];
  (globalThis as any)[state] = () => [note, (n: string) => (note = n)];
  try {
    const foot = () => nodes(Foot({ file: 'rooms/hall.yaml' }));
    const path = foot().find((n) => n.type === 'Text' && n.props.children === 'rooms/hall.yaml');
    assert.equal(path.props.style.fontFamily, type.small.fontFamily, 'the body face, not caps');
    press(foot(), 'rooms/hall.yaml');
    await settle();
    assert.deepEqual(sent.splice(0), [['/__author/open', { file: 'rooms/hall.yaml' }]]);
    assert.equal(note, '');
    answer = [409, 'no editor set'];
    press(foot(), 'rooms/hall.yaml');
    await settle();
    const said = () => foot().find((n) => n.props?.['aria-live']).props.children;
    assert.equal(said(), 'Not opened: no editor set');
    press(foot(), 'rooms/hall.yaml');
    assert.equal(said(), '', 'the next press clears the refusal');
  } finally {
    (globalThis as any)[state] = was;
  }
  sent.length = 0;

  let stops = 0;
  const line = { key: 'room.hall.title', words: 'Hall' };
  const click = (over: object = {}, inBook = true) =>
    altClick(
      {
        altKey: true,
        target: { closest: (s: string) => (inBook && s === '[data-testid="loka-book"]') || null },
        preventDefault: () => stops++,
        stopPropagation: () => stops++,
        ...over,
      } as never,
      line,
    );
  answer = [404, 'no such key'];
  assert.equal(click(), true);
  await settle();
  assert.deepEqual(sent.splice(0), [['/__author/open', line]]);
  assert.equal(stops, 2, 'the line under the click does not also act');
  assert.equal(strip.note, 'Not opened: no such key');
  assert.equal(click({ altKey: false }), false);
  assert.equal(click({}, false), false, 'outside the Book');
  Object.assign(globalThis, {
    matchMedia: (q: string) => ({ matches: q === '(pointer: coarse)' }),
  });
  assert.equal(click(), false, 'a touch screen');
  Object.assign(globalThis, { matchMedia: () => ({ matches: false }) });
  await settle();
  assert.deepEqual([sent, stops], [[], 2]);
  answer = [200, {}];
});

const api = async (path: string) => [
  200,
  path.startsWith('/line')
    ? { words: 'Hall' }
    : ['/todo', '/journal'].includes(path)
      ? []
      : { map: [] },
];

// Breaks: the pane gone with nothing open or moving the page as things open in it, its place a dialog that takes the
// focus from its tab, two tabs chosen or none, a tab's press leaving a sheet over its place, a check on this page closing
// the pane though it covers no page, a place opened when wide left covering the page once narrowed, or the open tab
// or a place's scroll lost on a reload.
test('beside the page the pane is always there, under the tab it stands on', async () => {
  stored.set(BUILD, '{"on":true}');
  const seen = new Map([[{}, 'room.hall.description']]); // a line on this page
  install({ seen, said: new Map(), redraw() {}, api: api as never });
  Object.assign(globalThis, { innerWidth: 1440 });
  const drawn = () => nodes(Strip({ children: 'book' }));
  const page = () => drawn().find((n) => n.props?.testID === 'loka-book').props.style[0].width;
  const pane = () => drawn().find((n) => ['region', 'dialog'].includes(n.props?.role));
  const chosen = () =>
    ['Project', 'Map', 'Checks'].filter(
      (t) =>
        drawn().find((n) => n.type === 'Pressable' && label(n) === t).props.accessibilityState
          .selected,
    );
  const scrolled = (y: number) =>
    nodes(pane())
      .find((n) => n.props?.onScroll)
      .props.onScroll({ nativeEvent: { contentOffset: { y } } });
  const header = () => nodes(pane()).find((n) => n.props?.accessibilityRole === 'header');
  const is = (role: string, tab: string) => {
    assert.deepEqual([pane().props.role, chosen(), page()], [role, [tab], 768]);
  };
  is('region', 'Map');
  const way = () => nodes(pane()).find((n) => n.props?.accessibilityLabel?.startsWith('Back to '));
  assert.equal(way(), undefined, 'a place beside the page leads back nowhere');
  assert.equal(
    pane().props['aria-label'],
    'Map',
    'called as its tab is, though titled by its level',
  );
  assert.equal(header().props.ref, undefined, 'the focus stays on the tab pressed');
  press(drawn(), 'Project');
  is('region', 'Project');
  const tab = nodes(pane()).find((n) => n.props?.accessibilityState?.selected);
  assert.equal(label(tab), 'World', 'the tab left open comes back');
  press(nodes(pane()), 'Recent');
  assert.equal(stored.get('loka-build-tab'), 'Recent');
  scrolled(60);
  open('add');
  is('dialog', 'Project');
  assert.equal(way().props.accessibilityLabel, 'Back to Project');
  assert.ok(header().props.ref, 'a sheet takes the focus');
  press(drawn(), 'Project');
  is('region', 'Project');
  assert.deepEqual(restored(localStorage), {
    on: true,
    sheets: ['contents'],
    root: 'contents',
    at: { contents: 60 },
  });
  press(drawn(), 'Project');
  is('region', 'Project'); // its own press shuts nothing here
  press(drawn(), 'Checks');
  hear({ text: {}, said: [], placeholders: { 'room.hall.description': [] } } as never);
  nodes(pane())
    .find((n) => n.props?.accessibilityRole === 'link')
    .props.onPress();
  assert.deepEqual(restored(localStorage).sheets, ['checks'], 'a wide check keeps the pane');
  hear({ text: {}, said: [] } as never);

  Object.assign(globalThis, { innerWidth: 390 });
  assert.equal(pane(), undefined, 'narrowed, the page is not covered by the place beside it');
  assert.deepEqual(chosen(), []);
  press(drawn(), 'Map');
  assert.deepEqual([pane().props.role, chosen(), page()], ['dialog', ['Map'], undefined]);
  press(drawn(), 'Map');
  assert.equal(pane(), undefined, 'a second press gives the page back');
  open('checks');
  open('add'); // over a place
  Object.assign(globalThis, { innerWidth: 1440 });
  drawn();
  Object.assign(globalThis, { innerWidth: 390 });
  assert.equal(pane().props['aria-label'], 'Add', 'a sheet being worked in stays through both');
});

// Breaks: beside the page, the focus lost with the sheet Back closes (it stays on what opened it, or, that drawn anew,
// on its place's tab), moved by a press of the tab already open, or lost with the pane as the window narrows.
test('beside the page the focus is never left on something gone', async () => {
  const at: string[] = [];
  const thing = (name: string, isConnected = true) => ({ isConnected, focus: () => at.push(name) });
  const active = (el: object | null) => Object.assign(document, { activeElement: el });
  Object.assign(globalThis, { innerWidth: 1440 });
  stored.set(BUILD, '{"on":true,"sheets":["map"]}');
  install({ seen: new Map(), said: new Map(), redraw() {}, api: api as never });
  const drawn = () => {
    const all = nodes(Strip({ children: 'book' }));
    for (const t of ['Project', 'Map', 'Checks'])
      all.find((n) => n.type === 'Pressable' && label(n) === t).props.ref(thing(t));
    return all;
  };
  const back = () =>
    drawn()
      .find((n) => n.props?.accessibilityLabel?.startsWith('Back to '))
      .props.onPress();
  drawn();
  active(thing('pencil'));
  open('add');
  active(null);
  back();
  assert.deepEqual(at.splice(0), ['pencil']);
  active(thing('a row of the map', false));
  open('add');
  back();
  assert.deepEqual(at.splice(0), ['Map']);
  active(thing('More…', false)); // of Add, gone as Project opens
  open('contents');
  await settle();
  assert.deepEqual(at.splice(0), ['Project']);
  active(thing('tab'));
  press(drawn(), 'Map');
  press(drawn(), 'Project');
  press(drawn(), 'Project');
  await settle();
  assert.deepEqual([at.splice(0), restored(localStorage).sheets], [[], ['contents']]);
  for (const [gone, to] of [
    [true, ['Project']],
    [false, []],
  ] as const) {
    Object.assign(globalThis, { innerWidth: 1440 });
    press(drawn(), 'Project');
    active(thing('focused', !gone));
    Object.assign(globalThis, { innerWidth: 390 });
    drawn();
    await settle();
    assert.deepEqual(at.splice(0), to);
  }
  active(null);
});

// Breaks: Add's More… opening the Story tab, or another.
test("Add's More… opens Project on Contents", () => {
  open('add');
  const drawn = () => nodes(Strip({ children: 'book' }));
  nodes(drawn().find((n) => n.props?.role === 'dialog'))
    .find((n) => n.type === 'Pressable' && words(n) === 'More…')
    .props.onPress();
  assert.deepEqual(restored(localStorage).sheets, ['contents']);
  const pane = drawn().find((n) => n.props?.role === 'dialog');
  const selected = nodes(pane).find((n) => n.props?.accessibilityState?.selected);
  assert.equal(label(selected), 'Contents');
});

// Breaks: low rows under a finger (a tablet's wide window), or high ones left under a mouse.
test('rows are low only under a mouse, beside the page', async () => {
  const { roomy } = await import('./build/pane.tsx');
  const { size } = await import('../book/tokens.ts');
  const [was, media] = [globalThis.document, globalThis.matchMedia];
  let row = '';
  const style = { setProperty: (_: string, v: string) => void (row = v) };
  const set = (fine: boolean) =>
    Object.assign(globalThis, {
      document: { documentElement: { style } },
      matchMedia: (q: string) => ({ matches: q === '(pointer: fine)' && fine }),
    });
  const at = (fine: boolean, wide: boolean) => (set(fine), roomy(wide), row);
  assert.deepEqual([at(true, true), at(false, true), at(true, false)], ['32px', '44px', '44px']);
  assert.equal(size.touch, 44);
  Object.assign(globalThis, { document: was, matchMedia: media });
});

// Breaks: a place (Project, Map, Checks) pushed over a sheet, so Back leads from a tab into what it was opened over;
// one losing its scroll while another is open; the pane empty when wide, or a phone's page covered with nothing open.
test('a place stands alone at the foot, and under every sheet when wide', () => {
  const b = { on: true, sheets: ['room:loft'], at: { 'room:loft': 9, checks: 70 } };
  const map = opened(b, 'map');
  assert.deepEqual(map, { on: true, root: 'map', sheets: ['map'], at: { checks: 70 } });
  assert.deepEqual(swapped(b, 'checks').sheets, ['checks'], 'a jump to one too');
  assert.deepEqual(shown(map, true), ['map']);
  assert.deepEqual(shown(closed(opened(map, 'room:loft')), true), ['map']);
  assert.deepEqual(shown({ on: true }, true), ['map'], 'the Map until one is opened');
  assert.deepEqual(shown({ ...b, root: 'checks' }, true), ['checks', 'room:loft']);
  assert.deepEqual(shown({ ...b, root: 'checks' }, false), ['room:loft']);
  assert.deepEqual(shown({ on: true, root: 'checks' }, false), []);
  const from = (was: string) => restored({ getItem: () => was, setItem() {} });
  assert.deepEqual(
    from('{"on":true,"root":"room:loft"}'),
    { on: true },
    'no sheet but a place is one',
  );
  assert.deepEqual(from('{"on":true,"sheets":["room:loft","map"]}').sheets, ['room:loft']);
});

// Breaks: the page narrowed under a phone's width or past its column while the pane is short of one, or the spine
// jumping as the window grows (audit 2026-12-22: the page's text stood at five places at one size).
test('the spine gives the page its column, then halves the window, and never jumps', async () => {
  const { spine, WIDE } = await import('./build/pane.tsx');
  assert.deepEqual([WIDE, 1100, 1440, 1536, 1920].map(spine), [475, 605, 768, 768, 960]);
  for (let w = WIDE; w < 2600; w++) {
    const step = spine(w + 1) - spine(w);
    assert.ok(step >= 0 && step <= 1 && w - spine(w) >= 389, `${w}`);
  }
});

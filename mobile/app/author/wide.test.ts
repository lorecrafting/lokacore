// Wide layout and Open source (docs/system/book-ui.md, Page and pane, #open-source; slice 6.5a): the
// pane beside the page, and each Open source route sending one /open.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const settle = () => new Promise((r) => setTimeout(r));
const stored = new Map<string, string>();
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
const { Strip, install, open, altClick, hear, sheets } = await import('./build/Build.tsx');
const { known } = await import('./build/known.ts');
const { Foot } = await import('./build/sheet.tsx');
const { type } = await import('../book/tokens.ts');
const { BUILD, closed, laid, opened, restored, swapped, uncovered } =
  await import('./build/build.ts');
const { strip } = await import('./build/source.ts');
const label = (n: any) => n.props?.children?.props?.children;
const press = (all: any[], name: string) =>
  all.find((n) => n.type === 'Pressable' && words(n) === name).props.onPress();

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
    const said = 'For a programmer: rooms/hall.yaml';
    const path = foot().find((n) => n.type === 'Text' && words(n) === said);
    assert.equal(path.props.style.fontFamily, type.small.fontFamily, 'the body face, not caps');
    press(foot(), said);
    await settle();
    assert.deepEqual(sent.splice(0), [['/__author/open', { file: 'rooms/hall.yaml' }]]);
    assert.equal(note, '');
    answer = [409, 'no editor set'];
    press(foot(), said);
    await settle();
    const why = () => foot().find((n) => n.props?.['aria-live']).props.children;
    assert.equal(why(), 'Not opened: no editor set');
    press(foot(), said);
    assert.equal(why(), '', 'the next press clears the refusal');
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

// Breaks: a pane beside the page that nobody asked for, or no way to shut one; the page's width changed as one opens; a
// place a dialog that takes the focus from its tab, two tabs chosen, a tab's press leaving a sheet over its place, a
// check on this page closing the pane though it covers no page, or the open tab or a place's scroll lost on a reload.
test('the page stands alone until a pane is asked for, which the same press shuts', async () => {
  stored.set(BUILD, '{"on":true}');
  const seen = new Map([[{}, 'room.hall.description']]); // a line on this page
  install({ seen, said: new Map(), redraw() {}, api: api as never });
  Object.assign(globalThis, { innerWidth: 1440 });
  const drawn = () => nodes(Strip({ children: 'book' }));
  const page = () => drawn().find((n) => n.props?.style?.width)?.props.style.width;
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
  assert.deepEqual([pane(), chosen(), page()], [undefined, [], 768]);
  press(drawn(), 'Map');
  is('region', 'Map');
  const way = () => nodes(pane()).find((n) => n.props?.accessibilityLabel?.startsWith('Back to '));
  assert.equal(way(), undefined, 'what stands beside the page goes back nowhere');
  press(nodes(pane()), 'Close');
  assert.equal(pane(), undefined);
  press(drawn(), 'Map');
  assert.equal(
    pane().props['aria-label'],
    'Map',
    'called as its tab is, though titled by its level',
  );
  assert.equal(header().props.ref, undefined, 'the focus stays on the tab pressed');
  press(drawn(), 'Project');
  is('region', 'Project');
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
    at: { contents: 60 },
  });
  press(drawn(), 'Project');
  assert.equal(pane(), undefined, 'its own press shuts it');
  press(drawn(), 'Checks');
  hear({
    text: {},
    said: [],
    placeholders: { 'room.hall.description': 'world/hall.md:1' },
  } as never);
  nodes(nodes(pane()).find((n) => n.key?.startsWith('todo ')))
    .find((n) => n.props?.onPress)
    .props.onPress({ stopPropagation() {} });
  assert.deepEqual(restored(localStorage).sheets, ['checks'], 'a wide check keeps the pane');
  hear({ text: {}, said: [] } as never);

  press(drawn(), 'Checks');
  Object.assign(globalThis, { innerWidth: 390 });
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

// Breaks: a thing of Build's drawn in the strip beside the page on a wide window, with another title and ground than the same
// thing has in the room; the list it was opened from gone, or no way back to the room by its name; the Book under it still
// pressed, or walked with the arrow keys, by a player no one sees; a jump to a room, or the room's own page asked for, left
// under it; or a tool that needs the game in sight standing over it.
test('a page of Build’s stands in the Book’s place, and the list beside it', async () => {
  Object.assign(globalThis, { innerWidth: 1440 });
  stored.set(BUILD, '{"on":true}');
  let keyed: ((e: object) => void) | undefined;
  Object.assign(document, { addEventListener: (_: string, run: typeof keyed) => (keyed = run) });
  install({ seen: new Map(), said: new Map(), redraw() {}, api: api as never });
  const drawn = () => nodes(Strip({ children: 'book' }));
  const framed = () => drawn().filter((n) => ['region', 'dialog'].includes(n.props?.role));
  const names = () => framed().map((n) => n.props['aria-label']);
  const book = () => drawn().find((n) => n.props?.testID === 'loka-book').props.inert;
  const way = (i: number) =>
    nodes(framed()[i]).find((n) => n.props?.accessibilityLabel?.startsWith('Back to ')).props;
  const walked = (key = 'ArrowUp') => {
    let stopped = false;
    keyed!({ key, stopPropagation: () => (stopped = true) });
    return !stopped;
  };
  sheets.quest = { title: () => 'The Ring', body: () => null };
  known.here = () => 'hall';
  open('contents');
  assert.deepEqual([names(), book(), walked()], [['Project'], false, true]);
  open('quest:ring');
  assert.deepEqual([names(), book()], [['The Ring', 'Project'], true]);
  assert.deepEqual([walked(), walked('PageDown'), walked('a')], [false, false, true]);
  const title = nodes(framed()[0]).find((n) => n.props?.accessibilityRole === 'header').props;
  assert.match(
    title.style.fontSize,
    /^clamp\(28px, .*, 32px\)$/,
    'the mock’s: 32, and 28 on a phone',
  );
  assert.equal(title.style.textAlign, 'center');
  assert.equal(way(0).accessibilityLabel, 'Back to Page', 'the Book’s page, not the list in sight');
  way(0).onPress();
  assert.deepEqual([names(), book()], [['Project'], false], 'the list stays');
  open('quest:ring');
  open('play');
  assert.deepEqual(
    [names(), book()],
    [['Playtest'], false],
    'a tool is used with the game in sight',
  );
  way(0).onPress();
  assert.deepEqual(names(), ['The Ring', 'Project']);
  press(nodes(framed()[1]), 'Close');
  assert.deepEqual(names(), ['The Ring'], 'the list shuts alone');
  open('contents');
  open('room:hall');
  assert.deepEqual(names(), [], 'the room’s page is the Book’s own');
  Object.assign(globalThis, { innerWidth: 390 });
  open('contents');
  open('quest:ring');
  assert.deepEqual([names(), way(0).accessibilityLabel, walked()], [['The Ring'], 'Back to Project', false]); // prettier-ignore
  open('contents');
  Object.assign(globalThis, { innerWidth: 1440 }); // widened with a place on top: its Close is the pane's alone
  assert.deepEqual(names(), ['The Ring', 'Project']);
  press(nodes(framed()[1]), 'Close');
  assert.deepEqual(names(), ['The Ring']);
  Object.assign(globalThis, { innerWidth: 390 });
  way(0).onPress();
  assert.deepEqual(names(), []);
});

// Breaks: beside the page, the focus lost with the sheet Back closes (it stays on what opened it, or, that drawn anew,
// on its place's tab), or moved by a press of a tab.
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
  await settle();
  assert.deepEqual(at.splice(0), ['pencil']);
  active(thing('a row of the map', false));
  open('add');
  back();
  await settle();
  assert.deepEqual(at.splice(0), ['Map']);
  active(thing('Edit on the map', false));
  open('add');
  open('play');
  press(drawn(), 'Close'); // every sheet, what opened the first gone too
  await settle();
  assert.deepEqual(at.splice(0), ['Map']);
  open('map');
  active(thing('More…', false)); // of Add, gone as Project opens
  open('contents');
  await settle();
  assert.deepEqual(at.splice(0), ['Project']);
  // Breaks (review of #967): what a page was opened from losing the focus as its way back shuts it, with the playtest beside
  // it, or as the page of the room played does
  open('play');
  active(thing('a name on the page'));
  open('quest:ring');
  active(null);
  drawn()
    .find((n) => n.props?.accessibilityLabel === 'Back to Page')!
    .props.onPress();
  await settle();
  assert.deepEqual(at.splice(0), ['a name on the page']);
  active(thing('a name on the page'));
  open('quest:ring');
  open('room:hall');
  await settle();
  assert.deepEqual(at.splice(0), ['a name on the page']);
  // Breaks (loka-336y2): Add or the playtest shut after a page was opened from a line in it, which goes only as it is redrawn
  for (const id of ['add', 'play']) {
    open(id);
    drawn().find((n) => n.type === 'Pressable' && RegExp(id, 'i').test(String(n.key)))!.props.ref(thing(id)); // prettier-ignore
    const line = thing('a line in it');
    active(line);
    open('quest:ring');
    back();
    await settle();
    at.length = 0;
    press(drawn(), 'Close');
    line.isConnected = false;
    await settle();
    assert.deepEqual(at.splice(0), [id]);
  }
  open('contents');
  at.length = 0;
  // Breaks (review of slice 10): Cmd-K's field losing the focus it took to the tab
  active(thing('a room’s title', false));
  open('contents');
  active(thing('the search'));
  await settle();
  assert.deepEqual(at.splice(0), []);
  active(thing('tab'));
  press(drawn(), 'Map');
  press(drawn(), 'Project');
  await settle();
  assert.deepEqual([at.splice(0), restored(localStorage).sheets], [[], ['contents']]);
  active(null);
});

// Breaks: Add's More… leading elsewhere than to every kind's New.
test("Add's More… opens Project", () => {
  open('add');
  const drawn = () => nodes(Strip({ children: 'book' }));
  nodes(drawn().find((n) => n.props?.role === 'dialog'))
    .find((n) => n.type === 'Pressable' && words(n) === 'More…')
    .props.onPress();
  assert.deepEqual(restored(localStorage).sheets, ['contents']);
});

// Breaks: low rows under a finger (a tablet's wide window), or high ones left under a mouse.
test('rows are low only under a mouse, beside the page', async () => {
  const { roomy } = await import('./build/pane.tsx');
  const { size } = await import('../book/tokens.ts');
  const [was, media] = [globalThis.document, globalThis.matchMedia];
  let row = '';
  const style = { setProperty: (k: string, v: string) => void (k === '--loka-row' && (row = v)) };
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

// Breaks: Checks, Map or Project shutting the page being worked in (audit 2026-12-25, finding 1); two of them open at once;
// a full stack losing the page on top; or a reload dropping one.
test('a place keeps the pages open under it, or beside it', () => {
  const b = { on: true, sheets: ['room:loft', 'npc:hob'], at: { 'npc:hob': 9, checks: 70 } };
  assert.deepEqual(opened(b, 'checks').sheets, ['room:loft', 'npc:hob', 'checks']);
  assert.deepEqual(closed(opened(b, 'checks')), b, 'Back is the page, where it was left');
  const wide = opened(b, 'checks', true);
  assert.deepEqual(wide.sheets, ['checks', 'room:loft', 'npc:hob']);
  assert.deepEqual(opened(wide, 'map', true).sheets, ['map', 'room:loft', 'npc:hob'], 'one place');
  assert.deepEqual(opened(opened(b, 'add'), 'map').sheets, ['room:loft', 'npc:hob', 'map']);
  const over = { on: true, sheets: ['contents', 'npc:hob'] };
  assert.deepEqual(
    opened(over, 'contents').sheets,
    ['npc:hob', 'contents'],
    'one it was opened from too',
  );
  const deep = { on: true, sheets: ['checks', 'npc:hob', 'room:loft'] };
  assert.deepEqual(swapped(deep, 'checks').sheets, ['checks'], 'but a jump back is back');
  assert.deepEqual(
    laid(['npc:hob', 'checks']),
    { over: 'npc:hob', beside: 'checks' },
    'the window widened',
  );
  const widened = { on: true, sheets: ['npc:hob', 'map'] };
  assert.deepEqual(uncovered(widened).sheets, ['map'], 'Go there shows the game');
  assert.deepEqual(
    laid(['npc:hob', 'add']),
    { over: undefined, beside: 'add' },
    'a tool is for the Book’s page',
  );
  const full = { on: true, sheets: ['a', 'b', 'c', 'd'] };
  assert.deepEqual(opened(full, 'map').sheets, ['b', 'c', 'd', 'map'], 'the page on top stays');
  const from = (...sheets: string[]) =>
    restored({ getItem: () => JSON.stringify({ on: true, sheets }), setItem() {} }).sheets;
  for (const s of [
    ['room:loft', 'map'],
    ['map', 'room:loft'],
  ])
    assert.deepEqual(from(...s), s, 'a reload keeps it');
});

// Breaks: the page narrower in Build than in play, so its lines turn as Build does; or the pane as wide as leaves the page
// no room at the width it first stands beside it, or pushes it aside in a common window (audit 2026-12-22: five places).
test('the page keeps its width, and from 1440 a pane fits its margin', async () => {
  const { COLUMN, PANE, WIDE } = await import('./build/pane.tsx');
  const { size } = await import('../book/tokens.ts');
  assert.equal(COLUMN, size.column);
  assert.ok(COLUMN + PANE <= WIDE && PANE >= 320 && PANE <= (1440 - COLUMN) / 2);
});

// The Build map (docs/rnd/in-game-builder-mode-2026-11-19.md §4.7, slice 4.2) on the showcase's /story
// map: one level's rooms draw, a tap only selects, Go there starts in the room, ⌃ ⌄ step levels, and a
// drag or zoom keeps the level on screen. The view math itself: kernel/ts/test/map.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { storyMap } from '../../authority/local-story/__tests__/compiled.ts';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { size } from '../book/tokens.ts';
import { BUILD, ink } from './build/build.ts';

const map = storyMap('cartridges/toolbox_showcase');
const kept = new Map([[BUILD, '{"on":true}']]);
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
  addEventListener() {},
});
const build = await import('./build/Build.tsx');
const went: string[] = [];
let here: string | undefined; // the Book's room: unknown until the first page
build.place({
  place: () => ({ steps: [] }),
  here: () => here,
  drop() {},
  back() {},
  goTo: (room: string) => (went.push(room), ''),
} as never);
const api = async (path: string): Promise<[number, any]> =>
  path === '/story' ? [200, { map, files: {} }] : [200, null];
let books = 0; // the Book's redraws
let paints = 0; // a component's own redraws (useState setters; the shim reads this per call)
// as React: a set to the same value redraws nothing
(globalThis as any)[Symbol.for('combat-state')] = (v: unknown) => [
  v,
  (next: unknown) => !Object.is(typeof next === 'function' ? next(v) : next, v) && paints++,
];
build.install({ seen: new Map(), said: new Map(), redraw: () => books++, api } as never);
await new Promise((r) => setTimeout(r)); // the map

const strip = () => nodes(build.Strip({ children: 'book' }));
const sheet = () => [...nodes(build.sheets.map.controls!()), ...nodes(build.sheets.map.body(''))];
const title = () => build.sheets.map.title('');
const named = (n: any[], label: string) =>
  n.find(
    (e) =>
      e.type === 'Pressable' &&
      (e.props.accessibilityLabel ?? e.props.children?.props?.children) === label,
  );
const press = (label: string) => named(sheet(), label).props.onPress();
/** The room boxes drawn, by key (a box's accessible name starts with its key). */
const drawn = () =>
  sheet()
    .filter(
      (e) =>
        e.type === 'Pressable' &&
        e.props.style?.position === 'absolute' &&
        e.props.accessibilityState,
    )
    .map((e) => e.props.accessibilityLabel.split(', ')[0]);
const room = (key: string) =>
  sheet().find((e) => e.props?.accessibilityLabel?.startsWith(`${key}, `)).props;
/** A room's drawn box (its button is the whole cell around it). */
const box = (key: string) => room(key).children.props.style;
/** A room's centre on the ground and its box's width. */
const mid = (key: string) => {
  const c = room(key).style;
  return { x: c.left + c.width / 2, y: c.top + c.height / 2, w: box(key).width };
};
const near = (a: { x: number; y: number; w: number }, b: typeof a, m: string) =>
  assert.deepEqual(
    [a.x, a.y, a.w].map((n) => n.toFixed(3)),
    [b.x, b.y, b.w].map((n) => n.toFixed(3)),
    m,
  );
const ground = () => sheet().find((e) => e.props?.onLayout);
const SIZE = 384;
/** The ground's layout: `w × h` under its rule. */
const laid = (w: number, h = w) => ({
  nativeEvent: { layout: { width: w, height: h + size.rule } },
});

// cartridges/toolbox_showcase/layout.json's z 0, sorted
const LEVEL0 =
  'boar_run carpenter_shop church cliff_path cliff_top crossroads_inn drill_yard farm_kitchen farm_yard fell_gate fell_top gate_yard glade goblin_pit hall_closet hedge_house holding_lane hospice_chapel hospice_court hospice_garden hospice_gate hospice_ward larder midden moot_hall pond pond_deep sea_cave shepherd_hut shore_steps smithy stall still_room the_fold tide_pools tilt_yard timber_yard tollhouse village_green warden_gate withy_ford withy_green withy_hearth withy_ledge withy_road withy_store woodpile woodstore';
const LEVEL1 =
  'crypt_stair golem_yard holding_croft loft mill reading_room wayside_shrine withy_sickroom';

test('Map opens from the Build strip on the current room level; every room there draws once, no other', () => {
  assert.equal(title(), 'Level -3'); // before the Book knows its room: the lowest level
  here = 'crossroads_inn'; // (0, 0, 0)
  named(strip(), 'Map').props.onPress();
  assert.equal(JSON.parse(kept.get(BUILD)!).sheets.at(-1), 'map');
  assert.deepEqual(drawn(), []); // no size yet
  ground().props.onLayout(laid(SIZE));
  assert.equal(title(), 'Level 0');
  assert.equal(drawn().sort().join(' '), LEVEL0);
  // Breaks: ＋ only on a selected room, so a fresh map shows none (F3.1)
  here = 'woodpile'; // the (-9, -9) corner: no exit north, south or west
  const plus = sheet()
    .map((e) => e.props?.accessibilityLabel)
    .filter((l) => l?.startsWith('New room '));
  here = 'crossroads_inn';
  assert.deepEqual(
    plus,
    ['New room north', 'New room south', 'New room west'],
    'with nothing selected, ＋ grows here',
  );
});

// Breaks (last lines): the exits command opening the Map again instead of the selected room's sheet.
// Breaks (loka-hcnlh.131, F3.2): a box or the bar naming the room by its key, not its title.
test('a tap selects and plays nothing; Go there starts in that room, Sheet opens its sheet', async () => {
  room('smithy').onPress();
  assert.deepEqual(went, []);
  assert.deepEqual(
    drawn().filter((k) => room(k).accessibilityState.selected),
    ['smithy'],
  );
  assert.ok(sheet().some((e) => e.type === 'Text' && e.props.children === 'Smithy — selected'));
  const text = (key: string) => room(key).children.props.children?.props.children;
  for (let i = 0; i < 4 && text('smithy') === undefined; i++) press('Zoom in'); // labels from zoom 1
  assert.equal(text('smithy'), 'Smithy', 'its box draws its title, not its key');
  press('Fit');
  press('Go there');
  assert.deepEqual(went, ['smithy']);
  press('Edit');
  assert.equal(JSON.parse(kept.get(BUILD)!).sheets.at(-1), 'room:smithy');
  build.open('map');
  (await import('./build/palette.tsx')).RUN['map-exits']!();
  assert.equal(
    JSON.parse(kept.get(BUILD)!).sheets.at(-1),
    'room:smithy',
    'an exit command: its sheet',
  );
});

test('the least zoom makes a cell a touch target; a level too big for it centres on the selection', () => {
  press('Fit'); // level 0: 13 cells, 384 / 832 under 44 / 64
  const c = mid('smithy'); // the selection, from the tap above: centred
  near(c, { x: SIZE / 2, y: SIZE / 2, w: (48 * 44) / 64 }, 'fit stops at the least zoom');
  assert.equal(room('smithy').style.width, size.touch, 'the button is the cell');
  press('Zoom out');
  near(mid('smithy'), c, 'zoom out stops there too');
  const ring = () => [box('crossroads_inn').borderWidth, box('crossroads_inn').borderColor];
  assert.deepEqual(ring(), [size.speechBar, ink('action')], 'the current room is ringed');
  assert.equal(box('smithy').borderWidth, size.rule);
  room('crossroads_inn').onPress();
  assert.deepEqual(ring(), [size.speechBar, ink('fg')], 'in fg on its selected box');
  const g = ground().props;
  g.onLayout(laid(572)); // 13 cells at 44: no cell round
  press('Fit');
  near(
    mid('crossroads_inn'),
    { x: 286, y: 286, w: 33 },
    'the level without its cell round: centred',
  );
  g.onLayout(laid(660)); // 15 cells at 44: it fits
  press('Fit');
  near(
    mid('crossroads_inn'),
    { x: 330 + 3 * 44, y: 330 + 3 * 44, w: 33 }, // the level's middle is cell (-2.5, -2.5)
    'a level that fits at the least zoom, a cell round it, centres on its middle',
  );
  // Breaks: the fit padding only the selection, so a room selected after it (the walker's order)
  // has its ＋ handles off the ground (woodpile, the (-9, -9) corner: north and west at -53.8).
  room('woodpile').onPress();
  const off = sheet()
    .filter((e) => e.props?.accessibilityLabel?.startsWith('New room '))
    .filter(
      ({ props: { style: r } }) =>
        r.left < 0 || r.top < 0 || r.left + r.width > 660 || r.top + r.height > 660,
    )
    .map((e) => e.props.accessibilityLabel);
  assert.deepEqual(off, [], 'every ＋ handle of a room selected after the fit is on the ground');
  room('crossroads_inn').onPress();
  g.onLayout(laid(SIZE));
});

test('⌃ ⌄ step through the levels, disabled at the top and bottom, hidden on one level', () => {
  press('Level up');
  assert.equal(title(), 'Level 1');
  assert.equal(drawn().sort().join(' '), LEVEL1);
  press('Level up');
  assert.equal(title(), 'Level 2');
  assert.deepEqual(drawn(), ['loft_attic']);
  const off = (label: string) => named(sheet(), label).props.accessibilityState.disabled;
  assert.deepEqual([off('Level up'), off('Level down')], [true, false], 'the top');
  for (let i = 0; i < 5; i++) press('Level down'); // 2 to -3
  assert.equal(title(), 'Level -3');
  assert.deepEqual([off('Level up'), off('Level down')], [false, true], 'the bottom');
  press('Level up');
  press('Level up');
  assert.equal(title(), 'Level -1');
  press('Level up');
  assert.equal(title(), 'Level 0');
});

test('fit, then a far drag and a zoom in, keep one cell of the level on screen', () => {
  press('Fit'); // level 0 spans 13 cells (832 px): the least zoom, 44 / 64
  const t = { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 100, top: 100 }) };
  const at = (x: number) => ({
    nativeEvent: { pointerId: 1, clientX: x, clientY: x },
    target: t,
    currentTarget: t,
  });
  ground().props.onPointerDown(at(0));
  ground().props.onPointerMove(at(10000));
  ground().props.onPointerUp(at(10000));
  // keep: x ≤ 384 - 64z + 576z, so crossroads_inn's centre (32z in) is at 384 + 544z
  assert.equal(mid('crossroads_inn').x.toFixed(2), (384 + 544 * (44 / 64)).toFixed(2)); // 758
  press('Zoom in'); // about the centre, then kept again
  assert.equal(mid('crossroads_inn').x.toFixed(2), (384 + 544 * (55 / 64)).toFixed(2)); // 851.5
});

test('zoom, pinch and wheel act about their point; a room press within slop taps, past it pans', () => {
  press('Fit');
  const c = mid('crossroads_inn');
  const t = { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 100, top: 50 }) };
  const ev = (id: number, x: number, target: object = t) => ({
    nativeEvent: { pointerId: id, clientX: x + 100, clientY: c.y + 50 },
    target,
    currentTarget: t,
  });
  const g = ground().props;
  g.onPointerDown(ev(1, c.x, {})); // on the room
  g.onPointerMove(ev(1, c.x + 10)); // within a tap's slop (11)
  g.onPointerUp(ev(1, c.x + 10));
  room('crossroads_inn').onPress();
  near(mid('crossroads_inn'), c, 'a tap drags nothing');
  assert.ok(
    sheet().some((e) => e.props?.children === 'Crossroads Inn — selected'),
    'and selects',
  );
  g.onPointerDown(ev(1, c.x, {}));
  g.onPointerMove(ev(1, c.x + 11)); // at the slop: a drag
  g.onPointerUp(ev(1, c.x + 11));
  room('smithy').onPress();
  near(mid('crossroads_inn'), { ...c, x: c.x + 11 }, 'a room press that moves pans');
  assert.ok(!sheet().some((e) => e.props?.children === 'Smithy — selected'), 'and selects nothing');
  press('Fit');
  g.onPointerDown(ev(1, c.x));
  g.onPointerMove(ev(3, c.x + 50)); // a pointer not held (a hovering mouse)
  g.onPointerUp(ev(1, c.x));
  near(mid('crossroads_inn'), c, 'only held pointers move the view');
  g.onPointerDown(ev(1, c.x - 10));
  g.onPointerDown(ev(2, c.x + 10));
  g.onPointerMove(ev(1, c.x - 20));
  g.onPointerMove(ev(2, c.x + 20));
  g.onPointerUp(ev(1, c.x - 20));
  g.onPointerUp(ev(2, c.x + 20));
  near(mid('crossroads_inn'), { ...c, w: c.w * 2 }, 'a pinch apart doubles about its midpoint');
  let wheel: (e: object) => void = () => {};
  g.ref({ addEventListener: (t: string, f: typeof wheel) => t === 'wheel' && (wheel = f) });
  wheel({
    preventDefault() {},
    deltaY: -50,
    clientX: c.x + 100,
    clientY: c.y + 50,
    currentTarget: t,
  });
  near(
    mid('crossroads_inn'),
    { ...c, w: c.w * 2 * Math.exp(0.5) },
    'the wheel zooms about the cursor',
  );
  g.onLayout(laid(SIZE));
  near(
    mid('crossroads_inn'),
    { ...c, w: c.w * 2 * Math.exp(0.5) },
    'a same-size layout keeps the view',
  );
  // Breaks: the bar rising under a room just pressed moving every room, or covering the one pressed
  press('Fit');
  room('crossroads_inn').onPress();
  const was = mid('crossroads_inn');
  g.onLayout(laid(SIZE, SIZE - 20));
  near(mid('crossroads_inn'), was, 'a new height moves nothing still in sight');
  g.onLayout(laid(SIZE, was.y));
  near(
    mid('crossroads_inn'),
    { ...was, y: was.y - size.touch / 2 },
    'but keeps the selection in sight',
  );
  g.onLayout(laid(SIZE + 100, was.y));
  assert.equal(mid('crossroads_inn').x, was.x + 50, 'a wider ground grows on both sides');
  g.onLayout(laid(SIZE));
  // Breaks: a room picked on another level moving this one
  press('Level up');
  const mill = mid('mill');
  g.onLayout(laid(SIZE, 1));
  near(mid('mill'), mill, 'the pick is on level 0');
  g.onLayout(laid(SIZE));
  press('Level down');
  press('Fit');
  const f = mid('crossroads_inn');
  press('Zoom in'); // about the ground's centre
  near(
    mid('crossroads_inn'),
    { x: SIZE / 2 + (f.x - SIZE / 2) * 1.25, y: SIZE / 2 + (f.y - SIZE / 2) * 1.25, w: f.w * 1.25 },
    'Zoom in about the centre',
  );
  press('Zoom out');
  near(mid('crossroads_inn'), f, 'Zoom out undoes it');
});

test('a drag, pinch or zoom redraws only the drawing; a level step redraws the Book (its title)', () => {
  const t = { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const ev = (id: number, x: number) => ({
    nativeEvent: { pointerId: id, clientX: x, clientY: x },
    target: t,
    currentTarget: t,
  });
  const g = ground().props;
  const [b0, p0] = [books, paints];
  g.onPointerDown(ev(1, 100));
  g.onPointerMove(ev(1, 120)); // a drag
  g.onPointerDown(ev(2, 200));
  g.onPointerMove(ev(2, 220)); // a pinch
  g.onPointerUp(ev(1, 120));
  g.onPointerUp(ev(2, 220));
  press('Zoom in');
  press('Fit');
  assert.deepEqual([books - b0, paints - p0], [0, 4]);
  press('Level up');
  assert.equal(books - b0, 1);
  press('Level down');
});

// Breaks: a level opening too small to read a name (audit 2026-12-22), or one that fits larger opened smaller.
test('a level opens where its names can be read, on the current room; Fit shows it all', () => {
  press('Level up'); // level 1: 9 by 9 cells with its cell round, over 384 at 64
  press('Level down');
  room('crossroads_inn').onPress();
  press('Level up');
  press('Level down');
  near(mid('crossroads_inn'), { x: SIZE / 2, y: SIZE / 2, w: 96 }, 'at twice the size, centred');
  const name = () => room('village_green').children.props.children?.props;
  assert.deepEqual([name().children, name().numberOfLines], ['Low Wardle Green', 3]);
  press('Fit');
  assert.equal(box('crossroads_inn').width, 33, 'the least zoom');
  assert.equal(name(), undefined, 'too small to read: none');
});

test('Go there lets the map follow the current room again, refitted to the level it reaches', () => {
  press('Level down'); // stepped: level -1
  room(drawn()[0]).onPress();
  press('Go there');
  here = 'mill'; // (level 1): the Book took the stairs
  assert.equal(title(), 'Level 1');
  assert.deepEqual(
    drawn().filter((k) => room(k).accessibilityLabel.endsWith(', here')),
    ['mill'],
  );
  // level 1 is 7 cells wide, 9 with its cell round: past 384 at 44, so centred on the current room
  near(mid('mill'), { x: SIZE / 2, y: SIZE / 2, w: 96 }, 'opened on the current room');
});

// Breaks (loka-hcnlh.131, F14.3): an unwritten title showing as `~`, or as a bare key, on its chip or the bar.
test('a stepped level that loses its rooms falls back; an unplaced room selects from its chip; a vanished one clears', async () => {
  const { known } = await import('./build/known.ts');
  const all = known.rooms;
  press('Level up'); // from mill's level 1
  assert.equal(title(), 'Level 2');
  const smithy = all.find((r) => r.key === 'smithy')!;
  known.rooms = [
    ...all.filter((r) => r.key !== 'loft_attic'),
    { ...smithy, key: 'nowhere', title: '~', at: undefined },
  ];
  assert.equal(title(), 'Level 1');
  press('nowhere · unwritten');
  assert.equal(
    sheet().find((e) => e.key === 'unplaced nowhere').props.accessibilityState.selected,
    true,
  );
  const bar = () =>
    sheet().some(
      (e) => e.type === 'Text' && e.props.children === 'nowhere · unwritten — tap an empty cell',
    );
  assert.ok(bar());
  const order = sheet().map((e) => e.key ?? e.props?.children);
  assert.ok(
    order.indexOf('nowhere · unwritten — tap an empty cell') < order.indexOf('unplaced nowhere'),
    'the bar first',
  );
  known.rooms = all.filter((r) => r.at?.z === 0);
  assert.equal(named(sheet(), 'Level up'), undefined, 'one level: no ⌃ ⌄');
  press('Fit'); // no selection now, the current room (mill) off the level: the level's middle, -3
  near(mid('crossroads_inn'), { x: 192 + 3 * 44, y: 192 + 3 * 44, w: 33 }, 'centred on no room');
  known.rooms = all.filter((r) => r.at?.z === 0 || r.at?.z === 1);
  assert.ok(named(sheet(), 'Level up'), 'two levels: ⌃ ⌄');
  const ink = (label: string) => named(sheet(), label).props.children.props.style.transform[0];
  assert.deepEqual(ink('Zoom out'), { translateY: 0 }, 'only the chevrons are nudged');
  known.rooms = all;
  assert.ok(!bar());
});

test('an exit runs box edge to box edge, seen through a room between its two rooms', async () => {
  const { known } = await import('./build/known.ts');
  const all = known.rooms;
  const r = (key: string, x: number, exits: object[]) => ({
    ...all[0]!,
    key,
    at: { x, y: 0, z: 0 },
    exits,
  });
  known.rooms = [
    r('a', 0, [{ dir: 'east', to: 'b' }]),
    r('m', 1, []),
    r('b', 2, [{ dir: 'west', to: 'a' }]),
  ];
  const n = sheet();
  const at = n.findIndex((e) => e.props?.pointerEvents === 'none');
  const line = n[at].props.style;
  const [a, b] = [mid('a'), mid('b')];
  assert.deepEqual(
    [line.left + line.width / 2, line.top + line.height / 2, line.width].map((v) => v.toFixed(3)),
    [(a.x + b.x) / 2, a.y, b.x - a.x - a.w].map((v) => v.toFixed(3)),
    'centred between the rooms, from the right edge of a to the left edge of b',
  );
  assert.deepEqual([line.height, line.backgroundColor], [size.rule, ink('dim')], "Map's line");
  assert.ok(
    at < n.findIndex((e) => e.props?.accessibilityLabel?.startsWith('m, ')),
    'under the middle box, so it strikes out no name',
  );
  assert.equal(box('m').backgroundColor, undefined, 'and seen through it: it hides no line');
  known.rooms = all;
});

// Breaks: a focused room taking no map keys (a click on a room leaves the arrows dead), Enter on a
// focused room also running the ground's select, or Join… left open taking arrows.
test("the ground's keys: a focused room keeps Enter, takes arrows; an open Join… takes no arrow", async () => {
  const { known } = await import('./build/known.ts');
  const all = known.rooms;
  known.rooms = [0, 1].map((x) => ({
    ...all[0]!,
    key: `r${x}`,
    ref: `r${x}`,
    at: { x, y: 0, z: 0 },
    exits: [],
  }));
  const t = { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const held = {
    nativeEvent: { pointerId: 1, clientX: 0, clientY: 0 },
    target: {},
    currentTarget: t,
  };
  ground().props.onPointerDown(held); // a fresh press: an earlier test's pan is over
  ground().props.onPointerCancel(held);
  room('r0').onPress();
  const selectedNow = () => drawn().filter((k) => room(k).accessibilityState.selected);
  const node = {};
  let keyed: (e: object) => void = () => {};
  const el = { addEventListener: (t: string, f: typeof keyed) => t === 'keydown' && (keyed = f) };
  ground().props.ref(el);
  assert.equal((el as { tabIndex?: number }).tabIndex, 0, 'a click on the ground focuses it');
  let taken = false;
  const arrow = (target: object, key = 'ArrowRight') =>
    keyed({
      key,
      target,
      currentTarget: node,
      preventDefault: () => void (taken = true),
      stopPropagation() {},
    });
  arrow({}); // on a focused room
  assert.deepEqual(selectedNow(), ['r1'], 'an arrow on a focused room moves the selection');
  taken = false;
  arrow({}, 'Enter');
  arrow({}, ' ');
  assert.equal(taken, false, "a focused room's Enter and Space are its own press");
  press('Join…');
  arrow(node, 'ArrowLeft');
  assert.deepEqual(selectedNow(), ['r1'], 'Join… stays on the selection');
  press('Cancel');
  arrow(node, 'ArrowLeft');
  assert.deepEqual(selectedNow(), ['r0'], 'the ground itself moves it');
  known.rooms = all;
});

// Breaks: a control showing only its glyph, its name never shown to the eye (F3.3)
test('a held, hovered or focused control shows its name; letting go clears it', () => {
  const tip = () => sheet().some((e) => e.type === 'Text' && e.props.children === 'Zoom out');
  const out = named(sheet(), 'Zoom out').props;
  out.onHoverIn();
  assert.ok(tip(), 'hover names it');
  out.onPressOut(); // a web click while hovered
  assert.ok(tip(), "a click keeps a hover's name");
  out.onHoverOut();
  assert.ok(!tip(), 'and leaving clears it');
  out.onLongPress();
  assert.ok(tip(), 'a long press names it (touch)');
  out.onPressOut();
  assert.ok(!tip(), 'letting go of a hold clears it');
  out.onFocus();
  assert.ok(tip(), 'focus names it (keyboard)');
  out.onBlur();
  assert.ok(!tip());
});

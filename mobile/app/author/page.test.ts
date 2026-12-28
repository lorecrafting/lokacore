// size: allow 542, every case drives the one page and server this file stands in
// Build's page hooks (build/page.ts; docs/rnd/in-game-builder-mode-2026-11-19.md decision 5, slice
// 6.4) on a stand-in document: a double-click outside Build opens a line's field, the walk keys
// step through Build's lines, and the Book's palette stays set as the --loka-<role> variables.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { color } from '../book/tokens.ts';

const KEY = 'room.loft.description';
const listeners = new Map<string, (e: object) => void>();
const vars = new Map<string, string>();
const sent: [string, any][] = [];
let repaint = () => {}; // the MutationObserver's callback: the page changed
let paper = 'rgb(235, 230, 215)'; // the Book page's computed background
let focused: object | undefined;
let on = false;
let coarse = false;
let reply: (path: string) => [number, object] | undefined = () => undefined; // else 200
let down = false; // the dev server rebooting: every fetch rejects
let asked: string | undefined; // the world the last request named
let named: string | null = null; // the world the server has open, on its answers
let held: Promise<void> | undefined; // an /edit answered only when released
const body = { parentElement: null };
Object.assign(globalThis, {
  HTMLElement: class {},
  document: {
    body,
    get activeElement() {
      return focused;
    },
    documentElement: { style: { setProperty: (k: string, v: string) => vars.set(k, v) } },
    head: { append() {} },
    createElement: () => ({ remove() {} }),
    addEventListener: (name: string, run: (e: object) => void) => listeners.set(name, run),
    removeEventListener: (name: string) => listeners.delete(name),
    querySelector: () => body,
    querySelectorAll: () => [body],
  },
  getComputedStyle: () => ({ backgroundColor: paper }),
  matchMedia: () => ({ matches: coarse }),
  requestAnimationFrame: (run: () => void) => setTimeout(run),
  cancelAnimationFrame: clearTimeout,
  MutationObserver: class {
    constructor(run: () => void) {
      repaint = run;
    }
    observe() {}
    disconnect() {}
  },
  fetch: async (path: string, init?: { body?: string; headers?: Record<string, string> }) => {
    asked = init?.headers?.['x-loka-world'];
    if (path.includes('/edit')) await held;
    if (down) throw new TypeError('Failed to fetch');
    sent.push([path.split('?')[0], init?.body && JSON.parse(init.body)]);
    const [status, given] = reply(path) ?? [200];
    if (given) return { status, json: async () => given };
    const answer = path.startsWith('/__author/line')
      ? { file: 'world/loft.md', line: 4, was: 'A low loft.', words: 'A low loft.' }
      : { id: 1 };
    return { status, json: async () => answer, headers: { get: () => named } };
  },
});
const { opened, plays } = await import('./build/formwrite.ts');
const { api, start } = await import('./build/page.ts');
const { attach, boxes, changed, go, line, shut } = await import('./build/field.tsx');
const { badge } = await import('./build/build.ts');
const { strip } = await import('./build/source.ts');
const seen = new Map([
  ['A low loft.', KEY],
  ['~', 'room.hut.description'],
  ['~\u200c', 'room.shed.description'],
]);
const said = new Map([[KEY, 'A low loft.']]);
let redrawn = () => {}; // a test reads the render a redraw produces, not one the harness adds
attach({
  on: () => on,
  seen,
  said,
  redraw: () => redrawn(),
  focus() {},
  commit() {},
  api,
  wrote() {},
});
const stop = start();
beforeEach(() => boxes.clear()); // each test draws its own page: a line it leaves is not unmounted
const tick = () => new Promise((r) => setTimeout(r));
/** A page element as the browser hands it: an HTMLElement, a text field by its tag. */
const el = (o: object) => Object.assign(new (globalThis as any).HTMLElement(), { tagName: 'P' }, o);
const key = (k: string, target = el({})) => ({
  ...{ key: k, metaKey: false, ctrlKey: false, altKey: false, target },
});
const text = (p: { children?: unknown }) => JSON.stringify(p.children);
const box = (i: number) => ({
  i,
  focus() {
    focused = this;
  },
  scrollIntoView() {},
  compareDocumentPosition: (o: { i: number }) => (o.i > i ? 4 : 2),
  getBoundingClientRect: () => ({ height: 20 }),
});

// Breaks: line() drawing nothing outside Build (the double-click opens a field no line shows),
// opens() not called from the document's dblclick, or the field's Enter sending no /edit or two.
test('a double-click outside Build opens the line, and its Enter sends one /edit', async () => {
  const words = el({ textContent: 'A low loft.', parentElement: body });
  listeners.get('dblclick')!({ target: el({ textContent: 'A', parentElement: words }) });
  await tick();
  assert.deepEqual(
    sent.map(([p]) => p),
    ['/__author/line'],
  );
  const input = nodes(line({ children: 'A low loft.' }).children).find(
    (n) => n.type === 'TextInput',
  );
  assert.ok(input, 'outside Build the opened line draws no field');
  input.props.onChangeText('A high loft.');
  input.props.onSubmitEditing();
  await tick();
  assert.equal(sent.filter(([p]) => p === '/__author/edit').length, 1);
  shut();
});

// Breaks: a fetch that never answers
// taken as a line (an unhandled rejection, the field left shut with nothing said, or a tap that
// cannot read it again); a save that never answers closing the field with nothing said; or words
// typed while a save is out lost (the field not read-only while it saves).
test('a read or save the server never answered says so; the field is read-only while it saves', async () => {
  on = true;
  let release = () => {};
  try {
    const drawn = () => line({ children: 'A low loft.' });
    down = true;
    drawn().onPress!({} as never);
    await tick();
    assert.match(text(drawn()), /did not answer/, 'a refused read said nothing');
    down = false;
    drawn().onPress!({} as never);
    await tick();
    const input = () => nodes(drawn().children).find((n) => n.type === 'TextInput');
    assert.ok(input(), 'a second tap did not read the line again');
    assert.notEqual(input().props.editable, false, 'read-only before any save');
    input().props.onChangeText('A high loft.');
    held = new Promise((r) => (release = r));
    let drew: unknown = 'no redraw';
    redrawn = () => (drew = input()?.props.editable);
    input().props.onSubmitEditing();
    await tick();
    assert.equal(drew, false, 'the field took words while its save was out');
    down = true; // the server goes down before the held save answers
    release();
    await tick();
    held = undefined;
    assert.match(text(drawn()), /did not answer/, 'a save that never answered said nothing');
    assert.notEqual(
      input()?.props.editable,
      false,
      'the field shut, or stayed read-only, after it',
    );
  } finally {
    release(); // a failed assertion must not leave later saves waiting on `held`
    redrawn = () => {};
    held = undefined;
    down = false;
    shut();
    on = false;
  }
});

// Breaks: page.ts `lineAt` miscounting the line the selected word starts on (off by one, or 0), so
// a double-click on a `.cut` page's third line opens, then saves over, another line.
test("a double-click on a many-line page's third line opens that line", async () => {
  const PAGE = 'scene.dawn.steps.0.text';
  const LINES = ['Mist rises.', 'A bell rings.', 'The road waits.'];
  const WORDS = LINES.join('\n');
  seen.set(WORDS, PAGE);
  said.set(PAGE, WORDS);
  const words = { data: WORDS }; // the page's one text node: the double-click picked `road`
  const doc = (globalThis as any).document;
  doc.getSelection = () => ({
    rangeCount: 1,
    getRangeAt: () => ({ startContainer: words, startOffset: WORDS.indexOf('road') }),
  });
  let end = 0;
  doc.createRange = () => ({
    selectNodeContents() {},
    setEnd: (_: object, at: number) => void (end = at),
    toString: () => WORDS.slice(0, end),
  });
  let asked = '';
  reply = (path) => ((asked = path), undefined);
  const page = el({
    textContent: WORDS,
    parentElement: body,
    contains: (n: object) => n === words,
  });
  listeners.get('dblclick')!({ target: page });
  await tick();
  assert.equal(new URL(asked, 'http://x').searchParams.get('words'), LINES[2]);
  shut();
  reply = () => undefined;
  delete doc.getSelection;
  delete doc.createRange;
});

// Breaks: a double-click picking a word inside a text field, or on a phone (no double-click to
// mean "edit"), opening the line under it.
test('a double-click in a text field, or with a coarse pointer, opens nothing', async () => {
  const before = sent.length;
  const parentElement = el({ textContent: 'A low loft.', parentElement: body });
  listeners.get('dblclick')!({ target: el({ tagName: 'INPUT', textContent: 'A', parentElement }) });
  coarse = true;
  listeners.get('dblclick')!({ target: el({ textContent: 'A', parentElement }) });
  coarse = false;
  await tick();
  assert.equal(sent.length, before);
});

// Breaks: a title two keys draw alike opening one key's field (Enter would write the other key's
// line), or opening nothing with no word why.
test('words two keys draw alike open no field and say why under the line', async () => {
  said.set('item.oar.short', 'The lost oar').set('quest.oar.title', 'The lost oar');
  const before = sent.length;
  listeners.get('dblclick')!({ target: el({ textContent: 'The lost oar', parentElement: body }) });
  await tick();
  assert.equal(sent.length, before, 'no /line asked for either key');
  assert.match(text(line({ children: 'The lost oar' })), /Not a line of words\./);
  shut();
  said.delete('item.oar.short');
  said.delete('quest.oar.title');
});

// Breaks: a field open off Build missing the notice when its file changes under it, or a change
// to another file re-asking its line.
test("a change to the open field's file opens the notice unasked; another file's does not", async () => {
  const words = el({ textContent: 'A low loft.', parentElement: body });
  listeners.get('dblclick')!({ target: words });
  await tick();
  const asked = () => sent.filter(([p]) => p === '/__author/line').length;
  const before = asked();
  changed([{ file: 'world/barn.md' }]);
  await tick();
  assert.equal(asked(), before, 'another file asks nothing');
  changed([{ file: 'world/loft.md' }]); // its line as the field opened on it: a save's own echo
  await tick();
  assert.doesNotMatch(text(line({ children: 'A low loft.' })), /Changed on disk/);
  reply = (path) =>
    path.startsWith('/__author/line')
      ? [200, { file: 'world/loft.md', line: 4, was: 'A tall loft.', words: 'A tall loft.' }]
      : undefined;
  changed([{ file: 'world/loft.md' }]);
  await tick();
  reply = () => undefined;
  assert.equal(asked(), before + 2);
  const drawn = text(line({ children: 'A low loft.' }));
  assert.match(drawn, /Changed on disk since you opened it\. A tall loft\./);
  assert.match(drawn, /Keep mine/);
  shut();
});

// Breaks: a Checks row whose /open is refused (the page is behind the compile) doing nothing
// silently.
test('a Checks row whose line /open refuses says why', async () => {
  reply = (path) => (path.startsWith('/__author/open') ? [404, { kept: [] }] : undefined);
  let note = '';
  assert.equal(
    go('room.gone.description', (n) => (note = n)),
    false,
  );
  await tick();
  reply = () => undefined;
  assert.equal(note, 'Out of date: this line changed since the last compile.');
});

// Breaks: the palette setter dropped or run only in Build: ink() falls back to its light colour,
// so Build's sheets read light ink on the night page.
test('at night the --loka-<role> variables take the night palette', async () => {
  paper = 'rgb(16, 21, 30)'; // the dark page, #10151e
  repaint();
  await tick();
  assert.equal(vars.get('--loka-fg'), color.dark.fg);
  assert.notEqual(color.dark.fg, color.light.fg);
});

// Breaks (audit 2026-12-25, findings 7 and 9): Escape leaving a line's tray open, shutting it with the picker inside it, or
// dropping what was typed; Enter or Escape leaving the focus on nothing; a box on the Book's own page taken for one in a tray.
test('Enter and Escape leave a box in a tray for the pencil of its line', async () => {
  const at: string[] = [];
  const line = { querySelector: () => ({ focus: () => at.push('pencil') }) };
  const field = (box?: string) =>
    Object.assign(new (globalThis as any).HTMLElement(), {
      ...{ tagName: 'INPUT', dataset: { box }, closest: () => line },
      blur: () => (at.push('written'), (focused = undefined)),
    });
  const press = async (key: string, target: object) => {
    focused = target;
    listeners.get('keydown')!({ key, target, stopPropagation() {} });
    if (key === 'Enter') setTimeout(() => (focused = undefined)); // react-native-web leaves a one-line box a turn later
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r));
    return at.splice(0);
  };
  const open = () => [...opened].filter((k) => /^(say|tray) /.test(k));
  for (const k of ['tray a', 'say b']) opened.add(k);
  assert.deepEqual(
    [await press('Escape', field('x')), open()],
    [['written', 'pencil'], ['tray a']],
  );
  assert.deepEqual([await press('Escape', field()), open()], [[], ['tray a']], "the page's own");
  assert.deepEqual([await press('Escape', field('x')), open()], [['written', 'pencil'], []]);
  assert.deepEqual(await press('Escape', field('x')), [], 'nothing is open');
  assert.deepEqual(await press('Enter', field('x')), ['pencil']);
});

// Breaks: a walk key off Build focusing a line that takes none.
test('outside Build a walk key moves nothing', () => {
  on = false;
  line({ children: '~' }).ref(box(0));
  const was = focused;
  listeners.get('keydown')!(key(']'));
  assert.equal(focused, was);
});

// Breaks: `]` stepping through every line or in draw order rather than page order, the walk
// landing nowhere (no focus, so Enter opens nothing).
test('`]` lands on the next unwritten line in page order', () => {
  on = true;
  const [low, hut, shed] = [box(0), box(2), box(1)]; // drawn in another order than the page's
  line({ children: 'A low loft.' }).ref(low);
  line({ children: '~' }).ref(hut);
  line({ children: '~\u200c' }).ref(shed);
  listeners.get('keydown')!(key(']'));
  assert.equal(focused, shed);
  listeners.get('keydown')!(key(']'));
  assert.equal(focused, hut);
  listeners.get('keydown')!(key('}'));
  assert.equal(focused, low, '`}` steps through written lines too, wrapping');
});

// Breaks: `here` counting every unwritten key (the total's), a key `seen` binds but no line draws
// (an item's name off the page), or only the lines `]` walks (a choice's label, a title, a link's
// name, an open field's line); or recounted (the strip redrawn) on a walk step, an open or a Cancel
// rather than when the page's lines change.
test("Checks' `here` counts the page's unwritten keys, recounted only when its lines change", async () => {
  on = true;
  let redraws = 0;
  const redraw = strip.redraw;
  strip.redraw = () => void redraws++;
  const m = {
    placeholders: Object.fromEntries(
      ['room.hut.description', 'room.shed.description', 'room.cellar.description']
        .concat(['room.hut.title', 'npc.ann.name', 'item.axe.name', 'dialogue.d.choices.c.label'])
        .map((k) => [k, '']),
    ),
  };
  const bound: [string, string][] = [
    ['~\u200b', 'dialogue.d.choices.c.label'],
    ['~\u200c\u200c', 'room.cellar.description'],
    ['~\u200b\u200b', 'room.hut.title'],
    ['~\u200b\u200b\u200b', 'npc.ann.name'],
    ['~\u200c\u200c\u200c', 'item.axe.name'], // bound by the state's words, drawn by no line
  ];
  bound.forEach(([w, k]) => seen.set(w, k));
  const [low, hut, shed, label, cellar, title, ann] = [
    line({ children: 'A low loft.' }),
    line({ children: '~' }),
    line({ children: '~\u200c' }),
    line({ children: '~\u200b' }),
    line({ children: '~\u200c\u200c' }),
    line({ children: '~\u200b\u200b', accessibilityRole: 'header' }),
    line({ children: '~\u200b\u200b\u200b', onPress() {} }),
  ];
  const shedBox = box(2);
  [low, hut, shed, label, title, ann].forEach((l, i) => l.ref(i === 2 ? shedBox : box(i)));
  const settle = async () => (repaint(), await tick());
  await settle();
  const here = 'Checks · 7 unwritten · 5 here';
  assert.equal(badge(m, strip.drawn), here);
  const before = redraws;
  listeners.get('keydown')!(key(']'));
  await settle();
  hut.onPress!({} as never);
  await tick();
  const open = line({ children: '~' }); // the field, drawn in the line's place
  const opened = box(1);
  hut.ref(null);
  open.ref(opened);
  await settle();
  for (let i = 0; i < 2; i++) (listeners.get('keydown')!(key(']')), assert.equal(focused, shedBox)); // no title, name or field
  assert.equal(badge(m, strip.drawn), here, 'an open unwritten field still counts');
  shut();
  open.ref(null);
  hut.ref(box(1));
  await settle();
  assert.equal(redraws, before, 'a walk step, an open or a Cancel recounts nothing');
  shed.ref(null); // another line in its place: as many keys, not the same ones
  cellar.ref(box(4));
  await settle();
  assert.equal(redraws, before + 1);
  const { drafts } = await import('./build/formwrite.ts');
  drafts.set('items/rope.json:["grams"]', '-1'); // a field left refused: the strip tells of it, and once
  for (let i = 0; i < 2; i++) await settle();
  assert.equal(redraws, before + 2);
  drafts.clear();
  title.ref(null); // a line the page no longer draws, its words still bound
  await settle();
  assert.equal(badge(m, strip.drawn), 'Checks · 7 unwritten · 4 here');
  [low, hut, label, cellar, ann].forEach((l) => l.ref(null));
  bound.forEach(([w]) => seen.delete(w));
  low.ref(box(0));
  strip.redraw = redraw;
  on = false;
});

// Breaks (loka-hcnlh.150): two lines drawing one key sharing one box, so one's unmount drops the
// key although the other, not redrawn (as a memoized line is not), still draws it: `here` stops
// counting it and `]` skips it.
test("a line's unmount leaves the key another line still draws counted and walked", async () => {
  on = true;
  const m = { placeholders: { 'room.hut.description': '' } };
  const [gone, kept] = [line({ children: '~' }), line({ children: '~' })];
  const twin = box(1);
  gone.ref(box(0));
  kept.ref(twin);
  gone.ref(null); // `kept` is not drawn again, so its ref is not called again
  repaint();
  await tick();
  assert.equal(badge(m, strip.drawn), 'Checks · 1 unwritten · 1 here');
  focused = undefined;
  listeners.get('keydown')!(key(']'));
  assert.equal(focused, twin);
  kept.ref(null);
  repaint();
  await tick();
  assert.equal(badge(m, strip.drawn), 'Checks · 1 unwritten', 'the last line gone');
  on = false;
});

// Breaks: the page swallowing a browser key with nothing to hand it to (loka-hcnlh.35 S1).
test("with Build off, Ctrl-K and Cmd-. stay the browser's", () => {
  on = false;
  let prevented = false;
  for (const k of ['k', '.'])
    listeners.get('keydown')!({
      ...key(k),
      ctrlKey: true,
      preventDefault: () => (prevented = true),
    });
  assert.equal(prevented, false);
});

// Breaks: stop() leaving a frame asked for, which repaints after it, or the page's `here` on the strip.
test('a stop cancels the frame already asked for', async () => {
  line({ children: 'A low loft.' }).ref(box(0)); // a page that draws a key
  paper = 'rgb(16, 21, 30)'; // its own dark page, so it runs alone too (loka-hcnlh.149)
  repaint();
  await tick();
  assert.ok(strip.drawn.size);
  assert.equal(vars.get('--loka-fg'), color.dark.fg);
  paper = 'rgb(235, 230, 215)'; // the day page: a repaint would set the light ink
  repaint();
  stop();
  assert.equal(strip.drawn.size, 0);
  await tick();
  assert.equal(vars.get('--loka-fg'), color.dark.fg);
});

// Breaks: stop() leaving `frame` set, so no frame is asked for after a restart and the palette stays.
test('after a stop and a new start, a repaint still sets the palette', async () => {
  const again = start();
  paper = 'rgb(235, 230, 215)'; // back to the day page
  repaint();
  await tick();
  assert.equal(vars.get('--loka-fg'), color.light.fg);
  again();
});

// Breaks: a page still showing the farm, its server switched to the mill, writing a line's words or a sheet's
// field with no world named, so in whichever is open; or, a reload later, a mill that does not compile
// kept from being mended in its sheets.
test('a request names the world it is of', async () => {
  const of = async (path: string, sent?: object, world?: string) => {
    await api(path, sent, world);
    return asked;
  };
  plays('farm');
  assert.equal(await of('/edit', {}), 'farm'); // before any answer named one
  named = 'mill';
  assert.equal(await of('/todo'), undefined); // a read may learn which
  assert.equal(await of('/change', {}), 'mill');
  assert.equal(await of('/edit', {}, 'farm'), 'farm'); // a Book line
  named = 'farm';
  await api('/todo');
  assert.equal(await of('/change', {}), 'mill'); // the sheets were drawn from the mill
});

// Breaks (final review F20): a stopped author server leaving the page looking as ever, or still said once it answers.
test('the strip says a stopped server until it answers again', async (t) => {
  const { DOWN } = await import('./build/known.ts');
  const { strip } = await import('./build/source.ts');
  const was = reply;
  t.after(() => void (reply = was));
  reply = () => [502, {}];
  await api('/todo');
  assert.equal(strip.note, DOWN);
  reply = () => [200, {}];
  await api('/todo');
  assert.equal(strip.note, '');
  strip.note = 'Not opened: no such key'; // another's stays
  await api('/todo');
  assert.equal(strip.note, 'Not opened: no such key');
  strip.note = '';
});

// Breaks: a call nothing answered said with no way to start the server, or as a server that has stopped (a phone may have
// lost its network); the words typed lost with it, or its Try again sending nothing.
test('a call nothing answered says what may be done, and keeps the words', async (t) => {
  t.after(() => ((down = on = false), (named = null), shut()));
  [on, named] = [true, 'cartridges/mill'];
  await api('/todo');
  const drawn = () => line({ children: 'A low loft.' });
  const input = () => nodes(drawn().children).find((n) => n.type === 'TextInput')!;
  drawn().onPress!({} as never);
  await tick();
  input().props.onChangeText('A dry loft.');
  down = true;
  input().props.onSubmitEditing();
  await tick();
  const why =
    'Build’s server did not answer. If it has stopped, start it in a terminal: bin/author.sh cartridges/mill';
  assert.equal(strip.note, why);
  assert.ok(text(drawn()).includes(`Not saved, and kept here. ${why}`), text(drawn()));
  assert.equal(input().props.defaultValue, 'A dry loft.');
  down = false;
  nodes(drawn().children)
    .find((n) => n.props?.children === 'Try again')!
    .props.onPress();
  await tick();
  assert.deepEqual([sent.at(-1)![0], sent.at(-1)![1].words], ['/__author/edit', 'A dry loft.']);
  assert.equal(strip.note, '');
});

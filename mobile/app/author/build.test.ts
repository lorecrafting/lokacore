// size: allow 677, the strip, sheets, Checks count, timing and keep-my-place cases share one mocked Build module state
// Build mode (docs/system/book-ui.md#author-mode; slice 1.2): the toggle leaves the game alone,
// and the builder state a compile's reload restores. The auto-hold: hold.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { elapsedHost } from '../../authority/local-story/__tests__/elapsed-host.test.ts';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins Build.tsx draws with
import {
  badge,
  BUILD,
  checks,
  closed,
  count,
  keep,
  opened,
  refusal,
  restored,
  said,
  swapped,
  toggled,
} from './build/build.ts';
import { named, type Step } from './place.ts';
import { cheatIntent } from './cheat.ts';

const store = (entries: Record<string, string> = {}) => {
  const m = new Map(Object.entries(entries));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    others: () => [...m].filter(([k]) => k !== BUILD),
  };
};

// Breaks: the Build switch reaching the game or its neighbours' keys (the place a reload replays),
// keeping a sheet open after Build is left, the strip not saying how many compiles wait, or a saved
// sheet with no body drawn as an empty cover over the Book; a reload dropping the Undo chip, or leaving Build keeping it.
test('the Build switch changes no game state; the strip says what the Hold parks', async () => {
  const { Strip, hear, install, sheets } = await import('./build/Build.tsx');
  const { hold } = await import('./build/hold.ts');
  const host = elapsedHost();
  const s = store({ 'loka-place': '{"hash":"h","steps":[]}' });
  Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true });
  try {
    host.game.invoke({ action_key: 'look' as never, target_ids: [], input: {} });
    const tables = () =>
      (
        host.sql.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as {
          name: string;
        }[]
      ).map(({ name }) => host.sql.prepare(`SELECT * FROM "${name}"`).all());
    const before = [host.game.view(), tables(), s.others()];
    const drawn = () => nodes(Strip({ children: 'book' }));
    const toggle = () =>
      drawn()
        .find((n) => n.type === 'Pressable')
        .props.onPress();
    const label = () => drawn().find((n) => n.type === 'Pressable').props.children.props.children;
    assert.equal(label(), 'Build');
    toggle();
    assert.deepEqual(restored(s), { on: true });
    // Breaks: a status or an Undo that comes and goes before the buttons, so a press meant for one lands on another.
    const strip = drawn();
    const place = (t: string) => strip.findIndex((n) => n.props?.children === t);
    assert.ok(
      place('Checks') > 0 && place('Checks') < strip.findIndex((n) => n.props?.['aria-live']),
    );
    // Breaks (loka-4ndk5, #921's review): news that takes room only as it comes, pushing the page under a finger,
    // or that lies over the page or a sheet and covers what can be pressed.
    const row = strip.find((n) => n.props?.testID === 'loka-news');
    assert.ok(row.props.style.minHeight >= 19, 'its room is there before any news');
    assert.ok(!strip.some((n) => n.props?.style?.position === 'absolute'));
    const news = nodes(row.props.children);
    // Breaks (loka-mgcff.11): an empty text put straight in a View, which React Native logs at every draw.
    assert.ok(![row.props.children].flat(9).includes(''));
    assert.ok(strip.filter((n) => n.props?.['aria-live']).every((n) => news.includes(n)));
    assert.equal(label(), '✎', 'Build on shown by colour alone (WCAG 1.4.1)');
    keep(s, { on: true, sheets: ['stand-in'], scroll: 40 });
    toggle();
    assert.deepEqual([host.game.view(), tables(), s.others()], before);
    assert.deepEqual(restored(s), { on: false }, 'leaving Build closes every sheet');
    const status = () => drawn().find((n) => n.props?.['aria-live'])?.props.children ?? '';
    // Breaks (audit F2.6): a Hold with nothing waiting (any focused field takes one) saying so, or
    // writes waiting under a Hold going unsaid.
    hear({ held: true } as never);
    assert.equal(status(), '', 'a Hold with nothing waiting shows words');
    // Breaks (loka-mgcff.29): the strip promising an update on leaving the box while `Pause or resume updates`,
    // pressed here or in another window, holds it back.
    hear({ held: true, pending: 3 } as never); // taken by another window
    assert.equal(status(), 'Updates paused');
    hear({} as never);
    hold.focus();
    hear({ held: true, pending: 3 } as never); // taken by this page's box
    assert.equal(status(), 'The page updates when you leave this box');
    hold.toggle(); // the command, with the box still open
    assert.equal(status(), 'Updates paused');
    hold.toggle();
    hold.commit();
    // Breaks (audit F2.1): the last edit's timing drawn on the strip again (the playtest's page draws it).
    hear({ timings: { at: 0, compile: 9, publish: 1, kind: 'prose' } } as never);
    const timed = drawn().filter((n) =>
      /^Last edit timing/.test(n.props?.accessibilityLabel ?? ''),
    );
    assert.deepEqual(timed, [], 'the strip draws the timing');

    keep(s, { on: true, sheets: ['gone'] }); // saved on a branch that had a sheet this one lacks
    Object.assign(globalThis, { addEventListener: () => {} });
    s.setItem('loka-build-undo', JSON.stringify({ w: { ids: [1], what: 'shop' } })); // a gesture's chip
    const journal = [{ id: 1, by: 'editor' }];
    const api = async (p: string) =>
      [200, p === '/journal' ? journal : { map: [] }] as [number, any];
    install({ seen: new Map(), said: new Map(), redraw() {}, api }); // the reload
    await new Promise((r) => setTimeout(r)); // the kept chip waits on /journal
    const undo = () =>
      drawn().find((n) => n.type === 'Pressable' && /^Undo/.test(n.props.accessibilityLabel ?? ''))
        ?.props.accessibilityLabel;
    assert.equal(undo(), 'Undo shop', 'the reload a structural compile brings drops the chip');
    const sheet = () => drawn().some((n) => n.type === 'ScrollView');
    assert.equal(sheet(), false, 'an unknown sheet covers the Book');
    sheets.gone = { title: () => 'Gone', body: () => 'gone' };
    assert.equal(sheet(), true);
    toggle();
    assert.equal(undo(), undefined, 'leaving Build keeps the chip');
    assert.doesNotMatch(s.getItem('loka-build-undo')!, /"w"/, 'a reload shows the chip again');
    toggle(); // Build on, a chip stored but not shown (an unread journal hid it, loka-hcnlh.167)
    s.setItem('loka-build-undo', JSON.stringify({ w: { ids: [1], what: 'shop' } }));
    toggle();
    assert.doesNotMatch(s.getItem('loka-build-undo')!, /"w"/, 'leaving Build keeps a hidden chip');

    // Breaks: a kept chip shown after the server restarted (its id gone), after a later write (an undo
    // included) or with Build off, so it names or undoes another write (loka-hcnlh.132)
    const again = async (ids: number[], on: boolean) => {
      s.setItem('loka-build-undo', JSON.stringify({ w: { ids, what: 'shop' } }));
      keep(s, { on });
      install({ seen: new Map(), said: new Map(), redraw() {}, api });
      await new Promise((r) => setTimeout(r));
      return undo();
    };
    assert.equal(
      await again([0, 1], true),
      undefined,
      'part of the gesture gone (the journal cap)',
    );
    journal.unshift({ id: 2, by: 'editor' }); // a later write, the undo of 1 say
    assert.equal(await again([9], true), undefined, 'gone from the journal');
    assert.equal(await again([1], true), undefined, 'a later write came after it');
    assert.equal(await again([2], false), undefined, 'Build off');
    assert.equal(await again([2], true), 'Undo shop', 'still the newest write');
  } finally {
    host.sql.close();
  }
});

// Breaks: a reload losing the open sheet or its scroll, or reopening a sheet outside Build.
test('a reload brings back the open sheet, scrolled where it was', async () => {
  const { Sheet, sheets } = await import('./build/Build.tsx');
  sheets['stand-in'] = {
    title: () => 'Stand-in',
    body: () => 'stand-in sheet',
  };
  const s = store();
  keep(s, { on: true, sheets: ['stand-in'], at: { 'stand-in': 120, gone: 7 } });
  const open = restored(store({ [BUILD]: s.getItem(BUILD)! })); // a fresh page over the same storage
  assert.deepEqual(open, { on: true, sheets: ['stand-in'], at: { 'stand-in': 120 } });
  let saved: unknown;
  const shown = { id: 'stand-in', y: open.at!['stand-in'] };
  const scroll = (sheet: unknown) => nodes(sheet).find((n) => n.type === 'ScrollView');
  const drawn = scroll(Sheet({ ...shown, scrolled: (y) => (saved = y) }));
  assert.equal(drawn.props.children.props.children, 'stand-in sheet');
  let to: unknown;
  drawn.props.ref.current = { scrollTo: (at: unknown) => (to = at) };
  drawn.props.onContentSizeChange();
  assert.deepEqual(to, { y: 120, animated: false });
  to = undefined;
  drawn.props.onContentSizeChange(); // the body's rows arrive, still unscrolled (loka-hcnlh.103)
  assert.deepEqual(to, { y: 120, animated: false }, 'rows loaded later are not scrolled to');
  drawn.props.onScroll({ nativeEvent: { contentOffset: { y: 0 } } }); // cut short by a part-loaded body
  assert.equal(saved, undefined, 'the place overwritten');
  to = undefined;
  drawn.props.onLayout(); // Break: a sheet shrinking over a whole body stays at its top
  assert.deepEqual(to, { y: 120, animated: false });
  drawn.props.onWheel();
  drawn.props.onScroll({ nativeEvent: { contentOffset: { y: 20 } } }); // up, past the restore
  assert.equal(saved, 20);
  to = undefined;
  drawn.props.onContentSizeChange(); // the sheet grows after the author scrolled
  assert.equal(to, undefined, 'a later size change scrolls back to the saved place');
  const pressed = scroll(Sheet({ ...shown, scrolled() {} }));
  pressed.props.ref.current = { scrollTo: (at: unknown) => (to = at) };
  pressed.props.onTouchStart();
  pressed.props.onContentSizeChange(); // Break: the control under a finger scrolled away before it lifts
  assert.equal(to, undefined);

  assert.deepEqual(restored(store({ [BUILD]: '{"on":false,"sheets":["stand-in"]}' })), {
    on: false,
  });
  assert.deepEqual(restored(store({ [BUILD]: '{"on":true}' })), { on: true });
  // Breaks: a hand-edited stack drawing a non-id, or more than four sheets after a reload.
  assert.deepEqual(restored(store({ [BUILD]: '{"on":true,"sheets":[1,"a","b","c","d","e"]}' })), {
    on: true,
    sheets: ['b', 'c', 'd', 'e'],
  });
  assert.deepEqual(restored(store({ [BUILD]: '{"on":true,"sheets":"x"}' })), { on: true });
  assert.deepEqual(restored(store({ [BUILD]: '{garbled' })), { on: false });
  // Breaks: a reload or leaving Build forgetting the room Start in this room goes back to.
  assert.deepEqual(restored(store({ [BUILD]: '{"on":false,"room":"loft"}' })), {
    on: false,
    room: 'loft',
  });
  assert.deepEqual(toggled({ on: true, sheets: ['checks'], room: 'loft' }), {
    on: false,
    room: 'loft',
  });
});

// Breaks: a fifth sheet growing the stack or dropping its bottom, Back closing more than the top or not saying where
// it goes, the dialog named by another sheet, the sheet modal beside the page (or not modal over it on a phone),
// sliding under reduced motion or beside the page, the title and body not keyed by the top sheet (a new one must
// remount: focus to the title, scroll to the top), or the focus left behind when the last sheet closes.
test('sheets stack to four, Back closes the top, and the sheet is modal only over the page', async () => {
  const { Strip, install, open, sheets } = await import('./build/Build.tsx');
  const { WIDE } = await import('./build/pane.tsx');
  for (const k of 'abcde') sheets[k] = { title: () => k.toUpperCase(), body: () => k };
  let focused = 0;
  const opener = { focus: () => focused++ };
  const value = store({ [BUILD]: '{"on":true}' });
  Object.defineProperty(globalThis, 'localStorage', { value, configurable: true });
  Object.assign(globalThis, { document: { activeElement: opener }, addEventListener() {} });
  install({ seen: new Map(), said: new Map(), redraw() {}, api: async () => [200, { map: [] }] });
  try {
    const drawn = () => nodes(Strip({ children: 'book' }));
    const dialog = () => drawn().find((n) => n.props?.role === 'dialog');
    const back = () =>
      nodes(dialog()).find((n) => n.props?.accessibilityLabel?.startsWith('Back to '));
    const head = () => [
      nodes(dialog()).find((n) => n.props?.accessibilityRole === 'header').props.children,
      back()?.props.accessibilityLabel,
    ];
    for (const k of 'abcde') open(k);
    assert.deepEqual(head(), ['E', 'Back to C']);
    assert.equal(dialog().props['aria-label'], 'E', 'the dialog is named by its top sheet');
    const title = nodes(dialog()).find((n) => n.props?.accessibilityRole === 'header');
    const body = dialog().props.children.at(-2).props.children; // over the foot, the unexpanded <Sheet>
    assert.deepEqual([title.key, body.key], ['e', 'e'], 'title and body keyed by the top sheet');
    Object.assign(globalThis, { document: { activeElement: null } }); // focus moved into the sheet
    back().props.onPress();
    assert.deepEqual(head(), ['C', 'Back to B']);
    const slid = () => dialog().props.style.at(-1);
    Object.assign(globalThis, { innerWidth: WIDE - 1, matchMedia: () => ({ matches: false }) });
    assert.equal(dialog().props['aria-modal'], true, 'a phone sheet over the page is modal');
    assert.equal(slid().animationKeyframes[0].from.transform, 'translateY(100%)');
    Object.assign(globalThis, { innerWidth: WIDE });
    assert.equal(dialog().props['aria-modal'], undefined, 'beside it, the page stays playable');
    assert.equal(slid(), false, 'the pane is always there: nothing slides');
    Object.assign(globalThis, { innerWidth: 390, matchMedia: () => ({ matches: true }) });
    assert.equal(slid(), false, 'reduced motion cuts the sheet in');
    back().props.onPress();
    back().props.onPress();
    assert.deepEqual(head(), ['A', 'Back to Page']);
    back().props.onPress();
    assert.equal(dialog(), undefined);
    await new Promise((r) => setTimeout(r));
    assert.equal(focused, 1, 'the last Back returns the focus to what opened the first sheet');
  } finally {
    Object.assign(globalThis, {
      document: undefined,
      innerWidth: undefined,
      matchMedia: undefined,
    });
  }
});

// Breaks: a sheet already lower in the stack opened again as a second copy or moved over the sheets
// opened from it (loka-hcnlh.159), the sheet under shown at the closed one's scroll or at its top rather than where
// it was left, a new sheet opened at an old one's scroll, or closing a named sheet (a deleted room's) taking the top one instead.
test('a lower sheet opened again pops back to it as it was left; the top reopened keeps its place', () => {
  const b = { on: true, sheets: ['a', 'room:loft'], at: { a: 40, 'room:loft': 300 } };
  assert.deepEqual(opened(b, 'a'), { on: true, sheets: ['a'], at: { a: 40 } });
  for (const t of [b, { ...b, sheets: ['room:loft'] }]) assert.equal(opened(t, 'room:loft'), t);
  assert.deepEqual(closed(b), { on: true, sheets: ['a'], at: { a: 40 } });
  assert.deepEqual(closed(b, 'a'), { on: true, sheets: ['room:loft'], at: { 'room:loft': 300 } });
  assert.deepEqual(opened(closed(b), 'room:loft'), {
    on: true,
    sheets: ['a', 'room:loft'],
    at: { a: 40 },
  });
});

// Breaks: a fifth sheet keeping the top: the stack grows past four.
test('a full stack: a fifth sheet replaces the top', () => {
  assert.deepEqual(opened({ on: true, sheets: ['a', 'b', 'c', 'd'] }, 'e').sheets, [
    ...['a', 'b', 'c', 'e'],
  ]);
});

// Breaks: a Checks row dropped or sent to the wrong line (a refusal with no file, a key's row not
// naming its key), the badge counting one kind as another or showing a kind it has none of, or an
// unwritten line counted as `~` (ruling 9), or `here` counting a drawn key that is not unwritten.
test('Checks lists refusals, unconfirmed and unwritten lines; the badge counts each', () => {
  const m = {
    diagnostics: [
      { rel: 'world/loft.md', path: 'exits.north', words: 'no such room' },
      { words: 'no start room' },
    ],
    unconfirmed: [{ key: 'room.loft.title', at: 'world/loft.md:2' }],
    placeholders: { 'room.cellar.description': 'world/cellar.md:4' },
  };
  assert.deepEqual(checks(m), [
    { label: 'world/loft.md: exits.north: no such room', file: 'world/loft.md' },
    { label: 'world: no start room' },
    { label: 'room.loft.title: not confirmed', key: 'room.loft.title' },
    {
      label: 'room.cellar.description: unwritten',
      key: 'room.cellar.description',
      unwritten: true,
    },
  ]);
  assert.equal(badge(m), 'Checks · 2 refused · 1 not confirmed · 1 unwritten');
  assert.equal(badge({ placeholders: m.placeholders }), 'Checks · 1 unwritten');
  assert.equal(badge({}), 'Checks');
  const drawn = new Set(['room.cellar.description', 'room.loft.title', 'room.new.description']);
  assert.equal(badge({ placeholders: m.placeholders }, drawn), 'Checks · 1 unwritten · 1 here'); // never above N
  // Breaks: a Book line left unsaved not counted.
  assert.equal(badge({}, undefined, 2), 'Checks · 2 not saved');
  assert.equal(count(m, 2), 'Checks 6');
  // Breaks (audit F2.4): the strip's one count leaving a kind out, or not plain `Checks` at none.
  assert.equal(count(m), 'Checks 4');
  assert.equal(count({}), 'Checks');
  // Breaks (final review F31): a warning, which compiles, called refused
  const mild = { diagnostics: [{ words: 'no link', severity: 'warning' }] };
  assert.equal(badge(mild), 'Checks · 1 to look at');
  // Breaks: what the reports find, listed in Checks and in neither count
  assert.equal(badge(mild, undefined, 0, 2), 'Checks · 3 to look at');
  assert.equal(count(m, 2, 3), 'Checks 9');
});

// Breaks: Checks not listing /todo's files (or not asking again after a compile), a file row counting the words
// written rather than the `~` lines left, a row opening the owner's editor, or its line not aimed at,
// `Nothing to check.` beside the files or missing with both lists empty, the rows emptying while it asks again,
// or a failed /todo listing a stale file; a line of a listed file said twice, or one of a file not listed counted by the
// strip and said nowhere (loka-mgcff.10).
test("Checks lists /todo's files, each line a link to its field in the thing's sheet; a failed /todo lists none", async () => {
  const { hear, install, sheets } = await import('./build/Build.tsx');
  const sent: unknown[] = [];
  let todo: [number, unknown] = [
    200,
    [
      {
        file: 'npcs/hen.json',
        words: 3,
        placeholders: ['name', 'shop.0.sold'],
      },
    ],
  ];
  install({
    seen: new Map([['The hall.', 'room.hall.description']]),
    said: new Map(),
    redraw() {},
    api: async (path, body) =>
      path === '/todo'
        ? todo[0]
          ? todo
          : Promise.reject(new Error('offline'))
        : (body && sent.push([path, body]), [200, { map: [] }]),
  });
  hear({ text: {}, said: [] });
  const shown = () => nodes(sheets.checks.body(''));
  const said = () => shown().filter((n) => typeof n?.props?.children === 'string');
  assert.deepEqual(
    said().map((n) => n.props.children),
    ['Nothing to check.'],
  );
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(
    said().map((n) => [n.props.children, !!n.props.onPress]),
    [
      ['Still to write', false],
      ['hen', true],
      ['name', true],
      ['words when the player sells 1', true],
      ['Write both, one after another', false],
    ],
  );
  // the loft is on no page here and in no file /todo lists: the strip counts it, so the list says it
  const placeholders = { 'room.loft.description': 'world/loft.md:1', 'npc.hen.name': 'npcs/hen.json:3' }; // prettier-ignore
  hear({ text: {}, said: [], placeholders });
  const things = shown().filter((n) => n.key?.startsWith('todo '));
  assert.deepEqual(
    things.map((n) => n.key),
    ['todo npcs/hen.json', 'todo loft'],
  );
  const { known } = await import('./build/known.ts');
  const { aim } = await import('./build/formwrite.ts');
  const [open, opens] = [known.open, [] as string[]];
  known.open = (id) => void opens.push(id);
  const row = (key: string) => shown().find((n) => n.key?.endsWith(key) && n.props?.onPress);
  row(' npcs/hen.json').props.onPress(); // its name goes to the first of its lines
  assert.equal(aim.key, 'npcs/hen.json:["name"]');
  const dataset = { box: 'npcs/hen.json:["shop",0,"sold"]' };
  const box = { dataset, closest() {}, focus() {} };
  Object.assign(globalThis, { document: { querySelectorAll: () => [box] } }); // the walk's cursor lands
  row(' shop.0.sold').props.onPress();
  await new Promise((r) => setTimeout(r));
  Object.assign(globalThis, { document: undefined });
  known.open = open;
  assert.deepEqual(opens, ['def:npcs/hen.json', 'def:npcs/hen.json']);
  assert.equal(aim.key, 'npcs/hen.json:["shop",0,"sold"]');
  assert.deepEqual(sent, []); // the owner's editor stays shut
  const listed = () => shown().filter((n) => n.key?.startsWith('todo ')).length;
  for (const failed of [
    [500, null],
    [0, null],
  ] as [number, unknown][]) {
    todo = failed; // a 500, then a rejected ask
    hear({ text: {}, said: [] }); // a new compile asks again
    assert.ok(listed() > 0); // the last rows stay until it answers
    await new Promise((r) => setTimeout(r));
    assert.equal(listed(), 0);
    todo = [200, [{ file: 'world/cellar.md', words: 3, placeholders: ['line 2'] }]];
    hear({ text: {}, said: [] });
    shown();
    await new Promise((r) => setTimeout(r));
  }
});

// Breaks: the notice naming the step before or after the refused one (an off-by-one between the
// replay's index and the count the author reads).
test('the keep-my-place notice names the refused step', () => {
  const go = {
    intent: { action_key: 'go', target_ids: [], input: { direction: 'north' } },
  } as unknown as Step;
  const steps: Step[] = [{ advance: 60000 }, go, { advance: 1 }];
  assert.equal(refusal(steps, 1), "Couldn't keep your place: step 2, go north, was refused.");
  assert.equal(refusal([{} as Step], 0), "Couldn't keep your place: step 1 was refused.");
});

// Breaks: keep-my-place speaking engine (audit F12.3): `dev_go_to_room`, `dialogue_1
// prologue@0.0.1:npc/npc_2`, `close_choice` where the author reads the room's and the person's names.
test('the keep-my-place notice names a step in words', () => {
  const [gate, bram] = ['prologue@0.0.1:room/room_4', 'prologue@0.0.1:npc/npc_2'];
  const names: Record<string, string> = { [gate]: 'The Gate', [bram]: 'Old Bram' };
  const [name, talks] = [(r: string) => names[r] ?? r, (k: string) => k === 'dialogue_1'];
  const say = (s: Step) => said(s, name, talks);
  const step = (action_key: string, target_ids: string[], input = {}) =>
    ({ intent: { action_key, target_ids, input } }) as unknown as Step;
  const manifest = { id: 'prologue', version: '0.0.1' }; // gate's cartridge
  const go = cheatIntent({ op: 'go_to_room', room: 'room_4' }, manifest, '');
  const steps = [{ intent: go }, step('dialogue_1', [bram])];
  steps.push(step('close_choice', []), step('take', [bram]));
  const words = ['go to The Gate', 'talk to Old Bram', 'close choice', 'take Old Bram'];
  assert.deepEqual(steps.map(say), words);
  const told = "Couldn't keep your place: step 2, talk to Old Bram, was refused.";
  assert.equal(refusal(steps, 1, say), told);
  // Breaks (review S2): a refused time step or malformed step unpacked as an intent, and the notice throwing
  for (const odd of [{ advance: 600 }, {}] as Step[]) assert.equal(say(odd), named(odd));
});

// Breaks (review S1): an action key read as a talk when only another kind's node (an NPC, an item)
// has that key, so a refused `take` reads "talk to Old Bram".
test('only a dialogue node makes an action key a talk', async () => {
  const { talks } = await import('./build/strip.tsx');
  const { known } = await import('./build/known.ts');
  const was = known.nodes;
  known.nodes = [
    { kind: 'dialogue', ref: 'p@0.0.1:dialogue/dialogue_1' },
    { kind: 'npc', ref: 'p@0.0.1:npc/take' },
  ] as typeof known.nodes;
  assert.deepEqual(['dialogue_1', 'take', 'close_choice'].map(talks), [true, false, false]);
  known.nodes = was;
});

// Breaks: a slow, older /story answer overwriting the newer map (a room's page showing its
// old title), or a refused or malformed answer leaving a page that throws.
test('the newest map wins; a refused answer keeps it, a malformed one empties it', async () => {
  const { story } = await import('./build/room.tsx');
  const { find } = await import('./build/known.ts');
  const { sheets } = await import('./build/sheet.tsx');
  const replies: ((a: [number, any]) => void)[] = [];
  const slow = () => new Promise<[number, any]>((r) => replies.push(r));
  let drawn = 0;
  const loft = (title: string) => ({ map: [{ key: 'loft', area: null, title, exits: [] }] });
  const has = (title: string) => find('loft')?.title === title;
  story(
    slow,
    () => drawn++,
    () => {},
  );
  story(
    slow,
    () => drawn++,
    () => {},
  );
  replies[1]([200, loft('Attic')]);
  replies[0]([200, loft('Loft')]);
  await new Promise((r) => setTimeout(r));
  assert.deepEqual([has('Attic'), has('Loft'), drawn], [true, false, 1]);
  story(
    slow,
    () => drawn++,
    () => {},
  );
  replies[2]([500, loft('Loft')]);
  await new Promise((r) => setTimeout(r));
  assert.equal(has('Attic'), true, 'a refused answer keeps the map');
  story(
    slow,
    () => drawn++,
    () => {},
  );
  replies[3]([200, {}]);
  await new Promise((r) => setTimeout(r));
  assert.equal(has('Attic'), false);
  assert.equal(sheets.room.body('loft'), null, 'no room, no sheet body');
});

// Breaks (loka-hcnlh.161): Add here opening the new person's sheet only once both its writes answer, so
// the reload the first write's compile can bring first restores the room's page without it; or a
// refused write leaving open the sheet of a person never made, its refusal unshown under it; or the
// reload's own cut of /change (fetch's TypeError) closing the sheet of a person it kept, or a /new
// that never answered leaving open the sheet of a person never made. Breaks (loka-hcnlh.164): the
// Undo chip kept only once the whole gesture answers, so a reload before /change leaves the person
// made, unplaced and with no chip; or a /new answered 200 whose body was lost closing its sheet.
// Breaks (loka-hcnlh.167): a cut /change whose journal read is cut too leaving Undo on the open page,
// where it may put back half the gesture; or dropping it from storage, from the reload's journal check.
test("Add here's sheet is kept before its first write, for the reload; a refusal closes it", async () => {
  const { Strip, install, open } = await import('./build/Build.tsx');
  const { addTo, refused } = await import('./build/roomedit.tsx');
  const { restored: kept } = await import('./build/undos.ts');
  const s = store();
  keep(s, { on: true });
  Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true });
  Object.assign(globalThis, { document: { activeElement: null }, addEventListener() {} });
  let reload: string[] | undefined; // the sheets the reload landing between the writes restores
  let chip: unknown; // the Undo chip that reload restores
  let [cut, lost] = [false, false]; // /new never answers; /new answered 200, its body lost
  let [newest, dying] = [1, false]; // the journal's newest Build write; its read cut by the reload
  const undo = () => JSON.parse(s.getItem('loka-build-undo') ?? 'null')?.w?.ids;
  let change = async (): Promise<[number, unknown]> => [200, { id: 2 }];
  const api = async (path: string, sent?: unknown): Promise<[number, unknown]> => {
    if (path === '/new') reload = restored(s).sheets;
    if (path === '/new' && cut) throw new TypeError('Load failed');
    if (path === '/new' && lost) return [200, null];
    if (path === '/new') return [200, { id: 1, files: [`npcs/${(sent as any).name}.json`] }];
    if ((path === '/journal' || path === '/story') && dying) throw new TypeError('Load failed');
    if (path === '/journal') return [200, [newest, 1].map((id) => ({ id, by: 'editor' }))];
    if (path === '/change') chip = await kept(api);
    if (path === '/change') return change();
    return path.startsWith('/source?') ? [200, { bytes: '{}', sha256: 'S' }] : [200, { map: [] }];
  };
  install({ seen: new Map(), said: new Map(), redraw() {}, api });
  const hall = { key: 'hall', area: null, title: 'Hall', exits: [] } as never;
  open('room:hall');
  assert.equal(await addTo(hall, 'npcs', [], [], open), true, 'both writes landed');
  assert.deepEqual(reload, ['room:hall', 'npc:npc_1'], 'the reload keeps the new sheet');
  change = async () => [409, 'npcs/npc_2.json changed'];
  assert.equal(await addTo(hall, 'npcs', [], [], open), false);
  assert.deepEqual(reload, ['room:hall', 'npc:npc_1', 'npc:npc_2']);
  assert.deepEqual(restored(s).sheets, ['room:hall', 'npc:npc_1'], 'the refused sheet closes');
  assert.equal(undo(), undefined, 'a put-back leaves no chip');
  assert.equal(refused(), 'npc 2 changed', 'its refusal shows on the sheet under it');
  change = () => Promise.reject(new TypeError('Load failed'));
  assert.equal(await addTo(hall, 'npcs', [], [], open), false);
  assert.deepEqual(
    restored(s).sheets,
    ['room:hall', 'npc:npc_1', 'npc:npc_3'],
    'a cut call keeps it',
  );
  assert.deepEqual(
    (chip as { ids: number[] } | undefined)?.ids,
    [1],
    'the reload before /change shows Undo',
  );
  assert.deepEqual(undo(), [1], 'a cut /change that never landed keeps Undo for the person');
  cut = true;
  assert.equal(await addTo(hall, 'npcs', [], [], open), false);
  assert.deepEqual(
    restored(s).sheets,
    ['room:hall', 'npc:npc_1', 'npc:npc_3'],
    'an unsent one closes',
  );
  [cut, lost] = [false, true];
  assert.equal(await addTo(hall, 'npcs', [], [], open), false);
  assert.deepEqual(
    restored(s).sheets,
    ['room:hall', 'npc:npc_1', 'npc:npc_3', 'npc:npc_5'],
    "a lost answer's sheet stays: the person was made",
  );
  [lost, newest] = [false, 2];
  assert.equal(await addTo(hall, 'npcs', [], [], open), false);
  assert.equal(undo(), undefined, 'a cut /change that landed ends Undo: it would put back half');
  [newest, dying] = [1, true];
  const chips = () =>
    nodes(Strip({ children: 'book' })).filter(
      (n) => n.type === 'Pressable' && /^Undo/.test(n.props.children?.props?.children),
    ).length;
  const [shim, g, drawn] = [Symbol.for('combat-state'), globalThis as any, [] as number[]];
  const was = g[shim]; // each strip redraw's chips: a cut /story redraws nothing else (room.tsx story)
  g[shim] = (v: unknown) => [v, () => drawn.push(chips())];
  chips(); // drawn once: its redraw is the shim's
  assert.equal(await addTo(hall, 'npcs', [], [], open), false);
  g[shim] = was;
  assert.deepEqual(
    [drawn.at(-1), chips()],
    [0, 0],
    'an unread journal hides Undo on the open page',
  );
  dying = false;
  const back = (await kept(api)) as { ids: number[] } | undefined;
  assert.deepEqual(back?.ids, [1], 'a reload cutting /change and its journal read keeps Undo');
});

// Breaks (loka-hcnlh.163): a new conversation opened only once both writes answer, so the reload the first
// write's compile can bring first shows the person's page without it; or a refused /new closing that page.
test('a new conversation stands open on the page before its first write, for the reload', async () => {
  const { install, open } = await import('./build/Build.tsx');
  const { talk } = await import('./build/person.tsx');
  const { opened } = await import('./build/formwrite.ts');
  const s = store();
  keep(s, { on: true });
  Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true });
  Object.assign(globalThis, { document: { activeElement: null }, addEventListener() {} });
  let reload: string[] | undefined; // the sheets the reload landing between the writes restores
  let refuse = false;
  install({
    seen: new Map(),
    said: new Map(),
    redraw() {},
    api: async (path, sent) => {
      if (path === '/new')
        reload = [...restored(s).sheets!, ...opened].filter((k) =>
          /^(npc:|talking:|line )/.test(k),
        );
      if (path === '/new' && refuse) return [400, 'no dialogue'];
      if (path === '/new') return [200, { id: 1, files: [`dialogues/${(sent as any).name}.json`] }];
      if (path === '/change') return [200, { id: 2 }];
      return path.startsWith('/source?') ? [200, { bytes: '{}', sha256: 'S' }] : [200, { map: [] }];
    },
  });
  open('npc:smith');
  assert.equal(await talk('smith'), true, 'both writes landed');
  assert.deepEqual(reload, ['npc:smith', 'talking:smith', 'line :dialogue/dialogue_1']);
  refuse = true;
  assert.equal(await talk('smith'), false);
  assert.deepEqual(
    restored(s).sheets,
    ['npc:smith', 'talking:smith'],
    'refused: it says why there',
  );
});

// Breaks (review of #1040): with the browser's storage full, a write that landed is taken for refused: the writes before it are
// undone unasked, or what was to open after it does not.
test('a full storage undoes and refuses nothing that landed', async () => {
  const { install, open } = await import('./build/Build.tsx');
  const { ed, refused, run } = await import('./build/roomedit.tsx');
  const s = store();
  keep(s, { on: true });
  const full = () => {
    throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
  };
  const value = { ...s, setItem: (k: string, v: string) => (posts.length ? full() : s.setItem(k, v)) }; // prettier-ignore
  Object.defineProperty(globalThis, 'localStorage', { value, configurable: true });
  Object.assign(globalThis, { document: { activeElement: null }, addEventListener() {} });
  const posts: string[] = [];
  const api = async (path: string, sent?: unknown): Promise<[number, unknown]> => {
    if (sent) posts.push(path);
    if (path === '/new') return [200, { id: 1, files: ['areas/area/area.json'] }];
    if (path === '/move') return [200, { id: 2, file: 'areas/area/rooms/hall.json' }];
    return path.startsWith('/source?') ? [200, { bytes: '{}', sha256: 'S' }] : [200, { map: [] }];
  };
  install({ seen: new Map(), said: new Map(), redraw() {}, api });
  const hall = { key: 'hall', area: null, title: 'Hall', exits: [], file: 'rooms/hall.json' };
  const moves = () => run(async () => (await ed.moveNew(hall, [], []), open('room:hall')));
  assert.equal(await moves(), true);
  assert.equal(await moves(), true, 'over the chip of the one before');
  assert.deepEqual(posts, ['/new', '/move', '/new', '/move']);
  assert.equal(refused(), '');
});

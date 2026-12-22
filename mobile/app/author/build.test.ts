// size: allow 750, the strip, sheets, Hold, Checks count, timing and keep-my-place cases share one mocked Build module state
// Build mode (docs/system/book-ui.md#author-mode; slice 1.2): the toggle leaves the game alone,
// auto-hold (ruling 7) and the builder state a compile's reload restores. The server parks a
// compile while held: kernel/ts/test/author.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { elapsedHost } from '../../authority/local-story/__tests__/elapsed-host.test.ts';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins Build.tsx draws with
import {
  autoHold,
  badge,
  BUILD,
  count,
  checks,
  closed,
  keep,
  opened,
  refusal,
  said,
  restored,
  toggled,
} from './build/build.ts';
import { cheatIntent, named, type Step } from './place.ts';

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
    assert.equal(label(), '✎ Build', 'Build on shown by colour alone (WCAG 1.4.1)');
    keep(s, { on: true, sheets: ['stand-in'], scroll: 40 });
    toggle();
    assert.deepEqual([host.game.view(), tables(), s.others()], before);
    assert.deepEqual(restored(s), { on: false }, 'leaving Build closes every sheet');
    const status = () => drawn().find((n) => n.props?.['aria-live']).props.children;
    // Breaks (audit F2.6): a Hold with nothing waiting (any focused field takes one) saying so, or
    // writes waiting under a Hold going unsaid.
    hear({ held: true } as never);
    assert.equal(status(), '', 'a Hold with nothing waiting shows words');
    hear({ held: true, pending: 3 } as never);
    assert.equal(status(), 'Saving paused while you type');
    // Breaks (audit F2.1): the last edit's timing drawn on the strip again (Tools' Play draws it).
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
      drawn().find((n) => n.type === 'Pressable' && /^Undo/.test(n.props.children?.props?.children))
        ?.props.children.props.children;
    assert.equal(undo(), 'Undo shop', 'the reload a structural compile brings drops the chip');
    const sheet = () => drawn().some((n) => n.type === 'ScrollView');
    assert.equal(sheet(), false, 'an unknown sheet covers the Book');
    sheets.gone = { title: () => 'Gone', body: () => 'gone' };
    assert.equal(sheet(), true);
    toggle();
    assert.equal(undo(), undefined, 'leaving Build keeps the chip');
    assert.equal(s.getItem('loka-build-undo'), 'null', 'the next reload shows the chip again');
    toggle(); // Build on, a chip stored but not shown (an unread journal hid it, loka-hcnlh.167)
    s.setItem('loka-build-undo', JSON.stringify({ w: { ids: [1], what: 'shop' } }));
    toggle();
    assert.equal(s.getItem('loka-build-undo'), 'null', 'leaving Build keeps a hidden chip');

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

const recorded = () => {
  const posts: boolean[] = [];
  let beacons = 0;
  const hold = autoHold(
    (on) => posts.push(on),
    () => beacons++,
    (f) => f(),
  );
  return { hold, posts, beacons: () => beacons };
};

// Breaks: a structural compile reloading the Book under a field being typed in (no Hold taken),
// or a Hold left on after the field commits, so every later compile waits.
test('a focused builder field holds compiles until it commits', () => {
  const { hold, posts } = recorded();
  hold.focus();
  hold.heard(undefined); // a compile's message before the Hold's own lands
  hold.heard(true);
  hold.focus(); // a second field while held asks nothing
  hold.commit();
  assert.deepEqual(posts, [true, false]);
});

// Breaks: tabbing to the next field dropping the Hold for a moment (its blur releases, the server
// writes the parked compile, the Book reloads under the new field), or a field left unheld when the
// Hold another page took is released.
test('the next field keeps the Hold; a field re-takes it when another page releases its own', () => {
  const queued: (() => void)[] = [];
  const posts: boolean[] = [];
  const hold = autoHold(
    (on) => posts.push(on),
    () => {},
    (f) => queued.push(f),
  );
  hold.focus();
  hold.heard(true);
  hold.commit(); // blur of the first field
  hold.focus(); // focus of the next, in the same task
  queued.splice(0).forEach((f) => f());
  assert.deepEqual(posts, [true], 'tabbing between fields');
  hold.commit();
  queued.splice(0).forEach((f) => f());
  hold.heard(false);
  assert.deepEqual(posts, [true, false]);

  hold.heard(true); // another page's Hold
  hold.focus();
  hold.heard(false); // released there
  assert.deepEqual(posts, [true, false, true], 'the field takes the Hold over');
});

// Breaks: a field's commit, or another writer's release, ending the Hold while a gesture still writes;
// the gesture's end dropping a Hold a field or the Tools tab still needs.
test('a gesture keeps the Hold until its last write, and leaves one still needed', () => {
  const { hold, posts } = recorded();
  hold.focus();
  hold.write(true);
  hold.commit();
  assert.deepEqual(posts, [true], 'the commit waits for the gesture');
  hold.heard(true);
  hold.heard(false);
  assert.deepEqual(posts, [true, true], 'let go by another: taken back');
  hold.focus();
  hold.write(false);
  assert.deepEqual(posts, [true, true], 'the field still needs it');
  hold.commit();
  assert.deepEqual(posts, [true, true, false]);
});

// Breaks: a page closed or reloaded before its release reaches the server leaving the Hold on, so every
// later compile waits with no page to let go; a release that arrived sent again, ending another's Hold.
test('a page leaving with its release unanswered sends it as a beacon', async () => {
  let answer = () => {};
  let beacons = 0;
  const hold = autoHold(
    () => new Promise<void>((done) => (answer = done)),
    () => beacons++,
    (f) => f(),
  );
  hold.write(true);
  hold.write(false);
  hold.leave();
  assert.equal(beacons, 1);
  answer();
  await new Promise((r) => setTimeout(r));
  hold.leave();
  assert.equal(beacons, 1, "answered: no longer this page's to release");
});

// Breaks: holding with no field focused, so a compile no longer reloads as today.
test('with no focused field nothing is held', () => {
  const { hold, posts } = recorded();
  hold.heard(false);
  hold.commit();
  hold.leave();
  assert.deepEqual(posts, []);
});

// Breaks: a builder field releasing a Hold another page took (POST /hold is one flag on the server).
test('a field never releases a Hold it did not take', () => {
  const { hold, posts, beacons } = recorded();
  hold.heard(true);
  hold.focus();
  hold.commit();
  hold.leave();
  assert.deepEqual([posts, beacons()], [[], 0]);
});

// Breaks: the Tools tab's Hold toggled off releasing the Hold a focused field took (one flag on the
// server: the Book would reload under the field), a pinned Hold dropped when the field commits, another
// page's Hold released by the tab, or the tab reading pinned after the Hold was released elsewhere.
test("the Tools tab's Hold leaves a field's own Hold alone, and outlives its commit", () => {
  const { hold, posts } = recorded();
  hold.focus();
  hold.heard(true);
  hold.toggle(); // on, under the field's Hold
  hold.toggle(); // off: still the field's
  assert.deepEqual(posts, [true]);
  hold.toggle();
  hold.commit(); // the field lets go; the pinned Hold stays
  assert.deepEqual(posts, [true]);
  hold.toggle(); // off with no field: released
  assert.deepEqual(posts, [true, false]);
  hold.heard(false);
  hold.heard(true); // another page's Hold
  hold.toggle();
  hold.toggle();
  assert.deepEqual(posts, [true, false]); // neither taken nor released
  hold.heard(false);
  hold.toggle(); // a free Hold: taken
  hold.heard(true);
  hold.heard(false); // released elsewhere: the tab's toggle reads off
  assert.equal(hold.pinned(), false);
  assert.deepEqual(posts, [true, false, true]);
});

// Breaks: a page closed mid-edit leaving the server held, or a beacon after the field let go.
test('leaving the page releases a Hold the field took, by beacon', async () => {
  const { hold, posts, beacons } = recorded();
  hold.focus();
  hold.heard(true);
  hold.leave();
  assert.equal(beacons(), 1);
  hold.commit();
  await Promise.resolve(); // the release is answered
  hold.heard(false);
  hold.leave();
  assert.deepEqual([posts, beacons()], [[true, false], 1]);
});

// Breaks: a reload losing the open sheet or its scroll, or reopening a sheet outside Build; or the
// sheet's foot not naming the file its source is in.
test('a reload brings back the open sheet, scrolled where it was, its source file at its foot', async () => {
  const { Sheet, sheets } = await import('./build/Build.tsx');
  sheets['stand-in'] = {
    title: () => 'Stand-in',
    body: () => 'stand-in sheet',
    file: () => 'rooms/hall.yaml',
  };
  const s = store();
  keep(s, { on: true, sheets: ['stand-in'], scroll: 120 });
  const open = restored(store({ [BUILD]: s.getItem(BUILD)! })); // a fresh page over the same storage
  assert.deepEqual(open, { on: true, sheets: ['stand-in'], scroll: 120 });
  let saved: unknown;
  const drawn = Sheet({ open, saved: (b) => (saved = b) }) as any;
  const [body, foot] = drawn.props.children.props.children;
  assert.equal(body, 'stand-in sheet');
  assert.equal(foot.props.file, 'rooms/hall.yaml');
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
  drawn.props.onLayout(); // Break: a sheet shrinking to half height over a whole body stays at its top
  assert.deepEqual(to, { y: 120, animated: false });
  drawn.props.onWheel();
  drawn.props.onScroll({ nativeEvent: { contentOffset: { y: 20 } } }); // up, past the restore
  assert.deepEqual(saved, { on: true, sheets: ['stand-in'], scroll: 20 });
  to = undefined;
  drawn.props.onContentSizeChange(); // the sheet grows after the author scrolled
  assert.equal(to, undefined, 'a later size change scrolls back to the saved place');

  assert.deepEqual(restored(store({ [BUILD]: '{"on":false,"sheets":["stand-in"]}' })), {
    on: false,
  });
  assert.deepEqual(restored(store({ [BUILD]: '{"on":true}' })), { on: true });
  // Breaks: a hand-edited stack drawing a non-id, or more than four sheets after a reload.
  assert.deepEqual(restored(store({ [BUILD]: '{"on":true,"sheets":[1,"a","b","c","d","e"]}' })), {
    on: true,
    sheets: ['b', 'c', 'd', 'e'],
    scroll: 0,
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

// Breaks: a fifth sheet growing the stack or dropping its bottom, Back closing more than the top,
// the breadcrumb out of order or the dialog named by another sheet, the sheet modal beside the Book (or not modal over it on a phone),
// docking below 1152 px or floating at it, sliding from the wrong side or under reduced motion,
// the title and body not keyed by the top sheet (a new one must remount: focus to the title, scroll
// to the top), or the focus left behind when the last sheet closes.
test('sheets stack to four, Back closes the top, and the sheet is modal only over the Book', async () => {
  const { Strip, install, open, sheets } = await import('./build/Build.tsx');
  for (const k of 'abcde') sheets[k] = { title: () => k.toUpperCase(), body: () => k };
  let focused = 0;
  const opener = { focus: () => focused++ };
  Object.defineProperty(globalThis, 'localStorage', { value: store(), configurable: true });
  Object.assign(globalThis, { document: { activeElement: opener }, addEventListener() {} });
  install({ seen: new Map(), said: new Map(), redraw() {}, api: async () => [200, { map: [] }] });
  try {
    const drawn = () => nodes(Strip({ children: 'book' }));
    const dialog = () => drawn().find((n) => n.props?.role === 'dialog');
    const crumbs = () => {
      const d = nodes(dialog());
      return [
        d.find((n) => n.props?.accessibilityRole === 'header').props.children,
        d.find((n) => typeof n.props?.children === 'string' && n.props.children.includes(' › '))
          ?.props.children,
      ];
    };
    for (const k of 'abcde') open(k);
    assert.deepEqual(crumbs(), ['E', 'A › B › C']);
    assert.equal(dialog().props['aria-label'], 'E', 'the dialog is named by its top sheet');
    const title = nodes(dialog()).find((n) => n.props?.accessibilityRole === 'header');
    const body = dialog().props.children.at(-1).props.children; // the unexpanded <Sheet>
    assert.deepEqual([title.key, body.key], ['e', 'e'], 'title and body keyed by the top sheet');
    Object.assign(globalThis, { document: { activeElement: null } }); // focus moved into the sheet
    nodes(dialog())
      .find((n) => n.props?.children?.props?.children === 'Back')
      .props.onPress();
    assert.deepEqual(crumbs(), ['C', 'A › B']);
    const slid = () => dialog().props.style.at(-1);
    Object.assign(globalThis, { innerWidth: 1151, matchMedia: () => ({ matches: false }) });
    assert.equal(dialog().props['aria-modal'], true, 'a phone sheet over the Book is modal');
    assert.equal(slid().animationKeyframes[0].from.transform, 'translateY(100%)');
    Object.assign(globalThis, { innerWidth: 1152 });
    assert.equal(dialog().props['aria-modal'], false, 'a docked sheet leaves the Book playable');
    assert.equal(slid().animationKeyframes[0].from.transform, 'translateX(100%)');
    Object.assign(globalThis, { matchMedia: () => ({ matches: true }) });
    assert.equal(slid(), false, 'reduced motion cuts the sheet in');
    for (let i = 0; i < 3; i++)
      nodes(dialog())
        .find((n) => n.props?.children?.props?.children === 'Back')
        .props.onPress();
    assert.equal(dialog(), undefined);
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
// opened from it (loka-hcnlh.159), the top reopened losing its scroll, Back showing the sheet under
// at the closed one's scroll, or closing a named sheet (a deleted room's) taking the top one instead.
test('a lower sheet opened again pops back to it; the top reopened keeps its place', () => {
  const b = { on: true, sheets: ['checks', 'room:loft'], scroll: 300 };
  assert.deepEqual(opened(b, 'checks'), { on: true, sheets: ['checks'], scroll: 0 });
  for (const t of [b, { ...b, sheets: ['room:loft'] }]) assert.equal(opened(t, 'room:loft'), t);
  assert.deepEqual(closed(b), { on: true, sheets: ['checks'], scroll: 0 });
  assert.deepEqual(closed(b, 'checks'), { on: true, sheets: ['room:loft'], scroll: 0 });
});

// Breaks: a fifth sheet keeping the top (the stack grows past four), or the palette, opened on a
// full stack, replacing the sheet it acts on (its Delete would hit the sheet underneath).
test('a full stack: a fifth sheet replaces the top; the palette lands over it, the lowest dropped', () => {
  const b = { on: true, sheets: ['a', 'b', 'c', 'd'] };
  assert.deepEqual(opened(b, 'e').sheets, ['a', 'b', 'c', 'e']);
  assert.deepEqual(opened(b, 'palette').sheets, ['b', 'c', 'd', 'palette']);
});

// Breaks: a drag on the phone sheet's grip setting the wrong height (up is full, down is half), a
// drag down from half not closing the sheet as Back does (§5), a short drag (a quarter of the touch size) read as a tap, or a drag also toggling as a tap.
test('the grip: a drag sets the height by its direction or closes from half, a tap toggles', async () => {
  const { Grip } = await import('./build/pane.tsx');
  const grown: (boolean | 'back')[] = [];
  const press = (full: boolean, from: number, to: number) => {
    const p = Grip({ full, grow: (f) => grown.push(f), back: () => grown.push('back') }).props;
    p.onPressIn({ nativeEvent: { pageY: from } });
    p.onPressOut({ nativeEvent: { pageY: to } });
    p.onPress();
  };
  press(true, 100, 89); // up by 11 = 44 / 4: full (a tap would halve it)
  press(true, 100, 111); // down from full: half
  press(false, 100, 111); // down from half: Back (a tap would fill it)
  press(false, 100, 100); // a tap
  press(true, 100, 90); // 10 is short of a drag: a tap
  assert.deepEqual(grown, [true, false, 'back', true, false]);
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
    { label: 'cartridge: no start room' },
    { label: 'room.loft.title: not confirmed', key: 'room.loft.title' },
    { label: 'room.cellar.description: unwritten', key: 'room.cellar.description' },
  ]);
  assert.equal(badge(m), 'Checks · 2 refused · 1 not confirmed · 1 unwritten');
  assert.equal(badge({ placeholders: m.placeholders }), 'Checks · 1 unwritten');
  assert.equal(badge({}), 'Checks');
  const drawn = new Set(['room.cellar.description', 'room.loft.title', 'room.new.description']);
  assert.equal(badge({ placeholders: m.placeholders }, drawn), 'Checks · 1 unwritten · 1 here'); // never above N
  // Breaks (audit F2.4): the strip's one count leaving a kind out, or not plain `Checks` at none.
  assert.equal(count(m), 'Checks 4');
  assert.equal(count({}), 'Checks');
});

// Breaks: Checks not listing /todo's files (or not asking again after a compile), a file row counting the words
// written rather than the `~` lines left, its lines inside its touch target, a file row opening another file,
// `Nothing to check.` beside the files or missing with both lists empty, the rows emptying while it asks again,
// or a failed /todo listing a stale file.
test("Checks lists /todo's files, each a link with its `~` lines under it; a failed /todo lists none", async () => {
  const { hear, install, sheets } = await import('./build/Build.tsx');
  const sent: unknown[] = [];
  let todo: [number, unknown] = [
    200,
    [
      {
        file: 'world/cellar.md',
        words: 3,
        placeholders: ['world/cellar.md:4', 'world/cellar.md:9'],
      },
    ],
  ];
  install({
    seen: new Map(),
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
      ['world/cellar.md · 2 unwritten', false],
      ['world/cellar.md:4', false],
      ['world/cellar.md:9', false],
    ],
  );
  const row = shown().find((n) => n.key === 'todo world/cellar.md');
  assert.equal(
    nodes(row).filter((n) => typeof n?.props?.children === 'string').length,
    1,
    'the link holds its own line only',
  );
  row.props.onPress();
  assert.deepEqual(sent, [['/open', { file: 'world/cellar.md' }]]);
  const listed = () => shown().filter((n) => n.props?.accessibilityRole === 'link').length;
  for (const failed of [
    [500, null],
    [0, null],
  ] as [number, unknown][]) {
    todo = failed; // a 500, then a rejected ask
    hear({ text: {}, said: [] }); // a new compile asks again
    assert.equal(listed(), 1); // the last rows stay until it answers
    await new Promise((r) => setTimeout(r));
    assert.equal(listed(), 0);
    todo = [200, [{ file: 'world/cellar.md', words: 3, placeholders: [] }]];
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
  const { known } = await import('./build/room.tsx');
  const was = known.nodes;
  known.nodes = [
    { kind: 'dialogue', ref: 'p@0.0.1:dialogue/dialogue_1' },
    { kind: 'npc', ref: 'p@0.0.1:npc/take' },
  ] as typeof known.nodes;
  assert.deepEqual(['dialogue_1', 'take', 'close_choice'].map(talks), [true, false, false]);
  known.nodes = was;
});

// Breaks: a slow, older /story answer overwriting the newer map (the pencil and Room sheet showing
// the room's old title), or a refused or malformed answer leaving a header or Room sheet that throws.
test('the newest map wins; a refused answer keeps it, a malformed one empties it', async () => {
  const { story, pencil } = await import('./build/room.tsx');
  const { sheets } = await import('./build/sheet.tsx');
  const replies: ((a: [number, any]) => void)[] = [];
  const slow = () => new Promise<[number, any]>((r) => replies.push(r));
  let drawn = 0;
  const loft = (title: string) => ({ map: [{ key: 'loft', area: null, title, exits: [] }] });
  const has = (title: string) => pencil(title, 'loft', () => {}) !== undefined;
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
// the reload the first write's compile can bring first restores the Room sheet without it; or a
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
  const { kept } = await import('./build/page.ts');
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
    if (path === '/change') chip = await kept(api, 'loka-build-undo');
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
  assert.equal(refused(), 'npcs/npc_2.json changed', 'its refusal shows on the sheet under it');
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
  const back = (await kept(api, 'loka-build-undo')) as { ids: number[] } | undefined;
  assert.deepEqual(back?.ids, [1], 'a reload cutting /change and its journal read keeps Undo');
});

// Breaks (loka-hcnlh.163): Add dialogue opening its sheet only once both writes answer, so the reload
// the first write's compile can bring first restores the Person sheet without it; a refused /new
// leaving open the sheet of a dialogue never made.
test("Add dialogue's sheet is kept before its first write, for the reload; a refusal closes it", async () => {
  const { install, open } = await import('./build/Build.tsx');
  const { talk } = await import('./build/thing.tsx');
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
      if (path === '/new') reload = restored(s).sheets;
      if (path === '/new' && refuse) return [400, 'no dialogue'];
      if (path === '/new') return [200, { id: 1, files: [`dialogues/${(sent as any).name}.json`] }];
      if (path === '/change') return [200, { id: 2 }];
      return path.startsWith('/source?') ? [200, { bytes: '{}', sha256: 'S' }] : [200, { map: [] }];
    },
  });
  open('npc:smith');
  assert.equal(await talk('smith'), true, 'both writes landed');
  assert.deepEqual(reload, ['npc:smith', 'def:dialogues/dialogue_1.json'], 'the reload keeps it');
  refuse = true;
  assert.equal(await talk('smith'), false);
  assert.deepEqual(
    restored(s).sheets,
    ['npc:smith', 'def:dialogues/dialogue_1.json'],
    'refused: closed',
  );
});

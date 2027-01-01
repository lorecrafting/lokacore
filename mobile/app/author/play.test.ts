// size: allow 610, the page's rows and panel.tsx's place hooks share one controlled game
// The playtest's page (author/build/play.tsx, cheats.tsx): its rows as drawn and pressed, the
// cheats and time through the real panel.tsx placeHooks over a controlled game.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { beforeEach, test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader
import { plays } from './live.ts';
import * as place from './place.ts';
import * as cheat from './cheat.ts';
import * as proseRules from './prose_rules.ts';
import * as shown from './shown.ts';

const { playing, playRows, playWith, until, updated } = await import('./build/play.tsx');
const { timing } = await import('./build/timing.tsx');
const { give } = await import('./build/given.ts');
const { opened, world } = await import('./build/formwrite.ts');
world.page = 'farm';
const { known } = await import('./build/known.ts');
const { strip } = await import('./build/source.ts');
const settle = () => new Promise((r) => setTimeout(r));
const stored = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
    removeItem: (k: string) => stored.delete(k),
  },
  fetch: async () => ({ ok: true, json: async () => ['gate'] }),
});
for (const s of ['Checkpoints', 'Edit state']) opened.add(`play ${s}`);
const ref = (kind: string, key: string) => `c@1:${kind}/${key}`;
const facts = {
  [ref('fact', 'lit')]: { value_type: { type: 'bool' } },
  [ref('fact', 'mood')]: { value_type: { type: 'enum', values: ['calm', 'very_angry'] } },
  [ref('fact', 'coins')]: { value_type: { type: 'int' } },
};
const HOUR = 3600;
const calendar = {
  units_per_hour: HOUR,
  hours_per_day: 24,
  solar: [
    { at: 6 * HOUR, phase: 'day' },
    { at: 18 * HOUR, phase: 'dusk' },
  ],
};
const canon = {
  manifest: { time_policy: { rate: 50 } },
  facts,
  calendar,
  rooms: { [ref('room', 'mill')]: {} },
  items: { [ref('item', 'oar')]: {} },
  statuses: { [ref('status', 'wet')]: {} },
  world: { levelling: {} },
};
const view = { time: 19 * HOUR, calendar_status: { day: 1, hour: 19, solar: 'dusk' } };
beforeEach(() =>
  give({ canon: () => canon, here: () => 'yard', game: { view: () => ({ view }) } } as never),
);
const drawn = () => nodes(playRows());
const box = (label: string) => drawn().find((n) => n.props?.accessibilityLabel === label).props;
const typeIn = (label: string, text: string) => box(label).onChangeText(text);
const off = (label: string) => drawn().some((n) => words(n) === label && n.props?.disabled);
const press = (label: string) =>
  drawn()
    .find((n) => n.props?.accessibilityRole === 'button' && words(n) === label)
    .props.onPress();

// Break: a failed checkpoint's verdict dropped (every row reads its name only) or its step and why
// lost, or the failed count not counting it.
test('a checkpoint failed at step 3 says so in its row and counts one failed', async () => {
  playWith({
    game: () => undefined,
    heard: () => ({ checkpoints: [{ name: 'gate', ok: false, step: 3, why: 'the gate is shut' }] }),
  });
  playRows(); // the first draw asks for the names
  await settle();
  const text = drawn().map(words).join('|');
  assert.match(text, /step 3, refused: the gate is shut/);
  assert.match(text, /1 checkpoint fails/);
});

/** panel.tsx as the author preview loads it, over a chapter at rate 1 and a game that accepts. */
function panel(search = '?dev=1', more = {}) {
  const ts = createRequire(import.meta.url)('typescript');
  const js = ts.transpileModule(readFileSync(new URL('panel.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  let hooks: any;
  const canonical = JSON.stringify({
    manifest: { id: 'c', version: '1', title: 'c', time_policy: { rate: 1 } },
  });
  const modules: Record<string, unknown> = {
    react: {
      ...{ useRef: (v: unknown) => ({ current: v }), useEffect: (f: () => void) => f() },
      useMemo: (f: () => unknown) => f(),
    },
    'react-native': { Platform: { OS: 'web' } },
    '../../../protocol/fixtures/toolbox_showcase_hash.json': { sha256: 'h', canonical },
    './live.ts': { listen: () => () => {}, behind: () => () => {}, plays, overlay: {} },
    './place.ts': place,
    './cheat.ts': cheat,
    './shown.ts': shown,
    '../book/words.ts': { worded: {} },
    './prose_rules.ts': proseRules,
    './build/Build.tsx': {
      ...{ install: () => {}, start: () => () => {} },
      place: (h: unknown) => (hooks = h),
      ...more,
    },
  };
  const starts = { n: 0 };
  const context: { loka_dev_skew?: number } & Record<string, unknown> = {
    exports: {},
    process: { env: { EXPO_PUBLIC_LOKA_DEV_CARTRIDGE: '1' } },
    location: { search, reload: () => starts.n-- },
    URLSearchParams,
    localStorage: globalThis.localStorage,
    fetch: (...a: Parameters<typeof fetch>) => globalThis.fetch(...a), // each test's own
    document: { addEventListener: () => {} },
    require: (name: string) => modules[name],
  };
  context.globalThis = context;
  context.window = Object.assign(context, { addEventListener: () => {} });
  context.window.parent = context.window;
  runInNewContext(js, context);
  const sent: { action_key: string }[] = [];
  const opened = () => ({
    view: () => ({ view: {}, token: 't' }),
    invoke: (i: { action_key: string }) => (
      sent.push(i),
      { kind: 'saved', decision: { kind: 'accepted' } }
    ),
    entityIds: () => ({}),
    pending: () => false,
    subscribe: () => () => {},
    pulse: () => ({ kind: 'ready' }),
  });
  let game = opened();
  const session = { game: () => game };
  const startOver = () => void (starts.n++, (game = opened())); // a fresh game, as App.tsx's start over
  if (search)
    (context.exports as any).useAuthorPanel({ redraw: () => {}, session, startOver }, game);
  playWith({ game: () => hooks, heard: () => ({}) });
  return { context, hooks, sent, starts, game };
}

// Break: the tab's Set fact sent past panel.tsx's recording path (an accepted cheat no step, so
// `bin/loka check` and a reload never replay it), or sent as another cheat; Enter in a search doing nothing.
test('Set fact lit true is sent once and recorded as one dev_set_fact step', () => {
  const { hooks, sent } = panel();
  typeIn('Set a fact: search', 'li');
  box('Set a fact: search').onSubmitEditing();
  press('yes');
  assert.equal(sent.length, 1);
  const steps = hooks.place().steps;
  assert.equal(steps.length, 1);
  assert.equal(steps[0].intent.action_key, 'dev_set_fact');
  assert.equal(steps[0].intent.input.value, true);
});

// Break: Save PUTs other steps than the Book's (one dropped), or Replay jumps to other steps than
// the file's (none, or one dropped in play.tsx or panel.tsx's jump); a request that does not name the page's world, so
// the steps land in the world just switched to (loka-hcnlh.186).
test('Save PUTs the Book steps and Play from gate puts the file steps in the Book', async () => {
  const { wire } = await import('./build/roomedit.tsx');
  wire(
    async () => [200, {}],
    () => {},
    () => {},
  ); // run() acts only once wired
  const { hooks } = panel();
  typeIn('Set a fact: search', 'li');
  press('lit');
  press('yes');
  await settle();
  const saved = JSON.parse(JSON.stringify(hooks.place().steps)); // out of panel.tsx's realm
  const look = { intent: { action_key: 'look', input: {} } };
  const file = [look, look];
  const real = globalThis.fetch;
  const puts: unknown[] = [];
  const of = new Set<string>();
  globalThis.fetch = (async (
    _url: string,
    init: { method?: string; body: string; headers: any },
  ) => (
    of.add(init.headers['x-loka-world']),
    init.method === 'PUT'
      ? (puts.push(JSON.parse(init.body)), { ok: true, json: async () => ({}) })
      : {
          ok: true,
          json: async () => (_url.endsWith('/gate') ? { steps: file } : ['gate']),
        }
  )) as any;
  typeIn('checkpoint name', 'gate');
  press('Save checkpoint');
  await settle();
  assert.deepEqual(puts, [{ steps: saved }]);
  press('Play from gate');
  await settle();
  globalThis.fetch = real;
  assert.deepEqual(JSON.parse(JSON.stringify(hooks.place().steps)), file);
  assert.deepEqual([...of], ['farm']);
});

// Break: a pin the place never starts, so the Book ignores it, a pin
// replayed over a Book that already has steps, replayed again on the same load, or
// another world's (loka-hcnlh.186).
test('a Book pinned to gate replays it once, only while it has no steps', async () => {
  const { place } = await import('./build/Build.tsx');
  stored.set('loka.editor.start', 'gate');
  const asked: string[] = [];
  const jumps: unknown[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: string, { headers }: any) => (
    asked.push(`${headers['x-loka-world']} ${url}`),
    { ok: true, json: async () => ({ steps: ['look'] }) }
  )) as any;
  const game = (steps: unknown[]) => ({
    place: () => ({ steps }),
    jump: (s: unknown) => jumps.push([steps.length, s]),
  });
  place(game(['go north']) as any);
  place(game([]) as any);
  place(game([]) as any);
  await settle();
  globalThis.fetch = real;
  stored.delete('loka.editor.start');
  assert.deepEqual(asked, ['farm /__author/checkpoints/gate']);
  assert.deepEqual(jumps, [[0, ['look']]]); // the fresh Book, not the one with steps
});

// Break: what is done in the Book while a new build's reload waits, or after a start over there, left out of the
// place the reload puts back.
test('the place keeps a step made while the reload waits', () => {
  const page = globalThis as { loka_dev_hash?: string };
  page.loka_dev_hash = 'old'; // the page loaded it; a hot update has brought the chapter `h` since
  stored.set('loka-place', JSON.stringify({ hash: 'old', steps: [] }));
  const { hooks, context } = panel();
  const light = () => hooks.cheat({ op: 'set_fact', fact: 'lit', value: true });
  light();
  assert.equal(hooks.place().steps.length, 1);
  (context.exports as any).resetPlace();
  light();
  delete page.loka_dev_hash;
  stored.clear();
  assert.equal(hooks.place().steps.length, 1, 'after a start over');
});

// Break: the plain dev preview's reload waiting on Build, which it does not load; the author's not waiting for a pause.
test('only the author preview waits to reload', () => {
  const waits: unknown[] = [];
  const reloads = (search: string) => {
    const { context, starts } = panel(search, { oncePaused: (go: unknown) => waits.push(go) });
    (context.exports as any).reload();
    return [starts.n, waits.length];
  };
  assert.deepEqual(
    [reloads(''), reloads('?dev=1')],
    [
      [-1, 0],
      [0, 1],
    ],
  );
});

// Break: an accepted cheat from the page returns the Book's old stop note, which it then
// shows as the cheat's refusal.
test('an accepted cheat under an old stop note says nothing', () => {
  stored.clear();
  const stopped = { hash: 'h', at: 0, note: 'Place: old stop' };
  stored.set('loka-place', JSON.stringify({ hash: 'h', steps: [], stopped }));
  const { hooks, sent } = panel();
  assert.equal(hooks.cheat({ op: 'set_fact', fact: 'lit', value: true }), '');
  assert.equal(sent.length, 1);
  stored.clear();
});

// Break (review S1): a replay stopped by a fault, which names no step to discard, still offering Undo step.
test('a replay stopped without a refused step is still stopped', () => {
  for (const stopped of [{ hash: 'h', note: 'Place: a fault' }, undefined]) {
    stored.clear();
    stored.set('loka-place', JSON.stringify({ hash: 'h', steps: [], stopped }));
    const { hooks } = panel();
    // the page's own path is at `h`, so only a stop recorded for it stands
    assert.equal(hooks.place().stopped, !!stopped);
  }
  stored.clear();
});

// Break: the tab's minutes reach the clock as ms, as hours, or unscaled by the cartridge's rate; or the box a bare 60.
test('Advance 90 minutes at rate 1 moves the dev clock 5,400,000 ms', () => {
  const { context } = panel();
  assert.ok(drawn().some((n) => words(n) === 'minutes to move on'));
  typeIn('minutes to move on', '90');
  press('Advance');
  assert.equal(context.loka_dev_skew, 5_400_000);
});

// Break: Save offered without steps or for a name live.ts refuses (or a digit 9 refused), a failed PUT
// silent, a bad-name line before any name, a replay of a file with no steps list jumping, Pin not toggling, a failed count with no
// checkpoints heard, a zero Advance or an empty room offered, Set level with no attribute withheld,
// or a typed value parsed wrong ("5" a string, a bare word kept, 7 a number).
test('the tools gate their acts on what they need and send what was typed', async () => {
  const { wire } = await import('./build/roomedit.tsx');
  wire(
    async () => [200, {}],
    () => {},
    () => {},
  );
  const [cheats, jumps]: [unknown[], unknown[]] = [[], []];
  let steps: unknown[] = [];
  const game = {
    place: () => ({ steps }),
    loaded: { artifact: 'a', at: 0 },
    jump: (s: unknown) => jumps.push(s),
    advance: () => '',
    cheat: (c: unknown) => (cheats.push(c), ''),
  };
  playWith({ game: () => game as any, heard: () => ({}) });
  const labels = () =>
    drawn()
      .filter((n) => n.props?.accessibilityRole === 'button' && !n.props.disabled)
      .map(words);
  const text = () => drawn().map(words).join('|');

  typeIn('checkpoint name', '');
  assert.doesNotMatch(text(), /A name is up to 64/, 'no name typed, no complaint');
  typeIn('checkpoint name', '9gate9');
  assert.ok(!labels().includes('Save checkpoint'), 'no steps, no Save');
  const greyed = drawn().find((n) => n.props?.disabled && words(n) === 'Save checkpoint');
  assert.deepEqual(
    greyed.props.accessibilityState,
    { disabled: true },
    'greyed is a disabled control',
  );
  steps = [{ intent: { action_key: 'look' } }];
  assert.ok(labels().includes('Save checkpoint'), 'one step and 9gate9 save');
  typeIn('checkpoint name', 'Gate');
  assert.ok(!labels().includes('Save checkpoint'), 'a capital is refused');
  assert.match(text(), /A name is up to 64/);
  assert.doesNotMatch(text(), /fail/, 'no checkpoints heard, no failed count');

  const real = globalThis.fetch;
  globalThis.fetch = (async () => ({ ok: false, status: 409, json: async () => ({}) })) as any;
  typeIn('checkpoint name', 'gate');
  press('Save checkpoint');
  await settle();
  assert.match(text(), /Not saved: 409/);
  globalThis.fetch = (async () => ({ ok: false, status: 404, json: async () => ({}) })) as any;
  press('Play from gate');
  await settle();
  assert.match(text(), /Not replayed: 404/);
  globalThis.fetch = (async () => ({ ok: true, json: async () => ({}) })) as any;
  press('Play from gate');
  await settle();
  assert.match(text(), /no steps list/);
  assert.equal(jumps.length, 0);
  globalThis.fetch = real;

  press('Set as start');
  assert.equal(stored.get('loka.editor.start'), 'gate');
  const pin = () =>
    drawn().find((n) => n.props?.accessibilityRole === 'button' && words(n) === 'Set as start');
  assert.equal(pin().props.accessibilityState.selected, true);
  press('Set as start');
  assert.equal(stored.has('loka.editor.start'), false);
  assert.equal(pin().props.accessibilityState.selected, false);

  typeIn('minutes to move on', '0');
  assert.ok(!labels().includes('Advance'), 'zero minutes');
  typeIn('minutes to move on', '1');
  assert.ok(labels().includes('Advance'), 'one minute');
  typeIn('level', '2');
  press('Set level');
  await settle();
  assert.deepEqual(cheats, [{ op: 'set_level', level: 2, points: {} }]);
});

// Breaks: a thing found only by its key typed whole, the search left offering nothing in silence, another kind's cheat
// sent, or a fact given a value its type does not take.
test('Edit state finds each thing as it is typed and sends its own cheat', async (t) => {
  const cheats: unknown[] = [];
  const game = { place: () => ({ steps: [] }), cheat: (c: unknown) => (cheats.push(c), '') };
  playWith({ game: () => game as any, heard: () => ({}) });
  const pick = (label: string, typed: string, name: string) => (
    typeIn(`${label}: search`, typed),
    press(name)
  );
  const was = known.story;
  known.story = { names: { [ref('item', 'oar')]: 'a long paddle' } } as never;
  t.after(() => (known.story = was));
  typeIn('Go to room: search', 'zz');
  assert.ok(drawn().map(words).includes('No match'));
  pick('Go to room', 'IL', 'mill');
  pick('Give the player an item', 'oa', 'a long paddle'); // by its key
  pick('Apply a status', 'we', 'wet');
  pick('Set a fact', 'mood', 'mood');
  press('very angry');
  pick('Set a fact', 'coin', 'coins');
  typeIn('value', '1.5');
  assert.ok(off('Set'), 'a whole number only');
  typeIn('value', '7');
  press('Set');
  pick('Set a fact', 'coin', 'coins');
  assert.ok(off('Set'), 'the last fact’s number still there'); // review N2
  press('Another fact');
  await settle();
  assert.deepEqual(cheats, [
    { op: 'go_to_room', room: 'mill' },
    { op: 'hold_item', item: 'oar' },
    { op: 'apply_status', status: 'wet' },
    { op: 'set_fact', fact: 'mood', value: 'very_angry' },
    { op: 'set_fact', fact: 'coins', value: 7 },
  ]);
});

// Breaks: a level asked for in a world that has none, which the game always refuses.
test('Set level is there only in a world with levels', () => {
  playWith({ game: () => ({ place: () => ({ steps: [] }) }) as any, heard: () => ({}) });
  for (const field of ['level', 'attribute', 'points']) typeIn(field, ''); // what the tests before typed
  for (const [level, on] of [
    ['', false],
    ['abc', false], // Break (review N1): sent as NaN
    ['3', true],
  ] as const) {
    typeIn('level', level);
    assert.equal(!off('Set level'), on, level);
  }
  typeIn('attribute', 'might');
  typeIn('points', 'abc'); // Break (review N7): its points sent as NaN
  assert.ok(off('Set level'));
  typeIn('points', '2');
  assert.ok(!off('Set level'));
  give({ canon: () => ({ ...canon, world: {} }), game: { view: () => ({ view }) } } as never);
  assert.ok(!drawn().map(words).includes('Set level'));
});

// Breaks: the line on the strip not saying when it is, left behind as the clock goes on, or redrawn on every pulse.
test('the play line follows the clock', (t) => {
  const line = () =>
    words(nodes(playing(false, () => {})).find((n) => n.key === 'play' && n.props.onPress));
  const real = strip.redraw;
  let redraws = 0;
  strip.redraw = () => void redraws++;
  t.after(() => (strip.redraw = real));
  playWith({ game: () => undefined, heard: () => ({}) });
  updated({ kind: 'pulse' } as never);
  assert.equal(line(), 'Playtest · 19:00 on day 1');
  redraws = 0;
  updated({ kind: 'pulse' } as never);
  assert.equal(redraws, 0);
  const later = { ...view, calendar_status: { ...view.calendar_status, day: 2, hour: 0 } };
  give({ canon: () => canon, game: { view: () => ({ view: later }) } } as never);
  updated({ kind: 'pulse' } as never);
  assert.deepEqual([redraws, line()], [1, 'Playtest · 0:00 on day 2']);
  // Break: Next round not there until the hour changes
  const fight = { ...later, combat: { interval: 150 } };
  give({ canon: () => canon, game: { view: () => ({ view: fight }) } } as never);
  for (const _ of [1, 2]) updated({ kind: 'pulse' } as never);
  assert.equal(redraws, 2);
  // Break (self-review): an open why left as it was while the author plays on within the hour
  redraws = 0;
  opened.add('why reactions/x.json when');
  t.after(() => opened.delete('why reactions/x.json when'));
  const place = { id: 'yard', description: { key: 'room.yard' } };
  updated({ kind: 'state', projection: { view: { place } } } as never);
  assert.equal(redraws, 1);
});

// Breaks: the time told wrong, a part of the day reached at the wrong hour (one already passed today is tomorrow's, the
// one starting now is a whole day off), or Undo step offered with nothing to undo.
test('the page says when it is, and goes on to a part of the day', () => {
  const [advanced, undone]: [number[], number[]] = [[], []];
  let steps: unknown[] = [];
  let stopped = false;
  const game = {
    place: () => ({ steps, stopped }),
    advance: (n: number) => (advanced.push(n), ''),
    undoStep: () => undone.push(steps.length),
  };
  playWith({ game: () => game as any, heard: () => ({}) });
  assert.ok(drawn().map(words).includes('It is 19:00 on day 1, dusk.'));
  for (const b of ['Advance an hour', 'Until day', 'Until dusk']) press(b);
  assert.deepEqual(advanced, [60, 11 * 60, 23 * 60]);
  const [day, dusk] = calendar.solar as [{ at: number; phase: string }, (typeof calendar.solar)[0]];
  assert.equal(until(dusk, dusk.at, calendar), 24 * 60);
  assert.equal(until(day, day.at - 1, calendar), 1);
  // Break: a calendar that leaves out its hours, as the format allows, gives no number (NaN)
  assert.equal(until({ at: 20 * 3600 }, 18 * 3600, { solar: [] }), 120);
  assert.ok(off('Undo step'));
  steps = ['look'];
  press('Undo step');
  assert.deepEqual(undone, [1]);
  // Break (review S1): a replay stopped partway, and a press loses a step that was never played
  stopped = true;
  assert.ok(off('Undo step'));
  // Break (review S2): an hour that is no whole number of minutes, which the game does not advance
  give({
    canon: () => ({ ...canon, calendar: { ...calendar, units_per_hour: 100 } }),
    game: { view: () => ({ view }) },
  } as never);
  press('Advance an hour');
  assert.equal(advanced.at(-1), 2);
});

// Breaks: a fight standing still in the playtest with nothing on the page that moves it on (F27), Next round shown with
// no fight, or going on by another time than the round's own.
test('a fight goes on a round at a press', () => {
  const fighting = { view: { ...view, combat: { interval: 150 } } };
  const advanced: number[] = [];
  const game = { place: () => ({ steps: [] }), advance: (n: number) => (advanced.push(n), '') };
  playWith({ game: () => game as any, heard: () => ({}) });
  const strip = () => nodes(playing(false, () => {}));
  const next = () => strip().find((n) => n.props?.onPress && words(n) === 'Next round');
  assert.equal(next(), undefined);
  give({ canon: () => canon, game: { view: () => fighting } } as never);
  next()!.props.onPress();
  assert.deepEqual(advanced, [2.5]);
  // Break: a world with no clock offered to move on by a button that does nothing (#981's review, S1)
  const { manifest: _, ...still } = canon;
  give({ canon: () => still, game: { view: () => fighting } } as never);
  assert.equal(next(), undefined);
  const opens: string[] = [];
  known.open = (id) => void opens.push(id);
  strip()
    .find((n) => n.props?.onPress && words(n) === 'No clock')!
    .props.onPress();
  assert.ok(off('Advance an hour') && off('Advance'));
  assert.ok(drawn().some((n) => words(n).startsWith('This world has no clock, ')));
  drawn()
    .find((n) => n.props?.onPress && words(n) === 'World settings')!
    .props.onPress();
  assert.deepEqual(opens, ['play', 'def:cartridge.json']);
});

// Break: Undo step dropping more than the last step, or starting the game over without playing the rest.
test('Undo step plays the game again up to the step before', () => {
  stored.clear();
  const { hooks, sent } = panel();
  for (const value of [true, false]) hooks.cheat({ op: 'set_fact', fact: 'lit', value });
  assert.equal(sent.length, 2);
  // Break: a round that is a part of a minute not passed on (Next round), or no time taken for time
  const steps = hooks.place().steps.length;
  hooks.advance(2.5);
  hooks.advance(0);
  hooks.advance(NaN);
  assert.equal(JSON.stringify(hooks.place().steps.slice(steps)), '[{"advance":150000}]');
  hooks.undoStep();
  hooks.undoStep();
  assert.equal(hooks.place().steps.length, 1);
  assert.equal((sent.at(-1) as any).input.value, true);
  stored.clear();
});

// Breaks: a shut section drawn, so opening the page alone asks the author server for the last step's report.
test('a section is drawn only while it is open', () => {
  playWith({ game: () => undefined, heard: () => ({}) });
  assert.ok(!drawn().map(words).includes('Game not loaded'));
  press('Last step');
  assert.ok(drawn().map(words).includes('Game not loaded'));
  press('Last step');
});

// Break: the last edit's timing it took from the strip not drawn (audit F2.1), a quick one's told as well, or the time since
// told as its own.
test("the page's foot has the last edit's timing, when it was slow", () => {
  const timings = { at: 0, compile: 2100, publish: 1, kind: 'prose' };
  playWith({ game: () => undefined, heard: () => ({ timings }) as any });
  const label = (n: any) => n.props?.accessibilityLabel ?? '';
  const told = () =>
    drawn()
      .filter((n) => /^Last edit timing/.test(label(n)))
      .map(label);
  assert.deepEqual(told(), ['Last edit timing, over 300 ms']);
  assert.equal(timing({ at: 0, compile: 900, publish: 1, kind: 'prose' }), null, 'a quick one');
  const built = { at: 0, compile: 9, publish: 1, kind: 'structural', sha256: 'a' } as const;
  const after = (at: number) => !!timing(built, { sha256: 'a', at });
  assert.deepEqual(
    [after(59_000), after(142_000)],
    [true, false],
    'a Book opened later is no slow change',
  );
});

// Breaks (final review F2): Go there starting the playtest again, so what the player holds, wears and has begun is gone; or
// nothing said when it had to, as in a fight; or no way to start again when that is wanted.
test('Go there is one more step of the play; Start again is its own press', () => {
  stored.clear();
  const { hooks, starts, game } = panel();
  hooks.cheat({ op: 'set_fact', fact: 'lit', value: true });
  assert.deepEqual([hooks.goTo('hall'), starts.n], ['', 0]);
  const keys = [...hooks.place().steps].map((s: any) => s.intent.action_key);
  assert.deepEqual(keys, ['dev_set_fact', 'dev_go_to_room']);
  Object.assign(game, {
    invoke: () => ({ kind: 'saved', decision: { kind: 'rejected', error: { code: 'resting' } } }),
    roomIds: () => ({ 'c@1:room/inn': '7' }),
    view: () => ({ view: { place: { id: '7' } }, token: 't' }),
  });
  assert.match(hooks.goTo('hall'), /resting/, 'refused: they stay, and it says why');
  assert.deepEqual([hooks.place().steps.length, starts.n], [2, 0], 'and what they did is kept');
  assert.equal(hooks.goTo('inn'), '', 'they are there');
  playWith({ game: () => hooks as any, heard: () => ({}) });
  press('Start again');
  assert.equal(hooks.place().steps.length, 0);
  assert.ok(off('Start again'), 'nothing to start again from');
  stored.clear();
});

// The playtest page's readers (author/build/reading.tsx) and Balance (numbers.tsx): Game state, Last step and
// the reports as drawn and pressed over a controlled game and watcher.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { readRows } = await import('./build/reading.tsx');
const { factRows } = await import('./shown.ts');
const { numberRows } = await import('./build/numbers.tsx');
const build = await import('./build/Build.tsx'); // its updates reach Last step
const { ink } = await import('./build/build.ts');
const { known } = await import('./build/known.ts');
const settle = () => new Promise((r) => setTimeout(r));
let clock = 0; // performance.now, so a report's timing is the test's
performance.now = () => clock;
let sent: { url: string; body?: unknown }[] = [];
let answer: (url: string) => Promise<unknown> = async () => ({ ok: true, json: async () => [] });
Object.assign(globalThis, {
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  fetch: (url: string, init?: { body?: string }) => (
    sent.push({ url, body: init?.body && JSON.parse(init.body) }),
    answer(url)
  ),
});
const replies = (ok: boolean, told: unknown) => async () => ({
  ok,
  json: async () => told,
  text: async () => String(told),
});
const refused = async () => {
  throw new Error('watcher down');
};

/** A game whose state the test sets: one action and one fact, at step `steps`. */
let state: any;
const at = (steps: number, lamp: unknown, hash = 'h1') =>
  (state = {
    hash,
    steps: Array(steps).fill({}),
    facts: [
      { row: 'f.lamp', id: 'p@1:fact/lamp_lit', key: 'lamp_lit', value: lamp, set: true },
      { row: 'f.door', id: 'p@1:fact/door_open', key: 'door_open', value: false, set: false },
    ],
    shown: {
      room: 'Hall',
      people: [],
      held: [],
      pools: [],
      statuses: [],
      clock: { time: 0 },
      quests: [],
    },
  });
const game = {
  state: () => state,
  place: () => ({ steps: [] }),
  canon: () => ({}),
  game: { trace: () => ['look', 'n'] },
};
build.place(game as never);
let [reader, book]: [string, unknown] = ['Game state', game];
const drawn = () =>
  reader === 'Balance' ? numberRows(state.hash) : readRows(reader, book as never);
const text = () =>
  nodes(drawn())
    .filter((n) => typeof n.props?.children === 'string')
    .map((n) => n.props.children)
    .join('|');
const tone = (t: string) => nodes(drawn()).find((n) => n.props?.children === t).props.style.color;
const press = (label: string) =>
  nodes(drawn())
    .find((n) => n.props?.accessibilityRole === 'button' && words(n) === label)
    .props.onPress();
const pressed = async (...labels: string[]) => {
  for (const l of labels)
    if (['Game state', 'Last step', 'Balance'].includes(l)) reader = l;
    else press(l);
  drawn(); // the redraw a press asks for
  await settle();
  await settle();
};

// Break: the before/after pair folded on draw instead of on every update (a step taken with the
// notebook shut pairs with an older one), a fact that did not change listed, an unset value not read
// as unset, a matched rule that did not fire not marked or put before one that did, or a slow report not said (past 2000 ms).
test('Step after a move lists exactly the facts it changed and the rule that looked', async () => {
  for (const [n, lamp] of [
    [0, false],
    [1, null],
    [2, true],
  ] as const)
    build.updated((at(n, lamp), { kind: 'pulse' }) as never); // as panel.tsx's subscription
  const told = {
    ordinal: 2,
    command: 'light lamp',
    outcome: 'accepted',
    quests: [],
    reactions: [
      { rule: 'hush', causes: [{ filters: {} }], fired: 0 },
      { rule: 'glow', causes: [{ filters: {} }], fired: 1 },
      { rule: 'idle', causes: [], fired: 0 },
    ],
  };
  const taking = (ms: number) => async () => ((clock += ms), replies(true, told)());
  answer = taking(2000);
  await pressed('Last step');
  assert.equal(sent.at(-1)!.url, '/__author/why');
  assert.match(
    text(),
    /Step 2 · light lamp accepted\|asked in 2000 ms\|Facts changed \(1\)\|lamp lit: unset → yes\|Quests changed \(0\)\|none\|Rules checked \(2\)\|glow\|Ran\.\|hush\|Not run\.$/,
  );
  assert.equal(tone('Ran.'), ink('fg'));
  assert.equal(tone('Not run.'), ink('danger'));
  build.updated((at(3, true), { kind: 'pulse' }) as never);
  answer = taking(2001);
  await pressed('Last step');
  assert.match(text(), /\|asked in 2001 ms \(slow\)\|/);
  build.updated((at(4, true), { kind: 'pulse' }) as never);
  answer = replies(false, 'replay failed');
  await pressed('Last step');
  assert.match(text(), /Step 4\|replay failed\|Facts changed \(0\)/);
  assert.doesNotMatch(text(), /Loading/, 'refused, it waits for nothing');
  build.updated((at(5, true), { kind: 'pulse' }) as never);
  answer = refused;
  await pressed('Last step');
  assert.match(text(), /Step 5\|watcher down/);
});

// Breaks: `Facts changed (0)` on the step that sets a fact for the first time, or first sets it of a second person: its
// row is a new one, not its default's.
test('Last step says the first time a fact is set, from its default', async () => {
  const dial = { fact: { cartridge_id: 'c', cartridge_version: '1', kind: 'fact', key: 'dial' } };
  const of = (subject_id?: string) => JSON.stringify({ ...dial, subject_id });
  const declared = { 'c@1:fact/dial': { key: 'dial', value_type: { default: 0 } } };
  let steps = 20;
  const said = async (held: object) => {
    const facts = factRows(held as never, declared);
    build.updated((state = { ...at(steps++, true), facts }) as never);
    await pressed('Last step');
    return /Facts changed.*(?=\|Quests changed)/.exec(text())![0];
  };
  await said({});
  assert.equal(await said({ [of()]: 1 }), 'Facts changed (1)|dial: 0 → 1');
  await said({});
  assert.equal(await said({ [of()]: 0 }), 'Facts changed (0)|none');
  await said({ [of('ann')]: 1 });
  assert.equal(
    await said({ [of('ann')]: 1, [of('bob')]: 2 }),
    'Facts changed (1)|dial (bob): 0 → 2',
  );
});

/** Last step's answer over `reactions`, at a step of its own, the story naming each `p@1:reaction/<key>`. */
const checked = async (steps: number, names: Record<string, string>, reactions: object[]) => {
  build.updated((at(steps, true), { kind: 'pulse' }) as never);
  const refs = Object.entries(names).map(([k, v]) => [`p@1:reaction/${k}`, v]);
  known.story = { names: Object.fromEntries(refs) } as never;
  answer = replies(true, { command: 'wait', outcome: 'accepted', quests: [], reactions });
  await pressed('Last step');
};

// Break: a rule listed by its ref, its name opening the wrong rule's file or none, or its verdict told
// without how often it ran.
test('Step: a rule checked is named as its page is, and opens it', async (t) => {
  const opened: string[] = [];
  const open = known.open;
  known.open = (id: string) => void opened.push(id);
  t.after(() => Object.assign(known, { files: {}, story: undefined, open })); // a failed assert leaves no stub behind
  known.files = { 'p@1:reaction/hush': 'reactions/hush.yaml' };
  await checked(7, { hush: 'When the player waits', glow: 'When the lamp is lit' }, [
    { rule: 'p@1:reaction/glow', causes: [{ filters: {} }], fired: 2 }, // no file: words alone
    { rule: 'p@1:reaction/hush', causes: [{ filters: {} }], fired: 0 },
  ]);
  assert.match(text(), /\|When the lamp is lit\|Ran 2 times\.\|When the player waits\|Not run\.$/);
  await press('When the player waits');
  assert.deepEqual(opened, ['def:reactions/hush.yaml']);
});

// Break: why a rule did not run told by a condition that held, by the wrong way round of one under a `not`, by one
// way of several, or by the fact that `once` and `cooldown` become; or a long list of rules not folded.
test('Step says why a rule did not run in its page’s words', async (t) => {
  t.after(() => Object.assign(known, { story: undefined }));
  const fact = (key: string, held: number, more: object) => ({
    op: 'fact_compare',
    fact: { key },
    held,
    ...more,
  });
  const lit = (held: number) => fact('lamp_lit', held, { equals: true });
  const whens: Record<string, [object, string]> = {
    second: [
      { op: 'all', held: 0, items: [lit(1), fact('door_open', 0, { equals: true })] },
      'only if door open is yes.',
    ],
    not: [{ op: 'not', held: 0, item: lit(1) }, 'only if lamp lit is not yes.'],
    ways: [{ op: 'any', held: 0, items: [lit(0), lit(0)] }, 'its condition does not hold.'],
    once: [
      { op: 'not', held: 0, item: fact('once_done', 1, { equals: true }) },
      'it happens only once.',
    ],
    rest: [
      { op: 'time_since', held: 0, fact: { key: 'rest_at' }, at_least: 3600 },
      'it does not happen again for 1 hour',
    ],
    last: [lit(0), 'only if lamp lit is yes.'],
  };
  const names = Object.fromEntries(Object.keys(whens).map((k) => [k, `When ${k}`]));
  await checked(
    9,
    names,
    Object.entries(whens).map(([k, [when]]) => ({
      rule: `p@1:reaction/${k}`,
      causes: [{ filters: {} }],
      fired: 0,
      when,
    })),
  );
  assert.doesNotMatch(text(), /When last/, 'past five, folded');
  await press('All 6');
  for (const [k, [, why]] of Object.entries(whens))
    assert.ok(text().includes(`|When ${k}|Not run: ${why}`), `${k}: ${text()}`);
});

// Break: a quest a rule began and ended in the step unsaid, or said by its key or its state alone.
test('Step names the quest it moved and the ending it came to, and opens it', async (t) => {
  const LATE = 'p@1:quest/late_errand';
  Object.assign(known, { files: { [LATE]: 'quests/late_errand.json' } });
  const [opens, open]: [string[], typeof known.open] = [[], known.open];
  known.open = (id: string) => void opens.push(id);
  t.after(() => Object.assign(known, { files: {}, open }));
  build.updated((at(8, true), { kind: 'pulse' }) as never);
  answer = replies(true, {
    command: 'move',
    outcome: 'accepted',
    quests: [{ quest: LATE, state: 'failed', outcome: 'too_late' }],
    reactions: [],
  });
  await pressed('Last step');
  assert.match(text(), /\|Quests changed \(1\)\|late errand: failed, too late\|/);
  await pressed('late errand: failed, too late');
  assert.deepEqual(opens, ['quest:late_errand']);
});

// Break: a late /why reply for an older step overwriting the newer step's report (shown as nothing,
// and never asked again).
test('Step keeps the newer report when an older reply lands after it', async () => {
  let late!: () => void;
  answer = () =>
    new Promise(
      (r) =>
        (late = () =>
          r(
            replies(true, {
              ordinal: 6,
              command: 'n',
              outcome: 'accepted',
              quests: [],
              reactions: [],
            })(),
          )),
    );
  build.updated((at(6, true), { kind: 'pulse' }) as never);
  await pressed('Last step');
  build.updated((at(7, true), { kind: 'pulse' }) as never);
  answer = replies(true, {
    ordinal: 7,
    command: 'look',
    outcome: 'accepted',
    quests: [],
    reactions: [],
  });
  await pressed('Last step');
  late();
  await settle();
  await settle();
  assert.match(text(), /^Step 7 · look accepted\|/);
  answer = refused; // as the test before left it
});

// Break: Step asking the watcher before the first step, or past its 400-step replay budget (or
// refusing at 400).
test('Step before the first step and past 400 steps says so without asking', async () => {
  at(0, false);
  sent = [];
  await pressed('Last step');
  assert.match(text(), /^Take a step in the game first\.$/);
  at(400, false);
  await pressed('Last step');
  assert.match(text(), /^Step 400\|/);
  at(401, false);
  await pressed('Last step');
  assert.match(text(), /^Step is off past 400 steps/);
  assert.equal(sent.length, 1); // step 400's, alone
});

const report = {
  hash: 'h1',
  pacing: {
    report: {
      pools: { seeds: 4, days: 2, hours_played: 30, pools: [] },
      levels: [
        { level: 1, experience: 0, step: 10, points: 1, kills: [] },
        { level: 2, experience: 10, step: 20, points: 1, kills: [] },
        { level: 3, experience: 30, step: 30, points: 2, kills: [] },
      ],
    },
  },
  fights: { why: 'no fight sim here' },
};
// Break: a level row dropped or doubled, the header lost, a failed run silent, or a report for an
// older cartridge drawn as current.
test('Numbers draws one row per level under its header; a failure and a stale report say so', async () => {
  answer = replies(true, report);
  await pressed('Balance', 'Run');
  assert.equal(sent.at(-1)!.url, '/__author/numbers');
  const levels = text().split('|Levels|')[1].split('|Fights|')[0].split('|');
  assert.deepEqual(levels, [
    'level · XP · step · points · kills for the step',
    '1 · 0 · 10 · 1 · no kill gives XP',
    '2 · 10 · 20 · 1 · no kill gives XP',
    '3 · 30 · 30 · 2 · no kill gives XP',
  ]);
  assert.match(text(), /\|Fights\|no fight sim here$/);
  assert.doesNotMatch(text(), /Older than/);
  at(1, true, 'h2');
  assert.match(text(), /Out of date: run again/);
  answer = replies(false, 'sim crashed');
  await pressed('Run');
  assert.match(text(), /Report failed: sim crashed/);
  answer = refused;
  await pressed('Run');
  assert.match(text(), /Report failed: watcher down/);
});

// Break (loka-mgcff.24): Game state in keys (`hp 20/20 perfect_health`), a `~` shown, or a fact named by its key when
// what it means is written; and one no longer found by that key.
test('Game state says pools, statuses and facts in words, and what is unwritten so', async (t) => {
  at(1, true);
  const pool = { key: 'hp', current: 20, maximum: 20, band: '~', tone: 'normal' };
  Object.assign(state.shown, {
    room: '~',
    pools: [pool, { ...pool, key: 'resource_1', band: 'in good health' }],
    statuses: [{ label: '~' }],
  });
  Object.assign(known, {
    story: { facts: [{ ref: 'p@1:fact/lamp_lit', meaning: 'the lamp burns; set once' }] },
  });
  t.after(() => Object.assign(known, { story: undefined }));
  await pressed('Game state');
  assert.match(
    text(),
    /Room\|Unwritten\|.*Pools\|HP 20\/20 Unwritten\|resource 1 20\/20 in good health\|Statuses\|Unwritten\|/,
  );
  const search = (words: string) =>
    nodes(drawn())
      .find((n) => n.props?.accessibilityLabel === 'Search quests and facts')
      .props.onChangeText(words);
  t.after(() => search(''));
  search('lamp_lit');
  assert.match(text(), /Facts\|the lamp burns: yes$/);
});

// Break: a fact at its declared default read as set by play, the room or a section lost, an empty section left a
// bare heading, a search that hides nothing, or a fact with no way to what sets it.
test('Game state reads the room and each fact, finds one, and opens it', async (t) => {
  at(1, false);
  await pressed('Game state');
  const labels = () =>
    nodes(drawn())
      .filter((n) => n.props?.accessibilityRole === 'button')
      .map(words);
  assert.match(
    text(),
    /\|?Room\|Hall\|People\|none\|Inventory\|none\|Pools\|none\|Statuses\|none\|Clock\|.+\|Quests\|none\|Facts\|/,
  );
  assert.deepEqual(labels(), ['lamp lit: no', 'door open: no (default)']);
  state.shown.quests = [{ quest: 'errand', state: 'objectives_complete' }];
  const ERRAND = 'p@1:quest/errand';
  Object.assign(known, {
    nodes: [
      { kind: 'quest', ref: 'p@1:quest/first' },
      { kind: 'quest', ref: ERRAND },
    ],
    files: { [ERRAND]: 'quests/errand.json' },
  });
  t.after(() => Object.assign(known, { nodes: [], files: {} }));
  const [opens, open]: [string[], typeof known.open] = [[], known.open];
  known.open = (id: string) => void opens.push(id);
  t.after(() => (known.open = open));
  await pressed('errand: the goal is met'); // as its page says it
  nodes(drawn())
    .find((n) => n.props?.accessibilityLabel === 'Search quests and facts')
    .props.onChangeText('Door_o'); // as its key, too (review N3)
  assert.deepEqual(labels(), ['door open: no (default)']);
  await pressed('door open: no (default)');
  // Break (review N6): a value with a `_` not found as it reads
  state.facts.push({
    row: 'f.mood',
    id: 'p@1:fact/mood',
    key: 'mood',
    value: 'very_angry',
    set: true,
  });
  nodes(drawn())
    .find((n) => n.props?.accessibilityLabel === 'Search quests and facts')
    .props.onChangeText('very_angry');
  assert.deepEqual(labels(), ['mood: very_angry']);
  assert.deepEqual(opens, ['quest:errand', 'trace:p@1:fact/door_open']);
});

// Break: a reader drawn, or an update folded, before the Book has a game or a state.
test('with no game or no state yet, the readers say so and an update is harmless', async () => {
  for (const none of [undefined, { ...game, state: () => undefined }]) {
    build.place(none as never);
    book = none;
    build.updated({ kind: 'pulse' } as never);
    assert.match(text(), /Game not loaded$/);
  }
  build.place(game as never);
});

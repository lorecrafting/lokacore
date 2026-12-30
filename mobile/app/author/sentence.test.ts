// size: allow 606, one page's harness: rules, conditions and steps are read by one sentence
// The sentence as Build draws and writes it (author/build/sentence.tsx, sentencepick.tsx) on rules, conditions
// and a conversation's steps; the words themselves are kernel/ts/test/say.test.ts's.
// mutate-covers: author/build/sentence.tsx
// mutate-covers: author/build/condition.tsx
// mutate-covers: author/build/sentencepick.tsx
// mutate-covers: author/build/world.tsx
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { known } = await import('./build/known.ts');
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx'); // the app's registration of the def: sheet
const { WORDS } = await import('./build/sentence.tsx');
const PICK = (await import('./build/sentencepick.tsx')).WORDS;
const { WORDS: FACT, withFact } = await import('./build/factvalue.tsx');
const { opened: openPickers, holding } = await import('./build/formwrite.ts');
const { give } = await import('./build/given.ts');
const { asRule } = await import('./build/order.ts');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r));
const every = (read('protocol/capability_registry.json') as { key: string; version: number }[]).map(
  (c) => [c.key, c.version],
);
const files = new Map<string, unknown>([
  ['cartridge.json', { requires: { capabilities: Object.fromEntries(every) } }],
  ['text.json', { 'bram.hello': 'Well met.' }],
]);
const node = (kind: string, key: string) => ({ ref: `w@1:${kind}/${key}`, kind });
let facts: unknown[] | undefined; // the facts of the world, for the tests that name some
const graph = {
  nodes: [
    node('room', 'yard'),
    node('room', 'inn'),
    node('npc', 'bram'),
    node('item', 'key'),
    node('barrier', 'gate'),
    node('action', 'ring'),
  ],
  edges: [],
};
const filed = { 'w@1:action/ring': 'areas/low/actions/ring.json' };
const names = { 'w@1:npc/bram': 'Old Bram', 'w@1:room/inn': 'The Inn', 'w@1:action/ring': 'Ring the bell' }; // prettier-ignore
type Op = { path: unknown[]; value?: any; delete?: true };
const posts: { file: string; ops: Op[] }[] = [];
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (posts.push(sent), [200, { id: posts.length }]);
  if (path === '/story') return [200, { map: [], graph, names, files: filed, facts }];
  if (path === '/templates' || path.startsWith('/users?')) return [200, []];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1] ?? '');
  const kind = file.replace(/^areas\/\w+\//, '').split(/[/.]/)[0];
  return files.has(file)
    ? [200, { bytes: JSON.stringify(files.get(file)), sha256: 'S', kind }]
    : [404, null];
}
const none = () => {};
story(api, none, none, none);
await settle();

let n = 0;
/** `doc` opened as a new file of `kind`: what its sheet draws, and its gestures. */
async function opened(kind: string, doc: object) {
  const file = `${kind}/s${n++}.json`;
  files.set(file, doc);
  for (const k of ['on', 'when', 'steps']) openPickers.add(`tray ${file}:["${k}"] talk`); // a rule's lines, each pencil pressed
  for (let i = 0; i < 3; i++) (sheets.def.body(file), await settle());
  const shown = () => nodes(sheets.def.body(file));
  const button = (label: string, i = 0) =>
    shown().filter((x) => x.props?.accessibilityRole === 'button' && words(x) === label)[i];
  const press = async (label: string, i = 0) => {
    const b = button(label, i);
    assert.ok(b, `no ${label}: ${shown().map(words).filter(Boolean).slice(0, 80).join(' | ')}`);
    (b.props.onPress(), await settle());
    return posts.splice(0).flatMap((p) => p.ops);
  };
  /** Presses the control whose key starts with `key`, whatever it says. */
  const tap = async (key: string) => {
    const b = shown().find((x) => x.props?.onPress && String(x.key).startsWith(key));
    assert.ok(b, `no ${key}`);
    (b.props.onPress(), await settle());
    return posts.splice(0).flatMap((p) => p.ops);
  };
  const parts = () =>
    shown()
      .filter((x) => String(x.key).startsWith('part '))
      .map((x) => String(x.key).slice(5))
      .sort();
  const block = (path: unknown[]) =>
    shown().find((x) => x.key === `${file}:${JSON.stringify(path)}`);
  const picks = () =>
    shown()
      .filter((x) => String(x.key).startsWith('branch '))
      .map((x) => String(x.key).slice(7));
  return {
    file,
    shown,
    button,
    press,
    tap,
    parts,
    picks,
    said: (path: unknown[]) => words(block(path)),
  };
}
const HAS = { op: 'has_item', item: 'key' };
const HERE = { op: 'npc_present', npc: 'bram' };

// Breaks: a rule's parts drawn as bare forms, or headed by the schema's `on`, `when`, `steps`; a name drawn as its key.
test('a rule reads When, Only if, Then', async () => {
  const s = await opened('reactions', {
    on: { event: 'entity_entered_room', npc: 'bram', room: 'inn' },
    when: { op: 'not', item: HAS },
    steps: [{ op: 'experience.grant', amount: 20 }],
  });
  assert.equal(s.said(['on']), 'Old Bram enters The Inn');
  assert.ok(s.said(['when']).includes('the player does not have key'), s.said(['when']));
  assert.equal(s.said(['steps', 0]), 'give 20 XP');
  for (const w of ['When Old Bram enters The Inn', WORDS.if, WORDS.then])
    assert.ok(
      s.shown().some((x) => words(x) === w),
      w,
    );
});

// Breaks: a rule with no condition hiding Only if behind Add…, its first one written elsewhere; When after Then.
test('a rule with no condition reads Always, between When and Then', async () => {
  const s = await opened('reactions', { steps: [], once: true, on: { event: 'clock_hour' } });
  const heads = s
    .shown()
    .map(words)
    .filter((w) => ['Every hour', WORDS.if, WORDS.then].includes(w));
  assert.deepEqual([...new Set(heads)], ['Every hour', WORDS.if, WORDS.then]);
  assert.ok(s.said(['when']).includes(WORDS.always));
  await s.press('＋ Add to it');
  const offers = s
    .shown()
    .flatMap((x) => /^(?:add|mechanic) (\w+) /.exec(String(x.key))?.[1] ?? []);
  assert.ok(offers.includes('after') && !offers.includes('when'), `offered again: ${offers}`);
  assert.ok(!offers.includes('zone'), 'an hour happens in no room, so zones.ex refuses it');
  await s.press(WORDS.condition);
  assert.deepEqual(await s.press('the player holds no lit light'), [
    { path: ['when'], value: { op: 'light_off' } },
  ]);
});

// Breaks: a word's press opening nothing, or its pick writing to another field or as two writes.
test('a word opens its own picker and a pick writes that field', async () => {
  const s = await opened('reactions', {
    on: { event: 'barrier_changed', barrier: 'gate', to: 'open' },
    steps: [],
  });
  assert.equal(s.button('locked'), undefined, 'shut until pressed');
  await s.press('open');
  assert.deepEqual(await s.press('locked'), [{ path: ['on', 'to'], value: 'locked' }]);
  await s.press('open');
  assert.deepEqual(await s.press('open, closed or locked'), [{ path: ['on', 'to'], delete: true }]);
});

// Breaks: a verb's picker that keeps no shared field, seeds no reference, or sends two writes; the entering
// event written without the room the compiler asks for.
test('another verb keeps what both take and starts at the room played', async () => {
  const was = known.here;
  known.here = () => 'inn';
  try {
    const s = await opened('reactions', {
      on: { event: 'item_dropped', item: 'key' },
      steps: [{ op: 'fact.assign', fact: 'debt', value: 1 }],
    });
    await s.press('the player drops');
    assert.deepEqual(await s.press('the player enters any room'), [
      { path: ['on'], value: { event: 'entity_entered_room', room: 'inn', player: true } },
    ]);
    await s.press('set');
    const [o, ...more] = await s.press('set … to the current time');
    assert.deepEqual(
      [o, more],
      [{ path: ['steps', 0], value: { op: 'fact.stamp', fact: 'debt' } }, []],
    );
  } finally {
    known.here = was;
  }
});

// Breaks: a picker offering a step its compiler refuses there: a spell's damage in a rule, a rule's in a
// conversation (steps.ex @ops), or one bound to its event after a wait (waits.ex).
test('the step picker offers what the compiler takes in that place', async () => {
  const rule = { on: { event: 'clock_hour' }, steps: [{ op: 'wait', seconds: 5 }] };
  const s = await opened('reactions', rule);
  await s.press('later, after');
  assert.ok(s.picks().includes('npc.move') && !s.picks().includes('damage'));
  await s.press(WORDS.step);
  assert.ok(s.picks().includes('narrate') && !s.picks().includes('npc.move'), String(s.picks()));
  assert.ok(
    s.shown().some((x) => words(x) === PICK.late),
    'and says why',
  );
  const late = await opened('reactions', { ...rule, after: 60, steps: [] });
  await late.press(WORDS.step);
  assert.ok(!late.picks().includes('quest.fail'));
  const t = await opened('dialogues', {
    choices: { c: { steps: [{ op: 'narrate', text: 'bram.hello' }] } },
  });
  for (const p of [['choices'], ['choices', 'c']])
    if (!t.said(['choices', 'c', 'steps', 0])) {
      const fold = t.shown().find((x) => x.key === `fold ${t.file}:${JSON.stringify(p)}`);
      (fold?.props.onPress(), await settle());
    }
  await t.press('show text');
  assert.deepEqual(t.picks().sort(), [
    'fact.adjust',
    'fact.assign',
    'narrate',
    'skill.acquire',
    'topic.grant',
  ]);
});

// Breaks: `and…`, `or…`, Not or Remove writing another condition than the one read.
test('a condition is joined, turned round and taken away', async () => {
  const doc = (when: object) => ({ on: { event: 'clock_hour' }, when, steps: [] });
  const one = await opened('reactions', doc(HERE));
  await one.press(WORDS.or);
  assert.deepEqual(await one.press('the player holds no lit light'), [
    { path: ['when'], value: { op: 'any', items: [HERE, { op: 'light_off' }] } },
  ]);
  const two = await opened('reactions', doc({ op: 'all', items: [HERE, HAS] }));
  assert.ok(two.said(['when']).includes('and the player has key'), two.said(['when']));
  await two.press('the player has');
  assert.deepEqual(await two.press(WORDS.not), [
    { path: ['when'], value: { op: 'all', items: [HERE, { op: 'not', item: HAS }] } },
  ]);
  assert.deepEqual(await two.press(WORDS.remove), [{ path: ['when'], value: HERE }]);
  const empty = await opened('reactions', doc({ op: 'all', items: [] }));
  assert.ok(empty.said(['when']).includes(WORDS.always));
  await empty.press(WORDS.condition);
  assert.deepEqual(await empty.press('the player holds no lit light'), [
    { path: ['when'], value: { op: 'light_off' } },
  ]);
});

// Breaks: a group two deep drawn whole, or its count wrong; the fold never opening.
test('a group two deep folds to its first line and a count', async () => {
  const deep = { op: 'any', items: [HERE, { op: 'all', items: [HAS, HERE, { op: 'light_off' }] }] };
  const when = { op: 'all', items: [HERE, { op: 'any', items: [HERE, deep] }] };
  const s = await opened('reactions', { on: { event: 'clock_hour' }, when, steps: [] });
  assert.ok(!s.said(['when']).includes('the player holds no lit light'));
  await s.press(WORDS.more(2));
  assert.ok(s.said(['when']).includes('the player holds no lit light'));
  // the fold keeps its first line, and counts none of a group beside it
  const pair = (a: object) => ({ op: 'any', items: [a, HAS] });
  const inner = { op: 'all', items: [HAS, pair({ op: 'light_off' }), pair(HERE)] };
  const sides = { op: 'any', items: [HERE, inner] };
  const t = await opened('reactions', { on: { event: 'clock_hour' }, when: sides, steps: [] });
  assert.ok(t.said(['when']).includes('the player holds no lit light'), t.said(['when']));
  assert.ok(t.button(WORDS.more(1), 1) && !t.button(WORDS.more(1), 2), t.said(['when']));
});

// Breaks: a group's head shut under a press, showing the other of All and One as chosen, or a pick writing neither.
test('a group’s head says which it is and is changed', async () => {
  const when = { op: 'any', items: [HERE, HAS] };
  const s = await opened('reactions', { on: { event: 'clock_hour' }, when, steps: [] });
  assert.equal(s.button(WORDS.all), undefined, 'shut until pressed');
  await s.press('one of these:');
  const on = (l: string) => s.button(l)?.props.accessibilityState?.selected;
  assert.deepEqual([on(WORDS.all), on(WORDS.any)], [false, true]);
  assert.deepEqual(await s.press(WORDS.all), [
    { path: ['when'], value: { op: 'all', items: [HERE, HAS] } },
  ]);
  const not = { op: 'not', item: when };
  const t = await opened('reactions', { on: { event: 'clock_hour' }, when: not, steps: [] });
  assert.ok(t.said(['when']).includes('none of these:'), t.said(['when']));
});

// Breaks: a rule's parts out of the order it is said in, or its `Only if` gone while it has none.
test('a rule’s fields come as it is said, only if always among them', () => {
  assert.deepEqual(asRule(['zone', 'steps', 'on']), ['on', 'when', 'steps', 'zone']);
});

// Breaks: a conversation's step offering whose fact it sets, which its compiler refuses (steps.ex @ops).
test('a step offers only the parts its place takes', async () => {
  const steps = [{ op: 'fact.adjust', fact: 'debt', amount: 1 }];
  const parts = async (kind: string, doc: object, folds: unknown[][]) => {
    const s = await opened(kind, doc);
    for (const p of folds) {
      const fold = s.shown().find((x) => x.key === `fold ${s.file}:${JSON.stringify(p)}`);
      if (!s.said([...p, 'c']) && fold) (fold.props.onPress(), await settle());
    }
    await s.press('add');
    return s
      .shown()
      .filter((x) => String(x.key).startsWith('part '))
      .map((x) => String(x.key).slice(5));
  };
  assert.deepEqual((await parts('reactions', { on: { event: 'clock_hour' }, steps }, [])).sort(), [
    'item',
    'npc',
    'with',
  ]);
  assert.deepEqual(await parts('dialogues', { choices: { c: { steps } } }, [['choices']]), []);
});

// Breaks: a second scope written beside the first (the compiler refuses both), or as a second write.
test('a part added takes away the one it stands instead of', async () => {
  const s = await opened('reactions', {
    on: { event: 'clock_hour' },
    steps: [{ op: 'status.apply', status: 'wet', co_present: true }],
  });
  await s.press('everyone here');
  await s.press(`＋ ${PICK.part.npc}`);
  assert.deepEqual(await s.press('Old Bram'), [
    { path: ['steps', 0, 'npc'], value: 'bram' },
    { path: ['steps', 0, 'co_present'], delete: true },
  ]);
});

// Breaks: a step's words shown as their key, or written over the key instead of in text.json; a fact's typed
// number written as text.
test('a step’s words are written in place and a fact’s value typed', async () => {
  const s = await opened('reactions', {
    on: { event: 'clock_hour' },
    steps: [
      { op: 'narrate', text: 'bram.hello' },
      { op: 'fact.assign', fact: 'debt', value: true },
    ],
  });
  const type = async (label: string, t: string) => {
    const box = s.shown().find((x) => x.props?.accessibilityLabel === label);
    (box.props.onChangeText(t), box.props.onBlur(), await settle());
    return posts.splice(0);
  };
  assert.equal(
    s.shown().find((x) => x.props?.accessibilityLabel === 'text').props.defaultValue,
    'Well met.',
  );
  const [p] = await type('text', 'Go away.');
  assert.deepEqual([p!.file, p!.ops], ['text.json', [{ path: ['bram.hello'], value: 'Go away.' }]]);
  await s.press('yes');
  const [q] = await type(FACT.value, '12');
  assert.deepEqual(q!.ops, [{ path: ['steps', 1, 'value'], value: 12 }]);
});

// Breaks: a step's Move up, Copy or Remove writing nothing, or another step than the one open.
test('an open step moves up, is copied, and is taken away', async () => {
  const xp = (amount: number) => ({ op: 'experience.grant', amount });
  const steps = [xp(1), xp(2), xp(3)];
  const s = await opened('reactions', { on: { event: 'clock_hour' }, steps });
  await s.press('2');
  assert.deepEqual(await s.press(WORDS.up), [{ path: ['steps'], value: [xp(2), xp(1), xp(3)] }]);
  assert.deepEqual(await s.press(WORDS.copy), [
    { path: ['steps'], value: [xp(1), xp(2), xp(2), xp(3)] },
  ]);
  const gone = `remove ${s.file}:${JSON.stringify(['steps', 1])}`;
  assert.deepEqual(await s.tap(gone), [{ path: ['steps', 1], delete: true }]);
  await s.press('1');
  assert.equal(s.button(WORDS.up), undefined, 'the first has nowhere to go');
});

// Breaks: a rule that runs later offered a part, or whom an event was about, that its compiler refuses.
test('a rule that runs later is offered no part that reads its event', async () => {
  const when = { op: 'status_active', status: 'wet', subject: 'self' };
  const steps = [{ op: 'status.apply', status: 'wet', npc: 'bram' }];
  const offers = async (more: object) => {
    const s = await opened('reactions', { on: { event: 'clock_hour' }, when, steps, ...more });
    await s.press('apply');
    const parts = s.parts();
    await s.press('the player');
    return [parts.includes('co_present'), !!s.button('the one it is about')];
  };
  assert.deepEqual(await offers({}), [true, true]);
  assert.deepEqual(await offers({ after: 60 }), [false, false]);
  const wait = [{ op: 'wait', seconds: 5 }, ...steps];
  assert.deepEqual(await offers({ steps: wait }), [false, false]);
  // a condition whose one other `who` is the event's
  const hp = { op: 'resource_compare', resource: 'hp', at_least: 5 };
  const s = await opened('reactions', { on: { event: 'clock_hour' }, when: hp, steps, after: 60 });
  await s.press('the player');
  assert.ok(!s.button('the one it is about') && s.said(['when']).includes(PICK.alone));
});

// Breaks: a rule kept in an area's one file read as no rule: no Always, or every step offered it.
test('a rule inside an area file is a rule', async () => {
  const rule = { on: { event: 'clock_hour' }, after: 60, steps: [] };
  const s = await opened('areas', { reactions: { r: rule } });
  for (const p of [['reactions'], ['reactions', 'r']])
    if (!s.said(['reactions', 'r', 'when'])) await s.tap(`fold ${s.file}:${JSON.stringify(p)}`);
  assert.ok(s.said(['reactions', 'r', 'when']).includes(WORDS.always));
  await s.press(WORDS.step);
  assert.ok(s.picks().includes('narrate') && !s.picks().includes('npc.move'), String(s.picks()));
  assert.ok(!s.picks().includes('damage'));
});

// Breaks: a definition that extends another said to hold Always though its pattern may ask more, or the
// part it does write drawn as no condition and lost to the first one added.
test('an extending definition says its pattern’s, and keeps the part it writes', async () => {
  const none = await opened('reactions', { extends: 'p', on: { event: 'clock_hour' }, steps: [] });
  assert.ok(
    none.said(['when']).includes(WORDS.pattern) && !none.said(['when']).includes(WORDS.always),
  );
  const some = await opened('reactions', { extends: 'p', when: { at_least: 5 }, steps: [] });
  assert.equal(some.button(WORDS.condition), undefined);
  const box = some.shown().find((x) => x.props?.accessibilityLabel === 'At least');
  assert.equal(box?.props.defaultValue, '5', 'its own part is there to change');
});

// Breaks: a door's new state seeded with a room's key; the one value a branch must hold offered to be left
// open; or a verb needing what nothing can fill leaving its author to find the gap.
test('a new verb is whole, or asks for what it lacks', async () => {
  const steps = [{ op: 'end_talk' }];
  const s = await opened('reactions', { on: { event: 'clock_hour' }, when: HAS, steps });
  await s.press('end the conversation');
  const [door] = await s.press('set … to …', 1);
  assert.equal(door!.value.to, 'open');
  await s.press('the player has');
  const [pool] = await s.press('the player has … … or more');
  assert.equal(pool!.value.at_least, 1);
  const p = await opened('reactions', { on: { event: 'clock_hour' }, when: pool!.value, steps });
  await p.press('1');
  assert.ok(!p.shown().some((x) => x.key === 'open at_least'));
  // this world has no fact to put in: the fact's own picker is open, where the new line will stand
  const asks = (path: unknown[]) => openPickers.has(`say ${s.file}:${JSON.stringify(path)} fact`);
  await s.press('the player has');
  await s.press('it has been … or more since …');
  assert.ok(asks(['when']), [...openPickers].join());
  holding.length = 0; // each of these waits, unwritten, for what it lacks (held.ts)
  await s.press(WORDS.and);
  await s.press('it has been … or more since …');
  assert.ok(asks(['when', 'items', 1]), [...openPickers].join());
  holding.length = 0;
  // the sky's moon, weather, season or tide: one of them, so all are there to pick
  await s.press('the player has');
  await s.press('it is …');
  assert.ok(openPickers.has(`say ${s.file}:["when"] `), [...openPickers].join());
  holding.length = 0;
});

/** The facts the world has: a yes or no, a number, one of three words, one kept for each person, one between two. */
const FACTS = {
  met: { type: 'bool', default: false },
  kills: { type: 'int', default: 0, minimum: 0, maximum: 9 },
  mood: { type: 'enum', default: 'calm', values: ['calm', 'cross'] },
  owed: { type: 'int', default: 0, about: { per_subject: true } },
  liked: { type: 'int', default: 0, about: { per_subject: true, npc_pair: true, scopes: ['instance'] } }, // prettier-ignore
};
/** `run` in a world of those facts, two people in it, always there. */
async function withFacts(run: () => Promise<void>) {
  const plain = graph.nodes;
  facts = Object.entries(FACTS).map(([key, { about, ...value_type }]: any) => ({
    key,
    value_type,
    scopes: ['player'],
    ...about,
  }));
  graph.nodes = [...plain, ...Object.keys(FACTS).map((k) => node('fact', k))];
  Object.assign(known.story!, { facts, graph: { ...graph } });
  known.nodes = graph.nodes as never;
  const people = { bram: {}, wat: {}, cub: { spawn_template: true } };
  give({ canon: () => ({ npcs: people }), game: { text: () => undefined } } as never);
  try {
    await run();
  } finally {
    facts = undefined;
    graph.nodes = plain;
    give(undefined as never);
    holding.length = 0;
  }
}
/** A rule whose condition is `when`, open at the condition's own words. */
const asked = (when: object) =>
  opened('reactions', { on: { event: 'clock_hour' }, when, steps: [] });
const IS = { op: 'fact_compare', fact: 'met', equals: true };

// Breaks: a new condition starting on a fact its test is refused on, or as hours that never open.
test('a new condition starts on a fact it takes, and a time on hours that open', async () => {
  await withFacts(async () => {
    for (const [op, starts] of Object.entries({
      fact_at_least: { fact: 'kills', at_least: 0 },
      fact_compare: { fact: 'met', equals: true },
      time_window: { from: 18, to: 6 },
    })) {
      const s = await asked(HAS);
      await s.press('the player has');
      assert.deepEqual((await s.tap(`branch ${op}`))[0]?.value, { op, ...starts });
    }
  });
});

// Breaks: a new step starting on a fact only the engine sets, which stops the world.
test('a new step starts on none of the engine’s facts, and a condition may', async () => {
  await withFacts(async () => {
    give({ canon: () => ({ facts: { 'w@1:fact/position': {}, 'w@1:fact/met': {} } }) } as never);
    const start = (op: string, keys: string[]) => withFact({ op }, keys, ['steps', 0]).fact;
    assert.equal(start('fact.assign', ['position', 'met']), 'met');
    assert.equal(start('fact.assign', ['position']), undefined);
    assert.equal(start('fact_compare', ['position', 'met']), 'position');
  });
});

// Breaks: another fact picked with the old one's value or person kept, a write the compiler refuses.
test('another fact brings the value and the people it needs', async () => {
  await withFacts(async () => {
    const whole = { op: 'fact_compare' };
    for (const [fact, line] of Object.entries({
      kills: { equals: 0 },
      mood: { equals: 'calm' },
      owed: { equals: 0, npc: 'bram' },
      liked: { equals: 0, npc: 'bram', with: 'wat' },
    })) {
      const s = await asked(IS);
      openPickers.add(`say ${s.file}:["when"] fact`);
      const ops = await s.tap(fact);
      assert.deepEqual(ops, [{ path: ['when'], value: { ...whole, fact, ...line } }]);
    }
  });
});

// Breaks: a value the fact does not take written, or dropped with nothing said; its people offered or left out wrongly.
test('a fact’s value is one it takes, or says why, and so is who it is about', async () => {
  await withFacts(async () => {
    const at = async (fact: string, equals: unknown, field = 'equals', more = {}) => {
      const s = await asked({ op: 'fact_compare', fact, equals, ...more });
      openPickers.add(`say ${s.file}:["when"] ${field}`);
      const box = () => s.shown().find((x) => x.props?.accessibilityLabel === FACT.value);
      const type = async (t: string) => {
        (box().props.onChangeText(t), box().props.onBlur(), await settle());
        return posts.splice(0).flatMap((p) => p.ops);
      };
      return { s, box, type };
    };
    const kills = await at('kills', 3);
    assert.deepEqual(await kills.type('12'), []);
    assert.ok(kills.s.shown().some((x) => words(x) === 'It is 9 or less.'));
    assert.equal(kills.box().props.defaultValue, '12', 'the words stay to be put right');
    assert.deepEqual(await kills.type('5'), [{ path: ['when', 'equals'], value: 5 }]);
    assert.deepEqual(kills.s.parts(), [], 'it is kept for no one person');
    const mood = await at('mood', 'calm');
    assert.equal(mood.box(), undefined);
    assert.deepEqual(await mood.s.press('cross'), [{ path: ['when', 'equals'], value: 'cross' }]);
    const one = await at('owed', 0, 'npc', { npc: 'bram' });
    assert.ok(one.s.shown().some((x) => x.props?.accessibilityLabel === 'npc'));
    assert.ok(!one.s.shown().some((x) => x.key === 'open npc'), 'someone must be named');
    assert.deepEqual(one.s.parts(), ['item', 'subject']);
  });
});

// Breaks: a rule that waits for anyone with no way to make it the player's, or one whose first person stays beside them.
test('a rule for anyone, or for one person, is made the player’s from its own line', async () => {
  for (const npc of [undefined, 'bram']) {
    const on = { event: 'entity_entered_room', room: 'hall', ...(npc && { npc }) };
    const s = await opened('reactions', { on, steps: [] });
    await s.press(npc ? 'Old Bram' : 'anyone');
    await s.press(`＋ ${PICK.part.player}`);
    assert.deepEqual(await s.press('the player'), [
      { path: ['on', 'player'], value: true },
      ...(npc ? [{ path: ['on', 'npc'], delete: true }] : []),
    ]);
  }
});

// Breaks: the way back to anyone not saying that it is one, or a person the old event named dropped for the player.
test('a rule for the player goes back to anyone by name', async () => {
  const on = { event: 'entity_entered_room', room: 'hall', player: true };
  const s = await opened('reactions', { on, steps: [] });
  await s.press('the player');
  assert.deepEqual(await s.press('anyone'), [{ path: ['on', 'player'], delete: true }]);
  const heard = await opened('reactions', { on: { event: 'spoken', npc: 'bram' }, steps: [] });
  await heard.press('the player says');
  const [wrote] = await heard.tap('branch entity_entered_room');
  assert.deepEqual([wrote.value.npc, wrote.value.player], ['bram', undefined]);
  const anyone = await opened('reactions', { on: { ...on, player: undefined }, steps: [] });
  await anyone.press('enters');
  assert.ok(
    anyone.button('anyone enters any room'),
    'what the rule already waits for, said as the player',
  );
});

// Breaks: the action a rule waits for typed as its key, with no word when nothing has it, or another area's
// not offered, which the compiler takes (loka-mgcff.35).
test('the action a rule waits for is picked by its name, or is any', async () => {
  const s = await opened('areas/hill/reactions', { on: { event: 'action_completed' }, steps: [] });
  await s.press('anything');
  const box = () => s.shown().find((x) => x.props?.accessibilityLabel === 'action');
  (box().props.onChangeText('bell'), await settle());
  assert.deepEqual(await s.press('Ring the bell'), [{ path: ['on', 'action'], value: 'ring' }]);
  (box().props.onChangeText('rnig'), box().props.onBlur(), await settle());
  assert.deepEqual(posts.splice(0), []);
  const of = await opened('reactions', { on: { event: 'action_completed', action: 'ring' }, steps: [] }); // prettier-ignore
  await of.press('Ring the bell');
  assert.deepEqual(await of.press('anything'), [{ path: ['on', 'action'], delete: true }]);
  // a pattern's is a blank of its own, no action's name
  const blank = { event: 'action_completed', action: { param: 'action' } };
  const p = await opened('reactions', { abstract: true, params: ['action'], on: blank, steps: [] });
  await p.press('…');
  assert.equal(p.button('Ring the bell'), undefined);
});

// The Flow focus walk on the phone (author/build/flow.tsx, slice 5.5b): what a centre draws, how a tap
// re-centres and Back steps back, and what a filter hides, each step by its name (loka-hcnlh.184.45). The walk's
// rules are flowwalk's (kernel/ts/test/author_flowwalk.test.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { BUILD, swapped } from './build/build.ts';

const kept = new Map([[BUILD, '{"on":true}']]);
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
  addEventListener() {},
  removeEventListener() {},
  innerWidth: 390,
});
const R = (kind: string, key: string) => `w@1:${kind}/${key}`;
const story = {
  graph: {
    nodes: [
      { ref: R('dialogue', 'greet'), kind: 'dialogue' },
      { ref: R('dialogue', 'farewell'), kind: 'dialogue' },
      { ref: R('dialogue', 'chat'), kind: 'dialogue' },
      { ref: R('fact', 'met_nell'), kind: 'fact' },
      { ref: R('npc', 'nell'), kind: 'npc' },
      { ref: R('item', 'lamp'), kind: 'item' },
    ],
    edges: [
      // the reader first: the walk draws the setter above, the reader below, whatever the order
      { from: R('dialogue', 'farewell'), to: R('fact', 'met_nell'), path: '.when', op: 'fact_is' },
      { from: R('dialogue', 'greet'), to: R('fact', 'met_nell'), path: '.on', set: true },
      { from: R('dialogue', 'greet'), to: R('npc', 'nell'), path: '.npc' },
      { from: R('dialogue', 'greet'), to: R('room', 'hall'), path: '.choices.go.to' },
      { from: R('dialogue', 'greet'), to: R('item', 'lamp'), path: '.gives' },
      { from: R('npc', 'nell'), to: R('dialogue', 'farewell'), path: '.dialogue' }, // into a centre
      { from: R('dialogue', 'chat'), to: R('fact', 'met_nell'), path: '.when', op: 'fact_is' }, // farewell's sibling
    ],
  },
  report: { unreachable: {}, orphan_facts: { unused: [], write_only: [], read_only: [] } },
  // farewell has no name, words or speaker: its key as words
  names: {
    [R('dialogue', 'chat')]: 'A chat',
    [R('npc', 'nell')]: 'Nell',
    [R('item', 'lamp')]: 'a brass lamp',
  },
  facts: [{ ref: R('fact', 'met_nell'), key: 'met_nell', meaning: 'You have met Nell; once.', scopes: ['player'], value_type: { type: 'bool', default: false }, read: 2, write: 1, status: 'both', reach: 0 }], // prettier-ignore
  todo: {},
  diagnostics: {},
  choices: {} as Record<string, number>,
  files: {
    [R('dialogue', 'greet')]: 'dialogues/greet.json',
    [R('dialogue', 'chat')]: 'dialogues/chat.json',
    [R('npc', 'nell')]: 'npcs/nell.json',
    [R('item', 'lamp')]: 'items/lamp.json',
  },
  map: [{ ref: R('room', 'hall'), key: 'hall', area: null, title: 'Hall', exits: [] }],
};
const chat = { choices: { bye: { label: { prose: 'Goodbye.' } } } }; // its other answers are unwritten
const api = async (path: string): Promise<[number, any]> =>
  path === '/story'
    ? [200, story]
    : path.startsWith('/source') // every other file reads empty
      ? [200, { bytes: JSON.stringify(path.includes('chat') ? chat : {}), sha256: '1', kind: 'dialogues' }] // prettier-ignore
      : path.startsWith('/schema')
        ? [200, { $defs: {}, $ref: '#' }]
        : [404, null];
const started: string[] = [];
const build = await import('./build/Build.tsx');
const { known } = await import('./build/known.ts');
const { WIDE } = await import('./build/pane.tsx');
build.place({
  place: () => ({ steps: [] }),
  canon: () => ({}),
  here: () => 'hall',
  startIn: (r: string) => void started.push(r),
} as never);
build.install({ seen: new Map(), said: new Map(), redraw() {}, api } as never);
await new Promise((r) => setTimeout(r)); // /story

const stack = (): string[] => JSON.parse(kept.get(BUILD)!).sheets;
const sheet = () => nodes(build.sheets.flow.body(stack().at(-1)!.slice('flow:'.length)));
const label = (e: any) => e.props.children?.props?.children;
const press = (name: string, n = sheet()) =>
  n.find((e) => e.type === 'Pressable' && label(e) === name).props.onPress();
const way = () =>
  nodes(build.Strip({ children: 'book' })).find((e) =>
    e.props?.accessibilityLabel?.startsWith('Back to '),
  ).props;
const back = () => way().onPress();
const texts = () => sheet().flatMap((e) => (e.type === 'Text' ? [e.props.children] : []));
const [GREET, MET, BYE] = ['Talking to Nell', 'You have met Nell', 'farewell, nothing written yet'];
const HEADS = ['Set by', 'Read by', 'Unlocks', 'Leads here', '2 steps away'];
// the headings and node names drawn, without the filters and what stands beside each node
const drawn = () => texts().filter((t) => [GREET, MET, BYE, 'A chat', ...HEADS].includes(t));

// Breaks: a step named by its key or its kind as the schema says it, setters and readers swapped, or a fact's edges read by their order or op, not by `set`.
test('a fact centred draws its setter above it and its reader below', () => {
  build.open(`flow:${R('fact', 'met_nell')}`);
  assert.deepEqual(drawn(), [...['Set by', GREET, MET], ...['Read by', BYE, 'A chat']]);
  assert.deepEqual(
    texts().filter((t) => /met_nell|greet|^dialogue/.test(t)),
    [],
    'no key and no schema word',
  );
});

// Breaks: a re-centre that pushes, a tap back onto the trail that lengthens it, or Back closing the
// walk at once or naming the sheet under the walk while it steps back in it.
test('a tap re-centres in place, Back steps back along the trail to the first ref', () => {
  build.open(`flow:${R('dialogue', 'greet')}`);
  const depth = stack().length;
  press(MET);
  press(BYE);
  assert.equal(
    stack().at(-1),
    `flow:${R('dialogue', 'greet')} ${R('fact', 'met_nell')} ${R('dialogue', 'farewell')}`,
  );
  assert.equal(stack().length, depth, 're-centring does not push');
  press(MET);
  assert.equal(stack().at(-1), `flow:${R('dialogue', 'greet')} ${R('fact', 'met_nell')}`, 'cut');
  assert.equal(texts().includes(`${GREET} › ${MET}`), true, 'the trail as a breadcrumb');
  assert.equal(build.sheets.flow.title(stack().at(-1)!.slice(5)), 'Flow of You have met Nell');
  assert.equal(way().accessibilityLabel, 'Back to Flow of Talking to Nell');
  back();
  assert.equal(stack().at(-1), `flow:${R('dialogue', 'greet')}`);
  assert.ok(!texts().some((t) => t.includes('›')), 'no breadcrumb at the first ref');
  back();
  assert.equal(stack().length, depth - 1, 'at the first ref, Back closes the walk');
});

// Breaks: a re-centred walk opening scrolled to where the last centre's sheet was.
test('a re-centre opens the new centre at the top', () => {
  const at = { 'flow:x': 120 };
  assert.deepEqual(swapped({ on: true, sheets: ['a', 'flow:x'], at }, 'flow:x y'), {
    on: true,
    sheets: ['a', 'flow:x y'],
  });
});

const FACTS = 'Hide facts and topics';
const acts = () => sheet().flatMap((e) => (e.type === 'Pressable' ? [label(e)] : []));
// Breaks: the toggles drawn while the fold is shut (pushing the centre down), a toggle that hides
// nothing, never shows selected or never turns off, or a filter on hidden by the shut fold.
test('Filters… opens the toggles; a filter on hides its lane, shows selected, and stays shown shut', () => {
  build.open(`flow:${R('dialogue', 'greet')}`);
  assert.deepEqual(drawn(), [GREET, 'Unlocks', MET]);
  assert.equal(acts().includes(FACTS), false, 'shut, no toggles');
  press('Filters…');
  press(FACTS);
  const fact = sheet().find((e) => e.type === 'Pressable' && label(e) === FACTS);
  assert.equal(fact.props.accessibilityState.selected, true);
  assert.deepEqual(drawn(), [GREET]);
  press('Filters…');
  assert.deepEqual(acts().slice(0, 2), ['Filters…', FACTS], 'shut, the filter on still shows');
  press(FACTS);
  assert.equal(acts().includes(FACTS), false);
  assert.deepEqual(drawn(), [GREET, 'Unlocks', MET]);
});

// Breaks: Go to <room>, a person's sheet or the file's Sheet missing or opening the wrong id.
test("the centre offers its file's Sheet, its person's sheet and its room's Go to", () => {
  build.open(`flow:${R('dialogue', 'greet')}`);
  press('Go to Hall');
  assert.deepEqual(started, ['hall']);
  press('Nell');
  assert.equal(stack().at(-1), 'npc:nell');
  build.open(`flow:${R('dialogue', 'greet')}`);
  press('a brass lamp');
  assert.equal(stack().at(-1), 'item:lamp');
  build.open(`flow:${R('dialogue', 'farewell')}`);
  press('Nell'); // nell's edge leads into the centre
  assert.equal(stack().at(-1), 'npc:nell');
  build.open(`flow:${R('dialogue', 'greet')}`);
  press('Edit');
  assert.equal(stack().at(-1), 'def:dialogues/greet.json');
});

// Breaks: the second hop drawn on a phone, missing when wide, on the wrong side, taking in a
// sibling (chat also reads met_nell), or reached through a filtered node.
test('beside the page the walk adds the second hop by direction: above farewell, greet; below greet, farewell', () => {
  build.open(`flow:${R('dialogue', 'farewell')}`);
  Object.assign(globalThis, { innerWidth: WIDE });
  assert.deepEqual(drawn(), [...['2 steps away', GREET], ...['Leads here', MET], BYE]);
  build.open(`flow:${R('dialogue', 'greet')}`);
  assert.deepEqual(drawn().slice(-4), [MET, '2 steps away', BYE, 'A chat']);
  Object.assign(globalThis, { innerWidth: WIDE - 1 });
  assert.equal(drawn().includes('2 steps away'), false);
  Object.assign(globalThis, { innerWidth: WIDE });
  press('Filters…');
  press(FACTS);
  assert.equal(drawn().includes('2 steps away'), false, 'no second hop through a hidden node');
  press(FACTS);
  press('Filters…');
  Object.assign(globalThis, { innerWidth: 390 });
});

// Breaks: a walk restored before /story arrives throwing instead of saying so.
test('before /story the walk says Nothing here', () => {
  const told = known.story;
  known.story = undefined;
  assert.deepEqual(texts(), ['Nothing here.']);
  known.story = told;
});

// Breaks: a dialogue's choices not drawn on its centre, a then_failed or quoted key's link missed, an
// edge that is no choice's link (a `.when`) drawn as one, the choices with no then miscounted, a
// zero count drawn, or a dialogue whose choices all lack a then drawn with no band.
test("a dialogue centred draws each choice's link, then counts those with no then", async () => {
  const chat = R('dialogue', 'chat');
  story.graph.edges.push(
    { from: chat, to: R('dialogue', 'farewell'), path: '.choices.bye.then' },
    { from: chat, to: R('dialogue', 'greet'), path: '.choices["say hi"].then_failed' },
  );
  story.choices[chat] = 4;
  try {
    build.open(`flow:${chat}`);
    texts();
    await new Promise((r) => setTimeout(r)); // its file, for its answers' words
    const t = texts();
    assert.deepEqual(t.slice(t.indexOf('Answers'), t.indexOf('Unlocks')), [
      'Answers',
      ...['Goodbye.', BYE, 'conversation'],
      ...['unwritten answer', GREET, 'conversation', 'Edit'], // greet's file
      '2 more with nothing after',
    ]);
    story.choices[chat] = 2; // every choice linked: no count
    build.open(`flow:${chat}`);
    assert.ok(!texts().includes('0 more with nothing after'));
    const bye = R('dialogue', 'farewell');
    build.open(`flow:${bye}`); // no choices at all: no band
    assert.ok(!texts().includes('Answers'));
    story.choices[bye] = 1; // one choice, no then: the band with only its count
    build.open(`flow:${bye}`);
    const one = texts();
    assert.deepEqual(one.slice(one.indexOf('Answers'), one.indexOf('Answers') + 2), [
      'Answers',
      '1 with nothing after', // no answer above it, so not "more"
    ]);
  } finally {
    story.graph.edges.splice(-2);
    delete story.choices[chat];
    delete story.choices[R('dialogue', 'farewell')];
  }
});

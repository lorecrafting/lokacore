// The missing lines one after another (onward.tsx): each line still missing is opened once, the cursor in its box,
// over the reload each saved line causes.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const stored = new Map<string, string>();
type Box = { aimed?: string; placeholder?: string; value?: string };
let boxes: Box[] = [];
let cursor: Box | undefined;
const el = (b: Box) => ({
  ...b,
  dataset: { aimed: b.aimed },
  querySelector: () => el(b),
  focus: () => (cursor = b),
});
Object.assign(globalThis, {
  sessionStorage: {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
  },
  document: {
    querySelectorAll: (q: string) =>
      boxes.filter((b) => (q === 'textarea' ? !b.aimed : !!b.aimed)).map(el),
  },
});
const { known } = await import('./build/known.ts');
const { run, wire } = await import('./build/roomedit.tsx');
type Walk = typeof import('./build/onward.tsx');
let page = 0;
/** A page load: its own copy of the module, which reads sessionStorage afresh. */
const loaded = async () => (await import(`./build/onward.tsx?${++page}.tsx`)) as Walk;

const HEN = { file: 'npcs/hen.json', words: 3, placeholders: ['name', 'shop.0.sold'] };
const DUSK = { file: 'scenes/dusk.cut', words: 9, placeholders: ['line 1', 'line 5'] };
const TEXT = { file: 'text.json', words: 2, placeholders: ['room.hall.description'] };
const NELL = { file: 'dialogues/nell.json', words: 2, placeholders: ['choices.leave.narration'] };
const FEN = { file: 'areas/fen.json', words: 2, placeholders: ['items.old_cup.description'] };
const opens: string[] = [];
beforeEach(() => {
  stored.clear();
  [boxes, cursor, opens.length] = [[], undefined, 0];
  known.open = (id) => void opens.push(id);
  known.redraw = () => {};
  wire(async () => [200, {}], () => {}, () => {}); // prettier-ignore
});
/** What the bar says; `press` presses its first act, Next or Done, and waits for it. */
const bar = (w: Walk, todos: Parameters<Walk['onward']>[0] = []) => {
  const drawn = w.walking(opens.at(-1)!) ? nodes(w.Onward({ todos })) : [];
  const said = drawn.map((n) => n?.props?.children).filter((c) => typeof c === 'string');
  const press = async (label: string) => {
    const at = drawn.find((n) => n?.props?.onPress && nodes(n).some((c) => c?.props?.children === label)); // prettier-ignore
    at!.props.onPress();
    await new Promise((r) => setTimeout(r, 20));
  };
  return { said, press };
};

// Breaks: the walk starting anywhere but the line pressed, a line opened without its cursor, one already written opened
// again, or the last leaving the bar behind.
test('Next opens each line still missing, the cursor in its box, then goes back to Checks', async () => {
  const w = await loaded();
  boxes = [
    { aimed: 'npcs/hen.json:["name"]' },
    { aimed: 'npcs/hen.json:["shop",0,"sold"]' },
    { aimed: 'text.json:["room.hall.description"]' },
  ];
  w.onward([HEN, TEXT], 'npcs/hen.json', 'name');
  assert.equal(cursor, boxes[0]);
  assert.deepEqual(bar(w).said, ['1 of 3', 'Next', 'Stop']);
  await bar(w, [TEXT]).press('Next'); // the hen's other line was written meanwhile
  assert.deepEqual(opens, ['def:npcs/hen.json', 'def:text.json']);
  assert.equal(cursor, boxes[2]);
  assert.deepEqual(bar(w).said, ['3 of 3', 'Done', 'Stop']);
  await bar(w, [TEXT]).press('Done');
  assert.equal(opens.at(-1), 'checks');
  assert.equal(w.walking('def:text.json'), false);
  w.onward([HEN, TEXT], 'text.json', 'room.hall.description');
  assert.deepEqual(bar(w).said, ['3 of 3', 'Done', 'Stop'], 'a row starts at its own line');
  await bar(w).press('Stop');
  assert.equal(w.walking('def:text.json'), false);
});

// Breaks: a reload (web, on each saved line) forgetting the walk or the box it still waits for, moving the cursor again
// once it is there, or its Next, before the list is heard again, taking every line for written.
test('the walk outlives a reload, before the lines are heard again', async () => {
  const w = await loaded();
  w.onward([HEN, TEXT]);
  assert.equal(cursor, undefined, 'its box is not drawn yet');
  const after = await loaded();
  boxes = [{ aimed: 'npcs/hen.json:["name"]' }];
  after.land();
  assert.equal(cursor, boxes[0]);
  cursor = undefined;
  const again = await loaded();
  again.land();
  assert.equal(cursor, undefined, 'the cursor was there already');
  opens.push('def:npcs/hen.json');
  await bar(again, []).press('Next');
  assert.deepEqual(bar(again).said, ['2 of 3', 'Next', 'Stop']);
});

// Breaks: a cutscene's lines counted from its top, so a page written above moves the cursor to the wrong one or ends
// the walk before the last.
test("a cutscene's lines are its empty pages, counted from the end", async () => {
  const w = await loaded();
  const [one, two, full] = [{ placeholder: 'Unwritten' }, { placeholder: 'Unwritten' }, { placeholder: 'Unwritten', value: 'Dusk.' }]; // prettier-ignore
  boxes = [one, full, two, { placeholder: '' }]; // the last: the game's own, which asks for nothing
  w.onward([DUSK]);
  assert.deepEqual(opens, ['def:scenes/dusk.json']);
  assert.equal(cursor, one);
  boxes = [full, full, two];
  await bar(w, [{ ...DUSK, placeholders: ['line 7'] }]).press('Next');
  assert.equal(cursor, two);
  assert.deepEqual(bar(w).said, ['2 of 2', 'Done', 'Stop']);
});

// Breaks: Next leaving a line whose words the game refused, so why is never read and the words look saved; or two
// quick presses, both waiting on one save, skipping a line.
test('a refused line stays open, and a double tap goes on once', async () => {
  const w = await loaded();
  w.onward([HEN]);
  void run(async () => 'No.', 'busy'); // the box's write, as the press leaves it
  await bar(w, [HEN]).press('Next');
  assert.deepEqual([opens, bar(w).said[0]], [['def:npcs/hen.json'], '1 of 2']);
  void run(async () => undefined, 'busy');
  const { press } = bar(w, [HEN]);
  await Promise.all([press('Next'), press('Next')]);
  assert.equal(bar(w).said[0], '2 of 2');
});

// Breaks: `Write all` starting nothing, the bar missing under the line's own sheet or standing under another, a page
// reloaded before the box was drawn never putting the cursor in it, or the box not marked for the walk to find; a
// conversation's line named by the schema's words, or an area's one file's line without whose it is.
test('Checks starts at the first line, its sheet has the bar, and a reload puts the cursor in it', async () => {
  const { BUILD } = await import('./build/build.ts');
  const getItem = (k: string) => (k === BUILD ? '{"on":true}' : null);
  const value = { getItem, setItem() {}, removeItem() {} };
  Object.defineProperty(globalThis, 'localStorage', { value, configurable: true });
  Object.assign(globalThis, { addEventListener() {} });
  const { hear, install, open, sheets, Strip } = await import('./build/Build.tsx');
  const { aiming } = await import('./build/fieldstyle.ts');
  const hooks = {
    seen: new Map(),
    said: new Map(),
    redraw() {},
    api: async (path: string): Promise<[number, unknown]> => [
      200,
      path === '/todo' ? [HEN, NELL, FEN, TEXT] : { map: [] },
    ],
  };
  install(hooks);
  hear({ text: {}, said: [] });
  sheets.checks!.body('');
  await new Promise((r) => setTimeout(r, 5));
  sheets['def:npcs/hen.json'] = { title: () => 'Hen', body: () => null };
  const rows = nodes(sheets.checks!.body(''));
  const row = (at: string) =>
    rows.find((n) => n.key === `todo ${at}`).props.children.props.children;
  assert.equal(row('dialogues/nell.json choices.leave.narration'), 'Answers › leave › Reply');
  assert.equal(row('areas/fen.json items.old_cup.description'), 'old cup › Description');
  const all = rows.find((n) => n.key === 'onward');
  nodes(all)
    .find((n) => n.props?.onPress)
    .props.onPress();
  const next = () => nodes(Strip({ children: 'book' })).some((n) => n?.props?.children === 'Next');
  assert.deepEqual([next(), cursor], [true, undefined]);
  const aimed = 'npcs/hen.json:["name"]';
  assert.deepEqual((aiming(aimed, {}) as { dataSet?: object }).dataSet, { aimed });
  boxes = [{ aimed }];
  install(hooks);
  assert.equal(cursor, boxes[0]);
  open('checks');
  assert.equal(next(), false, 'the bar is the open line’s');
});

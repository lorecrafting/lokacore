// The missing lines one after another (onward.tsx): each line still missing is opened once, the cursor in its box,
// over the reload each saved line causes.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const stored = new Map<string, string>();
type Box = { box: string; under?: true };
let boxes: Box[] = [];
let cursor: Box | undefined;
const el = (b: Box) => ({ dataset: b, focus: () => (cursor = b), closest: () => b.under });
const drawn = () => new Promise((r) => setTimeout(r, 5)); // the sheet a line opens on
Object.assign(globalThis, {
  sessionStorage: {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
  },
  document: { querySelectorAll: () => boxes.map(el) },
});
const { known } = await import('./build/known.ts');
const { run, wire } = await import('./build/roomedit.tsx');
const { stack } = await import('./build/sheet.tsx');
const { aim, drafts, opened, world } = await import('./build/formwrite.ts');
const { cutPages } = await import('./build/cutpages.tsx');
const { take } = await import('./build/cutdrafts.tsx');
type Walk = typeof import('./build/onward.tsx');
let page = 0;
/** A page load: its own copy of the module, which reads sessionStorage afresh. */
const loaded = async () => (await import(`./build/onward.tsx?${++page}.tsx`)) as Walk;

const HEN = { file: 'npcs/hen.json', words: 3, placeholders: ['name', 'shop.0.sold'] };
const DUSK = { file: 'scenes/dusk.cut', words: 9, placeholders: ['line 1', 'line 4', 'line 8'] };
const TEXT = { file: 'text.json', words: 2, placeholders: ['room.hall.description'] };
const NELL = {
  file: 'dialogues/nell.json',
  words: 2,
  placeholders: ['choices.leave.label', 'choices.leave.narration'],
};
const FEN = { file: 'areas/fen.json', words: 2, placeholders: ['items.old_cup.description'] };
const FELL = {
  file: 'actions/fell.json',
  words: 2,
  placeholders: ['name', 'outcomes.success.narration.actor', 'outcomes.failure.narration.actor'],
};
const HALL = { file: 'rooms/hall.json', words: 9, placeholders: ['details.altar.description', 'exits.north.climb.fell'] }; // prettier-ignore
const BELL = { file: 'reactions/bell.json', words: 9, placeholders: ['steps.0.text'] };
const BATH = { file: 'services/bath.json', words: 9, placeholders: ['benefit.text'] };
const CART = { file: 'cartridge.json', words: 9, placeholders: ['title', 'world.levelling.level_up', 'world.combat.narration.player_hit', 'world.identity.name'] }; // prettier-ignore
const opens: string[] = [];
beforeEach(() => {
  stored.clear();
  [boxes, cursor, opens.length] = [[], undefined, 0];
  drafts.clear();
  known.open = (id) => void opens.push(id);
  stack.swap = (id) => void opens.push(`${id} instead`);
  known.redraw = () => {};
  wire(async () => [200, {}], () => {}, () => {}); // prettier-ignore
});
/** What the bar says; `press` presses its first act, Next or Done, and waits for it. */
const bar = (w: Walk, todos?: Parameters<Walk['onward']>[0]) => {
  const parts = w.walking(opens.at(-1)!.split(' ')[0]!) ? nodes(w.Onward({ todos })) : [];
  const said = parts.map((n) => n?.props?.children).filter((c) => typeof c === 'string');
  const press = async (label: string) => {
    const at = parts.find((n) => n?.props?.onPress && nodes(n).some((c) => c?.props?.children === label)); // prettier-ignore
    at!.props.onPress();
    await new Promise((r) => setTimeout(r, 20));
  };
  return { said, press };
};

// Breaks: the walk starting anywhere but the line pressed, a line opened without its cursor, one already written opened
// again, or the last leaving the bar behind; the cursor put in the same box on the page the sheet covers (its own card
// open), or the line of a walk that stopped left framed.
test('Next opens each line still missing, the cursor in its box, then goes back to Checks', async () => {
  const w = await loaded();
  boxes = [
    { box: 'npcs/hen.json:["name"]' },
    { box: 'npcs/hen.json:["shop",0,"sold"]' },
    { box: 'text.json:["room.hall.description"]' },
  ];
  const page = { box: boxes[0]!.box }; // open already, and covered as the sheet comes
  boxes.unshift(page);
  w.onward([HEN, TEXT], 'npcs/hen.json', 'name');
  Object.assign(page, { under: true });
  await drawn();
  assert.equal(cursor, boxes[1]);
  boxes.shift();
  assert.deepEqual(bar(w).said, ['1 of 3', 'Next', 'Stop']);
  await bar(w, [TEXT]).press('Next'); // the hen's other line was written meanwhile
  assert.deepEqual(opens, ['def:npcs/hen.json', 'def:text.json instead'], 'Back is Checks still');
  assert.equal(cursor, boxes[2]);
  assert.deepEqual(bar(w).said, ['3 of 3', 'Done', 'Stop']);
  await bar(w, [TEXT]).press('Done');
  assert.equal(
    opens.at(-1),
    'checks instead',
    'Checks may be under the page: the stack goes back to it',
  );
  assert.equal(w.walking('def:text.json'), false);
  w.onward([HEN, TEXT], 'text.json', 'room.hall.description');
  assert.deepEqual(bar(w).said, ['3 of 3', 'Done', 'Stop'], 'a row starts at its own line');
  await bar(w).press('Stop');
  assert.deepEqual([w.walking('def:text.json'), aim.key], [false, '']);
  w.onward([HEN, TEXT], 'npcs/hen.json', 'shop.0.sold');
  assert.equal(bar(w).said[0], '2 of 3');
  w.onward([HEN]);
  await bar(w, []).press('Next');
  assert.equal(opens.at(-1), 'checks instead', 'the rest were written meanwhile');
});

// Breaks: a reload (web, on each saved line) forgetting the walk or the box it still waits for, moving the cursor again
// once it is there, or its Next, before the list is heard again, taking every line for written.
test('the walk outlives a reload, before the lines are heard again', async () => {
  const w = await loaded();
  w.onward([HEN, TEXT]);
  await drawn();
  assert.equal(cursor, undefined, 'its box is not drawn yet');
  const after = await loaded();
  boxes = [{ box: 'npcs/hen.json:["name"]' }];
  after.land();
  assert.equal(cursor, boxes[0]);
  cursor = undefined;
  const again = await loaded();
  again.land();
  assert.equal(cursor, undefined, 'the cursor was there already');
  opens.push('def:npcs/hen.json');
  await bar(again).press('Next');
  assert.deepEqual(bar(again).said, ['2 of 3', 'Next', 'Stop']);
});

// Breaks: a cutscene's lines counted among all the empty boxes there are, so page words land in another field; a page
// above, split as it was written, moving the cursor to the wrong page; or a page with words before its line passed over.
test("a cutscene's line is in the page that holds it, whatever is written above", async () => {
  const w = await loaded();
  let bytes = '~\n\nDusk falls.\n~\n\nNight.\n\n~\n---\n';
  const draw = async () => {
    known.files = {};
    wire(async () => [200, { bytes, sha256: bytes, kind: 'scenes' }], () => {}, () => {}); // prettier-ignore
    cutPages(DUSK.file);
    await new Promise((r) => setTimeout(r, 5));
    cutPages(DUSK.file);
    boxes = [...take(DUSK.file).map((box) => ({ box })), { box: 'scenes/dusk.json:["description"]' }]; // prettier-ignore
  };
  await draw();
  w.onward([DUSK]);
  await drawn();
  assert.deepEqual([opens, boxes.indexOf(cursor!)], [['def:scenes/dusk.json'], 0]);
  bytes = `One.\n\nTwo.${bytes.slice(1)}`;
  await draw();
  await bar(w).press('Next');
  assert.equal(boxes.indexOf(cursor!), 2);
  await bar(w).press('Next');
  assert.equal(boxes.indexOf(cursor!), 4);
  assert.deepEqual(bar(w).said, ['3 of 3', 'Done', 'Stop']);
  w.onward([DUSK]);
  await bar(w, [{ ...DUSK, placeholders: ['line 10'] }]).press('Next');
  assert.equal(bar(w).said[0], '3 of 3', 'one is left: the last');
});

// Breaks: an hour of a schedule taken for a place in a list, or left folded, so its words have no box; a `.scene`'s line,
// which has none, taking the cursor to another; or a rule's step 1 outlined for its step 12.
test('a line opens where it is, and nowhere else', async () => {
  const w = await loaded();
  w.onward([{ file: 'npcs/hen.json', words: 0, placeholders: ['daily_schedule.8.0.goal'] }]);
  assert.equal(aim.key, 'npcs/hen.json:["daily_schedule","8",0,"goal"]');
  assert.ok(opened.has('npcs/hen.json:["daily_schedule","8","#"]'));
  boxes = [{ box: 'npcs/duck.json:["name"]' }]; // no earlier walk looks for it
  w.onward([{ file: 'dialogues/nell.scene', words: 0, placeholders: ['line 3'] }]);
  await drawn();
  assert.equal(cursor, undefined);
  const { line } = await import('./build/sentence.tsx');
  Object.assign(aim, { key: 'reactions/bell.json:["steps",12,"text"]', due: false });
  const at = { file: 'reactions/bell.json' } as Parameters<typeof line>[0];
  const lit = [1, 12].map((n) => 'borderWidth' in line(at, ['steps', n], 0, '', null).props.style);
  assert.deepEqual(lit, [false, true]);
});

// Breaks: a quest's name opening on its bare fields, not its own page; or a line that page may have no box for, on it.
test('a quest’s name opens on its own page, a line with no box there on its fields', async () => {
  const w = await loaded();
  known.files = { 'w@1:quest/watch': 'quests/watch.json' };
  const placeholders = ['name', 'journal.active', 'journal.objectives_met', 'journal.resolved'];
  w.onward([{ file: 'quests/watch.json', words: 0, placeholders }]);
  assert.equal(bar(w).said[0], '1 of 4');
  await bar(w).press('Next');
  await bar(w).press('Next');
  await bar(w).press('Next');
  const own = 'quest:watch instead';
  assert.deepEqual(opens, ['quest:watch', own, own, 'def:quests/watch.json instead']);
  known.files = {};
});

// Breaks: a walk of one world standing in the next one opened in the same tab, over files it has not.
test('a walk is of its own world', async () => {
  const w = await loaded();
  world.page = 'farm';
  w.onward([TEXT]);
  world.page = 'mill';
  assert.equal(w.walking('def:text.json'), false);
  world.page = 'farm';
  assert.equal(w.walking('def:text.json'), true);
  world.page = undefined;
});

// Breaks: Next leaving a line whose words the game refused, so why is never read and the words look saved; or two
// quick presses, both waiting on one save, skipping a line.
test('a refused line stays open, and a double tap goes on once', async () => {
  const [w, COCK] = [await loaded(), { ...HEN, file: 'npcs/cock.json' }]; // no earlier walk looks for its box
  w.onward([COCK]);
  void run(async () => 'No.', 'busy'); // the box's write, as the press leaves it
  await bar(w, [COCK]).press('Next');
  assert.deepEqual([opens, bar(w).said[0]], [['def:npcs/cock.json'], '1 of 2']);
  void run(async () => undefined, 'busy');
  const { press } = bar(w, [COCK]);
  await Promise.all([press('Next'), press('Next')]);
  assert.equal(bar(w).said[0], '2 of 2');
  // Breaks: a second Next, the refusal settled by then, going on over words in no file.
  boxes = [{ box: 'npcs/cock.json:["shop",0,"sold"]' }];
  w.land();
  cursor = undefined;
  drafts.set(boxes[0]!.box, 'Sold.');
  await bar(w, []).press('Done');
  assert.deepEqual([bar(w).said[0], cursor === boxes[0]], ['2 of 2', true]);
});

// Breaks: `Write all` starting nothing, the bar missing under the line's own sheet or standing under another, a page
// reloaded before the box was drawn never putting the cursor in it, or the box not marked for the walk to find; a
// conversation's line named by the schema's words, an area's one file's line without whose it is, two lines alike, or a room's altar's line as the room's own.
test('Checks starts at the first line, its sheet has the bar, and a reload puts the cursor in it', async () => {
  const { BUILD } = await import('./build/build.ts');
  const getItem = (k: string) => (k === BUILD ? '{"on":true}' : null);
  const value = { getItem, setItem() {}, removeItem() {} };
  Object.defineProperty(globalThis, 'localStorage', { value, configurable: true });
  Object.assign(globalThis, { addEventListener() {} });
  const { hear, install, open, sheets, Strip } = await import('./build/Build.tsx');
  const hooks = {
    seen: new Map(),
    said: new Map(),
    redraw() {},
    api: async (path: string): Promise<[number, unknown]> => [
      200,
      path === '/todo' ? [HEN, NELL, FEN, FELL, HALL, BELL, BATH, CART, TEXT] : { map: [] },
    ],
  };
  install(hooks);
  hear({ text: {}, said: [] });
  sheets.checks!.body('');
  await new Promise((r) => setTimeout(r, 5));
  sheets['def:npcs/hen.json'] = { title: () => 'Hen', body: () => null };
  const rows = nodes(sheets.checks!.body(''));
  /** What the press on the line at `at` says; what the row it stands in calls its thing. */
  const row = (at: string) =>
    rows.find((n) => n.key?.endsWith(at) && n.props.onPress).props.children;
  const whose = (at: string) =>
    nodes(
      rows.find(
        (n) => n.key?.startsWith('todo ') && nodes(n).some((c: any) => c.key?.endsWith(at)),
      ),
    ).find((n) => n.props?.onPress).props.children;
  assert.equal(row('dialogues/nell.json choices.leave.label'), 'answers › leave › Words');
  assert.equal(row('dialogues/nell.json choices.leave.narration'), 'answers › leave › Reply');
  assert.equal(row('areas/fen.json items.old_cup.description'), 'description');
  assert.equal(whose('areas/fen.json items.old_cup.description'), 'old cup');
  assert.equal(row('rooms/hall.json details.altar.description'), 'details › altar › Description');
  assert.equal(
    row('rooms/hall.json exits.north.climb.fell'),
    'exits › North › A climb › Words as they fall',
  );
  assert.equal(row('reactions/bell.json steps.0.text'), 'then › 1 › Words');
  assert.equal(row('services/bath.json benefit.text'), 'what it gives › Words');
  assert.equal(row('actions/fell.json name'), 'name');
  const cart = CART.placeholders.map((p) => row(`cartridge.json ${p}`));
  assert.deepEqual(cart, [
    'name',
    'words as they reach a level',
    'the player hits',
    "the player's name › Name",
  ]);
  const fails = row('actions/fell.json outcomes.failure.narration.actor');
  assert.equal(fails, 'what happens › When the test fails › Words › What the player reads');
  const all = rows.find((n) => n.key === 'onward');
  nodes(all)
    .find((n) => n.props?.onPress)
    .props.onPress();
  const next = () => nodes(Strip({ children: 'book' })).some((n) => n?.props?.children === 'Next');
  assert.deepEqual([next(), cursor], [true, undefined]);
  const { focusing } = await import('./build/formwrite.ts');
  boxes = [focusing('npcs/hen.json:["name"]', () => {}).dataSet];
  install(hooks);
  assert.equal(cursor, boxes[0]);
  open('checks');
  assert.equal(next(), false, 'the bar is the open line’s');
  const { missing } = await import('./build/checks.tsx');
  const failed = async (): Promise<[number, unknown]> => [500, null];
  missing({}, failed, () => {});
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(
    missing({}, failed, () => {}),
    undefined,
    'a failed ask says nothing is written',
  );
});

// size: allow 520, one box and one change from outside, over one page set-up
// A box being typed in while the same words change on the disk, as by a second Build on a phone (loka-mgcff.21): the real
// pages and their writes (theirs.tsx).
// mutate-covers: author/build/theirs.tsx
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { peopled } from '../tests/adding.ts';
import { buttons, compiles, cursor, draw, files, hides, label, meanwhile, nodes, open, page, press, put, reload, settle, words } from '../tests/blankworld.ts'; // prettier-ignore

const { discardField, drafts, focusing, opened, over } = await import('./build/formwrite.ts');
const { landed } = await import('./build/landed.ts');
const { WORDS, asks } = await import('./build/theirs.tsx');
const { sheets } = await import('./build/sheet.tsx');
const { pageOf } = await import('./build/thing.tsx');
const ITEM = 'items/item_1.json';
const RULE = 'reactions/late.json';
const json = (file: string) => JSON.parse(files().get(file)!);
/** Another Build's write: its compile reaches this page as well. */
async function theirs(file: string, change: (doc: any) => void) {
  const doc = json(file);
  change(doc);
  put(file, JSON.stringify(doc, null, 2) + '\n');
  assert.equal(await compiles(), '');
  await reload();
}
const box = async (key: string) => {
  const n = (await draw()).find((n) => n?.props?.onChangeText && String(n.key).startsWith(key));
  assert.ok(n, `no box ${key}`);
  return n;
};
/** Types `text` in the box that has the cursor and leaves it. */
async function leaves(key: string, text: string) {
  (await box(key)).props.onChangeText(text);
  (await box(key)).props.onBlur();
  await settle();
  await settle();
}
const act = async (name: string) => buttons(await draw()).filter((n) => label(n) === name);
const go = async (name: string) => press((await act(name))[0] ?? assert.fail(`no ${name}`));
const asked = async (drawn?: any[]) =>
  (drawn ?? (await draw()))
    .filter((n) => n?.type === 'Text')
    .map(words)
    .find((t) => /^Changed on disk/.test(t));

const w = await peopled();
const c = JSON.parse(w.get('cartridge.json')!);
Object.assign(c.requires.capabilities, { reaction: 1, policy: 1 });
w.set('cartridge.json', JSON.stringify(c));
const facts = JSON.parse(w.get('facts.json')!);
facts.facts.count = { ...facts.facts.fact_1, value_type: { type: 'int', minimum: 0, maximum: 9, default: 0 } }; // prettier-ignore
facts.facts.seen = { ...facts.facts.fact_1, value_type: { type: 'int', default: 0 }, scopes: ['instance'], per_subject: true }; // prettier-ignore
w.set('facts.json', JSON.stringify(facts));
const when = { op: 'fact_compare', fact: 'count', equals: 3 };
const steps = [{ op: 'fact.assign', fact: 'count', value: 5 }];
w.set(RULE, JSON.stringify({ on: { event: 'entity_entered_room', room: 'start' }, after: 3600, when, steps })); // prettier-ignore
const rows = () => {
  for (const field of ['name', 'mass_grams']) opened.add(`${ITEM}:["${field}"]`);
}; // each shut behind its row
beforeEach(async () => {
  assert.equal(await open(w), '');
  page.at = `def:${ITEM}`;
  rows();
});

// Each: its page and the presses to it, how its key starts, what the file has there, their value and mine, and mine as the file has it.
const BOXES: [string, string, string[], string, (d: any) => unknown, (d: any) => void, string, string, unknown][] = [
  ['words', ITEM, [], '["name"]', (d) => d.name.prose, (d) => (d.name.prose = 'a lamp'), 'a lamp', 'a lantern', 'a lantern'],
  ['a number', ITEM, [], '["mass_grams"]', (d) => d.mass_grams, (d) => (d.mass_grams = 7), '7', '9', 9],
  ['a fact’s value', RULE, ['Edit only if', '3'], 'value ', (d) => d.when.equals, (d) => (d.when.equals = 4), '4', '6', 6],
  ['a length', RULE, ['Edit how often', '1 hour'], '["after"]', (d) => d.after, (d) => (d.after = 7200), '2 hours', '3 hours', 10800],
  ['a room', ITEM, ['Where it starts: in a room, start'], '["location","room"]', (d) => d.location.room, (d) => (d.location.room = 'area_1'), 'area 1', 'room 1', 'room_1'],
]; // prettier-ignore
const holds = (n: any) => n.props.value ?? n.props.defaultValue; // a place's box is drawn with its words each time

// Breaks: what is typed written over words saved elsewhere since the box took the cursor, and nothing says so.
for (const [what, file, via, path, has, change, shown, typed, mine] of BOXES)
  test(`${what} changed elsewhere under the cursor is asked about, not written over`, async () => {
    const key = path.startsWith('[') ? `${file}:${path}` : path;
    const start = async () => {
      page.at = `def:${file}`;
      rows();
      for (const name of via) await go(name);
      (await box(key)).props.onFocus({});
      await theirs(file, change);
      const now = has(json(file));
      await leaves(key, typed);
      assert.equal(await asked(), `Changed on disk since you opened it. ${shown}`);
      assert.deepEqual(has(json(file)), now, 'nothing written');
      await leaves(key, typed);
      assert.deepEqual(has(json(file)), now, 'nor by leaving it again');
      return now;
    };
    await start();
    await go('Keep mine');
    assert.deepEqual(has(json(file)), mine);
    assert.equal(await asked(), undefined);

    assert.equal(await open(w), '');
    const now = await start();
    const was = String((await box(key)).key);
    await go('Take theirs');
    assert.deepEqual(has(json(file)), now);
    assert.equal(await asked(), undefined);
    const fresh = await box(key);
    assert.equal(holds(fresh), shown);
    if (fresh.props.value === undefined)
      assert.notEqual(String(fresh.key), was, 'a new box: the old one would keep what was typed');
  });

// Break (loka-kl6f7): words a box left is saving are in no box and not in the file, if the page goes before the answer, or it is an
// earlier save's that are kept; or they are called not saved once they landed.
test('words still being saved as the page goes are kept, and no more once they are read back', async () => {
  const key = `${ITEM}:["name"]`;
  const its = String((await box(key)).props.dataSet.box);
  const saves = async (text: string) => {
    (await box(key)).props.onFocus({});
    (await box(key)).props.onChangeText(text);
    (await box(key)).props.onBlur();
  };
  let left: unknown[] = [];
  const goes = async () => {
    await saves('a lamp');
    await saves('a lantern');
    await draw();
    (hides(), (left = [drafts.get(its), over.get(its)]));
  };
  await meanwhile(() => {}, goes);
  assert.deepEqual(left, ['a lantern', 'a lamp'], 'the last, and what they were typed over');
  discardField(its); // the page read anew has these alone
  (drafts.set(its, 'a lantern'), over.set(its, '~'));
  assert.equal(await compiles(), '');
  await reload();
  assert.equal((await box(key)).props.defaultValue, 'a lantern');
  hides();
  assert.equal(drafts.has(its), false, 'saved');
});

// Break (loka-kl6f7, landed.ts): words saved as the page went, whose box no page draws, are still called not saved; once
// undone, a click in their box and out writes them again. Or words that did not land go with them, `undefined` for a field the file has not.
test('words that landed as the page went are not kept, their box drawn or not', async () => {
  const [name, none, mass, page1] = [
    `${ITEM}:["name"]`,
    `${ITEM}:["extends"]`,
    `${ITEM}:["mass_grams"]`,
    'dawn.cut page 0 alpha',
  ];
  await theirs(ITEM, (doc) => Object.assign(doc, { name: { prose: 'a lamp' }, mass_grams: 7 }));
  put('dawn.cut', 'alpha\n');
  discardField(name);
  const left = [[name, 'a lamp'], [none, 'undefined'], [mass, '9'], [page1, 'alpha']] as const; // prettier-ignore
  for (const [k, v] of left) drafts.set(k, v);
  landed();
  await settle();
  landed(); // drawn again, the cutscene read
  assert.deepEqual([...drafts], [left[1], left[2]]);
});

// Break (loka-mgcff.37): the page reads the other change before the answer that refuses mine, and takes its words for those I
// typed over: `Not saved.`, whose Save writes over theirs. Or it asks, but the box still shows theirs: the next letter is
// added to those, and `Keep mine` writes that.
for (const [what, file, via, path, has, change, shown, typed, mine] of BOXES)
  test(`${what} changed elsewhere, and read while mine is sent, is asked about`, async () => {
    const key = path.startsWith('[') ? `${file}:${path}` : path;
    page.at = `def:${file}`;
    rows();
    for (const name of via) await go(name);
    (await box(key)).props.onFocus({});
    (await box(key)).props.onChangeText(typed);
    const { onBlur } = (await box(key)).props;
    const doc = json(file);
    change(doc);
    put(file, JSON.stringify(doc, null, 2) + '\n');
    let read: unknown;
    await meanwhile(onBlur, async () => {
      assert.equal(await compiles(), '');
      await reload();
      const its = await box(key);
      assert.equal(holds(its), shown, 'theirs is read');
      read = its.key;
    });
    assert.equal(await asked(), `Changed on disk since you opened it. ${shown}`);
    assert.equal(holds(await box(key)), typed);
    if ((await box(key)).props.value === undefined)
      assert.notEqual((await box(key)).key, read, 'a new box: the one with theirs would keep them');
    assert.deepEqual(has(json(file)), has(doc), 'not written over');
    await go('Keep mine');
    assert.deepEqual(has(json(file)), mine);
  });

// Breaks: the author's own last save taken for someone else's, so that the next words in that box ask: those typed while the
// page still shows the words from before it, too.
test('words typed over the author’s own save are written, before and after its compile', async () => {
  const key = `${ITEM}:["name"]`;
  for (const [text, compile] of [
    ['one', false],
    ['two', false],
    ['three', true],
    ['four', false],
  ] as const) {
    const { onFocus, onChangeText } = (await box(key)).props;
    onFocus();
    await leaves(key, text);
    onFocus(); // the cursor back in it before the page draws what was written
    onChangeText(`${text} m`);
    const first = nodes([sheets.def!.body(ITEM)]);
    assert.equal(await asked(first), undefined, `${text}, not drawn yet`);
    assert.equal(await asked(), undefined, text);
    assert.equal(json(ITEM).name.prose, text);
    if (compile) (assert.equal(await compiles(), ''), await reload());
  }
  (await box(key)).props.onBlur(); // the next case takes the cursor afresh
  await settle();
});

// Break: a second leaving refused once the first is saved asks about the author's own words, as if another had written them.
for (const read of [false, true])
  test(`the author’s own save is not asked about when the next is refused${read ? ', read by then' : ''}`, async () => {
    const key = `${ITEM}:["name"]`;
    const { onFocus, onChangeText, onBlur } = (await box(key)).props;
    onFocus();
    onChangeText('one');
    await meanwhile(onBlur, async () => {
      onFocus();
      onChangeText('two');
      onBlur(); // it waits for the first
      for (let i = 0; i < 1000 && json(ITEM).name.prose !== 'one'; i++) await settle();
      if (read) (assert.equal(await compiles(), ''), await reload());
      const doc = json(ITEM);
      put(ITEM, JSON.stringify({ ...doc, mass_grams: 7 }, null, 2) + '\n'); // another field's: the next is refused as stale
    });
    (assert.equal(await compiles(), ''), await reload());
    assert.equal(json(ITEM).name.prose, 'one');
    assert.equal((await box(key)).props.defaultValue, 'two');
    assert.equal(await asked(), undefined);
  });

// Breaks: an Add in the World settings whose words stand in text.json from before asks about them, as if someone else had
// just written them (newstep.ts `name`).
test('words that stood there before an Add are written over, not asked about', async () => {
  put('text.json', '{\n  "identity.name": "Ash"\n}\n'); // turned off since, its words left
  assert.equal(await compiles(), '');
  await reload();
  page.at = 'def:cartridge.json';
  await go('＋ Add to it');
  await go("The player's name");
  await reload();
  const key = 'text.json:["identity.name"]';
  assert.equal((await box(key)).props.defaultValue, 'Ash');
  assert.equal(cursor(), key);
  await leaves(key, 'Rowan');
  assert.equal(await asked(), undefined);
  assert.equal(json('text.json')['identity.name'], 'Rowan');
});

// Breaks: a box no one typed in that asks, or that keeps the old words.
test('a box not typed in follows the file', async () => {
  const key = `${ITEM}:["name"]`;
  (await box(key)).props.onFocus();
  (await box(key)).props.onBlur();
  await theirs(ITEM, (d) => (d.name.prose = 'a lamp'));
  assert.equal((await box(key)).props.defaultValue, 'a lamp');
  assert.equal(await asked(), undefined);
  (await box(key)).props.onFocus();
  await leaves(key, 'a lantern');
  assert.equal(json(ITEM).name.prose, 'a lantern');
});

// Breaks: a field typed in on its page is called not saved by its copy on the open sheet, whose Discard drops what is being typed.
test('neither copy of a field says it is not saved while one is typed in', () => {
  const key = `${ITEM}:["name"]`;
  const typedIn = focusing(`${key}page`, () => {});
  const said = () =>
    nodes([asks(key, key, 'a cup', () => {})])
      .map(words)
      .includes(WORDS.unsaved);
  typedIn.onFocus();
  drafts.set(key, 'a c');
  assert.ok(!said(), 'typed in');
  typedIn.onBlur();
  assert.ok(said(), 'left');
});

// Breaks: on a person's or an item's own page an Add's cursor is sent to the sheet's copy of its box, which is not
// drawn there, so what is typed straight after the press is lost.
test("an Add on a person's own page has the cursor in that page's box", async () => {
  const npc = 'npcs/npc_1.json';
  const one = { when: { op: 'has_item', item: 'item_1' }, description: { prose: 'one' } };
  put(npc, JSON.stringify({ ...json(npc), name_variants: [one] }));
  assert.equal(await compiles(), '');
  await reload();
  const its = async () => {
    nodes([pageOf('npc', 'npc_1')]); // read as it is first drawn
    await settle();
    return nodes([pageOf('npc', 'npc_1')]);
  };
  for (const name of ['Edit who they are', 'one', 'Add other name'])
    await press(buttons(await its()).find((n) => label(n) === name) ?? assert.fail(`no ${name}`));
  const key = `${npc}:["name_variants",1,"description"]page`;
  assert.equal(cursor(), key);
  assert.ok((await its()).some((n) => n?.props?.onChangeText && n.props.dataSet?.box === key));
});

const NPC = 'npcs/npc_1.json';
const VARIANT = `${NPC}:["name_variants",0`;
/** Field `key` on the Build page of `file`, and by the presses `via` on the thing's own page too: gives its box there. */
async function twice(
  kind: 'npc' | 'item',
  ref: string,
  file: string,
  via: string[],
  key: string,
  only: object = when,
) {
  await theirs(NPC, (d) => (d.name_variants = [{ when: only, description: { prose: 'odd' } }]));
  page.at = `def:${file}`;
  for (const at of ['["name_variants"]', '["name_variants",0]']) opened.add(`${NPC}:${at}`);
  const own = () => nodes([pageOf(kind, ref, 'its own')]);
  own(); // read as it is first drawn
  await settle();
  for (const name of via)
    await press(buttons(own()).find((n) => label(n) === name) ?? assert.fail(`no ${name}`));
  return () => own().find((n) => n?.props?.onChangeText && String(n.key).startsWith(key));
}

// Breaks (loka-ajh8r): a field typed in on a thing's own page: its box on the Build page has the file's words, or asks nothing once
// those change elsewhere, and writes over them.
for (const [what, kind, ref, file, via, key, has, change, shown, typed, mine] of [
  [
    'words',
    'npc',
    'npc_1',
    NPC,
    ['Edit who they are', 'odd'],
    `${VARIANT},"description"]`,
    (d) => d.name_variants[0].description.prose,
    (d) => (d.name_variants[0].description.prose = 'even'),
    'even',
    'mine',
    'mine',
  ],
  [
    'a number',
    'item',
    'item_1',
    ITEM,
    ['Edit what it is', '1 g'],
    `${ITEM}:["mass_grams"]`,
    (d) => d.mass_grams,
    (d) => (d.mass_grams = 7),
    '7',
    '9',
    9,
  ],
  [
    'a fact’s value',
    'npc',
    'npc_1',
    NPC,
    ['Edit who they are', 'odd', '3'],
    'value ',
    (d) => d.name_variants[0].when.equals,
    (d) => (d.name_variants[0].when.equals = 4),
    '4',
    '6',
    6,
  ],
] as [
  string,
  'npc' | 'item',
  string,
  string,
  string[],
  string,
  (d: any) => unknown,
  (d: any) => void,
  string,
  string,
  unknown,
][])
  test(`${what} typed on a thing's own page is asked about on its Build page`, async () => {
    const copy = await twice(kind, ref, file, via, key);
    const drawn = (await box(key)).key;
    copy().props.onFocus();
    copy().props.onChangeText(typed);
    assert.notEqual((await box(key)).key, drawn, 'a new box: the one drawn would keep its words');
    await theirs(file, change);
    const now = has(json(file));
    copy().props.onBlur();
    await settle();
    assert.equal((await box(key)).props.defaultValue, typed);
    assert.equal(await asked(), `Changed on disk since you opened it. ${shown}`);
    assert.deepEqual(has(json(file)), now, 'nothing written');
    await go('Keep mine');
    assert.deepEqual(has(json(file)), mine);
  });

const WORD = `${VARIANT},"description"]`;
const word = () => json(NPC).name_variants[0].description.prose;
const wordTwice = () => twice('npc', 'npc_1', NPC, ['Edit who they are', 'odd'], WORD);

// Break: words the author took back stay in the field's other box, and a letter typed there saves them.
const AGO = { op: 'time_since', fact: 'seen', npc: 'npc_1', at_least: 3600 };
for (const [what, copied, key, was, typed] of [
  ['words', wordTwice, WORD, 'odd', 'oddly'],
  [
    'a length',
    () =>
      twice(
        'npc',
        'npc_1',
        NPC,
        ['Edit who they are', 'odd', '1 hour'],
        `${VARIANT},"when","at_least"]`,
        AGO,
      ),
    `${VARIANT},"when","at_least"]`,
    '1 hour',
    '12 hours',
  ],
  [
    'a fact’s value',
    () => twice('npc', 'npc_1', NPC, ['Edit who they are', 'odd', '3'], 'value '),
    'value ',
    '3',
    '6',
  ],
] as const)
  test(`${what} taken back are not in the other box either`, async () => {
    const copy = await copied();
    copy().props.onFocus();
    copy().props.onChangeText(typed);
    const its = await box(key);
    assert.equal(its.props.defaultValue, typed);
    copy().props.onChangeText(was);
    copy().props.onBlur();
    await settle();
    assert.equal((await box(key)).props.defaultValue, was);
    assert.notEqual((await box(key)).key, its.key, 'a new box: the one drawn would keep them');
  });

// Break: words discarded stay in the field's other box, and a letter typed there saves them.
test("words discarded on the Build page are not in the box on the thing's own page", async () => {
  const copy = await wordTwice();
  copy().props.onFocus();
  copy().props.onChangeText('mine');
  const doc = json(NPC);
  doc.name_variants[0].when.equals = 4;
  put(NPC, JSON.stringify(doc, null, 2) + '\n'); // another field's: the write is refused as stale
  copy().props.onBlur();
  await settle();
  const its = copy();
  assert.equal(its.props.defaultValue, 'mine');
  await go('Discard');
  assert.equal(copy().props.defaultValue, 'odd');
  assert.notEqual(copy().key, its.key, 'a new box: the one drawn would keep them');
  const other = (await box(WORD)).key;
  copy().props.onChangeText('mine');
  assert.notEqual((await box(WORD)).key, other, 'the same words typed again are in the other box');
});

// Break: the cursor still in the box, as on a phone, what is typed after Take theirs asks about the same change again.
test('words typed after Take theirs are not asked about, the cursor still in the box', async () => {
  const key = `${ITEM}:["name"]`;
  (await box(key)).props.onFocus();
  (await box(key)).props.onChangeText('mine');
  await theirs(ITEM, (d) => (d.name.prose = 'a lamp'));
  await go('Take theirs');
  (await box(key)).props.onChangeText('a lamp post');
  assert.equal(await asked(), undefined);
  (await box(key)).props.onBlur();
  await settle();
  assert.equal(json(ITEM).name.prose, 'a lamp post');
});

// Break: the author's own save from one box asked about in the other, which had the same words and is typed on in.
for (const [when, during] of [
  ['before', true],
  ['once', false],
] as const)
  test(`words typed on in the other box ${when} they are saved are not asked about`, async () => {
    const copy = await wordTwice();
    copy().props.onFocus();
    copy().props.onChangeText('mine');
    const more = async () => (await box(WORD)).props.onChangeText('mine too');
    const { onBlur } = copy().props;
    await box(WORD); // has them now
    await meanwhile(onBlur, async () => {
      (await box(WORD)).props.onFocus();
      if (during) await more();
    });
    assert.equal(word(), 'mine');
    assert.equal(await compiles(), '');
    await reload();
    if (!during) await more();
    assert.equal(await asked(), undefined);
    (await box(WORD)).props.onBlur();
    await settle();
    assert.equal(word(), 'mine too');
  });

// Break: words typed in a box that never had the author's own last save are written over that, unasked.
test('words typed in the other box before it has what is being saved are asked about', async () => {
  const copy = await wordTwice();
  const other = (await box(WORD)).props; // as drawn before anything is typed
  copy().props.onFocus();
  copy().props.onChangeText('mine');
  await meanwhile(copy().props.onBlur, async () => {
    other.onFocus();
    other.onChangeText('oddly');
  });
  assert.equal(await compiles(), '');
  await reload();
  (await box(WORD)).props.onBlur();
  await settle();
  assert.equal(await asked(), 'Changed on disk since you opened it. mine');
  assert.equal(word(), 'mine');
  await go('Keep mine');
  assert.equal(word(), 'oddly');
});

// size: allow 508, one mocked world and page serve every case
// A cutscene's own page in Build (author/build/cutscene.tsx, cutpages.tsx; loka-mgcff.7), against the real scenes schema:
// its pages as the player turns them, when it plays and what follows, then its rare fields and Advanced. A `.cut`'s page
// acts: scene.test.ts. It reaches these two or more imports away; bin/mutate_diff.sh follows one:
// mutate-covers: author/build/cutscene.tsx
// mutate-covers: author/build/cutpages.tsx
// mutate-covers: author/build/trigger.tsx
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: () => {} } }); // the row that takes focus
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx'); // the app's registration of the def: sheet
const { running } = await import('./build/roomedit.tsx');
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { load } = await import('./build/generic.tsx');
const { things } = await import('./build/things.ts');
const { aim, aimAt, holding, unaim, opened: folds } = await import('./build/formwrite.ts');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r));
const done = async () => {
  do await settle();
  while (running());
};
const files = new Map<string, unknown>([['cartridge.json', { requires: { capabilities: {} } }]]);
const posts: { ops: { path: unknown[]; value?: unknown }[] }[] = [];
const triggers = {
  points: { bell: ['rung'] },
  actions: {},
  taken: {},
  named: {},
  areas: {},
  beds: [
    { room: 'inn', detail: 'cot', entitlement: 'paid' },
    { room: 'inn', detail: 'loft', entitlement: 'lent' },
  ],
};
/** The builder api: each file's source, its kind's `/schema/<dir>`, and each /change kept. */
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent) return (posts.push(sent), [200, { id: posts.length }]);
  if (path === '/story') return [200, { map: [], graph: { nodes: [] }, files: {}, triggers }];
  if (path === '/templates' || path.startsWith('/users?')) return [200, []];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1] ?? '');
  return files.has(file)
    ? [200, { bytes: JSON.stringify(files.get(file)), sha256: 'S', kind: file.split(/[/.]/)[0] }]
    : [404, null];
}

const modal = {
  on: { story_point: 'bell', outcome: 'rung' },
  control: 'modal',
  steps: [
    { type: 'narrate', text: 'scene.x.one' },
    { type: 'narrate', text: { prose: 'Two.' } },
    { type: 'await_ack' },
    { type: 'end' },
  ],
};
files.set('text.json', { 'scene.x.one': 'The first page.' });
let n = 0;
/** Scene `doc` opened on its sheet: what it draws now, and a press on the act keyed `key`. */
async function opened(doc: object) {
  story(
    api,
    () => {},
    () => {},
    () => {},
  );
  await settle();
  const file = `scenes/c${n++}.json`;
  files.set(file, doc);
  for (let i = 0; i < 5; i++) (sheets.def.body(file), await settle()); // the file, its schema, its .cut, text.json
  const shown = () => nodes(sheets.def.body(file));
  const press = async (key: string) => {
    const b = shown().find((x) => x.props?.onPress && String(x.key) === key);
    assert.ok(b, `an act keyed ${key}`);
    (posts.splice(0), b.props.onPress({ stopPropagation() {} }), await done());
    return posts.flatMap((p) => p.ops);
  };
  const keys = () => shown().map((x) => String(x.key));
  const text = () =>
    shown().map((x) => (typeof x.props?.children === 'string' ? x.props.children : ''));
  const label = async (w: string) => {
    const b = shown().find((x) => x.props?.accessibilityRole === 'button' && [x.props.accessibilityLabel, nodes(x)[1]?.props.children].includes(w)); // prettier-ignore
    assert.ok(b, `a button ${w}`);
    (posts.splice(0), b.props.onPress({ stopPropagation() {} }), await done());
    return posts.flatMap((p) => p.ops);
  };
  /** Everything on the page, open: its boxes and its rare fields. */
  const all = () => (folds.add(`tray ${file}:["pages"] talk`), folds.add(`${file} rest`), text());
  return { file, shown, press, keys, text, label, all, said: () => words(sheets.def.body(file)) };
}
const at = (all: string[], s: string) => all.findIndex((t) => t.startsWith(s));

// Breaks (F9.3): the engine's fields (control, on, steps) or a step's raw type drawn at all before Advanced; a page's words not
// read from text.json; a page skipped, or a press that writes.
test('a cutscene reads as the player turns it, then when it plays', async () => {
  const s = await opened(modal);
  assert.match(
    s.said(),
    /The first page\.Continue.*It plays once, when bell reaches rung\. The player cannot skip it\./,
  );
  assert.ok(!/Two\./.test(s.said()) && !s.shown().some((x) => x.type === 'TextInput'));
  assert.deepEqual(await s.label('Continue'), []);
  assert.match(s.said(), /Two\.Play again/);
  await s.label('Play again');
  assert.match(s.said(), /The first page\./);
  await s.label('Page 2'); // its dot
  assert.match(s.said(), /Two\./);
  await s.label('Edit the pages');
  const boxes = s.shown().filter((x) => x.type === 'TextInput');
  assert.deepEqual(boxes.map((x) => x.props.defaultValue), ['The first page.', 'Two.']); // prettier-ignore
  const all = s.all();
  assert.ok(!all.some((w) => /narrate|await_ack|modal|Wait for/.test(w)), 'no engine word');
  const where = ['Page 1', 'Page 2', 'Add a page', 'Advanced'].map((w) => at(all, w));
  assert.ok(!where.includes(-1), `${where}`);
  assert.deepEqual([...where].sort((a, b) => a - b), where, 'in this order'); // prettier-ignore
});

// Breaks: words still to write, or none, behind a pencil; what follows, or its look, unsaid or not changed where it is said.
test('what is to be written stands open, and what follows is said', async () => {
  const blank = await opened({ ...modal, steps: [{ type: 'narrate', text: { prose: '~' } }, ...modal.steps.slice(2)] }); // prettier-ignore
  assert.equal(blank.shown().filter((x) => x.type === 'TextInput').length, 1);
  const asks = structuredClone(DREAM) as any;
  asks.steps[3].choices[1].text.prose = '~';
  assert.ok(
    (await opened(asks)).shown().some((x) => x.type === 'TextInput'),
    'an answer to write',
  );
  const on_end = { assign: [{ fact: 'rang', value: true }], story_point: 'bell', outcome: 'rung' };
  const s = await opened({ ...modal, on_end, treatment: 'reverie' });
  assert.match(
    s.said(),
    /Then rang becomes true and bell reaches rung\. It is drawn as a reverie\./,
  );
  await s.label('Edit when it plays');
  await s.label('reverie');
  assert.ok(s.keys().includes(`${s.file}:["treatment"]`));
  const bare = await opened(modal);
  assert.ok(!bare.said().includes('drawn as'));
  bare.all();
  await bare.label('Add…');
  const adds = bare.keys().filter((k) => /^(add|mechanic) (on_end|treatment) /.test(k));
  assert.equal(new Set(adds).size, 2, 'and one with neither can be given them');
});

// Breaks: an act on another page than its own, after the wait for Continue, or splitting its text key from it; the only page
// removed; a dream, which has exactly three pages, offered more or fewer.
test('a page is added, moved and removed in its place', async () => {
  const s = await opened(modal);
  s.all();
  const [one, two, ...end] = modal.steps;
  const blank = { type: 'narrate', text: { prose: '~' } };
  assert.deepEqual(await s.label('Add a page'), [{ path: ['steps'], value: [one, two, blank, ...end] }]); // prettier-ignore
  await s.label('Page 1');
  assert.deepEqual(await s.label('Add a page after'), [{ path: ['steps'], value: [one, blank, two, ...end] }]); // prettier-ignore
  await s.label('Page 1'); // an added page shifts the rows: none stays open
  assert.deepEqual(await s.label('Move down'), [{ path: ['steps'], value: [two, one, ...end] }]);
  assert.ok(s.text().includes('no page below'), 'open where it lands');
  const t = await opened(modal);
  t.all();
  await t.label('Page 2');
  assert.deepEqual(await t.label('Remove'), [{ path: ['steps'], value: [one, ...end] }]);
  const only = await opened({ ...modal, steps: [one, ...end] });
  only.all();
  await only.label('Page 1');
  assert.ok(only.text().includes('a cutscene needs a page'));
  const none = await opened({ on: modal.on, control: 'modal' });
  assert.deepEqual(await none.label('Add a page'), [{ path: ['steps'], value: [blank, ...end] }]);
});

// Breaks: a scene's .cut pages not drawn on its sheet, or offered beside steps of its own, which the compile takes instead.
test("a cutscene's pages are its .cut's, unless its own file has steps", async () => {
  files.set(`scenes/c${n}.cut`, 'Mist.'); // served as JSON: one line
  const cut = await opened({ on: modal.on, control: 'modal' });
  cut.all();
  const boxes = (s: { shown: () => any[] }) =>
    s.shown().filter((x) => x.type === 'TextInput').map((x) => x.props.defaultValue); // prettier-ignore
  assert.deepEqual(boxes(cut), ['"Mist."']);
  files.set(`scenes/c${n}.cut`, 'Mist.');
  const both = await opened(modal);
  both.all();
  assert.deepEqual(boxes(both), ['The first page.', 'Two.']);
});

// A dream as dreams.ex takes it: three pages, a question with two answers, the answer's own words, a wait, its end.
const DREAM = {
  on: { rest: { room: 'inn', detail: 'cot', entitlement: 'paid', credit: 'slept', quest: 'q' } },
  control: 'presentation_only',
  steps: [
    ...['Snow.', 'A door.', 'A hand.'].map((prose) => ({ type: 'narrate', text: { prose } })),
    {
      ...{ type: 'choice', key: 'take', prompt: { prose: 'Take it?' } },
      choices: [
        { choice_id: 'yes', label: { prose: 'Take it' }, text: { prose: 'It is warm.' } },
        { choice_id: 'no', label: { prose: 'Wake' }, text: { prose: 'It fades.' } },
      ],
    },
    ...[{ type: 'branch' }, { type: 'await_ack' }, { type: 'end' }],
  ],
};
// Breaks: a dream's question or picked answer not shown, or one of its three pages added to, moved or removed.
test('a dream turns its pages, asks, and answers', async () => {
  const s = await opened(DREAM);
  const said = () => s.text().filter((w) => /^(Snow|A door|A hand|Take it\?|It is warm|It fades)/.test(w)); // prettier-ignore
  const seen = [said()];
  for (const w of ['Continue', 'Continue', 'Continue', 'Wake']) (assert.deepEqual(await s.label(w), []), seen.push(said())); // prettier-ignore
  assert.deepEqual(seen, [['Snow.'], ['A door.'], ['A hand.'], ['Take it?'], ['It fades.']]);
  await s.label('Play again');
  assert.deepEqual(said(), ['Snow.']);
  await s.label('Page 2'); // of three and a question
  assert.deepEqual(said(), ['A door.']);
  assert.ok(!s.all().includes('Add a page'), 'a dream has three');
  assert.ok(s.text().includes('Page 1'));
  await assert.rejects(s.label('Page 1'), 'nor is one moved or removed');
});

// Breaks: a pattern (abstract), or one that extends another and leaves its kind out, drawn as the plain form.
test('a pattern is the same page', async () => {
  const s = await opened({ abstract: true, steps: modal.steps });
  assert.match(
    s.said(),
    /The first page\..*It is a pattern: what extends it says when it plays, or pick when\./,
  );
  const child = await opened({ extends: 'x' });
  assert.ok(child.text().includes('Its pages are written in the cutscene it extends.'));
  assert.match(child.said(), /When it plays shows once the game has it, or pick when\./);
  const on = { entered: { param: 'room_in' } };
  const rest = { room: 'inn', detail: 'cot', entitlement: 'paid', credit: 'slept', quest: 'q' };
  const dream = await opened({ abstract: true, on: { rest } });
  dream.all();
  await dream.press(`fold ${dream.file}:["+advanced"]`);
  assert.ok(dream.keys().includes(`fold ${dream.file}:["on"]`), 'a bed makes it a dream');
  const told = (await opened({ abstract: true, on, steps: modal.steps })).said();
  assert.match(told, /what extends it plays once, when the player enters room in\./);
  assert.doesNotMatch(told, /It plays once/);
});

// Breaks: a child said not to play when its parent says when, or a part it changes said without the rest of it; what its
// parent wrote put behind a press that would write nothing; or the moment it had before said while the world does not compile.
test('a cutscene that extends another is said whole', async () => {
  const ref = (kind: string, key: string) => ({ cartridge_id: 'w', cartridge_version: '1', kind, key }); // prettier-ignore
  const at = 'w@1:scene/child';
  const says = async (mine: object, made: object) => {
    give({ canon: () => ({ scenes: { [at]: made } }) } as never);
    const s = await opened({ extends: 'x', steps: modal.steps, ...mine });
    known.files = { [at]: s.file };
    return s;
  };
  const on = { entered: ref('room', 'inn') };
  const s = await says({}, { on, control: 'modal', treatment: 'reverie' });
  assert.deepEqual(
    load(s.file)?.doc,
    files.get(s.file),
    'what is read of it is its own file, unchanged',
  );
  assert.match(s.said(), /It plays once, when the player enters inn\. The player cannot skip it\. It is drawn as a reverie\./); // prettier-ignore
  await s.label('Edit when it plays');
  await assert.rejects(s.label('reverie'));
  await s.label('the player enters inn');
  assert.ok(s.keys().includes('kind entered'));
  const point = { story_point: 'bell', outcome: 'rung' };
  const part = await says({ on: { outcome: 'rung' } }, { on: point, control: 'modal' });
  assert.match(part.said(), /when bell reaches rung\./);
  const turned = await says({ on: { story_point: 'bell', outcome: 'rung' } }, { on: { quest: ref('quest', 'q'), outcome: 'x' }, control: 'modal' }); // prettier-ignore
  assert.match(turned.said(), /when bell reaches rung\./);
  const dream = await says({ steps: DREAM.steps }, DREAM);
  assert.ok(!dream.all().includes('Add a page'), 'its parent makes it a dream, of three pages');
  assert.ok(
    dream.shown().some((x) => x.props?.defaultValue === 'Take it?'),
    'and a question',
  );
  const plain = await says({}, DREAM);
  assert.ok(!plain.all().includes('Add a page'), 'whatever its own pages are');
  await plain.label('Add…');
  assert.ok(
    !plain.keys().some((k) => /^(add|mechanic) treatment /.test(k)),
    'nor a look, which no dream has',
  );
  known.files = {};
  assert.match((await opened({ extends: 'x', on: { outcome: 'rung' } })).said(), /shows once the game has it/); // prettier-ignore
});

// Break (F9.3): the scene's control (modal or presentation only) and the raw `on` draw open in the
// sheet; or Advanced, opened, does not hold them.
test("Advanced, folded, holds a scene's control picks and a presentation-only scene's on", async () => {
  const s = await opened({
    on: { story_point: 'bell', outcome: 'rung' },
    control: 'presentation_only',
  });
  const on = `${s.file}:["on"]`;
  s.all();
  assert.ok(!s.keys().includes(on), 'no raw on before Advanced');
  assert.ok(!s.keys().some((k) => k.startsWith('branch ')), 'no control picks before Advanced');
  await s.press(`fold ${s.file}:["+advanced"]`);
  assert.ok(s.keys().includes(on), 'the raw on under Advanced');
  const picks = s.shown().filter((x) => String(x.key).startsWith('branch '));
  assert.deepEqual(picks.map(words), ['Fills the page', 'Plays as the game goes on']);
});

// Break: a Checks row aimed at the scene's control, or a presentation-only scene's raw `on`, outlines
// a field inside an Advanced fold that stays shut.
test('a Checks row aimed at control or a non-modal on opens Advanced', async () => {
  const s = await opened({ on: modal.on, control: 'presentation_only' });
  const on = `${s.file}:["on"]`;
  assert.ok(!s.keys().includes(on), 'folded before any aim');
  assert.doesNotMatch(s.said(), /It plays once|does not play/, 'the engine plays none like it');
  aimAt(s.file, ['on']);
  assert.ok(s.keys().includes(on), 'aimed at on: open');
  aimAt(s.file, ['control']);
  assert.ok(
    s.keys().some((k) => k.startsWith('branch ')),
    'aimed at control: its picks drawn',
  );
  unaim(aim.key);
});

// Breaks: a Checks row aimed at a page or at when it plays leading to a page where it is not open.
test('a Checks row opens the page or the sentence it is aimed at', async () => {
  const s = await opened(modal);
  aimAt(s.file, ['steps', 1, 'text']);
  assert.equal(s.shown().filter((x) => x.type === 'TextInput').length, 2);
  assert.ok(!s.keys().some((k) => k.startsWith('branch ')), 'its page is enough');
  aimAt(s.file, ['steps', 2, 'type']); // no page draws it
  assert.ok(s.keys().some((k) => k.startsWith('branch ')), 'Advanced, open'); // prettier-ignore
  const opens = async (doc: object, ...path: (string | number)[]) => {
    const t = await opened(doc);
    aimAt(t.file, ['steps', ...path]);
    return t.keys().some((k) => k.startsWith('branch '));
  };
  assert.ok(await opens(modal), 'its order');
  assert.ok(await opens(modal, 0, 'type'));
  assert.ok(await opens(DREAM, 3, 'key'));
  assert.ok(!(await opens(DREAM, 3, 'prompt')), 'under its pages');
  aimAt(s.file, ['on', 'outcome']);
  assert.ok(s.keys().includes('kind story_point'));
  unaim(aim.key);
});

// Breaks: a cutscene called by its file's name, its keys with their underscores, or one with a name called by its moment.
test('a cutscene is called by when it plays', async () => {
  const at = 'w@1:scene/tale';
  const on = { story_point: { key: 'old_bell' }, outcome: 'rung_twice' };
  give({ canon: () => ({ scenes: { [at]: { on } } }) } as never);
  Object.assign(known, {
    files: { [at]: 'scenes/tale.json' },
    story: { ...known.story, names: {} },
  });
  const called = () => [
    sheets.def.title('scenes/tale.json'),
    things().find((t) => t.ref === at)?.name,
  ];
  const when = 'When old bell reaches rung twice';
  known.nodes = [{ kind: 'scene', ref: at }] as never;
  assert.deepEqual(called(), [when, when]);
  // Breaks: a story point, which only the files name, told by its key where the game knows the answer that brings it there
  const dialogue = { cartridge_id: 'w', cartridge_version: '1', kind: 'dialogue', key: 'ask' };
  const story_points = { 'w@1:story_point/old_bell': { outcomes: { rung_twice: { choice: 'ring', dialogue } } } }; // prettier-ignore
  const dialogues = { 'w@1:dialogue/ask': { choices: { ring: { label: 'again' } } } };
  const canon = () => ({ scenes: { [at]: { on } }, story_points, dialogues });
  give({ canon, game: { text: () => 'Ring it again' } } as never);
  const says = 'When the player says “Ring it again”'; // in the list too, before the answer's file is read
  assert.deepEqual(called(), [says, says]);
  // Breaks: Build failing whole on a story point that a cutscene brings, which no answer does
  const scened = { 'w@1:story_point/old_bell': { outcomes: { rung_twice: { scene: { ...dialogue, kind: 'scene' } } } } }; // prettier-ignore
  give({ canon: () => ({ ...canon(), story_points: scened }) } as never);
  known.story = { ...known.story! };
  assert.deepEqual(called(), [when, when]);
  give({ canon: () => ({ scenes: { [at]: { on: {} } } }) } as never);
  known.story = { ...known.story! }; // a new compile's
  assert.deepEqual(called(), ['tale', 'tale'], 'no moment is set');
  give({ canon: () => ({ scenes: { [at]: { on } } }) } as never);
  known.story = { ...known.story!, names: { [at]: 'The snow dream' } };
  assert.deepEqual(called(), ['The snow dream', 'The snow dream']);
});

// Breaks: an action's room or detail left out of what a press on its kind writes, or an action not written first unsaid.
test('a cutscene on an action keeps all that its moment has', async () => {
  const on = { room: 'loft', detail: 'rope', action: 'climb_rope', outcome: 'success' };
  const s = await opened({ ...modal, on });
  assert.match(s.said(), /It plays once, when the player does climb rope\./);
  s.all();
  await s.press(`fold ${s.file}:["+advanced"]`);
  const kind = s.shown().find((x) => x.props?.onPress && /^branch /.test(String(x.key)) && words(x) === 'Plays as the game goes on')!; // prettier-ignore
  await s.press(String(kind.key));
  const wrote = holding.splice(0).flatMap((h) => h.ops); // a dream needs a name and an end first
  assert.deepEqual(wrote.find((o) => o.path.join() === 'on')?.value, on);
});

// Breaks: a moment half made said with a hole in it.
test('a moment not whole is still to be picked', async () => {
  const end = (await opened({ ...modal, on_end: { story_point: 'bell' } })).said();
  assert.match(end, /Then …\./);
  const rest = { credit: 'slept' };
  const [bed, room] = [
    { ...rest, detail: 'cot' },
    { ...rest, room: 'inn' },
  ];
  for (const on of [
    { story_point: 'bell' },
    { quest: 'q' },
    { outcome: 'rung' },
    { rest },
    { rest: bed },
    { rest: room },
  ])
    assert.match((await opened({ ...modal, on })).said(), /It does not play yet: pick when\./);
});

// Breaks: the quest a changed moment left with nothing to start it told nowhere.
test('a quest it no longer starts on is said to be unused', async () => {
  assert.ok(!(await opened(modal)).text().some((w) => /is now unused/.test(w)));
  Object.assign(triggers.named, { [`c${n}_quest`]: [`scene/c${n}`] });
  assert.ok((await opened(modal)).text().includes(`c${n - 1}_quest is now unused`));
});

// Breaks (loka-hcnlh.153): a dream drawing no Plays when (presentation_only is not modal), or no raw
// on under Advanced (its credit and quest no pick writes), its words not naming the bed, a modal kind
// offered beside `rest`, or a bed pick dropping the credit and quest or not writing its entitlement.
test('a dream says it plays on rest and its picks are beds', async () => {
  const rest = { room: 'inn', detail: 'cot', entitlement: 'paid', credit: 'slept', quest: 'q' };
  const s = await opened({ on: { rest }, control: 'presentation_only' });
  assert.match(s.said(), /It plays once, when the player sleeps at cot in inn\./);
  assert.doesNotMatch(s.said(), /skip/, 'the player may close a dream');
  await s.label('Edit when it plays');
  await s.label('the player sleeps at cot in inn');
  const picks = s.keys().filter((k) => /^(kind|value) /.test(k));
  assert.deepEqual(picks, ['kind rest', 'value cot in inn', 'value loft in inn']);
  const raw = `fold ${s.file}:["on"]`; // the rest of the on: credit, quest
  s.all();
  assert.ok(!s.keys().includes(raw), 'folded');
  await s.press(`fold ${s.file}:["+advanced"]`);
  assert.ok(s.keys().includes(raw), "the dream's raw on under Advanced");
  const sent = await s.press('value loft in inn');
  assert.deepEqual(sent, [
    { path: ['on'], value: { rest: { ...rest, detail: 'loft', entitlement: 'lent' } } },
  ]);
});

// Break (loka-hcnlh.171): a dream offered the bed its own on_end.assign remembers, which dreams.ex
// assignment refuses (OUTCOME_MISMATCH); the sheet reads the source's on_end, a new dream's too, and
// an abstract dream's, which the generic form draws (scene.tsx scenic).
test('a dream offers no bed whose entitlement its on_end remembers', async () => {
  const rest = { room: 'inn', detail: 'cot', entitlement: 'paid', credit: 'slept', quest: 'q' };
  const on_end = { assign: [{ fact: 'lent', value: true }] };
  for (const doc of [{ control: 'presentation_only' }, { abstract: true }]) {
    const s = await opened({ ...doc, on: { rest }, on_end });
    await s.label('Edit when it plays');
    await s.label('the player sleeps at cot in inn');
    assert.deepEqual(
      s.keys().filter((k) => /^value /.test(k)),
      ['value cot in inn'],
      `${Object.keys(doc)}`,
    );
  }
});

// Breaks: a question's answer with no words yet took the whole page down.
test('a question with no words yet is drawn, not an error', async () => {
  const choices = [{ id: 'a' }, { id: 'b', label: 'scene.x.one' }];
  const steps = [...modal.steps.slice(0, 3), { type: 'choice', prompt: 'scene.x.one', choices }];
  const s = await opened({ ...modal, steps });
  assert.match(s.said(), /Question.*Answers/); // open to be written
});

// Breaks: a kind picked by its `control` keeping the old kind's, so it is never whole; and what is
// picked in it next sent alone, to a file that does not have its place yet.
test('a cutscene made a dream takes the quest it ends', async () => {
  const s = await opened(modal);
  await s.label('Everything else');
  await s.press(`fold ${s.file}:["+advanced"]`);
  const kind = s.shown().find((x) => x.props?.onPress && /^branch /.test(String(x.key)) && words(x) === 'Plays as the game goes on')!; // prettier-ignore
  await s.press(String(kind.key));
  const ref = 'w@1:quest/cellar';
  known.nodes = [{ ref, kind: 'quest', key: 'cellar' }] as never;
  const quest = s.shown().find((x) => x.props?.onPress && /cellar/i.test(words(x)))!;
  assert.deepEqual(await s.press(String(quest.key)), [], 'nothing sent before it is whole');
  const wrote = Object.assign({}, ...holding.splice(0).flatMap((h) => h.ops).map((o) => ({ [o.path.join('.')]: o.value }))); // prettier-ignore
  assert.equal(wrote.control, 'presentation_only');
  assert.ok(JSON.stringify(wrote).includes('cellar'), JSON.stringify(wrote));
});

// Breaks: a dream made a cutscene keeping its name, which a cutscene does not take: refused; or losing what it is a pattern by.
test('a dream made to fill the page leaves its name behind', async () => {
  const pattern = { abstract: true, params: { who: 'npc' } };
  const s = await opened({ ...modal, ...pattern, control: 'presentation_only', name: { prose: 'Fall' } }); // prettier-ignore
  await s.label('Everything else');
  await s.press(`fold ${s.file}:["+advanced"]`);
  const kind = s.shown().find((x) => x.props?.onPress && /^branch /.test(String(x.key)) && words(x) === 'Fills the page')!; // prettier-ignore
  const sent = await s.press(String(kind.key));
  assert.deepEqual(
    sent.filter((o) => 'delete' in o),
    [{ path: ['name'], delete: true }],
  );
  assert.equal(sent.find((o) => o.path[0] === 'control')?.value, 'modal');
});

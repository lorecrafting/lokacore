// A cutscene's own sheet in Build (author/build/cutscene.tsx, cutpages.tsx; slice 12, loka-hcnlh.155), against the real
// scenes schema: when it plays, its pages as the player reads them, Preview, what follows, then Advanced. A `.cut`'s page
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
const { aim, aimAt, unaim } = await import('./build/formwrite.ts');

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
    (posts.splice(0), b.props.onPress(), await done());
    return posts.flatMap((p) => p.ops);
  };
  const keys = () => shown().map((x) => String(x.key));
  const text = () =>
    shown().map((x) => (typeof x.props?.children === 'string' ? x.props.children : ''));
  const label = async (w: string) => {
    const b = shown().find((x) => x.props?.accessibilityRole === 'button' && nodes(x)[1]?.props.children === w); // prettier-ignore
    assert.ok(b, `a button ${w}`);
    (posts.splice(0), b.props.onPress(), await done());
    return posts.flatMap((p) => p.ops);
  };
  return { file, shown, press, keys, text, label };
}
const at = (all: string[], s: string) => all.findIndex((t) => t.startsWith(s));

// Breaks (F9.3): the engine's fields (control, on, steps) or a step's raw type drawn first or at all; a page's words not
// read from text.json, or drawn twice.
test('a cutscene reads when it plays, its pages, then Advanced', async () => {
  const s = await opened(modal);
  const all = s.text();
  const where = ['Plays when', 'bell reaches rung', 'Page 1', 'Page 2', 'Add a page', 'Advanced'].map((w) => at(all, w)); // prettier-ignore
  assert.ok(!where.includes(-1), `${where}`);
  assert.deepEqual([...where].sort((a, b) => a - b), where, 'in this order'); // prettier-ignore
  assert.ok(!all.some((w) => /narrate|await_ack|modal|Wait for/.test(w)), 'no engine word');
  const boxes = s.shown().filter((x) => x.type === 'TextInput');
  assert.deepEqual(boxes.map((x) => x.props.defaultValue), ['The first page.', 'Two.']); // prettier-ignore
});

// Breaks: an act on another page than its own, after the wait for Continue, or splitting its text key from it; the only page
// removed; a dream, which has exactly three pages, offered more or fewer.
test('a page is added, moved and removed in its place', async () => {
  const s = await opened(modal);
  const [one, two, ...end] = modal.steps;
  const blank = { type: 'narrate', text: { prose: '~' } };
  assert.deepEqual(await s.label('Add a page'), [{ path: ['steps'], value: [one, two, blank, ...end] }]); // prettier-ignore
  await s.label('Page 1');
  assert.deepEqual(await s.label('Add a page after'), [{ path: ['steps'], value: [one, blank, two, ...end] }]); // prettier-ignore
  await s.label('Page 1'); // an added page shifts the rows: none stays open
  assert.deepEqual(await s.label('Move down'), [{ path: ['steps'], value: [two, one, ...end] }]);
  assert.ok(s.text().includes('no page below'), 'open where it lands');
  const t = await opened(modal);
  await t.label('Page 2');
  assert.deepEqual(await t.label('Remove'), [{ path: ['steps'], value: [one, ...end] }]);
  const only = await opened({ ...modal, steps: [one, ...end] });
  await only.label('Page 1');
  assert.ok(only.text().includes('a cutscene needs a page'));
  const none = await opened({ on: modal.on, control: 'modal' });
  assert.deepEqual(await none.label('Add a page'), [{ path: ['steps'], value: [blank, ...end] }]);
});

// Breaks: a scene's .cut pages not drawn on its sheet, or offered beside steps of its own, which the compile takes instead.
test("a cutscene's pages are its .cut's, unless its own file has steps", async () => {
  files.set(`scenes/c${n}.cut`, 'Mist.'); // served as JSON: one line
  const cut = await opened({ on: modal.on, control: 'modal' });
  const boxes = (s: { shown: () => any[] }) =>
    s.shown().filter((x) => x.type === 'TextInput').map((x) => x.props.defaultValue); // prettier-ignore
  assert.deepEqual(boxes(cut), ['"Mist."']);
  files.set(`scenes/c${n}.cut`, 'Mist.');
  assert.deepEqual(boxes(await opened(modal)), ['The first page.', 'Two.']);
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
// Breaks: Preview skipping a page, ending before the last, writing anything, or a dream's question or picked answer not shown.
test('Preview turns the pages as the player will, and writes nothing', async () => {
  const s = await opened(DREAM);
  const said = () => s.text().filter((w) => /^(Snow|A door|A hand|Take it\?|It is warm|It fades)/.test(w)); // prettier-ignore
  assert.ok(!s.text().includes('Add a page'), 'a dream has three');
  await assert.rejects(s.label('Page 1'), 'nor is one moved or removed');
  await s.label('Preview');
  const seen = [said()];
  for (const w of ['Continue', 'Continue', 'Continue', 'Wake']) (await s.label(w), seen.push(said())); // prettier-ignore
  assert.deepEqual(seen, [['Snow.'], ['A door.'], ['A hand.'], ['Take it?'], ['It fades.']]);
  assert.deepEqual(await s.label('Continue'), []);
  assert.ok(s.text().includes('Preview') && !s.text().includes('Stop preview'), 'it ended');
  const m = await opened(modal);
  await m.label('Preview');
  assert.ok(m.text().includes('Page 1 of 2') && m.text().includes('The first page.'));
  await m.label('Continue');
  assert.ok(m.text().includes('Two.') && !m.text().includes('The first page.'));
  await m.label('Continue');
  assert.ok(m.text().includes('Preview'));
});

// Breaks: a pattern (abstract), or one that extends another and leaves its kind out, drawn as the plain form.
test('a pattern is the same page', async () => {
  const s = await opened({ abstract: true, steps: modal.steps });
  assert.ok(s.text().includes('Page 1') && s.text().includes('nothing yet: pick when'));
  const child = await opened({ extends: 'x' });
  assert.ok(child.text().includes('Its pages are written in the cutscene it extends.'));
});

// Break (F9.3): the scene's control (modal or presentation only) and the raw `on` draw open in the
// sheet; or Advanced, opened, does not hold them.
test("Advanced, folded, holds a scene's control picks and a presentation-only scene's on", async () => {
  const s = await opened({
    on: { story_point: 'bell', outcome: 'rung' },
    control: 'presentation_only',
  });
  const on = `${s.file}:["on"]`;
  assert.ok(!s.keys().includes(on), 'no raw on before Advanced');
  assert.ok(!s.keys().some((k) => k.startsWith('branch ')), 'no control picks before Advanced');
  await s.press(`fold ${s.file}:["+advanced"]`);
  assert.ok(s.keys().includes(on), 'the raw on under Advanced');
  const picks = s.shown().filter((x) => String(x.key).startsWith('branch '));
  assert.deepEqual(picks.map(words), ['modal', 'presentation_only']);
});

// Break: a Checks row aimed at the scene's control, or a presentation-only scene's raw `on`, outlines
// a field inside an Advanced fold that stays shut.
test('a Checks row aimed at control or a non-modal on opens Advanced', async () => {
  const s = await opened({ on: modal.on, control: 'presentation_only' });
  const on = `${s.file}:["on"]`;
  assert.ok(!s.keys().includes(on), 'folded before any aim');
  aimAt(s.file, ['on']);
  assert.ok(s.keys().includes(on), 'aimed at on: open');
  aimAt(s.file, ['control']);
  assert.ok(
    s.keys().some((k) => k.startsWith('branch ')),
    'aimed at control: its picks drawn',
  );
  unaim(aim.key);
});

// Breaks (loka-hcnlh.153): a dream drawing no Plays when (presentation_only is not modal), or no raw
// on under Advanced (its credit and quest no pick writes), its words not naming the bed, a modal kind
// offered beside `rest`, or a bed pick dropping the credit and quest or not writing its entitlement.
test('a dream says it plays on rest and its picks are beds', async () => {
  const rest = { room: 'inn', detail: 'cot', entitlement: 'paid', credit: 'slept', quest: 'q' };
  const s = await opened({ on: { rest }, control: 'presentation_only' });
  assert.ok(s.text().includes('the player sleeps at cot in inn'));
  await s.press('when');
  const picks = s.keys().filter((k) => /^(kind|value) /.test(k));
  assert.deepEqual(picks, ['kind rest', 'value cot in inn', 'value loft in inn']);
  const raw = `fold ${s.file}:["on"]`; // the rest of the on: credit, quest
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
    await s.press('when');
    assert.deepEqual(
      s.keys().filter((k) => /^value /.test(k)),
      ['value cot in inn'],
      `${Object.keys(doc)}`,
    );
  }
});

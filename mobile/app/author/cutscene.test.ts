// A scene's definition sheet in Build (author/build/cutscene.tsx; loka-hcnlh.155, audit F9.3): the
// story first, against the real scenes schema. A modal scene reads Plays when, then its steps as
// sentences, then Advanced; a step's type and the scene's control are behind Change and Advanced.
// It reaches these two or more imports away; bin/mutate_diff.sh follows one:
// mutate-covers: author/build/cutscene.tsx
// mutate-covers: author/build/trigger.tsx
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx'); // the app's registration of the def: sheet
const { opened: rowsOpen, aim, aimAt, unaim } = await import('./build/formwrite.ts');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = () => new Promise((r) => setTimeout(r));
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
    ? [200, { bytes: JSON.stringify(files.get(file)), sha256: 'S', kind: file.split('/')[0] }]
    : [404, null];
}

const modal = {
  on: { story_point: 'bell', outcome: 'rung' },
  control: 'modal',
  steps: [{ type: 'narrate', text: 'scene.x.one' }, { type: 'await_ack' }, { type: 'end' }],
};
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
  for (let i = 0; i < 3; i++) (sheets.def.body(file), await settle());
  const shown = () => nodes(sheets.def.body(file));
  const press = async (key: string) => {
    const b = shown().find((x) => x.props?.onPress && String(x.key) === key);
    assert.ok(b, `an act keyed ${key}`);
    (posts.splice(0), b.props.onPress(), await settle());
    return posts.flatMap((p) => p.ops);
  };
  const keys = () => shown().map((x) => String(x.key));
  const text = () =>
    shown().map((x) => (typeof x.props?.children === 'string' ? x.props.children : ''));
  return { file, shown, press, keys, text };
}
const at = (all: string[], s: string) => all.findIndex((t) => t.startsWith(s));

// Break (F9.3): the engine's fields (control, on) come first and the steps last, as the generic form
// orders a scene's fields; or a step reads its raw type (`narrate`) and not a sentence.
test("a modal scene's sheet reads Plays when, then its steps as sentences, then Advanced", async () => {
  const s = await opened(modal);
  const all = s.text();
  const order = ['Plays when:', 'Narrate:', 'Wait for Continue', 'End', 'Advanced'];
  const where = order.map((w) => at(all, w));
  assert.ok(!where.includes(-1), `each drawn: ${order.filter((_, i) => where[i] < 0)}`);
  assert.deepEqual(
    [...where].sort((a, b) => a - b),
    where,
    'in this order',
  );
  assert.ok(!all.includes('narrate') && !all.includes('modal'), 'no engine tag drawn as text');
});

// Break (F9.3): every step draws its type row (`narrate / await_ack / end / choice / branch`); or
// Change's pick does not write the step it is under.
test("a step's type is behind Change, whose pick writes that step", async () => {
  const s = await opened(modal);
  assert.ok(!s.keys().some((k) => k.startsWith('branch ')), 'no type row before Change');
  await s.press(`change ${s.file}:["steps",1]`);
  const picks = s.shown().filter((x) => String(x.key).startsWith('branch '));
  assert.equal(picks.length, 5, "SceneStep's five types");
  const sent = await s.press('branch 2'); // end
  assert.deepEqual(sent, [{ path: ['steps', 1], value: { type: 'end' } }]);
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

// Breaks: a scene's sheet drawn without its `.cut` twin's pages above its fields, or a twin whose
// .json carries steps offering page acts.
test('a scene sheet draws its .cut twin’s pages; steps in the .json refuse their acts', async () => {
  for (const doc of [{}, { steps: [] }]) {
    files.set(`scenes/c${n}.cut`, 'Mist.'); // served as JSON: one line
    const s = await opened(doc);
    rowsOpen.add(`${s.file.replace(/\.json$/, '.cut')}:1`);
    const why = 'the twin .json carries steps: edit its pages there';
    assert.equal(s.text().includes(why), 'steps' in doc);
  }
});

// Break: Add step on a scene with no `steps` writes through the missing list (/change refuses "a path
// through a non-object"); or a scene whose `.cut` twin holds its pages offered Add step too.
test('Add step on a scene with no steps writes the list; a scene with a .cut twin offers none', async () => {
  const bare = { on: modal.on, control: 'modal' };
  const s = await opened(bare);
  const sent = await s.press(`step ${s.file}:["steps"]`);
  assert.deepEqual(
    sent.map((o) => [o.path, Array.isArray(o.value) && o.value.length]),
    [[['steps'], 1]],
  );
  files.set(`scenes/c${n}.cut`, 'Mist.');
  const t = await opened(bare);
  assert.ok(!t.keys().includes(`step ${t.file}:["steps"]`), 'no Add step beside the twin');
});

// Breaks: a step's Remove deletes another step; Move up moves it down; Copy writes the list unchanged
// (cutscene.tsx's own copies of the form's list acts, which the form's tests do not reach).
test("a step's Remove, Move up and Copy write that step's list", async () => {
  const s = await opened(modal);
  const [n0, a1, e2] = modal.steps;
  const step = (act: string, i: number) => s.press(`${act} ${s.file}:["steps",${i}]`);
  assert.deepEqual(await step('remove', 1), [{ path: ['steps', 1], delete: true }]);
  assert.deepEqual(await step('up', 1), [{ path: ['steps'], value: [a1, n0, e2] }]);
  assert.deepEqual(await step('copy', 0), [{ path: ['steps'], value: [n0, n0, a1, e2] }]);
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

// Break: a narrate's words drawn twice, in its sentence and again by the form under it.
test("a narrate's words are drawn once, in its sentence", async () => {
  const s = await opened(modal);
  const typed = s.shown().filter((x) => x.props?.defaultValue === modal.steps[0].text);
  assert.equal(typed.length, 1);
});

// Breaks (loka-hcnlh.153): a dream drawing no Plays when (presentation_only is not modal), or no raw
// on under Advanced (its credit and quest no pick writes), its words not naming the bed, a modal kind
// offered beside `rest`, or a bed pick dropping the credit and quest or not writing its entitlement.
test('a dream says it plays on rest and its picks are beds', async () => {
  const rest = { room: 'inn', detail: 'cot', entitlement: 'paid', credit: 'slept', quest: 'q' };
  const s = await opened({ on: { rest }, control: 'presentation_only' });
  assert.ok(s.text().includes('Plays when: the player rests at cot in inn'));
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
    assert.deepEqual(
      s.keys().filter((k) => /^value /.test(k)),
      ['value cot in inn'],
      `${Object.keys(doc)}`,
    );
  }
});

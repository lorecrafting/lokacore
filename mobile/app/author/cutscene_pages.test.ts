// A cutscene's pages while they are being written (author/build/cutpages.tsx, slice 12): an act pressed straight from the
// box just typed in, a refused draft, a file that changed or could not be read. The author server is a small one that
// keeps files, answers each write by their bytes' hash, and refuses a stale one.
// mutate-covers: author/build/cutpages.tsx
// mutate-covers: author/build/cutscene.tsx
// mutate-covers: author/build/scene.tsx
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: () => {} } });
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx'); // the app's registration of the def: sheet
const { refused, running } = await import('./build/roomedit.tsx');
const { drafts, opened } = await import('./build/formwrite.ts');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const files = new Map<string, string>();
const hash = (f: string) => createHash('sha256').update(files.get(f)!).digest('hex');
/** The `.cut` after `op`, as the server's (scene_structure.ts `cut`; scene_structure.test.ts): pages by their first line. */
function reshaped(bytes: string, op: any) {
  const all = bytes.replace(/\n---\n$/, '').split('\n\n');
  const at = (line: number) =>
    all.findIndex((_, i) => all.slice(0, i).join('\n\n').split('\n').length + (i ? 2 : 0) === line); // prettier-ignore
  const i = at(op.add?.after ?? op.reword?.line ?? op.move ?? op.remove);
  assert.ok(i >= 0, JSON.stringify(op));
  if (op.add) all.splice(i + 1, 0, '~');
  else if (op.reword) all.splice(i, 1, ...op.reword.words.split('\n\n'));
  else if (op.move) all.splice(i + op.by, 0, ...all.splice(i, 1));
  else all.splice(i, 1);
  return `${all.join('\n\n')}\n---\n`;
}
let down = ''; // a file whose read is cut off
let writes = 0;
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (path === '/story') return [200, { map: [], graph: { nodes: [] }, files: {} }];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  if (path.startsWith('/source')) {
    const file = decodeURIComponent(path.split('file=')[1]!);
    if (file === down) throw new TypeError('Failed to fetch');
    return files.has(file)
      ? [200, { bytes: files.get(file), sha256: hash(file), kind: file.split(/[/.]/)[0] }]
      : [404, null];
  }
  if (!sent) return [200, []];
  await settle(); // a write takes a moment: the press that left the box comes first
  if (sent.was !== hash(sent.file)) return [409, 'stale'];
  if (path.startsWith('/restructure')) {
    files.set(sent.file, reshaped(files.get(sent.file)!, sent.op));
  } else {
    const doc = JSON.parse(files.get(sent.file)!);
    for (const o of sent.ops) {
      const last = o.path.at(-1);
      const on = o.path.slice(0, -1).reduce((d: any, k: any) => d[k], doc);
      if (o.delete) delete on[last];
      else on[last] = o.value;
    }
    files.set(sent.file, JSON.stringify(doc));
  }
  return [200, { id: ++writes }];
}
const settle = () => new Promise((r) => setTimeout(r));
const idle = async () => {
  for (let i = 0; i < 8; i++) await settle();
  assert.ok(!running());
};
let n = 0;
beforeEach(() => ((down = ''), drafts.clear(), opened.clear()));

const page = (prose: string) => ({ type: 'narrate', text: { prose } });
const END = [{ type: 'await_ack' }, { type: 'end' }];
const ON = { on: { room_enter: 'inn' }, control: 'modal' };
/** A cutscene opened on its sheet: `doc`, and its `.cut`'s bytes. */
async function open(doc: object, cutFile?: string) {
  const file = `scenes/p${n++}.json`;
  const its = file.replace('.json', '.cut');
  files.set('cartridge.json', '{"requires":{"capabilities":{}}}').set('text.json', '{}');
  files.set(file, JSON.stringify(doc));
  if (cutFile !== undefined) files.set(its, cutFile);
  const reload = async () => {
    const no = () => {};
    story(api, no, no, no);
    for (let i = 0; i < 6; i++) (sheets.def.body(file), await settle());
  };
  await reload();
  const shown = () => nodes(sheets.def.body(file));
  const button = (w: string) =>
    shown().find((x) => x.props?.accessibilityRole === 'button' && nodes(x)[1]?.props.children === w); // prettier-ignore
  const boxes = () => shown().filter((x) => x.type === 'TextInput' && !x.props.accessibilityLabel?.startsWith('on')); // prettier-ignore
  /** `words` typed in page `i`, then act `w` pressed at once: the press takes the cursor out of the box first. */
  const typeThen = async (i: number, words: string, w: string) => {
    const [box, act] = [boxes()[i]!.props, button(w)];
    assert.ok(act, w);
    box.onFocus();
    box.onChangeText(words);
    box.onBlur();
    act.props.onPress({ stopPropagation() {} });
    await idle();
  };
  const press = async (w: string) => {
    const b = button(w);
    assert.ok(b, w);
    b.props.onPress({ stopPropagation() {} });
    await idle();
  };
  const said = () =>
    cutFile === undefined || JSON.parse(files.get(file)!).steps
      ? JSON.parse(files.get(file)!).steps.filter((s: any) => s.type === 'narrate').map((s: any) => s.text.prose) // prettier-ignore
      : files.get(its)!.split(/\n\n+|\n---\n/).filter(Boolean); // prettier-ignore
  const words = () => shown().map((x) => x.props?.children).filter((c) => typeof c === 'string'); // prettier-ignore
  return { file, its, reload, shown, button, boxes, typeThen, press, said, words };
}
const CUT = 'A.\n\nB.\n\nC.\n---\n';
const STEPS = { ...ON, steps: [page('A.'), page('B.'), page('C.'), ...END] };

// Breaks: an act dropped as its box's words are still being written, or sent on the bytes from before them, which the
// server refuses or, for steps, writes the old words back.
for (const [kind, doc, its] of [
  ['.cut', ON, CUT],
  ['steps', STEPS, undefined],
] as const)
  // prettier-ignore
  test(`an act pressed straight from the box just typed in: ${kind}`, async () => {
    const s = await open(doc, its);
    await s.typeThen(1, 'B2.', 'Add a page');
    assert.deepEqual([s.said(), refused()], [['A.', 'B2.', 'C.', '~'], '']);
    await s.reload();
    await s.press('Page 3');
    await s.typeThen(0, 'A2.', 'Move up');
    assert.deepEqual([s.said(), refused()], [['A2.', 'C.', 'B2.', '~'], '']);
  });

// Breaks: an act pressed twice taken as two, or the second told as a refusal.
test('a double tap acts once', async () => {
  const s = await open(ON, CUT);
  const add = s.button('Add a page')!;
  for (const _ of [1, 2]) add.props.onPress({ stopPropagation() {} });
  await idle();
  assert.deepEqual([s.said(), refused()], [['A.', 'B.', 'C.', '~'], '']);
});

// Breaks: typed words that split their page put the next act on the wrong one: a page below acted on where it stood
// before, a page added between the pieces, or one piece removed for the page the author saw.
test('an act after words that split their page', async () => {
  const s = await open(ON, CUT);
  await s.press('Page 3');
  await s.typeThen(0, 'A.\n\nA too.', 'Move up');
  assert.deepEqual(s.said(), ['A.', 'A too.', 'C.', 'B.']);
  const t = await open(ON, CUT);
  await t.press('Page 1');
  await t.typeThen(0, 'A.\n\nA too.', 'Add a page after');
  assert.deepEqual(t.said(), ['A.', 'A too.', '~', 'B.', 'C.']);
  const u = await open(ON, CUT);
  await u.press('Page 1');
  await u.typeThen(0, 'A.\n\nA too.', 'Remove');
  assert.deepEqual(u.said(), ['A.', 'A too.', 'B.', 'C.']);
  assert.match(refused(), /several pages now/);
});

// Breaks: an act taken while a page's words are unwritten, whose box then shows and writes them on another page; the
// draft of a page another editor moved shown on the page now in its place.
for (const [kind, doc, its] of [
  ['.cut', ON, CUT],
  ['steps', STEPS, undefined],
] as const)
  // prettier-ignore
  test(`words not written yet hold every act: ${kind}`, async () => {
    const s = await open(doc, its);
    const at = its ? s.its : s.file;
    files.set(at, files.get(at)!.replace('C.', 'C elsewhere.')); // so the words typed next are refused
    await s.typeThen(1, 'Mine.', 'Add a page');
    assert.ok(!files.get(at)!.includes('~') && refused(), 'refused, nothing added');
    await s.reload();
    assert.equal(s.boxes()[1]!.props.defaultValue, 'Mine.', 'kept in its box');
    await s.press('Add a page');
    assert.match(refused(), /not saved yet/);
    s.boxes()[1]!.props.onBlur();
    await idle();
    await s.reload();
    await s.press('Add a page');
    assert.deepEqual(s.said(), ['A.', 'Mine.', 'C elsewhere.', '~']);
  });
test("a draft stays with its page's words", async () => {
  const s = await open(ON, CUT);
  s.boxes()[1]!.props.onChangeText('Mine.');
  files.set(s.its, 'B.\n\nA.\n\nC.\n---\n');
  await s.reload();
  assert.deepEqual(s.boxes().map((x) => x.props.defaultValue), ['Mine.', 'A.', 'C.']); // prettier-ignore
});

// Breaks: a page moved, added or removed by its place in a file whose pages another editor changed since.
for (const [kind, doc, its] of [
  ['.cut', ON, CUT],
  ['steps', STEPS, undefined],
] as const)
  // prettier-ignore
  test(`pages changed elsewhere are not acted on by their old places: ${kind}`, async () => {
    const s = await open(doc, its);
    await s.press('Page 1');
    if (its) files.set(s.its, 'New.\n\nA.\n\nB.\n\nC.\n---\n');
    else files.set(s.file, JSON.stringify({ ...STEPS, steps: [page('New.'), ...STEPS.steps] }));
    await s.press('Remove');
    assert.deepEqual(s.said(), ['New.', 'A.', 'B.', 'C.']);
    assert.match(refused(), /changed since/);
  });

// Breaks: a page of the file's own steps moved without its row, so Alt-Down twice brings it back; an added page not focused.
test('a moved page of steps takes the focus with it', async () => {
  const s = await open(STEPS);
  const row = (k: number) => s.shown().find((x) => x.props?.onKeyDown && x.props.ref && x.props.accessibilityRole && nodes(x)[1]?.props.children === `Page ${k}`)!; // prettier-ignore
  const focused = () => [1, 2, 3, 4].filter((k) => {
    let got = false;
    const r = s.button(`Page ${k}`);
    (r?.props.ref ?? r?.ref)?.({ focus: () => (got = true) });
    return got;
  }); // prettier-ignore
  const alt = async (k: number) => {
    row(k).props.onKeyDown({ altKey: true, key: 'ArrowDown', target: { tagName: 'DIV' }, preventDefault() {} }); // prettier-ignore
    await idle();
    await s.reload();
  };
  await alt(1);
  assert.deepEqual([s.said(), focused()], [['B.', 'A.', 'C.'], [2]]);
  await alt(2);
  assert.deepEqual([s.said(), focused()], [['B.', 'C.', 'A.'], [3]]);
  await s.press('Add a page');
  await s.reload();
  assert.deepEqual(focused(), [4]);
});

// Breaks: a `.cut` whose read was cut off taken for none, its sheet offering a first page that replaces it; never asked again.
test('a .cut that could not be read is asked for again', async () => {
  down = `scenes/p${n}.cut`;
  const s = await open(ON, CUT);
  assert.ok(!s.button('Add a page'));
  await idle();
  down = '';
  s.shown();
  await idle();
  assert.equal(s.boxes().length, 3);
});

// Breaks: a cutscene that extends another offered a first page, or Add… offering `steps`, either of which replaces the
// pages it has; one written twice, which the compile refuses, not said, or its way out not taken.
test('nothing on the sheet replaces pages written elsewhere unseen', async () => {
  const child = await open({ extends: 'x', on: ON.on });
  assert.ok(!child.button('Add a page'));
  const s = await open(ON, CUT);
  const adds = s.shown().filter((x) => x.props?.accessibilityRole === 'button' && nodes(x)[1]?.props.children === 'Add…'); // prettier-ignore
  assert.ok(adds.length);
  for (const a of adds) a.props.onPress({ stopPropagation() {} });
  const keys = s.shown().map((x) => String(x.key));
  assert.ok(keys.some((k) => k.startsWith('add abstract')) && !keys.some((k) => /^add (steps|on|control) /.test(k))); // prettier-ignore
  const both = await open(STEPS, 'Theirs.\n---\n');
  assert.ok(both.words().some((w) => /written twice/.test(String(w))));
  await both.press("Keep the .cut file's");
  assert.deepEqual(
    [JSON.parse(files.get(both.file)!).steps, both.said()],
    [undefined, ['Theirs.']],
  );
});

// size: allow 587, one small author server serves every case
// A cutscene's pages while they are being written (author/build/cutpages.tsx): an act pressed straight from the
// box just typed in, a refused draft, a file that changed or could not be read. The author server is a small one that
// keeps files, answers each write by their bytes' hash, and refuses a stale one.
// mutate-covers: author/build/cutpages.tsx
// mutate-covers: author/build/cutdrafts.tsx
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
const { cursor, drafts, hiding, opened } = await import('./build/formwrite.ts');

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
  else if (op.reword)
    all.splice(
      i,
      1,
      ...(op.reword.words || '~').split('\n\n').map((w: string) => w.replace(/^ +/gm, '')),
    );
  else if (op.move) all.splice(i + op.by, 0, ...all.splice(i, 1));
  else all.splice(i, 1);
  return `${all.join('\n\n')}\n---\n`;
}
let down = ''; // a file whose read is cut off, and whose write fails
let late: Promise<void> | undefined; // what the answer that a file is stale waits for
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
  if (sent.file === down) return [500, 'disk'];
  if (sent.was !== hash(sent.file)) return (await late, [409, 'stale']);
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
  opened.add(`tray ${file}:["pages"] talk`); // its pencil pressed (cutscene.test.ts)
  const reload = async () => {
    const no = () => {};
    story(api, no, no, no);
    for (let i = 0; i < 6; i++) (sheets.def.body(file), await settle());
  };
  await reload();
  const shown = () => nodes(sheets.def.body(file));
  const button = (w: string) =>
    shown().find((x) => x.props?.accessibilityRole === 'button' && [x.props.accessibilityLabel, nodes(x)[1]?.props.children].includes(w)); // prettier-ignore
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
// Breaks: words that could not be saved hidden as their pages play the old ones, wherever the page's words are kept.
for (const [kind, text] of [
  ['in place', { prose: 'B.' }],
  ['by their key', 'scene.b'],
] as const)
  test(`pages stay open over words not saved: ${kind}`, async () => {
    const s = await open({ ...STEPS, steps: [page('A.'), { type: 'narrate', text }, ...END] });
    files.set('text.json', '{"scene.b":"B."}');
    await s.reload();
    await s.press('Edit the pages');
    assert.equal(s.boxes().length, 0, 'shut while all is saved');
    await s.press('Edit the pages');
    s.boxes()[1]!.props.onChangeText('Mine.');
    await s.press('Edit the pages');
    assert.equal(s.boxes()[1]?.props.defaultValue, 'Mine.');
  });
test('and over a question or an answer not saved', async () => {
  const answer = (id: string) => ({
    choice_id: id,
    label: `scene.${id}`,
    text: `scene.${id}_text`,
  });
  const asks = {
    type: 'choice',
    key: 'k',
    prompt: 'scene.ask',
    choices: [answer('yes'), answer('no')],
  };
  const dream = { on: {}, control: 'presentation_only', steps: [page('A.'), asks, ...END] };
  const s = await open(dream);
  const keys = ['ask', 'yes', 'yes_text', 'no', 'no_text'];
  files.set('text.json', JSON.stringify(Object.fromEntries(keys.map((k) => [`scene.${k}`, k]))));
  await s.reload();
  const all = s.boxes().length;
  for (const k of keys) {
    drafts.set(`text.json:["scene.${k}"]`, 'Mine.');
    await s.press('Edit the pages');
    assert.equal(s.boxes().length, all, k);
    drafts.clear();
  }
  drafts.set('text.json:["scene.other"]', 'Mine.');
  await s.press('Edit the pages');
  assert.equal(s.boxes().length, 0, "another thing's words do not hold them");
});
test("a draft stays with its page's words", async () => {
  const s = await open(ON, CUT);
  s.boxes()[1]!.props.onChangeText('Mine.');
  files.set(s.its, 'B.\n\nA.\n\nC.\n---\n');
  await s.reload();
  assert.deepEqual(s.boxes().map((x) => x.props.defaultValue), ['Mine.', 'A.', 'C.']); // prettier-ignore
});

// Breaks (review of #947): words typed in one page while another saves going to a third, to none, or left behind when
// the saved words are several pages; the cursor not going with them; drawn again, or reloaded as web does on a write.
for (const [how, first, reads, at] of [
  ['one page', 'One.', ['One.', 'Two.', '~'], 1],
  ['two', 'One.\n\nOne and a half.', ['One.', 'One and a half.', 'Two.', '~'], 2],
] as const)
  for (const web of [true, false])
    test(`a new page is typed in while another saves as ${how}${web ? ', reloaded' : ''}`, async () => {
      const s = await open(ON, '~\n\n~\n\n~\n---\n');
      const [one, two] = s.boxes().map((b) => b.props);
      one.onFocus();
      one.onChangeText(first);
      one.onBlur();
      two.onFocus();
      two.onChangeText('Two.');
      await idle();
      if (web) for (const f of hiding) f();
      if (web)
        assert.deepEqual([...drafts.keys()], [`${s.its} page ${at} ~`], 'kept for the reload');
      await s.reload();
      const shown = reads.map((r, i) => (i === at || r !== '~' ? r : ''));
      assert.deepEqual(s.boxes().map((b) => b.props.defaultValue), shown); // prettier-ignore
      assert.ok(s.boxes()[at]!.props.autoFocus && cursor(), 'the cursor too');
      await s.press('Add a page');
      assert.match(refused(), /not saved yet/);
      s.boxes()[at]!.props.onBlur();
      await idle();
      assert.deepEqual(s.said(), reads);
    });

// Breaks: the pages below a split one swapping their words, or a cursor in a page not typed in yet left where it was.
test('all below a page that becomes two go down with it', async () => {
  const s = await open(ON, '~\n\n~\n\n~\n\n~\n---\n');
  const [one, two, three, four] = s.boxes().map((b) => b.props);
  one.onFocus();
  one.onChangeText('One.\n\nMore.');
  one.onBlur();
  two.onChangeText('Two.');
  three.onChangeText('Three.');
  four.onFocus();
  await idle();
  await s.reload();
  assert.deepEqual(s.boxes().map((b) => b.props.defaultValue), ['One.', 'More.', 'Two.', 'Three.', '']); // prettier-ignore
  assert.deepEqual(s.boxes().map((b) => b.props.autoFocus), [false, false, false, false, true]); // prettier-ignore
});

// Breaks (review of #947): more typed in a page as its first words save shown nowhere; pages in the same words mixed up.
test('a page typed in again as it saves keeps the new words', async () => {
  const s = await open(ON, 'A.\n\nA.\n---\n');
  const box = s.boxes()[0]!.props;
  box.onFocus();
  box.onChangeText('B.');
  box.onBlur();
  box.onFocus();
  box.onChangeText('B. More.');
  await idle();
  await s.reload();
  assert.deepEqual(s.boxes().map((b) => b.props.defaultValue), ['B. More.', 'A.']); // prettier-ignore
});

/** `first` typed in page `i` and left, then `more` typed there as it saves. */
async function twice(cut: string, i: number, first: string, more: string) {
  const s = await open(ON, cut);
  const box = s.boxes()[i]!.props;
  box.onFocus();
  box.onChangeText(first);
  box.onBlur();
  box.onFocus();
  box.onChangeText(more);
  await idle();
  await s.reload();
  const lost = s.words().filter((w) => /Not saved|Changed on disk/.test(String(w)));
  return { s, shown: s.boxes().map((b) => b.props.defaultValue), lost };
}
// Breaks (review of #947): more typed in a page saved empty, or with a line set in, taken from its box; or, in one saved as
// two, put over the first of them; or asked about, as if another editor had written the author's own words.
test('more typed as a page saves stays in its box, or is said', async () => {
  const emptied = await twice('A.\n\nB.\n---\n', 0, '', 'New.');
  assert.deepEqual([emptied.shown, emptied.lost], [['New.', 'B.'], []]);
  const inset = await twice('A.\n\nB.\n---\n', 0, 'One\n  two.', 'One\n  two. More.');
  assert.deepEqual([inset.shown, inset.lost], [['One\n  two. More.', 'B.'], []]);
  const split = await twice('A.\n\nB.\n---\n', 0, 'X.\n\nY.', 'X.\n\nY. More.');
  assert.deepEqual(split.shown, ['X.', 'Y.', 'B.']);
  assert.equal(split.lost.length, 1);
});

// Breaks (review of #947): words said to be not saved put back over what the author then wrote in the page now there.
test('words not saved stay out of the page when it is written again', async () => {
  const s = await open(ON, CUT);
  files.set(s.its, 'A.\n\nC.\n---\n');
  await s.typeThen(1, 'B2.', 'Add a page');
  await s.reload();
  const box = s.boxes()[1]!.props;
  box.onFocus();
  box.onChangeText('C2.');
  box.onBlur();
  await idle();
  await s.reload();
  assert.equal(s.boxes()[1]!.props.defaultValue, 'C2.');
  assert.ok(s.words().some((w) => /Not saved: “B2.”/.test(String(w))));
});

// Breaks (review of #947): words typed in a page another editor removed shown nowhere, with acts taken as if all were
// saved; or no way to be rid of them.
test('words whose page is gone are said, and hold every act till discarded', async () => {
  const s = await open(ON, CUT);
  files.set(s.its, 'A.\n\nC.\n---\n');
  await s.typeThen(1, 'B2.', 'Add a page');
  await s.reload();
  assert.equal(s.boxes()[1]!.props.defaultValue, 'C.');
  assert.ok(s.words().some((w) => /Not saved: “B2.”/.test(String(w))));
  await s.press('Add a page');
  assert.deepEqual(s.said(), ['A.', 'C.']);
  await s.press('Discard');
  assert.ok(!s.words().some((w) => /Not saved/.test(String(w))));
  await s.press('Add a page');
  assert.deepEqual(s.said(), ['A.', 'C.', '~']);
});

// Breaks (loka-mgcff.32): what is typed in a page another editor changes meanwhile taken out of its box, written over
// theirs unasked, or put in a page that only stands where its own did.
for (const [pressed, reads] of [
  ['Keep mine', 'B2.'],
  ['Take theirs', 'Bx.'],
] as const)
  test(`a page changed elsewhere while typed in asks: ${pressed}`, async () => {
    const s = await open(ON, CUT);
    const box = s.boxes()[1]!.props;
    box.onFocus();
    box.onChangeText('B2.');
    files.set(s.its, 'A.\n\nBx.\n\nC.\n---\n');
    await s.reload();
    const now = s.boxes()[1]!.props;
    assert.ok(now.defaultValue === 'B2.' && now.autoFocus, 'still typed in');
    now.onBlur();
    await idle();
    assert.deepEqual(s.said(), ['A.', 'Bx.', 'C.'], 'not written unasked');
    await s.press(pressed);
    await s.reload();
    assert.equal(s.boxes()[1]!.props.defaultValue, reads);
    assert.deepEqual([s.said(), s.button(pressed)], [['A.', reads, 'C.'], undefined]);
  });
// Break (loka-mgcff.37): the page is read with another's words before the answer that refuses mine, whose box is gone by then.
test('a page changed elsewhere, and read while its words are sent, asks', async () => {
  const s = await open(ON, CUT);
  const box = s.boxes()[1]!.props;
  box.onFocus();
  box.onChangeText('B2.');
  files.set(s.its, 'A.\n\nBx.\n\nC.\n---\n');
  let answer = () => {};
  late = new Promise((r) => (answer = r));
  box.onBlur();
  await s.reload();
  assert.equal(s.boxes()[1]!.props.defaultValue, 'Bx.', 'theirs is read');
  answer();
  await idle();
  assert.equal(s.boxes()[1]!.props.defaultValue, 'B2.');
  assert.deepEqual(s.said(), ['A.', 'Bx.', 'C.'], 'not written over');
  await s.press('Keep mine');
  assert.deepEqual(s.said(), ['A.', 'B2.', 'C.']);
});
// Break: a page left twice as it saves, the second refused after the first is read: its words are said to be of no page, or asked
// about over the first.
test('a page left again as it saves keeps the words refused in its box', async () => {
  const s = await open(ON, CUT);
  const box = s.boxes()[1]!.props;
  for (const words of ['B2.', 'B3.']) {
    box.onFocus();
    box.onChangeText(words);
    box.onBlur();
  }
  let answer = () => {};
  late = new Promise((r) => (answer = r));
  await s.reload(); // the first is read, the second not answered yet
  assert.deepEqual(s.said(), ['A.', 'B2.', 'C.']);
  answer();
  await idle();
  assert.equal(s.boxes()[1]!.props.defaultValue, 'B3.');
  assert.ok(!s.words().some((w) => /page changed meanwhile|Changed on disk/.test(String(w))));
});
// Breaks: words typed after the page showed another editor's are asked about, as if typed over the older ones.
test('a page changed elsewhere before anything is typed in it is written', async () => {
  const s = await open(ON, CUT);
  s.boxes()[1]!.props.onFocus();
  files.set(s.its, 'A.\n\nBx.\n\nC.\n---\n');
  await s.reload();
  const now = s.boxes()[1]!.props;
  now.onChangeText('Bx. More.');
  now.onBlur();
  await idle();
  assert.deepEqual(s.said(), ['A.', 'Bx. More.', 'C.']);
});
test('a page of another place is not asked about', async () => {
  const s = await open(ON, CUT);
  s.boxes()[1]!.props.onChangeText('B2.');
  files.set(s.its, 'New.\n\nA.\n\nC.\n---\n');
  await s.reload();
  assert.equal(s.boxes()[1]!.props.defaultValue, 'A.');
  assert.ok(s.words().some((w) => /Not saved: “B2.”/.test(String(w))));
});

// Breaks (loka-mgcff.32): words a refused write left in their box said only above the sheet, with no way there to save them.
test('words that could not be saved are said by their box', async () => {
  const s = await open(ON, CUT);
  down = s.its;
  const box = s.boxes()[1]!.props;
  box.onFocus();
  box.onChangeText('B2. ');
  assert.ok(!s.words().includes('Not saved.'), 'not while it is typed in');
  box.onBlur();
  await idle();
  assert.ok(s.words().includes('Not saved.'));
  assert.deepEqual([...drafts.values()], ['B2.'], 'as it was sent');
  down = '';
  await s.press('Save');
  await s.reload();
  assert.deepEqual([s.said()[1], s.words().includes('Not saved.')], ['B2.', false]);
  // a page emptied is as much typed as any
  down = s.its;
  const emptied = s.boxes()[1]!.props;
  emptied.onFocus();
  emptied.onChangeText('');
  emptied.onBlur();
  await idle();
  assert.ok(s.words().includes('Not saved.'), 'emptied');
  down = '';
  await s.press('Discard');
  assert.deepEqual([s.said()[1], s.boxes()[1]!.props.defaultValue], ['B2.', 'B2.']);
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
// Breaks (review of #947): as many pages as before, but others: Remove takes the one now in the place.
test('pages of steps changed elsewhere for as many are not acted on', async () => {
  const s = await open(STEPS);
  await s.press('Page 1');
  files.set(s.file, JSON.stringify({ ...STEPS, steps: [page('New.'), page('A.'), page('B.'), ...END] })); // prettier-ignore
  await s.press('Remove');
  assert.deepEqual(s.said(), ['New.', 'A.', 'B.']);
  assert.match(refused(), /changed since/);
});

// Breaks: a page of the file's own steps moved without its row, so Alt-Down twice brings it back; the cursor not in an added page's box.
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
  assert.deepEqual(s.boxes().map((b) => b.props.autoFocus), [false, false, false, true]); // prettier-ignore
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
  await s.press('Everything else');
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

// Breaks: words typed and not saved shut away with their boxes, or a sheet closed on a later page opening again there.
test('its pencil shuts no words that are not saved; a closed sheet starts again', async () => {
  const s = await open(ON, CUT);
  await s.press('Edit the pages');
  assert.equal(s.boxes().length, 0);
  await s.press('Continue');
  assert.ok(s.words().includes('B.') && !s.words().includes('A.'));
  const stage = s.shown().find((x) => x.key === 'stage')!;
  (stage.props.ref ?? stage.ref)(null);
  assert.ok(s.words().includes('A.'));
  await s.press('Page 3');
  files.set(s.its, 'A.\n---\n'); // two pages are gone meanwhile
  await s.reload();
  assert.ok(s.words().includes('A.') && s.words().includes('Play again'));
  files.set(s.its, CUT);
  await s.reload();
  await s.press('Edit the pages');
  const box = s.boxes()[1]!.props;
  (box.onFocus(), box.onChangeText('B, not saved.'));
  await s.press('Edit the pages');
  assert.equal(s.boxes().length, 3, 'they stay in their box');
});

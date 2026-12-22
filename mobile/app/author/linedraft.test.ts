// What is typed in a Book line outlives its field (docs/system/book-ui.md#author-mode, Edit in place;
// linedraft.ts). The page here loads as after a reload: sessionStorage already holds a line's words.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { BUILD } from './build/build.ts';
import { bind, tagged } from './prose_rules.ts';

const LOFT = 'room.loft.description';
const HALL = 'room.hall.description';
const FORM = 'loka-build-form';
const stored = new Map([
  [FORM, JSON.stringify({ drafts: [[`line:${LOFT}`, '["A low loft.","A high loft."]']] })],
]);
const hides: (() => void)[] = [];
const edits: any[] = [];
let answers: ([number, unknown] | Promise<[number, unknown]>)[] = []; // the next /line and /edit answers, in order
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => (k === BUILD ? '{"on":true}' : null), setItem() {} },
  sessionStorage: {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
  },
  addEventListener: (type: string, f: () => void) => type === 'pagehide' && hides.push(f),
});
const build = await import('./build/Build.tsx');
const { line, shut } = await import('./build/field.tsx');
const { strip } = await import('./build/source.ts');
const seen = new Map<string, string>();
const said = new Map([
  [LOFT, 'A low loft.'],
  [HALL, 'A wide hall.'],
]);
const api = async (path: string, body?: object): Promise<[number, any]> => {
  if (path === '/story') return [200, { map: [] }];
  if (path === '/todo') return [200, []];
  if (path === '/hold') return [200, null];
  if (path === '/edit') edits.push(body);
  return answers.shift()!;
};
build.install({ seen, said, redraw() {}, api } as never);

const tick = () => new Promise((r) => setTimeout(r));
const at = (words: string) => ({ file: 'world/loft.md', line: 4, was: words, words });
const drawn = (key: string) => {
  const shown = tagged(key, said.get(key)!);
  bind(seen, shown, key);
  return line({ children: shown } as never) as any;
};
const field = (key = LOFT) =>
  nodes(drawn(key).children).find((n: any) => n.type === 'TextInput')?.props;
/** Taps `key`'s line, which the file holds as `disk`; its open field. */
async function tap(key = LOFT, disk = said.get(key)!) {
  answers = [[200, at(disk)]];
  drawn(key).onPress();
  await tick();
  return field(key);
}
const press = (label: string) =>
  nodes(drawn(LOFT).children)
    .find((n: any) => n.props?.accessibilityRole === 'button' && n.props.children === label)
    .props.onPress();
const NOTE = `${LOFT}: not saved. Open the line for your words.`;
let shown = false;
let discard: () => void; // its press, while the strip names a line
/** Draws the strip: `noted` is what it drew last, so words changed with no redraw stay on it. */
const draws = () => {
  const on = nodes(build.Strip({ children: 'book' }));
  shown = on.some((n: any) => n.props?.children === NOTE);
  discard = on.find((n: any) => n.key === 'Discard')?.props.onPress;
  strip.redraw = draws;
};
draws();
const noted = () => shown;
/** The Book lines' words a reload would bring back now. */
const kept = () => {
  hides.forEach((f) => f());
  return JSON.parse(stored.get(FORM)!).drafts;
};
/** Types in the loft's field and leaves it for the hall's, its save refused. */
async function leave(typed: string) {
  const input = await tap();
  input.onChangeText(typed);
  answers = [[500, 'no such file']];
  input.onBlur();
  await tick();
  await tap(HALL);
  assert.equal(field(), undefined, 'the tap on another line was refused');
}

// Breaks: a reload dropping the typed words, or bringing them back with nothing said; the pagehide
// store missing words typed since.
test('typed words outlive a reload, and the strip names their line', async () => {
  assert.ok(noted(), 'nothing says the line was not saved');
  const input = await tap();
  assert.equal(input.defaultValue, 'A high loft.');
  assert.ok(!noted(), 'the strip names the line whose field shows the words');
  input.onChangeText('A bare loft.');
  assert.deepEqual(kept(), [[`line:${LOFT}`, '["A low loft.","A bare loft."]']]);
  input.onKeyPress({ nativeEvent: { key: 'Escape' } });
});

// Breaks: a refused save's words lost at the tap on another line, or lost with nothing said.
test('a refused save, then a tap on another line: the words come back', async () => {
  await leave('A bare loft.');
  assert.ok(noted(), 'nothing says the line was not saved');
  const input = await tap();
  assert.equal(input.defaultValue, 'A bare loft.');
  input.onKeyPress({ nativeEvent: { key: 'Escape' } });
});

// Breaks: a refusal that comes after its field closed saying nothing (Build turned off meanwhile).
test('a save refused after its field closed is named in the strip; one that went through is not', async () => {
  for (const [status, says] of [
    [500, true],
    [200, false],
  ] as const) {
    const input = await tap();
    input.onChangeText('A bare loft.');
    let answer = (_: [number, unknown]) => {};
    answers = [new Promise((r) => (answer = r))];
    input.onSubmitEditing();
    shut();
    answer([status, { id: 1 }]);
    await tick();
    draws(); // as Build.tsx `wrote` does
    assert.equal(noted(), says, `${status}`);
  }
  assert.deepEqual(kept(), []);
});

// Breaks: words typed over a line that changed on disk since written over it with no question, also
// after they were left again with the question open.
test('kept words over a line changed since ask Keep mine or Take theirs', async () => {
  await leave('A bare loft.');
  const again = await tap(LOFT, 'A cold loft.');
  again.onChangeText('A bare, dry loft.');
  await tap(HALL);
  assert.equal((await tap(LOFT, 'A cold loft.')).defaultValue, 'A bare, dry loft.');
  assert.match(JSON.stringify(drawn(LOFT)), /Changed on disk since you opened it\. A cold loft\./);
  edits.length = 0;
  answers = [[200, { id: 2 }]];
  press('Keep mine');
  await tick();
  assert.deepEqual(edits, [{ ...at('A cold loft.'), words: 'A bare, dry loft.', key: LOFT }]);
});

// Breaks: a line saved or cancelled still named unsaved, its old words back in the field at the next tap;
// a save whose answer a reload cut off asking about its own words.
test('a saved or cancelled line keeps no words', async (t) => {
  const ends: Record<string, (input: any) => void> = {
    saved: (input) => ((answers = [[200, { id: 3 }]]), input.onSubmitEditing()),
    Esc: (input) => input.onKeyPress({ nativeEvent: { key: 'Escape' } }),
    Cancel: () => press('Cancel'),
    'typed back': (input) => (input.onChangeText('A low loft.'), shut()),
    'Take theirs': (input) => {
      answers = [
        [409, null],
        [200, at('A cold loft.')],
      ];
      input.onSubmitEditing();
    },
  };
  Object.assign(globalThis, { matchMedia: () => ({ matches: true }) }); // a phone: it shows Cancel
  t.after(() => delete (globalThis as { matchMedia?: unknown }).matchMedia);
  await leave('A bare loft.');
  discard(); // Breaks: a line renamed or removed since named on the strip for good
  assert.ok(!noted(), 'Discard left the note');
  assert.deepEqual(kept(), [], 'Discard');
  for (const [how, end] of Object.entries(ends)) {
    const input = await tap();
    input.onChangeText('A bare loft.');
    assert.equal(kept().length, 1);
    end(input);
    await tick();
    if (how === 'Take theirs') press(how);
    assert.deepEqual(kept(), [], how);
  }
  await leave('A bare loft.');
  await tap(LOFT, 'A bare loft.');
  assert.deepEqual(kept(), [], 'saved, no answer');
});

// One press that leaves a box and opens another (build/press.ts), as the browser sends it: the focus goes as the mouse goes
// down, and the click comes once it is up.
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { bind } from './prose_rules.ts';

const heard: Record<string, (e: object) => void> = {};
Object.assign(globalThis, {
  addEventListener(type: string, run: (e: object) => void) {
    const before = heard[type];
    heard[type] = (e) => (before?.(e), run(e)); // every listener hears it
  },
});
const { attach, line, shut } = await import('./build/field.tsx');
const { discardField, elsewhere, still, typeIn } = await import('./build/formwrite.ts');
const { known } = await import('./build/known.ts');
const { hold, oncePaused } = await import('./build/hold.ts');
const tick = () => new Promise((r) => setTimeout(r));

const [HALL, YARD] = ['room.hall.description', 'room.yard.description'];
const said = new Map([
  [HALL, 'A hall.'],
  [YARD, 'A yard.'],
]);
const seen = new Map<string, string>();
for (const [key, words] of said) bind(seen, words, key);
let sent: any[] = [];
let answer: [number, unknown] = [200, { id: 1 }];
attach({
  ...{ on: () => true, seen, said, redraw() {}, focus() {}, commit() {}, wrote() {} },
  api: (async (path: string, body?: any) => {
    if (body) return (sent.push(body), answer);
    const words = new URLSearchParams(path.split('?')[1]).get('words')!;
    return [200, { file: 'text.json', line: 1, was: words, words }];
  }) as never,
});
const drawn = (key: string) => nodes({ type: 'Text', props: line({ children: said.get(key) }) });
const box = (key: string) => drawn(key).find((n) => n.type === 'TextInput');
const opens = (key: string) =>
  drawn(key).find((n) => n.props?.accessibilityLabel?.endsWith(', edit')).props.onPress;
/** A press on `key`'s line with the box of `from` open. */
async function press(from: string, key: string) {
  const run = opens(key);
  heard.mousedown!({});
  heard.blur!({ target: {} }); // the box's own, on its way to the window
  box(from).props.onBlur();
  await tick();
  assert.ok(box(from), 'it stays as it is while the press is down, or what is under it moves');
  heard.mouseup!({});
  run();
  await tick();
  await tick();
}

// Breaks: the box shutting, and the page moving, before the press that left it has come up, so that press is lost; the press
// refused while the words are still being saved; the words it left not saved; or a refusal of them hidden by the next box.
test('one press leaves a box and opens the next', async () => {
  opens(HALL)();
  await tick();
  await press(HALL, YARD);
  assert.deepEqual([!!box(HALL), !!box(YARD), sent], [false, true, []], 'nothing typed');
  box(YARD).props.onChangeText('A wet yard.');
  await press(YARD, HALL);
  assert.deepEqual([!!box(HALL), sent.map((s) => s.words)], [true, ['A wet yard.']]);
  answer = [400, 'No.'];
  box(HALL).props.onChangeText('A cold hall.');
  await press(HALL, YARD);
  assert.deepEqual([!!box(HALL), !!box(YARD)], [true, false], 'refused, it says why');
  await press(HALL, YARD);
  assert.ok(box(YARD), 'a second press goes on');
});
// Breaks: what was typed lost where the press opens a page or a list, which shuts the box before it has saved.
test('a press that shuts the box saves it first', async () => {
  answer = [200, { id: 1 }];
  sent = [];
  box(YARD).props.onChangeText('A dry yard.');
  heard.mousedown!({});
  box(YARD).props.onBlur();
  heard.mouseup!({});
  shut();
  await tick();
  assert.deepEqual([!!box(YARD), sent.map((s) => s.words)], [false, ['A dry yard.']]);
});
// Breaks: a box made anew as the cursor goes to it, which the browser then loses; or one the cursor did not go to left with
// words the file no longer has; or words typed in one held back written over the file's new ones unasked.
test('a box whose words changed is made anew once the cursor is where it went', async (t) => {
  const redraw = t.mock.method(known, 'redraw', () => {});
  const NAME = 'npcs/nell.json:["name"]';
  still(NAME, 'Nell');
  heard.blur!({});
  assert.match(still(NAME, 'Nan'), / Nell$/);
  typeIn(NAME, NAME, 'Nelly');
  assert.ok(elsewhere(NAME, 'Nan'), 'it still has the old words');
  discardField(NAME);
  assert.equal(redraw.mock.callCount(), 0);
  await tick();
  assert.equal(redraw.mock.callCount(), 1);
  assert.match(still(NAME, 'Nan'), / Nan$/);
  typeIn(NAME, NAME, 'Nana');
  assert.ok(!elsewhere(NAME, 'Nan'));
});
// Breaks: a box waiting for good on a press whose coming up a menu of the system's took.
test('a press that opens a menu holds no box', async () => {
  for (const menu of [
    () => heard.mousedown!({ button: 2 }),
    () => (heard.mousedown!({ button: 0 }), heard.contextmenu!({})),
  ]) {
    opens(YARD)();
    await tick();
    menu();
    box(YARD).props.onBlur();
    assert.equal(box(YARD), undefined, 'with no press down a box shuts at once');
    await tick();
  }
});

// Breaks: a reload between two presses made close together, or under one still down, which loses the press; one that never
// comes while the author works on, or that scrolling puts off;
// one that waited already going under a box typed in since; or a page kept busy, by the compile itself say, taking the time
// for a pause, though a press waits to be heard; or a page out of sight reloading only as the author comes back to press.
test('a reload waits for a pause, five seconds at most', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() + 60_000 });
  let loads = 0;
  const reload = () => oncePaused(() => loads++);
  const press = () => (heard.mousedown!({ button: 0 }), heard.mouseup!({}));
  // in steps, as a tick is one jump of the clock: a page too busy to run a timer
  const after = (ms: number) => {
    for (; ms > 0; ms -= 50) mock.timers.tick(50);
    return loads;
  };
  try {
    reload();
    assert.equal(after(50), 1, 'nothing done lately: at once');
    Object.assign(globalThis, { document: { hidden: true } });
    reload();
    assert.equal(loads, 2, 'out of sight, where timers run late: before the author is back');
    Reflect.deleteProperty(globalThis, 'document');
    loads = 1;
    reload();
    mock.timers.tick(2000);
    press();
    assert.equal(after(900), 1, 'a press the page was too busy to hear');
    assert.equal(after(200), 2);
    loads = 1;
    press();
    reload();
    assert.equal(after(900), 1);
    press();
    assert.equal(after(900), 1, 'a second press puts it off');
    heard.keydown!({ key: 'PageDown' });
    assert.equal(after(150), 2, 'scrolling does not');
    heard.mousedown!({ button: 0 });
    reload();
    assert.equal(after(6000), 2, 'never under a press');
    heard.mouseup!({});
    assert.equal(after(100), 3);
    heard.keydown!({ key: 'a' });
    reload();
    for (let i = 0; i < 49; i++) (heard.keydown!({ key: 'a' }), mock.timers.tick(100));
    assert.equal(loads, 3, 'someone who types on');
    heard.keydown!({ key: 'a' });
    assert.equal(after(150), 4, 'still gets it');
    heard.keydown!({ key: 'a' });
    reload();
    hold.focus();
    assert.equal(after(9000), 4, 'a box typed in since keeps it out');
    press(); // which leaves the box
    hold.commit();
    assert.equal(after(900), 4, 'and the next press is not lost to it either');
    assert.equal(after(200), 5);
    hold.focus();
    assert.equal(after(1200), 5, 'a box typed in before the new page answers keeps the old one');
    hold.commit();
    assert.equal(after(1200), 6, 'and the reload comes once that is left');
  } finally {
    mock.timers.reset();
  }
});

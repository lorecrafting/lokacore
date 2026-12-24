// Build's many-line `.cut` page (loka-hcnlh.51): each line is its own press that opens and saves
// that one line, under the page's own key. The server's /line anchoring: kernel/ts/play/prose.ts;
// the page shown at once: kernel/ts/test/told.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { bind } from './prose_rules.ts';

const { attach, go, heard, line, opens, shut, walkable } = await import('./build/field.tsx');
const PAGE = 'scene.dawn.steps.0.text';
const ROOM = 'room.loft.description';
const LINES = ['Mist rises.', 'A bell rings.', 'The road waits.'];
const WORDS = LINES.join('\n');
const seen = new Map<string, string>();
const said = new Map<string, string>();
const asked: [string, any][] = [];
const wrote: object[] = [];
let answers: [number, unknown][] = [];
let building = true;
const tick = () => new Promise((r) => setTimeout(r));
const enc = encodeURIComponent;
attach({
  on: () => building,
  seen,
  said,
  redraw() {},
  focus() {},
  commit() {},
  wrote: (w: object) => wrote.push(w),
  api: async (path: string, body?: object) => (asked.push([path, body]), answers.shift()!),
} as any);
said.set(PAGE, WORDS);
bind(seen, WORDS, PAGE); // the page drawn whole as one Text (ScenePage), as panel.tsx binds it
const drawn = (words = WORDS) => nodes(line({ children: words } as any).children);
const presses = (n: any[]) => n.filter((x) => x.props?.accessibilityLabel?.endsWith(', edit'));
const at = (i: number) => ({ file: 'story/dawn.cut', line: 4 + i, was: LINES[i], words: LINES[i] });

/** A page's lines and their breaks, in what `line` draws. */
const linesOf = (p: any): any[] => p.children.find(Array.isArray);
// Breaks: only line 0 opening (the bug); a line's /line asked with the whole page (no source line
// matches it) or a per-line key; the save telling the Book only its one line (the page collapses
// until the compile), or its Undo chip putting back one line over the page; the other lines lost
// while one is open.
test('each line of a 3-line page opens and saves its own line', async () => {
  const kids = linesOf(line({ children: WORDS } as any)); // the lines, their breaks
  assert.equal(
    kids.map((k) => (typeof k === 'string' ? k : k ? k.props.children : '')).join(''),
    WORDS,
  );
  for (const i of [0, 1, 2]) {
    answers = [[200, at(i)]];
    presses(drawn())[i].props.onPress();
    await tick();
    assert.deepEqual(asked.at(-1), [`/line?key=${enc(PAGE)}&words=${enc(LINES[i])}`, undefined]);
    const open = drawn();
    const [input, ...more] = open.filter((n) => n.type === 'TextInput');
    assert.equal(more.length, 0, 'one field, in line i only');
    assert.equal(input.props.defaultValue, LINES[i]);
    const others = LINES.filter((_, n) => n !== i).map((l) => `${l}, edit`);
    assert.deepEqual(
      presses(open).map((n) => n.props.accessibilityLabel),
      others,
    );
    input.props.onChangeText('New.');
    answers = [[200, { id: i }]];
    input.props.onSubmitEditing();
    await tick();
    const shown = LINES.map((l, n) => (n === i ? 'New.' : l)).join('\n');
    assert.deepEqual(asked.at(-1), ['/edit', { ...at(i), words: 'New.', key: PAGE, shown }]);
    assert.deepEqual(wrote.at(-1), { id: i, key: PAGE, words: WORDS, file: 'story/dawn.cut' });
  }
  asked.length = 0;
});

// Breaks: a per-line key the unconfirmed mark (keyed by the page) misses; a Checks row's go()
// that no longer finds the page key on this page, or asks /line for the whole page.
test("the page's unconfirmed mark is on every line; a Checks row opens its first line", async () => {
  heard([PAGE]);
  const marks = presses(drawn()).map((n) => n.props.accessibilityLabel);
  assert.deepEqual(
    marks,
    LINES.map((l) => `${l}, unconfirmed, edit`),
  );
  heard([]);
  answers = [[200, at(0)]];
  assert.equal(go(PAGE), true, 'the page is not found on its own page');
  await tick();
  assert.deepEqual(asked.at(-1), [`/line?key=${enc(PAGE)}&words=${enc(LINES[0])}`, undefined]);
  shut();
  asked.length = 0;
});

// Breaks: opens(words, i) outside Build ignoring its line i (page.ts `lineAt` finds i:
// author/page.test.ts), so its save rewrites the page's first line.
test('outside Build a double-click opens the line it picked', async () => {
  building = false;
  answers = [[200, at(2)]];
  assert.equal(opens(WORDS, 2), true);
  await tick();
  assert.deepEqual(asked.at(-1), [`/line?key=${enc(PAGE)}&words=${enc(LINES[2])}`, undefined]);
  shut();
  building = true;
  asked.length = 0;
});

// Breaks: the walk keys (page.ts) landing on the page's outer Text, which takes no press, so `}`
// stops there and Enter opens nothing; an opened line not keeping its own drawn height (19.4); a
// one-line page drawn as rows, not as the press it is.
test("the walk lands on each line's press, which Enter opens; a one-line page is one press", async () => {
  const own = line({ children: WORDS } as any);
  const kids = linesOf(own).filter((k: any) => k?.props);
  const refs = [own.ref, ...kids.map((k: any) => k.props.ref ?? k.ref)];
  const props = new Map([own, ...kids.map((k: any) => k.props)].map((p, i) => [{ i }, p]));
  for (const n of props.keys())
    refs[n.i]({
      ...n,
      compareDocumentPosition: (o: any) => (o.i > n.i ? 4 : 2),
      getBoundingClientRect: () => ({ height: 20 * (n.i + 1) }), // the page 20, line i 20 * (i + 2)
    });
  const walked = walkable(false).map((n: any) => props.get([...props.keys()][n.i]));
  assert.equal(walked.length, LINES.length, 'each line walked, the page not');
  for (const [i, p] of walked.entries()) {
    assert.equal(p.accessibilityRole, 'button', 'a walked line takes focus (RN-web: a button)');
    answers = [[200, at(i)]];
    const t = {};
    p.onKeyDown({ key: 'Enter', target: t, currentTarget: t, preventDefault() {} });
    await tick();
    assert.deepEqual(asked.at(-1), [`/line?key=${enc(PAGE)}&words=${enc(LINES[i])}`, undefined]);
    const input = drawn().find((n) => n.type === 'TextInput');
    assert.equal(input.props.style.at(-1).height, 20 * (i + 2), "line i's drawn height, kept");
    shut();
  }
  refs.forEach((r) => r(null));
  const ONE = 'scene.dawn.steps.1.text';
  said.set(ONE, 'Rain.');
  bind(seen, 'Rain.', ONE);
  assert.equal(line({ children: 'Rain.' } as any).accessibilityLabel, 'Rain., edit');
  asked.length = 0;
});

// Breaks: a key that is no `.cut` page split into lines (a room's many-line words), so a press
// asks /line for one line of it and saves that line over the whole.
test("a room's many-line words stay one press that opens them whole", async () => {
  const words = 'Dust.\nCold ash.';
  said.set(ROOM, words);
  bind(seen, words, ROOM);
  answers = [[200, { file: 'world/loft.md', line: 4, was: words, words }]];
  const own = line({ children: words } as any);
  assert.equal(own.accessibilityLabel, `${words}, edit`);
  own.onPress!({} as any);
  await tick();
  assert.deepEqual(asked.at(-1), [`/line?key=${enc(ROOM)}&words=${enc(words)}`, undefined]);
  shut();
  asked.length = 0;
});

// Breaks: a room line whose words match a page line resolving to the page (a per-line key in
// the words map), so its /line and /edit carry the page key and write into the `.cut` file.
test('a room line with the same words as a page line edits the room, never the page', async () => {
  said.set(ROOM, LINES[1]);
  bind(seen, LINES[1], ROOM);
  drawn(); // the page drawn after it binds nothing of its lines
  const room = { file: 'world/loft.md', line: 4, was: LINES[1], words: LINES[1] };
  answers = [[200, room]];
  const own = line({ children: LINES[1] } as any); // drawn whole: the line itself is the press
  assert.equal(own.accessibilityLabel, `${LINES[1]}, edit`);
  own.onPress!({} as any);
  await tick();
  assert.deepEqual(asked.at(-1), [`/line?key=${enc(ROOM)}&words=${enc(LINES[1])}`, undefined]);
  const input = drawn(LINES[1]).find((n) => n.type === 'TextInput');
  input.props.onChangeText('A gong.');
  answers = [[200, { id: 9 }]];
  input.props.onSubmitEditing();
  await tick();
  assert.deepEqual(asked.at(-1), ['/edit', { ...room, words: 'A gong.', key: ROOM }]);
});

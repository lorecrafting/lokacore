// Where the focus goes in a tray (author/build/focus.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins

// Breaks (review of #976): the cursor put in a tray that no press on its line opened, as one a reload draws open again;
// or taken out of the box of it that has it, as the one a walk from Checks opened; or an empty side of a room opened with
// its room-name field not the focused one, so Enter there does nothing (the last look).
test('a tray takes the cursor only from its own line', async () => {
  const { enterTray } = await import('./build/focus.ts');
  const was = globalThis.document;
  let taken = 0;
  const [pencil, elsewhere, inside] = [{}, {}, {}];
  const box = { focus: () => void taken++ };
  const line = { contains: (n: unknown) => n !== elsewhere };
  const tray = {
    contains: (n: unknown) => n === inside,
    closest: () => line,
    querySelector: () => box,
  };
  const from = (activeElement: unknown) => {
    Object.assign(globalThis, { document: { activeElement } });
    enterTray(tray);
    return taken;
  };
  assert.deepEqual([from(elsewhere), from(inside), from(pencil)], [0, 0, 1]);
  // under a side of the ways out, in no line
  Object.assign(tray, { closest: () => null, parentElement: line });
  assert.deepEqual([from(elsewhere), from(pencil)], [1, 2]);
  Object.assign(globalThis, { document: was });
});

// Breaks (review of #983): Enter or Escape in the card of a row leaving the focus on the page, as it has no pencil;
// Escape shutting nothing there, or the whole card while a picker stands open in it.
test('a key in the card of a row gives the focus back to the value that opened it', async () => {
  const { CARD_ROW } = await import('./build/focus.ts');
  const { leaves } = await import('./build/page.ts');
  const { opened } = await import('./build/formwrite.ts');
  const was = [globalThis.document, globalThis.HTMLElement];
  let did: string[] = [];
  const doc = { activeElement: undefined as unknown };
  class Box {
    dataset = { box: 'x' } as Record<string, string>;
    tagName = 'INPUT';
    closest = () => row;
    getAttribute = () => null;
    blur = () => void (did.push('written'), (doc.activeElement = undefined));
  }
  const value = {
    isConnected: true,
    focus: () => void did.push('focus'),
    click: () => void did.push('shut'),
  };
  let open = [value];
  const row = {
    dataset: { testid: CARD_ROW },
    querySelector: (s: string) => (s.includes('aria-expanded') ? (open[0] ?? null) : null),
    querySelectorAll: () => open,
  };
  Object.assign(globalThis, { document: doc, HTMLElement: Box });
  const press = async (key: string) => {
    did = [];
    const at = new Box();
    doc.activeElement = at;
    leaves({ key, target: at, stopPropagation: () => void did.push('kept') } as never);
    if (key === 'Enter') doc.activeElement = undefined; // react-native-web's own blur
    await new Promise((r) => setTimeout(r, 10));
    return did;
  };
  assert.deepEqual(await press('Enter'), ['focus']);
  assert.deepEqual(await press('Escape'), ['kept', 'written', 'shut', 'focus']);
  opened.add('say x');
  open = [value, { ...value }];
  assert.deepEqual(await press('Escape'), ['kept', 'written', 'focus']);
  assert.ok(!opened.has('say x'), 'the picker is shut');
  open = [];
  assert.deepEqual(await press('Escape'), [], 'nothing open: the key goes on');
  Object.assign(globalThis, { document: was[0], HTMLElement: was[1] });
});

// Breaks (last look, 32): an open text box with the browser's ring round it again, as its look is not on the page; or that
// look left on the page after the hooks stop, so over a game that Build is not on.
test('the look of a box with the cursor is on the page while its hooks run', async () => {
  const { start } = await import('./build/page.ts');
  const was = globalThis.document;
  const looks: { textContent?: string }[] = [];
  const page = {
    body: {},
    head: { append: (e: object) => void looks.push(e) },
    createElement: () => {
      const e = { remove: () => void looks.splice(looks.indexOf(e), 1) };
      return e;
    },
    documentElement: { style: { setProperty() {} } },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
  };
  const node = { getComputedStyle: () => ({ backgroundColor: 'rgb(235, 230, 215)' }) };
  Object.assign(globalThis, { document: page, cancelAnimationFrame() {}, ...node });
  const stop = start();
  assert.match(looks[0]?.textContent ?? '', /input:focus/);
  stop();
  assert.deepEqual(looks, []);
  Object.assign(globalThis, { document: was });
});

// Where the focus goes in a tray (author/build/focus.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

// Breaks (review of #976): the cursor put in a tray that no press on its line opened, as one a reload draws open again.
test('a tray takes the cursor only from its own line', async () => {
  const { enterTray } = await import('./build/focus.ts');
  const was = globalThis.document;
  let taken = 0;
  const [pencil, elsewhere] = [{}, {}];
  const box = { focus: () => void taken++ };
  const line = { contains: (n: unknown) => n === pencil };
  const tray = { closest: () => line, querySelector: () => box };
  const from = (activeElement: unknown) => {
    Object.assign(globalThis, { document: { activeElement } });
    enterTray(tray);
    return taken;
  };
  assert.deepEqual([from(elsewhere), from(pencil)], [0, 1]);
  Object.assign(globalThis, { document: was });
});

// npm run test:build, fifth file: what is typed straight after a press that opens a page with a box to write in
// (docs/system/book-ui.md "Author mode"; loka-mgcff.29). Real keys, with no wait for the page between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { book, cart, LONG, search, undo, until } from './builder.ts'; // prettier-ignore

const read = (f: string) => {
  try {
    return readFileSync(join(cart, f), 'utf8');
  } catch {
    return undefined; // an Undo took it since it was listed
  }
};
/** Every source file of the world, with its words. */
const world = () =>
  JSON.stringify(
    readdirSync(cart, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.\w+$/.test(f) && !f.startsWith('checkpoints'))
      .map((f) => [f, read(f)]),
  );
const active = (p: Page) =>
  p.evaluate(() => {
    const e = document.activeElement as HTMLTextAreaElement;
    return [e.dataset.box ? e.ariaLabel : `not a page's box: ${e.tagName}`, e.value];
  });
const holds = async (p: Page, label: string, words: string, why: string) => {
  await p
    .waitForFunction(
      ([l, w]) => {
        const e = document.activeElement as HTMLTextAreaElement;
        return !!e.dataset.box && e.ariaLabel === l && e.value === w;
      },
      [label, words],
      { timeout: 15_000 },
    )
    .catch(() => {});
  assert.deepEqual(await active(p), [label, words], why);
};
/** Presses `name` under the page's Add. */
const add = async (p: Page, name: RegExp) => {
  await p.getByRole('button', { name: 'Add', exact: true }).first().click();
  await p.getByRole('button', { name }).last().click();
};
/** The new way's pane on a side of a room with no exit there. */
const side = async (p: Page) => {
  await search(p, 'farm kitchen', /room/i);
  await p.getByRole('button', { name: /^No exit/ }).first().click(); // prettier-ignore
};
const make = async (p: Page, thing: string) => {
  await p.keyboard.press('Meta+k');
  const box = p.getByRole('textbox', { name: 'Search names, words and commands' });
  await box.fill(thing);
  await p.getByTestId('loka-found').getByRole('button', { name: thing }).waitFor();
  await box.press('Enter');
};
const NEW: [thing: string, press: (p: Page) => Promise<unknown>, box: string][] = [
  ['item', (p) => add(p, /^Item (in|here)/), 'Name'],
  ['person', (p) => add(p, /^Person (in|here)/), 'Name'],
  ['rule', (p) => add(p, /^Rule/), 'text'],
  ['cutscene', (p) => add(p, /^Cutscene/), 'Page 1'],
  ['quest', (p) => make(p, 'New quest'), 'Name'],
  [
    'conversation',
    async (p) => {
      await p.getByRole('button', { name: 'Hob, open' }).click();
      await p.getByRole('button', { name: 'Edit who they are' }).waitFor();
      await add(p, /^Conversation/);
    },
    'They say',
  ],
  [
    'room, by its button on an empty side',
    async (p) => (await side(p), p.getByRole('button', { name: 'New room' }).click()),
    'Name',
  ],
  [
    'room, by name on an empty side',
    async (p) => (await side(p), await p.keyboard.type('Old Cellar'), p.keyboard.press('Enter')),
    'Description',
  ],
];

// Breaks (loka-mgcff.29, D and E): the letters typed as a new page opens dropped or cut short, the cursor on its heading,
// a reload under them; or Undo leaving a part of what was made.
for (const width of [1280, 390])
  test(`every new page takes what is typed from the press on, at ${width}`, LONG, async () => {
    for (const [thing, press, box] of NEW) {
      const p = await book(width);
      const was = world();
      await press(p);
      await p.keyboard.type('a tin whistle, dented', { delay: 60 });
      await holds(p, box, 'a tin whistle, dented', thing);
      await p.keyboard.press('ControlOrMeta+a');
      // The keyboard's key, not the Book's label.
      // ast-grep-ignore: mobile-book-labels
      await p.keyboard.press('Backspace');
      await undo(p).click();
      await until(() => world() === was, `Undo of the ${thing}`);
      await p.close();
    }
  });

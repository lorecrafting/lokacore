// npm run test:build, third file (the others are at their size limit): the rows of Everything else
// (docs/system/book-ui.md "Author mode"; review of #983), by keyboard and shut over what is not saved;
// and the last look's walk of what is unwritten (loka-mgcff.24).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { book, cart, file, LONG, search, sheet, until } from './builder.ts';
import { LABEL } from '../book/labels.ts';

const SHELF = 'areas/economy_law/replenish/yard_shelf.json';
const press = (p: Page, name: string | RegExp) =>
  sheet(p)
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .click();
const restock = (p: Page) => search(p, 'yard candle', /Restock/);
/** A page with rows, how to get to it, and one of its values: its name, and what its box holds. */
const ROWS: [page: string, to: (p: Page) => Promise<unknown>, row: string, holds: string][] = [
  [
    'an item',
    async (p) => {
      await search(p, 'oilskin', /Fell/);
      for (const name of ['Edit what it is', 'Everything else', 'All settings'])
        await press(p, name);
    },
    'Weight (grams): 500',
    '500',
  ],
  ['a restock', restock, 'Until there are: 1', '1'],
  [
    'World settings',
    async (p) => (await search(p, 'World settings'), await press(p, 'Everything else')),
    'Toolbox Showcase',
    'Toolbox Showcase',
  ],
];

// Breaks (review of #983, S2): a row opened by a key leaving the cursor on its value, its box to be found by Tab; the
// focus falling to the page once a key leaves that box, so the next Tab starts over at the page's head.
for (const width of [1440, 390])
  test(`at ${width}, a row's card takes the cursor and a key gives it back`, LONG, async () => {
    for (const [page, to, row, holds] of ROWS) {
      const p = await book(width);
      const on = () =>
        p.evaluate(() => {
          const e = document.activeElement as HTMLInputElement;
          return e.tagName === 'INPUT' ? e.value : (e.getAttribute('aria-label') ?? e.innerText);
        });
      const has = async (what: string, when: string) => {
        for (let t = 0; (await on()) !== what && t < 30; t++) await p.waitForTimeout(100);
        assert.equal(await on(), what, `${page}, ${when}`);
      };
      await to(p);
      const value = sheet(p).getByRole('button', { name: row, exact: true });
      const open = () => value.getAttribute('aria-expanded');
      await value.focus();
      await p.keyboard.press('Enter');
      await sheet(p).getByRole('textbox').first().waitFor();
      assert.equal(await p.evaluate(() => document.activeElement!.tagName), 'INPUT', page);
      await has(holds, 'the box has the cursor');
      await p.keyboard.press('Enter');
      await has(row, 'Enter goes back to the value');
      await p.keyboard.press('Enter'); // shut
      await p.keyboard.press('Enter');
      await has(holds, 'opened again');
      await p.keyboard.press('Escape');
      await has(row, 'Escape goes back to the value');
      assert.equal(await open(), 'false', `${page}: Escape shuts the card`);
      await p.close();
    }
  });

// Breaks (review of #983, N2): words the server refuses once their card is shut, or refused in place before, gone with no
// sign: neither the row nor Checks says them, or the row opened again has lost them.
test(
  'a shut row and Checks say what was refused, also when the answer comes late',
  LONG,
  // size: allow 44, one walk: refused in place, then late, then discarded
  async () => {
    const p = await book(1440);
    const bytes = readFileSync(join(cart, SHELF), 'utf8');
    const cap = 'Until there are: 1';
    const box = sheet(p).getByRole('textbox', { name: 'Until there are' });
    const says = (typed: string) => sheet(p).getByText(`Not saved: “${typed}”`).waitFor();
    try {
      await restock(p);
      await press(p, cap);
      await box.fill('0');
      await press(p, cap);
      await says('0');
      await press(p, cap);
      let answer = () => {};
      const shut = new Promise<void>((r) => (answer = r));
      let asked = false;
      // every write of the case, as a box left again sends what it holds again
      await p.route('**/__author/change', async (r) => {
        asked = true;
        await shut;
        await r.fulfill({ status: 409, body: '"refused here"' });
      });
      await box.fill('2');
      await press(p, cap);
      await until(() => asked, 'the write is sent as the box is left');
      answer();
      await says('2');
      assert.equal(file(SHELF).cap, 1);
      await press(p, cap);
      assert.equal(await box.inputValue(), '2', 'the words are still in the box');
      await p
        .getByRole('button', { name: /^Checks( \d+)?$/ })
        .first()
        .click(); // beside the page
      const listed = p.getByText('a yard candle: until there are not saved.');
      await listed.waitFor();
      await p.getByRole('button', { name: 'Discard', exact: true }).click();
      await listed.waitFor({ state: 'detached' });
      assert.equal(await box.inputValue(), '1', 'the box holds what the file does');
    } finally {
      writeFileSync(join(cart, SHELF), bytes);
      await p.close();
    }
  },
);

// Breaks (review of #983): a part started in World settings lost, or waiting unsaid, once its row is shut.
test(
  'a part held under a row that is shut is said there, and stands there still',
  LONG,
  async () => {
    const p = await book(1440);
    const bytes = readFileSync(join(cart, 'cartridge.json'), 'utf8');
    await search(p, 'World settings');
    for (const name of ['Everything else', 'Combat and death', 'Facts set by a kill', 'Add kill'])
      await press(p, name);
    const needs = sheet(p).getByText(/^Not in the game yet\. It still needs: Who is killed/);
    await needs.waitFor();
    await press(p, 'Combat and death');
    await needs.waitFor({ state: 'detached' });
    await sheet(p)
      .getByText(/Combat and death Not in the game yet\./)
      .waitFor();
    await press(p, 'Combat and death');
    await needs.waitFor();
    assert.equal(readFileSync(join(cart, 'cartridge.json'), 'utf8'), bytes, 'nothing is written');
    await p.close();
  },
);

type Lines = [rel: string, ...paths: (string | number)[][]][];
/** Makes each of `lines` unwritten in the throwaway cartridge; the way back. */
function unwrite(lines: Lines) {
  const was = lines.map(([rel]) => readFileSync(join(cart, rel), 'utf8'));
  for (const [rel, ...paths] of lines) {
    const all = file(rel);
    for (const path of paths) {
      const holder = path.slice(0, -1).reduce((o, k) => o[k], all);
      holder[path.at(-1)!] = rel === 'text.json' ? '~' : { prose: '~' };
    }
    writeFileSync(join(cart, rel), JSON.stringify(all));
  }
  return () => lines.forEach(([rel], i) => writeFileSync(join(cart, rel), was[i]!));
}

// Breaks (the last look, 14): a line framed as the one to write while the next letters go elsewhere, on any kind of page
// the walk opens: a sheet over the same page, a second line of one sheet, a pattern's words; or a new rule's.
test('each line Checks walks to, and a new rule, has the cursor', LONG, async () => {
  const LINES: Lines = [
    ['areas/economy_law/npcs/chandler.json', ['shop', 'bought'], ['shop', 'sold']],
    ['areas/magic/liquids/oil.json', ['name'], ['unit_label']],
    ['reactions/wheel_1_x_shows_0.json', ['with', 'line']],
    ['text.json', ['item.loaf.description']],
  ];
  const back = unwrite(LINES);
  const p = await book(1440);
  const on = (box: string) =>
    p.waitForFunction(
      (b) => (document.activeElement as HTMLElement)?.dataset.box?.endsWith(b),
      box,
    );
  try {
    await p
      .getByRole('button', { name: /^Checks( \d+)?$/ })
      .first()
      .click();
    await p.getByRole('button', { name: /^Write all / }).click();
    for (const [rel, ...paths] of LINES)
      for (const path of paths) {
        await on(`${rel}:${JSON.stringify(path)}`);
        await p
          .getByRole('button', { name: /^(Next|Done)$/ })
          .last()
          .click();
      }
    await p.getByRole('button', { name: 'Add', exact: true }).click();
    await p.getByRole('button', { name: 'Rule', exact: true }).click();
    await p.waitForEvent('load', LONG);
    await on('["steps",0,"text"]');
  } finally {
    back();
    await p.close();
  }
});

// Breaks (review of #989, S1): a kind of many things found by a search opened with its heading far above the window; or
// in sight, and the keyboard elsewhere.
for (const width of [1280, 390])
  test(
    `at ${width}, a long kind found by a search opens with its heading at the top`,
    LONG,
    async () => {
      const p = await book(width);
      await search(p, 'people');
      const head = p.getByRole('button', { name: /^People \d+$/, expanded: true });
      await head.waitFor();
      await p.waitForTimeout(300); // mutate-skip: timing
      const [on, off] = await head.evaluate((e) => {
        let over = e.parentElement!;
        while (
          over.scrollHeight <= over.clientHeight ||
          getComputedStyle(over).overflowY === 'visible'
        )
          over = over.parentElement!;
        const top = (of: Element) => of.getBoundingClientRect().top;
        return [e === document.activeElement, top(e) - top(over)];
      });
      assert.ok(Math.abs(off) < 2, `it stands ${off} px from the top`);
      assert.ok(on, 'it has the focus');
      await p.close();
    },
  );

// Breaks (review of #989, S3): a Delete refused after its page was closed told nowhere, so the thing passes for deleted.
test('a Delete refused once its page is closed is told on the news line', LONG, async () => {
  const p = await book(390);
  await search(p, 'an apple', /^an apple/);
  await press(p, 'Everything else');
  let answer = () => {};
  const shut = new Promise<void>((r) => (answer = r));
  await p.route('**/__author/**', async (r) => (await shut, await r.continue()));
  await sheet(p)
    .getByRole('button', { name: /^Delete / })
    .click();
  await p.getByRole('button', { name: LABEL.close, exact: true }).first().click();
  await sheet(p).waitFor({ state: 'detached' });
  answer();
  const why = p.getByTestId('loka-refused');
  await why.waitFor();
  assert.equal(await why.count(), 1);
  assert.ok(
    await why.evaluate((e) => {
      const { top, bottom } = e.getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    }),
    'in sight',
  );
  await p.getByRole('button', { name: 'Project', exact: true }).first().click();
  await why.waitFor({ state: 'detached' });
  await p.close();
});

// Breaks (review of #989, N2): on a wide window a refusal said, and read out, on the page and on Project beside it.
test('a refusal beside Project is one alert', LONG, async () => {
  const p = await book(1280);
  await p.route('**/__author/change', (r) => r.fulfill({ status: 409, body: '"refused here"' }));
  await search(p, 'nell', /^Nell/);
  await press(p, '＋ Add to it');
  await press(p, 'Schedule');
  const why = p.getByTestId('loka-refused');
  await why.first().waitFor();
  assert.ok(
    await p.getByRole('textbox', { name: 'Search' }).first().isVisible(),
    'Project is open',
  );
  assert.equal(await why.count(), 1);
  await p.close();
});

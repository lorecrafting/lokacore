// size: allow 312, its cases share one served world
// npm run test:build, third file (the others are at their size limit): the rows of Everything else
// (docs/system/book-ui.md "Author mode"; review of #983), by keyboard and shut over what is not saved;
// and the last look's cases (loka-mgcff.24): what the author types or writes, kept.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { book, cart, chipped, file, LONG, search, sheet, undo, until } from './builder.ts';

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

/** Slows the answer to a name's save, so there is time to type before its description opens; `told` in the server's place. */
const slow = (p: Page, told?: { status: number; body: string }) =>
  p.route('**/__author/edit', async (r) => {
    await new Promise((done) => setTimeout(done, 300)); // mutate-skip: timing
    await (told ? r.fulfill(told) : r.continue());
  });
const named = async (p: Page) => {
  await p.getByRole('button', { name: 'A loaf, edit' }).click();
  return p.getByRole('textbox', { name: 'short' });
};
const holds = (p: Page, words: string) =>
  p.waitForFunction((w) => (document.activeElement as HTMLInputElement).value === w, words);

// Breaks (the last look, 05; review of #986, S1): Tab from a thing's own name landing on the pencil under it; or what is
// typed while the name saves, no box being there yet, lost: a second Tab ending it, a Backspace or an Enter unheard, or
// what comes by no key of its own (a paste, a letter composed of two).
test(
  "Tab goes from a thing's name to its description, with what is typed after it",
  LONG,
  async () => {
    const p = await book(1440);
    const ime = await p.context().newCDPSession(p);
    await p.getByRole('button', { name: 'loaf, open' }).click();
    const short = await named(p);
    await slow(p);
    await chipped(p, async () => {
      await short.fill('a bun');
      await p.keyboard.press('Tab');
      await p.keyboard.press('Tab');
      await p.keyboard.type('Warm.,');
      // The keyboard's key, not the Book's label.
      // ast-grep-ignore: mobile-book-labels
      await p.keyboard.press('Backspace');
      await p.keyboard.press('Enter');
      await p.keyboard.insertText('Pasted ');
      await ime.send('Input.imeSetComposition', { text: '´', selectionStart: 1, selectionEnd: 1 });
      await ime.send('Input.insertText', { text: 'é' });
      assert.equal(await short.count(), 1, 'all of it before the name is saved');
    });
    const box = p.locator('textarea[aria-label=description]:not([style*="-100vw"])');
    await box.waitFor();
    await holds(p, 'A round brown loaf.Warm.\nPasted é');
    await p.keyboard.type('!'); // the caret came with it
    assert.equal(await box.inputValue(), 'A round brown loaf.Warm.\nPasted é!');
    await p.keyboard.press('Escape');
    await undo(p).click();
    await p.getByRole('button', { name: 'A loaf, edit' }).waitFor();
    await p.close();
  },
);

// Breaks (review of #986, S1): what is typed after Tab dropped when no box opens for it: the name refused, the
// description's line not found, or the author gone on to something else while the name saved.
test(
  'what is typed after Tab is kept for the description when that does not open',
  LONG,
  // size: allow 48, one table of the three ways it does not open
  async () => {
    const p = await book(1440);
    const GONE = 'its line is not found';
    const saved = { status: 200, body: '{"id":1}' };
    const search = p.getByRole('textbox', { name: 'Search names, words and commands' });
    const CASES: [why: string, told: typeof saved, then: () => Promise<unknown>][] = [
      [
        'the name is refused',
        { status: 422, body: '"No."' },
        async () => {
          await p.getByText('No.', { exact: true }).waitFor();
          await holds(p, 'a roll'); // back in the name
          await p.keyboard.type('?');
          await holds(p, 'a roll?');
          await p.keyboard.press('Escape');
        },
      ],
      [GONE, saved, () => p.waitForFunction(() => document.activeElement === document.body)],
      [
        'the author has gone on',
        saved,
        async () => {
          const answered = p.waitForResponse('**/__author/edit');
          await p.keyboard.press('Meta+k');
          await answered;
          assert.ok(await search.evaluate((e) => e === document.activeElement));
          await p.keyboard.press('Escape');
        },
      ],
    ];
    await p.getByRole('button', { name: 'loaf, open' }).click();
    for (const [why, told, then] of CASES) {
      const short = await named(p);
      await slow(p, told);
      if (why === GONE) await p.route('**/__author/line*', (r) => r.fulfill({ status: 404 }));
      await short.fill('a roll');
      await p.keyboard.press('Tab');
      await p.keyboard.type(' Warm.');
      await then();
      await p.unroute('**/__author/edit');
      await p.unroute('**/__author/line*');
      await p.getByRole('button', { name: /^A round brown loaf/ }).click();
      await holds(p, 'A round brown loaf. Warm.').catch(() => assert.fail(why));
      await p.keyboard.press('Escape');
      await p.keyboard.press('Escape');
    }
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

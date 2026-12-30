// size: allow 418, its cases share one served world
// npm run test:rows (the others are at their size limit): the rows of Everything else
// (docs/system/book-ui.md "Author mode"; review of #983), by keyboard and shut over what is not saved;
// and the last look's walk of what is unwritten (loka-mgcff.24).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Page, Route } from 'playwright';
import {
  book,
  cart,
  file,
  LONG,
  search,
  sheet,
  stays,
  until,
  unwrite,
  type Lines,
} from './builder.ts';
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
      await listed.locator('xpath=ancestor::*[.//*[@role="button"]][1]').getByRole('button', { name: 'Discard', exact: true }).click(); // prettier-ignore
      await listed.waitFor({ state: 'detached' }); // by Checks' own: the box has one beside it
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

const go = async (p: Page, ...names: (string | RegExp)[]) => {
  for (const name of names) await p.getByRole('button', { name, exact: true }).first().click();
};
/** A quest read down to where it adds an ending: the top of its page is out of sight. */
const ending = async (p: Page) => {
  await search(p, 'carry_letter', /letter/);
  await go(p, 'Edit the goal', '＋ Add to it');
  await p.getByRole('button', { name: 'Add ending' }).scrollIntoViewIfNeeded();
};
const refuse = (p: Page, what: string, when?: Promise<void>) =>
  p.route(`**/__author/${what}`, async (r) => {
    await when;
    await r.fulfill({ status: 409, body: '"refused here"' });
  });
/** Delete, then `leave` before the answer. */
const late = async (p: Page, leave: string) => {
  let answer = () => {};
  await refuse(p, 'delete', new Promise((r) => (answer = r)));
  await go(p, 'Everything else', /^Delete /, leave);
  answer();
};
const kept = async (p: Page) => {
  await refuse(p, 'change');
  await ending(p);
  await p.getByPlaceholder('Ending', { exact: false }).first().fill('kept');
  await go(p, 'Add ending');
  await p.getByRole('alert').filter({ visible: true }).waitFor();
  const name = p.getByPlaceholder('Ending', { exact: false }).first();
  assert.equal(await name.inputValue(), 'kept'); // it stays, to be pressed again (loka-mgcff.29)
};
const UNNAMED = /^Type the .*name first/;
const REFUSED: [what: string, widths: number[], says: RegExp, act: (p: Page) => Promise<void>][] = [
  [
    'Project, beside a quest read down',
    [1280],
    UNNAMED,
    async (p) => {
      await ending(p);
      await go(p, '＋ Add something', 'New behaviour');
    },
  ],
  [
    'Project, beside a page over the one an Add is open in',
    [1280],
    UNNAMED,
    async (p) => {
      await go(p, /^Behind this page/, 'Add a person or item');
      await search(p, 'signpost');
      await go(p, '＋ Add something', 'New behaviour');
    },
  ],
  [
    'Project, beside a person met in play',
    [1280],
    UNNAMED,
    (p) => go(p, 'Hob, open', 'Project', '＋ Add something', 'New behaviour'),
  ],
  [
    'an ending with no name',
    [1280, 390],
    UNNAMED,
    async (p) => {
      await ending(p);
      await go(p, 'Add ending');
    },
  ],
  ['an ending the server refuses', [1280, 390], /^refused here$/, kept],
  [
    'an ending the server refuses, its page read down and the window reloaded',
    [1280, 390],
    /^refused here$/,
    async (p) => {
      await kept(p);
      await p.getByRole('button', { name: 'Edit the goal' }).hover();
      await p.mouse.wheel(0, 400);
      await p.waitForTimeout(300); // mutate-skip: timing, the place read to is kept
      await p.route(/__author\/(story|file|schema)/, async (r) => {
        await new Promise((t) => setTimeout(t, 700)); // the page is still read long after it is first drawn
        await r.continue();
      });
      await stays(p, async () => void (await p.reload()));
      assert.ok(
        await p.getByRole('button', { name: 'Edit the goal' }).isVisible(),
        'its page read',
      );
    },
  ],
  [
    'a Delete, its page closed before the answer',
    [1280, 390],
    /^refused here$/,
    async (p) => {
      await search(p, 'an apple', /^an apple/);
      await late(p, LABEL.close);
    },
  ],
  [
    'a Delete, a person left before the answer',
    [1280, 390],
    /^refused here$/,
    async (p) => {
      await go(p, 'Hob, open');
      await late(p, LABEL.leave);
    },
  ],
];

// Breaks (review of #989, R1, R2, S3, R4): a refusal told out of sight, on a page that is shut or not the one shown, or twice.
// Over a reload: the page empty but for the refusal while its file is read, then jumping back down (loka-mgcff.29).
for (const [what, widths, says, act] of REFUSED)
  for (const width of widths)
    test(`at ${width}, a refusal is one alert in sight: ${what}`, LONG, async () => {
      const p = await book(width);
      await act(p);
      const why = p.getByRole('alert').filter({ visible: true });
      await why.first().waitFor();
      await p.waitForTimeout(300); // mutate-skip: timing
      assert.equal(await why.count(), 1);
      assert.match(await why.innerText(), says);
      const seen = await why.evaluate((e) => {
        const { left, right, top, bottom } = e.getBoundingClientRect();
        const at = (y: number) => e.contains(document.elementFromPoint((left + right) / 2, y));
        return at(top + 2) && at(bottom - 2);
      });
      assert.ok(seen, 'all of it is in the window, with nothing over it');
      await p.close();
    });

// Breaks (re-check of #990, R1): the first press with no server told on the strip, or twice, not once beside what was
// pressed. The price's page has a pencil at its top, whose touch box lay over the refusal.
// (loka-mgcff.29) Or a button that waited for the price's save dropped without a word, or told apart from it.
type Press = [what: string, to: (p: Page) => Promise<unknown>, act: (p: Page) => Promise<unknown>];
const shop: Press[1] = async (p) => {
  await search(p, 'nell', /^Nell.*Person/);
  await go(p, 'Everything else', /^Shop/, /the player pays 4/);
};
const price = async (p: Page) => {
  const pays = p.getByLabel('The player pays');
  await pays.fill('9');
  await pays.evaluate((e) => {
    for (let up = e.parentElement; up; up = up.parentElement) up.scrollTop = 0;
  }); // the page's top is where it is told, so in sight
};
const FIRST: Press[] = [
  [
    'Lock',
    async (p) => {
      await search(p, 'cliff_path', /^Cliff PathRoom/);
      await press(p, 'North leads to Cliff Top.');
    },
    (p) => press(p, 'Lock'),
  ],
  ['a price', shop, async (p) => (await price(p), p.keyboard.press('Enter'))],
  [
    'a button while the price saves',
    shop,
    async (p) => {
      await price(p);
      await p.getByRole('button', { name: 'Off', exact: true }).evaluate((e) => {
        e.focus({ preventScroll: true });
        e.click();
      });
      await p
        .getByText('What was pressed after it was not done')
        .filter({ visible: true })
        .waitFor();
    },
  ],
];
for (const [server, meet] of [
  ['no server at all', (r) => r.abort()],
  ['a stopped author server', (r) => r.fulfill({ status: 502 })],
] as [string, (r: Route) => Promise<void>][])
  for (const [what, to, act] of FIRST)
    for (const width of [1280, 390])
      test(`at ${width}, ${server}: ${what} says so once, beside it`, LONG, async () => {
        const p = await book(width);
        const last = p.waitForResponse(/users\?file=text/); // an answer still on its way would clear the strip's word
        await to(p);
        await (await last).finished();
        await p.route('**/__author/**', meet);
        await act(p);
        const said = p.getByText(/start it in a terminal/i).filter({ visible: true });
        await said.first().waitFor();
        await p.waitForTimeout(500); // mutate-skip: timing
        assert.equal(await said.count(), 1);
        assert.ok(await said.evaluate((e) => !!e.closest('[data-spot]'))); // beside it
        await p.close();
      });

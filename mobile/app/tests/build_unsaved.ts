// npm run test:unsaved: words typed are saved, or the box says they are not (docs/system/book-ui.md "Author mode";
// loka-mgcff.32). Real keys, with no wait for the page between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { book, cart, file, LONG, quiet, search, sheet, slowed, undo, until } from './builder.ts';

/** The files of the world whose text has `words`. */
const has = (words: string) =>
  readdirSync(cart, { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.\w+$/.test(f) && !f.startsWith('checkpoints'))
    .filter((f) => readFileSync(join(cart, f), 'utf8').includes(words));
/** Presses `name` under the page's Add. */
const add = async (p: Page, name: RegExp) => {
  await p.getByRole('button', { name: 'Add', exact: true }).first().click();
  await p.getByRole('button', { name }).last().click();
};
const type = (p: Page, words: string) => p.keyboard.type(words, { delay: 30 });
const press = (p: Page, name: string) =>
  sheet(p).getByRole('button', { name, exact: true }).last().click();
/** `Add step`, then `show text`, on the page open. */
const showText = async (p: Page) => {
  await press(p, 'Add step');
  await press(p, 'show text');
};
/** Each place a step with words is added, up to the press that adds it. */
const STEPS: Record<string, (p: Page) => Promise<void>> = {
  rule: async (p) => {
    await search(p, 'New rule');
    await showText(p);
  },
  behaviour: async (p) => {
    await search(p, 'New behaviour');
    await type(p, 'chimes');
    await p.keyboard.press('Enter');
    await showText(p);
  },
  ending: async (p) => {
    await search(p, 'bounty', /quest/i);
    await press(p, 'Edit “done”');
    await press(p, 'Words when it ends this way');
  },
  cutscene: async (p) => {
    await add(p, /^Cutscene/);
    await type(p, 'first page');
    await p.getByRole('button', { name: 'Add a page', exact: true }).click(); // beside Add at 1280
  },
};
const BLANK = 400; // px from the top, at the window's right edge: nothing to press there

for (const width of [1280, 390]) {
  // Break: the author's click between the press and the page's box leaves the words a draft, Name and description run together.
  test(`words for a new page, left before its box opens, are saved: ${width}`, LONG, async () => {
    const p = await book(width);
    await slowed(p, '**/__author/change', 700);
    await add(p, /^Item (in|here)/);
    await type(p, 'alpha tin');
    await p.keyboard.press('Enter');
    await type(p, 'dull, dénted');
    await p.mouse.click(width - 6, BLANK);
    await until(() => !!has('dull, dénted').length, 'the description');
    const [rel] = has('dull, dénted');
    const { name, description } = file(rel!);
    assert.deepEqual([name, description], [{ prose: 'alpha tin' }, { prose: 'dull, dénted' }]);
    assert.ok(!(await p.evaluate(() => document.activeElement?.matches('textarea'))), 'left');
    await quiet();
    await undo(p).first().click();
    await until(() => !has('dull, dénted').length, 'Undo takes the last line back');
    assert.deepEqual(file(rel!).name, { prose: 'alpha tin' }, 'and no more');
    await p.close();
    await quiet();
  });

  // Break: a new cutscene's page is a file of another kind, its box named by its place: its words stay a draft.
  test(
    `a new cutscene's first page, left before its box opens, is saved: ${width}`,
    LONG,
    async () => {
      const p = await book(width);
      await add(p, /^Cutscene/);
      await type(p, `page one ${width}`);
      await p.mouse.click(width - 6, BLANK);
      await until(() => has(`page one ${width}`).join().endsWith('.cut'), 'the page');
      await p.close();
      await quiet();
    },
  );

  // Break: what the page hears between the save and its compile blanks the new thing's page, and the cursor goes with its box.
  test(`the cursor stays in the next box while a save is compiled: ${width}`, LONG, async () => {
    const p = await book(width);
    await add(p, /^Item (in|here)/);
    await type(p, 'gamma tin');
    await p.keyboard.press('Tab');
    await type(p, 'dented');
    await until(() => !!has('gamma tin').length, 'the name');
    const name = p.getByRole('textbox', { name: 'Name', exact: true }).last();
    await name.click();
    let loaded = false;
    const reload = p
      .waitForEvent('framenavigated', { timeout: 30_000 })
      .then(() => (loaded = true));
    const focused = () => p.evaluate(() => document.activeElement?.ariaLabel);
    while (!loaded) {
      const on = await focused().catch(() => 'the reload'); // hangs or throws in the reload itself
      await new Promise((r) => setTimeout(r, 50));
      assert.ok(on === 'Name' || on === 'the reload' || loaded, `the cursor is in Name: ${on}`);
    }
    await reload;
    await until(() => !!has('dented').length, 'the description');
    await name.and(p.locator(':focus')).waitFor();
    await p.keyboard.press('End');
    await type(p, ' lid');
    await p.keyboard.press('Enter');
    await until(() => !!has('gamma tin lid').length, 'the words typed next');
    await p.close();
    await quiet();
  });

  // Break: the page shows another editor's words and nothing says that those typed in it are not saved.
  test(`a cutscene's page changed elsewhere while typed in asks: ${width}`, LONG, async () => {
    const p = await book(width);
    await add(p, /^Cutscene/);
    await type(p, `ours ${width}`);
    await p.mouse.click(width - 6, BLANK);
    await until(() => !!has(`ours ${width}`).length, 'the page');
    await quiet();
    const at = join(cart, has(`ours ${width}`)[0]!);
    const box = p.getByRole('textbox', { name: 'Page 1', exact: true });
    await box.click();
    await p.keyboard.press('End');
    await type(p, ' and mine');
    writeFileSync(at, readFileSync(at, 'utf8').replace('ours', 'theirs'));
    const asks = p.getByRole('alert').filter({ hasText: `theirs ${width}` });
    await asks.waitFor();
    await type(p, ', é');
    await p.mouse.click(width - 6, BLANK);
    await quiet();
    assert.match(readFileSync(at, 'utf8'), new RegExp(`^theirs ${width}\n`), 'not written over');
    await asks.getByRole('button', { name: 'Keep mine' }).click();
    await until(() => !!has(`ours ${width} and mine, é`).length, 'mine, once asked for');
    await asks.waitFor({ state: 'detached' });
    await p.close();
    await quiet();
  });

  // Break: the cursor stays on what was pressed, the letters go nowhere and the step is saved with no words.
  for (const [place, adds] of Object.entries(STEPS))
    test(
      `words typed straight after a step is added are its own: ${place}, ${width}`,
      LONG,
      async () => {
        const p = await book(width);
        await adds(p);
        const words = `a bell, é ${place} ${width}`;
        await type(p, words);
        await p.mouse.click(width - 6, BLANK);
        await until(() => !!has(words).length, 'the words');
        const at = join(cart, has(words)[0]!);
        const was = readFileSync(at, 'utf8');
        await quiet();
        await undo(p).first().click();
        await until(() => !has(words).length, 'Undo takes the words back');
        assert.equal(readFileSync(at, 'utf8'), was.replace(words, '~'), 'and no more');
        await p.close();
        await quiet();
      },
    );
}

// Breaks: a press in the moment between an update's reload being asked for and its page coming makes the thing on a page
// that then goes, its own page never shown; or, that reload kept back, no later one coming.
/** Looks for a new person in Search, up to where Enter makes them. */
const seekPerson = async (p: Page) => {
  await p.keyboard.press('ControlOrMeta+k');
  await p.keyboard.type('New person');
  await p
    .getByTestId('loka-found')
    .getByRole('button', { name: 'New person', exact: true })
    .waitFor();
};
// Break: the new page's box takes the cursor as it is drawn (formwrite.ts `focusing`): Enter is lost, and letters.
test('a page that comes while the author is in Search leaves the cursor there', LONG, async () => {
  const p = await book(1280);
  await slowed(p, '**/__author/new', 2000);
  await add(p, /^Item (in|here)/);
  await type(p, 'beta tin');
  await seekPerson(p);
  await until(() => !!has('beta tin').length, 'the name saved');
  await p.keyboard.press('Enter');
  await type(p, 'Beta Hob');
  await p.mouse.click(1274, BLANK);
  await until(() => !!has('Beta Hob').length, "the person's name");
  await p.close();
  await quiet();
});
// Break: the old page takes presses till the new one answers (hold.ts `oncePaused`): what they open is gone with it.
test(
  'a press as an update is on its way is not lost, and the update comes after',
  LONG,
  async () => {
    const p = await book(1280);
    await add(p, /^Item (in|here)/);
    await type(p, 'gamma tin');
    await p.mouse.click(1274, BLANK);
    await until(() => !!has('gamma tin').length, 'the name saved');
    const asked = p.waitForRequest((r) => r.isNavigationRequest());
    await p.route(/\?dev=1$/, async (r) => {
      await new Promise((d) => setTimeout(d, 1500)); // the old page still stands
      await r.continue().catch(() => {}); // the press kept it
    });
    await seekPerson(p);
    await asked;
    await p.keyboard.press('Enter');
    await type(p, 'Gamma Hob');
    const loaded = p.waitForEvent('load');
    await p.mouse.click(1274, BLANK);
    await until(() => !!has('Gamma Hob').length, "the person's name");
    await loaded;
    await sheet(p).getByText('Gamma Hob').first().waitFor();
    await p.close();
    await quiet();
  },
);

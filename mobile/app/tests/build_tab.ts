// npm run test:build, fourth file: Tab from a name to the description, and what is typed on the way
// (docs/system/book-ui.md "Author mode"; loka-mgcff.24).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Page, Route } from 'playwright';
import { book, chipped, described, LONG, undo } from './builder.ts';

// Breaks (final review F19): Tab from a room's name landing on a pencil, so the words typed next go nowhere.
test("Tab goes from a room's name to its description", LONG, async () => {
  const p = await book(1440);
  await p.getByRole('button', { name: 'Crossroads Inn, edit' }).first().click();
  const name = p.getByRole('textbox', { name: /^(title|name)$/ });
  await name.fill('');
  await name.press('Tab');
  await p.getByText('Nothing is written here now.').waitFor();
  await name.fill('The Crossroads'); // the usual case: saved first, one line open at a time
  await name.press('Tab');
  await described(p).waitFor();
  assert.equal(await p.evaluate(() => document.activeElement?.tagName), 'TEXTAREA');
  assert.match(await p.locator('body').innerText(), /The Crossroads/);
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'The Crossroads, edit' }).first().click();
  await name.press('Tab');
  await described(p).waitFor();
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'The Crossroads, edit' }).first().click();
  await p.route(/__author\/change/, (r) => setTimeout(() => void r.continue(), 1000));
  await name.fill('The Cross'); // gone on while it saves: what is typed is not the description
  await name.press('Tab');
  await p.keyboard.press('Meta+k');
  await p.waitForTimeout(2500); // mutate-skip: timing
  assert.equal(await p.getByRole('textbox', { name: 'description' }).count(), 0);
  await p.getByRole('button', { name: 'The Cross, edit' }).first().click();
  await name.fill('Crossroads Inn'); // as the other cases know it
  await name.press('Enter');
  await p.getByRole('button', { name: 'Crossroads Inn, edit' }).first().waitFor();
  await p.close();
});

// Breaks (final review, taste 4): Project a wall again, 6300 px of names, each a stop of Tab; its foot out of sight below them.
for (const width of [390, 1440])
  test(`at ${width} Project fits a screen, and an open kind is one stop of Tab`, LONG, async () => {
    const p = await book(width);
    const pane = p.locator('[role=dialog], [role=region]').last();
    await p.getByRole('button', { name: 'Project', exact: true }).first().click();
    const items = pane.getByRole('button', { name: /^Items \d+$/ });
    await items.waitFor();
    const last = await pane.getByRole('button', { name: /more kinds/ }).boundingBox();
    assert.ok(last!.y + last!.height < 800, `the last row ends at ${last!.y + last!.height}`);
    await items.click();
    const all = pane.locator('[role=link]');
    const at = () => all.evaluateAll((l) => l.indexOf(document.activeElement as HTMLElement));
    await pane.locator('[role=link][tabindex="0"]').nth(3).focus();
    const first = await at();
    for (let i = 1; i < 30; i++) {
      await p.keyboard.press('ArrowDown');
      assert.equal(await at(), first + i, 'Down goes on');
      const [name, over] = await Promise.all([
        all.nth(first + i).boundingBox(),
        pane.getByRole('button', { name: '＋ Add something' }).boundingBox(),
      ]);
      assert.ok(name!.y + name!.height <= over!.y + 1, `name ${i} is behind the foot`);
    }
    await p.keyboard.press('ArrowUp');
    assert.equal(await at(), first + 28, 'Up goes back');
    assert.equal(
      (await pane.locator('[role=link][tabindex="0"]').count()) - 3,
      1,
      'the pages’ three',
    );
    const foot = await pane.getByRole('button', { name: 'Recent changes' }).boundingBox();
    assert.ok(foot!.y < 800, 'the foot is out of sight');
    await p.close();
  });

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
    const box = described(p);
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

// Breaks: Escape as the description is being read dropping what was typed for it, and the line opening all the same.
test('Escape before the description opens cancels it', LONG, async () => {
  const p = await book(1440);
  await p.getByRole('button', { name: 'loaf, open' }).click();
  await (await named(p)).waitFor();
  let held = (_: Route) => {};
  const asked = new Promise<Route>((f) => (held = f));
  await p.route('**/__author/line*', held);
  await p.keyboard.press('Tab');
  const reading = await asked;
  await p.keyboard.type(' Warm.');
  await p.keyboard.press('Escape');
  const answered = p.waitForResponse('**/__author/line*');
  await reading.continue();
  await answered;
  await p.waitForTimeout(300); // mutate-skip: timing
  assert.equal(await described(p).count(), 0);
  await p.unroute('**/__author/line*');
  await p.getByRole('button', { name: /^A round brown loaf/ }).click();
  await holds(p, 'A round brown loaf.');
  await p.close();
});

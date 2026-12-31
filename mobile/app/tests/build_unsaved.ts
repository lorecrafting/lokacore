// size: allow 450, its cases share one served world
// npm run test:unsaved: words typed are saved, or the box says they are not (docs/system/build/README.md;
// loka-mgcff.32). Real keys, with no wait for the page between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { book, cart, file, LONG, quiet, search, sheet, slowed, undo, until } from './builder.ts';
import { STEPS, add, box, described, has, press, type } from './unsaved.ts';

/** A new item's name typed, and its description from the keyboard, the name's save not yet answered: that takes 2.5 s. */
const naming = async (p: Page, name: string, words: string) => {
  await slowed(p, '**/__author/change', 2500);
  await add(p, /^Item (in|here)/);
  await type(p, name);
  await p.getByRole('textbox', { name: 'Name', exact: true }).last().waitFor();
  await p.keyboard.press('Enter');
  await type(p, words);
};
/** The page's first save is sent a second late, and the page is `busy` for 0.6 s as it reads the answer, as on a slow
 * computer: a press sent meanwhile is heard before the page is drawn again. */
const slowAnswer = (p: Page) =>
  p.evaluate(() => {
    const own = window.fetch;
    window.fetch = async (...a) => {
      if (!String(a[0]).includes('/__author/change')) return own(...a);
      window.fetch = own;
      await new Promise((d) => setTimeout(d, 1000)); // before it is written: the page hears of that on its own too
      const r = await own(...a);
      const v = await r.json();
      console.log('busy');
      for (const t = Date.now(); Date.now() - t < 600;);
      return Object.assign(r, { json: async () => v });
    };
  });
/** The item named `name`, as its file has it. */
const item = (name: string) => file(has(name).find((f) => f.endsWith('.json'))!);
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

  // Breaks: `Not saved.` coming or going makes the box anew under the cursor (form.tsx `typed`), or the words landing in the
  // box the author is in leave it without the cursor, or without the word they selected (ahead.ts `land`): what is typed next
  // goes nowhere, or after the words. Or a redraw puts the cursor before the words (hold.ts `redrawn`).
  for (const when of ['before', 'after'])
    test(
      `a box gone into ${when} the words typed for it are in it keeps the cursor: ${width}`,
      LONG,
      async () => {
        const p = await book(width);
        const [name, words] = [`${when} tin ${width}`, `dull ${when} ${width}`];
        await naming(p, name, words);
        let now = `${words} and dented`;
        if (when === 'after') {
          now = `grey ${when} ${width}`;
          await box(p, 'Description').dblclick({ position: { x: 12, y: 12 } }); // `dull`
          await until(() => !!has(`"${words}"`).length, 'the words landed');
          await type(p, 'grey');
        } else {
          await box(p, 'Description').click();
          await p.waitForTimeout(500); // the redraw the press brings comes first, as on a slow computer
          await type(p, ' and dented');
        }
        assert.equal(await box(p, 'Description').inputValue(), now);
        await p.mouse.click(width - 6, BLANK);
        await until(() => !!has(now).length, 'every letter');
        assert.deepEqual(item(name).description, { prose: now });
        await p.close();
        await quiet();
      },
    );

  // Break: `Not saved.` is drawn as the press goes down (theirs.tsx `asks`), and the row under it moves from beneath it.
  test(
    `the press that leaves words for a box still to open is not lost: ${width}`,
    LONG,
    async () => {
      const p = await book(width);
      await naming(p, `weighed tin ${width}`, 'dull');
      const row = p.getByRole('button', { name: 'Edit what it is', exact: true }).last();
      await row.click({ delay: 300 });
      await p.getByText('Not saved.').waitFor(); // and is said once it is up
      assert.equal(await row.getAttribute('aria-expanded'), 'true', 'the row opened');
      await until(() => !!has(`weighed tin ${width}`).length, 'the name');
      await p.close();
      await quiet();
    },
  );

  // Break: the number the author's cursor is in is selected whole once words land elsewhere, and the next digit replaces it.
  test(`a number keeps its cursor as words land in another box: ${width}`, LONG, async () => {
    const p = await book(width);
    await naming(p, `numbered tin ${width}`, 'd');
    await p.getByRole('button', { name: 'Edit what it is', exact: true }).last().click();
    await p.getByRole('button', { name: /^1.g/ }).click();
    await box(p, 'Weight (grams)').click();
    await p.keyboard.press('End');
    await p.evaluate(
      () =>
        new Promise((landed) =>
          document.addEventListener('focusin', (e) => {
            if ((e.target as HTMLElement).ariaLabel === 'Description') setTimeout(landed, 100);
          }),
        ),
    );
    await type(p, '7');
    assert.equal(await box(p, 'Weight (grams)').inputValue(), '17');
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

  // Breaks: a box pressed just as its save is answered is made anew before the browser puts the cursor in it (formwrite.ts
  // `still`); or what the page hears between the save and its compile blanks the new thing's page: the cursor goes with its box.
  test(`the cursor stays in the next box while a save is compiled: ${width}`, LONG, async () => {
    const p = await book(width);
    await add(p, /^Item (in|here)/);
    await slowAnswer(p);
    const busy = p.waitForEvent('console', (m) => m.text() === 'busy');
    await type(p, 'gamma tin');
    await p.keyboard.press('Tab');
    await type(p, 'dented');
    const name = box(p, 'Name');
    const at = (await name.boundingBox())!;
    await p.mouse.move(at.x + at.width / 2, at.y + at.height / 2); // first: a busy page answers it only once it is free
    await busy;
    await p.mouse.down();
    await p.mouse.up();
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

  // Breaks (loka-mgcff.37): the page reads another's words before mine are refused, and Save writes over them unasked; or it
  // asks, the box still showing theirs: a letter more, and Keep mine writes that.
  test(`words refused once another's are read ask: ${width}`, LONG, async () => {
    const p = await book(width);
    const at = join(cart, await described(p, `kettle ${width}`));
    const text = box(p, 'Description');
    await text.click();
    await p.keyboard.press('ControlOrMeta+a');
    await type(p, `sooty ${width}`);
    await p.route(
      '**/__author/change',
      async (r) => {
        const now = JSON.parse(readFileSync(at, 'utf8'));
        now.description = { prose: `gilt ${width}` };
        writeFileSync(at, JSON.stringify(now, null, 2));
        const refused = await r.fetch();
        while ((await text.inputValue()) !== `gilt ${width}`) await p.waitForTimeout(20); // theirs is read
        await r.fulfill({ response: refused });
      },
      { times: 1 },
    );
    await p.mouse.click(width - 6, BLANK);
    const asks = p.getByRole('alert').filter({ hasText: `gilt ${width}` });
    await asks.waitFor();
    assert.equal(await text.inputValue(), `sooty ${width}`);
    assert.ok(has(`gilt ${width}`).length, 'not written over');
    await text.click();
    await p.keyboard.press('End');
    await type(p, '!');
    await asks.getByRole('button', { name: 'Keep mine' }).click();
    await until(() => !!has(`"sooty ${width}!"`).length, 'mine, once asked for');
    await p.close();
    await quiet();
  });

  // Breaks (roomedit.tsx `runNew`, ahead.ts `back`): an Add pressed again before its box has the words: the letters after it
  // go nowhere, or are cut short; or nothing is said, or a second is added; or a double-tap is told off.
  for (const [how, one, delay] of [
    ['typed fast round a second press', 'A1 words', 5],
    ['typed slowly round a second press', 'A1 words', 200],
    ['after a double-tap', '', 5],
  ] as const)
    test(`words ${how} of an Add are the first's: ${width}`, LONG, async () => {
      const p = await book(width);
      await slowed(p, '**/__author/change', 1500);
      await STEPS.answer!(p, width);
      await p.keyboard.type(one, { delay: 5 });
      await press(p, 'Add answer');
      const told = p.getByText('another change was still saving').filter({ visible: true });
      await (one ? told.waitFor() : p.waitForTimeout(1000)); // it would be said by then
      const words = `B1 ${how} ${width}`;
      await p.keyboard.type(words, { delay });
      assert.equal(await told.count(), one ? 1 : 0);
      await p.mouse.click(width - 6, BLANK);
      await until(() => !!has(`"${one}${words}"`).length, 'every letter');
      const { choices } = file(has(words)[0]!);
      assert.deepEqual(Object.values<any>(choices).map((c) => c.label), [{ prose: '~' }, { prose: one + words }]); // prettier-ignore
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
        await adds(p, width);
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
        const left = place === 'ending' ? '"~"' : 'ending.afterword'; // each is given once, and the widths share a world
        while (/end|after/.test(place) && readFileSync(at, 'utf8').includes(left)) {
          const now = readFileSync(at, 'utf8');
          await quiet();
          await undo(p).first().click();
          await until(() => readFileSync(at, 'utf8') !== now, 'what was added goes too');
        }
        await p.close();
        await quiet();
      },
    );
}

// Break (roomedit.tsx `runNew`): the same Add of another answer taken for the first pressed again: not made, unsaid.
test("an Add of another answer's is not the first's pressed again", LONG, async () => {
  const p = await book(1280);
  await STEPS.answer!(p, 1280);
  await quiet();
  await slowed(p, '**/__author/change', 1500);
  for (const n of [0, 1]) {
    await sheet(p).getByRole('button', { name: 'More…' }).nth(n).click();
    await press(p, 'Other replies');
  }
  await p.getByText('another change was still saving').filter({ visible: true }).waitFor();
  await p.close();
  await quiet();
});
// Break (ahead.ts `draftOf`): words for a box on a thing's own page kept as its sheet's: a reload before they land loses them.
test("words for a box on a person's own page outlast a reload", LONG, async () => {
  const p = await book(1280);
  await p.getByRole('button', { name: 'Hob, open' }).click();
  for (const name of ['Edit who they are', 'Hob, asleep over the bar', 'Add other name'])
    await p.getByRole('button', { name, exact: true }).last().click();
  await type(p, 'the smith');
  await p.mouse.move(1274, BLANK);
  await p.mouse.down(); // they land once it is up
  const hob = () => file('areas/hub/npcs/hob.json').name_variants;
  await until(() => hob().length === 2, 'the other name');
  const words = p.locator('textarea', { hasText: 'the smith' });
  await words.waitFor(); // the file has the name before the page hears so, and only then are the words kept
  await p.reload();
  await words.waitFor().catch(() => assert.equal(hob()[1], 'the smith', 'in no box: in the file'));
  await p.close();
  await quiet();
});

/** Each time box `name` is gone into or left, from here on. */
const moves = (p: Page, type: 'focusin' | 'focusout', name: string) =>
  p.evaluateHandle(
    ([type, name]) => {
      const seen: string[] = [];
      document.addEventListener(type!, (e) => {
        if ((e.target as HTMLElement).ariaLabel === name) seen.push(name!);
      });
      return seen;
    },
    [type, name],
  );
// Break: the words land while the author types in another box (ahead.ts `land`), which is left mid-word: saved in two.
test('words land in their box only once the author has left the one typed in', LONG, async () => {
  const p = await book(1280);
  await naming(p, 'delta tin', 'dull delta');
  const left = await moves(p, 'focusout', 'Name');
  await box(p, 'Name').click();
  await p.keyboard.press('End');
  for (let i = 0; i < 40; i++) await p.keyboard.type('abcdefghij'[i % 10]!, { delay: 100 }); // past the answer
  assert.deepEqual(await left.jsonValue(), [], 'the cursor stayed in Name');
  await p.mouse.click(1274, BLANK);
  await until(() => !!has('dull delta').length, 'the description');
  assert.deepEqual(item('dull delta').name, { prose: `delta tin${'abcdefghij'.repeat(4)}` });
  await p.close();
  await quiet();
});
// Break: the words land while a press is down (ahead.ts `land`), and what is under it moves.
test('words land in their box only once a press is up', LONG, async () => {
  const p = await book(1280);
  await naming(p, 'epsilon tin', 'dull epsilon');
  const came = await moves(p, 'focusin', 'Description');
  await p.mouse.move(1274, BLANK);
  await p.mouse.down();
  await until(() => !!has('epsilon tin').length, 'the name');
  await p.waitForTimeout(2000);
  assert.deepEqual(await came.jsonValue(), [], 'not while it is down');
  await p.mouse.up();
  await until(() => !!has('dull epsilon').length, 'the description, after');
  await p.close();
  await quiet();
});

// Break: a New whose answer was cut said to have made nothing: its words stay in no box, and pressed again it makes a second.
test('a New whose answer is cut still has its page and its words', LONG, async () => {
  const p = await book(1280);
  await p.route('**/__author/new', async (r) => {
    await r.fetch();
    await r.abort();
  });
  await add(p, /^Item (in|here)/);
  await type(p, 'omega tin');
  await box(p, 'Name').waitFor();
  await p.mouse.click(1274, BLANK);
  await until(() => !!has('omega tin').length, 'the name');
  await p.close();
  await quiet();
});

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

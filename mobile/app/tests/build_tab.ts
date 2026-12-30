// size: allow 368, its cases share one served world
// npm run test:rows, second file: Tab from a name to the description, what is typed on the way, and a reload under it
// (docs/system/book-ui.md "Author mode"; loka-mgcff.24).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page, Route } from 'playwright';
import {
  book,
  cart,
  chipped,
  described,
  file,
  LONG,
  quiet,
  search,
  sheet,
  twice,
  undo,
} from './builder.ts';

// Breaks (final review F19): Tab from a room's name landing on a pencil, so the words typed next go nowhere.
// Or (last look, 32) the browser's ring round a name a press opened, or no rule under it either; or none round what Tab comes to.
test("Tab goes from a room's name to its description", LONG, async () => {
  const p = await book(1440);
  await p.getByRole('button', { name: 'Crossroads Inn, edit' }).first().click();
  const name = p.getByRole('textbox', { name: /^(title|name)$/ });
  const ring = () => p.evaluate(() => getComputedStyle(document.activeElement!).outlineColor);
  await name.waitFor();
  assert.equal(await ring(), 'rgba(0, 0, 0, 0)');
  // prettier-ignore
  assert.notEqual(await p.evaluate(() => getComputedStyle(document.activeElement!).boxShadow), 'none', 'the rule');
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
  await p.keyboard.press('Tab');
  assert.notEqual(await ring(), 'rgba(0, 0, 0, 0)', 'a key shows where it is');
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

/** Types as an author does, over the seconds a compile takes. */
const slowly = (p: Page, words: string) => p.keyboard.type(words, { delay: 60 });
/** Marks the page; what it returns says whether it has reloaded since. */
const reloaded = async (p: Page) => {
  await p.evaluate(() => void ((globalThis as { was?: true }).was = true));
  return () => p.evaluate(() => !(globalThis as { was?: true }).was);
};
const reload = (p: Page) => p.waitForFunction(() => !(globalThis as { was?: true }).was);
const WARM = ' Warm from the oven, and dark, with a hard crust.';

// Breaks (re-check of #986, R1): Tab letting the compile go that the name's box held, so the page reloads under the
// words typed next: 1 letter of 48 kept.
test('a compile waits for what is typed after Tab, box to box', LONG, async () => {
  const p = await book(1440);
  await p.getByRole('button', { name: 'loaf, open' }).click();
  await p.getByRole('button', { name: 'Edit what it is' }).click();
  await p.getByRole('button', { name: /^200.g/ }).click();
  const again = await reloaded(p);
  await p.getByRole('textbox', { name: 'Weight (grams)' }).fill('250');
  await (await named(p)).fill('');
  await slowly(p, 'a loaf of rye');
  await p.getByText('The page updates when you leave this box').waitFor(); // the weight's compile is done, and waits
  await p.keyboard.press('Tab');
  await slowly(p, WARM);
  assert.equal(await again(), false, 'the page is as it was');
  await holds(p, `A round brown loaf.${WARM}`);
  await p.close();
});

// Breaks (the same, older): a page's own box holding no compile, so a new thing's reloads it 1.7 s in: the letters before
// it lost, those after it in front.
test('a compile waits for what is typed in a page', LONG, async () => {
  const p = await book(1440);
  await p.getByRole('button', { name: 'Project' }).click();
  await sheet(p).getByRole('button', { name: '＋ Add something' }).click();
  await p.getByRole('button', { name: 'New item' }).click();
  await p.waitForFunction(() => document.activeElement?.tagName === 'TEXTAREA'); // its name's, its own compile done
  const again = await reloaded(p);
  await slowly(p, 'Rye store');
  await p.keyboard.press('Tab');
  const words = 'A dusty store, dark and narrow, with rye sacks along the wall.';
  await slowly(p, words);
  await holds(p, words);
  assert.equal(await again(), false);
  await p.close();
});

const LOAF = 'areas/hub/items/loaf.json';
const GATE = 'areas/fell_road/rooms/fell_gate.json';
/** The loaf a gram heavier on disk: a compile the page can only reload for. */
const heavier = () => {
  const loaf = file(LOAF);
  writeFileSync(join(cart, LOAF), JSON.stringify({ ...loaf, mass_grams: loaf.mass_grams + 1 }));
};
/** Opens the loaf's page, and its description's box, by its own press. */
const loaf = async (p: Page) => {
  await p.getByRole('button', { name: 'loaf, open' }).click();
  await p.getByRole('button', { name: /^A round brown loaf/ }).click();
  await described(p).waitFor();
};
const paused = (p: Page) => p.getByText('The page updates when you leave this box');

// Breaks (loka-mgcff.24, round 2): the cursor alone holding a compile, so a new thing's waits on its own untouched name; or
// Escape holding it for good, no box being left to let it go.
test('a compile waits for no untouched box, and Escape lets it go', LONG, async () => {
  const p = await book(1440);
  await loaf(p);
  await reloaded(p);
  heavier();
  await reload(p);
  if (!(await described(p).count())) await p.getByRole('button', { name: /^A round brown loaf/ }).click(); // prettier-ignore
  await described(p).focus();
  const again = await reloaded(p);
  await p.keyboard.type('Oh. ');
  heavier();
  await paused(p).waitFor();
  assert.equal(await again(), false);
  await p.keyboard.press('Escape');
  await reload(p);
  await p.close();
});

// Breaks (re-check of #987, S4): the field on an empty side taken for a search box, so a compile reloads the page under the
// name of the room it makes; or Escape leaving the cursor in it, so the compile waits for good.
test("a compile waits for a new room's name, until it is left", LONG, async () => {
  const p = await book(1440);
  const side = p.getByRole('button', { name: 'No exit south.' });
  const box = p.getByRole('textbox', { name: 'or a room by name' });
  for (const leave of ['Escape', 'elsewhere']) {
    await search(p, 'farm kitchen', /room/i);
    await side.click();
    const again = await reloaded(p);
    await slowly(p, 'The Cold');
    const gate = file(GATE); // another room's exit, in another editor
    gate.exits.east.to = gate.exits.east.to === 'the_fold' ? 'smithy' : 'the_fold';
    writeFileSync(join(cart, GATE), JSON.stringify(gate));
    await slowly(p, ' Store under the kitchen');
    await paused(p).waitFor();
    await slowly(p, ', dug by hand');
    await holds(p, 'The Cold Store under the kitchen, dug by hand');
    assert.equal(await again(), false, leave);
    if (leave === 'Escape') {
      await p.keyboard.press('Escape');
      assert.equal(await side.evaluate((n) => n === document.activeElement), true);
      assert.equal(await box.count(), 0);
    } else await box.blur();
    await reload(p);
  }
  await p.close();
});

// Breaks (the same): words typed and not saved out of sight after a reload, or the caret before them, so the next letter
// lands in front; or the box they are back in holding no compile; or a letter typed the moment the box is drawn left
// behind the caret, so the next lands before it (react-native-web's own effect); or a second reload, before the first has put
// the author back, leaving the caret at the end.
test('a reload puts the author back at the letter being typed', LONG, async () => {
  const p = await book(1440);
  await p.addInitScript(() => {
    const first = (e: Event) => {
      if (!(e.target as HTMLElement).matches('input, textarea')) return;
      document.removeEventListener('focusin', first);
      queueMicrotask(() => {
        e.target!.dispatchEvent(new KeyboardEvent('keydown', { key: 'X', bubbles: true }));
        document.execCommand('insertText', false, 'X');
      });
    };
    document.addEventListener('focusin', first);
  });
  await loaf(p);
  const typeIn = async (words: string) => {
    await p.keyboard.press('ControlOrMeta+a');
    await p.keyboard.type(words);
    for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowLeft');
    await p.reload();
    const back = words.slice(0, -4);
    await holds(p, `${back}X${words.slice(-4)}`);
    await p.keyboard.type('Y');
    await holds(p, `${back}XY${words.slice(-4)}`);
  };
  await typeIn('A dark loaf.'); // the Book's line
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Edit what it is' }).click();
  await p.getByRole('button', { name: /^2\d\d.g/ }).click();
  await p.getByRole('textbox', { name: 'Weight (grams)' }).focus();
  await typeIn('123456'); // a page's box
  await twice(p, 'loka-build-caret');
  await p.reload();
  await holds(p, '12XYX3456');
  heavier();
  await paused(p).waitFor();
  await p.close();
});

// Break (loka-mgcff.33): words landing in the box the author is in, a space after them, leave the cursor before the space.
for (const width of [1280, 390])
  test(
    `words that land with a space after them have the cursor after it: ${width}`,
    LONG,
    async () => {
      const p = await book(width);
      await p.getByRole('button', { name: 'Add', exact: true }).first().click();
      await p
        .getByRole('button', { name: /^Item (in|here)/ })
        .last()
        .click();
      await p.keyboard.type(`spaced tin ${width}`);
      await p.keyboard.press('Enter');
      await p.keyboard.type(`dull ${width} `);
      await p.getByRole('textbox', { name: 'Description', exact: true }).last().click();
      await holds(p, `dull ${width} `);
      await p.keyboard.type('and dented');
      await holds(p, `dull ${width} and dented`);
      await p.close();
      await quiet();
    },
  );

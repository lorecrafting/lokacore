// size: allow 322, one table of new pages, and one world booted for all that is typed into it
// npm run test:typing: what is typed straight after a press that opens a page with a box to write in
// (docs/system/book-ui.md "Author mode"; loka-mgcff.29). Real keys, with no wait for the page between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { book, cart, file, LONG, quiet, search, undo, until, unwrite } from './builder.ts'; // prettier-ignore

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
/** The new way's pane on a side of a room with no exit there: not one whose pane is open, which a press would shut. */
const side = async (p: Page) => {
  await search(p, 'farm kitchen', /room/i);
  await p.locator('[aria-label^="No exit"]:not([aria-expanded=true])').first().click();
};
const make = async (p: Page, thing: string) => {
  await p.keyboard.press('Meta+k');
  const box = p.getByRole('textbox', { name: 'Search names, words and commands' });
  await box.fill(thing);
  await p.getByTestId('loka-found').getByRole('button', { name: thing }).first().waitFor();
  await box.press('Enter');
};
const NEW: [thing: string, press: (p: Page) => Promise<unknown>, box: string][] = [
  ['item', (p) => add(p, /^Item (in|here)/), 'Name'],
  ['person', (p) => add(p, /^Person (in|here)/), 'Name'],
  ['rule', (p) => add(p, /^Rule/), 'text'],
  ['cutscene', (p) => add(p, /^Cutscene/), 'Page 1'],
  ['quest', (p) => make(p, 'New quest'), 'Name'],
  ['room, from the Project page', (p) => make(p, 'New room'), 'Name'],
  [
    'conversation',
    async (p) => {
      await search(p, 'hob', /person/i);
      await p.getByRole('button', { name: 'Edit who they are' }).waitFor();
      await add(p, /^Conversation/);
    },
    'They say',
  ],
  [
    'room, by its button on an empty side',
    async (p) => (await side(p), p.getByRole('button', { name: 'New room', exact: true }).click()),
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

/** The line after the name, of a page that has one unwritten; Tab from what they say goes to the answer's words. */
const NEXT: Record<string, string> = {
  item: 'Description',
  person: 'Description',
  room: 'Description',
};
/** Whether a file of the world holds just `said` (a pattern) in one of its fields, or on lines of their own. */
const wrote = (said: string) =>
  readdirSync(cart, { recursive: true, encoding: 'utf8' }).some(
    (f) =>
      /\.\w+$/.test(f) &&
      !f.startsWith('checkpoints') &&
      new RegExp(`(^|")${said}("|$)`, 'm').test(read(f) ?? ''),
  );
// Breaks (loka-mgcff.29): what is typed after Enter or Tab put into the box just left, its name then two phrases in one; not in
// the page's next line; or, where the page has none, written somewhere else. Straight on, and with the page open a while.
for (const [w, width] of [1280, 390].entries())
  test(`a second phrase goes to the next line, never the name, at ${width}`, LONG, async () => {
    const p = await book(width);
    const nowhere: string[] = [];
    for (const [i, [thing, press, box]] of NEW.slice(0, -1).entries())
      for (const [k, key] of ['Enter', 'Tab'].entries()) {
        const wait = [0, 1500, 6000][(i + k + 2 * w) % 3]!; // each thing with each of them, over the two widths
        const [n, why] = [`${w}${i}${k}`, `${thing}, ${key} after ${wait} ms`];
        await search(p, 'crossroads inn', /room/i);
        await press(p);
        await p.waitForTimeout(wait);
        await p.keyboard.type(`alpha ${n}`);
        await p.keyboard.press(key);
        await p.keyboard.type(`beta ${n}`);
        const next = key === 'Tab' && box === 'They say' ? 'Words' : NEXT[thing.split(',')[0]!];
        if (next) await holds(p, next, `beta ${n}`, why);
        else if (key === 'Enter' && box !== 'Name')
          await holds(p, box, `alpha ${n}\nbeta ${n}`, why);
        else nowhere.push(`beta ${n}`);
        await p.waitForFunction(() => document.activeElement!.id !== 'loka-ahead');
        await p.evaluate(() => (document.activeElement as HTMLElement).blur());
        const both = key === 'Enter' && box !== 'Name' ? `(\\\\n|\\n)beta ${n}` : '';
        await until(() => wrote(`alpha ${n}${both}`), why);
        if (next) await until(() => wrote(`beta ${n}`), why);
      }
    assert.deepEqual(
      nowhere.filter((said) => world().includes(said)),
      [],
    );
    await p.close();
  });

const [COT, OIL] = ['areas/homestead/items/cot_2.json', 'areas/magic/liquids/oil.json'];
// Breaks (loka-mgcff.29, B and C): Enter or Tab in a line of Checks' walk that stays on "1 of 3", or goes to a button of
// the page, a space pressing it; and the next line's words lost.
for (const width of [1280, 390])
  test(`Checks' walk goes on by Enter and by Tab, at ${width}`, LONG, async () => {
    const back = unwrite([
      [COT, ['name'], ['description']],
      [OIL, ['name']],
    ]);
    const p = await book(width);
    try {
      const checks = p.getByRole('button', { name: /^Checks( \d+)?$/ });
      await checks.first().click();
      await p.getByRole('button', { name: /^Write all / }).click();
      await holds(p, 'Name', '', 'the first line');
      // a slow save: Tab finds the name still being written
      await p.route(
        '**/__author/change',
        async (r) => (await p.waitForTimeout(1500), r.continue()),
      );
      const type = (words: string) => p.keyboard.type(words, { delay: 60 });
      await type('a tin whistle');
      await p.keyboard.press('Enter');
      await type('Cold, and dented.');
      await p.keyboard.press('Tab');
      await type('lamp oil');
      await holds(p, 'Name', 'lamp oil', 'the third line');
      await p.getByText('3 of 3', { exact: true }).waitFor();
      await p.keyboard.press('Enter');
      const { name, description } = file(COT);
      assert.deepEqual([name, description], [{ prose: 'a tin whistle' }, { prose: 'Cold, and dented.' }]); // prettier-ignore
      await until(() => file(OIL).name.prose === 'lamp oil', 'the last line saved');
    } finally {
      await p.close();
      await quiet();
      back();
    }
  });

/** The Item row of the page's Add, pressed by Enter. */
const enterItem = async (p: Page) => {
  await p.getByRole('button', { name: 'Add', exact: true }).first().click();
  const row = p.getByRole('button', { name: /^Item (in|here)/ }).last();
  // it takes no focus while the page rises
  do await row.focus();
  while (!(await row.evaluate((e) => e === document.activeElement)));
  await p.keyboard.press('Enter');
};
// Breaks (loka-mgcff.29): the press's own second Enter or Space written, or pressing again; Enter not going from the name
// to the description; a pasted or a composed letter lost.
test('a second Enter, a paste, é and Enter from the name, as a page opens', LONG, async () => {
  const p = await book(1280);
  await enterItem(p);
  await p.keyboard.press('Enter');
  await p.keyboard.press('Space');
  await p.keyboard.insertText('old caf');
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Input.imeSetComposition', { text: '´', selectionStart: 1, selectionEnd: 1 });
  await cdp.send('Input.insertText', { text: 'é' });
  await p.keyboard.press('Enter');
  await p.keyboard.type('Dented tin.', { delay: 60 });
  await holds(p, 'Description', 'Dented tin.', 'Enter from the name');
  const name = p.getByRole('textbox', { name: 'Name', exact: true }).last();
  assert.equal(await name.inputValue(), 'old café');
  await p.close();
});

// Breaks (loka-mgcff.29): the box off sight handed over with an é half typed, which is lost; an item
// asked for while the last one's name and description save not made; or Enter as the last press before the page comes leaving the cursor
// nowhere.
test('an é half typed as a page opens, and an Enter just before', LONG, async () => {
  const p = await book(1280);
  const made = p.waitForResponse('**/__author/new');
  await enterItem(p);
  await p.keyboard.insertText('old caf');
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Input.imeSetComposition', { text: '´', selectionStart: 1, selectionEnd: 1 });
  await made;
  await p.waitForTimeout(1000); // the page is up
  await cdp.send('Input.insertText', { text: 'é' });
  await p.keyboard.type('s', { delay: 60 });
  await holds(p, 'Name', 'old cafés', 'the name');

  // the name is still being saved, and the description waits for that, as the next is asked for
  let answer = () => {};
  const typed = new Promise<void>((done) => (answer = done));
  await p.route('**/__author/change', async (r) => (await typed, await r.continue()));
  await p.keyboard.press('Tab');
  await p.keyboard.type('Dented.');
  await holds(p, 'Description', 'Dented.', 'Tab from the name');
  await enterItem(p);
  await p.keyboard.type('a tin');
  await p.keyboard.press('Enter');
  answer();
  await holds(p, 'Description', '', 'Enter from the name');
  await p.close();
});

// Breaks (loka-mgcff.29): the words typed for an item the server refuses, lost; or the cursor nowhere, so a second try is a hunt.
test('what is typed for an item that is refused is there on the second press', LONG, async () => {
  const p = await book(1280);
  const [was, refused] = [world(), '**/__author/new'];
  let answer = () => {};
  const typed = new Promise<void>((done) => (answer = done));
  await p.route(refused, async (r) => {
    await typed;
    await r.fulfill({ status: 400, json: { error: 'refused here' } });
  });
  await enterItem(p);
  await p.keyboard.type('a tin', { delay: 5 });
  answer();
  await p.getByRole('alert').filter({ visible: true }).waitFor();
  assert.equal(world(), was, 'nothing made');
  await p.unroute(refused);
  await p.keyboard.press('Enter');
  await p.keyboard.type(' whistle', { delay: 60 });
  await holds(p, 'Name', 'a tin whistle', 'the second press');
  await p.close();
});

// Breaks (loka-mgcff.29): the words typed before Escape not on the page that then comes; or those of a refused quest given to
// the person made after it.
test('words left before their page comes are on it, and on no other', LONG, async () => {
  const p = await book(1280);
  let answer = () => {};
  const left = new Promise<void>((done) => (answer = done));
  const route = '**/__author/new';
  await p.route(route, async (r) => (await left, await r.continue()));
  await make(p, 'New quest');
  await p.keyboard.type('a tin');
  await p.keyboard.press('Escape');
  answer();
  const name = p.getByRole('textbox', { name: 'Name', exact: true }).last();
  await name.waitFor();
  assert.equal(await name.inputValue(), 'a tin');

  await p.unroute(route);
  await p.route(route, (r) => r.fulfill({ status: 400, json: { error: 'refused here' } }));
  await make(p, 'New quest');
  await p.keyboard.type('Old debts');
  await p.getByRole('alert').filter({ visible: true }).waitFor();
  await p.unroute(route);
  await make(p, 'New person');
  await holds(p, 'Name', '', "the person's name");
  await p.close();
});

// Breaks (loka-mgcff.29): the compile a new page kept back coming as the author types in Search, its reload emptying that, or
// leaving it with names alone.
test('what is searched for straight from a new page is kept over its reload', LONG, async () => {
  const p = await book(1280);
  await enterItem(p);
  await holds(p, 'Name', '', 'the new page');
  const loaded = p.waitForEvent('load');
  const asked: string[] = []; // since the reload
  p.on('framenavigated', () => void (asked.length = 0));
  p.on('request', (r) => void (r.url().includes('/find?q=') && asked.push(r.url())));
  await p.keyboard.press('ControlOrMeta+k');
  await p.keyboard.type('farm kit', { delay: 60 });
  await loaded;
  const box = p.getByRole('textbox', { name: 'Search names, words and commands' });
  await p.waitForFunction(() => document.activeElement?.ariaLabel?.startsWith('Search names'));
  await until(() => asked.length > 0, 'the words searched again');
  await p.keyboard.type('chen');
  assert.equal(await box.inputValue(), 'farm kitchen');
  await p.close();
});

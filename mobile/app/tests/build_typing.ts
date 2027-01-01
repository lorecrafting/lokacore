// size: allow 450, one table of new pages, and one world booted for all that is typed into it
// npm run test:typing, test:pages, test:phrases: what is typed straight after a press that opens a page with a box to write in
// (docs/system/build/README.md; loka-mgcff.29). Real keys, with no wait for the page between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { book, cart, file, LONG, quiet, search, sheet, slowed, twice, undo, until, unwrite, working } from './builder.ts'; // prettier-ignore

const read = (f: string) => {
  try {
    return readFileSync(join(cart, f), 'utf8');
  } catch {
    return undefined; // an Undo took it since it was listed
  }
};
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

// The walk's cases come first: it goes to every unwritten line of the world, and the others leave some.
const [COT, OIL] = ['areas/homestead/items/cot_2.json', 'areas/magic/liquids/oil.json'];
/** Checks' walk, on its first line. */
const walks = async (p: Page) => {
  await p.getByRole('button', { name: /^Checks( \d+)?$/ }).first().click(); // prettier-ignore
  await p.getByRole('button', { name: /^Write (all|both)\b/ }).click();
  await holds(p, 'Name', '', 'the first line');
};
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
      await walks(p);
      // a slow save: Tab finds the name still being written
      await slowed(p, '**/__author/change', 1500);
      const type = (words: string) => p.keyboard.type(words, { delay: 60 });
      await type('a tin whistle');
      await p.keyboard.press('Enter');
      await type('Cold, and dented.');
      await p.keyboard.press('Tab');
      await type('lamp oil');
      await p.keyboard.press('Enter');
      await type(' Slow to burn.'); // there is no fourth: it goes nowhere
      await until(() => file(OIL).name.prose === 'lamp oil', 'the last line saved');
      assert.deepEqual([file(COT).name, file(COT).description], [{ prose: 'a tin whistle' }, { prose: 'Cold, and dented.' }]); // prettier-ignore
      await quiet();
      assert.ok(!world().includes('Slow to burn') && file(OIL).name.prose === 'lamp oil', 'after the last line'); // prettier-ignore
      const boxes = p.locator('textarea').evaluateAll((all) => all.map((b) => (b as HTMLTextAreaElement).value)); // prettier-ignore
      assert.ok(!(await boxes).join().includes('Slow'), 'kept in no box');
    } finally {
      await p.close();
      await quiet();
      back();
    }
  });

// Breaks (loka-mgcff.29; review of #991, N2): a line of the walk that is refused joined by the words meant for the next, or those
// lost.
test('a refused line of the walk keeps to its own words', LONG, async () => {
  const back = unwrite([[COT, ['name'], ['description']]]);
  const p = await book(1280);
  const named = () => file(COT).name.prose;
  try {
    const change = '**/__author/change';
    await p.route(change, (r) => r.fulfill({ status: 400, json: { error: 'refused here' } }));
    await walks(p);
    await p.keyboard.type('a tin');
    await p.keyboard.press('Enter');
    await p.keyboard.type('Cold and dented.', { delay: 60 });
    await holds(p, 'Name', 'a tin', 'the refused name');
    await p.unroute(change);
    await p.keyboard.press('Enter');
    await holds(p, 'Description', 'Cold and dented.', 'the next line');
    assert.equal(named(), 'a tin');
  } finally {
    await p.close();
    await quiet();
    back();
  }
});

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
  for (const [k, key] of ['Enter', 'Tab'].entries())
    test(`a second phrase goes to the next line by ${key}, at ${width}`, LONG, async () => {
      const nowhere: string[] = [];
      for (const [i, [thing, press, box]] of NEW.slice(0, -1).entries()) {
        const wait = [0, 1500, 6000][(i + k + 2 * w) % 3]!; // each thing with each of them, over the two widths
        const [n, why] = [`${w}${i}${k}`, `${thing}, ${key} after ${wait} ms`];
        const p = await book(width);
        await press(p);
        await p.waitForTimeout(wait);
        await p.keyboard.type(`alpha ${n}`);
        await p.keyboard.press(key);
        await p.keyboard.type(`beta ${n}`);
        const next = key === 'Tab' && box === 'They say' ? 'Words' : NEXT[thing.split(',')[0]!];
        const both = key === 'Enter' && box !== 'Name';
        if (next) await holds(p, next, `beta ${n}`, why);
        else if (both) await holds(p, box, `alpha ${n}\nbeta ${n}`, why);
        else nowhere.push(`beta ${n}`);
        await p.waitForFunction(() => document.activeElement!.id !== 'loka-ahead');
        await p.evaluate(() => (document.activeElement as HTMLElement).blur());
        await until(() => wrote(`alpha ${n}${both ? `(\\\\n|\\n)beta ${n}` : ''}`), why);
        if (next) await until(() => wrote(`beta ${n}`), why);
        await p.close();
      }
      assert.deepEqual(
        nowhere.filter((said) => world().includes(said)),
        [],
      );
    });

/** The quest on the page has a time limit. */
const limited = (was: string) =>
  readdirSync(join(cart, 'quests')).some(
    (f) => !was.includes(f) && JSON.parse(read(`quests/${f}`) ?? '{}').deadline,
  );
// Breaks (loka-mgcff.29; review of #991, B2): the second of two presses made close together lost: the compile's reload
// comes between them, or the page still writes over the file as it was before the name, or the name is still being saved;
// or, on a phone, what the strip says coming and going under the press, and the page moving with it.
for (const width of [1280, 390])
  test(`the second of two presses is not lost, at ${width}`, LONG, async () => {
    const p = await book(width);
    let compiled = false;
    p.on('websocket', (ws) =>
      // Metro sends a short one for each change; the one with the new game in it is long
      ws.on('framereceived', (f) => void (compiled ||= f.payload.length > 1e5)),
    );
    await p.reload(); // its sockets are heard from here on
    for (const slow of [true, false]) {
      await p.getByRole('button', { name: 'Add', exact: true }).first().waitFor();
      const was = readdirSync(join(cart, 'quests')).join();
      const tall = () => p.getByTestId('loka-news').evaluate((e) => e.offsetHeight);
      const before = await tall();
      await make(p, 'New quest');
      await p.keyboard.type('An old debt');
      await holds(p, 'Name', 'An old debt', 'the new quest');
      await p.getByText('The page updates when you leave this box').waitFor();
      assert.equal(await tall(), before, 'what the strip says as a box is typed in moves the page');
      // the page the reload brings is a while in coming, and takes no press till then
      await (slow ? slowed(p, '**/__author/change', 1500) : slowed(p, /\.bundle/, 6000));
      compiled = false;
      const press = (name: string) => sheet(p).getByRole('button', { name, exact: true }).first();
      await press('＋ Add to it').click(); // leaves the name, which is saved, and so compiled
      let at = (await press('Time limit').boundingBox())!;
      if (!slow) at = await working(p, 'Time limit', () => compiled).catch(() => at); // the page may go
      const loaded = p.waitForEvent('load');
      await p.mouse.click(at.x + at.width / 2, at.y + at.height / 2); // a hand waits for no page
      const when = slow ? 'as the name saves' : 'as the compile comes';
      await until(() => limited(was), `the time limit, ${when}`);
      await loaded; // and the page plays it, once the hand rests
      await quiet();
      await p.unrouteAll();
    }
    await p.close();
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
const anew = (p: Page) => p.waitForSelector('.before', { state: 'detached' });
const saved = (words: string) => until(() => world().includes(words), 'its save');
// Breaks (loka-mgcff.29): the press's own second Enter or Space written, or pressing again; Enter not going from the first name
// to the description, or going there from one only changed; a pasted or a composed letter lost; or a box come back to with its
// cursor moved to the end, a reload since or not.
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
  await p.keyboard.press('ControlOrMeta+A');
  await p.keyboard.press('Delete'); // a line to write after the name, which has words now: Enter only saves it
  await name.focus();
  await p.keyboard.type('s');
  await p.evaluate(() => document.body.classList.add('before'));
  await p.keyboard.press('Enter');
  await until(() => world().includes('old cafés'), 'the changed name');
  assert.equal(await p.evaluate(() => !document.activeElement?.matches('input, textarea')), true, 'left'); // prettier-ignore
  await anew(p); // its update takes the box, and a key pressed then
  await p.getByRole('textbox', { name: 'Description', exact: true }).last().focus(); // not come back to since
  for (const [words, said, between] of [
    ['my ', 'my old cafés'],
    ['dear ', 'my dear old cafés', () => saved('my old cafés').then(() => anew(p))], // drawn anew by its save
    ['fine ', 'my dear fine old cafés', () => saved('my dear old cafés').then(() => p.reload())], // as a compile's
  ] as const) {
    await name.focus();
    if (!between) await p.keyboard.press('Home');
    await name.evaluate((box) => box.classList.add('before'));
    await name.blur();
    await between?.();
    await name.focus();
    await p.keyboard.type(words);
    assert.equal(await name.inputValue(), said, 'the cursor where it was');
  }
  await p.close();
});

// Breaks (loka-mgcff.29): the box off sight handed over with an é half typed, which is lost; an item
// asked for while the last one's name saves not made, or what was typed for that one's description lost; or Enter as the last press before the page comes leaving the cursor
// nowhere.
test('an é half typed as a page opens, and an Enter just before', LONG, async () => {
  const p = await book(1280);
  const made = p.waitForResponse('**/__author/new');
  await enterItem(p);
  await p.keyboard.insertText('new caf');
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Input.imeSetComposition', { text: '´', selectionStart: 1, selectionEnd: 1 });
  await made;
  await p.waitForTimeout(1000); // the page is up
  await cdp.send('Input.insertText', { text: 'é' });
  await p.keyboard.type('s', { delay: 60 });
  await holds(p, 'Name', 'new cafés', 'the name');

  // the name is still being saved, and the description waits for that, as the next is asked for
  let answer = () => {};
  const typed = new Promise<void>((done) => (answer = done));
  await p.route('**/__author/change', async (r) => (await typed, await r.continue()));
  await p.keyboard.press('Tab');
  await p.keyboard.type('Dented.');
  await enterItem(p);
  await p.keyboard.type('a tin');
  await p.keyboard.press('Enter');
  answer();
  await holds(p, 'Description', '', 'Enter from the name');
  await until(() => wrote('a tin'), 'the second name');
  await quiet();
  await search(p, 'new cafés', /item/i);
  await p.waitForFunction(() =>
    [...document.querySelectorAll('textarea')].some((b) => b.value === 'Dented.'),
  ); // left while the name saved
  await p.close();
});

// Breaks (loka-mgcff.29): the words typed for an item the server refuses, before or after its answer, lost; a Space
// among them pressing for it again; or the cursor nowhere, so a second try is a hunt, or taken from a second try made at once.
// Its first name refused, and the cursor in the next box, not back in it.
test('what is typed for an item that is refused is there on the next press', LONG, async () => {
  const p = await book(1280);
  const [was, refused] = [world(), '**/__author/new'];
  const { promise: typed, resolve: answer } = Promise.withResolvers<void>();
  await p.route(refused, async (r) => {
    await typed;
    await r.fulfill({ status: 400, json: { error: 'refused here' } });
  });
  let asked = 0;
  p.on('request', (q) => void (asked += +q.url().endsWith('/__author/new')));
  await enterItem(p);
  await p.keyboard.type('a tin', { delay: 5 });
  answer();
  await p.keyboard.type(' box of old', { delay: 90 }); // the refusal comes, and a Space would press the row again
  await p.getByRole('alert').filter({ visible: true }).waitFor();
  assert.equal(world(), was, 'nothing made');
  await p.waitForTimeout(1500); // a pause: the cursor is back on the row
  assert.equal(asked, 1, 'asked for once');
  const said = p.waitForResponse(refused);
  await p.keyboard.press('Enter');
  await said;
  await p.unroute(refused);
  await p.route(refused, async (r) => (await p.waitForTimeout(2500), await r.continue()));
  const row = p.getByRole('button', { name: /^Item (in|here)/ }).last();
  await row.evaluate((e: HTMLElement) => (e.focus(), e.click())); // before the pause that gives the cursor back
  await p.keyboard.type(' whistles', { delay: 60 });
  await p.waitForTimeout(1200);
  await p.keyboard.type(' and bells', { delay: 60 });
  await holds(p, 'Name', 'a tin box of old whistles and bells', 'the next press');

  const change = '**/__author/change';
  await p.route(change, (r) => r.fulfill({ status: 400, json: { error: 'refused here' } }));
  await p.keyboard.press('Tab');
  await p.keyboard.type('Dented.', { delay: 60 });
  await holds(p, 'Name', 'a tin box of old whistles and bells', 'the refused name');
  await p.unroute(change);
  await p.keyboard.press('Tab');
  await holds(p, 'Description', 'Dented.', 'the words after it');
  await p.close();
});

// Breaks (loka-mgcff.29): the words typed before Escape not on the page that then comes, or the cursor before them; or
// those of a refused quest given to the person made after it; or the first, once on their page, still kept for its Add.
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
  await name.focus(); // by no press, which would put the caret where it lands
  await p.keyboard.type(' whistle');
  assert.equal(await name.inputValue(), 'a tin whistle', 'the cursor after them');
  await p.unroute(route);
  await p.route(route, (r) => void setTimeout(() => void r.fulfill({ status: 400 }), 1000)); // once typed
  await make(p, 'New quest');
  await p.keyboard.type('Old debts');
  assert.equal(await p.locator(':focus').inputValue(), 'Old debts', 'not after the first ones');
  await p.getByRole('alert').filter({ visible: true }).waitFor();
  await p.unroute(route);
  await make(p, 'New person');
  await holds(p, 'Name', '', "the person's name");
  await p.close();
});

// Breaks (loka-mgcff.29): the compile a new page kept back coming as the author types in Search, its reload emptying that, or
// leaving it with names alone; or a second reload, before the first has drawn the field, emptying it.
test('what is searched for straight from a new page is kept over its reload', LONG, async () => {
  const p = await book(1280);
  await enterItem(p);
  await holds(p, 'Name', '', 'the new page');
  const loaded = p.waitForEvent('load');
  await twice(p, 'loka-build-sought');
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

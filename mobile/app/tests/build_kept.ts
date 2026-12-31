// size: allow 450, one case for each way typed words were lost, over one page set-up
// npm run test:unsaved: what is typed is kept, in whichever place its field is drawn (docs/system/build/README.md).
// Real keys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from 'playwright';
import { book, cart, file, LONG, quiet, search, sheet, slowed, until } from './builder.ts';
import { add, box, has, press, STEPS, type } from './unsaved.ts';

// What Hob is called asleep: on Hob's own page in the Book, and on Hob's Build page over it.
const asleep = () => file('text.json')['npc.hob.short_asleep'] as string;
/** Another program's words for it. */
const outside = (words: string) => {
  const at = join(cart, 'text.json');
  writeFileSync(
    at,
    readFileSync(at, 'utf8').replace(JSON.stringify(asleep()), JSON.stringify(words)),
  );
};
const inBook = async (p: Page) => {
  await p.getByRole('button', { name: 'Hob, open' }).click();
  for (const name of ['Edit who they are', asleep()])
    await p.getByRole('button', { name, exact: true }).last().click();
  const text = p.getByTestId('loka-book').getByRole('textbox');
  await text.waitFor();
  return text;
};
const onTheBuildPage = async (p: Page) => {
  await search(p, 'Hob', /person/i);
  const text = p.getByRole('dialog').getByRole('textbox');
  await text.waitFor();
  return text;
};
const BLANK = [1274, 400] as const; // the window's right edge: nothing to press there

// Break (loka-ajh8r): each copy of the box remembers by itself what the words were typed over: the one drawn since the outside
// change offers `Save`, which writes over that unasked. Or the reload between forgets it.
test("words typed in the Book ask on the thing's Build page too", LONG, async () => {
  const p = await book(1280);
  await inBook(p);
  await p.keyboard.press('End');
  await type(p, ' mine');
  const mine = `${asleep()} mine`;
  outside('Hob, snoring');
  await quiet();
  for (const again of [false, true]) {
    if (again) await p.reload();
    else await onTheBuildPage(p);
    const asks = p.getByRole('dialog').getByRole('alert');
    await asks.waitFor();
    assert.match((await asks.textContent())!, /Hob, snoring.*Keep mine/);
    assert.equal(await p.getByRole('dialog').getByRole('textbox').inputValue(), mine);
  }
  await p.getByRole('dialog').getByRole('button', { name: 'Keep mine' }).click();
  await until(() => asleep() === mine, 'mine, once asked for');
  await p.close();
  await quiet();
});

// Break (loka-ajh8r): words refused on the Build page are not in the Book's copy of their box: a letter typed there is saved with
// the words of the file, and the author's own are gone, unsaid.
test("words refused on a thing's Build page are in the Book's box too", LONG, async () => {
  const p = await book(1280);
  const text = await inBook(p);
  const its = await onTheBuildPage(p);
  await its.click();
  await p.keyboard.press('ControlOrMeta+a');
  await type(p, 'Hob, dozing');
  await p.route(
    '**/__author/change',
    async (r) => {
      outside('Hob, out cold');
      const refused = await r.fetch();
      while ((await text.inputValue()) !== 'Hob, out cold') await p.waitForTimeout(20); // theirs is read
      await r.fulfill({ response: refused });
    },
    { times: 1 },
  );
  await p.mouse.click(...BLANK);
  const asks = (at: Locator) => at.getByRole('alert').filter({ hasText: 'Hob, out cold' });
  await asks(p.getByRole('dialog')).waitFor();
  await p
    .getByRole('dialog')
    .getByRole('button', { name: /^Back to/ })
    .click();
  await text.click();
  await p.keyboard.press('End');
  await type(p, '!');
  await p.mouse.click(...BLANK);
  assert.equal(await text.inputValue(), 'Hob, dozing!');
  await asks(p.getByTestId('loka-book')).getByRole('button', { name: 'Keep mine' }).click();
  await until(() => asleep() === 'Hob, dozing!', 'mine, once asked for');
  await p.close();
  await quiet();
});

/** The author server answers this page no more, till it is read anew. A route would not do: a reload refuses what waits there. */
const unanswered = (p: Page, refused = false) =>
  p.evaluate((no) => {
    globalThis.fetch = () => (no ? Promise.reject(new TypeError('cut')) : new Promise(() => {}));
  }, refused);
// Break (loka-kl6f7, formwrite.ts `sends`): words left and still being saved are in no box and not in the file once the page is read
// anew.
test('words still being saved outlast a reload', LONG, async () => {
  const p = await book(1280);
  const text = await inBook(p);
  await p.keyboard.press('End');
  await type(p, ', cut off');
  const words = `${asleep()}, cut off`;
  await unanswered(p);
  await p.mouse.click(...BLANK);
  await p.reload();
  await text.filter({ hasText: words }).waitFor();
  await p.getByRole('button', { name: 'Save', exact: true }).click();
  await until(() => asleep() === words, words);
  await p.close();
  await quiet();
});

/** A letter being composed keeps the words typed after an Add from going over to their box. */
const composing = (p: Page) =>
  p.evaluate(() => document.activeElement!.dispatchEvent(new Event('compositionstart')));
// Break (roomedit.tsx `runNew`): an Add of a room's detail taken for the room's own of that name pressed again: refused, unmade.
test("an Add of a room's detail is not the room's own pressed again", LONG, async () => {
  const p = await book(1280);
  await search(p, 'Drill Yard', /room/i);
  await press(p, 'Detail: bench');
  await sheet(p).getByRole('button', { name: 'bench', exact: true }).waitFor();
  for (const menu of await sheet(p).getByRole('button', { name: 'Add…', exact: true }).all())
    await menu.click();
  const others = sheet(p).getByRole('button', { name: /^Other descriptions/ });
  const yard = () => file('areas/combat/rooms/drill_yard.json');
  await others.last().click();
  await composing(p);
  await until(() => !!yard().variants, "the room's own");
  await quiet();
  await others.first().evaluate((b: HTMLElement) => b.click());
  await until(() => !!yard().details.bench.variants, "the detail's");
  await p.close();
  await quiet();
});
// Break (roomedit.tsx `runNew`): the first line of a list, made with that list, not known for the same Add's: a second is added.
test('a first step added is what the same Add pressed again is for', LONG, async () => {
  const p = await book(1280);
  await STEPS.answer!(p, 1280);
  await quiet();
  const boxes = sheet(p).locator('textarea');
  const were = await boxes.count();
  for (const word of ['gong', '']) {
    await sheet(p).getByRole('button', { name: 'Add step', exact: true }).first().click(); // the new answer's, with no list yet
    await press(p, 'show text');
    if (!word) break;
    await composing(p);
    await type(p, word);
    await boxes.nth(were).waitFor(); // the step's own
    await quiet();
  }
  await p.getByText('another change was still saving').filter({ visible: true }).waitFor();
  await p.close();
  await quiet();
});

// Break (ahead.ts `writesIn`): on a thing's own page a box typed in is not seen to have words not saved: those of an Add land,
// and the box is left half typed. Or a box the cursor only rests in holds them back.
test("words of an Add wait for the box typed in on a thing's own page", LONG, async () => {
  const p = await book(1280);
  const text = (await inBook(p)).first();
  await slowed(p, '**/__author/change', 1500);
  await p.getByRole('button', { name: 'Add other name', exact: true }).last().click();
  await type(p, 'the smith');
  await text.click();
  await p.keyboard.press('End');
  await text.evaluate((b) => b.addEventListener('blur', () => (b.title = 'left')));
  for (const letter of ' and dreaming of the sea') {
    await p.keyboard.type(letter);
    await p.waitForTimeout(200);
  }
  const names = () => file('areas/hub/npcs/hob.json').name_variants.length;
  assert.equal(names(), 2, 'the Add went through meanwhile');
  assert.equal(await text.getAttribute('title'), null, 'the cursor stayed');
  await p.mouse.click(...BLANK);
  await until(() => /and dreaming of the sea$/.test(asleep()), 'every letter');
  await until(() => !!has('the smith').length, "and the Add's");
  await quiet(); // the page's reload for it
  await p.getByRole('button', { name: 'Add other name', exact: true }).last().click();
  await type(p, 'the tinker');
  await text.click(); // and types nothing there
  await until(() => !!has('the tinker').length, 'saved, the cursor only resting in another box');
  await p.close();
  await quiet();
});

// The rest: what the box off sight keeps (ahead.ts `typeNew`), each break one no older case fails on.
const conversation = async () => {
  const p = await book(1280);
  await STEPS.answer!(p, 1280);
  return p;
};
const answer = async (p: Page, words: string) => {
  await type(p, words);
  await p.mouse.click(...BLANK);
  await until(() => !!has(words).length, words);
  await quiet();
};

// Break (`back`): the same Add, pressed once the first one's box has its words, still taken for the first pressed again.
test('an Add pressed again once its words are in their box adds another', LONG, async () => {
  const p = await book(1280);
  await STEPS.rule!(p, 1280);
  await type(p, 'gong');
  await sheet(p).locator('textarea:focus').waitFor(); // they are in their box, and the cursor
  await press(p, 'Add step');
  await press(p, 'show text');
  await answer(p, 'bell');
  assert.deepEqual(file(has('"bell"')[0]!).steps.map((s: any) => s.text.prose), ['~', 'gong', 'bell']); // prettier-ignore
  await p.close();
  await quiet();
});

// Break (`keptFor`): words typed for a box that has a draft go in short of a letter, theirs or the draft's.
test('words typed for a box with words not saved go after them', LONG, async () => {
  const p = await book(1280);
  await add(p, /^Item (in|here)/);
  const text = box(p, 'Description');
  await text.waitFor();
  await quiet();
  await p.route('**/__author/change', (r) => r.abort(), { times: 1 });
  await text.click();
  await type(p, 'dull');
  await p.mouse.click(...BLANK);
  await p.getByText('Not saved.').first().waitFor();
  await slowed(p, '**/__author/change', 1500);
  await box(p, 'Name').click();
  await type(p, 'eta tin');
  await p.keyboard.press('Enter');
  await type(p, 'grey');
  await p.mouse.click(...BLANK); // before the name is written
  await p.reload();
  await p.locator('textarea', { hasText: 'dullgrey' }).waitFor();
  await p.close();
  await quiet();
});

// Breaks (`answer`, `onblur`): the cursor not given back to an Add that was refused; or the words typed after it hold every later
// update back, as if they still had to land.
test('a refused Add takes the cursor back, and its words hold back no update', LONG, async () => {
  const p = await conversation();
  await answer(p, 'iota');
  await p.route('**/__author/change', (r) => r.abort(), { times: 1 });
  await press(p, 'Add answer');
  await type(p, 'kappa');
  await p.getByRole('alert').first().waitFor();
  await sheet(p).locator('button:focus, [role=button]:focus').waitFor({ timeout: 5000 });
  const loaded = p.waitForEvent('load', { timeout: 40_000 });
  const loaf = join(
    cart,
    has('"mass_grams"').find((f) => /loaf/.test(f))!,
  );
  writeFileSync(loaf, readFileSync(loaf, 'utf8').replace('"mass_grams": ', '"mass_grams": 1'));
  await loaded;
  await p.close();
  await quiet();
});

// Break (loka-ajh8r, `discardField`): another field's question answered while the name saves: its box has the old words again, and what
// is typed after them is saved over the new.
test('a field discarded leaves the words typed in another', LONG, async () => {
  const OILSKIN = 'areas/fell_road/items/oilskin.json';
  const p = await book(1280);
  await search(p, 'oilskin', /Fell/);
  for (const name of ['Edit what it is', 'Everything else', 'All settings', 'Weight (grams): 500'])
    await press(p, name);
  await sheet(p).getByRole('textbox').first().click();
  await p.keyboard.press('ControlOrMeta+a');
  await type(p, '600');
  writeFileSync(
    join(cart, OILSKIN),
    readFileSync(join(cart, OILSKIN), 'utf8').replace('"mass_grams": 500', '"mass_grams": 700'),
  );
  await sheet(p).getByRole('alert').waitFor();
  await press(p, 'Name: an oilskin coat');
  const name = sheet(p).getByRole('textbox', { name: 'Name', exact: true });
  await name.click();
  await p.keyboard.press('ControlOrMeta+a');
  await type(p, 'mine');
  await slowed(p, '**/__author/change', 3000);
  await press(p, 'Take theirs');
  await sheet(p).getByRole('alert').waitFor({ state: 'detached' });
  await name.click();
  await p.keyboard.press('End');
  await type(p, ' too');
  await p.mouse.click(...BLANK);
  await until(() => has('mine too').length > 0, 'what was typed, and what was typed on');
  assert.equal(file(OILSKIN).mass_grams, 700);
  await p.close();
  await quiet();
});

// Break (`back`): letters typed for an Add and deleted again, once it is refused, are in the next one's box.
test('letters deleted again are not there on the press after a refusal', LONG, async () => {
  const p = await conversation();
  await answer(p, 'iota');
  const { promise: deleted, resolve: refuse } = Promise.withResolvers<void>();
  await p.route('**/__author/change', async (r) => (await deleted, await r.abort()), { times: 1 });
  await press(p, 'Add answer');
  await type(p, 'gone');
  await p.mouse.click(...BLANK);
  await press(p, 'Add answer'); // the cursor back after them
  for (const _ of 'gone')
    // The keyboard's key, not the Book's label.
    // ast-grep-ignore: mobile-book-labels
    await p.keyboard.press('Backspace');
  refuse();
  await p.getByRole('alert').first().waitFor();
  await p.waitForTimeout(1500); // a pause: the cursor is back on the button
  await press(p, 'Add answer');
  await answer(p, 'sigma');
  assert.equal(has('"sigma"').length, 1, 'these words alone');
  await p.close();
});

// Break (`keeps`): an Add left with nothing typed: its new box is called not saved, and has not the cursor.
test(
  'an Add left with nothing typed has the cursor in its box, and nothing not saved',
  LONG,
  async () => {
    const p = await conversation();
    await quiet();
    await slowed(p, '**/__author/change', 1500);
    await press(p, 'Add answer');
    await p.mouse.click(...BLANK);
    await sheet(p).locator('textarea:focus').waitFor();
    assert.equal(await p.getByText('Not saved.').count(), 0);
    await p.close();
    await quiet();
  },
);

// Break (`onblur`): the page read anew under words still to land, which are then never saved.
test('words still to land hold the page back, and are saved', LONG, async () => {
  const p = await conversation();
  await quiet();
  await press(p, 'Add answer');
  await composing(p);
  const off = await p.evaluateHandle(() => document.activeElement!);
  await type(p, 'xi');
  await p.mouse.click(...BLANK);
  await p.waitForTimeout(6000); // the page would be read anew by then
  await off.evaluate((b) => b.dispatchEvent(new Event('compositionend')));
  await until(() => !!has('"xi"').length, 'saved');
  await p.close();
  await quiet();
});

// Break (`land`): words the author has seen to in their box put in it once more.
test('words typed on in their box before they land are not put in twice', LONG, async () => {
  const p = await conversation();
  await quiet();
  await press(p, 'Add answer');
  await composing(p);
  const off = await p.evaluateHandle(() => document.activeElement!);
  await type(p, 'mu');
  const answers = sheet(p).getByRole('textbox', { name: 'Words', exact: true });
  await answers.nth(2).waitFor();
  await answers.nth(1).click(); // by their keys: the new one
  await p.keyboard.press('End');
  await type(p, ' nu');
  await p.mouse.click(...BLANK);
  await until(() => !!has('"mu nu"').length, 'both');
  await p.waitForTimeout(1500); // the update would be here by then
  await off.evaluate((b) => b.dispatchEvent(new Event('compositionend')));
  await quiet();
  assert.ok(has('"mu nu"').length, 'as typed');
  await p.close();
  await quiet();
});

// Break (loka-kl6f7, cutpages.tsx): the same for a cutscene's page, whose words are its place's.
test("a cutscene page's words still being saved outlast a reload", LONG, async () => {
  const p = await book(1280);
  await add(p, /^Cutscene/);
  await answer(p, 'omega');
  const page = box(p, 'Page 1');
  await page.click();
  await p.keyboard.press('End');
  await type(p, ' and psi');
  await unanswered(p);
  await p.mouse.click(...BLANK);
  await p.reload();
  await page.filter({ hasText: 'omega and psi' }).waitFor();
  await p.getByRole('button', { name: 'Save', exact: true }).click();
  await until(() => !!has('omega and psi').length, 'saved');
  await p.close();
  await quiet();
});

const adds = (p: Page) => sheet(p).getByRole('button', { name: 'Add answer', exact: true }).last();
// Break (loka-kl6f7, ahead.ts `keptFor`): words typed after an Add are gone if the page is read anew before it is answered, or once
// it was refused.
test('words for an Add not made yet outlast a reload', LONG, async () => {
  const p = await conversation();
  await answer(p, 'iota');
  for (const refused of [false, true]) {
    const words = refused ? 'tau' : 'rho';
    await adds(p).waitFor(); // the page says Loading… till its file has come, which `unanswered` would cut off
    await unanswered(p, refused);
    await press(p, 'Add answer');
    await type(p, words);
    if (refused) await p.getByRole('alert').first().waitFor();
    else await p.getByRole('textbox', { name: 'They say' }).first().click(); // its box off sight left for another, or not
    await p.reload();
    await press(p, 'Add answer');
    await p.locator('textarea', { hasText: words }).waitFor();
    await quiet();
    await p.mouse.click(...BLANK); // as any box left
    await until(() => !!has(words).length, words);
    await quiet();
  }
  await p.close();
});

// Break (loka-kl6f7, ahead.ts `cut`): the words for an Add cut off take the place of those kept for one before, unsaid; or, where
// another program made that line meanwhile, are written over its words by a click in the box and out.
test('words for two Adds cut off are joined, and ask before a line made there', LONG, async () => {
  const p = await conversation();
  await answer(p, 'kappa');
  const [talk] = has('kappa');
  for (const words of ['rho', 'tau']) {
    await adds(p).waitFor();
    await unanswered(p, true);
    await press(p, 'Add answer');
    await type(p, words);
    await p.getByRole('alert').first().waitFor();
    if (words === 'tau') {
      const doc = file(talk!);
      doc.choices.answer_2 = { ...doc.choices.answer_1, label: { prose: 'their words' } }; // where the Add would have made it
      writeFileSync(join(cart, talk!), JSON.stringify(doc, null, 2) + '\n');
      await quiet();
    }
    await p.reload();
  }
  await p.locator('textarea', { hasText: 'rho tau' }).click();
  await p.mouse.click(...BLANK);
  await p.getByText(/^Changed on disk.*their words/).waitFor();
  await quiet();
  assert.ok(has('their words').length, 'not written over');
  await p.close();
});

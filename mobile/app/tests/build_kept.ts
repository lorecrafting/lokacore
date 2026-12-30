// npm run test:unsaved: what is typed is kept, in whichever place its field is drawn (docs/system/book-ui.md "Author mode").
// Real keys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from 'playwright';
import { book, cart, file, LONG, quiet, search, sheet, until } from './builder.ts';
import { press, STEPS, type } from './unsaved.ts';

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

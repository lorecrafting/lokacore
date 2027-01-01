// npm run test:unsaved-390: what is typed after an Add, whose box is not there yet, is kept (docs/system/build/README.md). Real keys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from 'playwright';
import { book, cart, file, LONG, quiet, search, sheet, until } from './builder.ts';
import { add, answer, BLANK, conversation, has, press, type, unanswered } from './unsaved.ts';

const adds = (p: Page) => sheet(p).getByRole('button', { name: 'Add answer', exact: true }).last();
/** The page read anew, its compiles behind it, up to its button `its`, before it is cut off: its own reload for the last words, late
 * on a busy computer, would bring the connection back; and it says Loading… till its file has come. */
const afresh = async (p: Page, its: Locator) => {
  const loaded = p.waitForEvent('load');
  await p.reload().catch(() => loaded); // refused while its own is under way: then that one must come
  await its.waitFor();
};
// Break (loka-kl6f7, ahead.ts `keptFor`): words typed after an Add are gone if the page is read anew before it is answered, or once
// it was refused.
test('words for an Add not made yet outlast a reload', LONG, async () => {
  const p = await conversation();
  await answer(p, 'iota');
  for (const refused of [false, true]) {
    const words = refused ? 'upsilon' : 'rho'; // in no file of the world yet
    await afresh(p, adds(p));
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
    await afresh(p, adds(p));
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

// Break (loka-utsro, formwrite.ts `unmade`): the first words of a new thing, or of a page added to a cutscene, whose box is not known
// before the answer, are gone if the page is read anew before it, or once it was refused; or nothing says they wait.
const named = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first();
const FIRST: Record<
  string,
  [(p: Page) => Promise<unknown>, string, (p: Page) => Promise<void>, RegExp]
> = {
  'a new person': [async () => {}, 'Add', (p) => add(p, /^Person/), /(Person here|name) not saved/],
  "a cutscene's page": [
    async (p) => (await add(p, /^Cutscene/), await answer(p, 'psi page')),
    'Add a page', // beside Add at 1280
    (p) => named(p, 'Add a page').click(),
    /: Add a page not saved/,
  ],
};
for (const [what, [begin, button, adds, row]] of Object.entries(FIRST))
  test(`the first words of ${what} not made yet outlast a reload`, LONG, async () => {
    const p = await book(1280);
    await begin(p);
    for (const refused of [false, true]) {
      const words = `${what.length} ${refused ? 'tau' : 'rho'}`;
      await afresh(p, named(p, button));
      await unanswered(p, refused);
      await adds(p);
      await type(p, words);
      if (refused) await p.getByRole('alert').first().waitFor();
      await p.reload();
      const [said, checks] = [p.getByText(row).first(), p.getByRole('button', { name: /^Checks/ })];
      await checks.last().waitFor();
      for (let i = 0; i < 3 && !(await said.isVisible()); i++) {
        await checks.last().click(); // it is a switch, and open still if it was before
        await said.waitFor({ timeout: 5000 }).catch(() => {});
      }
      await said.waitFor();
      await p.getByText(words).filter({ visible: true }).first().waitFor();
      assert.deepEqual(has(words), [], 'nothing made yet');
      await adds(p);
      await type(p, 'on'); // after them, not run into them
      await p.locator('textarea', { hasText: `${words} on` }).waitFor();
      await p.mouse.click(...BLANK); // as any box left
      await until(() => !!has(`${words} on`).length, words);
      await quiet();
    }
    await p.close();
  });

// Break (loka-utsro): a name typed for a New, which no box of a file holds, is gone once the page is read anew.
const NEW: Record<string, [name: string, (p: Page) => Promise<unknown>]> = {
  'a behaviour': ['behaviour name', (p) => search(p, 'New behaviour')],
  'a room on an empty side': [
    'or a room by name',
    async (p) => (await search(p, 'farm kitchen', /room/i), await press(p, 'No exit south.')),
  ],
  'a beat': [
    'Number of the new beat',
    async (p) => (await search(p, 'Story'), await press(p, 'Edit part 1')),
  ],
  'a world': ['the new world’s name', (p) => search(p, 'New world')],
};
test('a name typed for a new thing outlasts a reload', LONG, async () => {
  writeFileSync(join(cart, 'outline.json'), '{"parts":[{"title":"psi","beats":[]}]}');
  for (const [what, [name, opens]] of Object.entries(NEW)) {
    const p = await book(1280);
    const box = p.getByRole('textbox', { name }).last();
    await opens(p);
    await box.fill('77');
    await p.reload();
    await p.getByRole('button', { name: /^Checks/ }).last().waitFor(); // prettier-ignore
    await box.waitFor({ timeout: 10_000 }).catch(() => opens(p)); // one open still is shut by its press, and forgets the name
    await box.waitFor();
    assert.equal(await box.inputValue(), '77', what);
    await p.close();
  }
});

// npm run test:unsaved: what is typed after an Add, whose box is not there yet, is kept (docs/system/build/README.md). Real keys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { book, cart, file, LONG, quiet, sheet, until } from './builder.ts';
import { add, answer, BLANK, conversation, has, press, type, unanswered } from './unsaved.ts';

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

// Break (loka-utsro, formwrite.ts `unmade`): the first words of a new thing, or of a page added to a cutscene, whose box is not known
// before the answer, are gone if the page is read anew before it, or once it was refused; or nothing says they wait.
const FIRST: Record<string, [(p: Page) => Promise<void>, (p: Page) => Promise<void>, RegExp]> = {
  'a new person': [async () => {}, (p) => add(p, /^Person/), /^Person.*: not saved/],
  "a cutscene's page": [
    async (p) => (await add(p, /^Cutscene/), answer(p, 'chi')),
    (p) => press(p, 'Add a page after'),
    /: Add a page after not saved/,
  ],
};
for (const [what, [begin, adds, row]] of Object.entries(FIRST))
  test(`the first words of ${what} not made yet outlast a reload`, LONG, async () => {
    const p = await book(1280);
    await begin(p);
    for (const refused of [false, true]) {
      const words = `${what.length} ${refused ? 'tau' : 'rho'}`;
      await unanswered(p, refused);
      await adds(p);
      await type(p, words);
      if (refused) await p.getByRole('alert').first().waitFor();
      await p.reload();
      await p.getByRole('button', { name: /^Checks/ }).click();
      const said = p.getByRole('dialog').getByText(row).first();
      await said.waitFor();
      await p.getByText(words).filter({ visible: true }).first().waitFor();
      await p.keyboard.press('Escape');
      assert.deepEqual(has(words), [], 'nothing made yet');
      await adds(p);
      await until(() => !!has(words).length, words);
      await quiet();
    }
    await p.close();
  });

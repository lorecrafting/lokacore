// The Adds the cases of build_unsaved.ts press, each up to where its words are typed, and what they read of the world.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { book, cart, quiet, search, sheet, until } from './builder.ts';

/** The files of the world whose text has `words`. */
export const has = (words: string) =>
  readdirSync(cart, { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(?!tmp$)\w+$/.test(f) && !f.startsWith('checkpoints')) // .tmp: one being written, gone once it is
    .filter((f) => readFileSync(join(cart, f), 'utf8').includes(words));
/** Presses `name` under the page's Add. */
export const add = async (p: Page, name: RegExp) => {
  await p.getByRole('button', { name: 'Add', exact: true }).first().click();
  await p.getByRole('button', { name }).last().click();
};
export const type = (p: Page, words: string) => p.keyboard.type(words, { delay: 30 });
export const press = (p: Page, name: string) =>
  sheet(p).getByRole('button', { name, exact: true }).last().click();
/** `Add step`, then `show text`, on the page open. */
const showText = async (p: Page) => {
  await press(p, 'Add step');
  await press(p, 'show text');
};
/** Each place a step with words is added, up to the press that adds it. */
export const STEPS: Record<string, (p: Page, width: number) => Promise<void>> = {
  rule: async (p) => {
    await search(p, 'New rule');
    await showText(p);
  },
  behaviour: async (p, width) => {
    await search(p, 'New behaviour');
    await type(p, width === 390 ? 'bells' : 'chimes'); // the widths share a world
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
  answer: async (p) => {
    await search(p, 'New conversation');
    await press(p, 'Add answer');
  },
  'the ending': (p) => theEnding(p),
  'afterword line': async (p) => {
    await theEnding(p);
    await box(p, 'Afterword 1').waitFor();
    await quiet();
    await p.getByRole('button', { name: /Add to it/ }).click();
    await p.getByRole('button', { name: /Another afterword line/ }).click();
  },
};
/** The world given an ending, in its settings. */
const theEnding = async (p: Page) => {
  await search(p, 'World settings');
  await p.getByRole('button', { name: /Add to it/ }).click();
  await p.getByRole('button', { name: /The ending$/ }).click();
};
export const box = (p: Page, name: string) => p.getByRole('textbox', { name, exact: true }).last();
/** A new item `name` with a description saved, open to change: its file. A box made with words keeps them; an empty one shows what is read. */
export const described = async (p: Page, name: string) => {
  await add(p, /^Item (in|here)/);
  await type(p, name);
  await p.keyboard.press('Enter');
  await until(() => !!has(name).length, 'the item');
  await quiet();
  await box(p, 'Description').and(p.locator(':focus')).waitFor();
  await type(p, `plain ${name}`);
  await p.keyboard.press('Tab');
  await until(() => !!has(`plain ${name}`).length, 'words to change');
  await quiet();
  await p.getByRole('button', { name: 'Edit the words', exact: true }).last().click();
  return has(`plain ${name}`)[0]!;
};
export const BLANK = [1274, 400] as const; // the window's right edge: nothing to press there
/** The author server answers this page no more, till it is read anew; or refuses it, a second later: what is typed has begun by
 * then. A route would not do: a reload refuses what waits there. */
export const unanswered = (p: Page, refused = false) =>
  p.evaluate((no) => {
    globalThis.fetch = () =>
      new Promise((_, cut) => void (no && setTimeout(() => cut(new TypeError('cut')), 1000)));
  }, refused);
/** A new conversation with an answer added, whose words are typed next. */
export const conversation = async () => {
  const p = await book(1280);
  await STEPS.answer!(p, 1280);
  return p;
};
export const answer = async (p: Page, words: string) => {
  await type(p, words);
  await p.mouse.click(...BLANK);
  await until(() => !!has(words).length, words);
  await quiet();
};

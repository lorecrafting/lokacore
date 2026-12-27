// A thing made while the world does not compile: no /story lists it, and it still has its page and its place.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blank, buttons, draw, known, label, open, page, press, settle, take, undo, words } from '../tests/blankworld.ts'; // prettier-ignore
const { things } = await import('../author/build/things.ts');
const { io, onSaved } = await import('../author/build/roomedit.tsx');

const listed = () => things().some((t) => t.ref.endsWith(':item/item_1'));
const pressed = async (name: string) =>
  press(buttons(await draw('contents')).find((n) => label(n) === name)!);

// Breaks: New on a world that is refused opens a page that says "Not in the game now", and Project does
// not list the thing; or Undo leaves it listed with its file gone.
test('a thing made while the world is refused has its page until Undo takes it back', async () => {
  assert.equal(await open(await blank()), '');
  known.said = [{ severity: 'error', message: 'x' }] as never;
  await pressed('＋ Add something');
  await pressed('New item');
  assert.equal(page.at, 'item:item_1');
  assert.ok(listed(), 'in Project');
  assert.doesNotMatch(words(await draw('item:item_1')), /Not in the game now/);
  const [, , made] = take().find(([route]) => route === '/new')!;
  await io.post('undo', { id: made.id });
  await settle();
  assert.ok(!listed(), 'taken back with its file');
});

// Breaks (the last look, 16, 39): what Project's New makes has no Undo chip, so its end is a Delete.
// Breaks (the last look, 04): the thing Undo takes back leaves its own empty page standing, or closes the page under it.
test('Undo of a new thing is offered, and closes its page to the page before', async () => {
  const chips: [number[], string][] = [];
  onSaved((...chip) => void chips.push(chip));
  await pressed('＋ Add something');
  await pressed('New rule');
  assert.equal(chips.at(-1)?.[1], 'New rule');
  const rule = page.at;
  assert.match(rule, /^def:reactions\//);
  const shut: string[] = [];
  Object.assign(known, {
    sheets: () => ['contents', 'def:cartridge.json', rule],
    close: (id: string) => shut.push(id),
  });
  await undo(io, [...chips.at(-1)![0]]);
  await settle();
  assert.deepEqual(shut, [rule]);
});

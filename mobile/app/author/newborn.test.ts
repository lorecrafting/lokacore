// A thing made while the world does not compile: no /story lists it, and it still has its page and its place.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blank, buttons, draw, known, label, open, page, press, settle, take, words } from '../tests/blankworld.ts'; // prettier-ignore
const { things } = await import('../author/build/things.ts');
const { io } = await import('../author/build/roomedit.tsx');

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

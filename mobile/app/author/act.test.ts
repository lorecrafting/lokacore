// The weights of act (author/build/act.tsx; docs/BOOK-UI-COMPONENTS.md, author-mode marks).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins

const { act, main, rare, tabbed } = await import('./build/act.tsx');
const { ink } = await import('./build/build.ts');
const look = (el: unknown) => nodes(el).find((n) => n.type === 'Text').props.style;

// Breaks: the open tab or the picked option told by colour alone, or not at all (WCAG 1.4.1); two weights
// drawn alike; red on more than the main act; or a tab with words not saved losing its rule while open.
test('an open tab and a pick carry a rule the others lack; only the main act is red', () => {
  const none = () => {};
  const ruled = (el: unknown) => look(el).textDecorationColor === ink('fg');
  assert.deepEqual([tabbed('Map', none, true), tabbed('Map', none, false)].map(ruled), [
    true,
    false,
  ]);
  assert.deepEqual(
    [true, false].map((on) => ruled(act('Day', none, undefined, 'Day', on))),
    [true, false],
  );
  const alarm = (open: boolean) =>
    act('Checks 1', none, open, 'Checks 1', undefined, undefined, 'alarm');
  assert.deepEqual([alarm(true), alarm(false)].map(ruled), [true, false]);
  assert.equal(look(alarm(true)).color, ink('warning'));
  const plain = act('Move', none);
  assert.deepEqual(
    [main('Delete all', none), plain, rare('Remove', none)].map((el) => look(el).color),
    [ink('action'), ink('fg'), ink('dim')],
  );
});

// What a service says in sentences (build/servicesaid.ts), given its document alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { serviceSaid } from './build/servicesaid.ts';

const plain = (d: object) =>
  serviceSaid(
    d,
    (text) => String(text),
    (_kind, ref) => String(ref),
    () => 'raise the hut',
    () => ' (2 hours of the game)',
  ).map((s) => s.join(''));

// Breaks: work that takes time but hands over no thing, as a hut to raise, never says when it is done.
test('a service whose work hands over nothing says how long it takes', () => {
  const escrow = { items: ['timber'], quantity: 2, custody: 'yard', ready_after: 7200 };
  const said = plain({ provider: 'carpenter', currency: 'pennies', price: 5, benefit: { op: 'build', fact: 'ordered', escrow } }); // prettier-ignore
  assert.ok(
    said.includes('The work is done after 2 hours (2 hours of the game).'),
    said.join('\n'),
  );
});

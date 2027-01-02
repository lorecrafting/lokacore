// What a service says in sentences (build/servicesaid.ts), given its document alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { barrierSaid, serviceSaid } from './build/servicesaid.ts';
import { buildingSaid } from './build/worldsaid.ts';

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

// Breaks: a door's words not said beside their condition, one pair's given to the other, or words with no pencil while
// none are written (the author has no way to them).
test('a door says what it takes to open and to close, each with the words of its refusal', () => {
  const said = (d: object) =>
    barrierSaid(
      { initial: 'closed', ...d },
      (text, ...path) => ({ text: `[${path.join('.')}: ${text}]`, path }),
      (_kind, ref) => String(ref),
    )
      .map((s) => s.map((p) => (typeof p === 'string' ? p : p.text)).join(''))
      .filter((s) => s.includes('only if'));
  assert.deepEqual(said({ opens_when: 'forced', closes_when: 'whole', closes_reason: 'It hangs.' }), [
    'The player can open it only if [opens_when: forced]. If not, they read [opens_reason: the game’s own words].',
    'The player can close it only if [closes_when: whole]. If not, they read [closes_reason: “It hangs.”]',
  ]); // prettier-ignore
  assert.deepEqual(said({}), []);
});

// Break: an author's words that end their own sentence followed by a second full stop, or words without one by none.
test('words of a refusal end with one full stop', () => {
  const said = (enter_reason: string) =>
    buildingSaid(
      { locks: { enter: 'dry', enter_reason } },
      (text) => text,
      (_kind, ref) => String(ref),
    )[1]!.join('');
  assert.deepEqual(['It leaks.', 'It leaks'].map(said), [
    'The player can go in only if dry. If not, they read “It leaks.”',
    'The player can go in only if dry. If not, they read “It leaks”.',
  ]);
});

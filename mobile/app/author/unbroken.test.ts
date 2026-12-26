// The net under the Book (build/unbroken.tsx; final review F1): a page that throws left the window blank, Build with it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { Unbroken, WORDS } = await import('./build/unbroken.tsx');

// Breaks: the fault not said, no way out, or the page staying broken once the playtest starts again.
test('a page that cannot be drawn says so, and starts the playtest again', () => {
  let started = 0;
  const net = new Unbroken({ children: 'the page', startOver: () => started++ });
  net.setState = ((s: object) => Object.assign(net.state, s)) as never;
  assert.equal(net.render(), 'the page');
  Object.assign(net.state, Unbroken.getDerivedStateFromError(new TypeError('no words')));
  const drawn = nodes(net.render());
  assert.ok(drawn.some((n) => words(n) === WORDS.broken));
  drawn.find((n) => n.props?.accessibilityRole === 'button' && words(n) === WORDS.restart)!.props.onPress(); // prettier-ignore
  assert.equal(started, 1);
  assert.equal(net.render(), 'the page');
});

// The Page setting over the showcase: as the sky, or held light or dark (docs/system/book-ui.md#world-and-status-entry).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compiled } from '../../authority/local-story/__tests__/compiled.ts';
import { CONTENTS } from './__tests__/control.test.ts';
import { book } from './__tests__/polish-book.test.ts';
import { pageLight } from './reading.ts';
import { color, nightSky } from './tokens.ts';

type Book = ReturnType<typeof book>;
const draw = (b: Book) => (b.draw(), b.draw()); // a changed palette is swapped in an effect
const paper = (b: Book) =>
  draw(b).find((n) => n.type === 'SafeAreaView').props.style.backgroundColor;
// The World page: its paper, whether the stars and the lamp's glow lie on it, and the sky in the status.
const world = (b: Book) => {
  const drawn = draw(b);
  return {
    paper: drawn.find((n) => n.type === 'SafeAreaView').props.style.backgroundColor,
    stars: drawn.some((n) => n.props?.style?.backgroundColor === nightSky.star),
    glow: drawn.some((n) => n.props?.colors?.[0] === color.dark.action),
    sun: b.text().some((line) => line.includes('☀')),
  };
};
const settings = (b: Book, act: () => void) => {
  b.tap(CONTENTS);
  b.tap('Settings');
  act();
  b.tap('Back to Contents');
  b.tap('Back to World');
};
const hours = (b: Book, n: number) => {
  while (n--) {
    b.clock.wall += 72_000; // 50 game seconds a second
    b.clock.mono += 72_000;
    (b.game as unknown as { pulse(): unknown }).pulse();
  }
};

// Breaks: a held page follows the sun (or the sky no longer does); the stars or the lamp go by the hour, so
// they lie on a cream page or miss a dark one; the status row's sun goes by the page; the choice waits for a
// page turn or is lost on a reopen.
test('the Page setting holds the page, and what lies on it, light or dark', (t) => {
  Object.assign(globalThis, { CanvasKit: {} }); // the glow draws only with it
  t.after(() => delete (globalThis as { CanvasKit?: object }).CanvasKit);
  const kept = new Map<string, string>();
  const store = pageLight(
    { getItemSync: (k) => kept.get(k) ?? null, setItemSync: (k, v) => void kept.set(k, v) },
    'k',
  );
  const open = (existing?: Book) =>
    book(
      compiled('cartridges/toolbox_showcase') as never,
      existing as never,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      store,
    );
  let b = open();
  b.go('up');
  b.tap('lantern, open');
  b.tap('Take the lantern');
  b.go('down');
  hours(b, 16); // 23:00, at the inn: the lantern's ten hours of oil last past sunrise
  b.go('north');
  b.go('north'); // Fell Top, open to the weather
  b.tap(CONTENTS);
  b.tap('Inventory');
  b.tap('the lantern, open');
  b.tap('Ignite the lantern');
  b.tap('Leave');
  b.tap('Back to Contents');
  b.tap('Back to World');

  const cream = { paper: color.light.bg, stars: false, glow: false };
  const black = { paper: color.dark.bg, stars: true, glow: true };
  assert.deepEqual(world(b), { ...black, sun: false }, 'night, as the sky');
  const checked = () =>
    draw(b)
      .filter((n) => /^(As the sky|Light|Dark)$/.test(n.props?.accessibilityLabel ?? ''))
      .map((n) => n.props['aria-checked']);
  settings(b, () => {
    assert.deepEqual(checked(), [true, false, false]);
    b.tap('Light');
    assert.equal(paper(b), color.light.bg, 'at once, on Settings');
    assert.deepEqual(checked(), [false, true, false]);
  });
  assert.deepEqual(world(b), { ...cream, sun: false }, 'night, held light');

  settings(b, () => b.tap('Dark'));
  b.go('south');
  b.go('south');
  hours(b, 9); // in from the sun, which would wound: the low-health vignette outranks the glow
  b.go('north');
  b.go('north');
  assert.deepEqual(world(b), { ...black, sun: true }, 'day, held dark');
  b = open(b);
  assert.deepEqual(world(b), { ...black, sun: true }, 'held after a reopen');
  settings(b, () => b.tap('As the sky'));
  assert.deepEqual(world(b), { ...cream, sun: true }, 'day, as the sky');
});

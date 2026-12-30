// The closed book (docs/system/book-ui.md, The closed book), over the ending sampler's real save.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compiled } from '../../authority/local-story/__tests__/compiled.ts';
import { book } from './__tests__/polish-book.test.ts';
import { LABEL } from './labels.ts';

const cartridge = compiled('cartridges/ending_sampler', ['--allow-placeholders']);
type Book = ReturnType<typeof book>;
const LINE = '~'; // every line of the sampler is unwritten

/** Presses the room's ledger, its closing action, and the dedication's two Continues. */
function close(h: Book) {
  h.tap(`${LINE}, open`); // the ledger is the first link of the room's prose
  h.tap(LINE);
  h.tap('Continue');
  h.tap('Continue');
}
const WAY_BACK: string[] = [LABEL.chronicle, LABEL.back, LABEL.backToSettings];
const title = (h: Book) => h.text()[0];
const inWorld = (h: Book) => h.draw().some((n) => n.type?.name === 'Footer');

// Breaks: Body draws the room or the footer once the story has ended, or a page has no way back.
test('the last Continue opens the Chronicle and no control leads back into the world', () => {
  const h = book(cartridge);
  assert.equal(inWorld(h), true);
  close(h);
  assert.equal(title(h), LABEL.chronicle);
  assert.deepEqual(h.labels(), [`${LABEL.day} 1, hide`, LABEL.afterword]);
  const seen = new Map<string, string[]>();
  const walk = (route: string[]) => {
    const at = book(cartridge);
    close(at);
    for (const label of route) at.tap(label);
    assert.equal(inWorld(at), false, route.join(' > '));
    if (seen.has(title(at))) return;
    seen.set(title(at), route);
    assert.ok(!route.length || at.labels().some((l) => WAY_BACK.includes(l)), title(at));
    for (const label of at.labels()) if (/^[A-Z]/.test(label)) walk([...route, label]);
  };
  walk([]);
  const pages = [LABEL.chronicle, LABEL.afterword, LABEL.settings, LABEL.credits];
  assert.deepEqual([...seen.keys()].sort(), pages.sort());
});

// Breaks: a cold open restores the page of the thing last looked at over the closed book.
test('a closed save opens at its Chronicle', () => {
  const h = book(cartridge);
  close(h);
  h.unmount();
  const again = book(cartridge, { sql: h.sql, clock: h.clock } as never);
  assert.equal(title(again), LABEL.chronicle);
  assert.deepEqual(again.stack, []);
});

// Breaks: the closing Chronicle lists the Journal's days beside the story points.
test('the closed book is given its story points, not the Journal', () => {
  const h = book(cartridge);
  close(h);
  const point = {
    kind: 'accepted',
    outcome: 'success',
    delta: { ops: [] },
    events: [{ payload: { type: 'story_point_reached' } }],
    narration: [{ key: 'narration.close_ledger' }],
  };
  h.sql
    .prepare(
      `INSERT INTO receipt SELECT scope, 'milestone', 'milestone', actor_id, intent_digest_version,
       intent_digest, command, 999, ? FROM receipt LIMIT 1`,
    )
    .run(JSON.stringify(point));
  const said = h.p.screen().chronicle();
  assert.deepEqual(
    said.flatMap((d: { lines: { count: number }[] }) => d.lines.map((l) => l.count)),
    [1],
  );
});

// Breaks: a link is not handed to the shell, or the page turns when it is.
test('an afterword link goes to the shell and the page stays', () => {
  const opened: string[] = [];
  const h = book(cartridge, undefined, undefined, undefined, undefined, undefined, (url) => {
    opened.push(url);
  });
  close(h);
  h.tap(LABEL.afterword);
  const link = h.draw().filter((n) => n.props?.accessibilityRole === 'link');
  assert.deepEqual(
    link.map((n) => n.props.accessibilityLabel),
    [LINE],
  );
  link[0].props.onPress();
  assert.deepEqual(opened, ['https://example.com/']);
  assert.equal(title(h), LABEL.afterword);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { book, nodes } from './book/__tests__/polish-book.test.ts';
import { LABEL } from './book/labels.ts';
import type { Failed } from '../packages/game-view/session.ts';

const { SaveError } = await import('./SaveError.tsx');
const draw = (failed: Failed, tried: string[], dev = false, playOn?: () => void) => {
  const g = globalThis as any;
  g[Symbol.for('loka-book-test-state')] = (v: unknown) => [v, () => {}];
  g[Symbol.for('loka-book-test-effect')] = () => {};
  return nodes(
    SaveError({
      failed,
      startOver: () => tried.push('start over'),
      tryAgain: () => tried.push('try again'),
      playOn,
      dev,
    }),
  ).filter((n) => n.type === 'Pressable');
};
const labels = (shown: any[]) => shown.map((n) => n.props.accessibilityLabel);

// Breaks (loka-x6t.25, loka-hcnlh.19.1, .19.2): the other-tab lock (Chrome's or Safari's words) or Safari's worker timeout is a dead end
// with no Try again, or Try again is offered for a cause a retry cannot clear (a damaged save).
test('Try again retries the open on the other-tab lock and a worker timeout, nowhere else', () => {
  const tried: string[] = [];
  // The lock as useWebSession reports it: untyped, no Start over.
  const message = 'Access Handles cannot be created if there is another open Access Handle';
  const locked = draw({ message, startOver: false }, tried);
  assert.deepEqual(labels(locked), ['Try again']);
  locked[0].props.onPress();
  assert.deepEqual(tried, ['try again']);
  // Safari's word for the same lock (WebKit's InvalidStateError on a second sync access handle)
  const safari = draw({ message: 'The object is in an invalid state.', startOver: false }, tried);
  assert.deepEqual(labels(safari), ['Try again']);
  const timedOut = { message: 'Sync operation timeout', startOver: false };
  assert.deepEqual(labels(draw(timedOut, tried)), ['Try again']);
  const corrupt = {
    kind: 'save_corrupt',
    message: 'row 4 failed its hash',
    startOver: true,
  } as const;
  assert.deepEqual(labels(draw(corrupt, tried)), ['Start over']);
});

// Breaks (loka-hcnlh.100.1): a dev cartridge failure shows the damaged-save headline, hides its own
// text behind the generic line, or offers Start over; control: save_corrupt keeps its words.
test('a dev cartridge_error names its cause, says the save is untouched; a pending Start over says it was not confirmed', () => {
  const g = globalThis as any;
  g[Symbol.for('loka-book-test-state')] = (v: unknown) => [v, () => {}];
  g[Symbol.for('loka-book-test-effect')] = () => {};
  const words = (failed: Failed) =>
    nodes(SaveError({ failed, startOver: () => {}, tryAgain: () => {} }))
      .flatMap((n) => [n.props?.children].flat())
      .filter((c) => typeof c === 'string')
      .join('\n');
  const message = 'Error: cartridge did not load: CONTENT_HASH_MISMATCH';
  const shown = words({ kind: 'cartridge_error', message, startOver: false });
  assert.match(shown, /untouched/);
  assert.ok(shown.includes(message), shown);
  assert.doesNotMatch(shown, /damaged/i);
  assert.deepEqual(
    labels(draw({ kind: 'cartridge_error', message, startOver: false }, [], true)),
    [],
  );
  assert.match(words({ kind: 'save_corrupt', message: 'x', startOver: true }), /damaged/i);
  // Breaks (loka-hcnlh.110): a dev Start over whose outcome is unknown shows its empty message.
  const pending = { kind: 'cartridge_error', message: '', code: 'start_over_pending' } as const;
  assert.match(words({ ...pending, startOver: true }), /not confirmed/);
});

// Breaks (loka-hcnlh.125): a dev build hides a failure's kind and message behind the plain sentence
// and offers no Try again, a player sees the raw text, or the dev line replaces the other-tab lock's.
test('a dev build names the failure and offers Try again; a player keeps the plain sentence', () => {
  const g = globalThis as any;
  g[Symbol.for('loka-book-test-state')] = (v: unknown) => [v, () => {}];
  g[Symbol.for('loka-book-test-effect')] = () => {};
  const words = (failed: Failed, dev: boolean) =>
    nodes(SaveError({ failed, startOver: () => {}, tryAgain: () => {}, dev }))
      .flatMap((n) => [n.props?.children, n.props?.accessibilityLabel].flat())
      .filter((c) => typeof c === 'string')
      .join('\n');
  const corrupt = {
    kind: 'save_corrupt',
    message: 'row 4 failed its hash',
    startOver: true,
  } as const;
  const dev = words(corrupt, true);
  assert.ok(dev.includes('save_corrupt\nrow 4 failed its hash'), dev);
  assert.match(dev, /Try again/);
  assert.match(dev, /Start over/);
  const player = words(corrupt, false);
  assert.match(player, /The save could not be opened\./);
  assert.doesNotMatch(player, /row 4|save_corrupt|Try again/);
  // Break (loka-zsnco): a sound save fails to open and nothing says it is kept, or a damaged one says so.
  assert.doesNotMatch(player, /kept/);
  const sound = words({ message: 'disk I/O error', startOver: false }, false);
  assert.match(sound, /opened\. Your save is kept\. Please don't delete the app\./);
  const untyped = words({ message: 'disk I/O error', startOver: false }, true);
  assert.ok(untyped.includes('disk I/O error'), untyped);
  const lock = words({ message: 'The object is in an invalid state.', startOver: false }, true);
  assert.match(lock, /Loka is already open in another tab\./);
  assert.doesNotMatch(lock, /invalid state/);
  // A dev Start over whose outcome is unknown: a reload would drop the pending new game.
  const pending = { kind: 'save_corrupt', message: '', code: 'start_over_pending' } as const;
  assert.doesNotMatch(words({ ...pending, startOver: true }, true), /Try again/);
  const kindOnly = words({ kind: 'save_corrupt', message: 'save_corrupt', startOver: true }, true);
  assert.equal(kindOnly.match(/save_corrupt/g)?.length, 1, kindOnly);
});

// Breaks: a damaged save's spare copy is not offered, is offered under Start over or without saying its day, one is
// offered where the session found none, or under words that do not call the save damaged (a page met late has no kind).
test('a spare copy of a damaged save is offered above Start over, with its day', (t) => {
  const { copyFrom, playOnFromCopy } = LABEL;
  t.after(() => Object.assign(LABEL, { copyFrom, playOnFromCopy }));
  // Words of the test's own: the owner's are not written yet.
  Object.assign(LABEL, { copyFrom: 'The copy of {day}.', playOnFromCopy: 'Use the copy' });
  const tried: string[] = [];
  const playOn = () => void tried.push('copy');
  const failed = { kind: 'save_corrupt', message: '', startOver: true } as const;
  const shown = draw({ ...failed, spare: 20261231 }, tried, false, playOn);
  assert.deepEqual(labels(shown), ['Use the copy', 'Start over']);
  shown[0].props.onPress();
  assert.deepEqual(tried, ['copy']);
  const line = nodes(
    SaveError({ failed: { ...failed, kind: undefined, spare: 20261231 }, startOver() {}, playOn }),
  ).flatMap((n) => [n.props?.children].flat());
  const day = new Date(2026, 11, 31).toLocaleDateString(undefined, { dateStyle: 'long' });
  assert.ok(line.includes(`The copy of ${day}.`));
  assert.ok(line.includes('The save is damaged and cannot be read.'));
  assert.deepEqual(labels(draw(failed, tried, false, playOn)), ['Start over']);
});

// Breaks (loka-oehox): a rule that failed offers to delete a save with nothing wrong with it at the foot of the page,
// from a press or from the clock. A failed read keeps Start over there (polish.test.ts, postcommit).
test('a rule that failed says the save is kept and offers no Start over at the foot', () => {
  const h = book();
  h.game.invoke = () => ({ kind: 'fault', code: 'budget_exceeded' }) as never;
  h.go('north');
  assert.ok(h.text().includes('Time stopped: budget_exceeded'));
  assert.ok(h.text().includes("Your save is kept. Please don't delete the app."));
  assert.ok(!h.labels().includes('Start over'));
  h.sql.close();
});

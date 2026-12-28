// The auto-hold's rules (ruling 7; build.ts `autoHold`): who takes the server's Hold, who still needs it and
// who lets go. The server parks a compile while held: kernel/ts/test/author.test.ts.
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { autoHold } from './build/build.ts';

const recorded = () => {
  const posts: boolean[] = [];
  let beacons = 0;
  const hold = autoHold(
    (on) => posts.push(on),
    () => beacons++,
    (f) => f(),
  );
  return { hold, posts, beacons: () => beacons };
};

// Breaks: a structural compile reloading the Book under a field being typed in (no Hold taken),
// or a Hold left on after the field commits, so every later compile waits.
test('a builder field typed in holds compiles until it commits', () => {
  const { hold, posts } = recorded();
  hold.focus();
  hold.heard(undefined); // a compile's message before the Hold's own lands
  hold.heard(true);
  hold.focus(); // a second field while held asks nothing
  hold.commit();
  assert.deepEqual(posts, [true, false]);
});

// Breaks: tabbing to the next field dropping the Hold for a moment (its blur releases, the server
// writes the parked compile, the Book reloads under the new field), or a field left unheld when the
// other page lets go of its own Hold.
test('the next field keeps the Hold; a field re-takes it when another page lets go', () => {
  const queued: (() => void)[] = [];
  const posts: boolean[] = [];
  const hold = autoHold(
    (on) => posts.push(on),
    () => {},
    (f) => queued.push(f),
  );
  hold.focus();
  hold.heard(true);
  hold.commit(); // blur of the first field
  hold.focus(); // focus of the next, in the same task
  queued.splice(0).forEach((f) => f());
  assert.deepEqual(posts, [true], 'tabbing between fields');
  hold.commit();
  queued.splice(0).forEach((f) => f());
  hold.heard(false);
  assert.deepEqual(posts, [true, false]);

  hold.heard(true); // another page's Hold
  hold.focus();
  hold.heard(false); // let go there
  assert.deepEqual(posts, [true, false, true], 'the field takes the Hold over');

  // Breaks: a write that ends letting go at once, the reload taking the search the author went on to.
  hold.commit();
  hold.write(true);
  hold.write(false);
  assert.deepEqual(posts, [true, false, true], 'a write lets go as late as a field');
  queued.splice(0).forEach((f) => f());
  assert.deepEqual(posts, [true, false, true, false]);
});

// Breaks: a field's commit, or another writer's release, ending the Hold while a gesture still writes;
// the gesture's end dropping a Hold a field or the palette still needs.
test('a gesture keeps the Hold until its last write, and leaves one still needed', () => {
  const { hold, posts } = recorded();
  hold.focus();
  hold.write(true);
  hold.commit();
  assert.deepEqual(posts, [true], 'the commit waits for the gesture');
  hold.heard(true);
  hold.heard(false);
  assert.deepEqual(posts, [true, true], 'let go by another: taken back');
  hold.focus();
  hold.write(false);
  assert.deepEqual(posts, [true, true], 'the field still needs it');
  hold.commit();
  assert.deepEqual(posts, [true, true, false]);
});

// Breaks: a page closed or reloaded before its release reaches the server leaving the Hold on, so every
// later compile waits with no page to let go; a release that arrived sent again, ending another's Hold.
test('a page leaving with its release unanswered sends it as a beacon', async () => {
  let answer = () => {};
  let beacons = 0;
  const hold = autoHold(
    () => new Promise<void>((done) => (answer = done)),
    () => beacons++,
    (f) => f(),
  );
  hold.write(true);
  hold.write(false);
  hold.leave();
  assert.equal(beacons, 1);
  answer();
  await new Promise((r) => setTimeout(r));
  hold.leave();
  assert.equal(beacons, 1, "answered: no longer this page's to release");
});

// Breaks: holding with no field focused, so a compile no longer reloads as today.
test('with no focused field nothing is held', () => {
  const { hold, posts } = recorded();
  hold.heard(false);
  hold.commit();
  hold.leave();
  assert.deepEqual(posts, []);
});

// Breaks: a builder field releasing a Hold another page took (POST /hold is one flag on the server).
test('a field never releases a Hold it did not take', () => {
  const { hold, posts, beacons } = recorded();
  hold.heard(true);
  hold.focus();
  hold.commit();
  hold.leave();
  assert.deepEqual([posts, beacons()], [[], 0]);
});

// Breaks: the palette's Hold toggled off releasing the Hold a focused field took (one flag on the
// server: the Book would reload under the field), a pinned Hold dropped when the field commits, the
// page's Hold released by it, or it reading pinned after the Hold was released elsewhere.
test("the palette's Hold leaves a field's own Hold alone, and outlives its commit", () => {
  const { hold, posts } = recorded();
  hold.focus();
  hold.heard(true);
  hold.toggle(); // on, under the field's Hold
  hold.toggle(); // off: still the field's
  assert.deepEqual(posts, [true]);
  hold.toggle();
  hold.commit(); // the field lets go; the pinned Hold stays
  assert.deepEqual(posts, [true]);
  hold.toggle(); // off with no field: released
  assert.deepEqual(posts, [true, false]);
  hold.heard(false);
  hold.heard(true); // another page's Hold
  hold.toggle();
  hold.toggle();
  assert.deepEqual(posts, [true, false]); // neither taken nor released
  hold.heard(false);
  hold.toggle(); // a free Hold: taken
  hold.heard(true);
  hold.heard(false); // released elsewhere: the toggle reads off
  assert.equal(hold.pinned(), false);
  assert.deepEqual(posts, [true, false, true]);
});

// Breaks: a page closed mid-edit leaving the server held, or a beacon after the field let go.
test('leaving the page releases a Hold the field took, by beacon', async () => {
  const { hold, posts, beacons } = recorded();
  hold.focus();
  hold.heard(true);
  hold.leave();
  assert.equal(beacons(), 1);
  hold.commit();
  await Promise.resolve(); // the release is answered
  hold.heard(false);
  hold.leave();
  assert.deepEqual([posts, beacons()], [[true, false], 1]);
});

// Breaks: the Hold let go as the cursor goes from one box to the next, so a waiting compile goes out before the first
// letter there; the page reloading between a press going down and coming up, or between two presses close together, so one does nothing; a box
// taken off the page with no blur (Safari sends none) holding every later compile; every compile waiting for one who
// never pauses.
test('a box lets go once its author pauses, or five seconds after it was left', async () => {
  const heard: Record<string, (e: object) => void> = {};
  const posts: boolean[] = [];
  const box = { tagName: 'TEXTAREA' };
  const document = { activeElement: box as object, addEventListener: listen };
  function listen(type: string, f: (e: object) => void) {
    heard[type] = f;
  }
  Object.assign(globalThis, {
    document,
    addEventListener: listen,
    fetch: async (_: string, init: { body: string }) => posts.push(JSON.parse(init.body).on),
  });
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const pass = async (ms: number) => {
    mock.timers.tick(ms);
    for (let i = 0; i < 9; i++) await Promise.resolve();
  };
  await import('./build/hold.ts');
  heard.input({ target: box });
  heard.blur({ relatedTarget: { tagName: 'TEXTAREA' } });
  await pass(500);
  assert.deepEqual(posts, [true], 'let go between two boxes');
  heard.mousedown({ button: 0 });
  heard.blur({ relatedTarget: null });
  await pass(1500);
  assert.deepEqual(posts, [true], 'let go under the press');
  heard.mouseup({ type: 'mouseup' });
  heard.mousedown({ button: 0 });
  heard.mouseup({ type: 'mouseup' });
  await pass(900);
  heard.keydown({ key: 'PageDown' }); // scrolling is no work
  assert.deepEqual(posts, [true], 'let go between two presses');
  await pass(150);
  assert.deepEqual(posts, [true, false], 'kept after the pause');

  heard.input({ target: box });
  await pass(3000);
  assert.deepEqual(posts, [true, false, true], 'let go with the cursor still in it');
  document.activeElement = { tagName: 'BODY' };
  await pass(1000);
  assert.deepEqual(posts, [true, false, true, false], 'a box gone kept its Hold');

  heard.input({ target: box });
  const search = { tagName: 'INPUT', dataset: { finds: '' } };
  heard.blur({ relatedTarget: search });
  for (let i = 0; i < 9; i++, await pass(500)) heard.keydown({ key: 'a' });
  heard.input({ target: search });
  assert.deepEqual(posts.slice(4), [true], 'let go while a search is typed');
  heard.keydown({ key: 'a' });
  await pass(550);
  assert.deepEqual(posts.slice(5), [false], 'held for ever by one who never pauses');
  mock.timers.reset();
});

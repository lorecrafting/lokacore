// The author stream's client (live.ts): a page that missed its reload.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hold } from './build/hold.ts';
import { behind } from './live.ts';

const page = (tried = new Map<string, string>()) => {
  const due: (() => void)[] = [];
  let reloads = 0;
  const store = {
    getItem: (k: string) => tried.get(k) ?? null,
    setItem: (k: string, v: string) => void tried.set(k, v),
  };
  const hear = behind('a', () => reloads++, store, (f) => due.push(f)); // prettier-ignore
  const wait = () => due.splice(0).forEach((f) => f());
  return { hear, wait, reloads: () => reloads };
};

// Breaks: the Book playing an old build for good once Metro's socket has closed.
test('a page still on another artifact reloads, once for each', () => {
  const tried = new Map<string, string>();
  const p = page(tried);
  p.hear({ sha256: 'a' });
  p.hear({});
  p.wait();
  assert.equal(p.reloads(), 0, 'its own artifact, or none named');
  p.hear({ sha256: 'b' });
  p.wait();
  assert.equal(p.reloads(), 1);
  const again = page(tried); // the preview still served `a`
  again.hear({ sha256: 'b' });
  again.wait();
  assert.equal(again.reloads(), 0, 'no loop');
});

// Breaks: that reload cutting words being typed, or coming after an Undo back to the page's own build.
test('it waits out a Hold, and drops an artifact since replaced', () => {
  const p = page();
  p.hear({ sha256: 'b' });
  p.hear({ sha256: 'b', held: true });
  p.wait();
  assert.equal(p.reloads(), 0, 'held');
  p.hear({ sha256: 'b' });
  p.wait();
  assert.equal(p.reloads(), 1);
  const back = page();
  back.hear({ sha256: 'b' });
  back.hear({ sha256: 'a' });
  back.wait();
  assert.equal(back.reloads(), 0);
});

// Breaks: hold.ts not handing back its request, so a release still unanswered as the page goes counts as
// answered, no beacon is sent, and the Hold stays on.
test('a page going with its release unanswered sends it again as a beacon', async () => {
  const [fetched, beacon] = [globalThis.fetch, navigator.sendBeacon];
  const beacons: string[] = [];
  globalThis.fetch = () => new Promise(() => {}); // never answers
  Object.assign(navigator, { sendBeacon: (_: string, body: string) => !!beacons.push(body) });
  try {
    hold.write(true);
    hold.write(false);
    await new Promise((r) => setTimeout(r));
    hold.leave();
  } finally {
    globalThis.fetch = fetched;
    Object.assign(navigator, { sendBeacon: beacon });
  }
  assert.deepEqual(beacons, ['{"on":false}']);
});

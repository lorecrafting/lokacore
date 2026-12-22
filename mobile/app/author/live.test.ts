// The author stream's client (live.ts): a page that missed its reload.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hold } from './build/hold.ts';
import { behind } from './live.ts';

const page = (mine = 'a', tried = new Map<string, string>()) => {
  const due: [() => void, number][] = [];
  let reloads = 0;
  const store = {
    getItem: (k: string) => tried.get(k) ?? null,
    setItem: (k: string, v: string) => void tried.set(k, v),
  };
  const later = (f: () => void, ms: number) => due.push([f, ms]);
  const hear = behind(mine, () => reloads++, () => store, later); // prettier-ignore
  /** Runs what is due; its waits. */
  const wait = () => due.splice(0).map(([f, ms]) => (f(), ms));
  return { hear, wait, reloads: () => reloads };
};

// Breaks: the Book playing an old build for good once Metro's socket has closed; a preview still serving
// the old one reloaded without rest; an Undo back to a build once tried for never followed again.
test('a page on another artifact than the stream names reloads, each try later', () => {
  const tried = new Map<string, string>();
  const p = page('a', tried);
  p.hear({ sha256: 'a' });
  p.hear({});
  assert.deepEqual([p.wait(), p.reloads()], [[], 0], 'its own artifact, or none named');
  for (const ms of [1000, 2000, 4000]) {
    const old = page('a', tried); // the preview still serves `a`
    old.hear({ sha256: 'b' });
    old.hear({ sha256: 'b' });
    assert.deepEqual([old.wait(), old.reloads()], [[ms], 1]);
  }
  page('b', tried).hear({ sha256: 'b' }); // caught up
  const again = page('a', tried);
  again.hear({ sha256: 'b' });
  assert.deepEqual([again.wait(), again.reloads()], [[1000], 1]);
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

// Breaks: a hot update of the next build taken for the page having loaded it: when its reload is lost too,
// the Book plays the old world for good.
test('a hot update does not count as loaded', () => {
  const g = globalThis as { loka_dev_hash?: string };
  g.loka_dev_hash = 'a';
  try {
    const p = page('b');
    p.hear({ sha256: 'b' });
    p.wait();
    assert.equal(p.reloads(), 1);
  } finally {
    delete g.loka_dev_hash;
  }
});

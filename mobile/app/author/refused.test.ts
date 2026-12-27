// The last refusal (author/build/refused.tsx): how long it stands. Where a Delete's stands is roomedit.test.ts's, the
// names in it queue.test.ts's.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

const heard: { [type: string]: ((e: object) => void)[] } = {};
const kept = new Map<string, string>();
Object.assign(globalThis, {
  addEventListener: (type: string, run: (e: object) => void) => void (heard[type] ??= []).push(run),
  sessionStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  },
});
const { at, keepRefusal, NEWS, refusal, refuse, refused, takeRefusal, unread, unsaid } =
  await import('./build/refused.tsx');
const { opens } = await import('./build/one.ts');
const { left, run, wire } = await import('./build/roomedit.tsx');
const { seek } = await import('./build/search.tsx');
const send = (type: string, inside = false, more = {}, on = 'loka-refused') => {
  const closest = (s: string) =>
    inside && s.includes(on) ? { getBoundingClientRect: () => ({ bottom: 0 }) } : null;
  for (const run of heard[type]!) run({ target: { closest }, ...more });
};
const press = (inside = false, between = () => {}) => {
  send('pointerdown', inside);
  between();
  send('click', inside, { detail: 1 });
};
beforeEach(() => (unsaid(), refuse('no such line')));

// Breaks: a refusal standing after the author has gone on to something else.
test('a press elsewhere, Escape and a typed search each take the refusal away', () => {
  press();
  assert.equal(refused(), '');
  refuse('no such line');
  send('keydown', false, { key: 'a' });
  assert.equal(refused(), 'no such line');
  send('keydown', false, { key: 'Escape' });
  assert.equal(refused(), '');
  refuse('no such line');
  seek('lamp');
  assert.equal(refused(), '');
  seek('');
});

// Breaks: a field's refusal, come as the press that left the field was still down, gone with that press unread; or one
// gone by a press on itself, before the name pressed in it leads anywhere.
test('a press that brought the refusal, or is on it, leaves it', () => {
  unsaid();
  press(false, () => refuse('too long'));
  assert.equal(refused(), 'too long');
  press(true);
  assert.equal(refused(), 'too long');
});

// Breaks (review of #989, N1): a pencil pressed by key, which no click follows, leaving the refusal; or a space typed in
// a box taking it away.
test('Enter and Space on a button take the refusal away, and typed in a box they do not', () => {
  for (const key of ['Enter', ' ']) {
    send('keydown', false, { key });
    assert.equal(refused(), 'no such line');
    send('keydown', true, { key }, 'role=button');
    assert.equal(refused(), '');
    refuse('no such line');
  }
});

// Breaks (review of #989, S3): a refusal come since the press taken for one the author has read, or never read.
test('a refusal is unread from its coming to the next press', () => {
  press();
  refuse('in use');
  assert.equal(unread(), true);
  send('pointerdown');
  assert.equal(unread(), false);
});

// Breaks (review of #989, R3): a refusal come as the author pressed to go elsewhere, gone with the page they left; or
// one read there standing on.
test('a page left takes the refusal away, but not one come since the press', () => {
  send('pointerdown');
  left();
  assert.equal(refused(), '');
  send('pointerdown');
  refuse('in use');
  left();
  assert.ok(refusal(NEWS));
});

// Breaks (review of #989, R3): a refusal of what was pressed in a thing now shut in the room not drawn on the news line.
test('what is refused after its place in the room is shut is on the news line', async () => {
  wire((async () => [200, {}]) as never, () => {}, () => {}); // prettier-ignore
  let answer = () => {};
  const ran = run(async () => {
    at('npc:hob');
    await new Promise<void>((r) => (answer = r));
    return 'in use';
  });
  opens('');
  answer();
  await ran;
  assert.ok(refusal(NEWS));
});

// Breaks: a file saved outside the page wiping the refusal with its reload; or it coming back at every later one.
test('a refusal is kept over one reload', () => {
  keepRefusal();
  unsaid();
  takeRefusal();
  assert.equal(refused(), 'no such line');
  unsaid();
  takeRefusal();
  assert.equal(refused(), '');
});

// Breaks (review of #989, S2): a write the reload cut, which may be saved, said as refused once the page is back; or a
// true refusal beside it lost.
test('a call cut off is not kept over a reload, what was refused beside it is', async () => {
  refuse('Failed to fetch', undefined, true);
  assert.equal(refused(), 'no such line Failed to fetch');
  keepRefusal();
  takeRefusal();
  assert.equal(refused(), 'no such line');
  send('keydown', false, { key: 'Tab' }); // read, so the next gesture takes it away
  wire((async () => [200, {}]) as never, () => {}, () => {}); // prettier-ignore
  await run(() => Promise.reject(new TypeError('Failed to fetch')));
  assert.equal(refused(), 'Failed to fetch');
  keepRefusal();
  unsaid();
  takeRefusal();
  assert.equal(refused(), '');
});

// Breaks (review of #989, N3): a refusal of long ago back with a later reload, when it may be untrue.
test('a refusal is kept over a reload within 10 s of it', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const after = (ms: number) => {
    unsaid();
    refuse('in use');
    t.mock.timers.tick(ms);
    keepRefusal();
    unsaid();
    takeRefusal();
    return refused();
  };
  assert.equal(after(9_000), 'in use');
  assert.equal(after(11_000), '');
});

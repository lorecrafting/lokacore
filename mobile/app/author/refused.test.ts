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
const { keepRefusal, refuse, refused, takeRefusal, unsaid } = await import('./build/refused.tsx');
const { seek } = await import('./build/search.tsx');
const send = (type: string, inside = false, more = {}) => {
  const closest = (s: string) => (inside && s.includes('loka-refused') ? {} : null);
  for (const run of heard[type]!) run({ target: { closest }, ...more });
};
const press = (inside = false, between = () => {}) => {
  send('mousedown', inside);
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

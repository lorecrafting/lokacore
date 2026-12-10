import assert from 'node:assert/strict';
import { test } from 'node:test';
import { picks } from '../play/scene_lines.ts';

// Breaks (loka-hcnlh.146): `k in unlinkable` reads the prototype chain, so a dialogue named like an
// Object key (`constructor`, `toString`) was never offered to a then, while a truly unlinkable one must stay out.
test("a then's picks offer a dialogue named like an Object key, never an unlinkable one", () => {
  const nodes = ['constructor', 'toString', 'greet', 'locked'].map((k) => ({
    ref: `dialogue:mine/dialogues/${k}`,
    kind: 'dialogue',
  }));
  assert.deepEqual(picks('then', nodes, { locked: 'a sequence' }), [
    'constructor',
    'toString',
    'greet',
    'end',
  ]);
});

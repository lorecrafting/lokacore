// The dock's one Attack (book-ui.md, The fight's dock): which foe it turns to, and how it is told apart.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Button } from './presenter.ts';

const { nextAttack } = await import('./foes.ts');

const words: Record<string, string> = {
  g: 'goblin',
  w: 'wolf',
  'a.g': 'a goblin',
  'a.w': 'a wolf',
};
const text = (key: string) => words[key] ?? key;
const foe = (id: string, bare: string) => ({
  id,
  name: `a.${bare}`,
  words: { article: 'a', bare },
});
const attack = (o: { id: string; name: string }) =>
  ({ command: 'attack', label: `Attack ${text(o.name)}`, target_ids: [o.id] }) as unknown as Button;
const [a, b, c, wolf] = [foe('1', 'g'), foe('2', 'g'), foe('3', 'g'), foe('4', 'w')];

// Breaks: two alike read "Attack the goblin"; three alike turn back to the last foe, not on to the next;
// a foe the view does not offer is turned to.
const TABLE: [string, (typeof a)[], typeof a, (typeof a)[], string, string][] = [
  ['two alike', [a, b], a, [b], '2', 'Attack the other goblin'],
  ['three alike, on the first', [a, b, c], a, [b, c], '2', 'Attack another goblin'],
  ['three alike, on the second', [a, b, c], b, [a, c], '3', 'Attack another goblin'],
  ['three alike, on the last', [a, b, c], c, [a, b], '1', 'Attack another goblin'],
  ['unlike', [a, wolf], a, [wolf], '4', 'Attack the wolf'],
  ['two alike, neither fought', [wolf, a, b], wolf, [a, b], '1', 'Attack a goblin'],
  ['the next not offered', [a, b, wolf], a, [wolf], '4', 'Attack the wolf'],
];
for (const [name, foes, at, open, id, label] of TABLE)
  test(`the dock's Attack: ${name}`, () => {
    const combat = { opponent_id: at.id, name: at.name, active_opponents: foes } as never;
    const next = nextAttack(combat, open.map(attack), text);
    assert.deepEqual([next?.b.target_ids[0], next?.label], [id, label]);
  });

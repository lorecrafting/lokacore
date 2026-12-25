// A quest in sentences (author/build/questsaid.ts): what each says; where a press on one leads is quest.test.ts's.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beginSaid, goalSaid, isSaid, lateSaid, waysSaid } from './build/questsaid.ts';
import type { Piece } from './build/itemsaid.ts';

const named = (kind: string, v: unknown) => (kind === 'text' ? String(v) : `${kind} ${v}`);
const v = (text: string, ...path: (string | number)[]) => ({ text, path });
const read = (said: Piece[][]) =>
  said.map((s) => s.map((p) => (typeof p === 'string' ? p : p.text)).join('')).join(' ');
const paths = (said: Piece[][]) =>
  said.flat().flatMap((p) => (typeof p !== 'string' && 'path' in p ? [p.path.join('.')] : []));

// Breaks: a full stop doubled after speech, a hint's minutes lost, or a press on the hints that opens the other stage's.
test('how it begins', () => {
  const hint = (after: number, text: string) => ({ after, text });
  const q = {
    offer: { label: 'Take it', target: { npc: 'hob' } },
    journal: { active_variants: [{}], hints: { active: [hint(5, 'Look up.')] } },
  };
  const said = beginSaid(q, v, named, []);
  assert.equal(
    read(said),
    'The player picks “Take it” with npc hob. Its words change with 1 condition. After 5 minutes, a hint: “Look up.”',
  );
  assert.deepEqual(paths(said), ['offer', 'journal.active_variants', 'journal.hints.active']);
  assert.equal(read(beginSaid({}, v, named, [])), 'Nothing starts it yet.');
  const more = { journal: { hints: { objectives_met: [1, 5, 9].map((n) => hint(n, 'x')) } } };
  assert.match(
    read(goalSaid(more, v, named, false)),
    /It gives 3 hints, after 1, 5 and 9 minutes\.$/,
  );
});

// Breaks: a kind of goal unsaid, or its patrol or expedition with no press of its own.
test('its goal, whichever kind it is', () => {
  const goal = (objective: object, more = {}) => goalSaid({ objective, ...more }, v, named, false);
  assert.equal(read(goal({ policy: 'p' })), 'When condition p.');
  assert.equal(
    read(goal({ item_acquired: 'ring' })),
    'When the player gets item ring after it starts.',
  );
  const patrol = goal({ evidence: 'patrol' }, { patrol: { npc: 'hob' } });
  assert.equal(read(patrol), 'When a patrol led by npc hob is over.');
  assert.deepEqual(paths(patrol), ['objective', 'patrol']);
  const walk = goal({ evidence: 'expedition' }, { expedition: {} });
  assert.deepEqual(
    [read(walk), paths(walk)],
    ['When an expedition is walked to its end.', ['objective', 'expedition']],
  );
  assert.equal(read(goal({ evidence: 'current_state' })), 'The goal is not set yet.');
  assert.deepEqual(paths(goal({ policy: 'p' }, { exchange: {} })), ['objective', 'exchange']);
  assert.match(read(goalSaid({}, v, named, true)), /written in the quest it extends/);
});

// Breaks: a rule named by its author read as if it were a moment, or time running out at a fixed hour said to have no end.
test('what brings an end, and what it is', () => {
  const way = (kind: string, words: string) => ({ kind, words, key: words });
  const all = [way('dialogue', '“Yes” to Hob'), way('action', 'sell'), way('scene', 'Dream'), way('reaction', 'When it rains'), way('reaction', 'Rain')]; // prettier-ignore
  assert.equal(read(waysSaid(all)), 'The player says “Yes” to Hob. The player does sell. The cutscene Dream plays. When it rains. The rule Rain runs.'); // prettier-ignore
  const dur = (n: number) => `${n}s`;
  assert.equal(read([lateSaid({ after: 9 }, v, dur)]), 'Time runs out 9s after it starts.');
  assert.equal(read([lateSaid({ at: 9 }, v, dur)]), 'Time runs out.');
  assert.equal(read(isSaid({ name: 'Done!', repeatable: true }, v, named)), 'The journal calls it “Done!” It can be taken again and again.'); // prettier-ignore
});

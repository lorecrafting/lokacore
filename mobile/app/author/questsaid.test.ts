// A quest in sentences (author/build/questsaid.ts): what each says; where a press on one leads is quest.test.ts's.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beginSaid, calledSaid, goalSaid, isSaid, lateSaid, waysSaid } from './build/questsaid.ts';
import type { Piece } from './build/itemsaid.ts';
const { leading } = await import('./build/leads.ts');
const { known } = await import('./build/known.ts');

const named = (kind: string, v: unknown) => (kind === 'text' ? String(v) : `${kind} ${v}`);
const v = (text: string, ...path: (string | number)[]) => ({ text, path });
const read = (said: Piece[][]) =>
  said.map((s) => s.map((p) => (typeof p === 'string' ? p : p.text)).join('')).join(' ');
const paths = (said: Piece[][]) =>
  said.flat().flatMap((p) => (typeof p !== 'string' && 'path' in p ? [p.path.join('.')] : []));

// Breaks: a quest a rule starts, or one the game does not hold yet, said to have no start; a full stop doubled after speech, a hint's minutes lost, or a press on the hints that opens the other stage's.
test('how it begins', () => {
  const hint = (after: number, text: string) => ({ after, text });
  const q = {
    offer: { label: 'Take it', target: { npc: 'hob' } },
    journal: { active_variants: [{}], hints: { active: [hint(5, 'Look up.')] } },
  };
  const said = beginSaid(q, v, named, [], true);
  assert.equal(
    read(said),
    'The player picks “Take it” with npc hob. Its words change with 1 condition. After 5 real minutes, a hint: “Look up.”',
  );
  assert.deepEqual(paths(said), ['offer', 'journal.active_variants', 'journal.hints.active']);
  assert.equal(read(beginSaid({}, v, named, [], true)), 'Nothing starts it yet.');
  assert.equal(
    read(beginSaid({}, v, named, [], false)),
    'What starts it shows once the game has it.',
  );
  const rule = { kind: 'reaction', words: 'When it rains', key: 'r' };
  assert.equal(read(beginSaid({}, v, named, [rule], true)), 'When it rains.');
  const more = { journal: { hints: { objectives_met: [1, 5, 9].map((n) => hint(n, 'x')) } } };
  assert.match(
    read(goalSaid(more, v, named, false)),
    /It gives 3 hints, after 1, 5 and 9 real minutes\.$/,
  );
});

// Breaks: a hint that time runs out before shown as if the player saw it (the engine shows one at `after` real minutes of the limit's own clock), or one in time said to be late.
test('a hint that comes after time runs out', () => {
  const late = (after: number[], rate?: number) =>
    read(beginSaid({ deadline: { after: 86400 }, journal: { hints: { active: after.map((n) => ({ after: n, text: 'x' })) } } }, v, named, [], true, rate)); // prettier-ignore
  assert.match(late([30], 50), /Time runs out before the hint shows\.$/); // a game day is 28.8 real minutes
  assert.doesNotMatch(late([28], 50), /Time runs out/);
  assert.match(late([24], 60), /before the hint shows/, 'time runs out first as both come at once');
  assert.match(late([5, 29, 40], 50), /Time runs out before the hint after 29\.$/);
  assert.doesNotMatch(late([5, 28], 50), /Time runs out/);
  assert.match(late([5, 24], 60), /before the hint after 24/, 'of several too');
  const met = { deadline: { after: 86400 }, journal: { hints: { objectives_met: [{ after: 30, text: 'x' }] } } }; // prettier-ignore
  assert.match(
    read(goalSaid(met, v, named, false, 50)),
    /before the hint shows\.$/,
    'the goal met',
  );
  assert.doesNotMatch(late([30]), /Time runs out/, 'no real clock');
});

// Breaks: a kind of goal unsaid, a swap said to wait for a condition the engine does not read, a part of another kind of goal not said, or its patrol or expedition with no press of its own.
test('its goal, whichever kind it is', () => {
  const goal = (objective: object, more = {}) => goalSaid({ objective, ...more }, v, named, false);
  assert.equal(read(goal({ policy: 'p' })), 'When condition p.');
  assert.equal(
    read(goal({ item_acquired: 'ring' })),
    'When the player gets item ring after it starts.',
  );
  const patrol = goal({ evidence: 'patrol' }, { patrol: { npc: 'hob' } });
  assert.equal(read(patrol), 'When a patrol led by npc hob is completed.');
  assert.deepEqual(paths(patrol), ['objective', 'patrol']);
  const walk = goal({ evidence: 'expedition' }, { expedition: {} });
  assert.deepEqual(
    [read(walk), paths(walk)],
    ['When an expedition is walked to its end.', ['objective', 'expedition']],
  );
  assert.equal(read(goal({ evidence: 'current_state' })), 'The goal is not set yet.');
  const swap = { exchange: {} };
  assert.equal(
    read(goal({ evidence: 'current_state' }, swap)),
    'When its swap of items can be made.',
  );
  assert.match(
    read(goal({ policy: 'p' }, swap)),
    /It does not wait until condition p: a swap sets its own goal\.$/,
  );
  assert.deepEqual(paths(goal({ policy: 'p' }, swap)), ['exchange', 'objective']);
  const left = goal({ policy: 'p' }, { patrol: {}, expedition: {} });
  assert.match(
    read(left),
    /It also has a patrol, which this goal does not use\. It also has an exp/,
  );
  assert.deepEqual(paths(left), ['objective', 'patrol', 'expedition']);
  assert.match(read(goalSaid({}, v, named, true)), /written in the quest it extends/);
  assert.doesNotMatch(
    read(goalSaid({ patrol: {} }, v, named, true)),
    /does not use/,
    'its parent may',
  );
});

// Breaks: a rule named by its author read as if it were a moment, or time running out at a fixed hour with no field to change it.
test('what brings an end, and what it is', () => {
  const way = (kind: string, words: string) => ({ kind, words, key: words });
  const all = [way('dialogue', '“Yes” to Hob'), way('action', 'sell'), way('scene', 'Dream'), way('reaction', 'When it rains'), way('reaction', 'Every hour'), way('reaction', 'Rain')]; // prettier-ignore
  assert.equal(read(waysSaid(all)), 'The player says “Yes” to Hob. The player does sell. The cutscene Dream plays. When it rains. Every hour. The rule Rain runs.'); // prettier-ignore
  const dur = (n: number) => `${n}s`;
  assert.equal(
    read([lateSaid({ after: 90 }, v, dur)]),
    'Time runs out 90s of game time after it starts.',
  );
  assert.equal(
    read([lateSaid({ after: 90 }, v, dur, 20)]),
    'Time runs out 90s of game time after it starts, about 5s of real time.',
  );
  assert.match(read([lateSaid({ after: 60 }, v, dur, 200)]), /about 1s of/, 'never none');
  assert.equal(read([lateSaid({ at: 9 }, v, dur)]), 'Time runs out at a set time.');
  assert.equal(read([calledSaid({ name: 'Done!' }, v, named)]), 'The journal calls it “Done!”');
  assert.equal(read(isSaid({ repeatable: true }, v)), 'It can be taken again and again.');
  assert.equal(read(isSaid({}, v)), 'It can be taken once.');
  assert.equal(read(isSaid({}, v, undefined, true)), '', 'its parent may say more');
});

// Breaks: a name in a sentence leading nowhere, or to another's page; a value that is no thing's name leading somewhere.
test('what a sentence names leads to its page', () => {
  const opened: string[] = [];
  known.open = (id) => void opened.push(id);
  const { named: say, leads } = leading(named);
  const said = [say('npc', 'hob'), say('item', { key: 'ring' }), say('condition', 'p'), say('npc', undefined)]; // prettier-ignore
  for (const text of said) leads(text)?.();
  assert.deepEqual(opened, ['npc:hob', 'item:ring']);
  const two = leading(() => 'a guard'); // two of one name: which it is, no one can say
  assert.ok((two.named('npc', 'gate'), two.named('npc', 'gate'), two.leads('a guard')));
  two.named('npc', 'wall');
  assert.equal(two.leads('a guard'), undefined);
});

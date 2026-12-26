// What an answer does, in sentences (author/build/talksaid.ts).
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { answerSaid, SAY, type Way } from './build/talksaid.ts';

const root = new URL('../../../', import.meta.url);
const read = (f: string) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const named = (kind: string, v: any) =>
  kind === 'step' ? v.op : kind === 'condition' ? 'so' : String(v?.key ?? v);
const told = (c: object, then: Way = 'back', failed?: Way) =>
  answerSaid(c, named, then, failed)
    .map((s) => s.said.map((p) => (typeof p === 'string' ? p : p.text)).join(''))
    .join(' ');

// Breaks: a field an answer can have that its page never says, so the author cannot see it is there.
test('every part of an answer is said, or stands over its sentences', () => {
  const all = Object.keys(read('schemas/source/defs.schema.json').$defs.DialogueChoice.properties);
  const over = ['label', 'narration', 'then', 'then_failed']; // its words, its reply, where it leads
  const rest = ['order']; // its place, seen where it stands; under Everything else
  assert.deepEqual([...Object.keys(SAY), ...over, ...rest].sort(), all.sort());
});

// Breaks: a test's outcome said of one with none; where it leads lost, or a failure's way said as the other's.
test('an answer says what it does, then where it leads', () => {
  const carving = {
    steps: [{ op: 'teach carving' }, { op: 'start a quest' }],
    lesson_payment: { to: 'teacher', resource: 'pennies', amount: 2 },
  };
  assert.equal(
    told(carving),
    'The player pays 2 pennies. What happens: teach carving and start a quest. Then back to the answers.',
  );
  const lean = {
    policy: {},
    steps: [],
    check: { kind: 'opposed', skill: 'intimidate', rating: 3 },
  };
  assert.equal(
    told(lean, { line: 'Out!' }, 'end'),
    'Offered only if so. It tests intimidate against 3. It leads to “Out!”. If failed, the talk ends.',
  );
  assert.equal(
    told(
      {
        ...lean,
        policy: undefined,
        steps: [{ op: 'win' }],
        once: true,
        asked: true,
        story_point: 'fate/told',
      },
      'end',
      { line: 'No.' },
    ),
    'It tests intimidate against 3. If passed, it cannot be picked again. If passed, it dims. If passed, win. If passed, it reaches fate: told. Then the talk ends. If failed, it leads to “No.”.',
    'a failed test does none of it',
  );
  const always = { availability: { from: 1 }, narration_variants: [{}], check: lean.check };
  assert.equal(
    told(always),
    'Offered only from a set time. It tests intimidate against 3. It has 1 other reply. Then back to the answers.',
    'hours and other words ask for no test passed',
  );
  assert.equal(told({}, { line: '"Now?"' }), 'It leads to "Now?".', 'not in marks twice');
  assert.equal(told({}, {}), 'It leads to an unwritten line.', 'nor in marks at all');
  assert.equal(told({ once: true, asked: true }), 'It can be picked once. It dims once picked. Then back to the answers.'); // prettier-ignore
});

// Breaks: a part of an answer still waiting for what it needs (held.ts) told with `undefined` in it.
test('what is not given yet is said as …', () => {
  const said = (c: object) => told(c).split('. ')[0];
  assert.equal(said({ receive: {} }), 'The player gets …');
  assert.equal(said({ hand_over: {} }), 'The player gives …');
  assert.equal(said({ payment: {} }), 'They pay the player … …');
  assert.equal(said({ payment: { amount: 2 } }), 'They pay the player 2 …');
  assert.equal(said({ lesson_payment: { resource: 'pennies' } }), 'The player pays … pennies');
});

// Breaks: an answer of the sample world said with a value missing or a key shown as an object.
test('every answer of the sample world is said', () => {
  const cwd = new URL('cartridges/toolbox_showcase/', root);
  const all = globSync('**/dialogues/*.json', { cwd }).flatMap((f) =>
    Object.values(JSON.parse(readFileSync(new URL(f, cwd), 'utf8')).choices as object[]),
  );
  assert.ok(all.length > 30);
  assert.deepEqual(all.map((c) => told(c)).filter((s) => /…|undefined|\[object/.test(s)), []); // prettier-ignore
});

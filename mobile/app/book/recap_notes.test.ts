// The away recap's two notes: the quests still open, the hooks on the mind (book-ui.md, Away recap).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameView } from '../../packages/game-view/session.ts';
import { effects, rig } from './__tests__/hook-rig.ts';
import './__tests__/polish-book.test.ts'; // its loader reads the tsx
import { LABEL } from './labels.ts';
import type { Logs } from './logs.ts';
import { settle } from './recap.ts';

const { LogLines } = await import('./lines.tsx');

// A long absence's view: quests by title, each with its state and journal text; topics, a hook `open`.
type Quest = [title: string, state?: string, journal?: string];
const back = (quests: Quest[], topics: [label: string, open?: true][] = [], here: string[] = []) =>
  ({
    place: { id: 'green' },
    entities: here.map((id) => ({ id, kind: 'npc', name: id.replace(/\d/, '') })),
    time: 100,
    recap_after: 50,
    journal: quests.map(([title, state = 'active', journal = 'stage']) => ({
      title,
      state,
      journal,
    })),
    topics: topics.map(([label, open]) => ({ label, open })),
  }) as unknown as GameView;
const settled = (log: Logs['log'], view: GameView, told: string[] = [], was = view) => {
  const away = { from: 0, was, log: [], told };
  const s = { log, status: { kind: 'ready' }, projection: { view }, away };
  settle(s as unknown as Logs, (key) => `the ${key}`);
  return s as unknown as Logs;
};

// Breaks: a long absence with nothing told gives no entry, or a heading over nothing; the running
// head's quest is named again, or one with no journal text is taken for it; a finished quest or a
// topic that is no hook is named.
test('an absence with nothing told names what is open and on the mind', () => {
  const open = ['The dog and the bounty are still open.', 'The rock is on your mind.'];
  const view = back(
    [['dog', 'active', ''], ['letter'], ['bounty', 'objectives_complete'], ['cart', 'resolved']],
    [['badge'], ['rock', true]],
  );
  assert.deepEqual(settled([], view).log, [{ recap: [], notes: open, text: open.join(' ') }]);
  assert.deepEqual(settled([], view, ['rain']).log, [
    { recap: ['rain'], notes: open, text: [LABEL.awayRecap, ...open].join(' ') },
  ]);
});

// Break: an absence with nothing told, nothing else open and nothing on the mind leaves an empty entry,
// or a second one leaves the first's, emptied.
test('an absence with nothing to name leaves the log as it was', () => {
  const view = back([['letter']], [['badge']]);
  assert.deepEqual(settled(['a'], view).log, ['a']);
  const first = settled(['a'], back([['letter'], ['bounty']]));
  assert.equal(first.log.length, 2);
  const again = settled(first.log, view);
  assert.deepEqual([again.log, again.merged], [['a'], undefined]);
});

// Breaks: a cartridge's own line is taken for someone's coming or going; one of two with the same name stands
// for the other.
test('who came and who went is told by who they are, never by the words', () => {
  const told = ['The ferry arrives.', 'The ferry leaves.'];
  const [was, now] = [
    ['goblin1', 'crow'],
    ['goblin2', 'crow'],
  ].map((here) => back([], [], here));
  const [entry] = settled([], now!, told, was).log;
  assert.deepEqual((entry as { recap: string[] }).recap, [
    ...told,
    'The goblin leaves.',
    'The goblin arrives.',
  ]);
});

// Breaks: a fourth name is listed, or dropped without "more"; three names run on without an "and"; a name written small starts the sentence small.
test('a note names three, then how many more', () => {
  const quests = ['head', 'a', 'b', 'c', 'd'].map((q): Quest => [q]);
  const topics = ['f', 'g', 'h'].map((t): [string, true] => [t, true]);
  const [entry] = settled([], back(quests, topics)).log;
  assert.deepEqual((entry as { notes: string[] }).notes, [
    'The a, the b, the c and 1 more are still open.',
    'The f, the g and the h are on your mind.',
  ]);
});

// Breaks: a second absence draws the notes twice or keeps the old ones, or is not read.
test('a second absence replaces the notes of the same entry', () => {
  const first = settled([], back([['letter'], ['bounty']], [['rock', true]]), ['rain']);
  const again = settled(
    first.log,
    back(
      [['letter']],
      [
        ['rock', true],
        ['mill', true],
      ],
    ),
    ['wind'],
  );
  const notes = ['The rock and the mill are on your mind.'];
  const text = `${LABEL.awayRecap} ${notes[0]}`;
  assert.deepEqual(again.log, [{ recap: ['rain', 'wind'], notes, text }]);
  assert.deepEqual(again.merged, [text]);
});

// Breaks: each absence in a room leaves its own copy of a note in the log; an older entry loses what happened,
// or one that had notes alone leaves a blank line, or the lines after it change their numbers.
test('only the newest recap says what is open', (t) => {
  effects(t);
  const view = back([['letter'], ['bounty']]);
  const { log } = settled([], view, ['rain']);
  for (const told of [[], ['wind']]) settled((log.push('a press'), log), view, told);
  const notes = ['The bounty is still open.'];
  const text = `${LABEL.awayRecap} ${notes[0]}`;
  assert.deepEqual(log, [
    { recap: ['rain'], notes: [], text: LABEL.awayRecap },
    'a press',
    { recap: [], notes: [], text: '' },
    'a press',
    { recap: ['wind'], notes, text },
  ]);
  const page = rig(t)(() => LogLines({ lines: log })) as any;
  const drawn = page.props.children.flatMap((block: any) => block.props.children);
  assert.deepEqual(
    drawn.map((l: any) => l.key),
    ['0', '1', '3', '4'],
  );
});

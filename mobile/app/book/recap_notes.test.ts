// The away recap's two notes: the quests still open, the hooks on the mind (book-ui.md, Away recap).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameView } from '../../packages/game-view/session.ts';
import { LABEL } from './labels.ts';
import type { Logs } from './logs.ts';
import { settle } from './recap.ts';

// A long absence's view: quests by title, each with its state and journal text; topics, a hook `open`.
type Quest = [title: string, state?: string, journal?: string];
const back = (quests: Quest[], topics: [label: string, open?: true][] = []) =>
  ({
    time: 100,
    recap_after: 50,
    journal: quests.map(([title, state = 'active', journal = 'stage']) => ({
      title,
      state,
      journal,
    })),
    topics: topics.map(([label, open]) => ({ label, open })),
  }) as unknown as GameView;
const settled = (log: Logs['log'], view: GameView, told: string[] = []) => {
  const s = { log, status: { kind: 'ready' }, projection: { view }, away: { from: 0, log: told } };
  settle(s as unknown as Logs, (key) => `the ${key}`);
  return s as unknown as Logs;
};

// Breaks: a long absence with nothing told gives no entry, or a heading over nothing; the running
// head's quest is named again, or one with no journal text is taken for it; a finished quest or a
// topic that is no hook is named.
test('an absence with nothing told names what is open and on the mind', () => {
  const open = ['You have the dog, the bounty still open.', 'You have the rock on your mind.'];
  const view = back(
    [['dog', 'active', ''], ['letter'], ['bounty', 'objectives_complete'], ['cart', 'resolved']],
    [['badge'], ['rock', true]],
  );
  assert.deepEqual(settled([], view).log, [{ recap: [], notes: open, text: open.join(' ') }]);
  assert.deepEqual(settled([], view, ['rain']).log, [
    { recap: ['rain'], notes: open, text: [LABEL.awayRecap, ...open].join(' ') },
  ]);
});

// Break: an absence with nothing told, or only someone gone and come back, nothing else open and nothing
// on the mind leaves an empty entry.
test('an absence with nothing to name leaves the log as it was', () => {
  const view = back([['letter']], [['badge']]);
  for (const told of [[], ['Maud leaves.', 'Maud arrives.']])
    assert.deepEqual(settled(['a'], view, told).log, ['a']);
});

// Breaks: a fourth name is listed, or dropped without "more".
test('a note names three, then how many more', () => {
  const quests = ['head', 'a', 'b', 'c', 'd', 'e'].map((q): Quest => [q]);
  const topics = ['f', 'g', 'h'].map((t): [string, true] => [t, true]);
  const [entry] = settled([], back(quests, topics)).log;
  assert.deepEqual((entry as { notes: string[] }).notes, [
    'You have the a, the b, the c and 2 more still open.',
    'You have the f, the g, the h on your mind.',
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
  const notes = ['You have the rock, the mill on your mind.'];
  const text = `${LABEL.awayRecap} ${notes[0]}`;
  assert.deepEqual(again.log, [{ recap: ['rain', 'wind'], notes, text }]);
  assert.deepEqual(again.merged, [text]);
});

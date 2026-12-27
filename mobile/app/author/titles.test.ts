// What Build calls a cutscene: a whole sentence, by what it plays on (loka-mgcff.26). A rule's: kernel/ts/test/titles.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

const { give } = await import('./build/given.ts');
const { whenPlays } = await import('./build/trigger.tsx');

/** Each moment a cutscene plays on, and its title. */
const SCENES: [Record<string, unknown>, string][] = [
  [{ start: true }, 'When a new game starts'],
  [{ entered: 'the_inn' }, 'When the player enters the inn'],
  [{ entered_area: 'shore' }, 'When the player enters the area Shore'],
  [{ story_point: 'letter_fate', outcome: 'burn' }, 'When the player says “Burn it”'],
  [{ story_point: 'letter_fate', outcome: 'keep' }, 'When letter fate reaches keep'], // its answer is unwritten
  [{ quest: 'the_key', outcome: 'won' }, 'When the key ends as won'],
  [{ action: 'dig' }, 'When the player does dig'],
  [{ rest: { room: 'the_inn', detail: 'bed' } }, 'When the player sleeps at bed in the inn'],
];
// Breaks: a cutscene's title that tells its keys where the page tells the answer
test('every moment a cutscene plays on is a whole sentence as its title', () => {
  const dialogue = { cartridge_id: 'w', cartridge_version: '1', kind: 'dialogue', key: 'ask' };
  const outcomes = { burn: { choice: 'burn', dialogue }, keep: { choice: 'keep', dialogue } };
  const text: Record<string, string> = { b: 'Burn it', k: '~' };
  const canon = {
    scenes: Object.fromEntries(SCENES.map(([on], i) => [`w@1:scene/${i}`, { on }])),
    story_points: { 'w@1:story_point/letter_fate': { outcomes } },
    dialogues: { 'w@1:dialogue/ask': { choices: { burn: { label: 'b' }, keep: { label: 'k' } } } },
  };
  give({ canon: () => canon, game: { text: (k: string) => text[k] } } as never);
  assert.deepEqual(SCENES.map((_, i) => whenPlays(`w@1:scene/${i}`)), SCENES.map(([, title]) => title)); // prettier-ignore
});

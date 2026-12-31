import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { State, World } from '../../../kernel/ts/src/runtime/decision.ts';
import { green } from '../../../kernel/ts/test/showcase_fixture.ts';
import { damaged } from './shape-save.ts';

const sound = green();
const withRow = (section: keyof State, key: string, row: unknown): World => ({
  ...sound,
  state: { ...sound.state, [section]: { ...(sound.state[section] as object), [key]: row } },
});

// Breaks: a section is left out of the row checks, so its damage reads as our fault and the player
// of a save that cannot be shown has no Start over (docs/system/save.md).
test('an empty row of any section, or a body that stands nowhere, is damage; a sound world is not', () => {
  assert.equal(damaged(sound), false);
  const sections = [
    'visited_rooms observed_npcs bleeds statuses levelling built water liquids fuel patrols',
    'expeditions population_plans population_slots crows escorts encounters created characters',
    'barriers cooldowns resources choices containers quests',
  ].flatMap((line) => line.split(' ')) as (keyof State)[];
  for (const section of sections)
    assert.equal(damaged(withRow(section, 'x', {})), true, `${section}: {}`);
  assert.equal(damaged(withRow('containers', sound.body, sound.body)), true);
});

// Breaks: a row of the right shape that no play writes (a level below its pool's floor or written
// after now, a quest bound to nothing) stops the first screen and offers no Start over.
test('a level below the floor or after now, and a quest bound to nothing, are damage', () => {
  const ash = Object.keys(sound.state.resources!).find((k) => k.includes('"ash"'))!;
  const quest = { quest: {}, scope: {}, state: 'active' };
  const cases: [keyof State, string, unknown, boolean][] = [
    ['resources', ash, { value: 0, at: 0 }, false],
    ['resources', ash, { value: -1, at: 0 }, true],
    ['resources', ash, { value: 0, at: sound.state.clock + 1 }, true],
    ['quests', 'q', { ...quest, bindings: [] }, false],
    ['quests', 'q', { ...quest, bindings: [null] }, true],
    ['quests', 'q', { ...quest, bindings: {} }, true],
  ];
  for (const [section, key, row, expected] of cases)
    assert.equal(damaged(withRow(section, key, row)), expected, JSON.stringify(row));
});

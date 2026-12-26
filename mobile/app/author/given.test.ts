// Build's room line lookup (F5.3), apart from the page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { give, needed, roomLine, waitGoes, type Game } from './build/given.ts';

// Breaks: a carried rope given the line of the rope that lies in the room, both drawn in the same words; a room line
// for a thing that has none, or for one the story lists no id of (a spawned one).
test("a thing's room line is found by the thing, not its name", () => {
  const rope = (room_line?: string) => ({ name: 'item.rope.name', room_line });
  give({
    game: {
      view: () => ({}) as never,
      text: (key) => `${key} words`,
      entityIds: () => ({ 'c@1:npc/goblin': 'e1', 'c@1:item/rope': 'e2', 'c@1:item/rope2': 'e3' }),
    },
    canon: () =>
      ({
        npcs: { 'c@1:npc/goblin': { name: 'npc.goblin.name', room_line: 'npc.goblin.room' } },
        items: { 'c@1:item/rope': rope('item.rope.room'), 'c@1:item/rope2': rope() },
      }) as never,
    here: () => 'yard',
  } satisfies Game);
  assert.deepEqual(
    ['e1', 'e2', 'e3', 'e9'].map((id) => roomLine(id)?.words),
    ['npc.goblin.room words', 'item.rope.room words', undefined, undefined],
  );
});

// Breaks (loka-a3juf): the Checks tab counting a line a room does without; or leaving out a name or a look beside it, a line with
// some of its words written, or everything when no game is up yet.
test('a blank line in a room is nothing to check; a blank name is', () => {
  const heard = {
    placeholders: { 'npc.hob.room': 'a:1', 'npc.hob.night': 'a:2', 'npc.hob.name': 'a:3' },
  };
  const room_line_variants = [{ description: 'npc.hob.night' }];
  const hob = { name: 'npc.hob.name', room_line: 'npc.hob.room', room_line_variants };
  let night = '~';
  const text = (key: string) => (key === 'npc.hob.night' ? night : '~');
  give({ game: { text }, canon: () => ({ npcs: { 'c@1:npc/hob': hob } }) } as never);
  assert.deepEqual(needed(heard).placeholders, { 'npc.hob.name': 'a:3' });
  night = '[Hob] sleeps.\n~';
  assert.deepEqual(Object.keys(needed(heard).placeholders), ['npc.hob.night', 'npc.hob.name']);
  give({ canon: () => undefined } as never);
  assert.deepEqual(needed(heard), heard);
});

// Breaks (review of PR #980, S8): the wait said to go where the player has none (no schedule, or a clock already runs), or
// where nothing starts a clock because an action takes time of its own; or not said where it does go.
test('only a world whose player can wait, and may start a clock, is told the wait goes', () => {
  const goes = (more: object, time_policy?: object, schedule: object = { schedule: 1 }) =>
    !!waitGoes({ manifest: { time_policy }, lock: { capabilities: schedule }, ...more });
  assert.deepEqual(
    [
      goes({}),
      goes({ actions: { a: { command: 'look' } }, scripted_actions: { b: {} } }),
      goes({}, undefined, {}),
      goes({}, { rate: 1 }),
      goes({ scripted_actions: { a: { duration: 60 } } }),
      goes({ actions: { a: { command: 'wait' } } }),
    ],
    [true, true, false, false, false, false],
  );
});

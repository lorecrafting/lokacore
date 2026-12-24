// Build's room line lookup (F5.3), apart from the page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { give, roomLine, type Game } from './build/given.ts';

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

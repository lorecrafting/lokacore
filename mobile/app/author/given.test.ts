// Build's room line lookup (F5.3), apart from the page: the drawn name to its thing's room line.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { give, roomLine, type Game } from './build/given.ts';

// Breaks: a thing found by its file's name key, so a person in a mood (its name variant drawn) or a
// thing drawn by its bare word shows no room line; a carried thing (not in the room) given one.
test('a room line is found by the drawn thing, whichever of its names the Book draws', () => {
  const entities = [
    { id: 'e1', name: 'npc.goblin.afraid', kind: 'npc' }, // a mood's name in force
    { id: 'e2', name: 'item.rope.name', words: { bare: 'item.rope.bare' }, kind: 'item' },
  ];
  give({
    game: {
      view: () => ({ view: { entities } }) as never,
      text: (key) => `${key} words`,
      entityIds: () => ({ 'c@1:npc/goblin': 'e1', 'c@1:item/rope': 'e2', 'c@1:item/key': 'e3' }),
    },
    canon: () =>
      ({
        npcs: { 'c@1:npc/goblin': { name: 'npc.goblin.name', room_line: 'npc.goblin.room' } },
        items: {
          'c@1:item/rope': { name: 'item.rope.name', room_line: 'item.rope.room' },
          'c@1:item/key': { name: 'item.key.name', room_line: 'item.key.room' },
        },
      }) as never,
    here: () => 'yard',
  } satisfies Game);
  assert.deepEqual(roomLine('npc.goblin.afraid'), {
    key: 'npc.goblin.room',
    words: 'npc.goblin.room words',
  });
  assert.equal(roomLine('item.rope.bare')?.key, 'item.rope.room');
  assert.equal(roomLine('item.key.name'), undefined, 'a carried thing given a room line');
});

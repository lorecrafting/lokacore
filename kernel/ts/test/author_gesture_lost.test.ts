// A gesture whose later call goes unanswered (loka-hcnlh.140): a compile's Book reload aborts the
// page's fetch after the server wrote, so a put-back would delete the node the gesture just made.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MapRoom } from '../play/map.ts';
import { editor } from '../play/mapedit.ts';

const start: MapRoom = {
  ref: 'room:start',
  key: 'start',
  file: 'rooms/start.json',
  area: null,
  title: 'start',
  exits: [],
};
const fetchLost = () => Promise.reject(new TypeError('Failed to fetch'));

/** Makes an NPC whose `/new` answers, then `/change` answers as `change` does and the room's source as
 * `source` does; the routes sent and the editor. */
async function made(
  change: () => Promise<{ ok: boolean; told: unknown }>,
  source = async () => ({ bytes: '{}', sha256: 'was' }),
) {
  const sent: string[] = [];
  const ed = editor({
    post: async (route) => {
      sent.push(route);
      if (route === 'new') return { ok: true, told: { id: 5, files: ['npcs/npc_1.json'] } };
      if (route === 'undo') return { ok: true, told: { id: 7 } };
      return change();
    },
    source,
    side: async (room) => ({ room }),
  });
  await assert.rejects(
    ed.made(start, 'npcs', 'npc_1'),
    /Failed to fetch|not found|change: no answer|changed since/,
  ); // the cause, not a crash after it
  return { sent, ed };
}

// Breaks: a fetch that never answered (TypeError), on the write or on the read between, taken as a refusal,
// so the gesture's put-back deletes the NPC its `/new` made (Build's palette and Contents then never show
// it); or the gesture left out of Undo.
test('an unanswered call puts back nothing and leaves the gesture to Undo', async () => {
  const { sent, ed } = await made(fetchLost);
  assert.deepEqual(sent, ['new', 'change']);
  assert.deepEqual(ed.last(), [5]);
  const unread = await made(fetchLost, fetchLost);
  assert.deepEqual(unread.sent, ['new']);
});

// Breaks: an ok status whose body was cut off (the Book's api answers null) taken as a refusal.
test('an ok answer without a body puts back nothing', async () => {
  const { sent } = await made(async () => ({ ok: true, told: null }));
  assert.deepEqual(sent, ['new', 'change']);
});

// Breaks: every rejection, or every answer without a body (a 500's plain text), taken as unanswered, so a
// refusal leaves the gesture half written.
test('a refused call or read still puts back the calls before it', async () => {
  const refused = await made(() => Promise.reject(new Error('npcs/npc_1.json: not found')));
  assert.deepEqual(refused.sent, ['new', 'change', 'undo']);
  assert.equal(refused.ed.undoable(), 0);
  const failed = await made(async () => ({ ok: false, told: null }));
  assert.deepEqual(failed.sent, ['new', 'change', 'undo']);
  const unread = await made(fetchLost, () =>
    Promise.reject(new Error('rooms/start.json: not found')),
  );
  assert.deepEqual(unread.sent, ['new', 'undo']);
});

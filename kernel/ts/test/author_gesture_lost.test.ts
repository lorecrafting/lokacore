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

/** An editor whose `/new` answers and whose `/change` fails as `fails` does; the routes it was sent. */
function made(fails: () => Promise<never>) {
  const sent: string[] = [];
  const ed = editor({
    post: async (route) => {
      sent.push(route);
      if (route === 'new') return { ok: true, told: { id: 5, files: ['npcs/npc_1.json'] } };
      if (route === 'undo') return { ok: true, told: { id: 7 } };
      return fails();
    },
    source: async () => ({ bytes: '{}', sha256: 'was' }),
  });
  return { sent, done: ed.made(start, 'npcs', 'npc_1') };
}

// Breaks: a fetch that never answered (TypeError) taken as a refusal, so the gesture's Undo deletes
// the NPC its `/new` made (Build's palette and Contents then never show it).
test('an unanswered call puts back nothing', async () => {
  const { sent, done } = made(() => Promise.reject(new TypeError('Failed to fetch')));
  await assert.rejects(done, /Failed to fetch/);
  assert.deepEqual(sent, ['new', 'change']);
});

// Breaks: every rejection taken as unanswered, so a refusal leaves the gesture half written.
test('a refused call still puts back the calls before it', async () => {
  const { sent, done } = made(() => Promise.reject(new Error('npcs/npc_1.json: not found')));
  await assert.rejects(done, /not found/);
  assert.deepEqual(sent, ['new', 'change', 'undo']);
});

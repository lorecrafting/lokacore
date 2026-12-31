import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fragment } from '../../../kernel/ts/test/fragment.ts';
import { elapsedHost as started } from './__tests__/elapsed-host.test.ts';
import { openGame } from './session.ts';

const sampler = fragment('protocol/fixtures/expedition_sampler_hash.json');

// Breaks: a save whose expedition's quest a rule failed on the way is refused, or its last step
// faults after the reopen, or the save of the route it then ends is refused.
test('a save whose route outlived its quest reopens, ends the route and walks out', (t) => {
  const bundle = sampler.bundle((c) => {
    c.lock.capabilities.reaction = c.manifest.requires.capabilities.reaction = 1;
    const quest = sampler.ref('quest', 'night_walk');
    c.reactions = {
      [`${sampler.prefix}:reaction/lose`]: {
        key: 'lose',
        on: { event: 'entity_entered_room', room: sampler.ref('room', 'hollow') },
        steps: [{ op: 'quest.fail', quest, outcome: 'lost' }],
      },
    };
  });
  const a = started(':memory:', { wall: 10000, mono: 0 }, bundle);
  t.after(() => a.sql.close());
  let game = a.game;
  const entry = () => game.view().view.journal.find((q) => q.quest.key === 'night_walk')!;
  const invoke = (action_key: string, input: object = {}, target_ids: string[] = []) => {
    const reply = game.invoke({ action_key, target_ids, input } as never);
    assert.equal(reply.kind === 'saved' && reply.decision.kind, 'accepted', JSON.stringify(reply));
  };
  const cairn = game
    .view()
    .view.notices!.find((n) => n.actions?.some((x) => x.action_key === 'begin_walk'))!;
  invoke('begin_walk', { transition: 'start' }, [cairn.id]);
  invoke('flee');
  invoke('move', { direction: 'west' });
  invoke('move', { direction: 'south' });
  assert.deepEqual([entry().state, entry().expedition?.status], ['failed', 'active']);
  for (const direction of ['north', 'east', 'north']) {
    game = openGame(a.db, bundle, a.host);
    invoke('move', { direction });
    assert.deepEqual([entry().state, entry().expedition?.status], ['failed', 'failed']);
  }
  game = openGame(a.db, bundle, a.host);
  assert.equal(game.view().view.place.title.key, 'room.road.title');
});

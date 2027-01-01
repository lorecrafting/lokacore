// Moves through real SQLite (mechanics.md "Moves"): what a fight has lined up after a reopen, and after the same press
// or the same advance again.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gameView, newWorld } from '../../../kernel/ts/src/index.ts';
import { at, movesCartridge } from '../../../kernel/ts/test/moves_world.ts';
import { openStory } from './authority.ts';
import { combatLines } from './combat-lines.ts';
import { bundled, coldReopen, elapsedHost } from './__tests__/elapsed-host.test.ts';

// Breaks: the list is gone after a reopen; a press sent again lines its move up twice; a round sent again uses a
// second move.
test('the moves lined up survive a reopen, and each press and round counts once', (t) => {
  const cartridge = movesCartridge();
  const bundle = bundled(cartridge as never);
  const fresh = newWorld(cartridge, '0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f' as never, [1, 2, 3, 4]);
  const releases = [{ fresh, content_hash: bundle.sha256 }] as const;
  const dir = mkdtempSync(join(tmpdir(), 'loka-moves-save-'));
  const path = join(dir, 'moves.db');
  let p = elapsedHost(path, undefined, bundle);
  t.after(() => {
    p.sql.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const open = () => {
    const s = openStory(p.db, releases, p.host);
    if (s.kind !== 'open') throw new Error(s.kind);
    return s;
  };
  let story = open();
  const reopen = () => {
    p.sql.close();
    p = elapsedHost(path, undefined, bundle);
    story = open();
  };
  let n = 0;
  const press = (action_key: string, target_ids: string[] = [], input = {}, again = false) => {
    const id = String(again ? n : ++n).padStart(12, '0');
    const invocation_id = `dddddddd-2011-4010-8010-${id}`;
    const actor_id = fresh.character;
    return story.invoke({ invocation_id, actor_id, action_key, target_ids, input }).kind;
  };
  const queue = () => gameView(story.world()).combat!.queue;

  assert.equal(press('choose_ancestry', [], { ancestry: 'archer' }), 'saved');
  assert.equal(press('move', [], { direction: 'south' }), 'saved');
  assert.equal(press('attack', [fresh.entityIds[`${at}:npc/wolf`]!]), 'saved');
  assert.equal(press('guard'), 'saved');
  assert.equal(press('blow'), 'saved');
  press('blow', [], {}, true);
  assert.deepEqual(queue(), ['guard', 'blow']);
  reopen();
  assert.deepEqual(queue(), ['guard', 'blow']);
  press('blow', [], {}, true);
  const from = story.world().state.clock;
  const span = { expected_run_id: story.runId(), from, until: from + 150 };
  assert.equal(story.elapsed(span).kind, 'saved');
  assert.deepEqual(queue(), ['blow']);
  story.elapsed(span);
  assert.deepEqual(queue(), ['blow']);
  reopen();
  assert.deepEqual(queue(), ['blow']);
  assert.equal(press('clear_queue'), 'saved');
  reopen();
  assert.equal(queue(), undefined);
  coldReopen(path, bundle);
});

// Breaks (book-ui.md "Live combat response"): the fight's page loses a move's words, its strike's (told in place of the fight's
// own) or why its round dropped it.
test("a move's lines are its fight's", () => {
  const strike = { attacks: 1, chance: 0, damage: 1, narration: { hit: 'on', miss: 'off' } };
  const cartridge = movesCartridge(
    (c) => (c.scripted_actions[`${at}:action/blow`].target.strike = strike),
  );
  const w = newWorld(cartridge, '0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f' as never, [1, 2, 3, 4]);
  const round = { outcome: 'job_ran', events: [], delta: { ops: [] } } as never;
  const keys = ['move.blow', 'on', 'off', 'move.blow.no', 'move.gamble.no', 'narration.ambient'];
  assert.deepEqual(combatLines(w, round, keys.map((key) => ({ key })) as never), [0, 1, 2, 3, 4]);
});

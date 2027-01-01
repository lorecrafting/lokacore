// A win through real SQLite (mechanics.md "A win"): what a fight has saved of a helpless foe, and the use its death
// counts, after a reopen and after the same press again.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gameView, newWorld } from '../../../kernel/ts/src/index.ts';
import { at, winCartridge } from '../../../kernel/ts/test/win_world.ts';
import { openStory } from './authority.ts';
import { bundled, coldReopen, elapsedHost } from './__tests__/elapsed-host.test.ts';

type Test = { after: (f: () => void) => void };

/** The save at the wolf (6 health), a blade for `damage` in hand. */
function save(t: Test, damage: number) {
  const cartridge = winCartridge((c) => {
    const { attack } = c.items[`${at}:item/bow`].weapon;
    attack.damage_min = attack.damage_max = damage;
  });
  const bundle = bundled(cartridge as never);
  const fresh = newWorld(cartridge, '0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f' as never, [1, 2, 3, 4]);
  const releases = [{ fresh, content_hash: bundle.sha256 }] as const;
  const wolf = [fresh.entityIds[`${at}:npc/wolf`]!];
  const dir = mkdtempSync(join(tmpdir(), 'loka-win-save-'));
  const path = join(dir, 'win.db');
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
  const s = {
    story: open(),
    n: 0,
    wolf,
    press,
    reopen,
    round,
    left,
    check: () => coldReopen(path, bundle),
  };
  /** Presses `action_key`, or the last press again. */
  function press(action_key: string, target_ids: string[] = [], input = {}, again = false) {
    const n = String(again ? s.n : ++s.n).padStart(12, '0');
    const invocation_id = `dddddddd-2010-4010-8010-${n}`;
    const actor_id = fresh.character;
    return s.story.invoke({ invocation_id, actor_id, action_key, target_ids, input }).kind;
  }
  function reopen() {
    p.sql.close();
    p = elapsedHost(path, undefined, bundle);
    s.story = open();
  }
  function round() {
    const from = s.story.world().state.clock;
    const span = { expected_run_id: s.story.runId(), from, until: from + 150 };
    assert.equal(s.story.elapsed(span).kind, 'saved');
  }
  function left() {
    const view = gameView(s.story.world());
    return [view.levelling!.experience, view.skills![0]!.uses];
  }
  const blade = [fresh.entityIds[`${at}:item/bow`]!];
  assert.equal(press('choose_ancestry', [], { ancestry: 'archer' }), 'saved');
  assert.equal(press('take', blade), 'saved');
  assert.equal(press('wear', blade), 'saved');
  assert.equal(press('move', [], { direction: 'south' }), 'saved');
  return s;
}

// Breaks: the save drops, or load refuses, the helpless foe of a fight reopened in its middle, so its win pays.
test('a held foe is still helpless after the save is reopened mid-fight', (t) => {
  const s = save(t, 2);
  assert.equal(s.press('cast', [], { word: 'hold' }), 'saved');
  assert.equal(s.press('attack', s.wolf), 'saved');
  s.reopen();
  s.round();
  s.reopen();
  const [row] = Object.values(s.story.world().state.encounters!);
  assert.deepEqual([row!.round, row!.helpless_ids], [3, s.wolf]);
  s.round();
  assert.deepEqual(s.left(), [0, 0]);
  s.check();
});

// Breaks: the press that won, sent again or after a reopen, counts a second win.
test('one win counts once, however often its press is sent', (t) => {
  const s = save(t, 6);
  assert.equal(s.press('attack', s.wolf), 'saved');
  assert.deepEqual(s.left(), [10, 1]);
  for (const again of [() => {}, s.reopen]) {
    again();
    s.press('attack', s.wolf, {}, true);
    assert.deepEqual(s.left(), [10, 1]);
  }
  s.check();
});

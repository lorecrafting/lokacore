import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TextKey } from '../../../kernel/ts/src/contracts.gen.ts';
import { fightMarks } from './combat-lines.ts';

// Breaks: a line told by an authored key of the cartridge's own, or in its other wording, loses its mark, a miss, a landed
// move, a bleed's end or a healing status gets one, a world without a queue marks any, or a death a receipt tells first, or in
// the death's own words, is not found (book-ui.md, Live combat response).
test("a fight's lines are marked by their pinned keys, in a world with a queue alone", () => {
  const combat = {
    queue: 4,
    narration: {
      npc_hit: 'a.hurt',
      npc_miss: 'a.miss',
      npc_volley_all: 'a.swings',
      player_volley_one: 'a.strokes',
      npc_died: 'a.fall',
    },
    tiers: [{ at_percent: 50, player_hit: 'a.maim', npc_hit: 'a.maul' }],
    conditions: [{ at_percent: 75, text: 'a.cuts' }],
  };
  const world = (combat: object) =>
    ({
      state: {},
      cartridge: {
        world: { combat, death: { narration: { player_died: 'd.fall' } } },
        alternates: { 'a.hurt': ['a.hurt_b'], 'a.fall': ['a.fall_b'] },
        bleeds: {
          wound: {
            narration: { applied: 'b.on', refreshed: 'b.more', tick: 'b.drip', ended: 'b.off' },
          },
        },
        statuses: {
          gored: { per_tick: -1, narration: { applied: 's.on', tick: 's.drip', expired: 's.off' } },
          mending: { per_tick: 3, narration: { applied: 's.well', tick: 's.knit' } },
        },
        scripted_actions: {
          bash: { target: { kind: 'move' }, reason: 'm.no_shield', outcomes: {} },
          chop: { target: { kind: 'none' }, reason: 'chop.no_axe', outcomes: {} },
        },
      },
    }) as never;
  const keys = [
    'a.hurt',
    'a.miss',
    'a.swings',
    'a.strokes',
    'a.maim',
    'a.maul',
    'a.cuts',
    'a.hurt_b',
  ];
  keys.push('b.on', 'b.more', 'b.drip', 'b.off', 's.on', 's.drip', 's.off', 's.well', 's.knit');
  keys.push('m.no_shield', 'chop.no_axe', 'a.fall_b');
  const lines = keys.map((key) => ({ key: key as TextKey }));
  const round = { events: [{ payload: { type: 'attack_result' } }], delta: { ops: [] } } as never;
  const { round: marks, death_line } = fightMarks(world(combat), round, lines);
  assert.deepEqual(
    Object.entries(marks!).map(([i, mark]) => `${keys[+i]} ${mark}`),
    [
      'a.hurt harm',
      'a.swings count',
      'a.strokes count',
      'a.maul harm',
      'a.cuts condition',
      'a.hurt_b harm',
      'b.on harm',
      'b.more harm',
      'b.drip harm',
      's.on harm',
      's.drip harm',
      'm.no_shield dropped',
    ],
  );
  assert.equal(death_line, 19);
  const fell = [{ key: 'd.fall' as TextKey }];
  assert.equal(fightMarks(world(combat), round, fell).death_line, 0);
  assert.equal(fightMarks(world({ ...combat, queue: undefined }), round, lines).round, undefined);
});

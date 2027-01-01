// The combat signpost's "without it in hand you fight with your fists" (cartridge.json player_attack; loka-yv6fu.3).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { World } from '../src/runtime/decision.ts';
import { engaged } from '../src/mechanics/combat/shared.ts';
import {
  fight,
  fresh,
  go,
  id,
  leave,
  npc,
  play,
  PLAYER_FIRST,
  say,
  seeded,
  SOCIAL,
  take,
  wait,
} from './showcase_fixture.ts';

const walk = (s: World, ...ways: string[]) => ways.reduce((x, d) => go(x, d).world, s);
const axe = take(walk(fresh(SOCIAL), 'north', 'west', 'west'), 'axe');

// Breaks: fists land nothing again, hit as often or as hard as the sword, or the axe, which is no
// weapon, hits like one. The player first: rolls 0 and 40, and only the 0 is under 40; 1 damage a hit.
test('unarmed: fists and the axe hurt the boar a little', () => {
  const inn = walk(axe, 'east', 'east', 'south');
  for (const s of [fresh(SOCIAL), inn].map((w) => walk(w, 'west', 'north'))) {
    const mine = fight(seeded(s, PLAYER_FIRST), 'boar').events.find(
      (e) => e.type === 'attack_result' && e.target_id === npc(s, 'boar'),
    );
    assert.deepEqual([mine?.hit, mine?.loss], [true, 1]);
  }
});

// Breaks: the Warden's or the watchman's physical resistance is missing or misses fists. 20 rounds each, two
// swings a round; showcase_combat 10 holds the sword on the Warden.
test('unarmed: fists, the axe and the sword cost the lawmen nothing', () => {
  const blows = (s: World, who: string) => {
    assert.equal(engaged(s, s.body)?.row.npc_id, npc(s, who));
    const mine = wait(s, s.state.clock + 20 * 300).events.filter(
      (e) => e.type === 'attack_result' && e.target_id === npc(s, who),
    );
    assert.ok(mine.length >= 20);
    return [mine.some((e) => e.hit), mine.some((e) => e.loss !== 0)];
  };
  const warden = (s: World) => {
    const twice = say(say(s, 'reeve', 'wrong').world, 'reeve', 'wrong').world;
    return go(leave(twice), 'east').world;
  };
  const watchman = (s: World) => walk(take(walk(s, 'down', 'down'), 'yard_purse'), 'up', 'down');
  const green = walk(axe, 'east', 'east', 'south', 'south');
  assert.deepEqual(blows(warden(go(fresh(SOCIAL), 'south').world), 'warden'), [true, false]);
  assert.deepEqual(blows(warden(green), 'warden'), [true, false]);
  assert.deepEqual(blows(watchman(fresh(SOCIAL)), 'watchman'), [true, false]);
  const sword = say(go(fresh(SOCIAL), 'west').world, 'aldous', 'learn').world;
  const wielded = play(sword, { type: 'wear', item_id: id(sword, 'item', 'training_sword') }).world;
  assert.deepEqual(blows(watchman(go(wielded, 'east').world), 'watchman'), [true, false]);
});

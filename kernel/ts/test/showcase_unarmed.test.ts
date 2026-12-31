// The combat signpost's "Without it your blows land nothing" (cartridge.json player_attack; loka-jc23s).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { World } from '../src/runtime/decision.ts';
import { engaged } from '../src/mechanics/combat/shared.ts';
import { fresh, go, id, leave, npc, play, say, SOCIAL, take, wait } from './showcase_fixture.ts';

// Breaks: a blow without a sword lands (fists, or the axe, which is no weapon), or the watchman's
// physical resistance is missing. 20 rounds each, two swings a round; showcase_combat 10 holds the sword on the
// Warden.
test('unarmed: fists and the axe never land; the sword costs the watchman nothing', () => {
  const blows = (s: World, who: string) => {
    assert.equal(engaged(s, s.body)?.row.npc_id, npc(s, who));
    const mine = wait(s, s.state.clock + 20 * 150).events.filter(
      (e) => e.type === 'attack_result' && e.target_id === npc(s, who),
    );
    assert.ok(mine.length >= 20);
    return [mine.some((e) => e.hit), mine.some((e) => e.loss !== 0)];
  };
  const walk = (s: World, ...ways: string[]) => ways.reduce((x, d) => go(x, d).world, s);
  const warden = (s: World) => {
    const twice = say(say(s, 'reeve', 'wrong').world, 'reeve', 'wrong').world;
    return go(leave(twice), 'east').world;
  };
  const watchman = (s: World) => walk(take(walk(s, 'down', 'down'), 'yard_purse'), 'up', 'down');
  const axe = take(walk(fresh(SOCIAL), 'north', 'west', 'west'), 'axe');
  assert.deepEqual(blows(warden(go(fresh(SOCIAL), 'south').world), 'warden'), [false, false]);
  assert.deepEqual(blows(warden(walk(axe, 'east', 'east', 'south', 'south')), 'warden'), [
    false,
    false,
  ]);
  assert.deepEqual(blows(watchman(fresh(SOCIAL)), 'watchman'), [false, false]);
  const sword = say(go(fresh(SOCIAL), 'west').world, 'aldous', 'learn').world;
  const wielded = play(sword, { type: 'wear', item_id: id(sword, 'item', 'training_sword') }).world;
  assert.deepEqual(blows(watchman(go(wielded, 'east').world), 'watchman'), [true, false]);
});

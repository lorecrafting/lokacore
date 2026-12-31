// loka-kgd.206 (docs/system/mechanics.md death@1, Revival): the showcase wakes the player at the
// Wayside Shrine three hours after a death, where the old keeper says one line per death (the fourth repeats), and the
// GameView carries the authored revival.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView } from '../src/index.ts';
import type { World } from '../src/runtime/decision.ts';
import { validate } from '../src/foundation/validate.ts';
import { key } from '../src/foundation/compose.ts';
import { resourceRef } from '../src/mechanics/resource.ts';
import { fight, fresh, go, MISS, ref, seeded, wait } from './showcase_fixture.ts';

const withHp = (w: World, entity: string, value: number): World => {
  const k = key({ kind: 'resource', entity_id: entity, resource: resourceRef(w, 'hp') });
  const row = { ...w.state.resources![k]!, value, at: w.state.clock };
  return { ...w, state: { ...w.state, resources: { ...w.state.resources, [k]: row } } };
};
const keeper = (lines: string[]) => lines.filter((l) => l.startsWith('npc.keeper.'));
/** The hours the player lies fallen, waited out to the waking. */
const waking = (w: World) => wait(w, w.state.clock + w.cartridge.world!.death!.wake_after!);
const walk = (w: World, ways: string[]) => ways.reduce((at, way) => go(at, way).world, w);
const shrine = (w: World) => w.roomIds[ref('room', 'wayside_shrine')];

// Breaks: the keeper is silent, says a line twice, skips one, stops at the third, speaks before
// the waking line (the Book's arrival split would leave him on the fight page), or the body wakes
// anywhere but the shrine.
test('five deaths at the boar: the keeper greets each in order, then repeats his last line', () => {
  let w = walk(fresh('5ca5e000-0000-4000-8000-0000000002a6'), ['west', 'north']);
  const said: string[][] = [];
  for (let death = 1; death <= 5; death += 1) {
    const r = fight(seeded(withHp(w, w.body, 1), MISS), 'boar');
    assert.ok(r.lines.includes('combat.player_died'), `death ${death}`);
    const up = waking(r.world);
    assert.equal(up.world.state.containers[up.world.body], shrine(up.world));
    said.push([...keeper(r.lines), ...up.lines]);
    w = walk(up.world, ['down', 'west', 'west', 'north']);
  }
  const woke = (n: number) => ['death.woke', `npc.keeper.revived_${n}`];
  assert.deepEqual(said, [woke(1), woke(2), woke(3), woke(4), woke(4)]);
});

// Breaks: a keeper line loses its npc_present guard, so he speaks from an empty shrine when the
// body wakes elsewhere (four deaths reach every line rule).
test('a body that wakes away from the keeper hears nothing from him', () => {
  const at = fresh('5ca5e000-0000-4000-8000-0000000002a9');
  const death = at.cartridge.world!.death!;
  const inn = { ...death, shrine: { ...death.shrine, key: 'crossroads_inn' } };
  const world = { ...at.cartridge.world!, death: inn };
  let w: World = walk({ ...at, cartridge: { ...at.cartridge, world } }, ['west', 'north']);
  for (let death = 1; death <= 4; death += 1) {
    const r = fight(seeded(withHp(w, w.body, 1), MISS), 'boar');
    const up = waking(r.world);
    assert.equal(
      up.world.state.containers[up.world.body],
      up.world.roomIds[ref('room', 'crossroads_inn')],
    );
    assert.deepEqual([...keeper(r.lines), ...up.lines], ['death.woke']);
    w = walk(up.world, ['west', 'north']);
  }
});

// Breaks: the GameView drops or reshapes the cartridge's revival, or the schema refuses it.
test('the GameView carries the authored revival', () => {
  const view = gameView(fresh('5ca5e000-0000-4000-8000-0000000002a8'));
  const lines = [1, 2, 3, 4, 5].map((n) => `death.revival.${n}`);
  assert.deepEqual({ ...view.revival }, { lines, seconds: 10 }); // loaded content has a null prototype
  assert.deepEqual(validate('GameView', view), []);
});

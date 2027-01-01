// Withy End (docs/design/trees-step-1-2027-01-01.md): the ways in that need the clock, a theft or a
// light, which a path file cannot play. The daytime ways are cartridges/toolbox_showcase/paths/withy_*.txt.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { World } from '../src/runtime/decision.ts';
import {
  DAY,
  fresh,
  go,
  HOUR,
  id,
  labels,
  perform,
  play,
  pool,
  refused,
  room,
  say,
  take,
  wait,
  where,
} from './showcase_fixture.ts';

const walk = (w: World, ...ds: string[]) => ds.reduce((x, d) => go(x, d).world, w);
const WET = 'condition.wet';
const hearth = () =>
  walk(fresh('5ca5e000-0000-4000-8000-00000000077a'), 'north', 'north', 'north', 'north', 'east');
const open = (w: World) => play(w, { type: 'open', direction: 'north' }).world;
const north = { type: 'move', direction: 'north' };
const wicket = { type: 'open', direction: 'north' };

// Breaks: a sleeper who still sees, or is never asleep (a theft seen); a gate kept all night.
test('the key comes off the sleeping Corm, and opens the wicket only when nobody keeps the gate', () => {
  let w = wait(hearth(), 23 * HOUR).world;
  const lift = play(w, { type: 'take', item_id: id(w, 'item', 'wicket_key') });
  assert.deepEqual(lift.lines, ['theft.unseen']);
  w = lift.world;
  w = walk(w, 'west', 'north', 'north');
  refused(w, wicket);
  w = wait(w, DAY + 3 * HOUR).world;
  w = go(open(w), 'north').world;
  assert.equal(where(w, w.body), room(w, 'hospice_court'));
  // Corm, back at six, shuts it: the key is no way out by day.
  refused(wait(w, DAY + 7 * HOUR).world, { type: 'move', direction: 'south' });
});

// Breaks: Dagna never nods (no lock to pick by night); a sleeper no noise wakes (a slip costs nothing).
test('a pick that slips wakes Dagna, and the lock is refused', () => {
  const w = walk(wait(hearth(), DAY + 1 * HOUR).world, 'west', 'north', 'north');
  const r = perform(w, 'pick_wicket').world;
  refused(r, { type: 'perform', action: 'pick_wicket' });
  refused(r, north);
});

// Breaks: wet hands that climb or force as well as dry ones; a forced press that spares the jar; a book
// nobody asked for that Merrin cannot take.
test('no lesson: dry hands up the rock, a shoulder to the press, and the book before it is asked for', () => {
  let w = take(take(hearth(), 'rushlight'), 'dripping');
  w = walk(w, 'west', 'north', 'east');
  assert.ok(labels(w).includes(WET));
  refused(w, { type: 'perform', action: 'climb_rock' });
  w = wait(w, 8 * HOUR).world;
  const hp = pool(w, 'hp')!;
  w = perform(w, 'climb_rock').world;
  assert.equal(pool(w, 'hp'), hp - 4);
  w = walk(w, 'north', 'down');
  refused(w, { type: 'perform', action: 'force_press' }); // dark
  w = play(w, { type: 'ignite', item_id: id(w, 'item', 'rushlight') }).world;
  w = perform(w, 'force_press').world;
  refused(w, { type: 'take', item_id: id(w, 'item', 'honey_jar') });
  w = take(w, 'sisters_book');
  w = walk(w, 'up', 'south', 'west', 'south', 'east', 'up');
  w = say(say(w, 'merrin', 'fetch').world, 'merrin', 'give').world;
  assert.equal(where(w, id(w, 'item', 'sisters_book')), id(w, 'npc', 'merrin'));
});

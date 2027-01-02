// Withy End as the blind replay of 2027-01-01 found it broken (loka-3vv5d.20); showcase_withy.test.ts holds its ways in.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pending } from '../src/mechanics/dialogue/shared.ts';
import type { World } from '../src/runtime/decision.ts';
import {
  attribute,
  fresh,
  go,
  HOUR,
  id,
  labels,
  leave,
  perform,
  play,
  refused,
  say,
  take,
  talk,
  wait,
} from './showcase_fixture.ts';

const walk = (w: World, ...ds: string[]) => ds.reduce((x, d) => go(x, d).world, w);
const act = (action: string) => ({ type: 'perform', action });
const has = (w: World, state: string) => labels(w).includes(`condition.${state}`);
const done = (w: World) => (pending(w, w.character) ? leave(w) : w);
const hearth = () =>
  walk(fresh('5ca5e000-0000-4000-8000-00000000077b'), 'north', 'north', 'north', 'north', 'east');
/** `choice` is not offered by `who` here. */
const withheld = (w: World, who: string, choice: string) => {
  const open = talk(w, who).world;
  const [continuation_id] = pending(open, open.character)!;
  refused(open, { type: 'choose', choice_id: choice, continuation_id });
};
/** In the sickroom with the book given, by the rock and a shoulder to the press; nothing learnt. */
const cured = () => {
  let w = walk(take(take(hearth(), 'rushlight'), 'dripping'), 'west', 'north', 'east');
  w = perform(wait(w, 8 * HOUR).world, 'climb_rock').world;
  w = walk(perform(wait(w, 9 * HOUR).world, 'climb_rock').world, 'north', 'down');
  w = play(w, { type: 'ignite', item_id: id(w, 'item', 'rushlight') }).world;
  w = take(perform(w, 'force_press').world, 'sisters_book');
  w = walk(w, 'up', 'south', 'west', 'south', 'east', 'up');
  return say(say(w, 'merrin', 'fetch').world, 'merrin', 'give').world;
};

// Breaks: a wet player weaker than a dry one, and told that the load is too heavy.
test('wet takes no strength', () => {
  const dry = walk(hearth(), 'west');
  const wet = walk(dry, 'north', 'east');
  assert.ok(has(wet, 'wet'));
  assert.equal(attribute(wet, 'str'), attribute(dry, 'str'));
});

// Breaks: after the cure, nobody left to practise on (Tend stays below what Merrin asks for good); a lesson
// offered before it can be taken; a bed that never runs out.
test('after the cure Jory is there to tend until Merrin has more to teach', () => {
  let w = done(say(cured(), 'merrin', 'tend').world);
  withheld(w, 'merrin', 'fever');
  assert.equal(say(w, 'merrin', 'more').lines[0], 'narration.merrin_teach.more');
  w = perform(perform(w, 'tend_beds').world, 'tend_beds').world;
  refused(w, act('tend_beds'));
  withheld(w, 'merrin', 'more');
  w = done(say(w, 'merrin', 'fever').world);
});

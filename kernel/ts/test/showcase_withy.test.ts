// Withy End (docs/design/trees-step-1-2027-01-01.md): the ways in that need the clock, a theft or a
// light, which a path file cannot play. The daytime ways are cartridges/toolbox_showcase/paths/withy_*.txt.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView } from '../src/index.ts';
import type { World } from '../src/runtime/decision.ts';
import {
  DAY,
  fact,
  fresh,
  go,
  HOUR,
  id,
  labels,
  leave,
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

// Breaks: Corm's key free to lift in his sight, or to anybody hidden, taught or not (no lock on him, no lesson in it).
test('the key stays with a Corm who is awake, until the player can hide from him', () => {
  const key = (w: World) => ({ type: 'take', item_id: id(w, 'item', 'wicket_key') });
  const hide = (w: World) => perform(w, 'hide_reeds').world;
  let w = walk(hearth(), 'west', 'north');
  refused(walk(w, 'north'), key(w));
  w = hide(hide(w));
  assert.ok(labels(w).includes('condition.hidden'));
  refused(walk(w, 'north'), key(w));
  w = walk(hide(leave(say(w, 'quill', 'quiet').world)), 'north');
  assert.deepEqual(play(w, key(w)).lines, ['theft.unseen']);
});

// Breaks: no nap; a nap nobody wakes from; the wicket left open behind a Corm who is back on his feet; a
// player shut in by it.
test('Corm sleeps on his feet from one to two: in by his key, and out by the window', () => {
  let w = walk(hearth(), 'west', 'north', 'north');
  refused(wait(w, 12 * HOUR + 1800).world, { type: 'take', item_id: id(w, 'item', 'wicket_key') });
  w = wait(w, 13 * HOUR).world;
  w = go(open(take(w, 'wicket_key')), 'north').world;
  w = wait(w, 14 * HOUR).world;
  refused(w, { type: 'move', direction: 'south' });
  w = walk(w, 'east', 'south', 'south', 'north', 'south', 'west', 'north'); // down the rock, and up it again
  refused(w, { type: 'perform', action: 'pick_wicket' });
});

// Breaks: wet hands that climb or force as well as dry ones; a fall that is a way up, or teaches nothing; a forced press that spares the jar; a book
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
  refused(w, north);
  refused(w, { type: 'perform', action: 'climb_rock' }); // wet again
  w = perform(wait(w, 9 * HOUR).world, 'climb_rock').world;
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

// The herbs and the healer. A draught is drunk by its name, whichever of the three bottles it is.
const many = (w: World, n: number, action: string) =>
  Array.from({ length: n }).reduce<World>((x) => perform(x, action).world, w);
const drink = (w: World, kind: string) => {
  const held = [1, 2, 3]
    .map((i) => id(w, 'item', `${kind}_0${i}`))
    .find((i) => where(w, i) === w.body);
  assert.ok(held, `no ${kind} in hand`);
  return play(w, { type: 'consume', item_id: held }).world;
};
const act = (action: string) => ({ type: 'perform', action });
const asleep = (w: World, who: string) => fact(w, 'is_asleep', id(w, 'npc', who)) === true;
/** At Ibb's bench, taught the herbs and the restoring draughts. */
const ibb = () => {
  const w = walk(hearth(), 'west', 'west');
  return leave(say(say(w, 'ibb', 'herbs').world, 'ibb', 'restoring').world);
};
/** The same, with the second lesson, which two draughts brewed have earned. */
const brewer = (lesson = 'changing') =>
  leave(
    say(many(many(ibb(), 2, 'pick_wound_leaf'), 2, 'brew_restoring_draught'), 'ibb', lesson).world,
  );
/** On the ledge with one length of ford-reed brewed, or as many bottles as are asked for. */
const diver = (bottles = 1) => {
  let w = brewer();
  for (let i = 0; i < bottles; i++) {
    w = perform(walk(w, 'east', 'north'), 'pick_ford_reed').world;
    w = perform(walk(w, 'south', 'west'), 'brew_divers_draught').world;
  }
  return walk(w, 'east', 'north', 'east');
};
const down = { type: 'move', direction: 'down' };

// Breaks: deep water that lets a dry breath or a flame through; a draught that does not.
test('the drain takes a long breath and no flame, until the chain is pulled, and then anybody', () => {
  let w = walk(hearth(), 'west', 'north', 'east');
  refused(w, down);
  w = diver();
  refused(w, down);
  w = drink(w, 'divers_draught');
  const lit = (x: World) =>
    play(take(x, 'rushlight'), { type: 'ignite', item_id: id(x, 'item', 'rushlight') }).world;
  const flame = walk(lit(walk(w, 'west', 'south', 'east')), 'west', 'north', 'east');
  refused(flame, down);
  w = walk(perform(walk(w, 'down'), 'pull_chain').world, 'up');
  w = walk(
    lit(walk(wait(w, 2 * DAY).world, 'west', 'south', 'east')),
    'west',
    'north',
    'east',
    'down',
  );
  assert.equal(where(walk(w, 'north'), w.body), room(w, 'hospice_cellar'));
});

// Breaks: a breath that ends under water, with the last bottle gone, and a way out that wants another.
test('a breath that ends in the drain leaves both ways out open, with no bottle left', () => {
  let w = drink(drink(drink(diver(3), 'divers_draught'), 'divers_draught'), 'divers_draught');
  w = wait(walk(w, 'down'), DAY).world;
  assert.deepEqual(gameView(w).place.description, { key: 'room.hospice_drain.breathless' });
  assert.equal(where(walk(w, 'up'), w.body), room(w, 'withy_ledge'));
  const out = walk(w, 'north', 'up', 'south'); // the dark cellar, the ward, and down the rock
  refused(out, down);
  const bench = perform(walk(out, 'west'), 'pick_ford_reed').world;
  refused(walk(bench, 'south', 'west'), act('brew_divers_draught'));
});

// Breaks: a whistle that buys nothing, or a wicket that locks a friend in when Corm shuts it at two.
test('the whistle from the drain makes the gate a door, in and out, in his sight', () => {
  let w = take(walk(drink(diver(), 'divers_draught'), 'down'), 'corm_whistle');
  w = walk(w, 'up', 'west', 'north');
  refused(w, wicket);
  w = say(w, 'corm', 'whistle').world;
  w = wait(walk(open(w), 'north'), 15 * HOUR).world;
  w = play(w, { type: 'open', direction: 'south' }).world;
  assert.equal(where(walk(w, 'south'), w.body), room(w, 'hospice_gate'));
});

const rooted = (w: World) => perform(walk(w, 'east', 'north', 'east'), 'pick_sleep_root').world;
const steeped = () =>
  perform(take(walk(rooted(ibb()), 'west', 'south', 'east'), 'ale_jug'), 'steep_ale').world;

// Breaks: plain ale that does the root's work; a watch that falls for it twice.
test('the steeped jug puts Corm to sleep once, and the watch drinks no more of it', () => {
  const plain = walk(take(hearth(), 'ale_jug'), 'west', 'north', 'north');
  assert.ok(!asleep(say(plain, 'corm', 'ale').world, 'corm'));
  let w = say(walk(steeped(), 'west', 'north', 'north'), 'corm', 'ale_steeped').world;
  assert.ok(asleep(w, 'corm'));
  assert.equal(where(take(w, 'wicket_key'), w.body), room(w, 'hospice_gate'));
  w = wait(w, 15 * HOUR).world;
  assert.ok(!asleep(w, 'corm'));
  w = perform(wait(walk(w, 'south', 'east'), 16 * HOUR).world, 'pick_sleep_root').world;
  w = perform(walk(w, 'west', 'south', 'east'), 'steep_ale').world;
  w = walk(w, 'west', 'north', 'north');
  assert.equal(say(w, 'corm', 'ale_no').lines[0], 'narration.corm_talk.ale_no');
});

// Breaks: smoke that spares whoever lit it; a player who never wakes, or wakes shut in, when the watch is back on its feet first.
test('the root on the brazier takes you too, and lets you go, whoever wakes first', () => {
  let w = walk(wait(rooted(ibb()), 13 * HOUR + 2400).world, 'west', 'north');
  w = perform(w, 'smoke_brazier').world;
  refused(w, { type: 'move', direction: 'south' });
  w = wait(w, 14 * HOUR + 60).world;
  assert.ok(!asleep(w, 'corm'));
  refused(w, { type: 'move', direction: 'south' });
  w = wait(w, 14 * HOUR + 1200).world;
  refused(w, act('pick_wicket'));
  assert.equal(where(walk(w, 'south'), w.body), room(w, 'withy_ford'));
});

// Breaks: a clear head that the smoke takes as well; a second person walking into it awake.
test('a clear-mind draught keeps you on your feet in the smoke', () => {
  let w = diver();
  w = perform(walk(drink(w, 'divers_draught'), 'down', 'north', 'up'), 'pick_cliff_thyme').world;
  w = perform(walk(w, 'south', 'west', 'south', 'west'), 'brew_clear_mind_draught').world;
  w = walk(drink(rooted(w), 'clear_mind_draught'), 'west', 'north');
  w = take(perform(w, 'smoke_brazier').world, 'wicket_key');
  assert.equal(where(go(open(w), 'north').world, w.body), room(w, 'hospice_court'));
});

// Breaks: a herb at the wrong hour or season; one that grows back at once, or no sooner for a careful hand.
test('night-flower opens in the dark, or under a pot; sleep-root waits out the winter', () => {
  let w = walk(drink(diver(), 'divers_draught'), 'down', 'north', 'up', 'north');
  const flower = act('pick_night_flower');
  refused(w, flower);
  const potted = perform(w, 'cover_flowers').world;
  refused(wait(potted, 7 * HOUR + 1800).world, flower);
  w = perform(wait(potted, 9 * HOUR).world, 'pick_night_flower').world;
  w = perform(w, 'cover_flowers').world;
  refused(wait(w, 14 * HOUR).world, flower);
  play(wait(w, 16 * HOUR).world, flower);
  const root = act('pick_sleep_root');
  const ledge = (x: World) => walk(x, 'west', 'north', 'east');
  refused(ledge(wait(hearth(), 3 * DAY + 12 * HOUR).world), root);
  play(ledge(wait(hearth(), 4 * DAY + 12 * HOUR).world), root);
  // An hour for a careful hand, where another waits six.
  const knows = perform(
    many(many(ibb(), 2, 'pick_wound_leaf'), 2, 'brew_restoring_draught'),
    'pick_wound_leaf',
  ).world;
  const again = (x: World) =>
    wait(
      walk(perform(ledge(walk(x, 'east', 'east')), 'pick_sleep_root').world, 'west', 'east'),
      9 * HOUR,
    ).world;
  refused(again(knows), root);
  play(again(leave(say(knows, 'ibb', 'careful').world)), root);
});

// Breaks: marks that show by lantern or to plain eyes; poison drawn without the knife, or for nothing.
test('night eyes find the knife in the dark, and the knife turns poison into a wound', () => {
  const marks = act('follow_marks');
  const loft = walk(diver(), 'west', 'south', 'east', 'up');
  let w = many(leave(say(loft, 'merrin', 'tend').world), 2, 'tend_beds');
  w = take(walk(w, 'down'), 'rushlight');
  w = walk(drink(walk(w, 'west', 'north', 'east'), 'divers_draught'), 'down', 'north');
  refused(w, marks);
  w = walk(w, 'up', 'north'); // the wire in the garden
  assert.ok(labels(w).includes('condition.poisoned'));
  w = perform(wait(perform(w, 'cover_flowers').world, 8 * HOUR).world, 'pick_night_flower').world;
  w = perform(walk(w, 'south', 'south', 'west', 'south', 'west'), 'brew_night_eye').world;
  w = walk(drink(w, 'night_eye'), 'east', 'north', 'east', 'north', 'down');
  const lit = play(w, { type: 'ignite', item_id: id(w, 'item', 'rushlight') }).world;
  refused(lit, marks);
  w = perform(w, 'follow_marks').world;
  w = walk(w, 'up', 'south', 'west', 'south', 'east', 'up');
  refused(w, act('draw_poison_ward'));
  const knife = id(w, 'item', 'sisters_knife');
  refused(play(w, { type: 'drop', item_id: knife }).world, act('draw_poison'));
  const untaught = perform(w, 'draw_poison').world;
  assert.ok(labels(untaught).includes('condition.poisoned'));
  w = leave(say(w, 'merrin', 'poison').world);
  w = perform(w, 'draw_poison').world;
  assert.ok(labels(w).includes('condition.bleeding') && !labels(w).includes('condition.poisoned'));
  refused(w, act('draw_poison'));
});

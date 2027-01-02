// Withy End (docs/design/trees-step-1-2027-01-01.md): the ways in that need the clock, a theft or a
// light, which a path file cannot play. The daytime ways are cartridges/toolbox_showcase/paths/withy_*.txt.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { key } from '../src/foundation/compose.ts';
import { gameView } from '../src/index.ts';
import { pending } from '../src/mechanics/dialogue/shared.ts';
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
  talk,
  told,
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

// Breaks: a sleeper who still sees, or is never asleep (a theft seen); a gate kept all night, or silent on why.
test('the key comes off the sleeping Corm, and opens the wicket only when nobody keeps the gate', () => {
  let w = wait(hearth(), 23 * HOUR).world;
  const lift = play(w, { type: 'take', item_id: id(w, 'item', 'wicket_key') });
  assert.deepEqual(lift.lines, ['theft.unseen']);
  w = lift.world;
  w = walk(w, 'west', 'north', 'north');
  assert.equal(told(w, wicket), 'reason.open_wicket');
  const at = w.cartridge.rooms['toolbox_showcase@0.0.1:room/hospice_gate']!;
  const gate = key({ kind: 'barrier', barrier: at.exits.north!.barrier! });
  const ajar = { ...w, state: { ...w.state, barriers: { ...w.state.barriers, [gate]: 'open' } } };
  assert.equal(told(ajar as World, north), 'reason.withy_watched');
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
test('Corm sleeps on his feet while Dagna is indoors: in by his key, and out by the window', () => {
  let w = walk(hearth(), 'west', 'north', 'north');
  refused(wait(w, 14 * HOUR + 1800).world, { type: 'take', item_id: id(w, 'item', 'wicket_key') });
  w = wait(w, 15 * HOUR).world;
  w = go(open(take(w, 'wicket_key')), 'north').world;
  w = wait(w, 16 * HOUR).world;
  refused(w, { type: 'move', direction: 'south' });
  w = walk(w, 'east', 'south', 'south', 'north', 'south', 'west', 'north'); // down the rock, and up it again
  refused(w, { type: 'perform', action: 'pick_wicket' });
});

// Breaks: wet hands that climb or force as well as dry ones; a fall that is a way up, or teaches nothing; a forced press that spares the jar, or shuts; a book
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
  assert.equal(
    told(w, { type: 'take', item_id: id(w, 'item', 'honey_jar') }),
    'item.honey_jar.spoilt',
  );
  const shut = { type: 'close', target_id: id(w, 'item', 'press') };
  refused(w, shut);
  assert.equal(told(w, shut), undefined); // and with no words, its page has no Close (view/doors.ts)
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
  assert.equal(told(w, down), 'reason.drain_full');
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

// Breaks: a whistle that buys nothing, or a wicket that locks a friend in when Corm wakes and shuts it.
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

// Breaks: plain ale that does the root's work; a root that Dagna's going out wakes him from; a watch that falls for it twice.
test('the steeped jug puts Corm to sleep once, and the watch drinks no more of it', () => {
  const plain = walk(take(hearth(), 'ale_jug'), 'west', 'north', 'north');
  assert.ok(!asleep(say(plain, 'corm', 'ale').world, 'corm'));
  let w = say(walk(steeped(), 'west', 'north', 'north'), 'corm', 'ale_steeped').world;
  assert.ok(asleep(w, 'corm'));
  assert.equal(where(take(w, 'wicket_key'), w.body), room(w, 'hospice_gate'));
  assert.ok(asleep(wait(w, 10 * HOUR + 60).world, 'corm')); // Dagna goes out, and it is no nap
  w = wait(w, 17 * HOUR).world;
  assert.ok(!asleep(w, 'corm'));
  w = perform(wait(walk(w, 'south', 'east'), 19 * HOUR).world, 'pick_sleep_root').world;
  w = perform(walk(w, 'west', 'south', 'east'), 'steep_ale').world;
  w = walk(w, 'west', 'north', 'north');
  assert.equal(say(w, 'corm', 'ale_no').lines[0], 'narration.corm_talk.ale_no');
});

// Breaks: smoke that spares whoever lit it; a player who never wakes, or wakes shut in, when the watch is back on its feet first.
test('the root on the brazier takes you too, and lets you go, whoever wakes first', () => {
  let w = walk(wait(rooted(ibb()), 15 * HOUR + 2400).world, 'west', 'north');
  w = perform(w, 'smoke_brazier').world;
  refused(w, { type: 'move', direction: 'south' });
  w = wait(w, 16 * HOUR + 60).world;
  assert.ok(!asleep(w, 'corm'));
  refused(w, { type: 'move', direction: 'south' });
  w = wait(w, 16 * HOUR + 1200).world;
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

// The table, the tale and the quiet hour. Calm is one state with three ways to it, and talk reads it.
const done = (w: World) => (pending(w, w.character) ? leave(w) : w);
const learnt = (w: World, who: string, ...choices: string[]) =>
  done(choices.reduce((x, c) => say(x, who, c).world, w));
const atGate = (w: World) => walk(w, 'west', 'north', 'north');
/** At the hearth, taught by Hanne, with `n` perch drawn an hour apart. */
const cook = (n = 1) => {
  let w = walk(learnt(hearth(), 'hanne', 'cook'), 'west', 'north');
  for (let i = 0; i < n; i++) w = perform(wait(w, (7 + i) * HOUR + 60 * i).world, 'lift_net').world;
  return walk(w, 'south', 'east');
};
/** On the green, a piper's pupil who can talk people round. */
const piper = (w = hearth()) =>
  learnt(walk(w, 'west'), 'fenn', 'tales', 'tell', 'tell', 'lesson_win');
/** `choice` is not offered by `who` here. */
const withheld = (w: World, who: string, choice: string) => {
  const open = talk(w, who).world;
  refused(open, {
    type: 'choose',
    choice_id: choice,
    continuation_id: pending(open, open.character)![0],
  });
};
const inCourt = (w: World) =>
  assert.equal(where(go(w, 'north').world, w.body), room(w, 'hospice_court'));
const has = (w: World, state: string) => labels(w).includes(`condition.${state}`);

// Breaks: a hard man talked round without ease; ease that the talk does not read; a wicket that Corm's own nap
// shuts on a friend, or that stays open all night; a back turned for good.
test('Corm is talked round only when he is easy, and looks away until ten', () => {
  let w = walk(piper(), 'north', 'north');
  const cold = say(w, 'corm', 'turn_hard');
  assert.equal(cold.lines[0], 'narration.corm_talk.win_hard_failed');
  refused(done(cold.world), north);
  withheld(done(cold.world), 'corm', 'turn_hard'); // not again this hour
  w = walk(learnt(walk(w, 'south'), 'sela', 'feel'), 'north');
  w = say(say(say(w, 'corm', 'feel').world, 'corm', 'boy').world, 'corm', 'turn').world;
  w = wait(done(w), 16 * HOUR + 60).world;
  inCourt(w);
  w = wait(w, 22 * HOUR + 60).world;
  refused(w, north);
  say(wait(w, DAY + 7 * HOUR).world, 'corm', 'tale'); // his back is not turned for good
});

// Breaks: a dinner that eases nobody; a secret got out of a frightened man; a drain the ox leaves full.
test('Osk tells over a dinner what he keeps to himself on his guard, and the drain runs dry', () => {
  const tune = (w: World) =>
    perform(take(walk(w, 'west', 'south', 'south', 'west'), 'lute'), 'play_song').world;
  let w = walk(tune(cook()), 'east', 'north', 'north', 'east');
  w = done(say(say(w, 'osk', 'cart').world, 'osk', 'reason').world);
  w = walk(w, 'west');
  w = learnt(w, 'fenn', 'tales', 'tell', 'tell', 'lesson_win', 'turn', 'turn', 'secret');
  w = walk(wait(w, w.state.clock + HOUR / 2).world, 'east');
  w = say(w, 'osk', 'secret_hard').world;
  withheld(done(w), 'osk', 'secret_hard'); // not again this hour, on his guard
  withheld(done(w), 'osk', 'echo');
  w = perform(done(w), 'set_table').world;
  assert.ok(has(w, 'well_fed') && has(w, 'calm'));
  w = done(say(w, 'osk', 'secret').world);
  w = perform(walk(w, 'west', 'north', 'east'), 'call_drain').world;
  refused(w, down);
  w = done(say(walk(w, 'west', 'south', 'east'), 'osk', 'echo').world);
  assert.equal(
    where(walk(w, 'west', 'north', 'east', 'down', 'north'), w.body),
    room(w, 'hospice_cellar'),
  );
});

// Breaks: three failed asks in one minute that do a lesson's work.
test('a secret asked for untaught is kept for an hour', () => {
  let w = cook();
  w = done(say(say(w, 'osk', 'cart').world, 'osk', 'reason').world);
  w = done(say(perform(w, 'set_table').world, 'osk', 'secret').world);
  withheld(w, 'osk', 'secret');
});

// Breaks: a curse that putting the lamp down is enough for; a cursed player anybody will talk to; a lamp that cannot go back.
test('the chapel lamp follows whoever takes it, until it stands in its ring again', () => {
  let w = piper();
  w = learnt(walk(w, 'north'), 'sela', 'feel');
  w = walk(w, 'north');
  w = done(say(say(say(w, 'corm', 'feel').world, 'corm', 'boy').world, 'corm', 'turn').world);
  w = take(walk(w, 'north', 'west'), 'chapel_lamp');
  assert.ok(has(w, 'cursed'));
  const dropped = play(w, { type: 'drop', item_id: id(w, 'item', 'chapel_lamp') }).world;
  assert.ok(has(walk(dropped, 'east'), 'cursed'));
  const nextDay = (x: World) =>
    done(say(wait(walk(x, 'east', 'south'), DAY + 7 * HOUR).world, 'corm', 'tale').world);
  withheld(nextDay(w), 'corm', 'turn');
  w = perform(w, 'return_lamp').world;
  assert.ok(!has(w, 'cursed'));
  say(nextDay(w), 'corm', 'turn');
});

// Breaks: a fish that will not travel; a fed Dagna who watches on.
test('a smoked perch shared at the brazier puts the night watch to sleep', () => {
  let w = cook(3);
  w = perform(perform(w, 'set_table').world, 'set_table').world;
  w = learnt(w, 'hanne', 'preserve');
  w = perform(w, 'smoke_perch').world;
  refused(w, act('smoke_perch')); // no fresh one left
  w = take(wait(w, 22 * HOUR + 600).world, 'wicket_key');
  w = walk(w, 'west', 'north', 'north');
  refused(w, wicket);
  inCourt(open(perform(w, 'share_perch').world));
});

/** From the hearth and back, with `n` more perch. */
const fish = (w: World, n: number) => {
  w = walk(w, 'west', 'north');
  for (let i = 0; i < n; i++)
    w = perform(wait(w, w.state.clock + HOUR + 60).world, 'lift_net').world;
  return walk(w, 'south', 'east');
};

// Breaks: a feast that stops at the door.
test('a feast eases Corm from the other end of the village', () => {
  let w = perform(fish(many(cook(3), 3, 'set_table'), 1), 'set_table').world;
  w = fish(learnt(w, 'hanne', 'feast'), 2);
  refused(w, act('lay_feast'));
  w = wait(fish(w, 1), 16 * HOUR).world; // awake: Dagna is out
  w = walk(perform(w, 'lay_feast').world, 'west', 'north', 'north');
  w = wait(w, w.state.clock + 1900).world; // the player's own good heart has worn off by now
  assert.equal(say(w, 'corm', 'turn').lines[0], 'narration.corm_talk.win_failed'); // easy, and nobody taught to ask
});

// Breaks: a lie nobody can catch him in; one caught by an untrained ear.
test('Corm, caught in his lie, leaves the wicket open', () => {
  let w = learnt(walk(hearth(), 'west', 'north'), 'sela', 'feel', 'try_corm', 'try_osk', 'lie');
  const raw = done(say(walk(w, 'north'), 'corm', 'hours').world);
  refused(done(say(raw, 'corm', 'lie').world), north);
  w = learnt(w, 'sela', 'game', 'game');
  w = walk(w, 'north');
  withheld(w, 'corm', 'lie');
  w = done(say(w, 'corm', 'hours').world);
  inCourt(done(say(w, 'corm', 'lie').world));
});

// Breaks: water that takes an uneasy hand; a washed lamp that bites again; a lesson offered before the chapel is seen.
test('the curse is washed off at the font, in quiet, with a night-flower, and the lamp is kept', () => {
  let w = learnt(walk(diver(), 'west', 'south', 'east', 'up'), 'merrin', 'tend');
  w = many(w, 2, 'tend_beds');
  withheld(w, 'merrin', 'curse');
  w = walk(w, 'down', 'west', 'north', 'east');
  w = perform(walk(drink(w, 'divers_draught'), 'down'), 'pull_chain').world;
  w = walk(w, 'north', 'up', 'north');
  w = perform(
    wait(perform(w, 'cover_flowers').world, w.state.clock + 3 * HOUR).world,
    'pick_night_flower',
  ).world;
  w = take(walk(w, 'west', 'west'), 'chapel_lamp');
  const home = ['east', 'east', 'south', 'down', 'south', 'up', 'west', 'south', 'east'];
  const chapel = ['west', 'north', 'east', 'down', 'north', 'up', 'north', 'west', 'west'];
  w = learnt(walk(w, ...home, 'up'), 'merrin', 'curse');
  w = learnt(walk(w, 'down'), 'hanne', 'cook');
  refused(walk(w, ...chapel), act('lift_curse'));
  w = walk(perform(fish(w, 1), 'set_table').world, ...chapel);
  w = perform(w, 'lift_curse').world;
  assert.ok(!has(w, 'cursed'));
  w = play(w, { type: 'drop', item_id: id(w, 'item', 'chapel_lamp') }).world;
  assert.ok(!has(take(w, 'chapel_lamp'), 'cursed'));
});

// Breaks: rain that a bare hand climbs in; a rope no better than one.
test('rain shuts the rock to bare hands, and not to a rope', () => {
  let w = walk(hearth(), 'west');
  w = done(say(walk(perform(w, 'draw_water').world, 'east'), 'hanne', 'take').world);
  w = walk(w, 'west');
  const ledge = (x: World) => walk(x, 'north', 'east');
  let day = 0;
  while (!has(ledge(w), 'soaked') && day < 40) w = wait(w, ++day * DAY + 12 * HOUR).world;
  refused(wait(ledge(w), w.state.clock + 900).world, act('climb_rock')); // the ford has dried by now
  perform(ledge(w), 'climb_rope');
});

// Breaks: an answer before its question (a rope for a rock nobody has seen).
test('Hanne speaks of the rope once the rock has been seen', () => {
  withheld(hearth(), 'hanne', 'rope');
  withheld(hearth(), 'hanne', 'corm');
  say(walk(hearth(), 'west', 'north', 'east', 'west', 'south', 'east'), 'hanne', 'rope');
  say(walk(hearth(), 'west', 'north', 'north', 'south', 'south', 'east'), 'hanne', 'corm');
});

// Breaks: a healer who sees nothing; one line for each trouble, all at once.
test('Merrin says one thing, about the worst of it, to a player poisoned and cursed', () => {
  const sees = (r: { lines: string[] }) =>
    r.lines.filter((l) => l.startsWith('narration.merrin_sees'));
  let w = learnt(walk(piper(), 'north'), 'sela', 'feel');
  w = walk(w, 'north');
  w = done(say(say(say(w, 'corm', 'feel').world, 'corm', 'boy').world, 'corm', 'turn').world);
  w = take(walk(w, 'north', 'west'), 'chapel_lamp');
  const up = (x: World) => go(walk(x, 'south', 'south', 'south', 'east'), 'up');
  assert.deepEqual(sees(up(walk(w, 'east'))), ['narration.merrin_sees_curse']);
  w = walk(w, 'east', 'east', 'west');
  assert.ok(has(w, 'poisoned') && has(w, 'cursed'));
  assert.deepEqual(sees(up(w)), ['narration.merrin_sees_poison']);
});

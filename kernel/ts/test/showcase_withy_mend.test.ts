// Withy End as the blind replay of 2027-01-01 found it broken (loka-3vv5d.20); showcase_withy.test.ts holds its ways in.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { key as resourceKey } from '../src/foundation/compose.ts';
import { targetOf } from '../src/mechanics/fact.ts';
import { resourceRef } from '../src/mechanics/resource.ts';
import { gameView } from '../src/index.ts';
import { pending } from '../src/mechanics/dialogue/shared.ts';
import type { World } from '../src/runtime/decision.ts';
import {
  attribute,
  content,
  DAY,
  detail,
  fact,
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
  where,
} from './showcase_fixture.ts';

const walk = (w: World, ...ds: string[]) => ds.reduce((x, d) => go(x, d).world, w);
const act = (action: string) => ({ type: 'perform', action });
type Card = { available: boolean; reason?: { message?: { key: string } } };
/** An action as the card of something here offers it. */
const card = (w: World, action: string) => {
  let found: Card | undefined;
  JSON.stringify(gameView(w), (_, v) => (v?.action_key === action ? (found = v) : v));
  return found as Card | undefined;
};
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

/** Taught the herbs and the restoring draughts, at Ibb's bench. */
const ibb = (w: World) =>
  done(say(say(walk(w, 'west', 'west'), 'ibb', 'herbs').world, 'ibb', 'restoring').world);
const times = (w: World, n: number, action: string) =>
  Array.from({ length: n }).reduce<World>((x) => perform(x, action).world, w);
const gate = (w: World) => walk(w, 'west', 'north', 'north');
const key = (w: World) => ({ type: 'take', item_id: id(w, 'item', 'wicket_key') });
/** Smoke on the brazier by day with Corm awake at it, his ale in the player's hand; both asleep. */
const smoked = () => {
  let w = walk(ibb(take(hearth(), 'ale_jug')), 'east', 'north', 'east');
  w = perform(w, 'pick_sleep_root').world;
  return perform(walk(w, 'west', 'north'), 'smoke_brazier').world;
};

// Breaks: Corm laid out by the smoke says it was ale; he wakes over the player with nothing to say, or says it twice.
test('Corm remembers the smoke as smoke, and says his piece once', () => {
  const r = wait(smoked(), 16 * HOUR);
  const said = (lines: string[], k: string) => lines.filter((l) => l === `narration.${k}`).length;
  assert.equal(said(r.lines, 'corm_stands_over') + said(r.lines, 'corm_after_smoke'), 1);
  assert.equal(say(r.world, 'corm', 'ale_no').lines[0], 'narration.corm_talk.ale_no_smoked');
  const back = go(walk(r.world, 'south'), 'north');
  assert.equal(said(back.lines, 'corm_after_smoke'), 0);
});

// Breaks: Quill's promise kept only for a player who walks up to the empty gate, not for one who sat there.
test('a player who watches the gate empty can tell Quill', () => {
  const sat = wait(gate(hearth()), DAY + 3 * HOUR).world;
  say(walk(sat, 'south'), 'quill', 'way');
  // Dagna comes in to the hearth with the player already there: nothing seen of the gate.
  const warm = wait(hearth(), DAY + 3 * HOUR).world;
  withheld(walk(warm, 'west', 'north'), 'quill', 'way');
});

// Breaks: Corm asleep between two looks with nothing said; a card, a room line and a rule that differ on it.
test('the gate says when Corm nods off and when he wakes', () => {
  const r = wait(gate(hearth()), 21 * HOUR);
  const nods = r.lines.filter((l) => l === 'narration.corm_nods_off').length;
  assert.ok(nods > 0);
  assert.equal(r.lines.filter((l) => l === 'narration.corm_comes_to').length, nods);
});

/** `w` with one hp left. */
const dying = (w: World) => {
  const at = resourceKey({
    kind: 'resource',
    resource: resourceRef(w, 'hp'),
    entity_id: w.body,
  });
  const resources = { ...w.state.resources, [at]: { ...w.state.resources![at]!, value: 1 } };
  return { ...w, state: { ...w.state, resources } };
};

// Breaks: wet under the water, or dry out of it, by either end or when the chain is pulled; one who died down
// there soaked on dry ground later.
test('the drain wets whoever comes up out of it', () => {
  let w = times(times(ibb(hearth()), 2, 'pick_wound_leaf'), 2, 'brew_restoring_draught');
  w = done(say(w, 'ibb', 'changing').world);
  w = perform(walk(w, 'east', 'north'), 'pick_ford_reed').world;
  w = perform(walk(w, 'south', 'west'), 'brew_divers_draught').world;
  w = walk(w, 'east', 'north', 'east');
  const held = [1, 2, 3].map((i) => id(w, 'item', `divers_draught_0${i}`));
  const bottle = held.find((i) => where(w, i) === w.body);
  w = walk(play(w, { type: 'consume', item_id: bottle }).world, 'down');
  assert.ok(!has(w, 'wet'));
  assert.ok(has(walk(w, 'up'), 'wet'));
  assert.ok(has(walk(w, 'north'), 'wet'));
  assert.ok(has(perform(w, 'pull_chain').world, 'wet'));
  const died = wait(dying(w), w.state.clock + 2 * HOUR).world;
  assert.notEqual(where(died, died.body), where(w, w.body));
  assert.equal(fact(died, 'in_deep'), false);
});

// Breaks: a basin that never tells the time left from a whole skin, or helps twice in the hour.
test('the basin helps once an hour', () => {
  const up = walk(hearth(), 'west', 'north', 'east');
  let w = perform(wait(up, 8 * HOUR).world, 'climb_rock').world; // a fall: 4 health
  w = walk(w, 'west', 'south', 'east', 'up');
  w = perform(w, 'tend_self').world;
  refused(w, act('tend_self'));
  assert.equal(card(w, 'tend_self')?.reason?.message?.key, 'reason.tend_self');
  perform(wait(w, w.state.clock + HOUR).world, 'tend_self');
});

// Breaks: a stolen key he never misses, or blames on nobody; a wary Corm who talks, or naps, as before; one
// who stays wary with his key in his hand, or never misses it a second time.
test('Corm misses his key, is wary of the stranger, and is easy again when he has it', () => {
  let w = wait(gate(hearth()), 15 * HOUR).world;
  w = play(w, key(w)).world;
  const r = wait(w, 16 * HOUR);
  assert.equal(r.lines.filter((l) => l === 'narration.corm_misses_key').length, 1);
  w = walk(r.world, 'south');
  w = play(w, { type: 'drop', item_id: id(w, 'item', 'wicket_key') }).world;
  w = go(w, 'north').world;
  assert.equal(talk(w, 'corm').opened, 'corm_wary');
  const evening = wait(w, 21 * HOUR);
  assert.ok(!evening.lines.includes('narration.corm_nods_off'));
  w = take(walk(w, 'south'), 'wicket_key');
  w = say(walk(w, 'north'), 'corm', 'give').world;
  assert.equal(talk(w, 'corm').opened, 'corm_talk');
  w = wait(w, DAY + 15 * HOUR).world;
  w = play(w, key(w)).world;
  assert.ok(wait(w, DAY + 16 * HOUR).lines.includes('narration.corm_misses_key'));
});

// Breaks: Corm wakes in bed at the inn and says his piece of the gate there.
test('Corm keeps his words about the gate for the gate', () => {
  const night = wait(hearth(), 23 * HOUR).world;
  const r = wait(play(night, key(night)).world, DAY + 6 * HOUR);
  assert.ok(!r.lines.includes('narration.corm_misses_key'));
  const day = wait(r.world, DAY + 8 * HOUR).world;
  assert.ok(go(walk(day, 'west', 'north'), 'north').lines.includes('narration.corm_misses_key'));
});

// Breaks: Merrin silent about her key taken unasked, or sharp about the one she gave.
test('Merrin speaks once of a key taken unasked, and never of one she gave', () => {
  const w = walk(hearth(), 'up');
  const press = { type: 'take', item_id: id(w, 'item', 'press_key') };
  const r = play(w, press);
  assert.ok(r.lines.includes('narration.merrin_key_taken'));
  const asked = say(r.world, 'merrin', 'fetch');
  assert.equal(asked.lines[0], 'narration.merrin_ask.fetch_key');
  const given = say(w, 'merrin', 'fetch');
  const after = play(given.world, press);
  assert.ok(!after.lines.includes('narration.merrin_key_taken'));
});

// Breaks: cliff-thyme only in the ruin it helps you into; a well that gives it without end.
test('thyme grows at the well, and wants time after a picking', () => {
  const w = walk(ibb(hearth()), 'east');
  const r = perform(w, 'pick_well_thyme').world;
  refused(r, act('pick_well_thyme'));
  assert.equal(card(r, 'pick_well_thyme')?.available, false);
});

// Breaks: a well nobody can fill a skin at; a favour for Hanne in the place of Fill.
test('an empty skin is filled at the well', () => {
  let w = take(fresh('5ca5e000-0000-4000-8000-00000000077b'), 'waterskin');
  const skin = id(w, 'item', 'waterskin');
  for (let i = 0; i < 4; i++) w = play(w, { type: 'consume', item_id: skin }).world;
  assert.equal(w.state.liquids![skin]!.quantity, 0);
  w = walk(w, 'north', 'north', 'north', 'north');
  w = play(w, { type: 'fill', source_id: detail(w, 'withy_well'), vessel_id: skin }).world;
  assert.equal(w.state.liquids![skin]!.quantity, 4);
});

// Breaks: a Corm who nods off on duty laid to rest in the words of his own bed, or with Dagna never told of.
test('Corm asleep at the gate is told as a man asleep at the gate', () => {
  const nap = wait(gate(hearth()), 15 * HOUR).world;
  assert.equal(talk(nap, 'corm').opened, 'corm_a_nap');
  assert.equal(talk(wait(hearth(), 23 * HOUR).world, 'corm').opened, 'corm_asleep');
});

// Breaks: a thing some talk here takes, given plainly, gone with nothing said.
test('what a talk takes is never swallowed by a plain Give', () => {
  const w = hearth();
  const keys = [
    'corm_whistle',
    'ale_jug',
    'sisters_knife',
    'press_key',
    'well_rope',
    'rushlight',
    'wicket_key',
  ];
  const recipient_id = id(w, 'npc', 'hanne');
  for (const item_id of keys.map((k) => id(w, 'item', k))) {
    const held = {
      ...w,
      state: { ...w.state, containers: { ...w.state.containers, [item_id]: w.body } },
    };
    assert.equal(refused(held, { type: 'give', item_id, recipient_id }), 'invalid_state');
  }
});

// Breaks: the cursed lamp given or put away for good (no way left to lift the curse), or gone home unsaid, or out of a
// player's own hands; a gift that lifts the curse; the washed lamp going home too, or a box that hangs it up.
test('the chapel lamp goes home from any hand or box but its taker, and the curse stays until it is set down', () => {
  let w = walk(cured(), 'down', 'west', 'north', 'east', 'north', 'north', 'west', 'west');
  const chapel = where(w, w.body);
  const lamp = id(w, 'item', 'chapel_lamp');
  const toQuill = ['east', 'east', 'south', 'south', 'west'];
  const gift = { type: 'give', item_id: lamp, recipient_id: id(w, 'npc', 'quill') };
  const press = id(w, 'item', 'press');
  const put = { type: 'put', item_id: lamp, container_id: press };
  w = take(w, 'chapel_lamp');
  for (let i = 0; i < 2; i++) {
    const given = play(walk(w, ...toQuill), gift);
    assert.ok(given.lines.includes('narration.lamp_goes_home'));
    const r = wait(given.world, given.world.state.clock + 61);
    assert.deepEqual([where(r.world, lamp), has(r.world, 'cursed')], [chapel, true]);
    w = take(walk(r.world, 'east', 'north', 'north', 'west', 'west'), 'chapel_lamp');
  }
  const cellar = walk(w, 'east', 'east', 'south', 'down');
  const boxed = play(cellar, put).world;
  const minute = (x: World) => wait(x, boxed.state.clock + 61);
  assert.equal(where(minute(boxed).world, lamp), chapel);
  const back = minute(take(boxed, 'chapel_lamp'));
  assert.deepEqual([where(back.world, lamp), back.lines], [boxed.body, []]);
  const fact = { ...resourceRef(w, 'hp'), kind: 'fact' as const, key: 'lamp_blessed' };
  const at = resourceKey(targetOf(w, w.character, fact));
  const washed = (x: World) => ({
    ...x,
    state: { ...x.state, facts: { ...x.state.facts, [at]: true } },
  });
  const told = play(washed(walk(w, ...toQuill)), gift);
  assert.deepEqual(told.lines.slice(-1), ['emote.performed']);
  const stays = wait(told.world, told.world.state.clock + 61).world;
  assert.equal(where(stays, lamp), id(w, 'npc', 'quill'));
  const kept = play(washed(cellar), put);
  assert.ok(!kept.lines.includes('emote.performed'));
  const hung = perform(w, 'return_lamp').world;
  assert.deepEqual([where(hung, lamp), has(hung, 'cursed')], [chapel, false]);
});

// Breaks: Tam still warns of a fever that is over.
test('Tam has heard that the fever is gone', () => {
  const w = walk(wait(cured(), DAY + 11 * HOUR).world, 'down', 'west', ...Array(5).fill('south'));
  assert.equal(say(w, 'tam', 'moor').lines[0], 'narration.tam_talk.moor_cured');
});

// Breaks: two tries that fail in the same words, so the page cannot say whose fault this one was.
test('no two failed tries read the same', () => {
  type Tried = {
    check?: { failure?: string };
    outcomes?: { failure?: { narration?: { actor: string } } };
  };
  const { text, dialogues, scripted_actions } = content as unknown as {
    text: Record<string, string>;
    dialogues: Record<string, { choices: Record<string, Tried> }>;
    scripted_actions: Record<string, Tried>;
  };
  const lines = Object.values(scripted_actions).flatMap((a) =>
    a.check ? (a.outcomes?.failure?.narration?.actor ?? []) : [],
  );
  // One talk asked another way keeps its try, and so its line.
  const said = Object.values(dialogues).flatMap((d) =>
    Object.values(d.choices).flatMap((c) => c.check?.failure ?? []),
  );
  const words = [...lines, ...new Set(said)].map((k) => text[k]);
  assert.ok(words.length > 30);
  assert.deepEqual(
    words.filter((t, i) => words.indexOf(t) !== i),
    [],
  );
});

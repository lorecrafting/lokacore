// The showcase's social district, Low Wardle, walked step by step (docs/showcase/hub-and-first-districts.md,
// "Guided loop and expected outcomes" of Low Wardle). Steps 5 to 9 continue one world; the others
// start fresh. Weather oracle, independent of the kernel: for d in 1..2 the first 4 bytes of
// `printf 'weather:<ctx>:<d>' | shasum -a 256`, big-endian, mod 7 (clear 2, frost, rain, gale,
// heat, drought): SOCIAL 2, 3 (day 1 frost, day 2 rain); WET 3 (day 1 rain).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView } from '../src/index.ts';
import type { World } from '../src/runtime/decision.ts';
import { pending } from '../src/mechanics/dialogue/shared.ts';
import { shelf } from '../src/mechanics/commerce/shared.ts';
import { engaged } from '../src/mechanics/combat/shared.ts';
import { barrierState } from '../src/mechanics/lookups.ts';
import { describeEntity } from '../src/mechanics/description_variant/shared.ts';
import { level } from '../src/mechanics/skills.ts';
import { validate } from '../src/foundation/validate.ts';
import {
  choose,
  detail,
  fact,
  go,
  green,
  HOUR,
  id,
  labels,
  leave,
  mood,
  npc,
  offers,
  outcome,
  perform,
  play,
  pool,
  refused,
  room,
  say,
  take,
  talk,
  topics,
  wait,
  where,
  missing,
} from './showcase_fixture.ts';
import { noticeAction } from './notice_action.ts';

const WET = '5ca5e000-0000-4000-8000-000000000306';
const AT_SEVEN = 7 * HOUR;
const bread = (w: World, who = 'nell') => shelf(w, w.character, npc(w, who), () => undefined)![0];
const quest = (w: World) => gameView(w).journal[0]!;
// Nell's entity view (hostile, refusal) and the whole view's schema errors.
function nell(w: World) {
  const v = gameView(w);
  const e = v.entities.find((e) => e.id === npc(w, 'nell'))!;
  return [e.hostile, e.refusal, validate('GameView', v)];
}
// Intimidate's use count and level.
function intimidate(w: World) {
  const skill = gameView(w).skills!.find((s) => s.skill.key === 'intimidate')!.skill;
  return [fact(w, 'uses_intimidate'), level(w, w.character, skill)];
}

// Breaks: the sign is missing, the shop's price or currency is wrong, Nell starts friendly, or
// her bread cannot be eaten.
test('social 1: the Low Wardle sign reads; bread from a wary Nell costs 4', () => {
  let w = green();
  assert.deepEqual(play(w, { type: 'read', target_id: detail(w, 'sign_social') }).lines, [
    'readable.sign_social',
  ]);
  assert.equal(mood(w, 'nell'), 'wary');
  assert.equal(bread(w).buy.price, 4);
  const loaf = id(w, 'item', 'bread');
  w = play(w, { type: 'buy', provider_id: npc(w, 'nell'), item_id: loaf, quoted_price: 4 }).world;
  assert.deepEqual([where(w, loaf), pool(w, 'pennies')], [w.body, 6]);
  assert.deepEqual(play(w, { type: 'consume', item_id: loaf }).lines, [
    'narration.eat_loaf',
    'narration.well_fed.applied',
  ]);
});

// Breaks: a sleeper is offered a trade the rules refuse, or the rows give another reason than the refusal.
test('asleep by her stall, no trade is on offer, for the reason a trade is refused', () => {
  let w = green();
  const loaf = id(w, 'item', 'bread');
  const trade = { provider_id: npc(w, 'nell'), item_id: loaf, quoted_price: 4 };
  w = play(play(w, { type: 'buy', ...trade }).world, { type: 'sleep' }).world;
  const rows = gameView(w).entities.find((e) => e.id === trade.provider_id)!.shop!;
  const sell = { ...trade, quoted_price: rows[0]!.sell.price };
  assert.deepEqual(
    rows.flatMap((r) => [r.buy, r.sell].map((o) => [o.available, o.reason])),
    rows.flatMap(() => [
      [false, refused(w, { type: 'buy', ...trade })],
      [false, refused(w, { type: 'sell', ...sell })],
    ]),
  );
  const up = gameView(play(w, { type: 'stand' }).world);
  assert.equal(up.entities.find((e) => e.id === trade.provider_id)!.shop![0]!.sell.available, true);
});

// Breaks: help or wrong adjusts the wrong fact or amount, the standing does not clamp at -2, the
// discount or the hostile refusal ignores the village standing, or the Warden never engages,
// the gate stays open on standing -2 alone, or the player's waited-out hits kill him and lose
// the toll gate, or Nell's view is marked hostile (with her refusal line) at any standing but -2.
test('social 2-3: help makes Nell friendly (bread 2); wrong twice makes her hostile and the Warden engage', () => {
  let w = green();
  w = play(w, {
    type: 'buy',
    provider_id: npc(w, 'nell'),
    item_id: id(w, 'item', 'bread'),
    quoted_price: 4,
  }).world;
  w = say(w, 'reeve', 'help').world;
  assert.deepEqual(
    [fact(w, 'wardle_standing'), mood(w, 'nell'), bread(w).buy.price],
    [1, 'friendly', 2],
  );
  // Wary at 0 and friendly at +1: neither is hostile.
  assert.deepEqual(
    [nell(green()), nell(leave(w))],
    [
      [undefined, undefined, []],
      [undefined, undefined, []],
    ],
  );
  w = say(w, 'reeve', 'wrong').world;
  assert.equal(fact(w, 'wardle_standing'), -1);
  assert.deepEqual(nell(leave(w)), [undefined, undefined, []]);
  w = leave(say(w, 'reeve', 'wrong').world);
  assert.deepEqual([fact(w, 'wardle_standing'), mood(w, 'nell')], [-2, 'hostile']);
  assert.deepEqual(nell(w), [true, 'npc.nell.refuse', []]);
  // The sell leg is offered on the held bread, so hostility is its only refusal.
  assert.deepEqual([bread(w).sell.available, bread(w).sell.reason], [false, 'invalid_state']);
  assert.equal(refused(w, { type: 'talk', target_id: npc(w, 'nell') }), 'invalid_state');
  const east = go(w, 'east');
  assert.equal(engaged(east.world, east.world.body)?.row.npc_id, npc(w, 'warden'));
  assert.ok(east.lines.includes('npc.warden.engage'), JSON.stringify(east.lines));
  // Ten rounds of waiting, each seeded to an unarmed miss (chance 50 would kill his 5 hp): the
  // Warden lives, so after a flee and a mended standing the talk path to the toll gate stays open.
  const held = missing(east.world, east.world.state.clock + 1500).world;
  assert.equal(engaged(held, held.body)?.row.npc_id, npc(w, 'warden'));
  const fled = play(held, { type: 'flee' }).world;
  assert.equal(where(fled, fled.body), room(fled, 'village_green'));
  const passed = say(go(say(fled, 'reeve', 'help').world, 'east').world, 'warden', 'reason');
  assert.equal(outcome(passed), 'reason');
  const through = go(passed.world, 'east').world;
  assert.equal(where(through, through.body), room(through, 'tollhouse'));
  // Standing back at -2 (he still knows nothing of the strongbox) shuts the lifted gate again.
  const toll = {
    cartridge_id: 'toolbox_showcase',
    cartridge_version: '0.0.1',
    kind: 'barrier',
    key: 'toll_gate',
  };
  const back = go(go(through, 'west').world, 'west').world;
  assert.equal(barrierState(back, toll as never), 'open');
  const again = go(leave(say(back, 'reeve', 'wrong').world), 'east').world;
  assert.deepEqual(
    [
      fact(again, 'wardle_standing'),
      fact(again, 'warden_knows'),
      barrierState(again, toll as never),
    ],
    [-2, undefined, 'closed'],
  );
});

// Breaks: the gift reaction writes the giver's row or a shared one, or the Warden's hostility
// ignores his own trust.
test('social 4: an apple for the Warden keeps him calm at -2; an apple for Nell is her trust', () => {
  let w = take(green(), 'apple');
  w = go(w, 'east').world;
  w = play(w, {
    type: 'give',
    item_id: id(w, 'item', 'apple'),
    recipient_id: npc(w, 'warden'),
  }).world;
  assert.equal(fact(w, 'trust', npc(w, 'warden')), 1);
  w = leave(say(say(go(w, 'west').world, 'reeve', 'wrong').world, 'reeve', 'wrong').world);
  const calm = go(w, 'east').world;
  assert.equal(engaged(calm, calm.body), undefined);
  assert.equal(mood(w, 'nell'), 'hostile');
  const nell = take(green(), 'apple');
  const fed = play(nell, {
    type: 'give',
    item_id: id(nell, 'item', 'apple'),
    recipient_id: npc(nell, 'nell'),
  }).world;
  assert.deepEqual(
    [fact(fed, 'trust', npc(fed, 'nell')), fact(fed, 'trust', npc(fed, 'warden'))],
    [1, undefined],
  );
});

let w: World;

// Breaks: the lean check ignores the skill's uses or rating, a failure does not close the talk,
// the pass does not assign warden_lets_pass, or the toll gate ignores it; reason does not read cha.
test('social 5: lean fails once, then passes with practice; the toll gate opens', () => {
  w = go(green(), 'east').world;
  const failed = say(w, 'warden', 'lean');
  assert.equal(outcome(failed), 'check_failed');
  w = failed.world;
  assert.equal(pending(w, w.character), undefined);
  assert.deepEqual(intimidate(w), [1, 1]);
  assert.equal(refused(w, { type: 'move', direction: 'east' }), 'exit_closed');
  w = say(w, 'warden', 'lean').world;
  assert.deepEqual([...intimidate(w), fact(w, 'warden_lets_pass')], [2, 2, true]);
  // Breaks (review 377): Talk after the lift opens warden_talk, "Toll gate's shut."
  assert.equal(talk(w, 'warden').opened, 'warden_leant');
  assert.equal(where(go(w, 'east').world, w.body), room(w, 'tollhouse'));
  const reason = say(go(green(), 'east').world, 'warden', 'reason');
  assert.equal(outcome(reason), 'reason');
});

// Breaks: the pick check ignores the lock's rating or the use count, the lid ignores the picked
// fact, or the ledger grants no topic.
test('social 6: the strongbox pick fails, then passes; the ledger reads "The mill"', () => {
  w = go(w, 'east').world;
  const missed = perform(w, 'pick_strongbox');
  const picked = perform(missed.world, 'pick_strongbox');
  assert.deepEqual([outcome(missed), outcome(picked)], ['failure', 'success']);
  w = play(picked.world, { type: 'open', target_id: id(w, 'item', 'strongbox') }).world;
  w = take(w, 'mill_ledger');
  w = play(w, { type: 'read', target_id: id(w, 'item', 'mill_ledger') }).world;
  assert.deepEqual(topics(w), ['topic.mill']);
});

// Breaks: has_tag ignores the barrier's tags (the iron door is forced), or the force check does not
// read str, or the wooden door ignores the forced fact.
test('social 7: the iron door is unavailable and refused; the wooden door gives to str', () => {
  const iron = noticeAction(gameView(w), 'force_iron_door');
  assert.equal(iron?.available, false);
  assert.equal(refused(w, { type: 'perform', action: 'force_iron_door' }), 'invalid_state');
  const forced = perform(w, 'force_tollhouse_door');
  assert.equal(outcome(forced), 'success');
  w = go(play(forced.world, { type: 'open', direction: 'north' }).world, 'north').world;
  assert.equal(where(w, w.body), room(w, 'mill'));
});

// Breaks: Tam's schedule hours are wrong, the rumour writes the wrong subject, Nell's rumour
// dialogue opens before she knows, or the press check (level 2 >= 2) or its topic is wrong.
test('social 8: Tam sees the fire at 10:00 and tells Nell at 11:00; press grants "The fire"', () => {
  w = wait(w, AT_SEVEN + 3 * HOUR).world;
  assert.equal(where(w, npc(w, 'tam')), room(w, 'mill'));
  assert.deepEqual(
    [fact(w, 'knows_fire', npc(w, 'tam')), fact(w, 'knows_fire', npc(w, 'nell'))],
    [true, undefined],
  );
  w = go(w, 'down').world;
  assert.equal(talk(w, 'nell').opened, 'nell_talk');
  w = wait(w, AT_SEVEN + 4 * HOUR).world;
  assert.equal(where(w, npc(w, 'tam')), room(w, 'village_green'));
  assert.equal(fact(w, 'knows_fire', npc(w, 'nell')), true);
  const t = talk(w, 'nell');
  assert.equal(t.opened, 'nell_rumour');
  const pressed = choose(t.world, 'press');
  assert.equal(outcome(pressed), 'press');
  w = pressed.world;
  assert.deepEqual(topics(w), ['topic.fire', 'topic.mill']);
  assert.equal(talk(w, 'nell').opened, 'nell_talk');
});

// Breaks: the schedule case ignores the sky (Tam reaches the green in rain), its goal is not
// narrated in the room he leaves, or the rumour reaches Nell without Tam on the green.
test('social 8, rain: at 11:00 Tam makes for the church; Nell learns nothing', () => {
  let x = go(green(WET), 'up').world;
  x = wait(x, AT_SEVEN + 3 * HOUR).world;
  const r = wait(x, AT_SEVEN + 4 * HOUR);
  assert.ok(r.lines.includes('npc.tam.goal_church'), JSON.stringify(r.lines));
  x = r.world;
  assert.deepEqual(
    [
      where(x, npc(x, 'tam')),
      fact(x, 'knows_fire', npc(x, 'tam')),
      fact(x, 'knows_fire', npc(x, 'nell')),
    ],
    [room(x, 'church'), true, undefined],
  );
  assert.equal(talk(go(x, 'down').world, 'nell').opened, 'nell_talk');
});

// Breaks: the badge needs fewer than the five rooms or is granted again by Tam's later entries,
// the roll grants no topic, the deduction is offered before both topics or after its own, or Hob cannot be told;
// a topic stays once it is used, or the badge goes with them.
test('social 9: the church makes five rooms (Wardle walker); the roll and the lectern give "The heir"', () => {
  w = go(w, 'west').world;
  assert.ok(topics(w).includes('topic.walker'), JSON.stringify(topics(w)));
  w = take(w, 'parish_roll');
  w = play(w, { type: 'read', target_id: id(w, 'item', 'parish_roll') }).world;
  assert.deepEqual(
    gameView(w).deductions?.map((d) => [d.action, d.from]),
    [
      ['think_hall_lectern', ['topic.parish', 'topic.fire']],
      ['think_lectern', ['topic.parish', 'topic.fire']],
    ],
  );
  // The hall twin's card shows here too, but its lectern is in the moot hall (toolbox row 46 view;
  // Beads loka-kgd.64).
  assert.equal(refused(w, { type: 'perform', action: 'think_hall_lectern' }), 'not_present');
  w = perform(w, 'think_lectern').world;
  // The roll used the mill and this the fire, so both are gone; the heir waits to be told.
  assert.deepEqual(topics(w), ['topic.heir', 'topic.parish', 'topic.walker']);
  assert.equal(gameView(w).deductions, undefined);
  // The inn that sent the player south hears the answer, once; the heir is done with in showcase_wardle_mend.test.ts.
  const inn = go(go(w, 'east').world, 'north').world;
  const told = say(inn, 'hob', 'tell').world;
  assert.deepEqual(topics(told), ['topic.heir', 'topic.parish', 'topic.walker']);
  assert.equal(talk(told, 'hob').opened, 'hob_heir');
  // Tam's next entries into the five rooms leave one badge row.
  const later = wait(w, 24 * HOUR + AT_SEVEN + 5 * HOUR).world;
  const rows = Object.keys(later.state.facts ?? {}).filter((k) =>
    k.includes('"topic_walker_known"'),
  );
  assert.equal(rows.length, 1);
});

let letter: World;
let atWat: World;

// Breaks: the deadline counts from the take not the accept, a hint fires early or for the wrong
// stage, or the held letter does not meet the objective. The accept is pinned at
// 07:00 on day 1 (frost) so the run north at 19:30 is still day 1 (day 2 is rain: soaked, not chilled).
test('social 10: accept at 07:00, the stone hint at +5 min; the take shows the road hint, the hut at +10', () => {
  letter = say(green(), 'reeve', 'accept').world;
  assert.equal(letter.state.clock, AT_SEVEN);
  assert.deepEqual(
    [quest(letter).state, quest(letter).remaining, quest(letter).hint],
    ['active', 60000, undefined],
  );
  letter = wait(letter, AT_SEVEN + 15000).world;
  assert.equal(quest(letter).hint, 'quest.carry_letter.hint_stone');
  letter = take(letter, 'letter');
  assert.deepEqual(
    [quest(letter).state, quest(letter).journal, quest(letter).remaining, quest(letter).hint],
    ['active', 'quest.carry_letter.objectives_met', 45000, 'quest.carry_letter.hint_road'],
  );
  letter = wait(letter, AT_SEVEN + 30000).world;
  assert.equal(quest(letter).hint, 'quest.carry_letter.hint_hut');
  letter = wait(letter, AT_SEVEN + 45000).world;
  assert.equal(quest(letter).hint, 'quest.carry_letter.hint_hut');
});

// Breaks: the deadline stops or resets while a status ticks, or the frost exposure misses the
// letter run.
test('social 11: on the frost fell at 19:30 the chill ticks at 21:30 while 7800 remain', () => {
  let x = go(go(go(letter, 'north').world, 'north').world, 'north').world;
  assert.ok(labels(x).includes('condition.chilled'));
  assert.equal(quest(x).remaining, 15000);
  x = wait(x, 21 * HOUR + 1800).world;
  assert.deepEqual([pool(x, 'hp'), quest(x).remaining], [18, 7800]);
  assert.ok(labels(x).includes('condition.chilled'));
  atWat = go(x, 'east').world;
});

// Breaks: the choice does not resolve the quest with its id, the story point or its scene is not
// reached, the scene-end reaction misses or adjusts the wrong amount, or burn hands the letter over.
test('social 12: deliver resolves the quest, plays letter_read and raises standing; burn the reverse', () => {
  const t = talk(atWat, 'wat');
  assert.equal(t.opened, 'wat_letter');
  for (const [choice, scene, standing, held] of [
    ['deliver', 'letter_read', 1, true],
    ['burn', 'letter_ash', -2, false],
  ] as const) {
    let x = choose(t.world, choice).world;
    assert.deepEqual(
      [quest(x).state, quest(x).journal, where(x, id(x, 'item', 'letter')) === npc(x, 'wat')],
      ['resolved', `quest.carry_letter.${choice}`, held],
    );
    assert.equal(gameView(x).scene?.scene.key, scene);
    while (gameView(x).scene) {
      const s = gameView(x).scene!;
      x = play(x, { type: 'continue', scene: s.scene, line: s.index }).world;
    }
    assert.equal(fact(x, 'wardle_standing'), standing);
  }
});

// Breaks: the deadline never fires or names another outcome, or its reaction misses a write, or
// the Reeve still says where Wat lives.
test('social 13: unfinished at +60000 the letter is late: the Reeve turns cold, standing -1', () => {
  const r = wait(say(green(), 'reeve', 'accept').world, AT_SEVEN + 60000);
  const x = r.world;
  assert.deepEqual(
    [
      quest(x).state,
      quest(x).journal,
      quest(x).remaining,
      fact(x, 'letter_late'),
      fact(x, 'wardle_standing'),
    ],
    ['failed', 'quest.carry_letter.late', undefined, true, -1],
  );
  assert.equal(
    describeEntity(x, x.character, npc(x, 'reeve'), 'description'),
    'npc.reeve.description_cold',
  );
  assert.ok(!offers(talk(go(x, 'south').world, 'reeve').world).includes('wat'));
});

// Breaks: the recap threshold is not authored (no recap_after), or a long absence loses the
// deadline's writes. The recap block itself is Book-side: mobile/app/book/showcase_recap.test.ts.
test('social 14: the manifest sets a 30 real minute recap; 150 game hours of session time the letter is late', () => {
  const x = wait(say(green(), 'reeve', 'accept').world, AT_SEVEN + 150 * HOUR).world;
  assert.equal(gameView(x).recap_after, 86400);
  assert.deepEqual([fact(x, 'letter_late'), fact(x, 'wardle_standing')], [true, -1]);
});

// Breaks: the sandbox twins lose their wiring: Bess ignores the standing, boast fails, lean
// passes once practice tops out (level 2 < 3), the hall box or cupboard ignores its fact, or the hall roll grants no topic.
test('moot hall: the sandbox has every Low Wardle mechanic behind one door', () => {
  let x = go(green(), 'south').world;
  assert.equal(bread(x, 'bess').buy.price, 4);
  x = say(x, 'bess', 'praise').world;
  assert.equal(bread(x, 'bess').buy.price, 2);
  const boast = say(x, 'bess', 'boast');
  assert.equal(outcome(boast), 'boast');
  x = boast.world;
  for (let i = 0; i < 3; i++) {
    const lean = say(x, 'bess', 'lean');
    assert.equal(outcome(lean), 'check_failed');
    x = lean.world;
  }
  x = leave(say(x, 'bess', 'insult').world);
  assert.deepEqual([fact(x, 'wardle_standing'), mood(x, 'bess')], [-1, 'wary']);
  const box = { type: 'open', target_id: id(x, 'item', 'hall_strongbox') };
  assert.equal(refused(x, box), 'invalid_state');
  x = perform(perform(x, 'pick_hall_strongbox').world, 'pick_hall_strongbox').world;
  assert.equal(outcome(play(x, box)), 'opened');
  x = perform(x, 'force_hall_cupboard').world;
  x = go(play(x, { type: 'open', direction: 'east' }).world, 'east').world;
  assert.equal(where(x, x.body), room(x, 'hall_closet'));
  x = go(x, 'west').world;
  x = play(take(x, 'hall_roll'), { type: 'read', target_id: id(x, 'item', 'hall_roll') }).world;
  assert.deepEqual(topics(x), ['topic.parish']);
});

// Breaks: tallies or praise that raise the standing each time they are asked; a player below nothing with no way to
// make it good.
for (const [who, good, bad, again] of [
  ['reeve', 'help', 'wrong', 'narration.reeve_talk.help_again'],
  ['bess', 'praise', 'insult', 'narration.bess_talk.praise_again'],
] as const)
  test(`the ${good} ${who} asks for counts once, and again only to mend what is below nothing`, () => {
    let w = who === 'bess' ? go(green(), 'south').world : green();
    w = say(w, who, good).world;
    assert.equal(fact(w, 'wardle_standing'), 1);
    assert.ok(!offers(w).includes(good));
    const mended = say(say(w, who, bad).world, who, good);
    assert.equal(mended.lines[0], again);
    assert.equal(fact(mended.world, 'wardle_standing'), 0);
    assert.ok(!offers(mended.world).includes(good));
  });

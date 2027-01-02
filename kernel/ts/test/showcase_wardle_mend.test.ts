// Low Wardle as the blind game of 2027-01-01 found it unfinished (loka-3vv5d.24): what becomes of Hale's heir
// (docs/showcase/hub-and-first-districts.md), and who remembers what the player did.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView } from '../src/index.ts';
import { pending } from '../src/mechanics/dialogue/shared.ts';
import type { World } from '../src/runtime/decision.ts';
import {
  choose,
  DAY,
  fact,
  go,
  green,
  HOUR,
  id,
  leave,
  npc,
  offers,
  perform,
  play,
  refused,
  room,
  say,
  take,
  talk,
  topics,
  wait,
  where,
} from './showcase_fixture.ts';

const walk = (w: World, ...ds: string[]) => ds.reduce((x, d) => go(x, d).world, w);
const use = (w: World, type: string, item: string) =>
  play(w, { type, target_id: id(w, 'item', item) }).world;
const give = (w: World, item: string, who: string) =>
  play(w, { type: 'give', item_id: id(w, 'item', item), recipient_id: npc(w, who) });
/** The talk `who` opens now, the last one left. */
const open = (w: World, who: string) => talk(pending(w, w.character) ? leave(w) : w, who).opened;

/** 11:00 on day 1 on the green, the mill's ledger in hand, `The heir` known and not yet told. */
const found = () => {
  let w = walk(green(), 'east');
  w = say(say(w, 'warden', 'lean').world, 'warden', 'lean').world;
  w = perform(perform(walk(w, 'east'), 'pick_strongbox').world, 'pick_strongbox').world;
  w = use(take(use(w, 'open', 'strongbox'), 'mill_ledger'), 'read', 'mill_ledger');
  w = perform(w, 'force_tollhouse_door').world;
  w = walk(play(w, { type: 'open', direction: 'north' }).world, 'north');
  w = walk(wait(w, 10 * HOUR).world, 'down');
  w = say(wait(w, 11 * HOUR).world, 'nell', 'press').world;
  w = use(take(walk(w, 'west'), 'parish_roll'), 'read', 'parish_roll');
  return walk(perform(w, 'think_lectern').world, 'east');
};
/** The same once Hob has carried the news. */
const told = (w = found()) => walk(say(walk(w, 'north'), 'hob', 'tell').world, 'south');
const left = (w: World) => play(w, { type: 'drop', item_id: id(w, 'item', 'mill_ledger') }).world;

// Breaks: Hob's news stops at the inn; nobody points on; the Warden asked by a player who has no cause to; a
// choice nobody remembers, or a topic that stays when it is over.
test('the news of the heir goes from Nell to Tam to the Warden, who says his name', () => {
  const before = found();
  assert.deepEqual(
    [open(before, 'nell'), offers(talk(before, 'nell').world).includes('heir')],
    ['nell_talk', false],
  );
  let w = left(told());
  assert.ok(!offers(talk(walk(w, 'east'), 'warden').world).includes('hale'));
  assert.equal(open(w, 'nell'), 'nell_heir');
  assert.equal(say(w, 'nell', 'heir').lines[0], 'narration.nell_talk.heir_warm');
  assert.equal(open(w, 'tam'), 'tam_heir');
  w = say(w, 'tam', 'heir').world;
  assert.ok(topics(w).includes('topic.keeper'));
  w = say(walk(w, 'east'), 'warden', 'hale').world;
  assert.equal(open(w, 'warden'), 'warden_a_hale');
  w = walk(w, 'west');
  assert.deepEqual(
    [open(w, 'nell'), open(w, 'reeve'), open(walk(w, 'north'), 'hob')],
    ['nell_son_home', 'reeve_a_bill', 'hob_had_it'],
  );
  assert.ok(!topics(w).includes('topic.keeper') && !topics(w).includes('topic.heir'));
});

// Breaks: the ledger kept from the Reeve, or taken from a player's hand with nothing said of it again.
test('the Reeve given the ledger leaves the mill to nobody', () => {
  let w = told();
  assert.ok(offers(talk(w, 'reeve').world).includes('show'));
  w = say(w, 'reeve', 'accept').world;
  const standing = fact(w, 'wardle_standing') as number;
  const r = say(w, 'reeve', 'ledger');
  assert.equal(r.lines[0], 'narration.reeve_a_account.ledger');
  w = r.world;
  assert.deepEqual(
    [fact(w, 'wardle_standing'), where(w, id(w, 'item', 'mill_ledger'))],
    [standing + 1, npc(w, 'reeve')],
  );
  assert.deepEqual(
    [
      open(w, 'nell'),
      open(w, 'reeve'),
      open(walk(w, 'north'), 'hob'),
      open(walk(w, 'east'), 'warden'),
    ],
    ['nell_son_nobody', 'reeve_a_book', 'hob_has_nobody', 'warden_b_book'],
  );
});

// Breaks: a plain Give of the ledger swallowed, or answered otherwise than the talk; the Warden's name out of him
// before the news is.
test('the ledger given without a word is answered as the talk answers it', () => {
  const w = told();
  const reeve = give(w, 'mill_ledger', 'reeve');
  assert.ok(reeve.lines.includes('narration.reeve_a_account.ledger'));
  assert.equal(fact(reeve.world, 'heir_end'), 2);
  const east = walk(w, 'east');
  const gave = give(east, 'mill_ledger', 'warden');
  assert.ok(gave.lines.includes('narration.ledger_to_warden'));
  const shown = say(east, 'warden', 'ledger').world;
  assert.deepEqual([fact(gave.world, 'heir_end'), fact(shown, 'heir_end')], [1, 1]);
  const late = [
    give(shown, 'mill_ledger', 'warden'),
    give(walk(shown, 'west'), 'mill_ledger', 'reeve'),
  ];
  assert.deepEqual(
    late.map((r) => r.lines.slice(-1)[0]),
    ['narration.ledger_to_warden_late', 'narration.ledger_to_reeve_late'],
  );
  assert.equal(fact(late[1]!.world, 'heir_end'), 1);
  const reads = (r: { lines: string[] }) => r.lines.includes('emote.performed');
  assert.ok(reads(give(w, 'mill_ledger', 'nell')));
  const toll = walk(w, 'east', 'east');
  const put = play(toll, {
    type: 'put',
    item_id: id(w, 'item', 'mill_ledger'),
    container_id: id(w, 'item', 'strongbox'),
  });
  assert.equal(where(put.world, id(w, 'item', 'mill_ledger')), id(w, 'item', 'strongbox'));
  assert.ok(!reads(put));
});

// Breaks: the ledger given before Hob has the news ends the matter, and Hob is never told.
test('the ledger given too soon ends nothing', () => {
  const w = found();
  for (const [at, who] of [
    [w, 'reeve'],
    [walk(w, 'east'), 'warden'],
  ] as const) {
    const early = give(at, 'mill_ledger', who);
    assert.ok(early.lines.includes(`narration.ledger_to_${who}_early`));
    const hob = who === 'reeve' ? walk(early.world, 'north') : walk(early.world, 'west', 'north');
    assert.ok(offers(talk(hob, 'hob').world).includes('tell'));
  }
});

/** The Reeve's letter taken to Wat, and his scene played out; in the hut. */
const letter = (w: World, choice: 'deliver' | 'burn') => {
  w = walk(take(say(w, 'reeve', 'accept').world, 'letter'), 'north', 'north', 'north', 'east');
  w = choose(talk(w, 'wat').world, choice).world;
  while (gameView(w).scene) {
    const s = gameView(w).scene!;
    w = play(w, { type: 'continue', scene: s.scene, line: s.index }).world;
  }
  return w;
};

// Breaks: the burnt letter still lies in the hut, whole; Hal let go whichever end is chosen, or Wat never hearing of it.
test("a burnt letter is gone, and the ledger in the Reeve's hands lets Hal go home", () => {
  const ash = letter(told(), 'burn');
  assert.equal(where(ash, id(ash, 'item', 'letter')), room(ash, 'midden'));
  const home = walk(ash, 'west', 'south', 'south', 'south');
  const wat = (w: World) =>
    open(walk(wait(w, 2 * DAY + 9 * HOUR).world, 'north', 'north', 'north', 'east'), 'wat');
  const warden = (w: World) => walk(say(walk(w, 'east'), 'warden', 'ledger').world, 'west');
  const r = say(home, 'reeve', 'ledger');
  assert.equal(r.lines[0], 'narration.reeve_a_account.ledger_hal');
  assert.deepEqual([wat(r.world), wat(warden(home))], ['wat_a_home', 'wat_ash']);
  assert.ok(
    give(home, 'mill_ledger', 'reeve').lines.includes('narration.reeve_a_account.ledger_hal'),
  );
  const book = letter(give(told(), 'mill_ledger', 'reeve').world, 'burn');
  assert.equal(wat(walk(book, 'west', 'south', 'south', 'south')), 'wat_a_home');
});

// Breaks: a cheat called to his face, or an insult to Bess, forgotten by the next Talk.
test('the Reeve and Bess remember an insult', () => {
  const helped = say(green(), 'reeve', 'help').world;
  const hall = say(walk(helped, 'south'), 'bess', 'insult').world;
  assert.equal(open(hall, 'bess'), 'bess_cold');
  const called = walk(letter(helped, 'deliver'), 'west', 'south', 'south', 'south');
  const cheat = say(called, 'reeve', 'wrong').world;
  assert.equal(open(cheat, 'reeve'), 'reeve_a_cheat');
  const book = give(told(), 'mill_ledger', 'reeve').world;
  assert.equal(open(say(book, 'reeve', 'wrong').world, 'reeve'), 'reeve_cheat');
});

// Breaks: whoever is awake at two in the morning greets the player with the day's words, or has lost what the day
// gives them to say.
test('at two in the morning each of them says something of the night', () => {
  // A wet first day, so Tam brings Nell no rumour to open with.
  const day = walk(green('5ca5e000-0000-4000-8000-000000000306'), 'south');
  const hall = wait(day, DAY + 2 * HOUR).world;
  assert.deepEqual(
    [open(hall, 'nell'), open(hall, 'reeve'), open(hall, 'bess')],
    ['nell_small_hours', 'reeve_a_night', 'bess_night'],
  );
  assert.ok(offers(talk(hall, 'reeve').world).includes('accept'));
  assert.equal(open(walk(hall, 'north', 'east'), 'warden'), 'warden_night');
  const withy = wait(walk(green(), ...Array(5).fill('north'), 'west'), DAY + 2 * HOUR).world;
  const lane = walk(withy, 'east');
  const ford = walk(lane, 'north');
  assert.deepEqual(
    [
      open(withy, 'ibb'),
      open(lane, 'fenn'),
      open(ford, 'quill'),
      open(ford, 'sela'),
      open(walk(lane, 'east', 'up'), 'hanne'),
    ],
    ['ibb_night', 'fenn_night', 'quill_night', 'sela_night', 'hanne_small_hours'],
  );
});

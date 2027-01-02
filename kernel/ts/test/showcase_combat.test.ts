// size: allow 540, the combat district steps continue one world; the condition-order cases need its Gil and boar state
// The combat district, the Drill Yard, step by step (docs/showcase/combat-district.md, "Guided loop
// and expected outcomes"). Steps 1 to 8 continue one world (step 3's inn check is its own branch);
// step 10 starts fresh in the social district and combat 11 and the tilt yard's pack in the hub.
// Every attack rolls (swings, loka-kgd.200): where hits matter, and for each round's initiative, a
// test seeds rng_steps from numeric-vectors.json (loka-kgd.197) or a named xoshiro128** state.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView } from '../src/index.ts';
import type { World } from '../src/runtime/decision.ts';
import { decode } from '../src/foundation/canonical.ts';
import { pending } from '../src/mechanics/dialogue/shared.ts';
import { engaged } from '../src/mechanics/combat/shared.ts';
import { describeEntity } from '../src/mechanics/description_variant/shared.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import { validate } from '../src/foundation/validate.ts';
import { key } from '../src/foundation/compose.ts';
import { activeStatuses, statusKey } from '../src/mechanics/status/shared.ts';
import {
  attribute,
  detail,
  fresh,
  go,
  id,
  play,
  pool,
  ref,
  refused,
  take,
  wait,
  leave,
  missing,
  offers,
  seeded,
  attack,
  corpseOf,
  fight,
  FOE_FIRST,
  HOUR,
  MISS,
  PLAYER_FIRST,
} from './showcase_fixture.ts';

const CTX = '5ca5e000-0000-4000-8000-0000000000c0';
const SOCIAL = '5ca5e000-0000-4000-8000-00000000032e';
const LEVEL_UP = 'levelling.level_up';
const C = { cartridge_id: 'toolbox_showcase', cartridge_version: '0.0.1' };
const fact = (w: World, key: string) =>
  Object.entries(w.state.facts ?? {}).find(
    ([k]) => (decode(k) as { fact: { key: string } }).fact.key === key,
  )?.[1];
const npc = (w: World, k: string) => id(w, 'npc', k);
const where = (w: World, k: string) => w.state.containers[k];
const room = (w: World, k: string) => w.roomIds[ref('room', k)];
const hp = (w: World, entity: string) => level(w, entity as never, resourceRef(w, 'hp'));
const cues = (w: World) => gameView(w).cues;
const withHp = (w: World, value: number, entity_id = w.body, of = 'hp'): World => {
  const k = key({ kind: 'resource', entity_id, resource: resourceRef(w, of) });
  const row = { ...w.state.resources![k]!, value, at: w.state.clock };
  return { ...w, state: { ...w.state, resources: { ...w.state.resources, [k]: row } } };
};
/** The raider at his last hp, and the Attack's round seeded so that only Gil hits him (combat 3a). */
const gilFells = (w: World) => attack(seeded(withHp(w, 1, npc(w, 'raider')), MISS), 'raider');
const conditions = (w: World) => gameView(w).conditions;
const levelling = (w: World) => gameView(w).levelling;
const inside = (w: World, holder: string) =>
  Object.keys(w.state.containers).filter((e) => w.state.containers[e] === holder);
const bleedRow = (w: World) =>
  w.state.statuses?.[statusKey(w.body, { ...C, kind: 'status', key: 'bleeding' } as never)];
/** The dialogue whose choice is pending. */
const open = (w: World) =>
  Object.values(w.state.choices ?? {}).find((c) => c.status === 'pending')?.source.key;
function talk(w: World, who: string) {
  const r = play(w, { type: 'talk', target_id: npc(w, who) });
  return { world: r.world, opened: open(r.world) };
}
function choose(w: World, choice_id: string) {
  const [continuation_id] = pending(w, w.character)!;
  return play(w, { type: 'choose', choice_id, continuation_id });
}
const wield = (w: World) =>
  play(w, { type: 'wear', item_id: id(w, 'item', 'training_sword') }).world;

/** When the fallen player wakes. */
const woken = (w: World) =>
  Object.values(w.state.jobs ?? {}).find((j) => j.status === 'pending' && j.job.kind === 'wake')
    ?.due_time;

/** Bleeding applied at `at`: a tick of -1 every 900, ending 1800 later. */
const bleeding = (at: number) => ({
  label: 'condition.bleeding',
  ends_at: at + 1800,
  duration: 1800,
  next_tick_at: at + 900,
  resource: 'hp',
  per_tick: -1,
  tick_every: 900,
  kind: 'debuff',
});
// A permanent status shows no end and no tick (its tick_every is required by the schema; it never runs).
const GORED = { label: 'condition.gored', resource: 'hp', tick_every: 60, kind: 'debuff' }; // authored kind

/** The pack members spawned in `roomKey`, lower id first. */
const goblinsIn = (w: World, roomKey: string) =>
  Object.keys(w.state.created ?? {})
    .filter(
      (e) => w.state.created![e].origin.kind === 'spawned' && where(w, e) === room(w, roomKey),
    )
    .sort();

// One world through steps 1 to 9.
let w = take(fresh(CTX), 'waterskin');

// Breaks: the boar's cue is missing, ignores its range (heard from the inn or the gate yard), or
// gives no direction from the next room.
test('combat 1: the Drill Yard sign reads; the boar is heard from the yard only', () => {
  assert.equal(cues(w), undefined);
  w = go(w, 'west').world;
  assert.deepEqual(play(w, { type: 'read', target_id: detail(w, 'sign_combat') }).lines, [
    'readable.sign_combat',
  ]);
  assert.deepEqual(cues(w), [{ sense: 'sound', text: 'cue.boar', direction: 'north' }]);
  assert.equal(cues(go(w, 'west').world), undefined);
});

// Breaks: the lesson grants no skill or sword, the lesson reopens after it is learned, Talk lacks the
// steel answer, the hub ends on an answer, the bounty is not accepted, or it is offered again once taken.
test('combat 2: the lesson gives the blade and the sword; ask about steel; the bounty', () => {
  const lesson = talk(w, 'aldous');
  assert.equal(lesson.opened, 'aldous_lesson');
  w = choose(lesson.world, 'learn').world;
  const sword = id(w, 'item', 'training_sword');
  assert.deepEqual([fact(w, 'skill_blade'), where(w, sword)], [true, w.body]);
  w = wield(w);
  assert.ok(Object.values(w.slots).includes(where(w, sword)), 'the sword is wielded');
  const plain = talk(w, 'aldous');
  assert.equal(plain.opened, 'aldous_talk');
  const steel = choose(plain.world, 'steel');
  assert.deepEqual(steel.lines, ['narration.aldous_talk.steel']);
  assert.equal(open(steel.world), 'aldous_talk'); // two answers: the talk returns to its hub
  w = choose(steel.world, 'bounty').world;
  assert.equal(gameView(w).journal[0]?.state, 'active');
  assert.equal(pending(w, w.character), undefined); // a story point ends the talk
  assert.ok(!offers(talk(w, 'aldous').world).includes('bounty'));
});

// Breaks: the Shout a warning card is offered outside the yard (the inn), stays after use (its policy),
// does not warn Gil, or Gil's description ignores the fact.
test('combat 3: Shout a warning in the yard warns Gil; the inn offers no such card', () => {
  assert.ok(refused(go(w, 'east').world, { type: 'perform', action: 'shout_warning' }));
  assert.notEqual(fact(w, 'gil_warned'), true);
  w = play(w, { type: 'perform', action: 'shout_warning' }).world;
  assert.equal(fact(w, 'gil_warned'), true);
  assert.equal(refused(w, { type: 'perform', action: 'shout_warning' }), 'invalid_state');
  w = go(w, 'west').world;
  assert.equal(
    describeEntity(w, w.character, npc(w, 'gil'), 'description'),
    'npc.gil.description_warned',
  );
});

// Breaks (loka-kgd.202, S1): the foe's condition line sits after the FIRST strike at it (the player's
// miss counts) instead of the LAST (Gil's), between the two. Hand-checked: unarmed, seed MISS: the
// player misses (player first), the raider's 34 hits 2 of 20 and 97 misses, Gil's 4 hits 1 of the raider's
// 11 hp, 53 misses (raider 10 of 11: the 90 cut).
test('combat 3a: the raider condition follows Gil strike, the last at it, not the first', () => {
  const bare = play(w, { type: 'remove', item_id: id(w, 'item', 'training_sword') }).world;
  const r = fight(seeded(bare, MISS), 'raider');
  assert.deepEqual(r.lines, [
    'combat.player_miss',
    'combat.npc_volley_one',
    'combat.npc_hit_10',
    'combat.ally_volley_one',
    'combat.ally_hit_1',
    'combat.condition_90',
  ]);
});

// Breaks: Gil does not strike or his kill is not credited to the player, the death credit fact,
// the bounty's resolve or its reward is missing from the elapsed round, or the level-up line is
// missing, doubled or not last, or Aldous pays no bounty, pays it twice or into a full purse.
test('combat 4: Gil kills the raider; the bounty resolves and the player reaches level 2', () => {
  // The raider at his last hp. rng_steps[2] as in 3a: the sword misses, the raider hits 2, Gil hits 1.
  const r = fight(seeded(withHp(w, 1, npc(w, 'raider')), MISS), 'raider');
  w = r.world;
  const raider = npc(w, 'raider');
  const died = r.events.find((e) => e.type === 'entity_died');
  assert.deepEqual([died?.killer_id, died?.credited_character_id], [npc(w, 'gil'), w.character]);
  const gil = r.said.find((l) => l.key === 'combat.ally_volley_one');
  assert.deepEqual(gil?.bindings, { attacker: 'npc.gil.short', count: 2, hits: 1 });
  assert.deepEqual([hp(w, raider), pool(w, 'hp'), fact(w, 'raider_slain')], [0, 18, true]);
  assert.equal(gameView(w).journal[0]?.state, 'resolved');
  assert.deepEqual(levelling(w), {
    level: 2,
    experience: 30,
    from: 30,
    next: 60,
    unspent: 1,
    level_up: LEVEL_UP,
  });
  assert.equal(r.lines.indexOf(LEVEL_UP), r.lines.length - 1); // once, and last
  assert.deepEqual(inside(w, corpseOf(w, raider)), []);
  const after = talk(go(w, 'east').world, 'aldous');
  const full = withHp(w, 91, w.body, 'pennies'); // maximum 100: ten more would not fit
  assert.equal(talk(go(full, 'east').world, 'aldous').opened, 'aldous_full');
  const paid = choose(after.world, 'collect').world;
  assert.deepEqual([pool(w, 'pennies'), pool(paid, 'pennies')], [10, 20]);
  assert.equal(talk(paid, 'aldous').opened, 'aldous_yard');
});

// Breaks: Raise keeps the point or does not raise str (step 9 holds the bonus the second point gives).
test('combat 5: Raise str spends the point', () => {
  w = play(w, {
    type: 'raise_attribute',
    attribute: { ...C, kind: 'attribute', key: 'str' },
  }).world;
  assert.equal(attribute(w, 'str'), 11);
  assert.deepEqual(levelling(w), {
    level: 2,
    experience: 30,
    from: 30,
    next: 60,
    unspent: 0,
    level_up: LEVEL_UP,
  });
  assert.ok(!gameView(w).actions.some((a) => a.action_key === 'raise_attribute'));
});

// Breaks (loka-kgd.202, S1): when nothing strikes the foe and its blow kills the player, the foe's
// condition line lands at the end (after the fall line) instead of before the death.
// Hand-checked: foe first (FOE_FIRST), the player at 1 hp falls to the boar's first blow, so the
// player never swings; the boar is untouched (condition_100).
test('combat 6a: a fall with no strike at the boar puts its condition before the fall line', () => {
  const boar = go(go(w, 'east').world, 'north').world;
  const r = fight(seeded(withHp(boar, 1), FOE_FIRST), 'boar');
  assert.deepEqual(r.lines.slice(0, 4), [
    'combat.npc_volley_one',
    'combat.npc_hit_1',
    'combat.condition_100',
    'combat.player_died',
  ]);
});

// Breaks: the gore reaction or a status is missing, the boar's statuses land on the player twice, the
// bleed ticks early, the death keeps the bleed or loses the scar, level, str or held items; or
// (loka-kgd.105) without npc_present the killing gore lands bleed or not its scar on the body
// returned to the inn, or a reaction on the death itself no longer reaches it.
test('combat 6: unarmed, the boar gores the player to death; the scar survives the return', () => {
  const sword = id(w, 'item', 'training_sword');
  w = play(w, { type: 'remove', item_id: sword }).world;
  w = withHp(go(go(w, 'east').world, 'north').world, 5); // each round the boar's 34 hits 2
  assert.equal(where(w, w.body), room(w, 'boar_run'));
  assert.deepEqual(cues(w), [{ sense: 'sound', text: 'cue.boar' }]);
  const start = w.state.clock;
  const first = fight(seeded(w, MISS), 'boar');
  w = first.world;
  for (const line of [
    'combat.player_miss',
    'narration.bleeding.applied',
    'narration.gored.applied',
  ])
    assert.ok(first.lines.includes(line), line);
  assert.equal(pool(w, 'hp'), 3);
  assert.deepEqual(conditions(w), [bleeding(start), GORED]);
  assert.deepEqual(cues(w), [
    { sense: 'smell', text: 'cue.blood' },
    { sense: 'sound', text: 'cue.boar' },
  ]);
  const gore = ref('reaction', 'boar_gore');
  const { when: _, ...bare } = w.cartridge.reactions![gore]!;
  const reactions = { ...w.cartridge.reactions, [gore]: bare };
  const unguarded = { ...w, cartridge: { ...w.cartridge, reactions } };
  assert.deepEqual(conditions(missing(unguarded, start + 600).world), [GORED]);
  const scar = statusKey(w.body, { ...C, kind: 'status', key: 'gored' } as never);
  const before = missing(unguarded, start + 450).world; // alive: the boar's next blow kills
  assert.equal(where(before, before.body), room(w, 'boar_run'));
  const { [scar]: _row, ...unscarred } = before.state.statuses!;
  const unscarredWorld = { ...before, state: { ...before.state, statuses: unscarred } };
  assert.deepEqual(conditions(missing(unscarredWorld, start + 600).world), [GORED]); // permanent: still lands
  const onDeath = { ...reactions, [gore]: { ...bare, on: { event: 'entity_died' } } };
  const mourned = { ...w, cartridge: { ...w.cartridge, reactions: onDeath } } as World;
  assert.equal(conditions(missing(mourned, start + 600).world)?.length, 2); // the death's own reaction
  const last = missing(w, start + 600);
  w = last.world;
  assert.ok(last.lines.includes('combat.player_died'));
  assert.ok(!last.lines.includes('narration.bleeding.tick'));
  // loka-3w3q: one fall line (the round's), then the authored waking line.
  assert.equal(last.lines.filter((l) => l === 'combat.player_died').length, 1);
  assert.equal(last.lines.at(-1), 'combat.player_died');
  // The death takes an hour, as the keeper says: the waking line and the keeper's greeting come only then.
  const due = woken(w)!;
  assert.equal(due, w.state.clock + HOUR);
  assert.deepEqual(wait(w, due - 1).lines, []);
  const woke = wait(w, due);
  w = woke.world;
  assert.deepEqual(woke.lines, ['death.woke', 'npc.keeper.revived_1']);
  assert.equal(engaged(w, w.body), undefined);
  assert.equal(where(w, w.body), room(w, 'wayside_shrine'));
  assert.deepEqual([pool(w, 'hp'), pool(w, 'mv')], [20, 100]);
  assert.deepEqual(conditions(w), [GORED]);
  assert.deepEqual(levelling(w), {
    level: 2,
    experience: 30,
    from: 30,
    next: 60,
    unspent: 0,
    level_up: LEVEL_UP,
  });
  assert.equal(attribute(w, 'str'), 11);
  const corpse = corpseOf(w, w.body);
  assert.equal(where(w, corpse), room(w, 'boar_run'));
  assert.deepEqual(inside(w, corpse).sort(), [sword, id(w, 'item', 'waterskin')].sort());
  assert.equal(hp(w, npc(w, 'boar')), 13);
});

// Breaks: the owner cannot take back from the corpse, or the boar engages on entry.
test('combat 7: back at the run, the corpse gives back the sword and the waterskin', () => {
  for (const way of ['down', 'west', 'west', 'north']) w = go(w, way).world;
  const corpse = corpseOf(w, w.body);
  w = take(take(w, 'training_sword'), 'waterskin');
  assert.deepEqual(inside(w, corpse), []);
  assert.equal(engaged(w, w.body), undefined);
  w = wield(w);
});

// Breaks: the sword's hits or damage, or the boar's hp, move (another round count), the boar's own statuses
// land on it, a permanent status is re-applied, the kill gives no experience or no tusk, a dead boar is still heard, the poultice
// does not cure the bleed or cures the scar, or the bleed's tick or expiry times are wrong.
test('combat 8: armed, the boar falls in three rounds; the poultice stops the bleeding', () => {
  const boar = npc(w, 'boar');
  const start = w.state.clock;
  // Rounds 1-2 from [1, 2, 3, 4]: initiative 0; sword 0 hits 1, 0 hits 3; boar 92 misses, 34 hits 2.
  const first = fight(seeded(w, PLAYER_FIRST), 'boar');
  assert.deepEqual([hp(first.world, boar), pool(first.world, 'hp')], [9, 18]);
  assert.ok(first.lines.includes('narration.bleeding.applied'));
  assert.ok(!first.lines.includes('narration.gored.applied'));
  assert.equal(bleedRow(first.world)?.generation, 2);
  assert.deepEqual(activeStatuses(first.world, boar), []);
  const second = wait(seeded(first.world, PLAYER_FIRST), start + 300).world;
  assert.deepEqual([hp(second, boar), pool(second, 'hp')], [5, 16]);
  // Kill round, [1, 2, 3, 4] some draws on: initiative 0, the sword's two hits for 5, tusk, purse 50.
  // 37 on: 49 hits 3, 2 hits 2; purse 62 kept. 234 on: 21 hits 3, 13 hits 2; purse 38 drops.
  const killed = (rng: number[]) => wait(seeded(second, rng), start + 600);
  const noPurse = killed([589712264, 1627924485, 1295314335, 897176877]).world;
  const withPurse = killed([3566931421, 1840428014, 4157510597, 875679540]);
  w = withPurse.world;
  assert.ok(withPurse.lines.includes('combat.npc_died'));
  assert.equal(pool(w, 'hp'), 16);
  const corpse = corpseOf(w, boar);
  assert.deepEqual(
    inside(w, corpse).sort(),
    [id(w, 'item', 'tusk'), id(w, 'item', 'purse')].sort(),
  );
  assert.deepEqual(inside(noPurse, corpseOf(noPurse, boar)), [id(w, 'item', 'tusk')]);
  assert.deepEqual(levelling(w), {
    level: 3, // the sign's thirty points a level
    experience: 60,
    from: 60,
    unspent: 1,
    level_up: LEVEL_UP,
  });
  assert.deepEqual(cues(w), [{ sense: 'smell', text: 'cue.blood' }]);
  // Without the poultice: ticks at +900 and +1800, expiry at +2100 (the boar's last hit, at +300, refreshes it).
  const tick1 = wait(w, start + 900).world;
  const tick2 = wait(tick1, start + 1800).world;
  const over = wait(tick2, start + 2100);
  assert.deepEqual([pool(tick1, 'hp'), pool(tick2, 'hp')], [15, 14]);
  // Breaks (loka-3w3q): a status tick that kills the player outside a fight writes no fall
  // line, or writes it out of order (combat 6 holds the waking).
  const fallen = wait(withHp(w, 1), start + 900);
  assert.equal(where(fallen.world, fallen.world.body), room(w, 'wayside_shrine'));
  assert.deepEqual(fallen.lines.slice(-2), ['narration.bleeding.tick', 'combat.player_died']);
  assert.ok(over.lines.includes('narration.bleeding.expired'));
  assert.deepEqual(conditions(over.world), [GORED]);
  // With it: no tick, mv + 1, the scar stays.
  w = take(go(w, 'south').world, 'poultice');
  const mv = pool(w, 'mv')!;
  w = play(w, { type: 'consume', item_id: id(w, 'item', 'poultice') }).world;
  assert.deepEqual([pool(w, 'hp'), pool(w, 'mv'), conditions(w)], [16, mv + 1, [GORED]]);
});

// Breaks: the derived damage is not added to the sword at str 12, the pit's pack or target choice is missing (the second Attack is refused or plays a
// round), round 1 does not strike A at the Attack, the switch does not move the next blow off A, the goblin kill entry is lost, or a
// non-final pack kill earns nothing (loka-lpq6: 70 at B's death, 80 at A's).
test('combat 9: in the pit the player turns on the second goblin; each kill pays', () => {
  const str = { ...C, kind: 'attribute', key: 'str' };
  w = play(w, { type: 'raise_attribute', attribute: str }).world;
  w = go(w, 'south').world;
  const [a, b] = goblinsIn(w, 'goblin_pit');
  assert.ok(a && b, 'two goblins in the pit');
  // Every round from [1, 2, 3, 4]: the player first; the sword's two hits for 1 + 1 and 3 + 1 (str 12);
  // the goblin's 92 misses, 34 hits 2.
  const joined = play(seeded(w, PLAYER_FIRST), { type: 'attack', target_id: a });
  assert.ok(joined.lines.includes('combat.goblin_joined'));
  const start = joined.world.state.clock;
  const turned = play(joined.world, { type: 'attack', target_id: b });
  assert.deepEqual(turned.lines, ['combat.goblin_targeted']);
  assert.deepEqual(
    [turned.world.state.clock, turned.world.state.rng],
    [start, joined.world.state.rng],
  );
  const hps = (x: World) => [hp(x, a), hp(x, b), pool(x, 'hp')];
  assert.deepEqual(hps(joined.world), [4, 10, 14]); // round 1 strikes A at the Attack
  const { world: unswitched, lines } = wait(seeded(joined.world, PLAYER_FIRST), start + 300);
  assert.deepEqual([hp(unswitched, a), hp(unswitched, b)], [0, 10]);
  // A, the foe struck, died: no condition line, and not B's (10 of 10, condition_100)
  assert.ok(!lines.some((l) => l.startsWith('combat.condition')), lines.join());
  const r1 = wait(seeded(turned.world, PLAYER_FIRST), start + 300).world;
  assert.deepEqual(hps(r1), [4, 4, 12]);
  const r2 = wait(seeded(r1, PLAYER_FIRST), start + 600).world; // B falls; it is A's turn to strike
  assert.deepEqual(hps(r2), [4, 0, 10]);
  assert.equal(levelling(r2)?.experience, 70);
  // A loses its last 4 (40% of 10) and falls before it strikes.
  const r3 = wait(seeded(r2, PLAYER_FIRST), start + 900);
  assert.equal(r3.lines[0], 'combat.player_volley_all');
  assert.deepEqual(r3.lines.slice(1, 3), ['combat.player_hit_40', 'combat.npc_died']);
  w = r3.world;
  assert.deepEqual(hps(w), [0, 0, 10]);
  assert.equal(engaged(w, w.body), undefined);
  assert.deepEqual(levelling(w), {
    level: 3,
    experience: 80,
    from: 60,
    unspent: 0,
    level_up: LEVEL_UP,
  });
});

// Breaks: the Warden's physical resistance is missing (the sword kills him in three rounds and
// the toll gate's talk path is lost), or the wielded sword's hit is not reported as a hit.
test('combat 10: with the sword, the Warden takes hits for no loss; Flee holds', () => {
  let s = go(fresh(SOCIAL), 'west').world;
  s = wield(choose(talk(s, 'aldous').world, 'learn').world);
  s = go(go(s, 'east').world, 'south').world;
  const reeve = (x: World, c: string) =>
    choose(pending(x, x.character) ? x : talk(x, 'reeve').world, c).world;
  s = leave(reeve(reeve(s, 'wrong'), 'wrong'));
  assert.equal(fact(s, 'wardle_standing'), -2);
  s = go(s, 'east').world;
  const warden = npc(s, 'warden');
  assert.equal(engaged(s, s.body)?.row.npc_id, warden);
  const round = wait(seeded(s, PLAYER_FIRST), s.state.clock + 300);
  const blow = round.events.find((e) => e.type === 'attack_result' && e.target_id === warden);
  assert.deepEqual([blow?.hit, blow?.loss], [true, 0]);
  assert.equal(hp(round.world, warden), 5);
  assert.equal(engaged(round.world, round.world.body)?.row.npc_id, warden);
  const fled = play(round.world, { type: 'flee' }).world;
  assert.equal(where(fled, fled.body), room(fled, 'village_green'));
});

// Breaks: the bounty's resolve fires with no bounty taken (the round faults and the fight never
// ends), or the kill credits experience it should not.
test('combat 11: the raider falls before the bounty is taken; the fight ends normally', () => {
  let s = play(go(fresh(CTX), 'west').world, { type: 'perform', action: 'shout_warning' }).world;
  s = gilFells(go(s, 'west').world);
  assert.equal(fact(s, 'raider_slain'), true);
  assert.equal(engaged(s, s.body), undefined);
  assert.deepEqual(gameView(s).journal, []);
  assert.deepEqual(levelling(s), {
    level: 1,
    experience: 10,
    from: 0,
    next: 30,
    unspent: 0,
    level_up: LEVEL_UP,
  });
  assert.equal(talk(go(s, 'east').world, 'aldous').opened, 'aldous_lesson');
});

// Breaks (loka-y6yg.8): Aldous's Talk card lists two Talk actions, the lesson and the bounty talk,
// at once (also when the raider dies before the lesson); or after the raider dies the bounty talk is still offered.
test('combat 11b: Aldous offers exactly one Talk before the lesson, after it, and after the raider either way', () => {
  const talks = (w: World) => {
    const view = gameView(w);
    assert.deepEqual(validate('GameView', view), []);
    const aldous = view.entities.find((e) => e.name === 'npc.aldous.short')!;
    return aldous.actions.filter((a) => a.label === 'action.talk' && a.available).length;
  };
  let s = go(fresh(CTX), 'west').world;
  assert.equal(talks(s), 1);
  s = choose(talk(s, 'aldous').world, 'learn').world;
  assert.equal(talks(s), 1);
  s = play(s, { type: 'perform', action: 'shout_warning' }).world;
  s = gilFells(go(s, 'west').world);
  assert.equal(fact(s, 'raider_slain'), true);
  assert.equal(talks(go(s, 'east').world), 1);
  // The raider dies before the lesson: still one Talk, the lesson.
  s = play(go(fresh(CTX), 'west').world, { type: 'perform', action: 'shout_warning' }).world;
  s = go(gilFells(go(s, 'west').world), 'east').world;
  assert.equal(talks(s), 1);
});

// Breaks: the tilt yard's pack plan is missing or homed elsewhere, or its Attack does not admit
// the second goblin (Gil stays in the gate yard and does not join); or (loka-kgd.79) boar_gore
// fires on a goblin's hit while the tilt boar is near, so the player bleeds and is gored.
test('tilt yard: the sandbox pack is two goblins fought together; their hits do not gore', () => {
  const s = go(go(go(fresh(CTX), 'west').world, 'west').world, 'south').world;
  const pack = goblinsIn(s, 'tilt_yard');
  assert.equal(pack.length, 2);
  const r = play(seeded(s, FOE_FIRST), { type: 'attack', target_id: pack[0] }); // its 34 hits 2
  assert.ok(r.lines.includes('combat.goblin_joined'));
  assert.deepEqual([...engaged(r.world, r.world.body)!.row.active_ids!].sort(), pack);
  const hit = wait(r.world, r.world.state.clock + 300).world;
  assert.ok(pool(hit, 'hp')! < pool(s, 'hp')!); // a goblin's blow landed
  assert.deepEqual(conditions(hit), conditions(s));
});

// Breaks (plan 5's world.theft): an NPC's held item not listed with Take, the lift not a theft, or a
// stolen sword returned to Aldous still refusing the lesson. loka-oc5i: the wielded sword not also in
// `worn`, or still worn once lifted (worn read from authored location, not custody).
test('combat impact: Aldous holds the sword; lifted, given back, the lesson still runs', () => {
  let s = go(fresh(SOCIAL), 'west').world;
  const sword = id(s, 'item', 'training_sword');
  const aldous = npc(s, 'aldous');
  const seen = (w: World) => gameView(w).entities.find((e) => e.id === aldous)!;
  const held = seen(s).contents!;
  assert.deepEqual(
    held.map((h) => [h.id, h.actions.map((a) => a.action_key)]),
    [[sword, ['take']]],
  );
  assert.deepEqual(
    seen(s).worn!.map((h) => [h.id, h.slot, h.container_id]),
    [[sword, 'wield', aldous]],
  );
  assert.deepEqual(validate('GameView', gameView(s)), []);
  const lifted = play(s, { type: 'take', item_id: sword });
  assert.deepEqual(lifted.lines, ['theft.unseen']);
  s = lifted.world;
  assert.equal('worn' in seen(s), false);
  const asked = talk(s, 'aldous').world;
  const [continuation_id] = pending(asked, asked.character)!;
  assert.equal(
    refused(asked, { type: 'choose', choice_id: 'learn', continuation_id }),
    'not_owned',
  );
  s = play(s, { type: 'give', item_id: sword, recipient_id: aldous }).world;
  assert.deepEqual(choose(talk(s, 'aldous').world, 'learn').lines, [
    'narration.aldous_lesson.learn',
  ]);
});

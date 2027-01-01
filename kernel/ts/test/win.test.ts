// "A win" (mechanics.md): what the killing blow teaches and pays. The wolf (6 health) dies on the third stroke of a
// blade for 2, struck at the Attack, 150 and 300 later; `uses` are the wins each skill has learnt from.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView, newWorld } from '../src/index.ts';
import type { DefinitionRef, DeltaOp, EntityId } from '../src/contracts.gen.ts';
import type { World } from '../src/runtime/decision.ts';
import { validate } from '../src/foundation/validate.ts';
import { engaged } from '../src/mechanics/combat/shared.ts';
import { key } from '../src/foundation/compose.ts';
import { targetOf, value } from '../src/mechanics/fact.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import { asStruck } from '../src/mechanics/combat/win.ts';
import { statusKey } from '../src/mechanics/status/shared.ts';
import { commands, ctx } from './harness.ts';
import { at, winCartridge } from './win_world.ts';

const c = commands('aaaaaaaa-2010-4010-8010', 'bbbbbbbb-2010-4010-8010');
const npc = (w: World, key: string) => w.entityIds[`${at}:npc/${key}`]!;
const ref = (kind: string, key: string) =>
  ({ cartridge_id: 'ranged_sampler', cartridge_version: '0.0.1', kind, key }) as DefinitionRef;
const uses = (w: World, skill: string) => value(w, w.character, ref('fact', `uses_${skill}`));
const hp = (w: World, id = npc(w, 'wolf')) => level(w, id, resourceRef(w, 'hp'));

/** In the field, the blade in hand when `armed`; `first` runs in the hall before it. */
function field(change?: Parameters<typeof winCartridge>[0], armed = true, first = (w: World) => w) {
  c.n = 0;
  let w = newWorld(winCartridge(change), ctx('2d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f'), [1, 2, 3, 4]);
  w = c.play(w, { type: 'choose_ancestry', ancestry: 'archer' });
  const item_id = w.entityIds[`${at}:item/bow`];
  if (armed) w = c.play(c.play(w, { type: 'take', item_id }), { type: 'wear', item_id });
  return c.play(first(w), { type: 'move', direction: 'south' });
}
const attack = (w: World, key = 'wolf') => c.play(w, { type: 'attack', target_id: npc(w, key) });
const say = (w: World, word: string) => c.play(w, { type: 'cast', word });
/** The wolf held for `duration` before the fight opens. */
const holding = (duration: number) =>
  attack(
    say(
      field((c) => (c.statuses[`${at}:status/held`].duration = duration)),
      'hold',
    ),
  );
const wait = (w: World, seconds: number) => c.elapsed(w, w.state.clock + seconds);
/** What the wolf's death left: each skill's uses, the experience, and the quest's fact. */
function left(w: World) {
  assert.equal(hp(w), 0, 'the wolf is dead');
  return {
    blade: uses(w, 'archery'),
    fists: uses(w, 'fists'),
    experience: gameView(w).levelling!.experience,
    told: value(w, w.character, ref('fact', 'wolf_dead')),
  };
}
const nothing = { blade: 0, fists: 0, experience: 0, told: true };
const paid = { ...nothing, experience: 10 };
const won = { ...paid, blade: 1 };
const held = (w: World) => engaged(w, npc(w, 'wolf'))!.row;

// Breaks: a win teaches nothing, teaches every skill or the wrong one; or it teaches at every stroke.
test('a win teaches the skill the last blow was struck with', () => {
  const round2 = wait(attack(field()), 150);
  assert.deepEqual([hp(round2), uses(round2, 'archery')], [2, 0]);
  assert.deepEqual(left(wait(round2, 150)), won);
  const bare = wait(attack(field(undefined, false)), 750); // fists strike for 1
  assert.deepEqual(left(bare), { ...paid, fists: 1 });
});

// Breaks: a kill the player did not strike (a spell's, an ally's, a poison's) trains the blade in hand.
test('a kill by a spell, an ally or a poison teaches no weapon; the first two pay', () => {
  const fight = attack(field());
  assert.deepEqual(left(say(fight, 'bolt')), paid);
  assert.deepEqual(left(wait(say(fight, 'venom'), 100)), { ...nothing, told: false });
  const guarded = field((c) => (c.world.combat.allies = [ref('npc', 'guard')]));
  assert.deepEqual(left(attack(guarded)), paid); // 2 from the blade, then 4 from the guard
});

// Breaks: a foe worth no experience teaches.
test('a foe worth no experience teaches nothing', () => {
  const unlisted = field((c) => c.world.levelling.kills.shift());
  assert.deepEqual(left(wait(attack(unlisted), 300)), nothing);
});

// Breaks: a foe that never could strike back teaches or pays, or its corpse or quest fact goes too; a hold refreshed
// before it ends counts as a chance.
test('a foe held through the whole fight teaches and pays nothing; its corpse and quest stay', () => {
  const end = wait(attack(say(field(), 'hold')), 300);
  assert.deepEqual(left(end), nothing);
  const lying = (w: World) => Object.keys(w.state.containers).length;
  assert.equal(lying(end), lying(wait(attack(field()), 300)), 'a corpse, as of a fair win');
  assert.deepEqual(left(wait(say(wait(holding(200), 150), 'hold'), 150)), nothing);
});

// Breaks: a foe held only at the end, or free for one round's end, counts as helpless; a list grown empty is written.
test('a foe that had one chance teaches and pays', () => {
  const tripped = say(wait(attack(field()), 150), 'hold');
  assert.deepEqual(left(wait(tripped, 150)), won);
  const longer = wait(say(attack(field()), 'hold'), 150); // a round ends with the foe held
  assert.deepEqual(left(wait(longer, 150)), won);
  const freed = wait(holding(100), 150);
  assert.ok(!('helpless_ids' in held(freed)));
  assert.deepEqual(left(wait(say(freed, 'hold'), 150)), won);
  assert.deepEqual(left(wait(holding(200), 300)), won); // freed after the last round's end, before the last blow
});

// Breaks: a status another body lost after the blow is taken for one the dead foe still had.
test("the foe is judged by its own statuses, not another body's", () => {
  const w = say(field(), 'hold');
  const wolf = npc(w, 'wolf');
  const mine = Object.entries(w.state.statuses!).find(([at]) => at.includes(wolf))!;
  const freed = { ...w, state: { ...w.state, statuses: {} } } as World;
  const ended = (body_id: EntityId) =>
    asStruck(freed, wolf, [
      {
        op: 'status.transition',
        body_id,
        status: ref('status', 'held'),
        expected: mine[1],
      } as DeltaOp,
    ]).state.statuses;
  assert.deepEqual(ended(npc(w, 'guard')), {});
  assert.deepEqual(ended(wolf), Object.fromEntries([mine]));
});

// Breaks: the opening stroke's kill is taken for a helpless foe's, or a held foe's for a fair one.
test('the opening stroke teaches, unless the foe was held', () => {
  const deadly = (c: any) => {
    const { attack } = c.items[`${at}:item/bow`].weapon;
    attack.damage_min = attack.damage_max = 6;
  };
  assert.deepEqual(left(attack(field(deadly))), won);
  assert.deepEqual(left(attack(say(field(deadly), 'hold'))), nothing);
});

// Breaks: a spell pays for a foe Attack would have refused, or not for one it would have admitted.
test('a spell outside a fight pays only for a foe that could have been fought', () => {
  assert.deepEqual(left(say(field(), 'bolt')), paid);
  assert.deepEqual(left(say(say(field(), 'hold'), 'bolt')), nothing);
  assert.deepEqual(left(say(attack(field(), 'guard'), 'bolt')), nothing); // busy with the guard
  const safe = field((c) => (c.rooms[`${at}:room/field`].sanctuary = true));
  assert.deepEqual(left(say(safe, 'bolt')), nothing);
});

// Breaks: a foe held after the fight opens, before its first turn, counts as one that could strike; or a fight a spell
// or a hostile foe opened forgets the hold.
test('a foe held before its first turn teaches and pays nothing, whoever opened the fight', () => {
  const hostile = (c: any) =>
    (c.npcs[`${at}:npc/wolf`].disposition = {
      hostile: { op: 'all', items: [] },
      engage: 'win.word',
    });
  const slow = attack(field((c) => delete c.world.combat.initiative)); // its first round is 150 later
  const fights = {
    'Attack, then hold': say(slow, 'hold'),
    'a spell that holds and hurts': say(field(), 'sting'),
    'a hostile foe, then hold': say(field(hostile), 'hold'),
    'hold, then a hostile foe': field(hostile, true, (w) => say(w, 'hold')),
  };
  for (const [name, fight] of Object.entries(fights))
    assert.deepEqual([name, left(wait(fight, 450))], [name, nothing]);
  assert.deepEqual(left(wait(field(hostile), 450)), won);
});

/** In the goblins' den, and the goblins there. */
function inDen(w: World) {
  const den = c.play(c.play(w, { type: 'move', direction: 'north' }), {
    type: 'move',
    direction: 'east',
  });
  const room = den.roomIds[`${at}:room/den`];
  const goblins = Object.keys(den.entities).filter(
    (id) => den.entities[id]?.kind === 'npc' && den.state.containers[id as EntityId] === room,
  ) as EntityId[];
  return { den, goblins: goblins.sort() };
}

// Breaks: the list keeps a held pack member that fled, in round 1 or later, so the round faults.
test('a held pack member that flees leaves the list', () => {
  for (const [below, rounds] of [
    [90, 1],
    [60, 3], // 5, 4, then 3 of 6 health
  ]) {
    const { den, goblins } = inDen(
      say(
        field((c) => {
          delete c.world.combat.initiative; // the player strikes first in odd rounds
          c.populations[`${at}:population/goblins`].pack.flight_below_percent = below;
          const { attack } = c.items[`${at}:item/bow`].weapon;
          attack.damage_min = attack.damage_max = 1;
        }),
        'hold',
      ),
    );
    const mine = Object.values(den.state.statuses!)[0]!;
    const statuses = Object.fromEntries(
      goblins.map((id) => [statusKey(id, ref('status', 'held')), mine]),
    );
    const numb = { ...den, state: { ...den.state, statuses } } as World;
    let end = c.play(numb, { type: 'attack', target_id: goblins[0]! });
    for (let n = 0; n < rounds!; n++) end = wait(end, 150);
    const { row } = engaged(end, goblins[1]!)!;
    assert.deepEqual([row.active_ids, row.helpless_ids], [[goblins[1]], [goblins[1]]]);
  }
});

// Breaks: two wins in one advance write the count from two groups (a fault), or one of them is lost.
test('two wins in one advance both count', () => {
  const { den, goblins } = inDen(field());
  const both = wait(c.play(den, { type: 'attack', target_id: goblins[0]! }), 750);
  assert.deepEqual([uses(both, 'archery'), gameView(both).levelling!.experience], [2, 10]);
});

// Breaks: a level in one skill adds to a blow struck with another, or to none.
test("a skill's level adds only to the blows struck with it", () => {
  const taught = (w: World) => {
    const at = key(targetOf(w, w.character, ref('fact', 'uses_archery')));
    return { ...w, state: { ...w.state, facts: { ...w.state.facts, [at]: 1 } } } as World;
  };
  assert.equal(hp(attack(taught(field()))), 3); // 2, and 1 for the level
  assert.equal(hp(attack(field())), 4);
  assert.equal(hp(attack(taught(field(undefined, false)))), 5); // fists: 1
});

// Breaks: the view loses the count or the next threshold, or shows one at the top level.
test('the view gives the uses and the next threshold, none at the top level', () => {
  const shown = (w: World) => {
    const view = gameView(w);
    assert.deepEqual(validate('GameView', view), []);
    return view.skills!.map((s) => [s.skill.key, s.level, s.uses, s.next]);
  };
  const first = wait(attack(field()), 300);
  assert.deepEqual(shown(first), [
    ['archery', 2, 1, 3],
    ['fists', 0, 0, 1],
  ]);
  const bare = wait(attack(field(undefined, false)), 750);
  assert.deepEqual(shown(bare)[1], ['fists', 1, 1, undefined]);
});

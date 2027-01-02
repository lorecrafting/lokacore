// "Moves" (mechanics.md): what a press lines up and what each round does with it. moves_world.ts has the numbers:
// an ordinary turn costs the wolf 6 and `blow` 3; the wolf costs the player 1; rounds come 150 apart.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView, newWorld } from '../src/index.ts';
import type { EntityId, StoryRunId } from '../src/contracts.gen.ts';
import type { World } from '../src/runtime/decision.ts';
import { validate } from '../src/foundation/validate.ts';
import { engaged } from '../src/mechanics/combat/shared.ts';
import { encountersValid } from '../src/mechanics/combat/saved.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import { cmd, commands, ctx, step, stepElapsed } from './harness.ts';
import { at, movesCartridge } from './moves_world.ts';

const c = commands('aaaaaaaa-2011-4010-8010', 'bbbbbbbb-2011-4010-8010');
const npc = (w: World, key: string) => w.entityIds[`${at}:npc/${key}`]!;
const mine = (w: World) => w.body!;
const hp = (w: World, id: EntityId) => level(w, id, resourceRef(w, 'hp'));
const arrows = (w: World) => level(w, mine(w), resourceRef(w, 'arrows'));
type Accepted = Extract<ReturnType<typeof step>['decision'], { kind: 'accepted' }>;
/** The health of the wolf and of the player. */
const health = (w: World) => [hp(w, npc(w, 'wolf')), hp(w, mine(w))];
const queue = (w: World) => gameView(w).combat!.queue;
const press = (w: World, ...moves: string[]) =>
  moves.reduce((v, action) => c.play(v, { type: 'perform', action }), w);
const wait = (w: World, seconds = 150) => c.elapsed(w, w.state.clock + seconds);
const refused = (w: World, payload: object) => {
  const { decision } = c.send(w, payload);
  return decision.kind === 'rejected' ? decision.error : decision.kind;
};

/** The player at the wolf, the blade in hand, no fight yet. */
function field(change?: Parameters<typeof movesCartridge>[0]) {
  c.n = 0;
  let w = newWorld(
    movesCartridge(change),
    ctx('2d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f'),
    [1, 2, 3, 4],
  );
  const item_id = w.entityIds[`${at}:item/bow`];
  w = c.play(w, { type: 'choose_ancestry', ancestry: 'archer' });
  w = c.play(c.play(w, { type: 'take', item_id }), { type: 'wear', item_id });
  return c.play(w, { type: 'move', direction: 'south' });
}
const fight = (change?: Parameters<typeof field>[0]) => {
  const w = field(change);
  return c.play(w, { type: 'attack', target_id: npc(w, 'wolf') });
};
/** One advance of `seconds`: its world, the keys it told, and its events' types. */
function told(w: World, seconds = 150) {
  const run_id = c.mint('bbbbbbbb-2011-4010-8010') as StoryRunId;
  const [from, until] = [w.state.clock, w.state.clock + seconds];
  const id = elapsedCommandId(run_id, w.context, from, until);
  const payload = { type: 'elapsed', actor_id: w.character, run_id, from, until };
  const r = stepElapsed(w, cmd({ id, world_context_id: w.context, payload }), c.n);
  assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
  const d = r.decision as Accepted;
  return {
    w: r.world,
    lines: d.narration!.map((t) => t.key as string),
    events: d.events.map((e) => e.payload.type),
    left: d.delta.ops.flatMap((o) => (o.op === 'encounter.advance' ? [o.queue] : [])),
  };
}
const turn = 'combat.player_hit';
const bite = 'combat.npc_hit';

// Breaks: lining up charges, starts the cooldown, tells a line or completes the action (a quest counts a move never
// used); the view loses the list or its order.
test('a press only waits in the list', () => {
  const w = press(fight(), 'guard');
  const { decision, world } = c.send(w, { type: 'perform', action: 'blow' });
  const d = decision as Accepted;
  const encounter_id = engaged(w, mine(w))!.id;
  const op = { op: 'encounter.queue', writer_group: 0, encounter_id, queue: ['guard', 'blow'] };
  assert.deepEqual(
    [d.outcome, d.delta.ops, d.events, d.narration],
    ['lined_up', [op], [], undefined],
  );
  assert.deepEqual([queue(world), arrows(world)], [['guard', 'blow'], 2]);
  assert.deepEqual(validate('GameView', gameView(world)), []);
});

// Breaks: the Book cannot tell a world with moves from one without, though its queue is set, or is told a wrong number.
test('the view tells how many moves may wait, in a world that has one', () => {
  const view = gameView(fight());
  assert.deepEqual(view.combat!.moves, { may_wait: 3 });
  assert.deepEqual(validate('GameView', view), []);
  const without = fight((c) => {
    for (const k of ['blow', 'guard', 'trip', 'reel', 'gamble'])
      delete c.scripted_actions[`${at}:action/${k}`];
  });
  assert.ok(!('moves' in gameView(without).combat!));
});

// Breaks: two keys used in one round; the blade's swings land beside the move's; a move without a strike swings; the
// keys go out of order, or the last one stays in the row.
test('each round uses the first move in place of the turn', () => {
  const first = told(press(fight(), 'blow', 'trip', 'guard'));
  assert.deepEqual(
    [health(first.w), queue(first.w)],
    [
      [57, 9],
      ['trip', 'guard'],
    ],
  );
  assert.deepEqual(first.lines, ['move.blow', turn, bite]);
  assert.deepEqual(first.events, ['action_completed', 'attack_result', 'attack_result']);
  const rest = wait(wait(first.w));
  assert.deepEqual(
    told(press(fight(), 'guard')).left,
    [undefined],
    'an empty list leaves no field',
  );
  assert.deepEqual([health(rest), queue(rest)], [[57, 9], undefined]);
  assert.deepEqual(health(wait(rest)), [51, 8]);
  const at_once = wait(press(fight(), 'blow', 'trip', 'guard'), 450);
  assert.deepEqual(
    [health(at_once), queue(at_once)],
    [[57, 9], undefined],
    'three rounds due at once',
  );
});

// Breaks: the steps run after the turns, so the foe that goes first strikes past the guard or takes its lost turn.
test('a move works before the first turn, the foe going first', () => {
  const even = wait(fight());
  assert.deepEqual(health(even), [54, 9]);
  assert.deepEqual(health(wait(press(even, 'guard'))), [54, 9]);
  const tripped = told(press(even, 'trip'));
  assert.deepEqual(health(tripped.w), [54, 9]);
  assert.deepEqual(tripped.lines, ['move.trip', 'trip.on', 'trip.skipped']);
  assert.deepEqual(health(wait(tripped.w)), [48, 8], 'over by the next round');
});

// Breaks: a dropped move pays or starts its cooldown, is not told, or takes the turn; a cooldown starts at the end of
// the advance instead of its round.
test('a move not ready when its round comes is dropped, told, and costs nothing', () => {
  const start = press(fight(), 'blow', 'blow', 'blow');
  const first = wait(start);
  const cooling = told(first);
  assert.deepEqual([health(cooling.w), arrows(cooling.w)], [[51, 8], 1]);
  assert.deepEqual(cooling.lines, ['move.blow.no', bite, turn]);
  assert.deepEqual(cooling.w.state.cooldowns, first.state.cooldowns);
  const ready = wait(cooling.w); // 300 after the first
  assert.deepEqual([health(ready), arrows(ready)], [[48, 7], 0]);
  const at_once = wait(start, 450);
  assert.deepEqual(
    [health(at_once), at_once.state.cooldowns],
    [health(ready), ready.state.cooldowns],
  );
  const poor = told(press(wait(ready, 300), 'blow')); // rested, no arrow left
  assert.deepEqual(
    [health(poor.w), poor.lines],
    [
      [30, 4],
      ['move.blow.no', bite, turn],
    ],
  );
});

// Breaks: a strike is paid for though the player may not attack; or a guard is refused then too.
test('a strike the player may not make is dropped; a guard is not', () => {
  const w = wait(press(fight(), 'reel', 'blow'));
  const dropped = told(w);
  assert.deepEqual([health(dropped.w), arrows(dropped.w)], [[60, 8], 2]);
  assert.ok(dropped.lines.includes('move.blow.no'));
  const guarded = wait(press(wait(press(fight(), 'reel')), 'guard'));
  assert.deepEqual(health(guarded), [60, 9]);
});

// Breaks: a failed check still strikes, or completes the action; its own steps do not run.
test('a failed check gives its steps and no blow', () => {
  const lost = told(press(fight(), 'gamble'));
  assert.deepEqual(health(lost.w), [60, 10]);
  assert.deepEqual(lost.events, ['check_failed', 'attack_result']);
  const even = (c: any) => (c.scripted_actions[`${at}:action/gamble`].check.difficulty = 1);
  const won = told(press(fight(even), 'gamble'));
  assert.deepEqual(health(won.w), [57, 9]);
  assert.ok(won.events.includes('action_completed'));
  // strength starts at 10, and an archer has 1 more
  const strong = (difficulty: number) => (c: any) =>
    (c.scripted_actions[`${at}:action/gamble`].check = {
      key: 'gamble',
      kind: 'attribute_threshold',
      attribute: {
        cartridge_id: 'ranged_sampler',
        cartridge_version: '0.0.1',
        kind: 'attribute',
        key: 'str',
      },
      difficulty,
    });
  const tried = [11, 12].map((n) => told(press(fight(strong(n)), 'gamble')).events[0]);
  assert.deepEqual(tried, ['check_passed', 'check_failed']);
});

// Breaks: a strike's chance or damage is lost, or goes past its bounds; its own words are not told, or are told for
// the foe's blow.
test("a strike changes the blow's chance and damage, and has its own words", () => {
  const blow = (strike: object) =>
    told(
      press(
        fight((c) => Object.assign(c.scripted_actions[`${at}:action/blow`].target.strike, strike)),
        'blow',
      ),
    );
  const narration = { hit: 'move.guard', miss: 'move.trip' };
  const wide = blow({ chance: -100, narration });
  assert.deepEqual(
    [health(wide.w), wide.lines],
    [
      [60, 9],
      ['move.blow', 'move.trip', bite],
    ],
  );
  const heavy = blow({ damage: 8, attacks: 2, narration });
  assert.deepEqual(
    [health(heavy.w), heavy.lines],
    [
      [40, 9],
      ['move.blow', 'move.guard', bite],
    ],
  );
  assert.deepEqual(health(blow({ damage: -9, attacks: 5 }).w), [60, 9]);
});

// Breaks: a move pressed outside a fight, at a target, beyond the queue's length or with its policy failing is taken;
// the view offers what the press refuses.
test('a press that cannot wait is refused, and shown so', () => {
  const blow = { type: 'perform', action: 'blow' };
  const offered = (w: World) => gameView(w).actions.find((a) => a.action_key === 'blow');
  const why = (w: World) => (offered(w) as { reason?: unknown }).reason;
  const calm = field();
  assert.deepEqual(
    [refused(calm, blow), offered(calm)],
    [{ code: 'unsupported_capability' }, undefined],
  );
  const w = fight();
  assert.equal(offered(w)!.available, true);
  for (const on of [{ target_id: npc(w, 'wolf') }, { item_id: npc(w, 'wolf') }])
    assert.deepEqual(refused(w, { ...blow, ...on }), { code: 'invalid_target' });
  const full = press(w, 'blow', 'guard', 'trip');
  const reason = { code: 'invalid_state', cause: 'queue_full' };
  assert.deepEqual([refused(full, blow), why(full)], [reason, reason]);
  assert.deepEqual(validate('GameView', gameView(full)), []);
  const one = press(
    fight((c) => (c.world.combat.queue = 1)),
    'blow',
  );
  assert.deepEqual([queue(one), refused(one, blow)], [['blow'], reason]);
  const barred = fight(
    (c) =>
      (c.scripted_actions[`${at}:action/blow`].policy = {
        op: 'not',
        item: { op: 'all', items: [] },
      }),
  );
  const code = 'invalid_state';
  const shown = { code, message: { key: 'move.blow.no' } };
  assert.deepEqual([refused(barred, blow), why(barred)], [{ code }, shown]);
});

// Breaks: the Book cannot tell a cooling move from a ready one; a cooling move is refused; one that is ready, was never
// used, or cannot be paid is told as cooling; or the full list's refusal carries the pair.
test('a cooling move is offered with its end and length', () => {
  const blow = (w: World) => {
    const a = gameView(w).actions.find((a) => a.action_key === 'blow')!;
    const { available, ends_at, duration } = a as typeof a & {
      ends_at?: number;
      duration?: number;
    };
    return [available, ends_at, duration];
  };
  const w = fight();
  const used = w.state.clock + 150; // its round, where its cooldown of 300 starts
  const first = wait(press(w, 'blow'));
  assert.deepEqual(
    [blow(w), blow(first)],
    [
      [true, undefined, undefined],
      [true, used + 300, 300],
    ],
  );
  assert.deepEqual(validate('GameView', gameView(first)), []);
  assert.deepEqual(queue(press(first, 'blow')), ['blow']);
  assert.deepEqual(blow(press(first, 'blow', 'guard', 'trip')), [false, undefined, undefined]);
  assert.deepEqual(blow(wait(first)), [true, used + 300, 300]);
  const spent = wait(press(wait(wait(first)), 'blow'), 450); // the last arrow goes; 300 pass
  assert.deepEqual([arrows(spent), blow(spent)], [0, [true, undefined, undefined]]);
});

// Breaks: Clear leaves a move, pays for one, or is offered with nothing lined up.
test('Clear empties the list', () => {
  const w = fight();
  const shown = (v: World) => gameView(v).actions.some((a) => a.action_key === 'clear_queue');
  const lined = press(w, 'blow', 'trip');
  const { decision, world } = c.send(lined, { type: 'clear_queue' });
  const d = decision as Accepted;
  assert.deepEqual([d.outcome, d.events, d.narration], ['queue_cleared', [], undefined]);
  assert.deepEqual(world.state.encounters, w.state.encounters);
  assert.deepEqual([shown(w), shown(lined), shown(world)], [false, true, false]);
  assert.deepEqual(refused(w, { type: 'clear_queue' }), { code: 'invalid_state' });
});

// Breaks: a move lined up against a foe that died, or was gone when the round came, is lost or runs on that foe; in a
// pack fight the player strikes as well.
test('a move goes to the next foe when its foe has died', () => {
  let w = field((c) => (c.populations[`${at}:population/goblins`].pack.flight_below_percent = 1));
  w = c.play(c.play(w, { type: 'move', direction: 'north' }), { type: 'move', direction: 'east' });
  const den = w.roomIds[`${at}:room/den`];
  const goblins = Object.keys(w.entities)
    .filter((id) => w.entities[id]?.kind === 'npc' && w.state.containers[id as EntityId] === den)
    .sort() as EntityId[];
  const opened = c.play(w, { type: 'attack', target_id: goblins[0]! });
  const trips = (v: World, goblin: EntityId) =>
    Object.keys(v.state.statuses ?? {}).some((k) => k.includes(goblin));
  const one = told(press(wait(opened), 'trip')); // round 1 kills the first
  assert.equal(hp(one.w, goblins[0]!), 0);
  assert.ok(trips(one.w, goblins[1]!));
  assert.ok(one.lines.includes('trip.skipped'));
  assert.equal(hp(one.w, goblins[1]!), hp(opened, goblins[1]!), 'the move took the turn');
  const gone = structuredClone(press(opened, 'trip'));
  (gone.state.containers as Record<string, string>)[goblins[0]!] = w.roomIds[`${at}:room/hall`]!;
  const other = wait(gone);
  assert.deepEqual([trips(other, goblins[0]!), trips(other, goblins[1]!)], [false, true]);
});

// Breaks: a long absence writes a move's status, its help or its end twice or from two groups (a fault);
// the help's fact_changed comes after the blows.
test('the same guard, three rounds running in one advance', () => {
  const taught = (c: any) => {
    c.scripted_actions[`${at}:action/guard`].tip = 'move.guard.no';
    const spoken = c.facts[`${at}:fact/spoken`];
    const value_type = { type: 'bool', default: false };
    c.facts[`${at}:fact/seen_tip_guard`] = { ...spoken, key: 'seen_tip_guard', value_type };
  };
  const { w, lines, events } = told(press(fight(taught), 'guard', 'guard', 'guard'), 450);
  assert.deepEqual(events.slice(0, 3), ['fact_changed', 'action_completed', 'attack_result']);
  assert.deepEqual(health(w), [60, 10]);
  assert.equal(lines.filter((k) => k === 'move.guard.no').length, 1);
});

// Breaks: a save with more moves than the cartridge allows, or with a key that is no move, is loaded.
test('a save keeps only moves the cartridge has, as many as it allows', () => {
  const w = press(fight(), 'blow');
  const saved = (queue: string[]) => {
    const copy = structuredClone(w);
    Object.values<any>(copy.state.encounters!)[0].queue = queue;
    return encountersValid(copy);
  };
  assert.deepEqual(
    [['guard', 'guard', 'blow'], ['guard', 'guard', 'blow', 'trip'], ['hold'], ['gone']].map((q) =>
      saved(q),
    ),
    [true, false, false, false],
  );
});

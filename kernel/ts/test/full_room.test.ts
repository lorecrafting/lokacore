// A page draws whatever the room and the pack hold (docs/system/protocol.md "Budgets"; loka-xe308).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView } from '../src/index.ts';
import {
  LIMITS,
  type AdvertisedAction,
  type DefinitionRef,
  type EntityId,
} from '../src/contracts.gen.ts';
import { giveRefused } from '../src/mechanics/containment/shared.ts';
import { boxes, putRefused } from '../src/mechanics/locks.ts';
import { refString, type Entity, type Steps, type World } from '../src/runtime/decision.ts';
import { lists } from '../src/view/action_lists.ts';
import { itemPairs, unmetered } from '../src/view/item_pairs.ts';
import { validate } from '../src/foundation/validate.ts';
import { act, green, id, talk } from './showcase_fixture.ts';

const nth = (n: number) => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}` as EntityId;
/** `w` with `count` copies of `entity` in `holder`, numbered from `from`. */
const planted = (w: World, entity: Entity, holder: EntityId, count: number, from = 0): World => {
  const ids = Array.from({ length: count }, (_, n) => nth(from + n));
  const rows = <T>(row: T) => Object.fromEntries(ids.map((i) => [i, row]));
  return {
    ...w,
    entities: { ...w.entities, ...rows(entity) },
    state: { ...w.state, containers: { ...w.state.containers, ...rows(holder) } },
  };
};
const start = green();
const here = start.state.containers[start.body]!;
const loaf = { ...start.entities[id(start, 'item', 'bread')]!, mass_grams: 0 } as Entity;
const sack = { ...loaf, container: true } as Entity;
/** A room with `corpses` open containers and a pack with `things` more. */
const full = (corpses: number, things: number) =>
  planted(planted(start, sack, here, corpses), loaf, start.body, things, corpses);
const offers = (w: World, item: EntityId, key: string): AdvertisedAction[] =>
  gameView(w)
    .inventory.find((i) => i.id === item)!
    .actions.filter((a) => a.action_key === key);

// Breaks: Put counts every held item against every entity again, so an evening's hunt draws no page.
test('thirty bodies and forty-eight things held: every Put is offered, and works', () => {
  const w = full(30, 48);
  const bodies = Array.from({ length: 30 }, (_, n) => nth(n));
  const view = gameView(w);
  assert.deepEqual(validate('GameView', view), []);
  for (let n = 30; n < 78; n++) {
    const put = view.inventory
      .find((i) => i.id === nth(n))!
      .actions.filter((a) => a.action_key === 'put');
    assert.deepEqual(
      put.map((a) => [a.available, a.target_ids]),
      bodies.map((b) => [true, [nth(n), b]]),
    );
  }
  const pressed = act(w, { type: 'put', item_id: nth(77), container_id: nth(29) });
  assert.equal(pressed.decision.kind, 'accepted');
});

// Breaks: one family's spent counter takes the page, or another family's offers, with it.
test('two hundred bodies and two hundred things held: a Put past the limit says why, and only Put', () => {
  const w = full(200, 200);
  const view = gameView(w);
  assert.equal(view.entities.length, gameView(start).entities.length + 200);
  assert.equal(offers(w, nth(200), 'put').length, 200);
  const last = view.inventory.find((i) => i.id === nth(399))!.actions;
  assert.deepEqual(
    last
      .filter((a) => a.action_key === 'put')
      .map((a) => [a.available, !a.available && a.reason, a.target_ids]),
    [[false, { code: 'budget_exceeded' }, undefined]],
  );
  const given = (a: AdvertisedAction) => a.action_key === 'give' && a.available;
  assert.ok(last.some(given));
  assert.equal(
    last.filter(given).length,
    view.inventory.find((i) => i.id === nth(200))!.actions.filter(given).length,
  );
});

// Breaks: a spent counter answers a question of the page falsely: a dark room, a talk, a price, an exit
// or a line goes missing without a word.
test('twenty thousand things in another room change nothing on the page', () => {
  const away = Object.keys(start.rooms).find((r) => r !== here) as EntityId;
  const holding = planted(start, sack, start.body, 1);
  for (const w of [holding, talk(holding, 'nell').world])
    assert.deepEqual(gameView(planted(w, loaf, away, 20000, 1)), gameView(w));
});

// A pack: 0 a sack for one thing inside 1, a sack; 2 a loaf held.
const nested = () => {
  const w = planted(planted(start, sack, start.body, 2), loaf, start.body, 1, 2);
  const at = { ...w.state.containers, [nth(0)]: nth(1) };
  return {
    ...w,
    state: { ...w.state, containers: at },
    capacities: { ...w.capacities, [nth(0)]: 1 },
  };
};
const kept = (w: World, item: EntityId): World => ({
  ...w,
  entities: { ...w.entities, [item]: { ...w.entities[item], give_allowed: false } as Entity },
});

// Breaks: a walk stopped by its limit answers as if it had looked at everything: a full box takes one
// more, a kept thing is given away, a pair is missing.
test('with any part of its count left, a walk says what a whole one says, or that the count is spent', () => {
  const w = nested();
  const [inner, , item] = [nth(0), nth(1), nth(2)];
  const sacks = planted(w, sack, start.body, 1, 5);
  const free = { ...w, entities: { [item]: w.entities[item] } } as World;
  const shown = { action_key: 'put', available: true } as AdvertisedAction;
  const pair = (command: string) => (n: Steps) =>
    itemPairs(
      w,
      w.character,
      w.body,
      unmetered(),
      n,
      n,
    )(item, command, shown).map((a) => a.target_ids ?? (!a.available && a.reason.code));
  const walks: [string, (n: Steps) => unknown, unknown, unknown][] = [
    [
      'put',
      (n) => putRefused(w, w.character, w.body, item, inner, n),
      undefined,
      'budget_exceeded',
    ],
    [
      'put, a sack in its own',
      (n) => putRefused(w, w.character, w.body, nth(1), inner, n),
      'containment_cycle',
      'budget_exceeded',
    ],
    [
      'put, in a loaf',
      (n) => putRefused(w, w.character, w.body, item, item, n),
      'invalid_target',
      'budget_exceeded',
    ],
    ['give', (n) => giveRefused(kept(w, inner), nth(1), n), 'invalid_state', 'budget_exceeded'],
    [
      'give, none kept in it',
      (n) => giveRefused(kept(w, inner), item, n),
      undefined,
      'budget_exceeded',
    ],
    ['give, nothing kept', (n) => giveRefused(free, item, n), undefined, 'budget_exceeded'],
    ['boxes', (n) => spread(boxes(w, w.character, w.body, n)), [inner, nth(1)], 'budget_exceeded'],
    [
      'boxes, one of them last of all',
      (n) => spread(boxes(sacks, w.character, w.body, n)),
      [inner, nth(1), nth(5)],
      'budget_exceeded',
    ],
    [
      'Put pairs',
      pair('put'),
      [
        [item, inner],
        [item, nth(1)],
      ],
      ['budget_exceeded'],
    ],
    [
      'Give pairs',
      pair('give'),
      ['nell', 'reeve'].map((who) => [item, id(w, 'npc', who)]),
      ['budget_exceeded'],
    ],
  ];
  for (const [name, walk, whole, spent] of walks) {
    const full = { n: 0 };
    assert.deepEqual(walk(full), whole, name);
    for (let left = 0; left <= full.n; left++)
      assert.deepEqual(walk({ n: LIMITS.query_steps - left }), left < full.n ? spent : whole, name);
  }
});
const spread = (found: ReturnType<typeof boxes>) =>
  typeof found === 'string' ? found : [...found.keys()];

// Breaks: Put or Give is offered on a thing on the ground, or on a body the player cannot move.
test('Put and Give are offered on what the hands hold and may move, nothing else', () => {
  const w = nested();
  const keys = (w: World, item: EntityId) =>
    lists(w, w.character)
      .of('inventory', item)
      .map((a): string => a.action_key)
      .filter((k) => k === 'put' || k === 'give');
  assert.ok(keys(w, nth(2)).includes('put'));
  const ground = planted(w, loaf, here, 1, 5);
  assert.deepEqual(keys(ground, nth(5)), []);
  const origin = { kind: 'death', owner_id: null };
  const fixed = {
    ...w,
    state: { ...w.state, created: { [nth(2)]: { origin } } },
  } as unknown as World;
  assert.ok(!keys(fixed, nth(2)).includes('put'));
});

// Breaks: a held sack is offered a Put into itself, or into the sack that lies in it.
test('a sack is never offered a Put into itself or into what it holds', () => {
  const w = { ...nested(), capacities: {} };
  const into = (item: EntityId) =>
    lists(w, w.character)
      .of('inventory', item)
      .flatMap((a) => (a.action_key === 'put' && a.target_ids ? [a.target_ids[1]] : []));
  assert.deepEqual(into(nth(2)), [nth(0), nth(1)]);
  assert.deepEqual(into(nth(1)), []);
});

// Breaks: in the dark Put is offered into a sack the player cannot see, and its press answers
// `not_present`; or the sack in the player's own hands is no longer offered (loka-3zxb5).
test('in the dark a Put is offered only into what the player can see', () => {
  const lit = planted(planted(start, sack, here, 1), sack, start.body, 1, 1);
  const w = planted(lit, loaf, start.body, 1, 2);
  const night = { ...w, rooms: { ...w.rooms, [here]: { ...w.rooms[here]!, dark: true } } } as World;
  const into = (w: World) => offers(w, nth(2), 'put').map((a) => a.target_ids?.[1]);
  assert.deepEqual(into(w), [nth(0), nth(1)]);
  assert.deepEqual(into(night), [nth(1)]);
  const put = (container_id: EntityId) =>
    act(night, { type: 'put', item_id: nth(2), container_id }).decision;
  assert.equal(put(nth(1)).kind, 'accepted');
  const refused = put(nth(0));
  assert.equal(refused.kind === 'rejected' && refused.error.code, 'not_present');
});

// Breaks: a Put reaches into a body that is another player's, or a ring of sacks hangs the press.
test("another's body takes no Put, and a sack in a ring is a fault", () => {
  const w = nested();
  const put = (w: World, box: EntityId) =>
    putRefused(w, w.character, w.body, nth(2), box, { n: 0 });
  const origin = { kind: 'death', owner_id: 'cccccccc-0000-4000-8000-000000000000' };
  const theirs = {
    ...w,
    state: { ...w.state, created: { [nth(1)]: { origin } } },
  } as unknown as World;
  assert.equal(put(theirs, nth(1)), 'not_present');
  const at = { ...w.state.containers, [nth(1)]: nth(0) };
  const ring = { ...w, state: { ...w.state, containers: at } };
  assert.equal(put(ring, nth(0)), 'containment_cycle');
  assert.equal(giveRefused(kept(ring, nth(0)), nth(2)), 'containment_cycle');
});

// Breaks: the thing an active quest with a deadline waits for is given away, and the quest is lost.
test('what an active quest with a deadline is bound to is not given', () => {
  const w = nested();
  const quest = {
    cartridge_id: 'c',
    cartridge_version: '1',
    kind: 'quest',
    key: 'letter',
  } as DefinitionRef;
  const bound = (state: string, deadline?: object) =>
    ({
      ...w,
      cartridge: { ...w.cartridge, quests: { [refString(quest)]: { deadline } } },
      state: { ...w.state, quests: { q: { quest, state, bindings: [{ entity_id: nth(2) }] } } },
    }) as unknown as World;
  assert.equal(giveRefused(bound('active', {}), nth(2)), 'invalid_state');
  assert.equal(giveRefused(bound('active'), nth(2)), undefined);
  assert.equal(giveRefused(bound('completed', {}), nth(2)), undefined);
});

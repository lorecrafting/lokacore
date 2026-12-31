// A page draws whatever the room and the pack hold (docs/system/protocol.md "Budgets"; loka-xe308).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView } from '../src/index.ts';
import type { AdvertisedAction, EntityId } from '../src/contracts.gen.ts';
import type { Entity, World } from '../src/runtime/decision.ts';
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

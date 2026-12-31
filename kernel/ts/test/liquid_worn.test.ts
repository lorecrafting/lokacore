import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameView } from '../src/index.ts';
import { resolved } from '../src/commands/actions.ts';
import { liquidActions } from '../src/view/liquid.ts';
import { id, liquidFresh } from './liquid_fixture.ts';
import { act } from './showcase_fixture.ts';

const fresh = liquidFresh();
const skin = fresh.entityIds[id('item', 'waterskin')];
const water = Object.values(fresh.cartridge.liquids!)[0];

// Breaks: a worn vessel loses its Drink (the worn list skips foodActions, loka-kgd.209).
test('a filled vessel in a slot still offers Drink', () => {
  const kind = {
    cartridge_id: fresh.cartridge.manifest.id,
    cartridge_version: fresh.cartridge.manifest.version,
    kind: 'liquid',
    key: water.key,
  };
  const worn = {
    ...fresh,
    state: {
      ...fresh.state,
      containers: { ...fresh.state.containers, [skin]: Object.values(fresh.slots)[0] },
      liquids: { ...fresh.state.liquids, [skin]: { kind, quantity: 4 } },
    },
  };
  const item = gameView(worn).equipment!.find((s) => s.item?.id === skin)!.item!;
  assert.ok(item.actions.some((a) => a.command === 'consume' && a.available));
});

const spare = fresh.entityIds[id('item', 'spare_waterskin')];
const EMPTY = { kind: null, quantity: 0 };
/** The Pours of the first of two skins held, with `at` and `row` (of the second) instead. */
const pours = (cost = { n: 0 }, at: object = {}, row: object = EMPTY) => {
  const containers = { ...fresh.state.containers, [skin]: fresh.body, [spare]: fresh.body, ...at };
  const liquids = { ...fresh.state.liquids, [skin]: EMPTY, [spare]: row };
  const w = { ...fresh, state: { ...fresh.state, containers, liquids } } as typeof fresh;
  return liquidActions(w, w.character, skin, resolved(w, w.character), { n: 0 }, cost);
};

// Breaks: a spent count throws the page away, or silently leaves out pairs that could be poured.
test('past the limit the vessel shows one refused Pour, never a part of its pairs', () => {
  const cost = { n: 0 };
  const all = pours(cost);
  assert.deepEqual(
    all.map((a) => a.target_ids),
    [[skin, spare]],
  );
  assert.deepEqual(pours({ n: 32768 - cost.n }), all);
  assert.deepEqual(
    pours({ n: 32769 - cost.n }).map((a) => [a.target_ids, !a.available && a.reason.code]),
    [[undefined, 'budget_exceeded']],
  );
});

// Breaks: a damaged vessel row, or two skins each inside the other, is drawn as a refused Pour, so
// the save opens on it and is never called damaged.
test('a vessel row no play writes, and a ring of vessels, stop the page', () => {
  assert.throws(() => pours({ n: 0 }, {}, { kind: null, quantity: -1 }), /precondition_failed/);
  assert.throws(() => pours({ n: 0 }, { [skin]: spare, [spare]: skin }), /containment_cycle/);
});

// Breaks: in the dark Fill is offered at a well the player cannot see, and its press answers `not_present`.
test('in the dark a skin is not offered a Fill at what the player cannot see', () => {
  const [well, { room }] = Object.entries(fresh.details).find(([, d]) => d.liquid_source)!;
  const containers = { ...fresh.state.containers, [fresh.body]: room, [skin]: fresh.body };
  const at = (dark: boolean) => {
    const rooms = { ...fresh.rooms, [room]: { ...fresh.rooms[room], dark } };
    return { ...fresh, rooms, state: { ...fresh.state, containers } } as typeof fresh;
  };
  const fills = (w: typeof fresh) =>
    JSON.stringify(gameView(w)).split('"action_key":"fill"').length - 1;
  assert.deepEqual([fills(at(false)), fills(at(true))], [1, 0]);
  const { decision } = act(at(true), { type: 'fill', source_id: well, vessel_id: skin });
  assert.equal(decision.kind === 'rejected' && decision.error.code, 'not_present');
});

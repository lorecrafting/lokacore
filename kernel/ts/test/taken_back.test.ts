// One card on the player's own body takes everything back and puts on what was worn
// (docs/system/mechanics.md Taking your things back; loka-dsq9y.3).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import {
  carry,
  showcase as release2,
} from '../../../mobile/authority/local-story/__tests__/fit-host.test.ts';
import { opened } from '../play/breaks.ts';
import { partsOf } from '../play/compiled.ts';
import { fragment } from './fragment.ts';
import { fatal } from './death_fixture.ts';
import { command } from './c5_bleed_fixture.ts';
import { validate } from '../src/foundation/validate.ts';
import { statusKey } from '../src/mechanics/status/shared.ts';
import { gameView } from '../src/view/view.ts';
import type { World } from '../src/runtime/decision.ts';
import type { EntityId } from '../src/contracts.gen.ts';

const showcase = fragment('protocol/fixtures/toolbox_showcase_hash.json');
const AT = showcase.prefix;
type Places = Record<string, string>;
const id = (w: World, item: string) => w.entityIds[`${AT}:item/${item}`]!;
const place = (w: World, at: Places): World => ({
  ...w,
  state: {
    ...w.state,
    containers: {
      ...w.state.containers,
      ...Object.fromEntries(
        Object.entries(at).map(([item, to]) => [
          id(w, item),
          to === 'held' ? w.body : to === 'room' ? w.state.containers[w.body]! : w.slots[to]!,
        ]),
      ),
    },
  },
});

/** The player dies with `at` on them and comes back to where the body lies. */
function back(at: Places, change: (c: any) => void = () => {}) {
  const genesis = showcase.genesis((c) => {
    delete c.world.death.wake_after; // the walk back is not the matter here
    c.statuses[`${AT}:status/held_fast`] = {
      ...c.statuses[`${AT}:status/off_balance`],
      key: 'held_fast',
      duration: 'permanent',
      blocks: ['remove'],
    };
    change(c);
  });
  // fatal() names the cellar sampler's rat as the killer; any NPC of the showcase stands in.
  (genesis.entityIds as Places)['cellar_sampler@0.0.8:npc/cellar_rat_1'] = Object.keys(
    genesis.entities,
  ).find((e) => genesis.entities[e]!.kind === 'npc')!;
  const room = genesis.state.containers[genesis.body]!;
  const { next, sequence } = fatal(place(genesis, at));
  const dead = (next as unknown as { world: World }).world;
  const w: World = {
    ...dead,
    state: { ...dead.state, containers: { ...dead.state.containers, [dead.body]: room } },
  };
  return { w, corpse: sequence.corpse_id };
}

const page = (w: World, corpse: string) => gameView(w).entities.find((e) => e.id === corpse)!;
const card = (w: World, corpse: string) =>
  page(w, corpse).actions.find((a) => a.command === 'recover_corpse');
const press = (w: World, corpse: string, n = 9) =>
  command(w, n, { type: 'recover_corpse', corpse_id: corpse }, n);
/** Where the named things are now, in words. */
const where = (w: World, corpse: string, ...items: string[]) =>
  items.map((i) => {
    const at = w.state.containers[id(w, i)];
    const slot = Object.keys(w.slots).find((s) => w.slots[s] === at);
    return slot ?? (at === w.body ? 'held' : at === corpse ? 'corpse' : 'elsewhere');
  });
const said = (r: ReturnType<typeof press>) =>
  (r.decision as { narration?: { key: string }[] }).narration!.map((l) => l.key);

// Breaks: a held spare is put on for the worn one; a thing goes to neither place; the view leaves
// the card or `own` out, or keeps the card on an emptied body; or a quest that waits for a thing is
// not told it came back.
test('everything comes back, and only what was worn goes on', () => {
  const { w, corpse } = back({ fold_hat: 'head', hat: 'held', cloak: 'cloak', apple: 'held' });
  const view = gameView(w);
  assert.deepEqual(validate('GameView', view), []);
  assert.equal(page(w, corpse).own, true);
  assert.equal(card(w, corpse)!.available, true);
  assert.equal(view.corpse_recovery, undefined);
  const r = press(w, corpse);
  assert.deepEqual(where(r.world, corpse, 'fold_hat', 'hat', 'cloak', 'apple'), [
    'head',
    'held',
    'cloak',
    'held',
  ]);
  assert.deepEqual(said(r), ['corpse.all_back']);
  const { events } = r.decision as unknown as { events: { payload: object }[] };
  const got = ['fold_hat', 'hat', 'cloak', 'apple'].map((i) => id(w, i)).sort();
  assert.deepEqual(
    events.map((e) => e.payload).sort((a: any, b: any) => (a.item_id < b.item_id ? -1 : 1)),
    got.map((item_id) => ({ type: 'item_acquired', item_id, holder_id: w.body })),
  );
  assert.equal(page(r.world, corpse).own, true);
  assert.equal(card(r.world, corpse), undefined);
});

// Breaks: what is worn now is pushed off for the old thing, or a curse comes back on.
test('a taken place and a curse leave the old thing in hand', () => {
  const { w, corpse } = back({ fold_hat: 'head', cloak: 'cloak', scarf: 'neck' });
  const cursed = id(w, 'scarf');
  const status = showcase.ref('status', 'held_fast');
  const now = place(w, { hat: 'head' });
  const r = press(
    {
      ...now,
      state: {
        ...now.state,
        statuses: {
          ...now.state.statuses,
          [statusKey(cursed, status)]: { active: true, generation: 1 } as never,
        },
      },
    },
    corpse,
  );
  assert.deepEqual(where(r.world, corpse, 'hat', 'fold_hat', 'scarf', 'cloak'), [
    'head',
    'held',
    'held',
    'cloak',
  ]);
  assert.deepEqual(said(r), ['corpse.all_back']);
});

const grams = (c: any, item: string, mass_grams: number) =>
  Object.assign(c.items[`${AT}:item/${item}`], { mass_grams });

// Breaks: the limit is ignored, held things go before worn ones, one thing that does not fit stops
// the rest, a thing left is in neither place, or nothing said of it.
test('what does not fit stays on the body, and the card stays', () => {
  const { w, corpse } = back({ cloak: 'cloak', axe: 'held', bread: 'held' }, (c) => {
    grams(c, 'cot', 4000);
    grams(c, 'axe', 501);
    grams(c, 'bread', 500);
  });
  const r = press(place(w, { cot: 'held' }), corpse); // 4000 carried, 5000 the most
  assert.deepEqual(where(r.world, corpse, 'cloak', 'axe', 'bread'), ['cloak', 'corpse', 'held']);
  assert.deepEqual(said(r), ['corpse.some_left']);
  // Full now: nothing fits, the card says why, and a press is refused with the same code.
  const full = card(r.world, corpse)!;
  assert.deepEqual(validate('GameView', gameView(r.world)), []);
  assert.ok(!full.available);
  assert.deepEqual(full.reason, { code: 'over_load' });
  assert.deepEqual(press(r.world, corpse, 10).decision, {
    kind: 'rejected',
    error: { code: 'over_load' },
  });
});

const str = (c: any, item: string, modifier: number) =>
  (c.items[`${AT}:item/${item}`].affects = [
    { attribute: showcase.ref('attribute', 'str'), modifier },
  ]);

// Breaks: the limit leaves out what the worn things give or take, or a thing passed over for its
// weight is not tried again once another put on has raised the limit; or a maximum the thing moves
// is not settled before it (resource@1).
test('the limit counts what has just been put on', () => {
  const strong = (modifier: number) =>
    back({ cloak: 'cloak', scarf: 'neck', oilskin: 'body' }, (c) => {
      for (const i of ['cloak', 'scarf', 'oilskin']) grams(c, i, i === 'scarf' ? 0 : 1000);
      str(c, 'scarf', modifier);
      c.world.derived.hp_max = structuredClone(c.world.derived.carry_grams);
      c.world.derived.hp_max.terms[0].per_point = 1;
      grams(c, 'cot', 4500);
    });
  const held = { cot: 'held' };
  const up = strong(2); // 5000 and 2000 more: 4500 + 2000 fits
  const r = press(place(up.w, held), up.corpse);
  assert.deepEqual(where(r.world, up.corpse, 'cloak', 'scarf', 'oilskin'), [
    'cloak',
    'neck',
    'body',
  ]);
  const first = (x: typeof r) =>
    (x.decision as unknown as { delta: { ops: { op: string }[] } }).delta.ops[0]!.op;
  assert.equal(first(r), 'resource.adjust');
  const down = strong(-1); // 4000 with it on, under what is carried: it stays in hand
  const s = press(place(down.w, held), down.corpse);
  assert.deepEqual(where(s.world, down.corpse, 'scarf'), ['held']);
  assert.equal(first(s), 'entity.transfer'); // in hand it moves nothing
});

// Breaks: the card shows, or a press works, on a body that is not the player's own, or things come
// back from afar.
test('no card on the body of another, and no reach from another room', () => {
  const { w, corpse } = back({ cloak: 'cloak' });
  const other = (owner_id: unknown): World => ({
    ...w,
    state: {
      ...w.state,
      created: {
        ...w.state.created,
        [corpse]: {
          ...w.state.created![corpse]!,
          origin: { ...w.state.created![corpse]!.origin, owner_id } as never,
        },
      },
    },
  });
  const theirs = other('00000000-0000-4000-8000-0000000000aa');
  assert.equal(page(theirs, corpse).own, undefined);
  assert.equal(card(theirs, corpse), undefined);
  assert.deepEqual(press(theirs, corpse).decision, {
    kind: 'rejected',
    error: { code: 'not_owned' },
  });
  const away: World = {
    ...w,
    state: {
      ...w.state,
      containers: {
        ...w.state.containers,
        [w.body]: Object.keys(w.rooms).find((r) => r !== w.state.containers[w.body]) as EntityId,
      },
    },
  };
  assert.equal(press(away, corpse).decision.kind, 'rejected');
});

// Breaks: the card says available where the press is refused by the action's own policy.
test('the card keeps the policy of the action', () => {
  const { w, corpse } = back({ cloak: 'cloak' }, (c) => {
    c.actions[`${AT}:action/recover_corpse`] = {
      ...{ key: 'recover_corpse', command: 'recover_corpse', name: 'death.woke' },
      ...{ accessibility: 'death.woke', priority: 0 },
      ...{ target: { kind: 'none' }, input: [] },
      policy: { op: 'has_item', item: showcase.ref('item', 'hat') },
    };
  });
  assert.equal(press(w, corpse).decision.kind, 'rejected');
  assert.equal(card(w, corpse)!.available, false);
  const held = place(w, { hat: 'held' });
  assert.equal(card(held, corpse)!.available, true);
});

const gz = (path: string) => gunzipSync(readFileSync(new URL(path, import.meta.url)));

// A real save of release 1, played by that release's own engine (commit fe2ec358a): they wore a cloak
// and a hat, held a scarf, died in the goblin pit and woke at the shrine.
// Breaks: a body made before `worn` was kept closes the save, loses a thing, or puts on a guess.
test('a body in an older save opens, and gives everything in hand', () => {
  const release1 = partsOf(
    gz('../../../cartridges/toolbox_showcase/releases/1/cartridge.json.gz').toString(),
  )!;
  const open = opened(
    carry(release1, release2, { kernel_api: '1.168' }),
    gz('died_in_release_1.db.gz'),
  );
  const w = open.game().world();
  open.close();
  const [corpse, { origin }] = Object.entries(w.state.created!).find(
    ([, e]) => e.origin.kind === 'death' && e.origin.victim_id === w.body,
  )!;
  assert.ok(!('worn' in origin));
  const containers = { ...w.state.containers, [w.body]: w.state.containers[corpse]! };
  const there = { ...w, state: { ...w.state, containers } };
  assert.equal(card(there, corpse)!.available, true);
  const r = press(there, corpse);
  assert.deepEqual(where(r.world, corpse, 'cloak', 'hat', 'scarf'), ['held', 'held', 'held']);
  assert.deepEqual(said(r), ['corpse.all_back']);
});

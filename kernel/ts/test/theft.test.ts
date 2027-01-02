// Toolbox rows 33 and 34 on the compiled theft sampler (mechanics.md "Theft, fence and witnessed
// offense"): the square's merchant (alertness 0, alone) holds a purse with a coin in it; the market's
// shopkeeper (alertness 0) holds and sells a clean ring beside the guard (alertness 3, hostile while
// wanted); the alley's fence buys stolen purses and rings (sell 3); the strongroom's vault (pennies 20)
// holds a ledger under an always-refusing get lock. The player starts with 10 pennies, stealth 0.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { validate } from '../src/foundation/validate.ts';
import { hp } from './combat_fixture.ts';
import { gameView, newWorld } from '../src/index.ts';
import type { Cartridge, World } from '../src/runtime/decision.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import { value } from '../src/mechanics/fact.ts';
import { statusKey } from '../src/mechanics/status/shared.ts';
import { check } from '../src/runtime/invariants.ts';
import { cartridgeOf, commands, ctx, reload } from './harness.ts';

const scratch = mkdtempSync(join(tmpdir(), 'loka-theft-sampler-'));
let artifact: Uint8Array;
try {
  const file = join(scratch, 'artifact.json');
  execFileSync('mix', ['loka.compile', 'cartridges/theft_sampler', file], {
    cwd: fileURLToPath(new URL('../../../', import.meta.url)),
    stdio: 'pipe',
  });
  artifact = readFileSync(file);
} finally {
  rmSync(scratch, { recursive: true });
}
const S = 'theft_sampler@0.0.1';
const ref = (kind: string, key: string) =>
  ({ cartridge_id: 'theft_sampler', cartridge_version: '0.0.1', kind, key }) as never;

const base = cartridgeOf(artifact);
function fresh(edit?: (c: any) => void) {
  const r = reload(base, edit);
  assert.ok(r.ok, JSON.stringify(r));
  stream.n = 0;
  return newWorld(r.cartridge as Cartridge, ctx('3d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e33'), [1]);
}

const stream = commands('eeeeeeee-3333-4033-8033');
const { send } = stream;
function play(w: World, payload: object) {
  const r = send(w, payload);
  assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
  return { w: r.world, d: r.decision as Extract<typeof r.decision, { kind: 'accepted' }> };
}
const refused = (w: World, payload: object) => {
  const r = send(w, payload);
  return r.decision.kind === 'accepted' ? 'accepted' : (r.decision as any).error.code;
};
const npc = (w: World, k: string) => w.entityIds[`${S}:npc/${k}`]!;
const item = (w: World, k: string) => w.entityIds[`${S}:item/${k}`]!;
const pennies = (w: World, who = w.body) => level(w, who, resourceRef(w, 'pennies'));
const stolen = (w: World, k: string) => value(w, w.character, ref('fact', 'stolen'), item(w, k));
const wanted = (w: World) => value(w, w.character, ref('fact', 'wanted'));
const go = (w: World, direction: string) => play(w, { type: 'move', direction }).w;
const take = (w: World, k: string) => ({ type: 'take', item_id: item(w, k) });
const lines = (d: { narration?: readonly { key: unknown }[] }) =>
  (d.narration ?? []).map((t) => t.key);
/** Each event's type, position and the fact or custom event it names. */
const kinds = (d: { events: readonly { position: number; payload: object }[] }) =>
  d.events.map(({ position, payload: p }: any) => [p.type, position, (p.fact ?? p.event)?.key]);
const alertness = (k: string, v: number) => (c: any) =>
  (c.npcs[`${S}:npc/${k}`].attributes = [{ attribute: ref('attribute', 'alertness'), value: v }]);

// Breaks: NPC holdings listed without world.theft (transcripts.test.ts pins Chapter 1), listed at
// depth (the coin inside the purse), or listed without take.
test("1. the square lists the merchant's purse, directly held, with take", () => {
  const w = fresh();
  const merchant = gameView(w).entities.find((e) => e.id === npc(w, 'merchant'))!;
  assert.deepEqual(
    merchant.contents?.map((c) => [c.id, c.actions.map((a) => [a.action_key, a.available])]),
    [[item(w, 'purse'), [['take', true]]]],
  );
});

// Breaks: noticing with <= (alertness 0 vs stealth 0 seen), the victim counted as its own
// bystander, the stolen mark not written, or the skill use not recorded.
test('2. lifting the purse from the lone merchant is unseen and marks it stolen', () => {
  const w0 = fresh();
  const { w, d } = play(w0, take(w0, 'purse'));
  assert.equal(w.state.containers[item(w, 'purse')], w.body);
  assert.equal(stolen(w, 'purse'), true);
  assert.equal(wanted(w), false);
  assert.deepEqual(kinds(d), [
    ['item_acquired', 1, undefined],
    ['fact_changed', 2, 'stolen'],
    ['fact_changed', 3, 'uses_stealth'],
  ]);
  assert.deepEqual(lines(d), ['theft.unseen']);
  assert.equal(d.delta.ops.filter((o) => o.op === 'fact.assign').length, 2);
});

// Breaks: the fence check skipped or compared loosely, either way: a stolen ring sold back to its
// clean shop, a clean ring sold to the fence, a clean ring refused by its shop, the fence
// refusing a stolen purse, or a fence's stock shut off from theft.
test('3. a stolen ring will not sell back to the shopkeeper; the fence buys the stolen purse', () => {
  let c = go(fresh(), 'west');
  const clean = { provider_id: npc(c, 'shopkeeper'), item_id: item(c, 'ring') };
  c = go(go(play(c, { type: 'buy', ...clean, quoted_price: 8 }).w, 'east'), 'east');
  const fenced = { type: 'sell', provider_id: npc(c, 'fence'), item_id: clean.item_id };
  assert.equal(refused(c, { ...fenced, quoted_price: 3 }), 'invalid_state'); // a fence takes no clean ring
  // Pass-1 GE3: the fence's shelf names that refusal; the honest shop's below does not.
  const row = (w: World, who: string) =>
    gameView(w)
      .entities.find((e) => e.id === npc(w, who))!
      .shop!.find((o) => o.item_id === item(w, 'ring'))!.sell;
  assert.deepEqual(validate('GameView', gameView(c)), []);
  assert.deepEqual(row(c, 'fence'), {
    available: false,
    price: 3,
    reason: 'invalid_state',
    message: { key: 'shop.not_stolen' },
  });
  c = play(go(go(c, 'west'), 'west'), { type: 'sell', ...clean, quoted_price: 5 }).w;
  assert.equal(pennies(c), 7); // 10 - 8 + 5: the clean ring sells back
  let w = fresh();
  w = play(w, take(w, 'purse')).w;
  w = go(w, 'west');
  w = play(w, take(w, 'ring')).w;
  const shopkeeper = npc(w, 'shopkeeper');
  const sell = { type: 'sell', provider_id: shopkeeper, item_id: item(w, 'ring'), quoted_price: 5 };
  assert.equal(refused(w, sell), 'invalid_state');
  const shelf = row(w, 'shopkeeper');
  assert.deepEqual(
    [shelf.available, shelf.reason, shelf.message],
    [false, 'invalid_state', undefined],
  );
  w = go(go(w, 'east'), 'east');
  const fence = npc(w, 'fence');
  w = play(w, { type: 'sell', provider_id: fence, item_id: item(w, 'purse'), quoted_price: 3 }).w;
  assert.equal(pennies(w), 13);
  assert.equal(w.state.containers[item(w, 'purse')], fence);
  assert.equal(stolen(w, 'purse'), true);
  // Ruling 2026-10-15: the fence is a living NPC holding an item, so the purse lifts back.
  w = play(w, take(w, 'purse')).w;
  assert.deepEqual([w.state.containers[item(w, 'purse')], stolen(w, 'purse')], [w.body, true]);
});

// Breaks: a sighted bystander (the guard) not counted, the notice on the victim instead of the
// thief, or the notice before the stolen mark and skill use.
test('4. lifting the ring beside the guard is seen: theft_seen on the thief, wanted', () => {
  let w = go(fresh(), 'west');
  const r = play(w, take(w, 'ring'));
  w = r.w;
  assert.deepEqual(kinds(r.d), [
    ['item_acquired', 1, undefined],
    ['fact_changed', 2, 'stolen'],
    ['fact_changed', 3, 'uses_stealth'],
    ['custom_event', 4, 'theft_seen'],
    ['fact_changed', 5, 'wanted'],
  ]);
  assert.equal((r.d.events[3]!.payload as any).subject_id, w.body);
  assert.deepEqual(lines(r.d), ['theft.seen']);
  assert.equal(wanted(w), true);
  // 5. Breaks: the guard not hostile on wanted.
  const back = play(go(w, 'east'), { type: 'move', direction: 'west' }).d;
  const open = back.delta.ops.find((o) => o.op === 'encounter.open') as any;
  assert.equal(open?.npc_id, npc(w, 'guard'));
  assert.ok(lines(back).includes('guard.collars'));
});

// Breaks: witnesses ignoring concealment (the shopkeeper sees a hidden thief), the victim's notice
// skipping the same sense filter (a blind or unpiercing guard notices), or an alert victim fooled.
test('6. a hidden thief is noticed only by a victim who sees through it, never by a bystander', () => {
  const on = (key: string, holder: (w: World) => string) => (w: World) => {
    const row = {
      [statusKey(holder(w) as never, ref('status', key))]: { generation: 1, active: true },
    };
    return { ...w, state: { ...w.state, statuses: { ...w.state.statuses, ...row } } } as World;
  };
  const hide = on('hidden', (w) => w.body);
  let w = hide(go(fresh(), 'west'));
  assert.deepEqual(lines(play(w, take(w, 'badge')).d), ['theft.seen']);
  w = hide(go(fresh(alertness('guard', 0)), 'west'));
  const r = play(w, take(w, 'badge'));
  assert.deepEqual([lines(r.d), wanted(r.w)], [['theft.unseen'], false]);
  const blindStatus = (c: any) => {
    const { concealment, pierced_by, ...h } = c.statuses[`${S}:status/hidden`];
    c.statuses[`${S}:status/blinded`] = { ...h, key: 'blinded', perception: { sight: 'blind' } };
  };
  w = on('blinded', (w) => npc(w, 'guard'))(hide(go(fresh(blindStatus), 'west')));
  assert.deepEqual(lines(play(w, take(w, 'badge')).d), ['theft.unseen']);
});

// Breaks: the NPC get lock not read (the vault's ledger taken or listed), or theft reaching past
// what an NPC directly holds (the coin inside the merchant's purse).
test('7. the vault refuses and hides its ledger; nested items stay out of reach', () => {
  let w = fresh();
  assert.equal(refused(w, take(w, 'coin')), 'not_present');
  w = go(w, 'south');
  assert.equal(gameView(w).entities.find((e) => e.id === npc(w, 'vault'))!.contents, undefined);
  assert.equal(refused(w, take(w, 'ledger')), 'permission_denied');
  assert.equal(w.state.containers[item(w, 'ledger')], npc(w, 'vault'));
  assert.deepEqual(
    [pennies(w, npc(w, 'vault')), value(w, w.character, ref('fact', 'savings'))],
    [20, 0],
  );
});

// Breaks: a get lock's line not told for what a person holds, or the thing listed without its refusal.
test('7b. a get lock with a line lists what the vault holds, and take tells the line', () => {
  const w = go(
    fresh((c) => (c.npcs[`${S}:npc/vault`].locks.get_reason = 'npc.vault.description')),
    'south',
  );
  const why = { code: 'permission_denied', message: { key: 'npc.vault.description' } };
  const { decision } = send(w, take(w, 'ledger'));
  assert.deepEqual(decision.kind === 'rejected' && decision.error, why);
  const view = gameView(w);
  assert.deepEqual(validate('GameView', view), []);
  const [held] = view.entities.find((e) => e.id === npc(w, 'vault'))!.contents!;
  assert.deepEqual(
    [held!.id, held!.actions.map((a) => [a.action_key, !a.available && a.reason])],
    [item(w, 'ledger'), [['take', why]]],
  );
});

// Break: the thing's own lock asked before its holder's, so the wrong one of two lines is told.
test("7c. where the holder's get lock and the thing's both refuse, the holder's line is told", () => {
  const edit = (c: any) => {
    const { locks } = c.npcs[`${S}:npc/vault`];
    locks.get_reason = 'npc.vault.description';
    c.items[`${S}:item/ledger`].locks = { get: locks.get, get_reason: 'item.ledger.description' };
  };
  const w = go(fresh(edit), 'south');
  const { decision } = send(w, take(w, 'ledger'));
  assert.deepEqual(decision.kind === 'rejected' && decision.error.message, {
    key: 'npc.vault.description',
  });
});

// loka-ysbt (PM ruling a): only an NPC with its own hp shows a condition band. Breaks: a band on
// the hp-less shopkeeper (this regen hp pool gives it NaN, which crashed the view), the guard's
// band missing, or the band read off the wrong row of the engine default table (world.bands
// removed; guard hp 0..10, hand-checked: 10 top, 9 the 90 cut, 5 the 50 cut, 1 the 10 cut).
test('8. the market guard (own hp) shows its hp band; the hp-less shopkeeper shows none', () => {
  const at = fresh((c) => {
    delete c.world.bands;
    c.npcs[`${S}:npc/guard`].hp = { minimum: 0, maximum: 10, start: 10, gain: 0 };
  });
  const w = go(at, 'west');
  const seen = (v: World, k: string) => gameView(v).entities.find((e) => e.id === npc(v, k))!;
  assert.equal('band' in seen(w, 'shopkeeper'), false);
  assert.deepEqual(validate('GameView', gameView(w)), []);
  assert.deepEqual(
    [10, 9, 5, 1].map((v) => seen(hp(w, npc(w, 'guard'), v), 'guard').band),
    ['perfect_health', 'slightly_scratched', 'many_nasty_wounds', 'almost_dead'],
  );
});

// loka-oc5i: without world.theft a seen NPC shows only what it wears (its direct holdings that
// declare a slot), its take unavailable. Breaks: worn gated on theft, the slot filter dropped or
// inverted (the purse listed), the depth-2 slotted coin listed (direct dropped), or contents
// shown without theft.
test('9. without theft the merchant shows its slotted badge as worn, nothing else, take refused', () => {
  const w = fresh((c) => {
    delete c.world.theft;
    c.items[`${S}:item/badge`].slot = 'neck';
    c.items[`${S}:item/badge`].location.npc.key = 'merchant';
    c.items[`${S}:item/coin`].slot = 'finger';
  });
  const v = gameView(w);
  const merchant = v.entities.find((e) => e.id === npc(w, 'merchant'))!;
  assert.deepEqual(
    [merchant.worn?.map((c) => [c.id, c.slot, c.container_id]), merchant.contents],
    [[[item(w, 'badge'), 'neck', npc(w, 'merchant')]], undefined],
  );
  // Take refuses an item in an NPC's custody without theft as not_present (PM ruling B).
  assert.deepEqual(
    merchant.worn![0].actions.map((a) => [
      a.action_key,
      a.available,
      !a.available && a.reason.code,
    ]),
    [['take', false, 'not_present']],
  );
  assert.deepEqual(validate('GameView', v), []);
  // The admission invariant reads worn: a view offering the worn take as available disagrees with
  // its refusal. Breaks: entityView (invariants_view.ts) not looking in `worn`.
  const payload = { actor_id: w.character, ...take(w, 'badge') };
  const command = { world_context_id: w.context, payload };
  const observation = { view: v, command, decision: send(w, payload).decision };
  assert.ok(check('gameview_agrees_with_admission', observation));
  const offer = (e: typeof merchant) => ({
    ...e,
    worn: e.worn?.map((c) => ({ ...c, actions: [{ ...c.actions[0]!, available: true }] })),
  });
  const drift = { ...v, entities: v.entities.map((e) => (e === merchant ? offer(e) : e)) };
  assert.equal(check('gameview_agrees_with_admission', { ...observation, view: drift }), false);
  // An empty worn list is absent, never []: the schema refuses it (minItems 1).
  const bare = v.entities.map((e) => (e === merchant ? { ...e, worn: [] } : e));
  assert.notDeepEqual(validate('GameView', { ...v, entities: bare }), []);
});

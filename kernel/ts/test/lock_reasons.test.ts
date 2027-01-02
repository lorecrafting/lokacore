// The author's line beside a lock or a barrier's policy (mechanics.md "Access locks", barrier@1), on the compiled
// access and barrier samplers: told by the refusal and by the GameView alike, and only by the lock that refuses.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import type { EntityId, EntityView } from '../src/contracts.gen.ts';
import { doors } from '../src/commands/target.ts';
import { validate } from '../src/foundation/validate.ts';
import { gameView, newWorld } from '../src/index.ts';
import type { World } from '../src/runtime/decision.ts';
import { check } from '../src/runtime/invariants.ts';
import { cartridgeOf, commands, ctx, reload } from './harness.ts';

const scratch = mkdtempSync(join(tmpdir(), 'loka-lock-reasons-'));
const compiled = (name: string) => {
  const file = join(scratch, `${name}.json`);
  execFileSync('mix', ['loka.compile', `cartridges/${name}`, file], {
    cwd: fileURLToPath(new URL('../../../', import.meta.url)),
    stdio: 'pipe',
  });
  return cartridgeOf(readFileSync(file));
};
let access: any, barriers: any;
try {
  access = compiled('access_sampler');
  barriers = compiled('barrier_sampler');
} finally {
  rmSync(scratch, { recursive: true });
}

const ref = (cartridge_id: string, kind: string, key: string) => ({
  cartridge_id,
  cartridge_version: '0.0.1',
  kind,
  key,
});
const FOUND = {
  key: 'found',
  version: 1,
  value_type: { type: 'bool', default: false },
  scopes: ['player'],
  meaning: 'found',
};
const NEVER = { op: 'not', item: { op: 'all', items: [] } };
const stream = commands('eeeeeeee-7777-4077-8077');
function fresh(base: object, edit?: (c: any) => void): World {
  const r = reload(base, edit);
  assert.ok(r.ok, JSON.stringify(r));
  stream.n = 0;
  return newWorld(r.cartridge, ctx('3d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e77'), [1, 2, 3, 4]);
}
const A = (kind: string, k: string) => `access_sampler@0.0.1:${kind}/${k}`;
const B = (kind: string, k: string) => `barrier_sampler@0.0.1:${kind}/${k}`;
const item = (w: World, k: string) => w.entityIds[A('item', k)] as EntityId;
const go = (direction: string) => ({ type: 'move', direction });
/** The refusal of `payload`, its view checked against the schema and against what step answered. */
function refusal(w: World, payload: object) {
  const view = gameView(w);
  assert.deepEqual(validate('GameView', view), []);
  const { decision } = stream.send(w, payload);
  const command = { payload: { actor_id: w.character, ...payload }, world_context_id: w.context };
  assert.ok(check('gameview_agrees_with_admission', { view, command, decision, resolves }));
  return decision.kind === 'rejected' ? decision.error : decision.kind;
}
const exit = (w: World, direction: string) =>
  gameView(w).exits.find((e) => e.direction === direction);
const exitReason = (w: World, direction: string) => {
  const e = exit(w, direction)!;
  return e.available ? 'available' : e.reason;
};
const offer = (
  of: { actions: EntityView['actions'] } | undefined,
  key: string,
  target?: string,
) => {
  const a = of?.actions.find(
    (a) => a.action_key === key && (!target || a.target_ids?.[1] === target),
  );
  return a && (a.available ? 'available' : a.reason);
};
const resolves = { open: 'open', close: 'close', take: 'take', put: 'put' };
const said = (code: string, key: string) => ({ code, message: { key } });
/** The sampler with the hut open to all, the player in it with the pebble: the chest alone refuses. */
const atChest = (edit: (c: any) => void = () => {}) => {
  const w = fresh(access, (c) => {
    delete c.rooms[A('room', 'hut')].locks;
    edit(c);
  });
  return stream.play(stream.play(w, { type: 'take', item_id: item(w, 'pebble') }), go('north'));
};
const inChest = (w: World, k: string) =>
  gameView(w)
    .entities.find((e) => e.id === item(w, 'chest'))!
    .contents!.find((e) => e.id === item(w, k));

// Breaks: the line not told by the move or by the exit's reason, or the two exits' lines exchanged.
test('a locked way tells its own line, in the refusal and on the exit', () => {
  const w = fresh(access);
  const east = said('permission_denied', 'room.lane.east.traverse_reason');
  const north = said('permission_denied', 'room.hut.enter_reason');
  assert.deepEqual([refusal(w, go('east')), exitReason(w, 'east')], [east, east]);
  assert.deepEqual([refusal(w, go('north')), exitReason(w, 'north')], [north, north]);
});

// Breaks: of two locks that refuse, the second's line told (the room's under the exit's, the chest's under the
// ring's), or the second's line standing in for a first that has none.
test('when two locks refuse, only the first speaks, and a first without a line says the plain words', () => {
  const plain = { code: 'permission_denied' };
  for (const reason of ['room.lane.description', undefined]) {
    const first = reason ? said('permission_denied', reason) : plain;
    let w = fresh(access, (c) => {
      c.rooms[A('room', 'lane')].exits.north.locks = {
        traverse: NEVER,
        ...(reason && { traverse_reason: reason }),
      };
    });
    assert.deepEqual([refusal(w, go('north')), exitReason(w, 'north')], [first, first]);
    w = atChest((c) => {
      c.items[A('item', 'ring')].locks = { get: NEVER, ...(reason && { get_reason: reason }) };
    });
    const take = { type: 'take', item_id: item(w, 'ring') };
    assert.deepEqual([refusal(w, take), offer(inChest(w, 'ring'), 'take')], [first, first]);
  }
});

// Breaks: take or put refuses without the chest's line, get's line told for put, the view dropping a refused put, or
// a put lock without a line listed.
test("a chest's get and put each tell their own line; a put without one is not listed", () => {
  let w = atChest();
  const get = said('permission_denied', 'item.chest.get_reason');
  const put = said('permission_denied', 'item.chest.put_reason');
  const [chest, pebble] = [item(w, 'chest'), item(w, 'pebble')];
  const into = { type: 'put', item_id: pebble, container_id: chest };
  const pebblePut = (w: World) =>
    offer(
      gameView(w).inventory.find((i) => i.id === pebble),
      'put',
      chest,
    );
  assert.deepEqual(refusal(w, { type: 'take', item_id: item(w, 'ring') }), get);
  assert.deepEqual(offer(inChest(w, 'ring'), 'take'), get);
  assert.deepEqual([refusal(w, into), pebblePut(w)], [put, put]);
  w = atChest((c) => delete c.items[A('item', 'chest')].locks.put_reason);
  assert.deepEqual([refusal(w, into), pebblePut(w)], [{ code: 'permission_denied' }, undefined]);
});

// Break: an exit the player has not found tells of itself through its lock's line, its door's, a knock or the words
// that name the door.
test('a hidden exit says nothing', () => {
  let w = fresh(access, (c) => {
    const { east } = c.rooms[A('room', 'lane')].exits;
    const fact = { ...ref('access_sampler', 'fact', 'found') };
    c.facts[A('fact', 'found')] = FOUND;
    east.hidden_until = { fact, equals: true };
  });
  assert.deepEqual(refusal(w, go('east')), { code: 'not_found' });
  assert.equal(exit(w, 'east'), undefined);
  w = fresh(barriers, (c) => {
    c.facts[B('fact', 'found')] = FOUND;
    const { east } = c.rooms[B('room', 'storeroom')].exits;
    east.hidden_until = { fact: ref('barrier_sampler', 'fact', 'found'), equals: true };
  });
  const at = (type: string) => ({ type, direction: 'east' });
  for (const payload of [go('east'), at('open'), at('knock')])
    assert.deepEqual(refusal(w, payload), { code: 'not_found' });
  assert.deepEqual([doors(w, w.character, 'iron door'), exit(w, 'east')], [[], undefined]);
});

// Breaks: Open refused without its line, the closed way silent or under another code, a door without a line listed
// with a dead Open, or the door of the line offered as if it opened.
test('a door that will not open says why, to Open and to the walk', () => {
  const w = fresh(barriers);
  const key = 'barrier.iron_door.opens_reason';
  const open = { type: 'open', direction: 'east' };
  const why = said('invalid_state', key);
  assert.deepEqual([refusal(w, open), offer(exit(w, 'east')!.door, 'open')], [why, why]);
  const shut = said('exit_closed', key);
  assert.deepEqual([refusal(w, go('east')), exitReason(w, 'east')], [shut, shut]);
  assert.deepEqual(refusal(w, { ...open, direction: 'north' }), { code: 'invalid_state' });
  assert.equal(offer(exit(w, 'north')!.door, 'open'), undefined);
  assert.deepEqual(exitReason(w, 'north'), { code: 'exit_closed' });
});

// Breaks: closes_when not read (a broken door is pushed shut), read for Open too, its line not told, or a door shut
// for good by a condition that holds.
test('closes_when keeps an open door open, with its line, and lets it close while it holds', () => {
  const at = (holds: boolean) =>
    fresh(barriers, (c) => {
      const door = c.barriers[B('barrier', 'wooden_door')];
      door.initial = 'open';
      door.closes_when.equals = !holds;
      delete door.opens_when;
    });
  const close = { type: 'close', direction: 'north' };
  const why = said('invalid_state', 'barrier.wooden_door.closes_reason');
  let w = at(false);
  assert.deepEqual([refusal(w, close), offer(exit(w, 'north')!.door, 'close')], [why, why]);
  assert.equal(exitReason(w, 'north'), 'available');
  w = at(true);
  assert.equal(offer(exit(w, 'north')!.door, 'close'), 'available');
  w = stream.play(w, close);
  assert.equal(offer(exit(w, 'north')!.door, 'open'), 'available');
});

// Breaks: a chest's lid that will not open silent in the view, or a lid without a line listed with a dead Open.
test('a lid that will not open says why on its chest', () => {
  const key = 'barrier.iron_door.opens_reason';
  for (const line of [key, undefined]) {
    const w = fresh(barriers, (c) => {
      if (line) c.barriers[B('barrier', 'chest_lid')].opens_reason = line;
    });
    const chest = w.entityIds[B('item', 'chest')];
    const view = gameView(w).entities.find((e) => e.id === chest);
    const why = line && said('invalid_state', line);
    assert.deepEqual(
      refusal(w, { type: 'open', target_id: chest }),
      why ?? { code: 'invalid_state' },
    );
    assert.deepEqual(offer(view, 'open'), why);
  }
});

// Breaks: the invariant passes a door verb the view refuses and step accepts, or one it offers and step refuses.
test('the view and step disagreeing on a door verb fails the invariant', () => {
  const agrees = (initial: string, decision: object) => {
    const w = fresh(barriers, (c) => (c.barriers[B('barrier', 'iron_door')].initial = initial));
    const type = initial === 'open' ? 'close' : 'open';
    const payload = { type, direction: 'east', actor_id: w.character };
    const command = { payload, world_context_id: w.context };
    return check('gameview_agrees_with_admission', {
      view: gameView(w),
      command,
      decision,
      resolves,
    });
  };
  const refused = { kind: 'rejected', error: { code: 'invalid_state' } };
  assert.deepEqual(
    [agrees('closed', { kind: 'accepted' }), agrees('open', refused)],
    [false, false],
  );
  assert.deepEqual([agrees('closed', refused), agrees('open', { kind: 'accepted' })], [true, true]);
});

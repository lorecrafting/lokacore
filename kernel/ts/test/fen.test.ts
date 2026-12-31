// mutate-covers: src/mechanics/population/open.ts
// mutate-covers: src/runtime/proposal.ts

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { newWorld, step, stepElapsed } from '../src/index.ts';
import type { DefinitionRef, DeltaOp, PopulationSlot } from '../src/contracts.gen.ts';
import type { Cartridge, World } from '../src/runtime/decision.ts';
import { open } from '../src/mechanics/population/open.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import { cartridgeOf, reload } from './harness.ts';

const scratch = mkdtempSync(join(tmpdir(), 'loka-fen-sampler-'));
let artifact: Uint8Array;
try {
  const file = join(scratch, 'artifact.json');
  execFileSync('mix', ['loka.compile', 'cartridges/fen_sampler', file], {
    cwd: fileURLToPath(new URL('../../../', import.meta.url)),
    stdio: 'pipe',
  });
  artifact = readFileSync(file);
} finally {
  rmSync(scratch, { recursive: true });
}

const base = cartridgeOf(artifact);
function world(edit?: (c: any) => void, context = '3d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f') {
  const r = reload(base, edit);
  assert.ok(r.ok, JSON.stringify(r));
  return newWorld(r.cartridge as Cartridge, context as never, [1, 2, 3, 4]);
}
let n = 0;
// Advances `hour` units (one hour by default) at a time to `until`, keeping each accepted delta.
function elapsed(w: World, until: number, receipts: DeltaOp[][] = [], hour = 100): World {
  while (w.state.clock < until) {
    const run_id = `aaaaaaaa-0000-4000-8000-${String(++n).padStart(12, '0')}` as never;
    const from = w.state.clock;
    const to = Math.min(until, from - (from % hour) + hour);
    const r = stepElapsed(
      w,
      {
        id: elapsedCommandId(run_id, w.context, from, to) as never,
        world_context_id: w.context,
        payload: { type: 'elapsed', actor_id: w.character, run_id, from, until: to },
      },
      n,
    );
    assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
    if (r.decision.kind === 'accepted') receipts.push([...r.decision.delta.ops]);
    w = r.world;
  }
  return w;
}
const DEER = 'fen_sampler@0.0.1:population/deer';
const HOUNDS = 'fen_sampler@0.0.1:population/hounds';
const FEN = 'fen_sampler@0.0.1:room/fen';
function act(w: World, payload: object): World {
  const id = `bbbbbbbb-0000-4000-8000-${String(++n).padStart(12, '0')}` as never;
  const r = step(
    w,
    { id, world_context_id: w.context, payload: { actor_id: w.character, ...payload } } as never,
    n,
  );
  assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
  return r.world;
}
const slot = (w: World, plan: string, n: number) =>
  Object.entries(w.state.population_slots!).find(([k]) => {
    const s = JSON.parse(k);
    return (
      s.slot === n &&
      `${s.plan.cartridge_id}@${s.plan.cartridge_version}:population/${s.plan.key}` === plan
    );
  })![1];
// Walks to the plan slot's member and slays it (hp 1, the player's attack always hits).
function slay(w: World, plan: string, n: number): World {
  const id = slot(w, plan, n).member_id!;
  const here = w.state.containers[w.body] === w.roomIds[FEN];
  const there = w.state.containers[id] === w.roomIds[FEN];
  if (here !== there) w = act(w, { type: 'move', direction: here ? 'north' : 'south' });
  w = act(w, { type: 'attack', target_id: id });
  while (slot(w, plan, n).replacement_due === null) w = elapsed(w, w.state.clock + 10, [], 10);
  return w;
}
const alive = (w: World, plan: string, n: number) => slot(w, plan, n).replacement_due === null;

const born = (w: World, plan: string, n: number) => slot(w, plan, n).member_id;

// Breaks: population_count compares with > (one live hound would not hold births), counts a dead
// member (a slain hound would still hold them), or the deer plan ignores birth_when.
test('deer above the floor stay dead while a hound lives and refill once it is slain', () => {
  let w = slay(slay(world(), DEER, 2), DEER, 3);
  w = elapsed(w, 1000);
  assert.ok(!alive(w, DEER, 2) && !alive(w, DEER, 3), 'held past replacement_delay');
  w = slay(w, HOUNDS, 1);
  const at = w.state.clock;
  w = elapsed(w, at - (at % 100) + 100);
  assert.ok(alive(w, DEER, 2) && alive(w, DEER, 3), 'born at the next occurrence');
});

// Breaks: the floor slot waits replacement_delay, or birth_when also holds floor slots.
test('a floor deer slain while the hound lives is reborn at the next wander boundary', () => {
  let w = slay(world(), DEER, 1);
  const dead = born(w, DEER, 1);
  assert.equal(slot(w, DEER, 1).replacement_due, w.state.clock);
  const at = w.state.clock;
  w = elapsed(w, at - (at % 100) + 100);
  assert.ok(alive(w, DEER, 1) && born(w, DEER, 1) !== dead);
  assert.ok(alive(w, HOUNDS, 1));
});

// Breaks: wanders ignores wander_when.
test('a false wander_when keeps every deer where it was born', () => {
  const never = {
    op: 'population_count',
    plan: {
      cartridge_id: 'fen_sampler',
      cartridge_version: '0.0.1',
      kind: 'population',
      key: 'deer',
    },
    at_least: 3,
  };
  const where = (w: World) => [1, 2, 3].map((i) => w.state.containers[born(w, DEER, i)!]);
  const free = elapsed(world(), 150);
  const held = elapsed(
    world((c) => {
      c.populations[DEER].wander_when = { op: 'not', item: never };
    }),
    150,
  );
  assert.ok(
    where(free).some((r) => r !== free.roomIds[FEN]),
    'a free deer wanders',
  );
  assert.deepEqual(
    where(held),
    [1, 2, 3].map(() => held.roomIds[FEN]),
  );
});

// Breaks: a plan gate reads the elapsed command's end clock, not the occurrence's due time (the
// stepped run above steps one hour at a time and cannot see it).
test('one long elapsed command reads wander_when at each occurrence time', () => {
  const hollow = (w: World) => [1, 2, 3].map((i) => w.state.containers[born(w, DEER, i)!]);
  const at3 = world((c) => {
    c.populations[DEER].wander_when = { op: 'time_window', from: 3, to: 4 };
  });
  for (const w of [elapsed(at3, 1000), elapsed(at3, 1000, [], 1000)])
    assert.deepEqual(
      hollow(w),
      [1, 2, 3].map(() => w.roomIds['fen_sampler@0.0.1:room/hollow']),
    );
});

// Breaks: births ignore birth_when, or read it at the elapsed command's end clock, not the
// occurrence's due time (the stepped run is the control; the two long runs see the difference).
test('one long elapsed command reads birth_when at each occurrence time', () => {
  const at5 = slay(
    world((c) => {
      c.populations[DEER].birth_when = { op: 'time_window', from: 5, to: 6 };
    }),
    DEER,
    2,
  );
  assert.ok(!alive(elapsed(at5, 499), DEER, 2), 'held before hour 5');
  for (const w of [
    elapsed(at5, 600),
    elapsed(at5, 600, [], 600),
    elapsed(elapsed(at5, 499), 600, [], 600),
  ])
    assert.ok(alive(w, DEER, 2));
});

// Breaks (loka-kgd.229): the plan's births, or a rule's population.spawn, at once or `after`, write the slot a death of
// the same instant wrote (conflicting_write, and time never moves again), or that slot is not born at the next
// occurrence. A deer struck at 50 falls in the round due at 200, with the plan's own occurrence; job ids, by world
// context, order the two.
test('a floor deer slain at the very instant its plan is due is reborn at the next one', () => {
  const spawns = (more: object) => (c: any) => {
    const plan = { cartridge_id: 'fen_sampler', cartridge_version: '0.0.1', kind: 'population' };
    (c.reactions ??= {})['fen_sampler@0.0.1:reaction/spawn'] = {
      key: 'spawn',
      on: { event: 'clock_hour' },
      steps: [{ op: 'population.spawn', plan: { ...plan, key: 'deer' } }],
      ...more,
    };
  };
  const at2 = { when: { op: 'time_window', from: 2, to: 3 } };
  const seen = new Set<string>();
  for (const k of '0123456789')
    for (const edit of [undefined, spawns(at2), spawns({ after: 100 })]) {
      let w = elapsed(world(edit, `${k.repeat(8)}-0000-4000-8000-000000000001`), 50);
      const prey = born(w, DEER, 1);
      w = elapsed(act(w, { type: 'attack', target_id: prey }), 150, [], 50);
      const due = Object.entries(w.state.jobs!)
        .filter(([, j]) => j.status === 'pending' && j.due_time === 200 && j.job.key === 'deer')
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([, j]) => j.job.kind);
      seen.add(due.join());
      const slain = elapsed(w, 200);
      assert.deepEqual([born(slain, DEER, 1), alive(slain, DEER, 1)], [prey, false]);
      for (const later of [elapsed(slain, 300), elapsed(w, 300, [], 300)]) {
        assert.ok(alive(later, DEER, 1), `context ${k}`);
        assert.notEqual(born(later, DEER, 1), prey);
      }
    }
  assert.deepEqual(
    [...seen].sort(),
    ['npc,population', 'population,npc'],
    'round first, plan first',
  );
});

// Breaks: a slot the root command wrote (before `from`), or one of this instant (at `cut`), is open to a birth; or one
// that a strictly earlier due job wrote is not, so one long wait differs from the same wait in steps; or another plan's
// slot of the same number closes this one.
test('a birth passes over what the command or this instant wrote, not what an earlier one did', () => {
  const planOf = (k: string) =>
    Object.values(world().state.jobs!).find(({ job }) => job.key === k)!.job;
  const plan = planOf('deer');
  const row: PopulationSlot = { generation: 0, member_id: null, replacement_due: null };
  const slots = [1, 2, 3].map((slot) => ({ slot, row }));
  const wrote = (plan: DefinitionRef, slot: number): DeltaOp => ({
    op: 'population.slot',
    writer_group: 0,
    plan,
    slot,
    expected: row,
    value: row,
  });
  const ops = [...slots.map((s) => wrote(plan, s.slot)), wrote(planOf('hounds'), 2)];
  const free = open(slots, plan, 3, 0, { ops, from: 1, cut: 2 });
  assert.deepEqual(
    free.map((s) => s.slot),
    [2],
  );
});

// The day forecast (kernel/ts/play/day.ts) against days played by the engine's own commands: waits in the schedule sampler,
// which has no clock of its own, and elapsed time delivered as the host does, stopping at each job, in the showcase.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { forecast, type Change } from '../play/day.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import { gameView, newWorld, step, stepElapsed } from '../src/index.ts';
import type { Cartridge, World } from '../src/runtime/decision.ts';
import { cmd, ctx, reload } from './harness.ts';
import { fresh, HOUR, ref } from './showcase_fixture.ts';

const scratch = mkdtempSync(join(tmpdir(), 'loka-day-'));
let source: object;
try {
  const file = join(scratch, 'artifact.json');
  execFileSync('mix', ['loka.compile', 'cartridges/schedule_sampler', file], {
    cwd: fileURLToPath(new URL('../../../', import.meta.url)),
    stdio: 'pipe',
  });
  source = JSON.parse(readFileSync(file, 'utf8')).cartridge;
} finally {
  rmSync(scratch, { recursive: true });
}
const C = 'schedule_sampler@0.0.1';
const start = () => {
  const r = reload(source);
  assert.ok(r.ok);
  return newWorld(r.cartridge as Cartridge, ctx('0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f'), [1]);
};
let n = 0;
function play(w: World, payload: object): World {
  const id = `eeeeeeee-1010-4010-8010-${String(++n).padStart(12, '0')}`;
  const command = {
    id,
    world_context_id: w.context,
    payload: { actor_id: w.character, ...payload },
  };
  const r = step(w, cmd(command), n);
  assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
  return r.world;
}
/** Each hour of the forecast as `<hour> <kind> <text>[ <room>]`, the sky left out. */
const told = (w: World) =>
  forecast(w).hours.flatMap(({ hour, changes }) =>
    changes.flatMap((c: Change) =>
      c.kind === 'sky'
        ? []
        : [[hour, c.kind, c.text, 'room' in c && c.room].filter(Boolean).join(' ')],
    ),
  );

// Breaks: a forecast that disagrees with the day played: an hour late, a case of the schedule or her words left out, a place
// she does not go to; or one that ends the day at midnight.
test('Maud’s day is told as it is then played', () => {
  const quiet = start(); // 07:00, the player beside her
  assert.deepEqual(told(quiet), [
    `8 goes npc.maud.short ${C}:room/garden`,
    '12 comes npc.maud.short',
  ]);
  const lost = play(play(quiet, { type: 'move', direction: 'north' }), { type: 'move', direction: 'south' }); // prettier-ignore
  assert.deepEqual(told(lost), [
    `8 goes npc.maud.short ${C}:room/green`,
    '8 told npc.maud.goal_green',
    '12 comes npc.maud.short',
  ]);
  const maud = (w: World) => w.state.containers[w.entityIds[`${C}:npc/maud`]!];
  const [at8, at12] = [8, 12].map((h) => play(lost, { type: 'wait', until: h * HOUR }));
  assert.equal(maud(at8!), lost.roomIds[`${C}:room/green`]);
  assert.equal(maud(at12!), lost.state.containers[lost.body]);
  const evening = play(quiet, { type: 'wait', until: 22 * HOUR });
  assert.equal(told(evening)[0], `8 goes npc.maud.short ${C}:room/garden`, 'tomorrow’s');
});

const inRoom = (key: string) => {
  const w = fresh('0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f');
  const containers = { ...w.state.containers, [w.body]: w.roomIds[ref('room', key)]! };
  return { ...w, state: { ...w.state, containers } } as World;
};
/** `w` an hour on, as the host delivers it: up to each job as it falls due. */
function delivered(w: World, until: number) {
  while (w.state.clock < until) {
    const from = w.state.clock;
    const due = Object.values(w.state.jobs ?? {}).flatMap((j) =>
      j.status === 'pending' ? [j.due_time] : [],
    );
    const to = Math.min(until, ...due.filter((t) => t > from));
    const run_id = '11111111-2222-4333-8444-555555555555';
    const payload = { type: 'elapsed', actor_id: w.character, run_id, from, until: to };
    const id = elapsedCommandId(run_id, w.context, from, to);
    const r = stepElapsed(w, cmd({ id, world_context_id: w.context, payload }), ++n);
    assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
    w = r.world;
  }
  return w;
}

// Breaks: someone who comes or goes missed, counted twice or told at another hour than the host brings them; one of a spawn
// without the person it is copied from; the game itself moved on.
test('who comes and goes in the showcase is who the host brings', () => {
  for (const key of ['village_green', 'warden_gate', 'holding_croft']) {
    const w = inRoom(key);
    const before = JSON.stringify(w.state);
    const day = forecast(w);
    assert.equal(JSON.stringify(w.state), before, 'the playtest moved');
    let [now, was] = [w, gameView(w).entities.map((e) => e.name as string)];
    for (let h = 1; h <= 24; h++) {
      now = delivered(now, (Math.floor(w.state.clock / HOUR) + h) * HOUR);
      const is = gameView(now).entities.map((e) => e.name as string);
      const told = day.hours.find((x) => x.minutes === h * 60)?.changes ?? [];
      for (const name of new Set([...was, ...is])) {
        const count = (kind: string) =>
          told.reduce(
            (sum, c) => sum + (c.kind === kind && 'count' in c && c.text === name ? c.count : 0),
            0,
          );
        const by = is.filter((x) => x === name).length - was.filter((x) => x === name).length;
        assert.equal(count('comes') - count('goes'), by, `${key} +${h}: ${name}`);
      }
      was = is;
    }
  }
  const hens = forecast(inRoom('holding_croft'))
    .hours.flatMap((h) => h.changes)
    .find((c) => c.kind === 'comes');
  assert.equal(hens && 'ref' in hens && hens.ref, ref('npc', 'hen'));
});

// Breaks: the room's words changing in the day and the forecast silent, or saying them each hour they stand.
test('it says when the room reads otherwise', () => {
  const reads = forecast(inRoom('sea_cave')).hours.flatMap((h) =>
    h.changes.flatMap((c) => (c.kind === 'reads' ? [`${h.hour} ${c.text}`] : [])),
  );
  assert.deepEqual(reads, [
    '12 room.sea_cave.description',
    '18 room.sea_cave.high_tide',
    '0 room.sea_cave.description',
    '6 room.sea_cave.high_tide',
  ]);
});

// Breaks: a forecast that goes on past where it can know: a fight begun, the player taken elsewhere, or a wait refused.
test('it stops where the day is no longer a wait', () => {
  const w = start();
  const day = (over: object) => forecast({ ...w, cartridge: { ...w.cartridge, ...over } } as World);
  assert.equal(day({}).ends, undefined);
  const lock = { ...w.cartridge.lock, capabilities: { ...w.cartridge.lock.capabilities } };
  delete (lock.capabilities as Record<string, number>).schedule;
  assert.deepEqual(day({ lock }), { hours: [], ends: { hour: 8, why: 'refused' } });
  const pit = inRoom('goblin_pit');
  const goblin = gameView(pit).entities.find((e) => (e.name as string) === 'npc.goblin.short')!;
  const fight = play(pit, { type: 'attack', target_id: goblin.id });
  assert.deepEqual(forecast(fight), { hours: [], ends: { hour: 8, why: 'fight' } });
  const fell = inRoom('fell_top'); // the heat there wears down whoever waits in it
  const resources = Object.fromEntries(
    Object.entries(fell.state.resources ?? {}).map(([k, r]) => {
      const { entity_id, resource } = JSON.parse(k);
      return [k, entity_id === fell.body && resource.key === 'hp' ? { ...r, value: 1 } : r];
    }),
  );
  const weak = { ...fell, state: { ...fell.state, resources } } as World;
  assert.equal(forecast(weak).ends?.why, 'moved', 'they wake elsewhere');
});

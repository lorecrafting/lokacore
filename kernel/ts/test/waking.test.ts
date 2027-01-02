// loka-czoln on the compiled recap sampler: the player's death schedules one waking job, and until it
// runs they lie in the shrine (docs/system/mechanics.md, Waking later).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { newWorld } from '../src/index.ts';
import type { Cartridge, World } from '../src/runtime/decision.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import { wakeDue } from '../src/mechanics/death/job.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import { cmd, commands, ctx, reload, stepElapsed } from './harness.ts';

const scratch = mkdtempSync(join(tmpdir(), 'loka-waking-'));
let source: any;
try {
  const file = join(scratch, 'artifact.json');
  execFileSync('mix', ['loka.compile', 'cartridges/recap_sampler', file], {
    cwd: fileURLToPath(new URL('../../../', import.meta.url)),
    stdio: 'pipe',
  });
  source = JSON.parse(readFileSync(file, 'utf8')).cartridge;
} finally {
  rmSync(scratch, { recursive: true });
}

const AT = 'recap_sampler@0.0.1';
const HOUR = 3600;
const WOKE = 'narration.poison.expired';
const MAUD = 'npc.maud.description'; // told on player_woke while she is in the hall, 06:00 to 18:00
const run_id = 'aaaaaaaa-0000-4000-8000-000000000010';
const stream = commands('cccccccc-4444-4333-8444');

type Told = { at: number; key: string };
/** The player at 1 hp enters the dart room and lies dead a minute later, at the first tick. */
function dying(start: number, change: (c: any) => void = () => {}) {
  const r = reload(source, (c) => {
    c.calendar.start = start;
    c.resources[`${AT}:resource/hp`] = { key: 'hp', minimum: 0, maximum: 20, start: 1, gain: 0 };
    c.statuses[`${AT}:status/poison`].duration = 600;
    change(c);
  });
  assert.ok(r.ok, JSON.stringify(r));
  const w = newWorld(
    r.cartridge as Cartridge,
    ctx('0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f'),
    [1, 2, 3, 4],
  );
  const poisoned = stream.play(w, { type: 'move', direction: 'east' });
  return until(poisoned, start + 60);
}
/** To `target` as the host goes, one command per due job (or in `whole`, one wait), and each line told with its hour. */
function until(w: World, target: number, whole = false) {
  const told: Told[] = [];
  const hps: number[] = [];
  const lines: object[] = [];
  const woken: unknown[] = [];
  while (w.state.clock < target) {
    const to = Object.values(w.state.jobs ?? {})
      .filter((j) => j.status === 'pending' && !whole)
      .reduce((t, j) => Math.min(t, j.due_time), target);
    const payload = {
      type: 'elapsed',
      actor_id: w.character,
      run_id,
      from: w.state.clock,
      until: to,
      away: wakeDue(w) !== undefined || undefined,
    };
    if (!payload.away) delete payload.away;
    const id = elapsedCommandId(run_id, w.context, w.state.clock, to);
    const r = stepElapsed(w, cmd({ id, world_context_id: w.context, payload }), ++stream.n);
    assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
    for (const l of (r.decision as { narration?: { key: string }[] }).narration ?? []) {
      told.push({ at: to, key: l.key });
      lines.push(l);
    }
    for (const e of (r.decision as { events: readonly { payload: { type: string } }[] }).events)
      if (e.payload.type === 'player_woke') woken.push(e.payload);
    w = r.world;
    hps.push(level(w, w.body, resourceRef(w, 'hp'))!);
  }
  return { w, told, hps, woken, lines };
}
const corpses = (w: World) =>
  Object.values(w.state.created ?? {}).filter((e) => e.origin.kind === 'death').length;
const reaction = (key: string, on: object, ...steps: object[]) => ({
  [`${AT}:reaction/${key}`]: { key, on, steps },
});
const ref = (kind: string, key: string) => ({
  cartridge_id: 'recap_sampler',
  cartridge_version: '0.0.1',
  kind,
  key,
});

// Breaks: player_woke is sent at the death, or the greeting is judged by who was there then.
test('the greeting follows who is there at waking, not at death', () => {
  for (const [died, greeted] of [
    [12 * HOUR, true], // noon to three: Maud is in the hall all along
    [16 * HOUR, false], // four to seven: there at the death, gone at the waking
    [4 * HOUR, true], // four to seven in the morning: away at the death, back at the waking
  ] as const) {
    const dead = dying(died - 60, (c) => {
      if (died < 6 * HOUR) c.npcs[`${AT}:npc/maud`].room.key = 'garden'; // where her night leaves her
    });
    assert.ok(!dead.told.some((l) => l.key === MAUD));
    const { told } = until(dead.w, died + 3 * HOUR);
    assert.deepEqual(
      told,
      [WOKE, ...(greeted ? [MAUD] : [])].map((key) => ({ at: died + 3 * HOUR, key })),
    );
  }
});

// Breaks: `woke` told at the death as well, twice, or never; without the field it waits, or a job is made.
test('woke is told once, at the waking; without wake_after at the death, with no job', () => {
  const dead = dying(12 * HOUR);
  const woke = (told: Told[]) => told.filter((l) => l.key === WOKE).map((l) => l.at);
  assert.equal(corpses(dead.w), 1);
  assert.deepEqual(woke(dead.told), []);
  assert.equal(wakeDue(dead.w), 12 * HOUR + 60 + 3 * HOUR);
  const later = until(dead.w, 24 * HOUR);
  assert.deepEqual(woke(later.told), [15 * HOUR + 60]);
  assert.deepEqual(later.woken, [{ type: 'player_woke', body_id: later.w.body }]);
  assert.equal(wakeDue(later.w), undefined);

  const now = dying(12 * HOUR, (c) => delete c.world.death.wake_after);
  assert.deepEqual(woke(now.told), [12 * HOUR + 60]);
  assert.deepEqual(
    Object.values(now.w.state.jobs ?? {}).filter((j) => j.job.kind === 'wake'),
    [],
  );
});

// Breaks: a line told over the player who lies dead (a tick, an hour's reaction), or the silence
// outlasting the waking; the shrine's own ambience told in the step that ends at the death or at the waking.
test('no line is told while the player lies dead', () => {
  const dead = dying(12 * HOUR, (c) => {
    c.manifest.requires.capabilities.emote = c.lock.capabilities.emote = 1;
    c.rooms[`${AT}:room/hall`].ambient = [{ every: 60, lines: ['band.dying'] }];
    Object.assign(
      c.reactions,
      reaction('hourly', { event: 'clock_hour' }, { op: 'narrate', text: 'band.hurt' }),
    );
  });
  assert.ok(!dead.told.some((l) => l.key === 'band.dying'));
  assert.deepEqual(until(dead.w, 16 * HOUR).told, [
    { at: 15 * HOUR + 60, key: WOKE },
    { at: 15 * HOUR + 60, key: MAUD },
    { at: 16 * HOUR, key: 'band.hurt' },
    { at: 16 * HOUR, key: 'band.dying' },
  ]);
});

// Breaks: any way to lose hp that the wait does not stop: a lasting drain held through the death, a
// status or a loss that a reaction gives each hour. The drain goes on after the waking. Or the wait
// spares someone other than the player.
test('hp does not fall while the player lies dead, whatever drains it, and an NPC loses theirs', () => {
  const lasting = (c: any) =>
    Object.assign(c.statuses[`${AT}:status/chill`], {
      duration: 'permanent',
      tick_every: 600,
      per_tick: -20, // each tick alone would kill
      resource: ref('resource', 'hp'),
    });
  const hourly = (c: any) => {
    c.npcs[`${AT}:npc/maud`].hp = { minimum: 0, maximum: 100, start: 100, gain: 0 };
    Object.assign(
      c.reactions,
      reaction(
        'hourly',
        { event: 'clock_hour' },
        { op: 'status.apply', status: ref('status', 'poison'), npc: ref('npc', 'maud') },
        { op: 'resource.adjust', resource: ref('resource', 'hp'), by: -15 },
        { op: 'status.apply', status: ref('status', 'poison') },
      ),
    );
  };
  for (const change of [lasting, hourly]) {
    const dead = dying(12 * HOUR, change);
    const waking = wakeDue(dead.w)!;
    const lying = until(dead.w, waking - 1);
    assert.deepEqual([...new Set(lying.hps)], [20]);
    assert.equal(corpses(lying.w), 1);
    const maud = level(lying.w, lying.w.entityIds[`${AT}:npc/maud`]!, resourceRef(lying.w, 'hp'));
    if (change === hourly) assert.ok(maud! < 100);
    const after = until(lying.w, waking + 2 * HOUR);
    assert.ok(after.hps.some((hp) => hp < 20) || corpses(after.w) === 2);
  }
});

// Breaks: a level gained in the hour before the waking, in one wait, keeps the place its line had among the untold ones.
test('a level reached while the player lies dead reads after the waking lines', () => {
  const { w } = dying(12 * HOUR, (c) => {
    c.world.death.wake_after = HOUR;
    c.manifest.requires.capabilities.attribute = c.lock.capabilities.attribute = 1;
    const kills = [{ npc: ref('npc', 'maud'), experience: 1 }];
    c.world.levelling = { thresholds: [10], points_per_level: 1, kills, level_up: 'band.dying' };
    Object.assign(
      c.reactions,
      reaction('hourly', { event: 'clock_hour' }, { op: 'experience.grant', amount: 10 }),
      reaction('risen', { event: 'level_reached', level: 2 }, { op: 'narrate', text: 'band.hurt' }),
    );
  });
  assert.deepEqual(
    until(w, 13 * HOUR + 60, true).told.map((l) => l.key),
    [WOKE, MAUD, 'band.dying'],
  );
});

// Breaks: the waking line names the shrine, or an unfilled {place}: told at the death, told later, or
// by a waking an older save holds, which names no body. A line without {place} keeps its bytes.
test('the waking line names the room the body lies in', () => {
  const place = (wake_after?: number) => (c: any) => {
    c.text[WOKE] = 'You wake. Your things lie in {place}.';
    if (!wake_after) delete c.world.death.wake_after;
  };
  const line = (r: { lines: object[] }) =>
    r.lines.find((l) => (l as { key: string }).key === WOKE) as object;
  const named = { key: WOKE, bindings: { place: 'room.dart_room.title' } };
  assert.deepEqual(line(dying(12 * HOUR, place())), named);
  const { w } = dying(12 * HOUR, place(1));
  assert.deepEqual(line(until(w, 16 * HOUR)), named);
  const jobs = Object.fromEntries(
    Object.entries(w.state.jobs!).map(([id, { corpse_id, ...j }]) => [
      id,
      j.job.kind === 'wake' ? j : { ...j, ...(corpse_id && { corpse_id }) },
    ]),
  );
  assert.deepEqual(line(until({ ...w, state: { ...w.state, jobs } }, 16 * HOUR)), named);
  assert.deepEqual(line(until(dying(12 * HOUR).w, 16 * HOUR)), { key: WOKE });
});

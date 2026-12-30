// loka-czoln: the hours a dead player lies pass at once, whatever the wall clock says (docs/system/save.md, Waking later).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Key } from '../../../kernel/ts/src/contracts.gen.ts';
import { compiled } from './__tests__/compiled.ts';
import {
  bundled,
  checkpoint,
  coldReopen,
  elapsedHost,
  receipts,
} from './__tests__/elapsed-host.test.ts';

const source = compiled('cartridges/recap_sampler').canonical;
const AT = 'recap_sampler@0.0.1';
const RATE = 50;
const HOUR = 3600;
const LAIN = 3 * HOUR; // the sampler's wake_after
const HALL = 'room.hall.title';
const NOON = 12 * HOUR;

const narration = Object.fromEntries(
  ['player_hit', 'player_miss', 'npc_hit', 'npc_miss', 'player_died', 'npc_died'].map((k) => [
    k,
    'band.hurt',
  ]),
);
const COMBAT = {
  player_attack: { chance: 100, damage_min: 1, damage_max: 1 },
  interval: 150,
  sleep_multiplier: 2,
  flee_multiplier: 2,
  narration,
};

/** The player has 1 hp: the dart room's poison kills at the first tick, a minute after they enter. */
function world(change: (c: any) => void = () => {}) {
  const c = JSON.parse(source);
  c.calendar.start = NOON;
  c.resources[`${AT}:resource/hp`] = { key: 'hp', minimum: 0, maximum: 20, start: 1, gain: 0 };
  c.statuses[`${AT}:status/poison`].duration = 600;
  change(c);
  return bundled(c);
}
/** Maud starts in the garden, not the hall: she comes at six, as her day has it. */
const early = (c: any) => {
  c.calendar.start = 4 * HOUR;
  c.npcs[`${AT}:npc/maud`].room.key = 'garden';
};
/** A drain that death does not end makes a step of every minute: 180 to a waking, 16 to a turn. */
const long = (c: any) => {
  c.statuses[`${AT}:status/chill`].duration = 'permanent';
  Object.assign(c.resources[`${AT}:resource/mv`], { maximum: 1000, start: 1000 });
};
type Host = ReturnType<typeof elapsedHost>;
const move = (direction: string) => ({
  action_key: 'move' as Key,
  target_ids: [],
  input: { direction: direction as Key },
});
const pass = (a: Host, seconds: number) => {
  a.clock.wall += (seconds * 1000) / RATE;
  a.clock.mono += (seconds * 1000) / RATE;
};
/** Enters the dart room and lets the fatal minute pass; the next pulse kills. */
function poisoned(bundle: ReturnType<typeof bundled>, path?: string, seconds = 60) {
  const a = elapsedHost(path, { wall: 10000, mono: 0 }, bundle);
  a.game.pulse();
  assert.equal(a.game.invoke(move('east')).kind, 'saved');
  pass(a, seconds);
  return a;
}
const settle = (a: Host, mode: 'active' | 'resume' | 'drain' = 'active') => {
  let turns = 1;
  let status = a.game.pulse(mode);
  for (; status.kind === 'catching_up'; turns++) status = a.game.pulse('drain');
  assert.equal(status.kind, 'ready', JSON.stringify(status));
  return turns;
};
/** The host stops as the fatal commit lands: nothing after it runs. */
function stopped(a: Host) {
  const { time } = a.game.view().view;
  const off = a.game.subscribe(() => {
    if (a.game.view().view.time > time) throw new Error('stopped');
  });
  assert.throws(() => a.game.pulse(), /stopped/);
  off();
}
const at = (a: Host) => {
  const { view } = a.game.view();
  return [view.time, view.place.title.key];
};
const maudHere = (a: Host) => a.game.view().view.entities.some((e) => e.kind === 'npc');
function save(t: { after: (f: () => void) => void }) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-waking-host-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'save.db');
}
const reopened = (path: string, bundle: ReturnType<typeof bundled>, clock: Host['clock']) =>
  elapsedHost(path, { wall: clock.wall, mono: 0 }, bundle);

// Breaks: the wait takes real time, runs past its hour, or leaps over what falls due in between (Maud
// comes at six and goes at eighteen); the hours lived are then owed again, or never credited after.
// Or the Book is told the game is ready while they lie dead.
test('a dead player wakes wake_after later at once, and what was due between has happened', () => {
  for (const [start, change, maud] of [
    [4 * HOUR, early, true],
    [16 * HOUR, (c: any) => (c.calendar.start = 16 * HOUR), false],
  ] as const) {
    const a = poisoned(world(change));
    const woke = start + 60 + LAIN;
    const open: number[] = [];
    a.game.subscribe((u) => {
      const { time } = a.game.view().view;
      const dead = time > start && time < woke;
      if (dead && u.kind === 'state' && u.status.kind === 'ready') open.push(time);
    });
    settle(a);
    assert.deepEqual(open, []);
    assert.deepEqual(at(a), [woke, HALL]);
    assert.equal(maudHere(a), maud);
    assert.deepEqual(checkpoint(a.sql), { wall_ms: a.clock.wall, remainder: 0, target: woke });
    pass(a, 100);
    settle(a);
    assert.equal(at(a)[0], woke + 100);
  }
});

// Breaks (closed in the fatal commit, or between two steps of the wait): the save opens on a player
// lying dead for hours of real time, wakes them late or early, or wakes them twice.
test('a wait cut off by closing the app goes on when it opens, and ends at the same hour', (t) => {
  const bundle = world(long);
  const woke = NOON + 60 + LAIN;
  for (const [turns, clock] of [
    [0, NOON + 60],
    [2, NOON + 60 + 31 * 60], // the death's turn is one step death, fifteen of the wait
  ] as const) {
    const path = save(t);
    const a = poisoned(bundle, path);
    if (turns) {
      assert.equal(a.game.pulse().kind, 'catching_up');
      assert.equal(a.game.pulse('drain').kind, 'catching_up');
    } else {
      stopped(a);
    }
    a.sql.close();
    const b = reopened(path, bundle, a.clock);
    assert.deepEqual(at(b), [clock, HALL]);
    assert.ok(settle(b, 'resume') > 5);
    assert.deepEqual(at(b), [woke, HALL]);
    assert.deepEqual(checkpoint(b.sql), { wall_ms: a.clock.wall, remainder: 0, target: woke });
    b.sql.close();
    coldReopen(path, bundle);
  }
});

// Breaks: a press sent while the player lies dead, or held through the pulse that kills them, is
// played by the dead or as they wake, or leaves the game unable to go on.
test('a press that meets the wait changes nothing, then or after the waking', () => {
  // The press's own catch-up kills the player: on its first step, on the last of its turn (16), or
  // on a later turn, the press held meanwhile; and the wait then ends in that turn, or not (long).
  for (const minutes of [1, 16, 20])
    for (const change of [long, () => {}]) {
      const a = poisoned(
        world((c) => {
          c.resources[`${AT}:resource/hp`].start = minutes;
          c.statuses[`${AT}:status/poison`].duration = 2000;
          change(c);
        }),
        undefined,
        minutes * 60,
      );
      const seen: string[] = [];
      a.game.subscribe((n) =>
        seen.push(n.kind === 'state' ? n.status.kind : n.kind === 'completion' ? n.reply.kind : ''),
      );
      const reply = a.game.invoke(move('west')).kind;
      assert.equal(reply, minutes < 20 ? 'stale_view' : 'catching_up');
      settle(a, 'drain');
      assert.equal(seen.includes('stale_view'), minutes === 20); // a held press is answered so too
      assert.ok(!seen.includes('replaced'), String(seen));
      assert.deepEqual(at(a), [NOON + minutes * 60 + LAIN, HALL]);
      assert.equal(a.game.invoke(move('east')).kind, 'saved'); // awake, a press plays again
    }
  // The whole wait is one step, and the press is what takes it.
  const short = poisoned(world());
  stopped(short);
  assert.equal(short.game.invoke(move('east')).kind, 'stale_view');
  assert.deepEqual(at(short), [NOON + 60 + LAIN, HALL]);

  const a = poisoned(world(long));
  assert.equal(a.game.pulse().kind, 'catching_up');
  for (let n = 0; n < 3; n++) assert.equal(a.game.invoke(move('east')).kind, 'stale_view');
  settle(a);
  assert.deepEqual(at(a), [NOON + 60 + LAIN, HALL]);
});

// Breaks: a held press is played after the waking when the storage lost the answer to the step that
// killed the player and to the one that woke them, so neither was counted.
test('a held press is not played after a wait whose every step lost its answer', () => {
  const died = NOON + 20 * 60;
  const a = poisoned(
    world((c) => {
      c.resources[`${AT}:resource/hp`].start = 20;
      c.statuses[`${AT}:status/poison`].duration = 2000;
    }),
    undefined,
    20 * 60,
  );
  a.fault.kind = 'lost';
  const answers: string[] = [];
  a.game.subscribe((n) => {
    if (n.kind === 'completion') answers.push(n.reply.kind);
    // Armed as the step before each is shown.
    if (n.kind === 'state' && [died - 60, died].includes(n.projection.view.time))
      a.fault.armed = true;
  });
  assert.equal(a.game.invoke(move('west')).kind, 'catching_up');
  const steps: string[] = [];
  while (steps.length < 9 && steps.at(-1) !== 'ready') {
    steps.push(a.game.pulse('drain').kind);
    a.fault.reads = false;
  }
  // The fatal step and the waking one, each unanswered.
  assert.equal(steps.filter((kind) => kind === 'pending').length, 2);
  assert.deepEqual(answers, ['stale_view']);
  assert.deepEqual(at(a), [died + LAIN, HALL]);
});

// Breaks: a press the wait has dropped is answered before the run is checked, so the old connection
// reads as still open, or as a damaged save, and not as replaced.
test('a new game on a second connection ends a press held while the player lies dead', (t) => {
  for (const mode of ['active', 'drain', 'resume'] as const) {
    const bundle = world(long);
    const path = save(t);
    const a = poisoned(bundle, path);
    a.fault.kind = 'lost';
    const off = a.game.subscribe(() => (a.fault.armed = at(a)[0] === NOON + 60));
    assert.equal(a.game.invoke(move('west')).kind, 'pending'); // the wait's first step lost its answer
    off();
    a.fault.reads = false;
    const b = reopened(path, bundle, a.clock);
    assert.ok(b.game.view().view.time > NOON + 60, 'the control: b opens the save in the wait');
    b.host.newId = a.host.newId; // no id twice, as in the app
    assert.equal(b.game.newGame().kind, 'replaced');
    b.sql.close();
    const saved = () => {
      const c = reopened(path, bundle, a.clock);
      assert.equal(c.game.pulse().kind, 'ready');
      const now = [...at(c), receipts(c.sql), checkpoint(c.sql)];
      c.sql.close();
      return now;
    };
    const kept = saved();
    assert.equal(kept[0], NOON);
    const answers: string[] = [];
    a.game.subscribe((n) => n.kind === 'completion' && answers.push(n.reply.kind));
    assert.equal(a.game.pulse(mode).kind, 'replaced');
    assert.deepEqual(answers, ['stale_view']);
    assert.equal(a.game.pulse(mode).kind, 'replaced');
    assert.deepEqual(saved(), kept);
    a.sql.close();
  }
});

// Breaks: the away cap cuts the wait short, or an absence is added to it instead of passing with it.
test('the away cap does not cut the wait, and an absence overlaps it', (t) => {
  const died = NOON + 60;
  for (const [cap, away, woke] of [
    [1, 365 * 86_400, died + LAIN], // a year away under a cap of one hour
    [undefined, 2 * HOUR, died + LAIN], // shorter than the hours left
    [undefined, 5 * HOUR, died + 15 * 60 + 5 * HOUR], // longer: counted from when the app closed
  ] as const) {
    const bundle = world((c) => {
      long(c);
      if (cap) c.manifest.time_policy.away_cap_hours = cap;
    });
    const path = save(t);
    const a = poisoned(bundle, path);
    assert.equal(a.game.pulse().kind, 'catching_up'); // the death, then fifteen minutes of the wait
    a.sql.close();
    pass(a, away);
    const b = reopened(path, bundle, a.clock);
    assert.equal(at(b)[0], died + 15 * 60);
    settle(b, 'resume');
    assert.deepEqual(at(b), [woke, HALL]);
    b.sql.close();
  }
});

// Breaks: one who attacks on arrival, brought to the shrine by the hour, opens a fight with the dead.
test('nobody attacks a player who lies dead', () => {
  const hostile = (c: any) => {
    early(c); // dead from four to seven; Maud comes at six
    c.manifest.requires.capabilities.combat = c.lock.capabilities.combat = 1;
    c.world.combat = COMBAT;
    const maud = c.npcs[`${AT}:npc/maud`];
    Object.assign(maud, {
      hp: { minimum: 0, maximum: 5, start: 5, gain: 0 },
      attack: { chance: 100, damage_min: 1, damage_max: 1 },
      disposition: {
        hostile: { op: 'all', items: [] },
        engage: maud.name,
        attacks_on_arrival: true,
      },
    });
  };
  const awake = elapsedHost(undefined, undefined, world(hostile));
  awake.game.pulse();
  pass(awake, 2 * HOUR);
  settle(awake);
  assert.ok(awake.game.view().view.combat, 'the control: awake in the hall, he is attacked');

  const ref = (kind: string, key: string) => ({
    cartridge_id: 'recap_sampler',
    cartridge_version: '0.0.1',
    kind,
    key,
  });
  const called = (c: any) =>
    (c.reactions[`${AT}:reaction/called`] = {
      key: 'called',
      on: { event: 'entity_died' },
      steps: [{ op: 'npc.move', npc: ref('npc', 'maud'), room: ref('room', 'hall') }],
    });
  const atSix = (c: any) => (c.calendar.start = 3 * HOUR - 60);
  // She comes at six, in the middle of the wait or on its last instant, or is called by the death, in
  // the fatal step itself.
  for (const [change, died] of [
    [() => {}, 4 * HOUR + 60],
    [atSix, 3 * HOUR],
    [called, 4 * HOUR + 60],
  ] as const) {
    const a = poisoned(
      world((c) => {
        hostile(c);
        change(c);
      }),
    );
    settle(a);
    assert.deepEqual(at(a), [died + LAIN, HALL]);
    assert.equal(maudHere(a), true);
    assert.equal(a.game.view().view.combat, undefined);
  }
});

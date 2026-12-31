// size: allow 589, the toolbox showcase pass joins the corpus run and the red controls (notice cards: loka-x6t.120)
// The deterministic simulation (test/sim.ts; docs/ROADMAP.md verification harness;
// r1-acceptance-envelope §3): the committed regression seeds, then 10,000 fresh sequences in CI
// (500 elsewhere), and 400 fixed ones on the toolbox showcase, each step keeping every
// registered invariant; determinism in and across processes; and red controls, each a kernel
// planted in this process that the simulator must catch and shrink.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import type {
  AdvertisedAction,
  Command,
  DecisionResult,
  EntityView,
  WornSlotView,
} from '../src/contracts.gen.ts';
import type { World } from '../src/index.ts';
import { gameView, step } from '../src/runtime/world.ts';
import { check } from '../src/runtime/invariants.ts';
import {
  cartridgeFile,
  CHECKED,
  GENERATOR,
  KERNEL,
  loaded,
  report,
  shrink,
  simulate,
  type Kernel,
} from './sim.ts';
import { read } from './read.ts';
import { fresh, unnarrated } from './sim_batch.ts';
import { compiled, HOURLY, loaded as edited } from './one_instant_fixture.ts';
import { ROOT } from '../play/obs.ts';

const SEEDS: { generator: number; seeds: { seed: number; type: string }[] } = read(
  'kernel/ts/test/sim_seeds.json',
);
const seeds = SEEDS.seeds.map((s) => s.seed);
// CI (set by GitHub Actions) runs the full 10,000; locally 500, the regression seeds always run.
// The test title names the count, so a CI run that lacks CI shows 500.
const FRESH = process.env.CI ? 10_000 : 500;
// Observation records of this run (playbacks' game traces included) go to its own directory.
const OBS = (process.env.LOKA_OBS_DIR = mkdtempSync(join(tmpdir(), 'loka-obs-')));
after(() => rmSync(OBS, { recursive: true, force: true }));
// Outcomes the demo cartridges give; the generator must reach each one (a new one may join).
const REACHED = [
  'accepted',
  'cooldown',
  'exit_closed',
  'exit_locked',
  'fault budget_exceeded',
  'fault evaluator_error',
  'insufficient_resource',
  'invalid_state',
  'invalid_target',
  'not_found',
  'not_owned',
  'not_present',
  'permission_denied',
  'unsupported_capability',
];
// Each v2 demo cartridge, and the unregistered command types (Object prototype keys among them,
// the bug class of the regression seeds): each must turn up in the fresh sequences.
const PICKED = [
  'recipe_sampler',
  'chapters_sampler',
  'details_sampler',
  'check_sampler',
  'errand_sampler',
  'facts_sampler',
  'ferry_sampler',
  'gate_sampler',
  'green_sampler',
  'items_sampler',
  'journal_sampler',
  'locks_sampler',
  'position_sampler',
  'resource_sampler',
  'scene_sampler',
  'rooms_sampler',
  'cellar_sampler',
  'wear_sampler',
];
const UNKNOWN = ['dance', 'constructor', '__proto__', 'toString', 'hasOwnProperty'];

// Breaks: overlapping/omitted seeds at an odd partition boundary, or a worker's/regression's
// lengths or coverage dropped while merging. Serial seeds 1-8 have lengths 60,53,62,64,2,29,64,9.
test('fresh ranges (one per worker) and regression seeds retain all sequence counts and coverage', async () => {
  const { count, steps, lengths, codes, seen } = await fresh(1, 7, [8]);
  assert.equal(count, 8);
  assert.equal(steps, 343);
  assert.deepEqual(lengths, [1, 1, 0, 1, 0, 0, 1, 4]);
  assert.deepEqual([...codes].sort(), [
    'accepted',
    'cooldown', // seed 7 prays at the shrine twice (generator 18)
    'fault budget_exceeded',
    'insufficient_resource',
    'invalid_state',
    'invalid_target',
    'not_found',
    'not_owned', // a repeated drop of the item just dropped (seeds 2 and 4)
    'permission_denied',
    'unsupported_capability',
  ]);
  assert.deepEqual(
    [...seen].sort(),
    [
      '__proto__ accept_quest check_sampler choose close close_choice dance drop errand_sampler',
      'facts_sampler give hasOwnProperty lock look move perform recipe_sampler remove',
      'resource_sampler run_job scan scene_sampler take talk toString wait wear wear_sampler',
    ]
      .join(' ')
      .split(' '),
  );
});

// Breaks: SHOWN's inherited constructor is treated as a list of view refusal codes.
test('an unknown constructor action is safe to compare with admission', () => {
  const view = {
    exits: [],
    entities: [],
    inventory: [],
    actions: [{ action_key: 'constructor', available: true }],
  };
  const command = { payload: { type: 'constructor' } };
  const decision = { kind: 'rejected', error: { code: 'invalid_state' } };
  assert.equal(check('gameview_agrees_with_admission', { view, command, decision }), true);
});

// Breaks: the door clause matching a listed action by its key instead of the Command type it
// resolves to, so a cartridge alias (unbar resolving to open) that step accepts trips the check,
// and the same alias refused for a door code passes it (Sol R1).
test('a door verb listed under an alias key agrees with admission through its command', () => {
  const unbar = { action_key: 'unbar', available: true };
  const view = { exits: [{ direction: 'north', door: { actions: [unbar] } }] };
  const command = { payload: { type: 'open', direction: 'north' } };
  const resolves = { unbar: 'open' };
  const accepted = { kind: 'accepted' };
  const refused = { kind: 'rejected', error: { code: 'invalid_state' } };
  const agrees = (decision: object) =>
    check('gameview_agrees_with_admission', { view, command, decision, resolves });
  assert.equal(agrees(accepted), true);
  assert.equal(agrees(refused), false);
});

// Breaks: a foreign-world envelope refusal is mistaken for an available service mismatch,
// or its exception hides a refused current-world offer or an accepted foreign command.
test('service admission distinguishes foreign-world envelopes from current-world offers', () => {
  const service = { kind: 'service', id: 'meal' };
  const view = {
    entities: [{ id: 'maud', services: [{ service, price: 2, action: { available: true } }] }],
  };
  const payload = { type: 'use_service', provider_id: 'maud', service, quoted_price: 2 };
  const refused = { kind: 'rejected', error: { code: 'not_found' } };
  const agrees = (world: string, decision: object) =>
    check('gameview_agrees_with_admission', {
      world_context_id: 'current',
      view,
      command: { world_context_id: world, payload },
      decision,
    });
  assert.equal(agrees('foreign', refused), true);
  assert.equal(agrees('current', refused), false);
  assert.equal(agrees('current', { kind: 'accepted' }), true);
  assert.equal(agrees('foreign', { kind: 'accepted' }), false);
  assert.equal(agrees('foreign', { kind: 'rejected', error: { code: 'invalid_state' } }), false);
});

// Breaks: an invariant registered with no per-step check and no stated reason.
test('every registered invariant is checked per step, or says why not', () => {
  const ids = read('protocol/invariants.json').map((i: { id: string }) => i.id);
  const covered = new Set([...CHECKED.world, ...CHECKED.step, ...Object.keys(CHECKED.none)]);
  assert.deepEqual([...covered].sort(), ids.sort());
});

// Breaks: any kernel change that throws out of step or breaks a registered invariant on a
// generated sequence; a generator that stops reaching a refusal code, a cartridge or an
// unregistered command type; or a budget_exceeded record from a fresh sequence, which has no run
// and so no genuine ReplayIds (04 §5.4: only its playback through loka play's decide emits).
test(`the regression seeds, then ${FRESH} fresh sequences, keep every invariant`, async (t) => {
  assert.equal(SEEDS.generator, GENERATOR, 'sim_seeds.json is of another generator: re-curate it');
  const first = Date.now(); // the fresh seeds, printed so a failure can be rerun
  const { count, lengths, codes, seen, steps } = await fresh(first, FRESH, seeds).catch((error) => {
    assert.fail(`fresh seeds ${first} to ${first + FRESH - 1}\n${error}`);
  });
  assert.equal(count, seeds.length + FRESH, 'a worker omitted sequences');
  t.diagnostic(
    `generator ${GENERATOR}; regression seeds ${seeds.join(' ')}; fresh seeds ${first} to ` +
      `${first + FRESH - 1}; ${seeds.length + FRESH} sequences, ${steps} steps; lengths 1-8, 9-16, ... 57-64: ` +
      `${lengths.join(' ')}; outcomes ${[...codes].sort().join(', ')}`,
  );
  const missing = [...PICKED, ...UNKNOWN].filter((x) => !seen.has(x));
  assert.deepEqual(
    [...REACHED.filter((c) => !codes.has(c)), ...missing],
    [],
    `never reached; fresh seeds ${first} to ${first + FRESH - 1}`,
  );
  // budget_exceeded is among REACHED, yet no diagnostics record was written (this run's own dir).
  assert.equal(existsSync(`${OBS}/diagnostics`), false, 'recorded without a run');
});

// The toolbox showcase (docs/SHOWCASE.md) is outside the seed-picked corpus, so it moves no corpus
// seed; it plays fixed seeds, so a seed pinned out for an open bug stays out (a content change
// reshuffles the sequences: the pinned seeds must still fail as the bug does).
const SHOWCASE = 'protocol/fixtures/toolbox_showcase_hash.json';
// loka-th7x (an offered drink refused for its envelope trips admission) failed seed 83 until showcase
// slice D (loka-y6yg.4) reshuffled the sequences; no seed in 1 to 1000 reproduces it since.
const PINNED: number[] = [];
// Breaks: a showcase step that throws or breaks an invariant; a generator that stops ending
// sequences in each district's inner rooms or issuing the showcase's own verbs; a stale pin.
// Not reached headless (loka-lmvc): combat, death and return (the offered attack is aimed with
// item_id), quest accept and deliver (offered through a dialogue choice the generator never
// answers), waits across days (real_elapsed refuses wait; the generator builds no elapsed).
test('400 fixed showcase sequences keep every invariant and end in each district', async (t) => {
  const pass = { cartridge: SHOWCASE, skip: PINNED };
  const { count, steps, codes, seen, rooms, changed, silent } = await fresh(1, 400, [], pass);
  assert.equal(count, 400 - PINNED.length, 'a worker omitted sequences');
  t.diagnostic(
    `showcase seeds 1 to 400${PINNED.length ? ` but ${PINNED.join(' ')}` : ''}; ${steps} steps; ends in ` +
      `${[...rooms].sort().join(' ')}; outcomes ${[...codes].sort().join(', ')}`,
  );
  const inner = [
    'fell_top',
    'tide_pools',
    'moot_hall',
    'gate_yard',
    'boar_run',
    'tilt_yard',
    'holding_croft',
    'counting_house',
  ]; // one end room per district; E2's theft moved the ends (carpenter_shop, forge_stall dropped out)
  const verbs = ['consume', 'read', 'sit', 'sleep', 'wear'];
  assert.deepEqual(
    [...inner.filter((r) => !rooms.has(r)), ...verbs.filter((v) => !seen.has(v))],
    [],
  );
  // Pass-1 check 4: a committed change the Book shows without a narration line.
  assert.deepEqual(unnarrated({ silent }), []);
  assert.ok(changed.has('consume') && changed.has('take'), 'no change recorded');
  const showcase = [cartridgeFile(ROOT + SHOWCASE)];
  for (const seed of PINNED)
    assert.equal(simulate(seed, KERNEL, showcase).failure?.id, 'gameview_agrees_with_admission');
});

// Breaks: a generator change after which a regression seed no longer issues the command type it
// was kept for, so it stops guarding that bug.
test('each regression seed still issues the command type it was kept for', () => {
  for (const { seed, type } of SEEDS.seeds)
    assert.ok(
      simulate(seed).commands.some((c) => c.payload.type === type),
      `seed ${seed}: ${type}`,
    );
});

// Breaks: anything nondeterministic in the kernel or the generator (time, Math.random, host
// iteration order), which would make a failing seed unreproducible.
test('a seed gives byte-identical steps twice in one process and in another process', () => {
  const outcomes = seeds.map((s) => simulate(s));
  const digests = outcomes.map((o) => o.digest);
  assert.deepEqual(
    seeds.map((s) => simulate(s).digest),
    digests,
  );
  const r = spawnSync('node', [SIM, ...seeds.map(String)], { encoding: 'utf8' });
  const named = outcomes.map((o) => `${o.seed} ${o.loaded.cartridge.manifest.id} ${o.digest}\n`);
  assert.equal(r.stdout, named.join(''), r.stderr);
});

const SIM = new URL('sim.ts', import.meta.url).pathname;
// Breaks: `--cartridge` is ignored, so the seeds run on the seed-picked fixture set (seeds 1-8
// pick seven other cartridges, the coverage test above), or a forged content hash is accepted.
test('--cartridge runs every seed on that artifact and refuses a forged one', () => {
  const kat = read('protocol/fixtures/containers_cartridge_sampler_hash.json');
  const dir = mkdtempSync(join(tmpdir(), 'loka-sim-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const eight = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const cli = (name: string, sha256: string) => {
    writeFileSync(join(dir, name), `{"cartridge":${kat.canonical},"content_hash":"${sha256}"}`);
    return spawnSync('node', [SIM, '--cartridge', join(dir, name), ...eight], { encoding: 'utf8' });
  };
  const r = cli('sampler.json', kat.sha256);
  assert.equal(r.status, 0, r.stderr);
  const named = r.stdout
    .trim()
    .split('\n')
    .map((l) => l.split(' ').slice(0, 2).join(' '));
  assert.deepEqual(
    named,
    eight.map((s) => `${s} cellar_sampler`),
    r.stdout,
  );
  const forged = cli('forged.json', '0'.repeat(64));
  assert.notEqual(forged.status, 0);
  assert.match(forged.stderr, /cartridge refused/);
  assert.equal(forged.stdout, '');
});

const planted = (k: Partial<Kernel>): Kernel => ({ ...KERNEL, ...k });

// The first of seeds 1, 2, ... whose sequence fails on `kernel`, shrunk and reported.
function caught(kernel: Kernel, cartridges?: Parameters<typeof simulate>[2]) {
  for (let seed = 1; seed <= 2000; seed++) {
    const o = simulate(seed, kernel, cartridges);
    if (o.failure)
      return { ...o.failure, shrunk: shrink(o, o.failure.id, kernel), text: report(o, kernel) };
  }
  assert.fail('the planted bug was never found');
}
const types = (cs: Command[]) => cs.map((c) => c.payload.type);

// Breaks: a helper mutates the input once, so rollback and adoption compare against the
// already-mutated world and the simulator reports no failure.
test('red control: input mutation is caught before rollback checks read the changed world', () => {
  let changed = false;
  const outcome = simulate(
    1,
    planted({
      gameView: (world) => {
        if (!changed) {
          (world.state as { clock: number }).clock += 1;
          changed = true;
        }
        return KERNEL.gameView(world);
      },
    }),
  );
  assert.equal(outcome.failure?.id, 'input_mutated');
});

const dropsIntoItself = planted({
  step: (w, c, r) => {
    const s = step(w, c, r);
    if (c.payload.type !== 'drop' || s.decision.kind !== 'accepted') return s;
    const containers = { ...s.world.state.containers, [c.payload.item_id]: c.payload.item_id };
    return { ...s, world: { ...s.world, state: { ...s.world.state, containers } } };
  },
});

test('red control: a planted rule bug (drop puts the item inside itself) is found and shrunk', () => {
  const f = caught(dropsIntoItself);
  assert.equal(f.id, 'containment_acyclic');
  // moves to an item, take, drop; a drained start may need a wait first (which seed finds it
  // depends on the demo cartridges; lantern_proof's nearest item is three moves from the entry).
  assert.ok(f.shrunk.length <= 5 && types(f.shrunk).at(-1) === 'drop', f.text);
  assert.match(
    f.text,
    /^simulation failure: containment_acyclic .*\ngenerator 18, seed (\d+).*\nreproduce .*: node kernel\/ts\/test\/sim.ts \1\n/,
  );
  assert.match(f.text, /shrunk from \d+ to [1-5] commands:\n/);
});

// Breaks: the reproduce line drops `--cartridge <artifact>`, so it reruns the seed on the fixture set.
test('a failure on a --cartridge artifact reproduces on that artifact', () => {
  const kat = read('protocol/fixtures/containers_cartridge_sampler_hash.json');
  const artifact = `{"cartridge":${kat.canonical},"content_hash":"${kat.sha256}"}`;
  const f = caught(dropsIntoItself, [{ ...loaded(artifact), path: 'tmp/a sampler.json' }]);
  assert.match(
    f.text,
    /\nreproduce .*: node kernel\/ts\/test\/sim.ts --cartridge "tmp\/a sampler.json" \d+\n/,
  );
});

// Breaks: job_complete_owned_by_run not checked per step, or blind to a job.complete in the
// command's own writer group (a rule completing a job instead of the job's run_job).
test('red control: a job completed in the root writer group trips job_complete_owned_by_run', () => {
  const f = caught(
    planted({
      step: (w, c, r) => {
        const s = step(w, c, r);
        if (s.decision.kind !== 'accepted') return s;
        const ops = s.decision.delta.ops.map((o) => ({ ...o, writer_group: 0 }));
        return { ...s, decision: { ...s.decision, delta: { ops } } };
      },
    }),
  );
  assert.equal(f.id, 'job_complete_owned_by_run');
});

test('red control: a rejection that moves the clock trips rejection_consumes_nothing', () => {
  const f = caught(
    planted({
      step: (w, c, r) => {
        const s = step(w, c, r);
        if (s.decision.kind !== 'rejected') return s;
        return { ...s, world: { ...w, state: { ...w.state, clock: w.state.clock + 1 } } };
      },
    }),
  );
  assert.equal(f.id, 'rejection_consumes_nothing');
  assert.equal(f.shrunk.length, 1, f.text);
});

test('red control: an unknown command type accepted trips unknown_types_fail_closed', () => {
  const f = caught(
    planted({
      step: (w, c) =>
        step(
          w,
          c.payload.type === ('dance' as string)
            ? ({ ...c, payload: { type: 'scan', actor_id: w.character } } as Command)
            : c,
          0,
        ),
    }),
  );
  assert.equal(f.id, 'unknown_types_fail_closed');
  assert.deepEqual(types(f.shrunk), ['dance'], f.text);
});

test('red control: a GameView that disagrees with admission trips gameview_agrees_with_admission', () => {
  const open = planted({
    gameView: (w) => ({
      ...gameView(w),
      exits: gameView(w).exits.map(({ direction }) => ({ available: true, direction })),
    }),
  });
  const shut = planted({
    gameView: (w) => ({
      ...gameView(w),
      actions: gameView(w).actions.map((a) => ({
        ...a,
        available: false,
        reason: { code: 'invalid_state' },
      })),
    }),
  });
  for (const kernel of [open, shut]) {
    const f = caught(kernel);
    assert.equal(f.id, 'gameview_agrees_with_admission');
    // A refusal the view hides may need MV drained first (which seed finds it depends on the
    // demo cartridges): moves, then the refused command.
    assert.ok(f.shrunk.length <= 4, f.text);
  }
});

// Breaks: the door-verb half of the check (04 §15 as amended by c1-doors): a view listing a verb
// the barrier rule refuses (lock on a door with no key_item), or hiding one it accepts, unseen.
test('red control: a door verb listed but refused, or accepted but unlisted, trips gameview_agrees_with_admission', () => {
  const doors = (f: (vs: readonly AdvertisedAction[]) => AdvertisedAction[]) =>
    planted({
      gameView: (w) => ({
        ...gameView(w),
        exits: gameView(w).exits.map((e) =>
          e.door ? { ...e, door: { ...e.door, actions: f(e.door.actions) } } : e,
        ),
      }),
    });
  const lock = { available: true, action_key: 'lock', label: 'action.lock' } as AdvertisedAction;
  for (const kernel of [doors((vs) => [...vs, lock]), doors(() => [])]) {
    const f = caught(kernel);
    assert.equal(f.id, 'gameview_agrees_with_admission');
    assert.ok(['open', 'close', 'lock', 'unlock'].includes(types(f.shrunk).at(-1)!), f.text);
  }
});

// Breaks: the wear/remove half of the check (protocol.md GameView as amended by c1-equipment): a
// view listing wear where equipment@1 refuses it (an unslotted item, a taken slot), or hiding the
// remove it accepts on a worn item, unseen.
test('red control: wear listed but refused, or remove accepted but unlisted, trips gameview_agrees_with_admission', () => {
  const wear = { available: true, action_key: 'wear', label: 'action.wear' } as AdvertisedAction;
  const listed = planted({
    gameView: (w) => {
      const v = gameView(w);
      const add = (e: EntityView) => ({
        ...e,
        actions: [...e.actions.filter((a) => a.action_key !== 'wear'), wear],
      });
      return { ...v, inventory: v.inventory.map(add) };
    },
  });
  const hidden = planted({
    gameView: (w) => {
      const v = gameView(w);
      const strip = (s: WornSlotView) => (s.item ? { ...s, item: { ...s.item, actions: [] } } : s);
      return { ...v, ...(v.equipment && { equipment: v.equipment.map(strip) }) };
    },
  });
  for (const kernel of [listed, hidden]) {
    const f = caught(kernel);
    assert.equal(f.id, 'gameview_agrees_with_admission');
    assert.ok(['wear', 'remove'].includes(types(f.shrunk).at(-1)!), f.text);
  }
});

// Breaks: the scripted action half of the check (a perform's view entry, its shown codes) or the
// reason-code clause is lost, and a view offering a scripted action admission refuses goes unseen.
test('red control: a scripted action shown available, or refused for another code, trips gameview_agrees_with_admission', () => {
  const view = (f: (a: AdvertisedAction) => AdvertisedAction) =>
    planted({
      gameView: (w) => {
        const v = gameView(w);
        // a scripted action aimed at a detail is offered on its notice (loka-x6t.120), the rest in actions
        const notices = v.notices?.map((n) => ({ ...n, actions: n.actions?.map(f) }));
        return { ...v, actions: v.actions.map(f), ...(notices && { notices }) };
      },
    });
  const all = view((a) => ({ ...a, available: true }));
  const swapped = view((a) =>
    a.available
      ? a
      : { ...a, reason: { code: a.reason.code === 'cooldown' ? 'invalid_state' : 'cooldown' } },
  );
  for (const kernel of [all, swapped]) {
    const f = caught(kernel);
    assert.equal(f.id, 'gameview_agrees_with_admission');
    assert.equal(types(f.shrunk).at(-1), 'perform', f.text);
  }
});

// Breaks: unknown_types_fail_closed stops validating an accepted decision, so an unregistered
// event type passes.
test('red control: an accepted decision with an unregistered event trips unknown_types_fail_closed', () => {
  const f = caught(
    planted({
      step: (w, c, r) => {
        const s = step(w, c, r);
        if (s.decision.kind !== 'accepted') return s;
        const events = [...s.decision.events, { type: 'bogus' } as never];
        return { ...s, decision: { ...s.decision, events } };
      },
    }),
  );
  assert.equal(f.id, 'unknown_types_fail_closed');
  assert.equal(f.shrunk.length, 1, f.text);
});

// Breaks: a rule's answer that throws when the clock strikes is dropped, time goes on, and nothing fails, so a bug of
// the engine in it is never seen (docs/system/protocol.md, Budgets).
test('red control: a rule that throws on the hour is delivery_dropped', () => {
  const raid = edited(compiled('raid_sampler'), (c) => {
    delete c.manifest.time_policy; // so that a wait may pass the hour
  });
  const bug = { key: 'bug', on: HOURLY, steps: [null] } as never;
  const cartridge = { ...raid, reactions: { ...raid.reactions, bug } };
  const f = caught(KERNEL, [{ cartridge, hash: '', artifact: '' }]);
  assert.equal(f.id, 'delivery_dropped');
  assert.match(f.text, /"rule":"bug"/);
});

// Breaks: an accepted step whose adopted State is not its proposal's (a clock off by one, the
// RNG not advanced), or whose delta does not compose, passes unseen.
test('red control: an accepted step adopted wrong, or not composing, is adopt_mismatch', () => {
  type Stepped = ReturnType<typeof step>;
  const on = (type: string, f: (s: Stepped, before: World) => Stepped) =>
    planted({
      step: (w, c, r) => {
        const s = step(w, c, r);
        return c.payload.type === type && s.decision.kind === 'accepted' ? f(s, w) : s;
      },
    });
  const state = (s: Stepped, change: Partial<World['state']>) => ({
    ...s,
    world: { ...s.world, state: { ...s.world.state, ...change } },
  });
  const late = on('wait', (s) => state(s, { clock: s.world.state.clock - 1 }));
  const stuck = on('perform', (s, before) => state(s, { rng: before.state.rng }));
  const stale = on('wait', (s) => {
    const d = s.decision as Extract<DecisionResult, { kind: 'accepted' }>;
    const ops = d.delta.ops.map((o) => (o.op === 'time.advance' ? { ...o, from: o.from + 1 } : o));
    return { ...s, decision: { ...d, delta: { ...d.delta, ops } } };
  });
  for (const [kernel, type] of [
    [late, 'wait'],
    [stuck, 'perform'],
    [stale, 'wait'],
  ] as const) {
    const f = caught(kernel);
    assert.equal(f.id, 'adopt_mismatch');
    assert.equal(types(f.shrunk).at(-1), type, f.text);
  }
});

test('red control: a throw inside a rule is a reported failure, not a crash of the runner', () => {
  const f = caught(
    planted({
      step: (w, c, r) => {
        if (c.payload.type === 'scan') throw new Error('planted');
        return step(w, c, r);
      },
    }),
  );
  assert.equal(f.id, 'threw');
  assert.deepEqual(types(f.shrunk), ['scan'], f.text);
  assert.match(f.text, /threw \(Error: planted\)/);
});

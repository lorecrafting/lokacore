import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle, fresh, ref, rat, room } from '../../../kernel/ts/test/combat_fixture.ts';
import { encode } from '../../../kernel/ts/src/foundation/canonical.ts';
import {
  loadCartridge,
  INSTALLED,
  newWorld,
  type Cartridge,
} from '../../../kernel/ts/src/index.ts';
import type { DecisionResult } from '../../../kernel/ts/src/contracts.gen.ts';
import { engaged } from '../../../kernel/ts/src/mechanics/combat/shared.ts';
import { level, resourceRef } from '../../../kernel/ts/src/mechanics/resource.ts';
import { openStory } from './authority.ts';
import { cartridgeOf } from './session.ts';
import { bundled, coldReopen, elapsedHost } from './__tests__/elapsed-host.test.ts';

// Breaks: a lawful scheduled departure commits a save that cold reopen or COMMIT recovery rejects.
test('scheduled opponent departure reopens and reconciles before a harmless due combat round', (t) => {
  const content = structuredClone(bundle.value);
  content.calendar.start = 3550;
  content.npcs[ref(fresh, 'npc', 'cellar_rat_1')].daily_schedule = {
    '1': {
      cartridge_id: 'cellar_sampler',
      cartridge_version: '0.0.9',
      kind: 'room',
      key: 'drowned_lantern',
    },
  };
  const canonical = encode(content);
  const sha256 = createHash('sha256').update(canonical).digest('hex');
  const artifact = { canonical, sha256 };
  const loaded = loadCartridge(
    new TextEncoder().encode(JSON.stringify({ cartridge: content, content_hash: sha256 })),
    INSTALLED,
  );
  assert.ok(loaded.ok);
  if (!loaded.ok) return;
  const initial = newWorld(loaded.cartridge as Cartridge, fresh.context, [1, 2, 3, 4]);
  const releases = [{ fresh: initial, content_hash: sha256 }] as const;
  const dir = mkdtempSync(join(tmpdir(), 'loka-departure-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'save.db');
  const p = elapsedHost(path, { wall: 10000, mono: 0 }, artifact);
  const story = openStory(p.db, releases, p.host);
  assert.equal(story.kind, 'open');
  if (story.kind !== 'open') return;
  let n = 0;
  const invoke = (action_key: string, target_ids: string[] = [], input = {}) =>
    story.invoke({
      invocation_id: `bbbbbbbb-0000-4000-8000-${String(++n).padStart(12, '0')}`,
      actor_id: initial.character,
      action_key,
      target_ids,
      input,
    });
  for (const direction of ['north', 'east', 'down'])
    assert.equal(invoke('move', [], { direction }).kind, 'saved');
  assert.equal(invoke('attack', [rat(initial)]).kind, 'saved');
  const before = story.world();
  const departure = { expected_run_id: story.runId(), from: 3550, until: 3600 };
  p.fault.kind = 'lost';
  p.fault.armed = true;
  assert.equal(story.elapsed(departure).kind, 'pending');
  assert.equal(story.world(), before);
  p.fault.reads = false;
  const recovered = story.elapsed(departure);
  assert.equal(recovered.kind, 'saved');
  if (recovered.kind === 'saved') assert.equal(recovered.replay, true);
  assert.equal(story.world().state.containers[rat(initial)], room(initial, 'drowned_lantern'));
  const pending = Object.values(story.world().state.encounters!)[0];
  assert.equal(pending.status, 'open');
  assert.equal(story.world().state.jobs![pending.job_id].due_time, 3700);
  const saved = encode(story.world().state as never);
  p.sql.close();
  const q = elapsedHost(path, { wall: 10000, mono: 0 }, artifact);
  t.after(() => q.sql.close());
  const reopened = openStory(q.db, releases, q.host);
  assert.equal(reopened.kind, 'open');
  if (reopened.kind !== 'open') return;
  assert.equal(encode(reopened.world().state as never), saved);
  const round = reopened.elapsed({ ...departure, from: 3600, until: 3700 });
  assert.equal(round.kind, 'saved');
  if (round.kind !== 'saved') return;
  const decision = round.decision as DecisionResult;
  assert.equal(decision.kind, 'accepted');
  if (decision.kind !== 'accepted') return;
  assert.deepEqual(decision.events, []);
  assert.ok(!decision.delta.ops.some((op) => op.op === 'resource.adjust'));
  const after = reopened.world();
  assert.deepEqual(after.state.rng, [1, 2, 3, 4]);
  assert.equal(level(after, after.body, resourceRef(after, 'hp')), 10);
  assert.equal(level(after, rat(after), resourceRef(after, 'hp')), 6);
  assert.equal(Object.values(after.state.encounters!)[0].status, 'closed');
  assert.equal(after.state.jobs![pending.job_id].status, 'completed');
  coldReopen(path, artifact);
});

// Breaks: a fight that starts because time brought the attacker (disposition.attacks_on_arrival, loka-hcnlh.184.35)
// commits a save that cold reopen rejects, or one whose first round never comes due.
test('one who walks in and attacks as time passes leaves a save that opens, mid-fight', (t) => {
  const content = structuredClone(bundle.value);
  content.calendar.start = 3550;
  const { entry } = content;
  const name = ref(fresh, 'npc', 'cellar_rat_1');
  Object.assign(content.npcs[name], {
    daily_schedule: { '1': entry },
    disposition: {
      hostile: { op: 'all', items: [] },
      engage: content.npcs[name].name,
      attacks_on_arrival: true,
    },
  });
  const artifact = bundled(content);
  const dir = mkdtempSync(join(tmpdir(), 'loka-walk-in-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'save.db');
  const open = () => {
    const cartridge = cartridgeOf(artifact);
    const initial = newWorld(cartridge, fresh.context, [1, 2, 3, 4]);
    const host = elapsedHost(path, { wall: 10000, mono: 0 }, artifact);
    const releases = [{ fresh: initial, content_hash: artifact.sha256 }] as const;
    const story = openStory(host.db, releases, host.host);
    if (story.kind !== 'open') throw new Error(JSON.stringify(story));
    return { ...host, story };
  };
  const p = open();
  const pass = (s: typeof p.story, from: number, until: number) =>
    s.elapsed({ expected_run_id: s.runId(), from, until });
  assert.equal(pass(p.story, 3550, 3600).kind, 'saved');
  const fight = engaged(p.story.world(), fresh.body);
  assert.equal(fight?.row.npc_id, rat(p.story.world()));
  p.sql.close();
  const q = open();
  t.after(() => q.sql.close());
  assert.equal(engaged(q.story.world(), fresh.body)?.id, fight!.id);
  const due = q.story.world().state.jobs![fight!.row.job_id]!.due_time;
  assert.equal(pass(q.story, 3600, due).kind, 'saved');
  assert.equal(q.story.world().state.jobs![fight!.row.job_id]!.status, 'completed');
});

// Breaks (loka-hcnlh.184.43): time spent with the app closed or hidden opens a fight the player is not there for, also
// when it is settled over several pulses; or, the player back, one who walks in no longer attacks.
test('one who walks in while the player is away starts no fight; back in play, one does', (t) => {
  const content = structuredClone(bundle.value);
  content.calendar.start = 3550;
  const { entry } = content;
  const rate = content.manifest.time_policy.rate;
  content.manifest.time_policy.recap_after_minutes = 1; // so a reopened game's first pulse is the test's own
  const elsewhere = { ...entry, key: 'drowned_lantern' };
  const [name, other] = ['cellar_rat_1', 'cellar_rat_2'].map((k) => ref(fresh, 'npc', k));
  Object.assign(content.npcs[name!], {
    daily_schedule: { '1': entry, '2': elsewhere, '3': entry, '4': elsewhere, '20': entry },
    disposition: {
      hostile: { op: 'all', items: [] },
      engage: content.npcs[name!].name,
      attacks_on_arrival: true,
    },
  });
  // Another, harmless, moves each hour: a long absence takes more than one pulse to settle.
  content.npcs[other!].daily_schedule = Object.fromEntries(
    Array.from({ length: 24 }, (_, h) => [
      h,
      h % 2 ? elsewhere : { ...entry, key: 'lantern_cellar' },
    ]),
  );
  const artifact = bundled(content);
  const dir = mkdtempSync(join(tmpdir(), 'loka-away-'));
  t.after(() => rmSync(dir, { recursive: true }));
  let n = 0;
  const begin = () => {
    const path = join(dir, `${++n}.db`);
    const p = elapsedHost(path, { wall: 10000, mono: 0 }, artifact);
    const pass = (seconds: number, pulse: 'active' | 'resume' | 'pause') => {
      p.clock.wall += (seconds * 1000) / rate;
      p.clock.mono += (seconds * 1000) / rate;
      return p.game.pulse(pulse).kind;
    };
    return { ...p, path, pass };
  };
  const met = (game: ReturnType<typeof begin>['game']) => {
    const { view } = game.view();
    return [view.entities.some((e) => e.id === rat(fresh)), !!view.combat];
  };
  const here = begin();
  here.pass(100, 'active');
  assert.deepEqual(met(here.game), [true, true], 'the control: in play he attacks');
  here.sql.close();

  const hidden = begin();
  hidden.pass(100, 'resume');
  assert.deepEqual(met(hidden.game), [true, false], 'the app was hidden');
  hidden.pass(3600, 'active');
  assert.deepEqual(met(hidden.game), [false, false]);
  hidden.pass(3600, 'active');
  assert.deepEqual(met(hidden.game), [true, true], 'back in play');
  hidden.sql.close();
  coldReopen(hidden.path, artifact);

  const closed = begin();
  closed.sql.close();
  const wall = 10000 + (100 * 1000) / rate;
  const again = elapsedHost(closed.path, { wall, mono: 0 }, artifact);
  again.game.pulse('active');
  assert.deepEqual(met(again.game), [true, false], 'the app was closed');
  again.sql.close();

  const long = begin();
  assert.equal(long.pass(20 * 3600, 'resume'), 'catching_up');
  for (let i = 0; i < 4; i++) long.pass(1, 'pause');
  assert.equal(long.game.view().view.time, 3550 + 20 * 3600 + 4);
  assert.deepEqual(met(long.game), [true, false], 'the rest of a long absence');
  long.sql.close();
  coldReopen(long.path, artifact);

  const cut = begin();
  assert.equal(cut.pass(20 * 3600, 'resume'), 'catching_up');
  cut.sql.close();
  const rest = elapsedHost(cut.path, { wall: cut.clock.wall, mono: 0 }, artifact);
  for (let i = 0; i < 4; i++) rest.game.pulse('active');
  assert.equal(rest.game.view().view.time, 3550 + 20 * 3600);
  assert.deepEqual(met(rest.game), [true, false], 'closed again before it was settled');
  rest.sql.close();
});

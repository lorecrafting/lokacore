// A due job's reaction that faults is dropped alone and recorded (docs/system/protocol.md, Budgets), through the
// real driver and a reopened save. Each hour on the ferry world: `brim` alone writes the 4,096 operations
// one reaction may; `toll` counts itself and emits `tolled` twice; `glut` (one operation too many), `heard` and `rotten`
// (its sum overflows) answer each.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import {
  bundled,
  dropped as taken,
  elapsedBundle,
  elapsedHost,
} from './__tests__/elapsed-host.test.ts';

const F = 'ferry_sampler@0.0.1';
const ref = (kind: string, key: string) => ({
  cartridge_id: 'ferry_sampler',
  cartridge_version: '0.0.1',
  kind,
  key,
});
const add = (key: string) => ({ op: 'fact.adjust', fact: ref('fact', key), amount: 1 });

function troubled(real = true) {
  const c = JSON.parse(elapsedBundle().canonical);
  if (!real) delete c.manifest.time_policy;
  c.manifest.requires.capabilities.reaction = c.lock.capabilities.reaction = 1;
  const hour = { event: 'clock_hour' };
  const tolled = { event: 'custom_event', custom: 'tolled' };
  const emit = { op: 'event.emit', event: 'tolled' };
  const same = { op: 'fact.assign', fact: ref('fact', 'brim'), value: 1 };
  const rules = {
    brim: [hour, [add('brim'), ...Array(4095).fill(same)]],
    glut: [tolled, Array(4097).fill(add('glut'))],
    heard: [tolled, [add('heard')]],
    rotten: [tolled, [add('rotten'), add('full')]],
    toll: [hour, [add('toll'), emit, emit]],
  };
  c.reactions = {};
  const count = (key: string, value: object) => {
    const value_type = { type: 'int', default: 0, minimum: 0, maximum: 10_000, ...value };
    const fact = { version: 1, key, meaning: 'a count', scopes: ['instance'], value_type };
    c.facts[`${F}:fact/${key}`] = fact;
  };
  count('full', { default: 2 ** 53 - 1, maximum: 2 ** 53 - 1 }); // the greatest integer
  for (const [key, [on, steps]] of Object.entries(rules)) {
    count(key, {});
    c.reactions[`${F}:reaction/${key}`] = { key, on, steps };
  }
  return bundled(c);
}

// Breaks: such a fault stops the tick (time stays at 18:00 for good), or takes along the job's own work, its next
// run or its other reactions; the job's own work counts against its first reaction; what the dropped one wrote
// stays; it is tried again on the hour's second event; it goes unrecorded, without its limit or on the revision it
// made; or a reopened save differs, or drops it again before it is due again.
test('a reaction that faults at each hour is dropped and recorded, and time goes on after a reopen', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-dropped-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'save.db');
  const bundle = troubled();
  const open = (clock?: { wall: number; mono: number }) => {
    const p = elapsedHost(path, clock, bundle);
    const state = () => p.game.world().state;
    const facts = () =>
      Object.fromEntries(
        Object.entries(state().facts ?? {}).map(([k, v]) => [JSON.parse(k).fact.key, v]),
      );
    const hours = () => {
      const jobs = Object.values(state().jobs!).filter((j) => j.job.key === 'clock_hour');
      return jobs.map((j) => [j.due_time, j.status]);
    };
    const records = () => {
      const rows = p.sql.prepare('SELECT record FROM observation').all();
      const all = rows.map((r) => JSON.parse(String(r.record)));
      return all.filter((r) => r.event === 'evaluation.delivery_dropped');
    };
    const advance = () => {
      p.clock.wall += 80_000; // 4,000 game seconds
      p.clock.mono += 80_000;
      let status = p.game.pulse('active');
      for (let i = 0; i < 5 && status.kind === 'catching_up'; i++) status = p.game.pulse('drain');
      assert.equal(status.kind, 'ready');
    };
    return { ...p, state, facts, hours, records, advance };
  };
  const said = (rs: ReturnType<ReturnType<typeof open>['records']>) =>
    rs.map(({ data: { job_id: _, ...data } }) => data);
  const at = (due_time: number) => [
    { due_time, rule: 'glut', code: 'budget_exceeded', limit: 'operations' },
    { due_time, rule: 'rotten', code: 'evaluator_error' },
  ];

  const p = open();
  p.game.pulse('active');
  const isHour = ([, j]: [string, any]) => j.job.key === 'clock_hour';
  const due = Object.entries(p.state().jobs!).find(isHour)![0];
  p.advance(); // 18:00 to 19:06:40
  assert.deepEqual([p.state().clock, p.facts()], [68_800, { brim: 1, toll: 1, heard: 2 }]);
  assert.deepEqual(p.hours().at(-1), [72_000, 'pending']);
  const records = p.records();
  assert.deepEqual(said(records), at(68_400));
  for (const r of records) {
    assert.deepEqual(validate('ObservationRecord', r), []);
    assert.equal(r.data.job_id, due);
    const own = p.sql.prepare('SELECT revision FROM receipt WHERE invocation_id = ?');
    assert.equal(own.get(r.ids.command_id)?.revision, r.ids.revision + 1); // decided on the one before
  }
  const live = p.state();
  p.sql.close();

  const q = open(p.clock);
  q.game.pulse('active');
  assert.deepEqual([q.state(), q.records().length], [live, 2]);
  q.advance(); // to 20:13:20
  assert.deepEqual([q.state().clock, q.facts()], [72_800, { brim: 1, toll: 2, heard: 4 }]);
  assert.deepEqual(said(q.records()), [...at(68_400), ...at(72_000)]);
  assert.equal(taken.splice(0).length, 4); // the host's check at the file's end
  q.sql.close();
});

// Breaks: a press that waits past such an hour is refused, or drops the reaction unrecorded.
test('a wait past such an hour goes on and records what it dropped', () => {
  const { game, sql } = elapsedHost(undefined, undefined, troubled(false));
  const input = { until: 68_400 };
  assert.equal(game.invoke({ action_key: 'wait' as never, target_ids: [], input }).kind, 'saved');
  const rows = sql.prepare('SELECT record FROM observation').all();
  const all = rows.map((r) => JSON.parse(String(r.record)));
  const dropped = all.filter((r) => r.event === 'evaluation.delivery_dropped');
  assert.deepEqual(
    [game.world().state.clock, dropped.map((r) => r.data.rule)],
    [68_400, ['glut', 'rotten']],
  );
  assert.equal(taken.splice(0).length, 2);
});

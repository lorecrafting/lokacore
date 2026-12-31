import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ref, shoo } from '../../../kernel/ts/test/deer_fixture.ts';
import type { DecisionResult } from '../../../kernel/ts/src/contracts.gen.ts';
import { newWorld } from '../../../kernel/ts/src/index.ts';
import { openStory } from './authority.ts';
import { level, resourceRef } from '../../../kernel/ts/src/mechanics/resource.ts';

// The crow always hits back and every hit opens an inline C5 bleed; the player always misses.
function bleeding(c: any) {
  const effect = shoo.ref('bleed', 'bleeding');
  // C5 bleed compiles only beside skill@1 and food@1 (lib/loka/content/bleed.ex).
  for (const caps of [c.manifest.requires.capabilities, c.lock.capabilities])
    for (const k of ['bleed', 'skill', 'food']) caps[k] = 1;
  c.npcs[ref('npc', 'crow')].hp = { gain: 0, maximum: 10, minimum: 0, start: 10 };
  c.npcs[ref('npc', 'willow_deer')].hp = { gain: 0, maximum: 2, minimum: 0, start: 2 };
  c.resources[ref('resource', 'hp')].gain = 0; // no regen at 68400, so HP counts only hits and ticks
  c.bleeds = {
    [ref('bleed', 'bleeding')]: {
      key: 'bleeding',
      duration: 300,
      tick_every: 100,
      hp_loss: 1,
      narration: Object.fromEntries(
        ['applied', 'expired', 'refreshed', 'tick'].map((k) => [k, 'combat.npc_hit']),
      ),
    },
  };
  // Only a hound-role member opens a bleed (bleed/shared.ts wound): a bundle without member_role, the crow's.
  c.npcs[ref('npc', 'crow')].attack = {
    chance: 100,
    damage_min: 1,
    damage_max: 1,
    on_positive_hit: { effect },
  };
}
const id = (n: number) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
function journey(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-deer-bleed-'));
  const path = join(dir, 'save.db');
  let sql = new DatabaseSync(path);
  t.after(() => {
    sql.close();
    rmSync(dir, { recursive: true });
  });
  const db = {
    execSync: (q: string) => sql.exec(q),
    runSync: (q: string, ...p: any[]) => sql.prepare(q).run(...p),
    getFirstSync: (q: string, ...p: any[]) => sql.prepare(q).get(...p) ?? null,
    getAllSync: (q: string, ...p: any[]) => sql.prepare(q).all(...p),
    isInTransactionSync: () => sql.isTransaction,
  };
  const loaded = shoo.load(bleeding);
  assert.ok(loaded.ok, JSON.stringify(loaded));
  const fresh = newWorld(loaded.cartridge as never, id(100) as never, [1, 2, 3, 4]);
  const releases = [{ fresh, content_hash: shoo.bundle(bleeding).sha256 }] as const;
  let n = 9000;
  const host = { kernel_version: `loka-kernel@${'0'.repeat(40)}`, newId: () => id(++n) };
  const open = () => openStory(db as never, releases, host);
  const initial = open();
  assert.equal(initial.kind, 'open');
  if (initial.kind !== 'open') throw Error('initial open');
  let story = initial;
  const invoke = (n: number, action_key: string, input: object = {}, target_ids: string[] = []) => {
    const r = story.invoke({
      invocation_id: id(n),
      actor_id: story.world().character,
      action_key,
      input,
      target_ids,
    } as never);
    assert.equal(r.kind, 'saved', JSON.stringify(r));
    if (r.kind === 'saved')
      assert.equal((r.decision as unknown as DecisionResult).kind, 'accepted', JSON.stringify(r));
  };
  const tick = (until: number) => {
    const r = story.elapsed({
      expected_run_id: story.runId(),
      from: story.world().state.clock,
      until,
    });
    assert.equal(r.kind, 'saved', JSON.stringify(r));
    if (r.kind === 'saved')
      assert.equal((r.decision as unknown as DecisionResult).kind, 'accepted', JSON.stringify(r));
    if (r.kind !== 'saved') throw Error('elapsed not saved');
    return r.decision as unknown as DecisionResult;
  };
  const reopen = () => {
    sql.close();
    sql = new DatabaseSync(path);
    return open();
  };
  invoke(1, 'move', { direction: 'west' });
  tick(67950);
  const w = story.world();
  const crow = Object.entries(w.state.created ?? {}).find(
    ([member, origin]) =>
      origin.origin.kind === 'spawned' &&
      origin.origin.role === 'hunter' &&
      w.state.containers[member] === w.state.containers[w.body],
  )![0];
  invoke(2, 'attack', {}, [crow]);
  for (const at of [68100, 68200, 68250, 68300]) tick(at);
  const before = reopen();
  assert.equal(before.kind, 'open');
  if (before.kind !== 'open') throw Error('before interleaving');
  story = before;
  const jobs: Record<string, any> = { ...story.world().state.jobs };
  const result = tick(68400);
  if (result.kind === 'accepted')
    for (const op of result.delta.ops) if (op.op === 'job.schedule') jobs[op.job_id] = op;
  return { path, jobs, sql: () => sql, story, result, reopen, invoke, tick };
}

// Break: deer recovery mistakes a legal round/bleed group resumed after unrelated population jobs for a sight handoff.
test('real SQLite reopens a lawful interleaved round, population and bleed receipt', (t) => {
  const p = journey(t);
  assert.equal(p.result.kind, 'accepted');
  if (p.result.kind !== 'accepted') return;
  const { jobs } = p; // before this advance, and those it made
  const completed = p.result.delta.ops
    .filter((op) => op.op === 'job.complete')
    .map((op) => ({
      group: op.writer_group,
      kind: jobs[op.job_id].bleed_body_id ? 'bleed' : jobs[op.job_id].job.key,
    }));
  // The bleed joins the crow's round group after unrelated population jobs of the same advance.
  const bleed = completed.findIndex((c) => c.kind === 'bleed');
  const group = completed[bleed]!.group;
  const round = completed.findIndex((c) => c.group === group);
  assert.ok(round < bleed, JSON.stringify(completed));
  assert.ok(
    completed.slice(round + 1, bleed).some((c) => c.group !== group && c.kind === 'willow_deer'),
    JSON.stringify(completed),
  );
  const opened = p.reopen();
  assert.equal(opened.kind, 'open');
  if (opened.kind !== 'open') return;
  assert.equal(opened.world().state.clock, 68400);
  // 10 HP less three crow hits (68100, 68250, 68400) and three bleed ticks (68200, 68300, 68400).
  assert.equal(level(opened.world(), opened.world().body, resourceRef(opened.world(), 'hp')), 4);
  // Two invocations (move, attack) and six elapsed advances.
  assert.equal(p.sql().prepare('SELECT count(*) AS n FROM receipt').get()!.n, 8);
});

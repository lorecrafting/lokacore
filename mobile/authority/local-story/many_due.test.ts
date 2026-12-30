// Many timers due at one instant, through the real driver and a reopened save (mechanics.md,
// schedule@1). The ferry world's one routine and `n - 1` hourly restocks, all due 19:00.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { bundled, elapsedBundle, elapsedHost } from './__tests__/elapsed-host.test.ts';

const F = 'ferry_sampler@0.0.1';
const ref = (kind: string, key: string) => ({
  cartridge_id: 'ferry_sampler',
  cartridge_version: '0.0.1',
  kind,
  key,
});
const at = (key: string) => ({ in: 'room', room: ref('room', key) });

function timers(n: number) {
  const c = JSON.parse(elapsedBundle().canonical);
  c.replenish = {};
  for (let i = 1; i < n; i++) {
    const key = `sack_${i}`;
    c.items[`${F}:item/${key}`] = {
      ...c.items[`${F}:item/lantern`],
      key,
      location: at('ferry_landing'),
    };
    c.replenish[`${F}:replenish/${key}`] = {
      key,
      items: [ref('item', key)],
      from: at('ferry_landing'),
      to: at('village_green'),
      cap: 1,
      count: 1,
      every: 3600,
    };
  }
  return bundled(c);
}

// Breaks: a due job's own next run spends `created_jobs`, so 65 jobs of one instant fault at every
// tick and time never moves again; or the count that does bind (`pending_jobs`, 1,024) is
// off by one, or a save past it reopens without its timers. Over it time stays, as nothing may run
// a part of an instant: the compiler refuses such a world (TIMERS_CROWDED).
for (const [n, moves] of [
  [65, true],
  [1023, true],
  [1024, true],
  [1025, false],
] as const)
  test(`${n} timers due at one instant ${moves ? 'all run' : 'fault'}, and the save reopens`, (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'loka-many-due-'));
    t.after(() => rmSync(dir, { recursive: true }));
    const path = join(dir, 'save.db');
    const bundle = timers(n);
    const p = elapsedHost(path, undefined, bundle);
    p.game.pulse('active');
    p.clock.wall += 80_000; // 4,000 game seconds from 18:00
    p.clock.mono += 80_000;
    let status = p.game.pulse('active');
    for (let i = 0; i < 5 && status.kind === 'catching_up'; i++) status = p.game.pulse('drain');
    assert.equal(status.kind, moves ? 'ready' : 'fault');
    p.sql.close();

    const q = elapsedHost(path, p.clock, bundle);
    const { state, roomIds, entityIds } = q.game.world();
    assert.equal(state.clock, moves ? 68_800 : 64_800);
    const pending = Object.values(state.jobs!).filter((j) => j.status === 'pending');
    assert.equal(pending.length, n);
    const green = roomIds[`${F}:room/village_green`];
    const moved = Object.entries(entityIds).filter(
      ([key, id]) => key.includes('item/sack_') && state.containers[id!] === green,
    );
    assert.equal(moved.length, moves ? n - 1 : 0);
    q.sql.close();
  });

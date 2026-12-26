// A fight in a world that had none, once Build's Fights is added (docs/system/book-ui.md "World settings"), played as the
// host does: time passes at the world's own rate, and a world without a clock stands still.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { newWorld, step } from '../src/index.ts';
import { engaged } from '../src/mechanics/combat/shared.ts';
import type { Cartridge } from '../src/runtime/decision.ts';
import { command, elapsed } from './combat_fixture.ts';
import { cartridgeOf, ctx, reload } from './harness.ts';

const cwd = fileURLToPath(new URL('../../../', import.meta.url));
const mix = (...args: string[]) => execFileSync('mix', args, { cwd, stdio: 'pipe' });

// Breaks: a fight added in Build standing still for the player: Fights leaving the world without a clock (time_policy), so
// no round is ever due; or its numbers, words or pools leaving out something a round needs.
test('a fight in a new world with Fights added goes on by itself', () => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-fights-'));
  try {
    const [world, file] = [join(dir, 'mine'), join(dir, 'artifact.json')];
    mix('loka.new', 'cartridge', world);
    mix('loka.new', 'fights', 'body', world);
    mix('loka.new', 'npcs', 'foe', world);
    const npc = join(world, 'npcs/foe.json');
    const fights = {
      hp: { minimum: 0, maximum: 9, start: 9, gain: 0 },
      attack: { chance: 0, damage_min: 1, damage_max: 1 },
    };
    writeFileSync(npc, JSON.stringify({ ...JSON.parse(readFileSync(npc, 'utf8')), ...fights }));
    mix('loka.compile', world, file, '--allow-placeholders');
    const r = reload(cartridgeOf(readFileSync(file)));
    assert.ok(r.ok, JSON.stringify(r));
    let w = newWorld(r.cartridge as Cartridge, ctx('0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f'), [1, 2, 3, 4]); // prettier-ignore
    const { id, version } = w.cartridge.manifest;
    const target_id = w.entityIds[`${id}@${version}:npc/foe`]!;
    const hit = step(w, command(w, { type: 'attack', actor_id: w.character, target_id }), 1);
    assert.equal(hit.decision.kind, 'accepted', JSON.stringify(hit.decision));
    w = hit.world;
    assert.equal(engaged(w, w.body)!.row.round, 1);

    const rate = w.cartridge.manifest.time_policy?.rate ?? 0; // game seconds in a real one; a round is 150
    for (let real = 0; real < 3; real++) w = elapsed(w, w.state.clock + rate, 2 + real).world;
    assert.equal(engaged(w, w.body)!.row.round, 2);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

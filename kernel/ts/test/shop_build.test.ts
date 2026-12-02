// Build's Add shop on a real cartridge (loka-hcnlh.127): the prices sampler with the fishmonger's
// shop and resource_starts stripped, so she only holds basket, fish_a, fish_b, fish_c and pennies is
// a resource that never recovers (gain 0, start 20). The one seeded write must compile on its own,
// and the player (20 pennies) must buy its offer at price 1, the seeded buy.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { gameView, newWorld } from '../src/index.ts';
import type { Cartridge } from '../src/runtime/decision.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import { validate } from '../src/foundation/validate.ts';
import { contentGraph } from '../play/reach.ts';
import { added, stock } from '../play/card.ts';
import { cartridgeOf, commands, ctx, reload } from './harness.ts';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const S = 'prices_sampler@0.0.1';
const defs = JSON.parse(readFileSync(join(ROOT, 'schemas/source/defs.schema.json'), 'utf8')).$defs;

function compile(dir: string) {
  const file = join(dir, 'artifact.json');
  execFileSync('mix', ['loka.compile', join(dir, 'c'), file, '--allow-placeholders'], {
    cwd: ROOT,
    stdio: 'pipe',
  });
  const r = reload(cartridgeOf(readFileSync(file)));
  assert.ok(r.ok, JSON.stringify(r));
  return r.cartridge as Cartridge;
}

// Breaks: no offer seeded (the compiler refuses a shop without offers), the offer naming an item she
// does not hold (not stocked), no resource_starts for the paid resource (not funded), the held items
// read from the wrong edge (no offer, so no buy).
test('Add shop on an NPC that holds items: the one write compiles and the player buys its offer', () => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-shop-build-'));
  try {
    cpSync(join(ROOT, 'cartridges/prices_sampler'), join(dir, 'c'), { recursive: true });
    const npcFile = join(dir, 'c/npcs/fishmonger.json');
    const { shop: _, resource_starts: __, ...npc } = JSON.parse(readFileSync(npcFile, 'utf8'));
    writeFileSync(npcFile, JSON.stringify(npc));
    const before = contentGraph(compile(dir) as unknown as Parameters<typeof contentGraph>[0]);
    const resources = JSON.parse(readFileSync(join(dir, 'c/resources.json'), 'utf8')).resources;
    const items = stock(before.edges, `${S}:npc/fishmonger`);
    assert.deepEqual(items, ['basket', 'fish_a', 'fish_b', 'fish_c']);

    const doc = added(npc, 'shop', defs, 'source.NpcDefinition', 0, resources, items)!;
    writeFileSync(npcFile, JSON.stringify(doc));
    const w = newWorld(compile(dir), ctx('3d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e21'), [1, 2, 3, 4]);

    const monger = w.entityIds[`${S}:npc/fishmonger`]!;
    const view = gameView(w);
    assert.deepEqual(validate('GameView', view), []);
    assert.deepEqual(view.entities.find((x) => x.id === monger)!.shop![0].buy, {
      price: 1,
      available: true,
    });
    const r = commands('ffffffff-2020-4020-8020').send(w, {
      type: 'buy',
      item_id: w.entityIds[`${S}:item/basket`]!,
      provider_id: monger,
      quoted_price: 1,
    });
    assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
    assert.equal(level(r.world, r.world.body, resourceRef(r.world, 'pennies')), 19);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

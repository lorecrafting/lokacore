// Toolbox row W6 on the compiled variants sampler: entity text variants (status_active on the
// thing described, an hour window) and the npc_present leaf gating an opposed check on its NPC.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { gameView, INSTALLED, loadCartridge, newWorld, step, stepElapsed } from '../src/index.ts';
import type { Cartridge, World } from '../src/runtime/decision.ts';
import type { EntityId } from '../src/contracts.gen.ts';
import { elapsedCommandId } from '../src/foundation/id_source.ts';
import { key } from '../src/foundation/compose.ts';
import { encode } from '../src/foundation/canonical.ts';
import { detail, room } from '../play/text.ts';
import { resourceRef } from '../src/mechanics/resource.ts';
import { validate } from '../src/foundation/validate.ts';
import { noticeAction } from './notice_action.ts';
import { ctx } from './harness.ts';

const scratch = mkdtempSync(join(tmpdir(), 'loka-variants-'));
let artifact: Uint8Array;
try {
  const file = join(scratch, 'artifact.json');
  execFileSync('mix', ['loka.compile', 'cartridges/variants_sampler', file], {
    cwd: fileURLToPath(new URL('../../../', import.meta.url)),
    stdio: 'pipe',
  });
  artifact = readFileSync(file);
} finally {
  rmSync(scratch, { recursive: true });
}
const loaded = loadCartridge(artifact, INSTALLED);
assert.ok(loaded.ok, JSON.stringify(loaded));
const content = loaded.cartridge as Cartridge;
const C = 'variants_sampler@0.0.1';
const id = (w: World, kind: string, k: string) => w.entityIds[`${C}:${kind}/${k}`]!;
// The name and description the GameView shows for an entity in the player's room.
const shown = (w: World, kind: string, k: string) => {
  const e = gameView(w).entities.find((x) => x.id === id(w, kind, k));
  return e && [e.name, e.description];
};
let n = 0;
// A chain of bounded elapsed commands, each to the earliest pending job (status.test.ts wait).
function wait(w: World, seconds: number): World {
  const target = w.state.clock + seconds;
  while (w.state.clock < target) {
    n += 1;
    const until = Object.values(w.state.jobs ?? {})
      .filter((j) => j.status === 'pending')
      .reduce((t, j) => Math.min(t, j.due_time), target);
    const run_id = 'aaaaaaaa-0000-4000-8000-000000000016';
    const r = stepElapsed(
      w,
      {
        id: elapsedCommandId(run_id, w.context, w.state.clock, until) as never,
        world_context_id: w.context,
        payload: { type: 'elapsed', actor_id: w.character, run_id, from: w.state.clock, until },
      } as never,
      n,
    );
    assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
    w = r.world;
  }
  return w;
}
const shove = (w: World) => {
  n += 1;
  return step(
    w,
    {
      id: `dddddddd-6666-4666-8666-${String(n).padStart(12, '0')}` as never,
      world_context_id: w.context,
      payload: { actor_id: w.character, type: 'perform', action: 'shove' },
    } as never,
    n,
  ).decision;
};
const offered = (w: World) => noticeAction(gameView(w), 'shove')?.available === true;
const fresh = () => newWorld(content, ctx('0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f'), [1, 2, 3, 4]);

// Breaks: describe() not applied to an entity's name or description in the GameView, the
// described entity not passed as the target (status_active then never holds), status_active
// reading another holder or ignoring the status, or an item's variants not read.
test('Maud is bruised and the sword notched after the 07:00 raid; the guard sleeps before 06:00', () => {
  let w = fresh(); // 05:00
  assert.deepEqual(shown(w, 'npc', 'guard'), ['npc.guard.short_asleep', 'npc.guard.description']);
  assert.deepEqual(shown(w, 'npc', 'maud'), ['npc.maud.short', 'npc.maud.description']);
  assert.deepEqual(shown(w, 'item', 'sword'), ['item.sword.short', 'item.sword.description']);
  w = wait(w, 3600); // 06:00: awake
  assert.deepEqual(shown(w, 'npc', 'guard'), ['npc.guard.short', 'npc.guard.description']);
  w = wait(w, 7200); // 07:00 Maud walks into the raided yard, 08:00 back at the counter
  assert.deepEqual(shown(w, 'npc', 'maud'), ['npc.maud.short', 'npc.maud.description_bruised']);
  assert.match(room(content, w), /\nMaud wipes the counter\.\n/); // an NPC's room line has no variants
  assert.equal(
    detail(content, w, id(w, 'npc', 'maud') as EntityId),
    'Maud, bruised, wipes the counter.\n',
  );
  assert.deepEqual(shown(w, 'item', 'sword'), [
    'item.sword.short_notched',
    'item.sword.description',
  ]);
  // Breaks: the take line binding the plain short while the page shows the notched one.
  n += 1;
  const took = step(
    w,
    {
      id: `dddddddd-6666-4666-8666-${String(n).padStart(12, '0')}` as never,
      world_context_id: w.context,
      payload: { actor_id: w.character, type: 'take', item_id: id(w, 'item', 'sword') },
    } as never,
    n,
  ).decision;
  assert.equal(
    took.kind === 'accepted' && took.narration?.[0]?.bindings?.item,
    'item.sword.short_notched',
  );
});

// Breaks (loka-a3juf): a line of its own shown where it is not true: a thing carried off to another room or into the bag, a
// sleeper's or a fighter's day line, or a harvested thing's; a spawned creature with none as it roams, or with it under a mood; or a line its author wrote for the hour not shown first, or shown where no hour
// of theirs is.
test('an entity has its own line only where its author put it, and while it is so', () => {
  const [guard, maud, sword] = [`${C}:npc/guard`, `${C}:npc/maud`, `${C}:item/sword`];
  const line = (w: World, ref: string) =>
    gameView(w).entities.find((e) => e.id === w.entityIds[ref])?.room_line;
  const wake = (c: Cartridge) => newWorld(c, ctx('0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f'), [1, 2, 3, 4]); // prettier-ignore
  const [tavern, yard] = ['tavern', 'yard'].map((k) => fresh().roomIds[`${C}:room/${k}`]!);
  /** `ref` in room `at`, the player there too. */
  const both = (w: World, ref: string, at: EntityId) => {
    const containers = { ...w.state.containers, [w.entityIds[ref]!]: at, [w.body!]: at };
    return { ...w, state: { ...w.state, containers } } as World;
  };
  const w = fresh(); // 05:00
  assert.equal(line(w, sword), 'item.sword.room');
  assert.equal(line(w, guard), undefined, 'asleep by his name, he keeps no door');
  const when = { op: 'time_window', from: 0, to: 6 };
  const room_line_variants = [{ when, description: 'npc.guard.short_asleep' }];
  const npcs = { ...content.npcs, [guard]: { ...content.npcs![guard]!, room_line_variants } };
  const dozing = wake({ ...content, npcs } as Cartridge);
  assert.equal(line(dozing, guard), 'npc.guard.short_asleep');
  assert.ok(gameView(both(dozing, guard, yard)).entities.some((e) => e.id === w.entityIds[guard]));
  assert.equal(line(both(dozing, guard, yard), guard), undefined, 'the yard is no hour of his');
  // Breaks (review of #959): an hour's room, or a case's, forgotten among those its author puts it in.
  const yardRef = content.rooms![`${C}:room/yard`]!;
  const at = {
    cartridge_id: C.split('@')[0],
    cartridge_version: C.split('@')[1],
    kind: 'room',
    key: yardRef.key,
  };
  const cases = { 5: [{ room: at, when }] };
  for (const by of [{ daily_schedule: { 5: at } }, { daily_schedule: {}, schedule_cases: cases }]) {
    const him = { ...content.npcs![guard]!, room_line_variants, schedule_cases: undefined, ...by };
    const there = wake({ ...content, npcs: { ...content.npcs, [guard]: him } } as Cartridge);
    assert.equal(
      line(both(there, guard, yard), guard),
      'npc.guard.short_asleep',
      Object.keys(by).at(-1),
    );
  }
  const day = wait(w, 3600); // 06:00: awake
  assert.equal(line(day, guard), 'npc.guard.room');
  assert.equal(line(both(day, sword, yard), sword), undefined);
  assert.equal(
    line(both(day, maud, yard), maud),
    undefined,
    'her plain line is for where she starts',
  );
  assert.equal(line(both(day, sword, tavern), sword), 'item.sword.room', 'put back');
  const made = (of: World, ref: string) => {
    const created = { [of.entityIds[ref]!]: { origin: { kind: 'population' } } };
    return { ...of, state: { ...of.state, created } } as unknown as World;
  };
  assert.equal(line(made(w, sword), sword), undefined);
  assert.equal(line(made(both(day, guard, yard), guard), guard), 'npc.guard.room', 'as it roams');
  assert.equal(line(made(both(w, guard, yard), guard), guard), undefined, 'asleep');
  const row = { status: 'open', body_id: 'another', npc_id: day.entityIds[guard] };
  const fight = { ...day, state: { ...day.state, encounters: { x: row } } } as unknown as World;
  assert.equal(line(fight, guard), undefined, 'in a fight');
});

// Breaks (owner 2026-12-24: a line for each stop of a schedule): a line written for the yard shown elsewhere, or not shown
// there; drawn over a mood when it has no condition of its own; one with a condition not tried first; or the plain line
// lost where she starts.
test('a line written for one room is hers there, and only there', () => {
  const maud = `${C}:npc/maud`;
  const ids = fresh().roomIds;
  const [tavern, yard] = ['tavern', 'yard'].map((k) => ids[`${C}:room/${k}`]!);
  const [cartridge_id, cartridge_version] = C.split('@');
  const room = { cartridge_id, cartridge_version, kind: 'room', key: 'yard' };
  const noon = { room, when: { op: 'time_window', from: 12, to: 13 }, description: 'at.noon' };
  const line = (at: EntityId, extra = {}, first: object[] = []) => {
    const lines = {
      room_line_variants: [...first, noon, { room, description: 'at.yard' }],
      ...extra,
    };
    const npcs = { ...content.npcs, [maud]: { ...content.npcs![maud]!, ...lines } };
    const seed = ctx('0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f');
    const w = newWorld({ ...content, npcs } as Cartridge, seed, [1, 2, 3, 4]);
    const containers = { ...w.state.containers, [w.entityIds[maud]!]: at, [w.body!]: at };
    const now = { ...w, state: { ...w.state, containers } } as World;
    return gameView(now).entities.find((e) => e.id === w.entityIds[maud])?.room_line;
  };
  assert.equal(line(yard!), 'at.yard');
  assert.equal(line(tavern!), 'npc.maud.room');
  const always = { op: 'time_window', from: 0, to: 12 };
  assert.equal(line(yard!, {}, [{ ...noon, when: always }]), 'at.noon');
  const moody = { name_variants: [{ when: always, description: 'npc.maud.afraid' }] };
  assert.equal(line(yard!, moody), undefined, 'afraid, she does not hang the washing');
  // Breaks: the order the author wrote not kept, a line that names the room tried before one for every room above it.
  const named = { room: { ...room, key: 'tavern' }, description: 'at.tavern' };
  const all = { room_line_variants: [{ description: 'at.all' }, named] };
  assert.equal(line(tavern!, all), 'at.all');
});

// Breaks: npc_present ignoring the NPC's room (absent guard), its life (dead guard) or the actor's
// room, or the leaf reading the target detail instead of the named NPC.
test('the shove at the guard is offered only while the guard is in the taproom and alive', () => {
  let w = fresh(); // 05:00: the guard keeps the cellar door
  assert.equal(offered(w), true);
  assert.equal(shove(w).kind, 'accepted');
  w = wait(w, 7200); // 07:00: the guard sleeps in the bunkroom
  assert.equal(offered(w), false);
  assert.equal(shove(w).kind, 'rejected');
  w = wait(w, 3600); // 08:00: back at his post
  assert.equal(offered(w), true);
  const hp = key({
    kind: 'resource',
    resource: resourceRef(w, 'hp'),
    entity_id: id(w, 'npc', 'guard'),
  });
  const dead = {
    ...w,
    state: {
      ...w.state,
      resources: { ...w.state.resources, [hp]: { value: 0, at: w.state.clock } },
    },
  } as World;
  assert.equal(offered(dead), false);
  assert.equal(shove(dead).kind, 'rejected');
});

// Breaks (twin of test/loka/content_variants_test.exs): a status kind (loka-x6t.64) outside buff
// and debuff loads.
test('loader: a status kind is buff or debuff', () => {
  const source = JSON.parse(new TextDecoder().decode(artifact)).cartridge;
  assert.equal(source.statuses[`${C}:status/bruised`].kind, 'debuff');
  source.statuses[`${C}:status/bruised`].kind = 'neutral';
  const canonical = encode(source);
  const sha256 = createHash('sha256').update(canonical).digest('hex');
  const r = loadCartridge(
    new TextEncoder().encode(`{"cartridge":${canonical},"content_hash":"${sha256}"}`),
    INSTALLED,
  );
  assert.deepEqual(r.ok ? 'loaded' : [r.diagnostic.code, r.diagnostic.path], [
    'SCHEMA_VIOLATION',
    `.cartridge.statuses[${JSON.stringify(`${C}:status/bruised`)}].kind`,
  ]);
});

// Breaks: name words (loka-6qi) not copied to the EntityView, or kept while a short variant
// holds (they would then name the base short, not the variant the player reads).
test('the guard carries its name words only while its base short holds', () => {
  const words = { bare: 'npc.guard.short', article: 'the', plural: 'npc.guard.short' } as const;
  const npcs = { ...content.npcs } as Record<string, object>;
  npcs[`${C}:npc/guard`] = { ...npcs[`${C}:npc/guard`], words };
  const worded = { ...content, npcs } as Cartridge;
  let w = newWorld(worded, ctx('0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f'), [1, 2, 3, 4]);
  const of = (k: string) => gameView(w).entities.find((x) => x.id === id(w, 'npc', k))!;
  assert.equal(of('guard').words, undefined); // 05:00: short_asleep holds
  w = wait(w, 3600); // 06:00: awake, the base short
  assert.deepEqual(of('guard').words, words);
  assert.equal('words' in of('maud'), false);
  assert.deepEqual(validate('GameView', gameView(w)), []);
});

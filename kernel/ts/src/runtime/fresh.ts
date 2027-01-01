// size: allow 364, the names that keep a save's ids; the detail index; initial visible knowledge and an opening scene's line 1 join existing genesis before the first receipt; the clock-0 currency rows share genesis
import { record } from '../mechanics/knowledge/shared.ts';
import { apply } from './apply.ts';
import { assigned } from '../mechanics/fact.ts';
import { fact } from '../mechanics/scene/shared.ts';
// A fresh world from a loaded loka-cartridge-v2 artifact (03 §1, §3, §23; numeric profile,
// Initial world ids), split from runtime/world.ts, which re-exports newWorld.
import type { CharacterId, EntityId, ResourceSpec, WorldContextId } from '../contracts.gen.ts';
import type { DefinitionRef } from '../contracts.gen.ts';
import { initialPopulation } from '../mechanics/population/shared.ts';
import { initialLiquids } from '../mechanics/liquid/shared.ts';
import { key } from '../foundation/compose.ts';
import {
  refString,
  values,
  type Cartridge,
  type Detail,
  type Entity,
  type MintNamed,
  type World,
} from './decision.ts';
import { firstJobs } from '../mechanics/schedule/daily.ts';
import { id } from '../foundation/id_source.ts';
import type { RngState } from '../foundation/rng.ts';
import { cmp } from '../foundation/validate.ts';

export const NIL = '00000000-0000-0000-0000-000000000000';
/**
 * A fresh world: IdSource ids under the nil CommandId (ordinal 0 the player's CharacterId, 1 its
 * body entity, then each room in DefinitionRefString order, then each room's details in the same
 * room order and detail-key order, then each NPC, then each item, both in DefinitionRefString
 * order, then one job per NPC with a non-empty daily schedule, in the same NPC order, then one
 * slot holder per distinct item slot, in slot-key order: numeric profile, Initial world ids and
 * Slot holder ids), then one roomless consumed holder under food@1, each slot holder in the body with capacity 1 (finger 2) and not an entity, the body in the entry room, each NPC in its room and each item at
 * its location, the calendar's start time (0 without one), each NPC's first job pending at its
 * schedule's first listed hour strictly after that time (mechanics/schedule/daily.ts next; 04 §5.4: a job is
 * scheduled strictly later than now), each fact's default by its canonical DefinitionRef text
 * and no fact set but an opening scene's line 1 (scene@1). A world after 0 stores the body's resource rows at start (an unset legacy one
 * regenerates from 0); at clock 0 only opted (standing rate, no remainder) and currency rows.
 */
export function newWorld(cartridge: Cartridge, context: WorldContextId, seed: RngState): World {
  return startWorld(cartridge, context, seed).world;
}
/**
 * The fresh world at `clock` and the names of its ids, in ordinal order. A save keeps that list (`saved`): built
 * with it, a name keeps its place and so its id, and a new one goes to the end, whatever else the cartridge now
 * holds (numeric profile, Initial world ids).
 */
export function startWorld(
  cartridge: Cartridge,
  context: WorldContextId,
  seed: RngState,
  saved?: readonly string[],
  clock = cartridge.calendar?.start ?? 0,
) {
  const names = [...(saved ?? [])];
  const places = Object.fromEntries(names.map((name, i) => [name, i]));
  const mint = (ref: string) => {
    const name = ref.split(':').at(-1)!; // without the cartridge's id and version
    if (places[name] === undefined) {
      places[name] = names.length;
      names.push(name);
    }
    return id(context, NIL, places[name]);
  };
  const base = baseWorld(cartridge, context, seed, clock, mint);
  return { world: known(initialPopulation(base, mint, NIL as never, saved)), names };
}
function known(world: World): World {
  const { cartridge } = world;
  // scene@1 opening scene: play starts on its first line (mechanics.md scene@1).
  const opening = values(cartridge.scenes ?? {}).find(
    (s) => s.control === 'modal' && 'start' in s.on,
  );
  const ops = record(world, world.character, true, { n: 0 });
  if (opening)
    ops.push(
      ...assigned(
        world,
        world.character,
        { ops: [], position: 0, facts: {} }, // mutate-skip: only .ops of this accumulator is read
        { fact: fact(world, opening), value: 1 },
        'scene',
      ).ops,
    );
  if (!ops.length) return world;
  const applied = apply(world, ops);
  if ('fault' in applied) throw new Error('invalid initial knowledge');
  return applied.world;
}
function baseWorld(
  cartridge: Cartridge,
  context: WorldContextId,
  seed: RngState,
  clock: number,
  mint: MintNamed,
): World {
  const [character, body] = [mint('character') as CharacterId, mint('body') as EntityId];
  const refs = Object.keys(cartridge.rooms).sort(cmp);
  const roomIds = Object.fromEntries(refs.map((r) => [r, mint(r) as EntityId]));
  const details = roomDetails(cartridge, refs, roomIds, mint);
  const { entities, entityIds, containers, capacities } = place(cartridge, roomIds, mint);
  containers[body] = roomIds[refString(cartridge.entry)];
  const { liquids, liquidSpecs } = initialLiquids(cartridge, entities);
  const jobs = firstJobs(cartridge, clock, mint);
  const slots = holders(cartridge, mint);
  const consumed = cartridge.lock.capabilities.food ? (mint('consumed') as EntityId) : undefined;
  for (const [k, h] of Object.entries(slots)) [containers[h], capacities[h]] = [body, holds(k)];
  const { resources, entityResourceSpecs } = started(cartridge, body, clock, entities);
  const { fuelSpecs, fuel } = initialFuel(entities, clock);
  return {
    fuelSpecs,
    cartridge,
    context,
    character,
    body,
    rooms: Object.fromEntries(refs.map((r) => [roomIds[r], cartridge.rooms[r]])),
    roomIds,
    details,
    entities,
    entityIds,
    capacities,
    liquidSpecs,
    knownEntities: pinnedEntities(roomIds, details, entities, slots, body, character, consumed),
    ...staticSpecs(cartridge, roomIds, details, entityResourceSpecs),
    slots,
    ...(consumed && { consumed }),
    state: { clock, containers, rng: seed, ...written({ jobs, resources, fuel, liquids }) },
  };
}
function staticSpecs(
  cartridge: Cartridge,
  roomIds: World['roomIds'],
  details: World['details'],
  entityResourceSpecs: World['entityResourceSpecs'],
) {
  return {
    detailIds: Object.fromEntries(
      Object.entries(details).map(([id, d]) => [`${d.room}/${d.key}`, id as EntityId]),
    ),
    corpseTemplates: corpseTemplates(cartridge),
    populationSpecs: populationSpecs(cartridge, roomIds),
    entityResourceSpecs,
    ...defaults(cartridge),
  };
}

// A definition map's values by canonical DefinitionRef text, as composition reads them (the
// ResourceSpecs, each barrier's initial state).
const byRef = <D extends { key: string }, V>(
  c: Cartridge,
  kind: string,
  defs: Readonly<Record<string, D>> = {},
  value: (d: D) => V,
) =>
  Object.fromEntries(
    Object.values(defs).map((d) => {
      const { id: cartridge_id, version: cartridge_version } = c.manifest;
      return [key({ cartridge_id, cartridge_version, kind, key: d.key }), value(d)];
    }),
  );

// Each NPC, then each item, in DefinitionRefString order, with its minted id, its container (an
// NPC's room, an item's location) and its declared capacity.
function place(cartridge: Cartridge, roomIds: Readonly<Record<string, EntityId>>, mint: MintNamed) {
  const sorted = <T>(m?: Readonly<Record<string, T>>) =>
    Object.entries(m ?? {}).sort(([a], [b]) => cmp(a, b));
  const defs: [string, Entity][] = [
    ...sorted(cartridge.npcs)
      .filter(([, d]) => !d.spawn_template)
      .map(([r, { name, ...d }]): [string, Entity] => [r, { ...d, short: name, kind: 'npc' }]),
    ...sorted(cartridge.items)
      .filter(([, d]) => d.location.in !== 'template')
      .map(([r, { name, ...d }]): [string, Entity] => [r, { ...d, short: name, kind: 'item' }]),
  ];
  const entityIds = Object.fromEntries(defs.map(([r]) => [r, mint(r) as EntityId]));
  const ids = { ...roomIds, ...entityIds };
  const containers: Record<string, EntityId> = {};
  for (const [r, e] of defs) {
    const l = e.kind === 'item' ? e.location : { in: 'room' as const, room: e.room };
    if (l.in === 'template') continue;
    containers[entityIds[r]] =
      ids[refString(l.in === 'room' ? l.room : l.in === 'npc' ? l.npc : l.item)];
  }
  return {
    entities: Object.fromEntries(defs.map(([r, e]) => [entityIds[r], e])),
    entityIds,
    containers,
    capacities: Object.fromEntries(
      defs.flatMap(([r, e]) => {
        const capacity = e.kind === 'item' && e.container !== true ? 0 : e.capacity;
        return capacity === undefined ? [] : [[entityIds[r], capacity]];
      }),
    ),
  };
}

// A currency moved through a player's clock-0 row: a shop, service, transport, wage or dialogue payment.
const spent = (cartridge: Cartridge, k: string) =>
  Object.values(cartridge.npcs ?? {}).some((npc) => npc.shop?.resource.key === k) ||
  Object.values(cartridge.services ?? {}).some((offer) => offer.currency.key === k) ||
  Object.values(cartridge.transports ?? {}).some((t) => t.currency.key === k) ||
  cartridge.world?.group?.wage?.resource.key === k ||
  Object.values(cartridge.dialogues ?? {}).some((d) =>
    Object.values(d.choices).some((c) => (c.lesson_payment ?? c.payment)?.resource.key === k),
  );

// Birth resource rows by canonical target: player start values and explicitly authored NPC HP.
function started(cartridge: Cartridge, body: EntityId, clock: number, entities: World['entities']) {
  const { id: cartridge_id, version: cartridge_version } = cartridge.manifest;
  const resources = Object.fromEntries(
    Object.values(cartridge.resources ?? {})
      .filter(
        (s) =>
          (clock !== 0 || s.regen || spent(cartridge, s.key)) &&
          !Object.values(cartridge.services ?? {}).some(
            (service) => service.benefit.op === 'meal' && service.benefit.stock.key === s.key,
          ),
      )
      .map((s) => {
        const resource = { cartridge_id, cartridge_version, kind: 'resource', key: s.key };
        const row = {
          value: s.start,
          at: clock,
          ...(s.regen && { rate: s.regen.by_position.standing, remainder: 0 }),
        };
        return [key({ kind: 'resource', resource, entity_id: body }), row];
      }),
  );
  const entityResourceSpecs: Record<string, ResourceSpec> = {};
  for (const [entity_id, e] of Object.entries(entities)) {
    if (e.kind !== 'npc') continue;
    for (const [name, value] of Object.entries(e.resource_starts ?? {})) {
      const resource = { cartridge_id, cartridge_version, kind: 'resource', key: name };
      resources[key({ kind: 'resource', resource, entity_id })] = { value, at: clock };
    }
    if (!e.hp) continue;
    const resource = { cartridge_id, cartridge_version, kind: 'resource', key: 'hp' };
    const target = key({ kind: 'resource', resource, entity_id });
    entityResourceSpecs[target] = { key: 'hp' as ResourceSpec['key'], ...e.hp };
    resources[target] = { value: e.hp.start, at: clock };
  }
  return { resources, entityResourceSpecs };
}

// The sections that have rows: a world that writes none keeps its earlier state hash.
const written = (sections: Record<string, object>) =>
  Object.fromEntries(Object.entries(sections).filter(([, rows]) => Object.keys(rows).length));

function pinnedEntities(
  roomIds: World['roomIds'],
  details: World['details'],
  entities: World['entities'],
  slots: World['slots'],
  body: EntityId,
  character: CharacterId,
  consumed?: EntityId,
): World['knownEntities'] {
  return {
    ...Object.fromEntries(Object.keys(roomIds).map((r) => [roomIds[r], { kind: 'room' }])),
    ...Object.fromEntries(Object.keys(details).map((id) => [id, { kind: 'detail' }])),
    ...Object.fromEntries(
      Object.entries(entities).map(([id, e]) => [
        id,
        {
          kind: e.kind,
          ...(e.kind === 'item' && e.edible && { edible: true as const }),
          ...(e.kind === 'item' && e.bandage && { bandage: true as const }),
        },
      ]),
    ),
    ...Object.fromEntries(Object.values(slots).map((id) => [id, { kind: 'slot' }])),
    ...(consumed && { [consumed]: { kind: 'consumed' } }),
    [body]: { kind: 'body', owner_id: character },
  };
}
function corpseTemplates(cartridge: Cartridge): World['corpseTemplates'] {
  return cartridge.world?.death
    ? {
        [key(cartridge.world.death.player_corpse)]: 'player',
        [key(cartridge.world.death.npc_corpse)]: 'npc',
        ...Object.fromEntries(
          Object.values(cartridge.populations ?? {}).map((p) => [key(p.corpse), 'npc']),
        ),
      }
    : {};
}

function populationSpecs(
  cartridge: Cartridge,
  roomIds: World['roomIds'],
): World['populationSpecs'] {
  return Object.fromEntries(
    Object.entries(cartridge.populations ?? {}).map(([, plan]) => {
      const npc = cartridge.npcs![refString(plan.npc)]!;
      const member_role = plan.member_role ?? 'hunter';
      const ref = {
        cartridge_id: cartridge.manifest.id,
        cartridge_version: cartridge.manifest.version,
        kind: 'population',
        key: plan.key,
      } as DefinitionRef;
      return [
        key(ref),
        {
          [member_role]: plan.npc,
          loot: plan.item,
          member_role,
          corpse: plan.corpse,
          home: roomIds[refString(plan.home)],
          cap: plan.cap,
          hp: { key: 'hp' as ResourceSpec['key'], ...npc.hp! },
          plan,
        },
      ];
    }),
  );
}

function holders(cartridge: Cartridge, mint: MintNamed) {
  const keys = [...new Set(Object.values(cartridge.items ?? {}).flatMap((i) => i.slot ?? []))];
  return Object.fromEntries(keys.sort(cmp).map((k) => [k, mint(`slot/${k}`) as EntityId]));
}
// A slot holder's capacity: two fingers (toolbox row 3), one item in every other slot.
const holds = (slot: string) => (slot === 'finger' ? 2 : 1);

function roomDetails(
  cartridge: Cartridge,
  refs: string[],
  roomIds: World['roomIds'],
  mint: MintNamed,
) {
  const details: Record<string, Detail> = {};
  for (const r of refs)
    for (const [key, d] of Object.entries(cartridge.rooms[r].details ?? {}).sort(([a], [b]) =>
      cmp(a, b),
    ))
      details[mint(`${r}/${key}`)] = { ...d, room: roomIds[r], key };
  return details;
}

function initialFuel(entities: World['entities'], clock: number) {
  const fuelSpecs = Object.fromEntries(
    Object.entries(entities).flatMap(([i, e]) =>
      e.kind === 'item' && e.fuel ? [[i, e.fuel]] : [],
    ),
  );
  const fuel = Object.fromEntries(
    Object.entries(fuelSpecs).map(([i, spec]) => [
      i,
      { remaining: spec.initial, at: clock, lit: false },
    ]),
  );
  return { fuelSpecs, fuel };
}

function defaults(cartridge: Cartridge) {
  return {
    factDefaults: byRef(cartridge, 'fact', cartridge.facts, (f) => f.value_type.default),
    resourceSpecs: byRef(cartridge, 'resource', cartridge.resources, (s) => s),
    barrierInitial: byRef(cartridge, 'barrier', cartridge.barriers, (b) => b.initial),
    attributes: byRef(cartridge, 'attribute', cartridge.attributes, (a) => a.start),
  };
}

// status@1 (toolbox rows 1, G3): timed statuses on the player's body, an NPC or an item, one
// generation per holder/status pair; the tick job is unbound and finds its row by job id, so a
// stale one completes harmlessly.
// size: allow 329, one plan per cartridge read against live rows; row 16 pierces sits beside its one caller so skills.ts stays out of this cycle; item lines (y6yg.48)
import type {
  DefinitionRef,
  DeltaOp,
  EntityId,
  EventPayload,
  JobId,
  Key,
  Resistances,
  StatusDefinition,
  StatusRow,
  TextKey,
} from '../../contracts.gen.ts';
import { add } from '../../foundation/int.ts';
import { key } from '../../foundation/compose.ts';
import { actorOf, type Mint, refString, type World } from '../../runtime/decision.ts';
import { cmp } from '../../foundation/validate.ts';
import { HOLDERS } from '../../foundation/compose_status.ts';
import { living } from '../death/shared.ts';
// pierces lives here, its one caller: in skills.ts it closed skills -> policy -> status/shared
// (status/shared and attribute/shared already shared a cycle before row 16).
import { npcValue, value as attributeValue } from '../attribute/shared.ts';
import { level } from '../skill_level.ts';
import { settleMaxima } from '../resource.ts';

type Active = Extract<StatusRow, { active: true }>;

export const statusKey = (body: EntityId, status: DefinitionRef) =>
  key({ kind: 'status', body_id: body, status });

export const specOf = (world: World, status: DefinitionRef) =>
  world.cartridge.statuses?.[refString(status)];

export function currentStatus(world: World, body: EntityId, status: DefinitionRef) {
  const row = world.state.statuses?.[statusKey(body, status)];
  return row?.active ? (row as Active) : undefined;
}

type Known = { status: DefinitionRef; spec: StatusDefinition };
// A cartridge's definitions by the part of a row's key after its body, built once: reading the list
// on every sight check was half a sim run (loka-hcnlh.70). It holds no state; rows are read live.
const plans = new WeakMap<World['cartridge'], Map<string, Known>>();
/** Every active status on `body` with its definition, in canonical definition order. */
export function activeStatuses(world: World, body: EntityId, senses = false) {
  const own = `{"body_id":${JSON.stringify(body)},`;
  let plan = plans.get(world.cartridge);
  if (!plan) {
    const { id: cartridge_id, version: cartridge_version } = world.cartridge.manifest;
    const ref = { cartridge_id, cartridge_version, kind: 'status' as const };
    plan = new Map();
    for (const spec of Object.values(world.cartridge.statuses ?? {})) {
      const status = { ...ref, key: spec.key };
      plan.set(statusKey(body, status).slice(own.length), { status, spec });
    }
    plans.set(world.cartridge, plan);
  }
  return Object.entries(world.state.statuses ?? {})
    .filter(([at, row]) => row.active && at.startsWith(own))
    .sort(([a], [b]) => cmp(a, b))
    .flatMap(([at, row]) => {
      const known = plan.get(at.slice(own.length));
      if (!known || (senses && !known.spec.perception && !known.spec.concealment)) return [];
      return [{ ...known, row: row as Active }];
    });
}

export const endStatus = (
  body: EntityId,
  status: DefinitionRef,
  row: Active,
  writer_group: number,
): DeltaOp => ({
  op: 'status.transition',
  writer_group,
  body_id: body,
  status,
  expected: row,
  value: { active: false, generation: row.generation },
});

/**
 * A status whose `modifies` (row 2c) names an hp_max term and starts or ends on the player's body
 * moves that maximum, so hp settles first, at the world's clock (resource@1, as wear and remove do).
 */
export const settleFor = (
  world: World,
  body: EntityId,
  status: DefinitionRef,
  writer_group: number,
): DeltaOp[] => {
  const terms = world.cartridge.world?.derived?.hp_max?.terms ?? [];
  const moves = specOf(world, status)?.modifies?.some(({ attribute }) =>
    terms.some((t) => refString(t.attribute) === refString(attribute)),
  );
  return actorOf(world, body) !== undefined && moves
    ? settleMaxima(world).map((op) => ({ ...op, writer_group, at: world.state.clock }))
    : [];
};

/** End an active status by expiry or cure, settling a derived hp maximum first (row 2c). */
export const expire = (
  world: World,
  body: EntityId,
  status: DefinitionRef,
  row: Active,
  writer_group: number,
): DeltaOp[] => [
  ...settleFor(world, body, status, writer_group),
  endStatus(body, status, row, writer_group),
];

/** Status reader 2 emits status_applied only while a reaction listens for it (as W25's clock_hour). */
export const landing = (world: World) =>
  Object.values(world.cartridge.reactions ?? {}).some((r) => r.on.event === 'status_applied');

/**
 * The NPC or item instance `body` declares `status` immune (row G3); a created NPC or item copies
 * its template's list (runtime/created.ts).
 */
export const immune = (world: World, body: EntityId, status: DefinitionRef) =>
  !!world.entities[body]?.immune?.some((s) => refString(s) === refString(status));

/** `body` can hold a status: the player's body, a living NPC or an item (row G3). */
const holds = (world: World, body: EntityId) =>
  HOLDERS.includes(world.knownEntities[body]?.kind ?? '') && living(world, body);

/**
 * Apply or refresh `status` on `body` (a body, a living NPC or an item) at the world's clock; an
 * unknown or immune status, a dead NPC or another kind of entity changes nothing.
 */
// size: allow 47, a first application writes the row and schedules its job; a refresh writes only the end; a permanent one may tick (loka-rn3b); a consumable may set the duration (loka-kgd.209)
export function applyStatus(
  world: World,
  body: EntityId,
  status: DefinitionRef,
  writer_group: number,
  mint: Mint,
  duration?: number, // a consumable's own (loka-kgd.209), never on a permanent status (compiler)
): DeltaOp[] {
  const spec = specOf(world, status);
  if (!spec || !holds(world, body) || immune(world, body, status)) return [];
  const prior = world.state.statuses?.[statusKey(body, status)];
  const active = prior?.active ? (prior as Active) : undefined;
  const change = (value: StatusRow): DeltaOp => ({
    op: 'status.transition',
    writer_group,
    body_id: body,
    status,
    expected: prior ?? null,
    value,
  });
  const generation = (prior?.generation ?? 0) + 1;
  // A permanent status (row W8) has no end, and without a per_tick no tick or job (loka-rn3b);
  // it moves no hp_max, so its settle is empty.
  const permanent = spec.duration === 'permanent';
  const ticks = ticksOf(spec).length > 0;
  if (permanent && (active || !ticks)) return active ? [] : [change({ active: true, generation })];
  const now = world.state.clock;
  const ends_at = permanent ? undefined : add(now, duration ?? (spec.duration as number));
  // A repeat refreshes to the later end (loka-kgd.209); an earlier one changes nothing.
  if (active) return active.ends_at! > ends_at! ? [] : [change(refreshed(world, active, ends_at!))];
  const next_tick_at = ticks ? add(now, spec.tick_every) : ends_at!;
  const value = {
    active: true as const,
    generation,
    ...(ends_at !== undefined && { ends_at }),
    next_tick_at,
    job_id: mint() as JobId,
  };
  const job: DeltaOp = {
    op: 'job.schedule',
    writer_group,
    job_id: value.job_id,
    job: status,
    due_time: Math.min(next_tick_at, ends_at ?? Infinity),
  };
  return [...settleFor(world, body, status, writer_group), change(value), job];
}

/** A status's ticks: its `ticks` list, or its single `resource`/`per_tick` pair (loka-kgd.209). */
export const ticksOf = (spec: StatusDefinition) =>
  spec.ticks ??
  (spec.per_tick === undefined ? [] : [{ resource: spec.resource!, per_tick: spec.per_tick }]);

// A refresh writes only the end. Mid-advance a crossed sub-step (job.ts runStatus) has completed the
// row's job and left its tick stale; the drain carries the true tick, so the row holds the end.
const refreshed = (world: World, active: Active, ends_at: number): StatusRow =>
  world.state.jobs?.[active.job_id ?? '']?.status === 'completed'
    ? { ...active, ends_at, next_tick_at: ends_at }
    : { ...active, ends_at };

/**
 * Inactivate every active status on `body` at death, but a permanent one (row W8) on the same-body
 * return (`returning`); a cure goes through `cureOps`, which settles hp.
 */
export const clearStatuses = (
  world: World,
  body: EntityId,
  writer_group: number,
  returning = false,
): DeltaOp[] =>
  activeStatuses(world, body)
    .filter(({ spec }) => !returning || spec.duration !== 'permanent')
    .map(({ status, row }) => endStatus(body, status, row, writer_group));

/**
 * End each active status on `body` that `cures` lists, once however often listed (Eat, Drink), in
 * `writer_group` (a reaction's cure joins its holder's group, status reader 3).
 */
export function cureOps(
  world: World,
  body: EntityId,
  cures: readonly DefinitionRef[] = [],
  writer_group = 0,
) {
  const listed = new Set(cures.map(refString));
  return activeStatuses(world, body)
    .filter(({ status }) => listed.has(refString(status)))
    .flatMap(({ status, row }) => expire(world, body, status, row, writer_group));
}

/** Status reader 5: each resistance entry (a DamageKind or Tag) of `body`'s active statuses, summed. */
export function statusResistance(world: World, body: EntityId) {
  const specs = activeStatuses(world, body).map(({ spec }) => spec);
  return (entry: string) =>
    specs.reduce((sum, s) => add(sum, s.resistances?.[entry as keyof Resistances] ?? 0), 0);
}

// Status readers 6 and 8: `body`'s active statuses that declare a sense (loka-y6yg.23: only those,
// as sorting all of them ran per visibility check).
const sensed = (world: World, body: EntityId | undefined) =>
  body === undefined ? [] : activeStatuses(world, body, true).map(({ spec }) => spec);

/** Status reader 6: whether an active status on `body` declares the sight or hearing `sense`. */
export const perceives = (
  world: World,
  body: EntityId | undefined,
  sense: 'blind' | 'dark_sight' | 'see_invisible' | 'deaf',
) =>
  sensed(world, body).some((s) => s.perception?.sight === sense || s.perception?.hearing === sense);

/**
 * Status reader 8: whether `seer` fails to see `holder`: hidden, or invisible without see_invisible,
 * unless the status's `pierced_by` (row 16) lets the seer see through it.
 */
export const concealed = (world: World, holder: EntityId, seer: EntityId | undefined) =>
  sensed(world, holder).some(
    (s) =>
      (s.concealment === 'hidden' ||
        (s.concealment === 'invisible' && !perceives(world, seer, 'see_invisible'))) &&
      !(s.pierced_by && pierces(world, s.pierced_by, holder, seer)),
  );

/**
 * Status reader 7: the `movement` declarations of `body`'s active statuses, in definition order
 * (none read while no status declares one). Read by movement's fare and terrain admission.
 */
export function statusMovement(world: World, body: EntityId) {
  const declared = Object.values(world.cartridge.statuses ?? {}).some((s) => s.movement);
  return declared ? activeStatuses(world, body).flatMap(({ spec }) => spec.movement ?? []) : [];
}

/**
 * A status.apply or (status reader 3) status.cure step of a reaction or (row 29b) a spell on its
 * holders, once per holder and status, in the holder's one writer group this advance (job.ts
 * statusGroup). Only a first application (over no active row) is heard: it emits status_applied
 * (status reader 2) and its applied line on the actor's body, or (row G3) its opt-in observed line
 * on an NPC or item in the room that `sees`, or (loka-x6t.37) on the room itself, unlit or not; a
 * refresh while active is silent (row W25); a permanent one (row W8) has no job.
 */
export function statusStep(
  world: World,
  step: { op: 'status.apply' | 'status.cure'; status: DefinitionRef; duration?: number },
  on: readonly (EntityId | undefined)[],
  body: EntityId,
  group: number,
  { holders, applied }: { holders: Map<string, number>; applied: Set<string> },
  mint: Mint,
  emit: (payload: Extract<EventPayload, { type: 'status_applied' }>) => void,
  sees: (npc: EntityId) => boolean = () => false, // light's `visible`, passed in: light imports this module
) {
  const here = world.state.containers[body];
  const apply = step.op === 'status.apply';
  const out = { ops: [] as DeltaOp[], narration: [] as { key: TextKey }[] };
  for (const holder of on) {
    const once = `${holder}|${refString(step.status)}`;
    if (!holder || applied.has(once)) continue;
    applied.add(once);
    const joined = holders.get(holder) ?? group;
    const ops = apply
      ? applyStatus(world, holder, step.status, joined, mint, step.duration)
      : cureOps(world, holder, [step.status], joined);
    if (ops.length) holders.set(holder, joined); // a later status job on the holder joins it too
    out.ops.push(...ops);
    const first = apply && ops.some((o) => o.op === 'status.transition' && !o.expected?.active);
    if (first && landing(world))
      emit({ type: 'status_applied', body_id: holder, status: step.status });
    const label = specOf(world, step.status)?.narration[holder === body ? 'applied' : 'observed'];
    const kind = world.entities[holder]?.kind; // an NPC or (loka-y6yg.48) an item in the room
    const seen = (kind === 'npc' || kind === 'item') && world.state.containers[holder] === here;
    const told = kind === 'item' && out.narration.some((l) => l.key === label); // one line for a woodpile
    if (first && label && !told && (holder === body || holder === here || (seen && sees(holder))))
      out.narration.push({ key: label });
  }
  return out;
}

/**
 * Row 16: the seer's `attribute` (an NPC's declared value, a player's value) is greater than the
 * holder's `skill` level; a holder without a character (a hidden NPC) is never pierced. No draw.
 */
function pierces(
  world: World,
  { skill, attribute }: { skill: DefinitionRef; attribute: DefinitionRef },
  holder: EntityId,
  seer: EntityId | undefined,
) {
  const actor = actorOf(world, holder);
  if (actor === undefined || seer === undefined) return false;
  const player = actorOf(world, seer);
  const sees =
    player === undefined
      ? npcValue(world, seer, attribute)
      : attributeValue(world, player, attribute);
  return sees !== undefined && sees > level(world, actor, skill);
}

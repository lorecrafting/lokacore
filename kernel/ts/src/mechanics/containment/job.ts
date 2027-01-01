// Replenish (toolbox row 19b; docs/system/mechanics.md Replenish): a due job moves authored,
// conserved items from a reserve holder to a target holder up to a cap. Nothing is minted.
import {
  LIMITS,
  type DefinitionRef,
  type DeltaOp,
  type EntityId,
  type ItemLocation,
  type JobId,
} from '../../contracts.gen.ts';
import {
  accepted,
  entries,
  refString,
  type Cartridge,
  type JobRow,
  type Mint,
  type MintNamed,
  type Steps,
  type World,
} from '../../runtime/decision.ts';
import { cmp } from '../../foundation/validate.ts';
import { selected } from './stock.ts';

/** A fresh world's replenish jobs, in DefinitionRefString order, each first due at clock + every. */
export function firstReplenish(cartridge: Cartridge, clock: number, mint: MintNamed) {
  const { id: cartridge_id, version: cartridge_version } = cartridge.manifest;
  const jobs: Record<string, JobRow> = {};
  for (const [, r] of entries(cartridge.replenish ?? {}).sort(([a], [b]) => cmp(a, b))) {
    const job = { cartridge_id, cartridge_version, kind: 'replenish', key: r.key };
    jobs[mint(`job/replenish/${r.key}`)] = { job, due_time: clock + r.every, status: 'pending' };
  }
  return jobs;
}

// The compiler refuses a template location, so `at` names a room, an NPC or an item.
export const holder = (world: World, at: ItemLocation): EntityId =>
  at.in === 'room'
    ? world.roomIds[refString(at.room)]
    : world.entityIds[refString(at.in === 'npc' ? at.npc : (at as { item: DefinitionRef }).item)];

// The target's free room: its declared capacity less everything directly in it, whatever the
// item (as commerce/shared.ts), so a move never exceeds it; unbounded without a capacity.
export function free(world: World, to: EntityId, steps: Steps): number | 'budget_exceeded' {
  let left = world.capacities[to] ?? Infinity;
  if (left !== Infinity)
    for (const c of Object.values(world.state.containers)) {
      if (++steps.n > LIMITS.query_steps) return 'budget_exceeded';
      if (c === to) left--;
    }
  return left;
}

/** Sell's and a dialogue hand_over's admission: a holder at its capacity takes no more, as Give and Put refuse. */
export function fullRefused(world: World, to: EntityId, steps: Steps) {
  const left = free(world, to, steps);
  if (typeof left === 'string') return left;
  return left > 0 ? undefined : ('invalid_state' as const);
}

/**
 * One run at `at` (the due time, or a crossed step's): move up to `count` of the entry's items
 * from `from` to `to` until `to` holds `cap`, complete the job and schedule the next at
 * `at + every`; a next time the advance also crosses is returned as `next`, its own drain step.
 */
export function runReplenish(
  world: World,
  job_id: JobId,
  row: JobRow,
  mint: Mint,
  steps: Steps,
  at: number,
) {
  const ops = transfers(world, row.job, steps, () => 0);
  if (typeof ops === 'string') return { kind: 'fault', code: ops } as const;
  return regrid(
    world,
    job_id,
    row,
    mint,
    at + world.cartridge.replenish![refString(row.job)].every,
    ops,
  );
}

/**
 * Homestead hs-1: a reaction's replenish.run step, one run of the entry's move body and no job,
 * each item in the root command's group if the root moved it (`roots`; a status holder's group
 * is no container write), else an earlier write's group (row 41's join), else `group`. It reads
 * the containers as the rule's earlier `ops` leave them, so two refills never overfill a holder.
 */
export function replenishStep(
  world: World,
  key: DefinitionRef,
  group: number,
  steps: Steps,
  ops: readonly DeltaOp[],
  holders: Map<string, number>,
  roots?: ReadonlyMap<string, number>,
) {
  const containers = { ...world.state.containers };
  for (const o of ops) if (o.op === 'entity.transfer') containers[o.entity_id] = o.destination_id;
  const now = { ...world, state: { ...world.state, containers } };
  return transfers(now, key, steps, (item) => {
    const writer_group = roots?.get(item) ?? holders.get(item) ?? group;
    holders.set(item, writer_group);
    return writer_group;
  });
}

/** Each item a decision's ops move, with that op's writer group (hs-1: the root command's). */
export const moverGroups = (ops: readonly DeltaOp[]) =>
  new Map(ops.flatMap((o) => (o.op === 'entity.transfer' ? [[o.entity_id, o.writer_group]] : [])));

// One run of entry `key`'s move body as transfers, each in the writer group `groupOf` gives it.
function transfers(
  world: World,
  key: DefinitionRef,
  steps: Steps,
  groupOf: (item: EntityId) => number,
): DeltaOp[] | 'budget_exceeded' {
  const r = world.cartridge.replenish![refString(key)];
  const moved = moves(world, key, steps);
  if (typeof moved === 'string') return moved;
  const [source_id, destination_id] = [holder(world, r.from), holder(world, r.to)];
  return moved.map((entity_id) => ({
    op: 'entity.transfer',
    writer_group: groupOf(entity_id),
    entity_id,
    source_id,
    destination_id,
  }));
}

// The items one run of entry `key` moves now: up to `count`, until the target holds `cap`.
function moves(world: World, key: DefinitionRef, steps: Steps) {
  const r = world.cartridge.replenish![refString(key)];
  const [from, to] = [holder(world, r.from), holder(world, r.to)];
  const held = selected(world, r.items, to, Infinity, steps);
  if (typeof held === 'string') return held;
  const space = free(world, to, steps);
  if (typeof space === 'string') return space;
  const room = Math.max(0, Math.min(r.cap - held.length, space));
  return selected(world, r.items, from, Math.min(r.count, room), steps);
}

/** The items a due replenish run will move, whose earlier writer's group it joins (row 41). */
export function replenishMovers(world: World, row: JobRow): EntityId[] {
  const moved = moves(world, row.job, { n: 0 });
  return typeof moved === 'string' ? [] : moved;
}

/**
 * Accept a fixed-grid job's run (replenish, row 22b's wage): complete a pending row and schedule
 * the next at `due_time`; a `due_time` the advance also crosses is returned as `next` instead.
 */
export function regrid(
  world: World,
  job_id: JobId,
  row: JobRow,
  mint: Mint,
  due_time: number,
  ops: DeltaOp[],
) {
  if (row.status === 'pending') ops.push({ op: 'job.complete', writer_group: 0, job_id });
  const crossed = due_time <= world.state.clock;
  if (!crossed)
    ops.push({
      op: 'job.schedule',
      writer_group: 0,
      job: row.job,
      due_time,
      job_id: mint() as JobId,
    });
  const ran = accepted<never>(world, 'job_ran', ops, []);
  return crossed ? { ...ran, next: due_time } : ran;
}

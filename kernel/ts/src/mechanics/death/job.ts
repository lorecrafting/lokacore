// death@1 corpse decay (owner decision 2026-11-02): items spill to the room, the corpse leaves play;
// and the player's waking (loka-czoln, docs/system/mechanics.md, Waking later).
import type { Command, DeltaOp, DomainEvent, EntityId, JobId } from '../../contracts.gen.ts';
import { accepted, admitted, type JobRow, type Mint, type World } from '../../runtime/decision.ts';
import { cmp } from '../../foundation/validate.ts';
import { wakingLine } from './lines.ts';

/** The decay job a death schedules, or none when the world sets no decay for this victim. */
export function decayJob(
  world: World,
  corpse_id: EntityId,
  player: boolean,
  writer_group: number,
  mint: Mint,
): DeltaOp[] {
  const death = world.cartridge.world!.death!;
  const after = player ? death.player_corpse_decay : death.npc_corpse_decay;
  if (after === undefined) return [];
  const { id: cartridge_id, version: cartridge_version } = world.cartridge.manifest;
  return [
    {
      op: 'job.schedule',
      writer_group,
      job_id: mint() as JobId,
      job: { cartridge_id, cartridge_version, kind: 'decay', key: 'corpse' },
      due_time: world.state.clock + after,
      corpse_id,
    },
  ];
}

/** Direct children to the room in EntityId order, then the corpse to the consumed holder. */
export function runDecay(world: World, job_id: JobId, job: JobRow) {
  const corpse = job.corpse_id!;
  const room = world.state.containers[corpse];
  const done: DeltaOp = { op: 'job.complete', writer_group: 0, job_id };
  if (!room || !world.rooms[room]) return accepted<never>(world, 'job_ran', [done], []);
  const move = (entity_id: string, source_id: string, destination_id: string): DeltaOp => ({
    op: 'entity.transfer',
    writer_group: 0,
    entity_id: entity_id as EntityId,
    source_id: source_id as EntityId,
    destination_id: destination_id as EntityId,
  });
  const spilled = Object.keys(world.state.containers)
    .filter((id) => world.state.containers[id] === corpse)
    .sort(cmp)
    .map((id) => move(id, corpse, room));
  return accepted<never>(
    world,
    'job_ran',
    [done, ...spilled, move(corpse, room, world.consumed!)],
    [],
  );
}

export const WAKE = 'wake';

/** When the dead player wakes; undefined unless they lie waiting. The pending job is the only record of the wait. */
export const wakeDue = (world: World): number | undefined =>
  Object.values(world.state.jobs ?? {}).find((j) => j.status === 'pending' && j.job.kind === WAKE)
    ?.due_time;

/** The waking a player's death schedules, or none when the world sets no wake_after. */
export function wakeJob(
  world: World,
  corpse_id: EntityId,
  writer_group: number,
  mint: Mint,
): DeltaOp[] {
  const after = world.cartridge.world!.death!.wake_after;
  if (after === undefined) return [];
  const { id: cartridge_id, version: cartridge_version } = world.cartridge.manifest;
  return [
    {
      op: 'job.schedule',
      writer_group,
      job_id: mint() as JobId,
      job: { cartridge_id, cartridge_version, kind: WAKE, key: 'player' },
      due_time: world.state.clock + after,
      corpse_id,
    },
  ];
}

/** The player wakes where the death laid them: its line, then player_woke for the world to answer. */
export function runWake(
  world: World,
  command: Pick<Command, 'id'>,
  job_id: JobId,
  job: JobRow,
  mint: Mint,
) {
  const [, body_id] = admitted(world)[0]!; // the one admitted player, as the wage job (escort/job.ts)
  return accepted(
    world,
    'job_ran',
    [{ op: 'job.complete', writer_group: 0, job_id }],
    [
      {
        id: mint() as DomainEvent['id'],
        world_context_id: world.context,
        scope: { kind: 'instance', world_context_id: world.context } as const,
        logical_time: job.due_time,
        position: 1,
        causation_id: command.id as string as DomainEvent['causation_id'],
        correlation_id: command.id as string as DomainEvent['correlation_id'],
        payload: { type: 'player_woke', body_id },
      },
    ],
    wakingLine(world, world.state.containers[job.corpse_id ?? lastBody(world, body_id)!]),
  );
}

// ponytail: a waking an older save holds names no corpse; any body of theirs still lying in a room
// stands in. Drop it when no such save is left.
const lastBody = (world: World, body: EntityId) =>
  Object.values(world.state.created ?? {}).find(
    ({ id, origin }) =>
      origin.kind === 'death' &&
      origin.victim_id === body &&
      world.rooms[world.state.containers[id]!],
  )?.id;

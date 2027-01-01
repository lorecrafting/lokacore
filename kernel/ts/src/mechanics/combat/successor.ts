// The ops that carry a fight on to its next round.
import type { DeltaOp, EncounterRow, EntityId, JobId } from '../../contracts.gen.ts';
import { add } from '../../foundation/int.ts';
import type { JobRow, Mint, World } from '../../runtime/decision.ts';
import { npcRef } from './shared.ts';
import { held } from './win.ts';

/** The next round of `row`, `world` being as this one ends it. */
export function successor(
  world: World,
  row: EncounterRow,
  job: JobRow,
  mint: Mint,
  active?: readonly EntityId[],
  primary?: EntityId,
  cursor?: EntityId,
): DeltaOp[] {
  const next_job_id = mint() as JobId;
  const encounter_id = job.encounter_id!;
  return [
    {
      op: 'encounter.advance',
      writer_group: 0,
      encounter_id,
      job_id: row.job_id,
      round: row.round,
      next_job_id,
      ...(active && {
        expected: row,
        active_ids: active,
        npc_id: primary!,
        next_opponent_id: cursor!,
      }),
      ...held(
        world,
        row.helpless_ids?.filter((id) => active?.includes(id) ?? true),
      ),
    },
    {
      op: 'job.schedule',
      writer_group: 0,
      job_id: next_job_id,
      job: primary ? npcRef(world, primary)! : job.job,
      encounter_id,
      due_time: add(job.due_time, world.cartridge.world!.combat!.interval),
    },
  ];
}

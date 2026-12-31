// A job's next step inside the advance as its own drain step (runtime/proposal.ts jobs; `next` is
// set by schedule/rule.ts scheduledJob, population/shared.ts runPopulation and status/job.ts runStatus).
import { key, over, target } from '../foundation/compose.ts';
import type { DeltaOp } from '../contracts.gen.ts';
import { units } from '../mechanics/calendar.ts';
import { CLOCK_JOB } from '../mechanics/schedule/daily.ts';
import { jobRoute, RUN_ORDER } from '../mechanics/schedule/rule.ts';
import { merge } from '../mechanics/status/job.ts';
import { cmp } from '../foundation/validate.ts';
import type { World } from './decision.ts';

// A drain entry; a crossed status sub-step carries its true next tick (status/job.ts runStatus).
type Row = Parameters<typeof jobRoute>[0]; // mutate-skip: a type
export type Due = [string, { due_time: number; row: Row; tick?: number }][];

const rank = (row: Row) => RUN_ORDER.indexOf(jobRoute(row));
/** The drain's order: due time, then the kind's place in RUN_ORDER, the definition's key, the job id. */
const drainOrder = ([a, x]: Due[number], [b, y]: Due[number]) =>
  x.due_time - y.due_time ||
  rank(x.row) - rank(y.row) ||
  cmp(x.row.job.key, y.row.job.key) ||
  cmp(a, b);

// The root's explicit advance target (-1 without one) and its pending jobs due by then, in the drain's
// order. An advance's one clock job tells its last hour (daily.ts runClock), so it runs at that hour, as in steps.
export function dueJobs(world: World, root: readonly DeltaOp[]) {
  const advance = root.find((o) => o.op === 'time.advance');
  const to = advance?.to ?? -1;
  const told = to - (to % units(world.cartridge).hour);
  const due: Due = Object.entries(advance ? (world.state.jobs ?? {}) : {})
    .filter(([, j]) => j.status === 'pending' && j.due_time <= to)
    .map(([id, row]): Due[number] => [
      id,
      { due_time: row.job.kind === CLOCK_JOB ? told : row.due_time, row },
    ])
    .sort(drainOrder);
  return { due, to };
}

/**
 * Queues a run's crossed next hour (its `next`) as a sub-step in the drain's order; the drain's
 * steps past due_jobs_per_advance are that limit.
 * ponytail: `due.length` also counts due jobs the drain skips, so it can fault early; count run
 * steps if a cartridge ever nears 1024.
 */
export function queueHour(due: Due, job_id: string, row: Row, ran: object) {
  const { next, tick } = ran as { next?: number; tick?: number };
  if (next !== undefined) return enqueue(due, [job_id, { due_time: next, row, tick }]);
}

// Inserts a drain step in the drain's order; the limit if the drain outgrows due_jobs_per_advance.
export function enqueue(due: Due, step: Due[number]) {
  let k = due.length; // from the end: a new step is mostly due after the drained ones
  while (k > 0 && drainOrder(due[k - 1], step) > 0) k--;
  due.splice(k, 0, step);
  return over({ due_jobs_per_advance: due.length });
}

// A job a run scheduled inside the advance runs at its own due time, as in steps (loka-kgd.152).
export function queueScheduled(due: Due, ops: readonly DeltaOp[], to: number) {
  for (const o of ops)
    if (o.op === 'job.schedule' && o.due_time <= to) {
      // Safe to splice into the list being drained: a run schedules strictly after its own time.
      const limit = enqueue(due, [o.job_id, { due_time: o.due_time, row: o }]);
      if (limit) return limit;
    }
}

// Each drain step rescans the advance's ops, so a target's canonical key is encoded once per op.
const keys = new WeakMap<DeltaOp, string>();
function opKey(o: DeltaOp) {
  let k = keys.get(o);
  if (k === undefined) keys.set(o, (k = key(target(o))));
  return k;
}

// The advance's op positions (from `next`) by target key; positions, not ops, as `merge` replaces
// ops. Extended to the op list's end on each join, so writes appended outside `join` count too.
export type Writes = { next: number; at: Map<string, number[]> };

// A run (or its reaction's or credit's group) writing a target that an earlier group of the drain
// wrote joins that group, as steps commit them in order (loka-kgd.151), whether that run was due
// before it or at the same instant, or is the run this group answers (loka-6tddw).
export function joinEarlier(
  all: DeltaOp[],
  w: Writes,
  own: readonly DeltaOp[],
  group: number,
  maps: Map<string, number>[],
) {
  for (; w.next < all.length; w.next++) {
    const k = opKey(all[w.next]);
    const at = w.at.get(k);
    // Groups merge only whole, so a group's latest position stands for all of it (loka-kgd.152).
    if (at?.length && all[at[at.length - 1]].writer_group === all[w.next].writer_group)
      at[at.length - 1] = w.next;
    else if (at) at.push(w.next);
    else w.at.set(k, [w.next]);
  }
  const groups = new Set<number>();
  for (const k of new Set(own.map(opKey)))
    for (const i of w.at.get(k) ?? []) {
      const g = all[i].writer_group;
      if (g !== group) groups.add(g);
    }
  merge(all, groups, group, maps);
}

// A run's ops from `mark` (its reactions', a kill's credit, combat/credit.ts) join earlier writers per
// writer group.
export function joinTail(all: DeltaOp[], w: Writes, mark: number, maps: Map<string, number>[]) {
  const tail = all.slice(mark);
  for (const g of new Set(tail.map((o) => o.writer_group)))
    joinEarlier(
      all,
      w,
      tail.filter((o) => o.writer_group === g),
      g,
      maps,
    );
  return all.slice(mark);
}

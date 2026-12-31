import { enteredActors, knowledgeLast, record } from '../mechanics/knowledge/shared.ts';
import { vary } from '../mechanics/alternates.ts';
// size: allow 433, the waking ends the silence (loka-czoln); an attacker on arrival, typed quest reactions, deadline pairing and group merging share FIFO admission; ambient lines read the advanced state
// Proposal admission, FIFO composition and adoption (04 §5.1-§5.4); runtime/world.ts routes commands here.
import { populationDeadlinePairs } from './proposal_deadlines.ts';
import { apply, type Own } from './apply.ts';
import { over, type Limit } from '../foundation/compose.ts';
import {
  type CommandId,
  type DeltaOp,
  type DomainEvent,
  type JobId,
  type QuestInstanceId,
  type Text,
} from '../contracts.gen.ts';
import { allocator, event, type Mint, type Steps, type World } from './decision.ts';
import { factChanged, type Base } from '../mechanics/fact.ts';
import { jobCommandId } from '../foundation/id_source.ts';
import { begun, earned, stamp } from '../mechanics/quest/lifecycle.ts';
import { sequence, triggered } from '../mechanics/reaction.ts';
import { levelsReached, oneWrite, quiet } from '../mechanics/levelling/shared.ts';
import { poolWriters } from '../mechanics/resource.ts';
import { partings } from '../mechanics/escort/shared.ts';
import { attackers, metBy } from '../mechanics/disposition.ts';
import { WAKE, wakeDue } from '../mechanics/death/job.ts';
import { closed } from '../mechanics/ending.ts';
import { closing, say } from '../mechanics/death/lines.ts';
import * as schedule from '../mechanics/schedule/rule.ts';
import { cmp } from '../foundation/validate.ts';
import { currentRound } from '../mechanics/combat/round.ts';
import { handoffGroup, sightHandoff } from './proposal_sight.ts';
import { joinEarlier, joinTail, queueHour, queueScheduled, type Due } from './proposal_hours.ts';
import { merge, statusGroup, unsaid } from '../mechanics/status/job.ts';
import { moverGroups } from '../mechanics/containment/job.ts';
import { charge, metered, NOTHING, type Dropped, type Meter } from './proposal_spent.ts';
import { spared, type Ran, type Share } from './proposal_spared.ts';
import { closedByOpener, farewell } from './proposal_farewell.ts';
import { admit, type Admitted } from './proposal_admit.ts';
export { admit, ownerOf, type Admitted } from './proposal_admit.ts';
import { deathCredit } from '../mechanics/combat/credit.ts';
import { dropped as crowDrop, taken as crowTake } from '../mechanics/crow/behavior.ts';
import { ambient } from '../mechanics/emote/ambient.ts';

// limit: a budget_exceeded fault's exhausted limit, a side value never in the result (04 §5.4).
export { adopt, type Stepped } from './proposal_adopt.ts';
export type Actor = Parameters<typeof event>[1] & { payload: { away?: true } };
type Assign = Extract<DeltaOp, { op: 'fact.assign' }>;
type Corr = DomainEvent['correlation_id'];

type Rule = ReturnType<typeof triggered>[number];
export type Queued = { cause: DomainEvent; depth: number; mint: Mint; earns: QuestInstanceId[] };
// A proposal being built: its ops and events so far, the queue of events awaiting their
// deliveries, the last writer group and delivery count, and `at`, the world with ops[0, applied).
export type P = {
  world: World;
  command: Actor;
  ops: DeltaOp[];
  from: number; // ops[from, cut) are the due jobs' of strictly earlier instants
  cut: number;
  events: DomainEvent[];
  queue: Queued[];
  group: number;
  deliveries: number;
  steps: Steps;
  meter: Meter; // what the due jobs spent; `steps` and `deliveries` too count one job or rule at a time
  rules: Map<string, Share>; // what each rule's answers spent at the instant now running
  at: World;
  own: Own; // the sections of `at` this proposal copied, written in place by its next slice
  applied: number;
  rng: World['state']['rng'];
  narration: Text[];
  levelAt?: number; // the narration's length when a rule answering the actor's level_reached first spoke
  lying: boolean; // the player lay dead as this began and has not woken since: no line is told (loka-czoln)
  wokeAt?: number; // the narration's length when the first player's entity_died was delivered
  holders: Map<string, number>; // each status holder's, reaction fact row's, written pool's writer group
  // Each item the root command moved: its writer group (hs-1). ponytail: merge and joinEarlier do
  // not relabel it; pass it to their maps once a root command both moves an item and advances time.
  roots: ReadonlyMap<string, number>;
  limit?: Limit | undefined; // set only just before a budget fault returns
  dropped: Dropped[];
};
export const BUDGET = { kind: 'fault', code: 'budget_exceeded' } as Admitted;
/** Root, due jobs and their FIFO deliveries compose atomically (docs/system/protocol.md).
 * Each sequence gets one writer group; event positions are global, allocators causal.
 * now() lazily applies the prefix and retains hydration/RNG for real later consumers.
 */
// size: allow 52, root, jobs and deliveries compose in one place; hs-1 adds the root moves' groups; ambient lines follow the closing
export function propose(
  world: World,
  root: Admitted,
  command: Actor,
  mint: Mint,
  steps: Steps,
): { decision: Admitted; limit?: Limit; jobs?: Meter['jobs']; dropped?: Dropped[] } {
  if (root.kind !== 'accepted') return { decision: root };
  const group = Math.max(0, ...root.delta.ops.map((o) => o.writer_group));
  const p: P = {
    world,
    command,
    ops: [],
    from: 0, // mutate-skip: the first op is never a slot
    cut: 0, // mutate-skip: as `from`
    events: [],
    queue: [],
    group,
    deliveries: group,
    steps,
    meter: { ops: 0, events: 0, lines: 0, jobs: NOTHING },
    rules: new Map(),
    at: world,
    own: {},
    applied: 0,
    rng: root.rng,
    narration: [...(root.narration ?? [])],
    lying: wakeDue(world) !== undefined,
    holders: new Map(),
    roots: moverGroups(root.delta.ops),
    dropped: [],
  };
  const base = { ...cause(p, world.state.clock, command.id), actor_id: command.payload.actor_id };
  let failed = join(p, root.delta.ops, root.events, base, 0, mint) ?? react(p) ?? jobs(p, root);
  const told: Text[] = [];
  failed ??= farewell(p, () => now(p)) ?? met(p, mint) ?? parting(p) ?? ambience(p, told);
  if (failed) return { decision: failed, ...(p.limit && { limit: p.limit }) };
  const ops = oneWrite(p.ops);
  const lines = closing(world, command.payload.actor_id, quiet(command, ops), p);
  p.narration = p.lying ? [] : [...lines, ...told];
  return {
    decision: {
      ...root,
      delta: { ops: knowledgeLast(ops) },
      events: p.events,
      rng: p.rng,
      ...(p.narration.length && { narration: vary(world.cartridge, command.id, p.narration) }),
    },
    jobs: p.meter.jobs,
    dropped: p.dropped,
  };
}

// On the final state: an NPC this decision brought to the player attacks, where it declares so; never a player who is away.
function met(p: P, mint: Mint): Admitted | undefined {
  const came = p.command.payload.away ? [] : attackers(p.world, p.command, p.ops);
  if (!came.length) return; // composes nothing for a world without one
  const at = now(p);
  if (!('cartridge' in at)) return at;
  if (wakeDue(at) !== undefined || closed(at, at.character)) return; // nor one who lies dead, nor after the end
  const { ops, narration } = metBy(at, p.command, came, p.ops, mint, p.steps, p.group + 1);
  if (ops.length) p.group++;
  p.ops.push(...ops);
  p.narration.push(...narration);
}

// Last, on the final state: the decision's own writes (a death, a mover, a quest end) may part a
// following escort (escort@1), and no later command can then fault on it. Only rows already
// following: a start or Rejoin in this decision wrote its row, so the next decision's sweep parts it.
function parting(p: P): Admitted | undefined {
  const held = Object.values(p.world.state.escorts ?? {}).flatMap((e) =>
    e?.status === 'following' ? [e.actor_id] : [],
  );
  // Composing here would name a lazy limit before adopt's whole-proposal order (04 §5.4).
  if (!held.length) return;
  const at = now(p);
  if (!('cartridge' in at)) return at;
  p.ops.push(...partings(at, held, ++p.group));
}

// emote@1's ambient lines on the advanced state (mechanics.md#ambient-emotes); none compose without it.
function ambience(p: P, told: Text[]): Admitted | undefined {
  if (!p.world.cartridge.lock.capabilities.emote) return;
  if (!p.ops.some((o) => o.op === 'time.advance')) return;
  const at = now(p);
  if (!('cartridge' in at)) return at;
  if (wakeDue(p.world) !== undefined || wakeDue(at) !== undefined) return; // not while lying dead
  const { actor_id } = p.command.payload;
  told.push(...ambient(at, actor_id, p.world.state.clock, at.state.clock, p.steps));
}

// The proposal so far, composed lazily (only a job, a delivery, an acquisition's quests or a held
// escort read it), or its fault. After the advance, the rest composes from the base clock with the advance
// replayed, so a job's op `at` its due time lies inside the advance; a write conflicting with an
// earlier slice still faults only in adopt.
function now(p: P): World | Admitted {
  if (p.applied < p.ops.length) {
    const done = p.ops.slice(0, p.applied).find((o) => o.op === 'time.advance');
    const from = done ? { ...p.at, state: { ...p.at.state, clock: p.world.state.clock } } : p.at;
    const ops = [...(done ? [done] : []), ...p.ops.slice(p.applied)];
    const r = apply(from, ops, false, p.own, done && { operations: 1, created_jobs: 0 }); // counted once already
    if ('fault' in r) {
      p.limit = r.limit;
      return r.fault as Admitted;
    }
    [p.at, p.own, p.applied] = [r.world, r.own, p.ops.length];
  }
  p.at = { ...p.at, state: { ...p.at.state, rng: p.rng } };
  return p.at;
}

// What the due job running added since the last call, applied and judged as one piece, or its fault.
function charged(p: P): Admitted | undefined {
  const at = now(p);
  if (!('cartridge' in at)) return at;
  const { meter, limit } = charge(p, p.meter);
  [p.meter, p.limit] = [meter, limit];
  if (limit) return BUDGET;
}

// One explicit sequence joins: its ops, then its events with its fact_changed placed, numbered
// after the events before them and queued at `depth`, each with the quest instances it earns at
// its position (04 §5.2 step 5), or the fault composing the proposal so far: active before the
// sequence or by an earlier quest_activated, and not ended by an earlier quest_resolved. ponytail:
// an exit with no event (to objectives_complete) counts at the sequence's end; charged, skipped.
function join(
  p: P,
  own: readonly DeltaOp[],
  evs: readonly DomainEvent[],
  base: Base,
  depth: number,
  m: Mint,
): Admitted | undefined {
  const earns = p.world.cartridge.quests && evs.some((e) => e.payload.type === 'item_acquired');
  const before = earns ? now(p) : p.world;
  if (!('cartridge' in before)) return before;
  p.ops.push(...begun(p.world, closedByOpener(p.ops, own), base.logical_time, p.ops, m));
  const actors = enteredActors(p.world, own);
  if (actors.size) {
    const at = now(p);
    if (!('cartridge' in at)) return at;
    for (const actor of actors) p.ops.push(...record(at, actor, true, p.steps));
  }
  const after = earns ? now(p) : p.world;
  if (!('cartridge' in after)) return after;
  const quests = earns ? Object.entries(before.state.quests ?? {}) : [];
  const active = new Map(quests.map(([i, q]) => [i, q.state === 'active']));
  const assigns = own.filter((o) => o.op === 'fact.assign') as Assign[];
  const facts = factChanged(base, m, assigns, evs);
  for (const e of [...facts, ...levelsReached(p.world, quiet(p.command, own), base, m)]) {
    const placed = { ...e, position: p.events.length + 1, correlation_id: base.correlation_id };
    const x = placed.payload;
    if (x.type === 'quest_activated' || x.type === 'quest_resolved')
      active.set(x.instance_id, x.type === 'quest_activated');
    p.events.push(placed);
    const at = earns ? earned(after, x, (i) => active.get(i) === true) : [];
    p.queue.push({ cause: placed, depth, mint: m, earns: at });
  }
}

// What a sequence's fact_changed share when caused by `id` at `logical_time`.
const cause = (p: P, logical_time: number, id: string) => ({
  world_context_id: p.world.context,
  logical_time,
  causation_id: id as DomainEvent['causation_id'],
  correlation_id: p.command.id as string as Corr,
});

function creditDelivery(p: P, next: Queued): Admitted | undefined {
  if (next.cause.payload.type !== 'entity_died') return;
  if (!next.cause.payload.victim_definition) p.wokeAt ??= p.narration.length;
  const at = now(p);
  if (!('cartridge' in at)) return at;
  const credit = deathCredit(at, next.cause, p.ops, p.events, p.command);
  if (credit.length)
    return join(
      p,
      credit,
      [],
      cause(p, next.cause.logical_time, next.cause.id),
      next.depth,
      next.mint,
    );
}

// A quest's earned exit to objectives_complete, stamped for W23 hints.
function earnedExit(p: P, instance_id: QuestInstanceId, at: Parameters<typeof stamp>[2]) {
  const op = 'quest.transition';
  const step = {
    op,
    writer_group: ++p.group,
    instance_id,
    from: 'active',
    to: 'objectives_complete',
  } as const;
  return stamp(p.world, [step], at);
}

// The queue's deliveries (due job `ran`'s, if any) to quiescence, or the fault that ends them.
function react(p: P, ran?: Ran): Admitted | undefined {
  for (let next; (next = p.queue.shift());) {
    const credited = creditDelivery(p, next);
    if (credited) return credited;
    for (const instance_id of next.earns) {
      if ((p.limit = over({ deliveries: ++p.deliveries }))) return BUDGET;
      const at = now(p);
      if (!('cartridge' in at)) return at;
      if (at.state.quests![instance_id]!.state !== 'active') continue;
      p.ops.push(...earnedExit(p, instance_id, next.cause.logical_time));
    }
    const crow = crowDelivery(p, next);
    if (crow) return crow;
    const events = [...p.events]; // once per delivery
    for (const rule of triggered(p.world, next.cause)) {
      const own = ran && charged(p); // the job's own work
      if (own) return own;
      const answer = () => deliver(p, next, rule, events, !!ran);
      const failed = ran ? spared(p, ran, rule.key, () => answer() ?? charged(p)) : answer();
      if (failed) return failed;
    }
  }
}

// One rule answering a queued event: its sequence joins, or its fault.
function deliver(p: P, next: Queued, rule: Rule, events: DomainEvent[], ran: boolean) {
  const at = now(p);
  if (!('cartridge' in at)) return at;
  const own = sequence(
    at,
    p.command.payload.actor_id,
    rule,
    next.cause,
    p.group + 1,
    p.steps,
    next.mint,
    { holders: poolWriters(p.ops, p.holders), events, ran, roots: p.roots, written: p },
  );
  const depth = next.depth + 1;
  p.limit = over({ deliveries: ++p.deliveries, reaction_depth: depth, query_steps: p.steps.n });
  if (p.limit) return BUDGET;
  if (!own) return;
  const delivered = admit('reaction', own);
  if (delivered.kind !== 'accepted') return delivered;
  say(p, p.command.payload.actor_id, next.cause, delivered.narration);
  p.group++;
  const base = cause(p, next.cause.logical_time, next.cause.id);
  return join(p, delivered.delta.ops, delivered.events, base, depth, next.mint);
}

// Each due job of the root's explicit advance, then its reactions, or the result that ends them.
// size: allow 60, each due job has its own budget (loka-tf2yw.21); the waking ends the silence (loka-czoln); the end of the story stops the clock (loka-325f8); a drain step joins its run's writes before its reactions and its tail after
function jobs(p: P, root: Admitted & { kind: 'accepted' }): Admitted | undefined {
  const after = p.world.cartridge.world?.ending ? now(p) : p.world; // composes nothing without one
  if (!('cartridge' in after)) return after;
  if (closed(after, after.character)) {
    // The story ended at the press: its own minutes do not pass, and nothing comes due.
    p.ops = p.ops.filter((o) => o.op !== 'time.advance');
    [p.at, p.own, p.applied] = [p.world, {}, 0];
    return;
  }
  const { due, to } = dueJobs(p.world, root);
  const populationPairs = populationDeadlinePairs(p.world, to);
  const groups = new Map<string, number>();
  const w = { next: p.ops.length, at: new Map<string, number[]>() };
  p.from = p.cut = w.next;
  let last = -1; // mutate-skip: no job is due before 0
  const whole = [p.steps.n, p.deliveries] as const;
  for (const [job_id, { due_time, tick }] of due) {
    const at = now(p);
    if (!('cartridge' in at)) return at;
    const current = at.state.jobs?.[job_id];
    if (!current || (current.status !== 'pending' && current.due_time === due_time)) continue;
    if (current.encounter_id && !currentRound(at, job_id as JobId, current)) continue;
    const run = {
      id: jobCommandId(job_id, due_time) as CommandId,
      world_context_id: p.world.context,
      payload: { type: 'run_job', job_id: job_id as JobId },
    } as const;
    const m = allocator(at, run);
    if (due_time !== last) [p.cut, last, p.rules] = [p.ops.length, due_time, new Map()]; // only strictly earlier jobs
    [p.steps.n, p.deliveries] = [0, 0]; // its own budget, with `meter` below
    const ran = admit('schedule', schedule.decideAt(at, run, m, undefined, due_time, tick, p, due));
    if (ran.kind !== 'accepted') return ran;
    if ((p.limit = queueHour(due, job_id, ran))) return BUDGET;
    p.rng = ran.rng;
    if (p.lying && current.job.kind === WAKE) {
      p.lying = false;
      p.narration = [];
      delete p.levelAt; // it counted the lines dropped here
    }
    p.meter = metered(p, p.meter.jobs);
    p.narration.push(...unsaid(at, job_id as JobId, p.narration, ran.narration));
    // A population partner's group, or an earlier crossed hour's.
    const fresh = groups.get(populationPairs.get(job_id) ?? job_id) ?? p.group + 1;
    const joined = statusGroup(at, job_id as JobId, current, p.holders, fresh, ran.delta.ops);
    if (joined) merge(p.ops, joined.merged, joined.group, [p.holders, groups]);
    const group = joined?.group ?? fresh;
    groups.set(job_id, group);
    const handoff = sightHandoff(p.world, p.ops, at, job_id as JobId, due_time, ran.delta.ops);
    const own = ran.delta.ops.map((o) => ({ ...o, writer_group: handoffGroup(o, handoff, group) }));
    joinEarlier(p.ops, [w, p.cut], own, group, [p.holders, groups]);
    const mark = p.ops.length;
    p.group++;
    const by = cause(p, due_time, run.id);
    const failed = join(p, own, ran.events, by, 0, m) ?? react(p, [job_id, due_time]) ?? charged(p);
    if (failed) return failed;
    const tail = joinTail(p.ops, [w, p.cut, mark], handoff?.group, [p.holders, groups]);
    if ((p.limit = queueScheduled(due, tail, to))) return BUDGET;
  }
  [p.steps.n, p.deliveries] = whole;
}

// The root's explicit advance target (-1 without one) and its pending jobs due by then, in
// (due_time, job_id) order.
function dueJobs(world: World, root: Admitted & { kind: 'accepted' }) {
  const advance = root.delta.ops.find((o) => o.op === 'time.advance');
  const due: Due = Object.entries(advance ? (world.state.jobs ?? {}) : {})
    .filter(([, j]) => j.status === 'pending' && j.due_time <= advance!.to)
    .sort(([a, x], [b, y]) => x.due_time - y.due_time || cmp(a, b));
  return { due, to: advance?.to ?? -1 };
}

function crowDelivery(p: P, next: Queued): Admitted | undefined {
  if (next.cause.payload.type === 'item_dropped' || next.cause.payload.type === 'item_acquired') {
    const at = now(p);
    if (!('cartridge' in at)) return at;
    const ops =
      next.cause.payload.type === 'item_dropped'
        ? crowDrop(at, next.cause, next.mint)
        : crowTake(at, next.cause);
    if (ops.length) {
      if ((p.limit = over({ deliveries: ++p.deliveries }))) return BUDGET;
      p.group++;
      const failed = join(
        p,
        ops.map((op) => ({ ...op, writer_group: p.group })),
        [],
        cause(p, next.cause.logical_time, next.cause.id),
        next.depth + 1,
        next.mint,
      );
      if (failed) return failed;
    }
  }
}

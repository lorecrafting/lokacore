// One command through the kernel, as the trace.command entry and the decision-latency
// metric it produces (ADR-075 §3, §4; 11 §13, §15), and one lookup (found).
import { performance } from 'node:perf_hooks';
import { hash } from '../src/foundation/canonical.ts';
import {
  LIMITS,
  type Command,
  type DecisionResult,
  type EntityId,
  type TargetResolution,
} from '../src/contracts.gen.ts';
import { newWorld, step, stepElapsed, stepDev, type Cartridge, type World } from '../src/index.ts';
import { detailAt, resolved } from '../src/commands/actions.ts';
import { resolve } from '../src/commands/target.ts';
import { holds } from '../src/mechanics/policy.ts';
import { append, line, lookupWords } from './obs.ts';
import { say, which } from './text.ts';

/** A run in progress: its ids, current world, last ordinal and authority revision. */
export type Run = {
  ids: { content_hash: string; kernel_version: string; seed: readonly number[]; run_id: string };
  world: World;
  ordinal: number;
  revision: number;
};

/** A fresh run of `cartridge`; `version` is the kernel that records (or recorded) it. */
export const start = (
  cartridge: Cartridge,
  content_hash: string,
  run_id: string,
  context: string,
  seed: number[],
  version: string,
): Run => ({
  ids: { content_hash, kernel_version: version, seed, run_id },
  world: newWorld(cartridge, context as World['context'], seed),
  ordinal: 0,
  revision: 0,
});

/** The trace.run line that opens a run's game_trace. */
export const header = (r: Run) =>
  line({
    format: 'loka-obs-v1',
    event: 'trace.run',
    store: 'game_trace',
    ids: r.ids,
    data: {
      world_context_id: r.world.context,
      initial_state: { state: 'fresh' },
      fault_schedule: { state: 'unavailable', reason: 'not_applicable' },
    },
  });

/**
 * Decides `command` against the run and advances it. Accepted: committed at the next revision
 * with its events; rejected without a receipt and fault: commit unavailable, not_applicable.
 * RNG draws are not collected yet (unavailable, not_collected). A budget fault's limit goes to
 * diagnostics as evaluation.budget_exceeded (04 §5.4) when `measured`, so a replay, whose ids
 * repeat the run's, adds none.
 */
export function decide(r: Run, command: Command, measured = true) {
  const t0 = performance.now();
  const next = step(r.world, command, r.revision + 1);
  const micros = Math.round((performance.now() - t0) * 1000);
  return evaluated(r, command, next, micros, measured);
}

/**
 * Replay-only dispatch; its run was bound by the complete trace preflight. `at`: the recorded
 * revision it was decided against; a host's coalesced ticks leave gaps (save.md). `receipted`: the
 * entry was recorded committed, so a rejection takes the form of a host that stores its receipt
 * (ADR-075 §4).
 */
export function decideReplay(r: Run, command: Command, at = r.revision, receipted = false) {
  if (command.payload.type === 'elapsed' && at > r.revision) r.revision = at;
  if (command.payload.type === 'elapsed' && command.payload.run_id !== r.ids.run_id)
    throw new Error('elapsed run differs from trace header');
  const next =
    command.payload.type === 'elapsed'
      ? stepElapsed(r.world, command, r.revision + 1)
      : command.payload.type.startsWith('dev_') // a preview trace holds accepted cheats
        ? stepDev(r.world, command, r.revision + 1)
        : step(r.world, command, r.revision + 1);
  const out = evaluated(r, command, next, 0, false);
  if (receipted && out.decision.kind === 'rejected')
    out.trace.data.commit = {
      state: 'committed',
      revision: r.revision,
      events: [],
      effect_ids: [],
    };
  return out;
}

/**
 * A trace entry replayed: recorded committed, a rejection keeps its stored receipt's form. A
 * failed or unknown entry is decided but not adopted, and an unknown one leaves its ordinal to the
 * follow-up that resolves it; its commit is the recorded one (ADR-075 §4, loka-vduxr.42).
 */
export function replayEntry(
  r: Run,
  e: { ids: { revision: number }; data: { command: Command; commit: { state: string } } },
) {
  const { state } = e.data.commit;
  if (state !== 'failed' && state !== 'unknown')
    return decideReplay(r, e.data.command, e.ids.revision, state === 'committed');
  const out = decideReplay({ ...r }, e.data.command, e.ids.revision);
  if (state === 'failed') r.ordinal += 1;
  out.trace.data.commit = e.data.commit; // the host's storage fact, which no input decides
  return out;
}

// The limit a decision ran out of, and each reaction to a due job it took back.
function diagnosed(r: Run, ids: object, { limit, dropped = [] }: ReturnType<typeof step>) {
  const found = [
    ...(limit ? [{ event: 'evaluation.budget_exceeded', data: { limit } }] : []),
    ...dropped.map((data) => ({ event: 'evaluation.delivery_dropped', data })),
  ];
  for (const one of found) {
    const text = line({ format: 'loka-obs-v1', ids, store: 'diagnostics', ...one }); // invalid: throws
    try {
      append('diagnostics', r.ids.run_id, text);
    } catch {} // 04 §5.4: a failed write never changes the decision
  }
}

function evaluated(
  r: Run,
  command: Command,
  next: ReturnType<typeof step>,
  micros: number,
  measured: boolean,
) {
  const { decision, world } = next;
  const ids = { ...r.ids, command_id: command.id, revision: r.revision };
  if (measured) diagnosed(r, ids, next);
  r.world = world;
  r.ordinal += 1;
  const [traced, commit] = outcome(decision, r);
  const trace = {
    format: 'loka-obs-v1',
    event: 'trace.command',
    store: 'game_trace',
    ids,
    data: { ordinal: r.ordinal, command, decision: traced, commit },
  };
  const latency = {
    format: 'loka-obs-v1',
    event: 'kernel.decision_latency',
    store: 'operations',
    ids: {
      kernel_version: r.ids.kernel_version,
      host: 'node',
      run_id: r.ids.run_id,
      command_id: command.id,
    },
    data: { state: 'observed', value: micros },
  };
  return { trace, latency, decision };
}

function outcome(d: DecisionResult, r: Run): [unknown, unknown] {
  const none = { state: 'unavailable', reason: 'not_applicable' };
  if (d.kind !== 'accepted') return [d, none];
  r.revision += 1;
  const traced = {
    kind: 'accepted',
    outcome: d.outcome,
    delta_digest: hash(d.delta as never),
    rng: { state: 'unavailable', reason: 'not_collected' },
    rng_state: d.rng,
  };
  const events = d.events.map((event) => ({ committed_revision: r.revision, event }));
  return [traced, { state: 'committed', revision: r.revision, events, effect_ids: [] }];
}

// The words' unique id, else undefined after telling the player and writing one
// target.unresolved record to diagnostics (owner request, R5 S2) with the words redacted. Past
// selector_cardinality candidates resolve throws; that gets a refusal and no record, whose
// candidates count could not hold it.
export function found(r: Run, words: string, mode?: 'where'): EntityId | undefined {
  let res: TargetResolution;
  try {
    res = resolve(r.world, r.world.character, words, mode);
  } catch (e) {
    if (!String(e).includes('exceed selector_cardinality')) throw e;
    return void process.stdout.write(
      `Over ${LIMITS.selector_cardinality} things here answer to that.\n`,
    );
  }
  if (res.kind === 'unique') return res.target_id;
  const ids = res.kind === 'ambiguous' ? res.candidate_ids : [];
  process.stdout.write(
    ids.length ? which(r.world.cartridge, r.world, ids) : "You don't see that here.\n",
  );
  const { key } = r.world.rooms[r.world.state.containers[r.world.body]];
  const { id, version } = r.world.cartridge.manifest;
  const data = {
    room: { cartridge_id: id, cartridge_version: version, kind: 'room', key },
    outcome: res.kind,
    candidates: ids.length,
    words: lookupWords(words),
    after_ordinal: r.ordinal,
  };
  const record = { format: 'loka-obs-v1', event: 'target.unresolved', store: 'diagnostics' };
  append('diagnostics', r.ids.run_id, line({ ...record, ids: r.ids, data }));
}

/** The authored reason of a scripted action whose policy does not hold, as the page shows it. */
export function unmet(
  r: Run,
  p: { type: string; action?: string; target_id?: EntityId },
  cartridge: Cartridge,
) {
  if (p.type !== 'perform') return;
  const { world } = r;
  const a = Object.values(resolved(world, world.character)).find((o) => o.key === p.action);
  if (!a?.scripted?.reason) return;
  const on = { target: detailAt(world, a) ?? p.target_id, steps: { n: 0 } };
  if (!holds(world, world.character, a.policy, on)) return say(cartridge, a.scripted.reason);
}

// One privately preflighted player invocation behind a fixed elapsed horizon.
import { encode, decode } from '../../../kernel/ts/src/foundation/canonical.ts';
import {
  identify,
  resolve,
  resolveDev,
  INTENT_DIGEST_VERSION,
  type Identified,
} from '../../../kernel/ts/src/commands/invocation.ts';
import { step, stepDev } from '../../../kernel/ts/src/runtime/world.ts';
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import type { Reply } from './authority.ts';
import type { ClockDriver } from './elapsed.ts';
import { fenced, traceAfter, reached } from './delivery.ts';
import { budget, drops, ids, save, scope, stale, token, type Story, type Trace } from './save.ts';
import { lastId, pressed, sessionId } from './receipt-keep.ts';
import { receipt } from './store.ts';
import { observe } from './trace.ts';
import type { ActionInvocation } from '../../../kernel/ts/src/contracts.gen.ts';
import type { Intent, Reply as SharedReply } from '../../packages/game-view/session.ts';
export type SessionAttempt = { invocation?: ActionInvocation; catching: boolean; sent: number };
const copied = (i: ActionInvocation) => decode(encode(i as never)) as unknown as ActionInvocation;

/** The shared session retains only validated bounded data; an unknown save retries its original. */
export function sessionInvoke(
  held: SessionAttempt,
  actor_id: ActionInvocation['actor_id'],
  intent: Intent,
  attempt: () => SharedReply,
): SharedReply {
  if (held.invocation && !held.catching) return attempt();
  const value = {
    ...intent,
    actor_id,
    invocation_id:
      held.invocation?.invocation_id ??
      (sessionId(++held.sent) as ActionInvocation['invocation_id']),
  };
  const errors = validate('ActionInvocation', value);
  if (held.invocation) {
    if (errors.length) return { kind: 'invalid' };
    if (intentBytes(value) !== intentBytes(held.invocation)) return { kind: 'conflict' };
  } else held.invocation = errors.length ? value : copied(value);
  return attempt();
}
const intentBytes = (i: ActionInvocation) =>
  encode([i.action_key, i.actor_id, i.target_ids, i.input] as never);

type Reservation = {
  id: Identified;
  run_id: string;
  target: number;
  lain: number; // the driver's count when held: it moves if the player lay dead meanwhile
  surface_generation?: number;
};
const reservations = new WeakMap<Story, Reservation>();
export function invoke(s: Story, value: unknown, driver?: ClockDriver): Reply {
  s.beforeWorld = s.world;
  s.beforeToken = token(s);
  if (fenced(s) || (driver && !driver.check(s.meta.run_id))) return { kind: 'pending' };
  const id = identify(scope(s), s.world.character, value);
  if (id.kind !== 'identified') return id;
  const { invocation: i, command_id, intent_digest } = id;
  const old = receipt(s.db, scope(s), i.invocation_id);
  // ponytail: one digest version; a receipt of another fails closed until a second exists.
  const same = old?.intent_digest_version === INTENT_DIGEST_VERSION;
  if (old) {
    const intact = !validate('DecisionResult', old.response).length; // never decided again
    if (!same || !intact || old.intent_digest !== intent_digest) return { kind: 'conflict' };
    if (reservations.get(s)?.id.invocation.invocation_id === i.invocation_id)
      reservations.delete(s);
    return {
      kind: 'saved',
      replay: true,
      revision: old.revision,
      decision: old.response,
      ...((old.response as { kind?: string }).kind === 'accepted' && { command_id }),
    };
  }
  // At or below the newest press, so decided once: its receipt is gone (receipt-keep.ts), or it never got one.
  if (pressed(i.invocation_id) && i.invocation_id <= sessionId(lastId(s.db, scope(s))))
    return dropped(s, { kind: 'stale_view' });
  const reply = reserved(s, id, driver);
  return reply.kind === 'saved' && (reply.decision as { kind?: string }).kind === 'accepted'
    ? { ...reply, command_id }
    : reply;
}

const dropped = (s: Story, reply: Reply) => (reservations.delete(s), reply);
function reserved(s: Story, id: Identified, driver?: ClockDriver): Reply {
  const { invocation: i, intent_digest } = id;
  const held = reservations.get(s);
  if (
    held &&
    (held.run_id !== s.meta.run_id ||
      held.id.invocation.invocation_id !== i.invocation_id ||
      held.id.intent_digest !== intent_digest)
  )
    return { kind: 'conflict' };
  if (!held && stale(s, i.view_freshness_token)) return { kind: 'stale_view' };
  if (driver) {
    if (!held) hold(s, id, driver.lain);
    const reserved = reservations.get(s)!;
    const result =
      reserved.target < 0
        ? driver.reserve(reserved.run_id)
        : { status: driver.pulse('drain', reserved.run_id) };
    if (reserved.target < 0 && result.target !== undefined) reserved.target = result.target;
    const { status } = result;
    if (status.kind === 'pending') return { kind: 'pending' };
    if (status.kind === 'fault') return dropped(s, status);
    // A press that met the hours a dead player lies is never played, then or after (save.md, Waking later).
    if (driver.lain !== reserved.lain) return dropped(s, { kind: 'stale_view' });
    if (reserved.target < 0 || s.world.state.clock < reserved.target)
      return { kind: 'catching_up', invocation_id: i.invocation_id };
    if (
      reserved.surface_generation !== undefined &&
      s.world.state.water?.[i.actor_id]?.generation !== reserved.surface_generation
    )
      return dropped(s, { kind: 'stale_view' });
    return finish(s, reserved.id);
  }
  return finish(s, id);
}

function hold(s: Story, id: Identified, lain: number) {
  const i = id.invocation;
  // Copy only bounded intent data so callers cannot mutate a preflighted reservation.
  const privateId = { ...id, invocation: copied(i) };
  const occupancy = s.world.state.water?.[i.actor_id];
  const surface_generation =
    i.action_key === 'move' &&
    i.target_ids.length === 0 &&
    i.input.direction === 'up' &&
    occupancy?.room_id
      ? occupancy.generation
      : undefined;
  reservations.set(s, {
    id: privateId,
    run_id: s.meta.run_id,
    target: -1,
    lain,
    ...(surface_generation !== undefined && { surface_generation }),
  });
}

function finish(s: Story, id: Identified): Reply {
  s.beforeWorld = s.world;
  s.beforeToken = token(s);
  const { invocation: i, command_id, intent_digest } = id;
  const { command, next, timed } = decided(s, id);
  const d = next.decision;
  // A rejection before a Command existed has no trace entry: TraceEntry needs the Command.
  const trace: Trace = (at, ...states) => {
    if (!('kind' in command)) traceAfter(s, command, d, at, states);
  };
  if (d.kind === 'fault') {
    s.idle = undefined; // a fault closes a coalesced span (save.md)
    trace(s.revision, 'unavailable');
    if (next.limit) observe(s.db, budget(s, command_id, next.limit));
    reservations.delete(s);
    return timed({ kind: 'fault', code: d.code });
  }
  // ponytail: no rule emits effects yet; the outbox (03 §16) comes with the first that does.
  if (d.kind === 'accepted' && d.effects.length) throw new Error('effect outbox not built');
  const r = { scope: scope(s), invocation_id: i.invocation_id, command_id, actor_id: i.actor_id };
  const dropped = drops(s, command_id, next); // before the save moves the revision
  const reply = save(s, next, trace, reached(s, d, s.revision + 1), {
    ...r,
    intent_digest_version: INTENT_DIGEST_VERSION,
    intent_digest,
    command: 'kind' in command ? null : (command as never),
    revision: d.kind === 'accepted' ? s.revision + 1 : s.revision,
    response: d as never,
  });
  if (reply.kind !== 'pending') reservations.delete(s);
  if (reply.kind === 'saved') for (const record of dropped) observe(s.db, record);
  return timed(reply); // not if pending: the sink's transaction would roll back the open COMMIT
}

// A NEW invocation resolved and decided (03 §14); `timed` observes how long (11 §13) if clocked.
function decided(s: Story, id: Identified) {
  const t0 = s.host.latency?.now();
  // Without host.dev a dev_* key is an action no set holds: resolve answers unsupported_capability.
  const dev = s.host.dev === true && id.invocation.action_key.startsWith('dev_');
  const command = dev ? resolveDev(s.world, id) : resolve(s.world, id);
  const next: ReturnType<typeof step> =
    'kind' in command
      ? { world: s.world, decision: command }
      : dev
        ? stepDev(s.world, command, s.revision + 1)
        : step(s.world, command, s.revision + 1, id.invocation.action_key);
  const value = s.host.latency && Math.round((s.host.latency.now() - t0!) * 1000);
  const { kernel_version, run_id } = ids(s);
  const head = { format: 'loka-obs-v1', event: 'kernel.decision_latency', store: 'operations' };
  const timed = (reply: Reply) => {
    if (s.host.latency && reply.kind !== 'pending')
      observe(s.db, {
        ...head,
        ids: { kernel_version, host: s.host.latency.host, run_id, command_id: id.command_id },
        data: { state: 'observed', value },
      });
    return reply;
  };
  return { command, next, timed };
}

export const cancel = (s: Story) => reservations.delete(s);

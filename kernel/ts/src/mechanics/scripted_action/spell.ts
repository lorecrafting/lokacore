// Toolbox row 29b: a spell's effects, steps only a spell scripted action holds (the compiler refuses them on
// any other, but for a move's status.apply): status.apply through status@1's shared step (so a first application emits
// status_applied), damage of a G2 kind after the NPC's resistances, and light.ignite through
// light@1's ignite transition. The holders are the named NPC's or item's instance, else the caster.
import type {
  CharacterId,
  CommandId,
  DeltaOp,
  EventPayload,
  EntityId,
  Step,
  RngState,
  TextKey,
} from '../../contracts.gen.ts';
import {
  event,
  refString,
  type Event,
  type Mint,
  type Steps,
  type World,
} from '../../runtime/decision.ts';
import { key, same } from '../../foundation/compose.ts';
import { adjust, resourceRef, type Levels } from '../resource.ts';
import { living } from '../death/shared.ts';
import { deathSequence } from '../death/sequence.ts';
import {
  attackRefused,
  closeEncounter,
  engaged,
  lastOpponent,
  resisted,
} from '../combat/shared.ts';
import { opened } from '../disposition.ts';
import { prefix } from '../combat/round_attack.ts';
import { specOf, statusStep, ticksOf } from '../status/shared.ts';
import { transition, visible } from '../light/shared.ts';

export type Effected = {
  readonly ops: readonly DeltaOp[];
  readonly events: readonly Event<
    | 'custom_event'
    | 'check_passed'
    | 'check_failed'
    | 'status_applied'
    | 'entity_died'
    | 'item_acquired'
  >[];
  readonly position: number;
  readonly levels: Levels;
  readonly lines: readonly { key: TextKey }[];
  readonly rng: RngState;
};
type Effect = Extract<Step, { op: 'status.apply' | 'damage' | 'light.ignite' }>;
/** What an effect is for: the player's command, or the round's that uses a move. */
export type Cause = {
  readonly id: CommandId;
  readonly payload: { readonly actor_id: CharacterId };
};
type Applied = Extract<EventPayload, { type: 'status_applied' }>;

export function effect<R extends Effected>(
  world: World,
  command: Cause,
  mint: Mint,
  body: EntityId,
  r: R,
  s: Effect,
  subject: EntityId,
): R {
  // An aimed spell's step that names no npc or item acts on its target (loka-x6t.109).
  const aim = subject === body ? undefined : subject;
  if (s.op === 'light.ignite') {
    const item = s.item ? world.entityIds[refString(s.item)] : aim;
    const lit = item && transition(world, command.payload.actor_id, 'ignite', item);
    // A second ignite of one source reads the same committed fuel row: it writes nothing.
    const again = r.ops.some((o) => o.op === 'fuel.set' && o.item_id === item);
    return lit && typeof lit !== 'string' && !again
      ? { ...r, ops: [...r.ops, ...lit.ops], lines: [...r.lines, ...lit.narration] }
      : r;
  }
  const npc = s.npc ? world.entityIds[refString(s.npc)] : aim;
  if (npc && (!living(world, npc) || slain(world, r.levels, npc))) return r;
  if (s.op === 'damage') return npc ? damage(world, command, mint, body, r, npc, s) : r;
  if (npc && drainsFlagged(world, npc, s.status)) return r;
  const events = [...r.events];
  let position = r.position;
  const emit = (payload: Applied) => events.push(event(world, command, mint, ++position, payload));
  // Once per holder and status in the spell, as in a reaction: a write earlier in the run wins.
  const applied = new Set(
    r.ops.flatMap((o) =>
      o.op === 'status.transition' ? [`${o.body_id}|${refString(o.status)}`] : [],
    ),
  );
  const on = npc ? [npc] : s.npc ? [] : [body]; // a named npc not in the world: no holder
  const sees = (id: EntityId) => visible(world, command.payload.actor_id, id);
  const done = statusStep(world, s, on, body, 0, { holders: new Map(), applied }, mint, emit, sees);
  const lines = [...r.lines, ...done.narration];
  return { ...r, ops: [...r.ops, ...done.ops], events, position, lines };
}

/** Row 29b (loka-kgd.101): the first NPC the spell's damage hurt and left alive fights back, as
 * Attack would open the fight (its admission: `visible` and `attackRefused`), the first round an interval after
 * the cast's `end`; an NPC already fighting, or one Attack may not engage, does not. */
export function fightBack<R extends Effected>(
  world: World,
  actor: CharacterId,
  body: EntityId,
  r: R,
  mint: Mint,
  end: number,
  steps: Steps,
): R {
  const hurt = r.ops.find(
    (o): o is Extract<DeltaOp, { op: 'resource.adjust' }> =>
      o.op === 'resource.adjust' &&
      world.entities[o.entity_id]?.kind === 'npc' &&
      same(o.resource, resourceRef(world, 'hp')) &&
      !slain(world, r.levels, o.entity_id),
  )?.entity_id;
  if (
    !hurt ||
    engaged(world, body) ||
    !visible(world, actor, hurt) ||
    attackRefused(world, actor, hurt)
  )
    return r; // never a retarget; an unseen NPC is not present to Attack (hiddenTarget)
  const fight = opened(world, actor, body, hurt, mint, end, steps);
  return { ...r, ops: [...r.ops, ...fight.ops], lines: [...r.lines, ...fight.narration] };
}

// A spell cannot do by a status what it may not do by damage (loka-w9id); a reaction's status can.
const drainsFlagged = (
  world: World,
  npc: EntityId,
  status: Extract<Effect, { op: 'status.apply' }>['status'],
) => {
  const target = world.entities[npc];
  const spec = specOf(world, status);
  return (
    target?.kind === 'npc' &&
    target.unattackable &&
    !!spec &&
    ticksOf(spec).some((t) => t.resource.key === 'hp' && t.per_tick < 0)
  );
};

const hp = (world: World, npc: EntityId) =>
  key({ kind: 'resource', resource: resourceRef(world, 'hp'), entity_id: npc });
// An NPC an earlier damage step of this spell brought to 0 takes no later effect.
const slain = (world: World, levels: Levels, npc: EntityId) => levels[hp(world, npc)] === 0;

// The loss after resistances, stopping at 0; a loss to 0 closes the NPC's encounter when it is the
// only opponent (as a fatal status tick, status/job.ts) and runs the death sequence, the caster the
// killer and credited (deathCredit's cast path), its drops drawn after the spell's check. An NPC
// without an hp pool takes nothing.
function damage<R extends Effected>(
  world: World,
  command: Cause,
  mint: Mint,
  body: EntityId,
  r: R,
  npc: EntityId,
  s: Extract<Effect, { op: 'damage' }>,
): R {
  const target = world.entities[npc];
  if (target?.kind !== 'npc' || !target.hp || target.unattackable) return r;
  const loss = resisted(world, npc, [s.kind], s.amount);
  const { op, levels } = adjust(world, npc, resourceRef(world, 'hp'), -loss, r.levels, true);
  if (op.from === op.to) return r;
  if (op.to > 0) return { ...r, ops: [...r.ops, op], levels };
  const fight = engaged(world, npc);
  const sole = fight && lastOpponent(fight.row);
  const ops = [...r.ops, op, ...(sole ? closeEncounter(world, npc) : [])];
  const fatal = {
    loss: op,
    owner_id: null,
    killer_id: body,
    credited_character_id: command.payload.actor_id,
  };
  const died = deathSequence(prefix(world, ops), command, fatal, mint, r.rng);
  const events = died.events.map((e, i) => ({ ...e, position: r.position + 1 + i }));
  const fell = world.cartridge.world?.combat?.narration.npc_died; // a round's kill line
  return {
    ...r,
    lines: fell ? [...r.lines, { key: fell }] : r.lines,
    ops: [...ops, ...died.ops],
    events: [...r.events, ...events],
    position: r.position + events.length,
    levels,
    rng: died.rng ?? r.rng,
  };
}

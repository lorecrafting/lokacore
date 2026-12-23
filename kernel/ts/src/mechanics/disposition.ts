// Toolbox row G11: an NPC's disposition toward the player, derived when read from its declared
// conditions (NpcDefinition.disposition), never stored; read by talk (dialogue/selection.ts),
// trade (commerce/shared.ts) and entry (movement/sequence.ts, engage below).
import type { CharacterId, CommandId, DeltaOp, EntityId, Text } from '../contracts.gen.ts';
import { add } from '../foundation/int.ts';
import { cmp } from '../foundation/validate.ts';
import {
  bodyOf,
  event,
  refString,
  type Event,
  type Mint,
  type Steps,
  type World,
  type NpcEntity,
} from '../runtime/decision.ts';
import { holds } from './policy.ts';
import { level, resourceRef } from './resource.ts';
import { living } from './death/shared.ts';
import { admission, helperNotes, packPlan } from './combat/behavior.ts';
import { attackable, engaged, encounterId, npcRef } from './combat/shared.ts';
import { jobId } from './schedule/daily.ts';
import { attacked } from './crow/behavior.ts';
import { running } from './scene/shared.ts';
import { activeStatuses, concealed, cureOps } from './status/shared.ts';
import { escorting, mounted, separate } from './escort/shared.ts';
import { key, target } from '../foundation/compose.ts';

export type Disposition = 'hostile' | 'wary' | 'friendly';

/**
 * `npc`'s disposition toward `actor`: hostile while its hostile condition holds, else friendly
 * while its friendly one holds, else wary (also for anything without a disposition). Each
 * condition reads `actor` as the actor and `npc` as the target; each leaf adds to `steps.n`.
 */
export function disposition(
  world: World,
  actor: CharacterId,
  npc: EntityId | undefined,
  steps: Steps = { n: 0 },
): Disposition {
  const d = npc === undefined ? undefined : (world.entities[npc] as NpcEntity)?.disposition;
  const ctx = { target: npc, steps };
  if (d?.hostile && holds(world, actor, d.hostile, ctx)) return 'hostile';
  return d?.friendly && holds(world, actor, d.friendly, ctx) ? 'friendly' : 'wary';
}

type Actor = { readonly id: CommandId; readonly payload: { readonly actor_id: CharacterId } };

/**
 * The encounter a hostile NPC opens on the actor's body walking into `there` (`hostileAt`), as
 * Attack opens one: the first round at now + the interval, no draw; the receipt says `engage`.
 * An NPC declaring `arrest` (toolbox row 35) instead moves the body to `arrest.to`, saying its
 * narration, with one entity_entered_room at `position`; nothing when `there` is `to` or
 * `arrests` is false (the caller's fall). `only`: the NPCs that may (metBy), else any; `out`: of its
 * pack, who does not join.
 */
export function engage(
  world: World,
  command: Actor,
  body: EntityId,
  there: EntityId,
  mint: Mint,
  steps: Steps,
  position: number,
  arrests = true,
  only?: ReadonlySet<EntityId>,
  out?: (id: EntityId) => boolean,
): { ops: DeltaOp[]; narration: Text[]; events: Event<'entity_entered_room'>[] } {
  const actor = command.payload.actor_id;
  const npc = hostileAt(world, actor, there, steps, arrests, only);
  const d = npc && (world.entities[npc] as NpcEntity).disposition!;
  const to = d?.arrest && world.roomIds[refString(d.arrest.to)];
  const fight =
    npc && !to ? opened(world, actor, body, npc, mint, world.state.clock, steps, out) : NONE;
  const ops = to ? [arrived(body, there, to), ...separate(world, actor, 0)] : fight.ops;
  if (!ops.length) return { ops: [], narration: [], events: [] };
  // Row 16: a spotted entrant is caught; its concealment ends with the encounter or the arrest.
  const hiding = activeStatuses(world, body)
    .filter(({ spec }) => spec.concealment)
    .map(({ status }) => status);
  return {
    ops: [...ops, ...cureOps(world, body, hiding)],
    narration: [{ key: to ? d!.arrest!.narration : d!.engage! }, ...fight.narration],
    events: to
      ? [
          event(world, command, mint, position, {
            type: 'entity_entered_room',
            entity_id: body,
            room_id: to,
          }),
        ]
      : [],
  };
}

/** The NPCs `ops` brought from `prior` that declare `disposition.attacks_on_arrival`: not one who travels with the player
 * (an escort, also as its bond ends; a ridden mount), nor one the player came to last. */
export function attackers(prior: World, command: Actor, ops: readonly DeltaOp[]) {
  const { actor_id } = command.payload;
  const last = new Map(
    ops.map((o, i) => [o.op === 'entity.transfer' ? o.entity_id : undefined, i]),
  );
  return [...last].flatMap(([id, at]) =>
    id !== undefined &&
    (prior.entities[id] as NpcEntity)?.disposition?.attacks_on_arrival &&
    at > (last.get(bodyOf(prior, actor_id)) ?? -1) &&
    !escorting(prior, id) &&
    mounted(prior, actor_id) !== id
      ? [id]
      : [],
  );
}

/**
 * The encounter one of `came` (`attackers`) opens where the player is, `world` being the world after `ops`: as `engage`,
 * but its first round is due an interval after the time passed. An op joins the writer group of an earlier write of
 * what it writes (a cure, of a status this decision gave), as a target has one group (compose.ts). A pack member born
 * in this decision joins no fight in it.
 */
export function metBy(
  world: World,
  command: Actor,
  came: readonly EntityId[],
  ops: readonly DeltaOp[],
  mint: Mint,
  steps: Steps,
  group: number,
): { ops: DeltaOp[]; narration: Text[] } {
  const body = bodyOf(world, command.payload.actor_id);
  const there = body && world.state.containers[body];
  if (!there || engaged(world, body) || !level(world, body, resourceRef(world, 'hp')))
    return { ops: [], narration: [] };
  const born = new Set(ops.flatMap((o) => (o.op === 'entity.create' ? [o.identity.id] : [])));
  const met = engage(world, command, body, there, mint, steps, 0, false, new Set(came), (id) =>
    born.has(id),
  );
  const groups = new Map(met.ops.length ? ops.map((o) => [key(target(o)), o.writer_group]) : []);
  const joined = (o: DeltaOp) => ({ ...o, writer_group: groups.get(key(target(o))) ?? group });
  return { ops: met.ops.map(joined), narration: met.narration };
}

const arrived = (body: EntityId, there: EntityId, to: EntityId) =>
  ({
    op: 'entity.transfer',
    writer_group: 0,
    entity_id: body,
    source_id: there,
    destination_id: to,
  }) as const;

/**
 * The first NPC in `there`, in EntityId order, living, unengaged, `attackable` with hp and an engage
 * line (with combat) or an arrest (row 35), hostile to `actor` and seeing its body (status
 * reader 8); none in a sanctuary or during a scene.
 * ponytail: read before the move's own writes (the room, an expedition's faction fact), so a room- or presence-relative
 * leaf reads the room left; read after them when a sampler needs one.
 */
function hostileAt(
  world: World,
  actor: CharacterId,
  there: EntityId,
  steps: Steps,
  arrests: boolean,
  only?: ReadonlySet<EntityId>,
) {
  if (world.rooms[there]?.sanctuary || running(world, actor)) return;
  const combat = !!world.cartridge.world?.combat;
  const candidates = Object.keys(world.entities)
    .filter((id) => {
      const npc = world.entities[id] as NpcEntity;
      return (
        world.state.containers[id] === there &&
        (!only || only.has(id as EntityId)) &&
        ((combat &&
          attackable(world, actor, id as EntityId) &&
          npc.hp &&
          npc.disposition?.engage) || // no hp, no fight (loka-xyyd)
          // An arrest skipped (a fall, or `to` is this room) lets a later fighter engage.
          (arrests &&
            npc.disposition?.arrest &&
            world.roomIds[refString(npc.disposition.arrest.to)] !== there)) &&
        living(world, id) &&
        !engaged(world, id as EntityId) &&
        !concealed(world, bodyOf(world, actor)!, id as EntityId) // status reader 8
      );
    })
    .sort(cmp) as EntityId[];
  return candidates.find((id) => disposition(world, actor, id, steps) === 'hostile');
}

const NONE = { ops: [] as DeltaOp[], narration: [] as Text[] };
/** `npc`'s encounter with `actor`'s body in its room, its pack beside it but for those `out`, the first round an interval after `from`
 * (row 29b, loka-kgd.101: a spell's hit, from the cast's end); none for an NPC without a round job. */
export function opened(
  world: World,
  actor: CharacterId,
  body: EntityId,
  npc: EntityId,
  mint: Mint,
  from: number,
  steps: Steps,
  out: (id: EntityId) => boolean = () => false,
): { ops: DeltaOp[]; narration: Text[] } {
  const job = npcRef(world, npc);
  const roster = admission(world, npc, steps)?.filter((id) => !out(id));
  // a pack kept off (population/shared.ts suppressed) fights no one, as Attack refuses it
  if (!job || (packPlan(world, npc) && !roster?.includes(npc))) return NONE;
  const encounter_id = encounterId(mint);
  const job_id = jobId(mint);
  const ops: DeltaOp[] = [
    {
      op: 'encounter.open',
      writer_group: 0,
      encounter_id,
      character_id: actor,
      body_id: body,
      npc_id: npc,
      room_id: world.state.containers[npc]!,
      job_id,
      ...(roster && { active_ids: roster, next_opponent_id: npc }),
    },
    {
      op: 'job.schedule',
      writer_group: 0,
      job_id,
      job,
      encounter_id,
      due_time: add(from, world.cartridge.world!.combat!.interval),
    },
    ...attacked(world, npc, encounter_id),
  ];
  return { ops, narration: helperNotes(world, npc, roster) ?? [] };
}

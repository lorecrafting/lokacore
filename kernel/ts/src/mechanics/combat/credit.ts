import type { DeltaOp, DomainEvent } from '../../contracts.gen.ts';
import { bodyOf, refString, type World } from '../../runtime/decision.ts';
import type { Actor } from '../../runtime/proposal.ts';
import { same } from '../../foundation/compose.ts';
import { jobCommandId } from '../../foundation/id_source.ts';
import { resourceRef } from '../resource.ts';
import { value } from '../fact.ts';
import { grant } from '../levelling/shared.ts';
import { ally } from './shared.ts';
import { asStruck, helpless, worth } from './win.ts';

type Death = DomainEvent & { payload: Extract<DomainEvent['payload'], { type: 'entity_died' }> };
type Attack = Extract<DomainEvent['payload'], { type: 'attack_result' }>;
type Create = Extract<DeltaOp, { op: 'entity.create' }>;
type Ending = Extract<DeltaOp, { op: 'encounter.close' | 'encounter.advance' }>;

/** A real fatal delivery consumes its newly hydrated corpse before final adoption. `before`: the world the command found. */
export function deathCredit(
  world: World,
  event: DomainEvent,
  ops: readonly DeltaOp[],
  events: readonly DomainEvent[],
  root: Actor,
  before: World,
): DeltaOp[] {
  const p = event.payload;
  if (p.type !== 'entity_died' || !p.victim_definition || !p.credited_character_id) return [];
  const mapping = world.cartridge.world?.death_credit?.find(
    (m) =>
      same(m.npc, p.victim_definition) &&
      world.entityIds[refString(m.npc)] === p.victim_id &&
      world.roomIds[refString(m.room)] === p.room_id,
  );
  const fact = mapping && value(world, p.credited_character_id, mapping.fact) === false;
  // Toolbox row 4: a credited kill of a listed NPC definition grants its experience.
  const kill = worth(world, p.victim_definition);
  if (!fact && !kill) return [];
  const fatal = fatalOf(world, { ...event, payload: p }, ops, events, root);
  if (!fatal) return [];
  const { group } = fatal;
  const credited: DeltaOp[] = fact
    ? [
        {
          op: 'fact.assign',
          writer_group: group,
          fact: mapping.fact,
          scope: { kind: 'player', character_id: p.credited_character_id },
          expected: false,
          value: true,
        },
      ]
    : [];
  return unmet(world, p, fatal, before)
    ? credited
    : [...credited, ...grant(world, p.credited_character_id, kill, group)];
}

// Whether the foe never could have struck back, judged as the blow found it: a round's kill in its fight's row, a spell's before the cast.
function unmet(
  world: World,
  p: Death['payload'],
  { ending, after }: NonNullable<ReturnType<typeof fatalOf>>,
  before: World,
) {
  const actor = p.credited_character_id!;
  if (!ending) return helpless(before, actor, p.victim_id);
  const row = ending.expected ?? world.state.encounters![ending.encounter_id];
  return helpless(asStruck(world, p.victim_id, after), actor, p.victim_id, row);
}

/** The fatal op's writer group and the ops after it, and for a round's kill the op that ended the round. */
function fatalOf(
  world: World,
  event: Death,
  ops: readonly DeltaOp[],
  events: readonly DomainEvent[],
  root: Actor,
) {
  const p = event.payload;
  const creation = ops.find((o) => o.op === 'entity.create' && o.identity.id === p.corpse_id);
  if (!creation || creation.op !== 'entity.create' || !corpseValid(world, event, creation)) return;
  const ending = spellKill(world, event, root)
    ? undefined
    : roundKill(world, event, ops, events, creation, root);
  if (ending === null) return;
  const at = ops.findIndex(
    (o) =>
      o.op === 'resource.adjust' &&
      o.writer_group === creation.writer_group &&
      o.entity_id === p.victim_id &&
      same(o.resource, resourceRef(world, 'hp')) &&
      o.from > 0 &&
      o.to === 0,
  );
  return at < 0 ? undefined : { group: creation.writer_group, ending, after: ops.slice(at) };
}

// Row 29b (loka-kgd.101): the root command is the player's cast, its body the killer.
function spellKill(world: World, event: Death, root: Actor) {
  const p = event.payload;
  return (
    'type' in root.payload &&
    root.payload.type === 'cast' &&
    event.causation_id === (root.id as string) &&
    p.credited_character_id === root.payload.actor_id &&
    p.killer_id === bodyOf(world, root.payload.actor_id)
  );
}

// The op that ended the round the kill was made in, through its attack_result; null when no round made it.
function roundKill(
  world: World,
  event: Death,
  ops: readonly DeltaOp[],
  events: readonly DomainEvent[],
  creation: Create,
  root: Actor,
) {
  const attack = attackOf(event, events);
  const opening = openingKill(world, event, root);
  if (!attack || attack.payload.type !== 'attack_result') return null;
  const { encounter_id } = attack.payload;
  // The round's own write names the job that ran: its close, or its advance when a pack fights on.
  // Matched by the death's cause, since a merged group may hold another job's close (a status tick).
  const ending = ops.find(
    (o): o is Ending =>
      (o.op === 'encounter.close' || o.op === 'encounter.advance') &&
      o.writer_group === creation.writer_group &&
      o.encounter_id === encounter_id &&
      (opening || jobCommandId(o.job_id, event.logical_time) === (event.causation_id as string)),
  );
  return ending && occurrenceValid(world, event, attack.payload, ending, opening) ? ending : null;
}

// Diku rounds (loka-kgd.197): an Attack's own round 1 runs on a job never scheduled.
function openingKill(world: World, event: Death, root: Actor) {
  return (
    world.cartridge.world?.combat?.initiative === true &&
    'type' in root.payload &&
    root.payload.type === 'attack' &&
    event.causation_id === (root.id as string)
  );
}

function occurrenceValid(
  world: World,
  event: Death,
  attack: Attack,
  ending: Ending,
  opening: boolean,
) {
  const p = event.payload;
  const encounter = world.state.encounters?.[attack.encounter_id];
  return (
    !!encounter &&
    encounter.character_id === p.credited_character_id &&
    // Party credit (row 6b): the player's body or a listed ally made the kill.
    (encounter.body_id === p.killer_id || ally(world, encounter.character_id, p.killer_id)) &&
    p.credited_character_id !== null &&
    bodyOf(world, p.credited_character_id) === encounter.body_id &&
    // The primary, or any member of the pack's roster at the round's start (loka-lpq6).
    (encounter.npc_id === p.victim_id || !!ending.expected?.active_ids?.includes(p.victim_id)) &&
    encounter.room_id === p.room_id &&
    (opening || jobRan(world, event, ending))
  );
}

function jobRan(world: World, event: Death, ending: Ending) {
  const job = world.state.jobs?.[ending.job_id];
  return (
    !!job &&
    job.status === 'completed' &&
    job.encounter_id === ending.encounter_id &&
    job.due_time === event.logical_time &&
    jobCommandId(ending.job_id, job.due_time) === (event.causation_id as string)
  );
}

function corpseValid(world: World, event: Death, creation: Create) {
  const p = event.payload;
  const corpse = world.entities[p.corpse_id];
  const identity = world.state.created?.[p.corpse_id];
  return (
    corpse?.kind === 'item' &&
    !!identity &&
    same(identity, creation.identity) &&
    same(identity.definition, world.cartridge.world?.death?.npc_corpse) &&
    identity.origin.kind === 'death' &&
    identity.origin.event_id === event.id &&
    identity.origin.victim_id === p.victim_id &&
    identity.origin.owner_id === null &&
    world.state.containers[p.corpse_id] === p.room_id
  );
}

function attackOf(event: Death, events: readonly DomainEvent[]) {
  const p = event.payload;
  return events.find(
    (e) =>
      e.payload.type === 'attack_result' &&
      e.causation_id === event.causation_id &&
      e.position < event.position &&
      e.payload.target_id === p.victim_id &&
      e.payload.attacker_id === p.killer_id &&
      e.payload.loss > 0,
  );
}

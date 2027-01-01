// One round's attack and injury, plus Diku rounds' initiative draw (loka-kgd.197); swings.ts rolls the blows.
import { status, used } from '../skills.ts';
import type {
  BlowStat,
  DefinitionRef,
  WorldSettings,
  Command,
  DeltaOp,
  DomainEvent,
  EncounterId,
  EncounterRow,
  EntityId,
  TextKey,
} from '../../contracts.gen.ts';
import { refString, type Mint, type World } from '../../runtime/decision.ts';
import { apply } from '../../runtime/apply.ts';
import { add, mul, saturate } from '../../foundation/int.ts';
import { KernelError } from '../../foundation/error.ts';
import { aboveFloor, adjust, level, recoveryAdjustments, resourceRef } from '../resource.ts';
import { deathSequence } from '../death/sequence.ts';
import { derived, npcValue } from '../attribute/shared.ts';
import { clearBleed, currentBleed, wound } from '../bleed/shared.ts';
import { fact, positionOf } from '../position/shared.ts';
import { assigned } from '../fact.ts';
import { equipped } from '../lookups.ts';
import { broken, wear } from './durability.ts';
import { draw, swings, type Profile } from './swings.ts';
import type { CombatEvent, Round } from './round.ts';
import { ally, lastOpponent, npcRef } from './shared.ts';
import { barring } from '../status/bars.ts';
import { helpless, worth } from './win.ts';

export function prefix(world: World, ops: readonly DeltaOp[], due = world.state.clock): World {
  const during =
    due === world.state.clock ? world : { ...world, state: { ...world.state, clock: due } };
  const result = apply(during, ops, false);
  if ('fault' in result) throw new KernelError(result.fault.code);
  return result.world;
}

// Row 6b: an ally strikes the player's target, last; a round whose rejected draws left fewer
// than two of its budget (hit, damage) skips the ally's turn (two left can still exhaust the
// budget on a rejected hit draw; mechanics.md row 6b and Swings state the limit).
const allyFits = (r: Round) => r.draws <= r.budget - 2;

/** Diku rounds (loka-kgd.197): one uniform(2) a round, 0 the player's side first; else odd rounds. */
export const playerFirst = (world: World, row: EncounterRow, r: Round) =>
  world.cartridge.world!.combat!.initiative ? draw(r, 2) === 0 : row.round % 2 === 1;

export function attack(
  world: World,
  command: Pick<Command, 'id'>,
  mint: Mint,
  encounter_id: EncounterId,
  row: EncounterRow,
  attacker_id: EntityId,
  r: Round,
  close: DeltaOp,
) {
  const player = attacker_id === row.body_id;
  const foe = !player && !ally(world, row.character_id, attacker_id);
  if ((!player && !foe && !allyFits(r)) || skipped(world, attacker_id, player, r)) return;
  const target_id = foe ? row.body_id : row.npc_id;
  const profile = attackProfile(world, row, attacker_id, player, r);
  if (profile.ammo) shoot(world, row, profile.ammo, r);
  const { count, hits, damage, prevented_by } = swings(world, row, target_id, profile, foe, r);
  const hit = hits > 0;
  const sleeping = foe && positionOf(world, row.character_id) === 'sleeping';
  const loss = Math.min(
    aboveFloor(world, target_id, resourceRef(world, 'hp')),
    mul(damage, sleeping ? world.cartridge.world!.combat!.sleep_multiplier : 1),
  );
  r.events.push(
    attackEvent(world, command, mint, ++r.position, {
      type: 'attack_result',
      encounter_id,
      attacker_id,
      target_id,
      hit,
      loss,
      ...(prevented_by && { prevented_by }),
    }),
  );
  if (count > 1 && hit) (r.volleys ??= {})[r.events.length - 1] = { count, hits };
  if (hit && profile.worn) wear(world, row, profile.worn, r);
  if (!loss && damage > 0 && sleeping) wake(prefix(world, [], r.due_time), row, r); // a blow at the hp floor takes nothing, yet still wakes
  if (loss && injure(world, command, mint, row, attacker_id, target_id, loss, sleeping, r, close))
    if (player) learn(world, row, profile.skill, r);
}

// Toolbox row 17: a shot spends one of the body's ammo pool and makes the foe wait this round.
// A status barring the blow tells its authored skipped line, else the engine line combat.skipped
// naming the status; the player's own line has no actor (loka-x6t.30).
function skipped(world: World, attacker: EntityId, player: boolean, r: Round) {
  const spec = barring(world, attacker)('attack');
  if (spec)
    r.notes.push({
      key: spec.narration.skipped ?? ('combat.skipped' as TextKey),
      bindings: { status: spec.name },
      ...(!player && { participants: { actor: attacker } }),
    });
  return !!spec;
}

function shoot(world: World, row: EncounterRow, ammo: DefinitionRef, r: Round) {
  r.ops.push({ ...adjust(world, row.body_id, ammo, -1, {}).op, at: r.due_time });
  r.shot = true;
}

function attackEvent(
  world: World,
  command: Pick<Command, 'id'>,
  mint: Mint,
  position: number,
  payload: Extract<DomainEvent['payload'], { type: 'attack_result' }>,
): CombatEvent {
  return {
    id: mint() as DomainEvent['id'],
    world_context_id: world.context,
    scope: { kind: 'instance', world_context_id: world.context },
    logical_time: world.state.clock,
    position,
    causation_id: command.id as string as DomainEvent['causation_id'],
    correlation_id: command.id as string as DomainEvent['correlation_id'],
    payload,
  };
}

// Row 6b: an NPC's death, by the player's or an ally's blow, credits the player. Whether the blow killed.
// size: allow 42, the fatal branch passes the round's RNG to drop rolls and takes it back
function injure(
  world: World,
  command: Pick<Command, 'id'>,
  mint: Mint,
  row: EncounterRow,
  attacker_id: EntityId,
  target_id: EntityId,
  loss: number,
  sleeping: boolean,
  r: Round,
  close: DeltaOp,
) {
  const body = target_id === row.body_id;
  const fatalLoss = damage(world, target_id, loss, r);
  if (fatalLoss.to === 0) {
    const closingOps = [
      fatalLoss,
      ...(body || lastOpponent(row) ? [close] : []),
      ...(body ? clearBleed(world, target_id) : []),
    ];
    r.ops.push(...closingOps.slice(1));
    const died = deathSequence(
      prefix(world, closingOps, r.due_time),
      command,
      {
        loss: fatalLoss,
        owner_id: body ? row.character_id : null,
        killer_id: attacker_id,
        credited_character_id: body ? null : row.character_id,
      },
      mint,
      r.rng,
    );
    r.rng = died.rng!;
    r.ops.push(...died.ops);
    r.events.push(...died.events.map((e) => ({ ...e, position: ++r.position })));
  } else {
    if (body) recordBleed(world, attacker_id, target_id, mint, r);
    if (sleeping) wake(prefix(world, [fatalLoss], r.due_time), row, r);
  }
  return fatalLoss.to === 0;
}

// A win by the player's own blow is one use of the skill it was struck with (loka-kgd.201), `world` being as the blow
// found it; a foe worth no experience, or that could not have struck back, teaches nothing.
function learn(world: World, row: EncounterRow, skill: DefinitionRef | undefined, r: Round) {
  const foe = row.npc_id;
  if (!worth(world, npcRef(world, foe)) || helpless(world, row.character_id, foe, row)) return;
  const run = { ops: [], position: r.position, facts: {} };
  const learnt = used(world, row.character_id, run, skill);
  r.ops.push(...learnt.ops);
  r.position = learnt.position;
}

function damage(world: World, target: EntityId, loss: number, r: Round) {
  const hp = resourceRef(world, 'hp');
  const op = { ...adjust(world, target, hp, -loss, {}).op, at: r.due_time };
  r.ops.push(op);
  return op;
}

function recordBleed(world: World, attacker: EntityId, body: EntityId, mint: Mint, r: Round) {
  const prior = currentBleed(world, body);
  const applied = wound(world, attacker, body, mint);
  r.ops.push(...applied);
  const effect = applied.find((op) => op.op === 'bleed.transition');
  if (effect?.op === 'bleed.transition' && effect.value.active) {
    const spec = world.cartridge.bleeds![refString(effect.value.effect!)];
    r.notes.push({ key: prior ? spec.narration.refreshed : spec.narration.applied });
  }
}

function wake(at: World, row: EncounterRow, r: Round) {
  const wake = assigned(
    at,
    row.character_id,
    { ops: recoveryAdjustments(at, row.body_id, 'standing'), position: r.position, facts: {} },
    { fact: fact(at), value: 'standing' as never },
  );
  r.ops.push(...wake.ops);
  r.position = wake.position;
}

function attackProfile(
  world: World,
  row: EncounterRow,
  attacker_id: EntityId,
  player: boolean,
  r: Round,
): Profile {
  const npc = world.entities[player ? row.npc_id : attacker_id];
  if (npc.kind !== 'npc' || !npc.attack) throw new KernelError('precondition_failed');
  const table = world.cartridge.world?.derived;
  if (!player)
    return table && npc.attributes
      ? bonused(npc.attack, table, (s) =>
          derived(world, row.character_id, s, (a) => npcValue(world, attacker_id, a)!),
        )
      : npc.attack;
  const wielded = equipped(world, row.body_id, 'wield');
  const weapon = wielded?.item.weapon;
  const usable =
    weapon &&
    status(world, row.character_id, weapon.skill, r.steps).usable &&
    !broken(world, row.character_id, wielded!.id, weapon);
  // Toolbox row 17: a ranged weapon strikes only as round 1's shot, while its ammo pool holds one.
  const ammo = weapon?.ranged?.ammo;
  const shot = usable && ammo && row.round === 1 && level(world, row.body_id, ammo)! >= 1;
  // Only the weapon's own attack carries its material tags (toolbox row G2, PM ruling).
  const base: Profile =
    usable && (!ammo || shot)
      ? {
          ...weapon.attack,
          tags: wielded!.item.tags,
          skill: weapon.skill,
          ...(shot && { ammo }),
          ...(weapon.durability && { worn: { ...weapon.durability, id: wielded!.id } }),
        }
      : world.cartridge.world!.combat!.player_attack;
  const bonus = (s?: BlowStat) => derived(world, row.character_id, s, undefined, base.skill);
  return struck(table ? bonused(base, table, bonus) : base, r.move?.strike);
}

// The player's blows in the round of a move that strikes (mechanics.md "Moves").
const struck = (own: Profile, strike: NonNullable<Round['move']>['strike']): Profile =>
  strike ? { ...raised(own, strike.chance, strike.damage), attacks: strike.attacks } : own;

// Row 2's hit and damage bonuses on an attack profile (an NPC's by its own attributes, row G3).
function bonused(
  base: Profile,
  table: NonNullable<WorldSettings['derived']>,
  bonus: (s?: BlowStat) => number,
): Profile {
  return raised(base, bonus(table.hit_chance), bonus(table.damage));
}

/** `base` with its chance and damage raised (or lowered), each clamped. */
const raised = (base: Profile, chance: number, damage: number): Profile => ({
  ...base,
  chance: Math.min(100, Math.max(0, add(base.chance, chance))), // mutate-skip: a roll is below 100
  damage_min: Math.max(0, saturate(base.damage_min + damage)),
  damage_max: Math.max(0, saturate(base.damage_max + damage)),
});

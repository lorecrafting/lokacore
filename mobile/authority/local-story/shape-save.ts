// Is a save that cannot show its first screen damaged, or is the fault ours? Read off its rows (save.md).
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import { custodyValid } from '../../../kernel/ts/src/runtime/created.ts';
import { holds } from '../../../kernel/ts/src/runtime/world.ts';
import { key } from '../../../kernel/ts/src/foundation/compose.ts';
import type { DefinitionRef, ObservedNpc } from '../../../kernel/ts/src/contracts.gen.ts';
import type { Stored } from '../../../kernel/ts/src/foundation/resource.ts';
import {
  refString,
  type ChoiceRow,
  type QuestRow,
  type State,
  type World,
} from '../../../kernel/ts/src/runtime/decision.ts';

// The contract each section's rows are written under (runtime/rows.ts names the sections).
const SHAPES = {
  visited_rooms: 'VisitedRoom',
  observed_npcs: 'ObservedNpc',
  bleeds: 'BleedRow',
  statuses: 'StatusRow',
  levelling: 'LevellingRow',
  built: 'BuiltRow',
  water: 'WaterOccupancy',
  liquids: 'LiquidRow',
  fuel: 'FuelRow',
  patrols: 'PatrolRelation',
  expeditions: 'ExpeditionAttempt',
  population_plans: 'PopulationControl',
  population_slots: 'PopulationSlot',
  crows: 'CrowTransport',
  escorts: 'EscortRelation',
  encounters: 'EncounterRow',
  created: 'EntityIdentity',
  characters: 'CharacterChoice',
  barriers: 'BarrierState',
} as const satisfies { readonly [S in keyof State]?: string };

const bad = (rows: object | undefined, sound: (row: never) => unknown) =>
  !Object.values(rows ?? {}).every((row) => sound(row as never));

// The saved key of a row that names what it is on; undefined when no rule wrote it.
function named(at: string) {
  try {
    return JSON.parse(at) as { resource?: DefinitionRef; status?: DefinitionRef } | null;
  } catch {
    return undefined;
  }
}

// No level below the pool's floor, and none written after now; above its maximum is only capped.
function stored(world: World, at: string, row: Stored) {
  if (![row?.value, row?.at].every(Number.isSafeInteger)) return false;
  const on = named(at)?.resource;
  const pool = world.entityResourceSpecs[at] ?? (on && world.resourceSpecs[key(on)]);
  return !!pool && row.value >= pool.minimum && row.at >= 0 && row.at <= world.state.clock;
}

// What a row names is in this world, wherever it is now: where it may be is the rules' to say.
const known = (world: World, id: string, kind?: string) => {
  const found = Object.hasOwn(world.knownEntities, id) && world.knownEntities[id];
  return !!found && (!kind || found.kind === kind);
};
const defined = (rows: object | undefined, ref?: DefinitionRef) =>
  !!ref && !validate('DefinitionRef', ref).length && Object.hasOwn(rows ?? {}, refString(ref));

/**
 * True when a saved row is damaged, asked only when the first screen throws: the throw alone may be
 * a limit or a bug of ours, and a sound save is never offered Start over.
 */
export function damaged(world: World): boolean {
  const { state } = world;
  return (
    !holds('player_in_one_room', world) ||
    !custodyValid(world) ||
    Object.entries(SHAPES).some(([section, def]) =>
      bad(state[section as keyof typeof SHAPES], (row) => !validate(def, row).length),
    ) ||
    !Object.keys(state.statuses ?? {}).every((at) =>
      defined(world.cartridge.statuses, named(at)?.status),
    ) ||
    bad(state.cooldowns, Number.isSafeInteger) ||
    Object.entries(state.resources ?? {}).some(([at, row]) => !stored(world, at, row)) ||
    bad(
      state.quests,
      (q: QuestRow) =>
        !validate('QuestState', q?.state).length &&
        defined(world.cartridge.quests, q.quest) &&
        (q.bindings === undefined ||
          (Array.isArray(q.bindings) &&
            q.bindings.every(
              (b) => !validate('RoleBinding', b).length && known(world, b.entity_id),
            ))),
    ) ||
    bad(state.observed_npcs, (o: ObservedNpc) => known(world, o.npc_id, 'npc')) ||
    bad(
      state.choices,
      (c: ChoiceRow) =>
        !validate('DefinitionRef', c?.source).length &&
        Array.isArray(c.roles) &&
        Array.isArray(c.choice_ids),
    )
  );
}

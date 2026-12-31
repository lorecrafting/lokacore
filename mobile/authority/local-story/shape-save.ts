// Is a save that cannot show its first screen damaged, or is the fault ours? Read off its rows (save.md).
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import { custodyValid } from '../../../kernel/ts/src/runtime/created.ts';
import { holds } from '../../../kernel/ts/src/runtime/world.ts';
import { key } from '../../../kernel/ts/src/foundation/compose.ts';
import type { Stored } from '../../../kernel/ts/src/foundation/resource.ts';
import type { ChoiceRow, QuestRow, State, World } from '../../../kernel/ts/src/runtime/decision.ts';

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

// No level below the pool's floor, and none written after now; above its maximum is only capped.
function stored(world: World, at: string, row: Stored) {
  if (![row?.value, row?.at].every(Number.isSafeInteger)) return false;
  const pool = world.entityResourceSpecs[at] ?? world.resourceSpecs[key(JSON.parse(at).resource)];
  return !!pool && row.value >= pool.minimum && row.at >= 0 && row.at <= world.state.clock;
}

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
    bad(state.cooldowns, Number.isSafeInteger) ||
    Object.entries(state.resources ?? {}).some(([at, row]) => !stored(world, at, row)) ||
    bad(
      state.quests,
      (q: QuestRow) =>
        !validate('QuestState', q?.state).length &&
        (q.bindings === undefined ||
          (Array.isArray(q.bindings) &&
            q.bindings.every((b) => !validate('RoleBinding', b).length))),
    ) ||
    bad(
      state.choices,
      (c: ChoiceRow) =>
        !validate('DefinitionRef', c?.source).length &&
        Array.isArray(c.roles) &&
        Array.isArray(c.choice_ids),
    )
  );
}

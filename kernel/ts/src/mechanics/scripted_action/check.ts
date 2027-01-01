// A scripted action's check (step.schema.json Check).
import type { EntityId, EventPayload, ScriptedAction } from '../../contracts.gen.ts';
import { uniform } from '../../foundation/rng.ts';
import { event, type Mint, type World } from '../../runtime/decision.ts';
import { value as attributeValue } from '../attribute/shared.ts';
import { level } from '../resource.ts';
import { opposed } from '../skills.ts';
import { fresh } from '../trail.ts';
import type { Cause } from './spell.ts';

type CheckEvent = Extract<EventPayload, { type: 'check_passed' | 'check_failed' }>;

// ponytail: at most 8 draws; at bound 100 one is rejected with probability 96 / 2^32, so
// rng_budget_exhausted (which throws and discards the decision) is practically unreachable.
const DRAWS = 8; // mutate-skip: see above

// The check's result, its event at position 1 and the RNG after it: luck draws one uniform
// integer in [0, 100) and passes below chance; threshold draws nothing and passes when the
// body's value of the resource at admission (before costs) is at least difficulty
// (step.schema.json Check); opposed draws nothing and passes when the actor's skill level
// or attribute is at least its rating (mechanics.md rows 5, G5 and G3).
export function resolve(
  world: World,
  command: Cause,
  mint: Mint,
  check: NonNullable<ScriptedAction['check']>,
  subject_id: EntityId,
  body: EntityId,
) {
  const [n, rng] =
    check.kind === 'luck' ? uniform(world.state.rng, 100, DRAWS) : [0, world.state.rng];
  const actor = command.payload.actor_id;
  // Toolbox row W13: a track check passes on the plan's fresh trail in the actor's room.
  const lead =
    check.kind === 'track'
      ? fresh(world, world.state.containers[body], world.state.clock, check.plan)
      : undefined;
  const passed =
    check.kind === 'luck'
      ? n < check.chance
      : check.kind === 'attribute_threshold'
        ? attributeValue(world, actor, check.attribute) >= check.difficulty
        : check.kind === 'opposed'
          ? opposed(world, actor, check, world.details[subject_id]?.rating ?? 0) // mutate-skip: the compiler asks a rating or an npc
          : check.kind === 'track'
            ? lead !== undefined
            : level(world, body, check.resource)! >= check.difficulty;
  const { id: cartridge_id, version: cartridge_version } = world.cartridge.manifest;
  const payload: CheckEvent = {
    type: passed ? 'check_passed' : 'check_failed',
    check: { cartridge_id, cartridge_version, kind: 'check', key: check.key },
    subject_id,
  };
  const outcome = passed ? ('success' as const) : ('failure' as const);
  return { outcome, rng, event: event(world, command, mint, 1, payload), lead };
}

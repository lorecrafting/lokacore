// Would it happen now (docs/design/build-open-page.md#why-not): one node of a compiled condition judged on the
// playtest's world as admission reads it, and what is so now for a leaf. Pure, so Build asks the game it runs.
import type { DefinitionRef, EntityId, Policy } from '../src/contracts.gen.ts';
import { value as attribute } from '../src/mechanics/attribute/shared.ts';
import { hourOf, skyPhase } from '../src/mechanics/calendar.ts';
import { living } from '../src/mechanics/death/shared.ts';
import { visits } from '../src/mechanics/knowledge/shared.ts';
import { levelling } from '../src/mechanics/levelling/shared.ts';
import { barrierState, questOf } from '../src/mechanics/lookups.ts';
import { holds, read } from '../src/mechanics/policy.ts';
import { livingCount } from '../src/mechanics/population/refs.ts';
import { level as pool, resourceSpec } from '../src/mechanics/resource.ts';
import { level as skill } from '../src/mechanics/skill_level.ts';
import { bodyOf, refString, type World } from '../src/runtime/decision.ts';

export { refString };
export type { DefinitionRef, Policy, World };
/** `depends`: on a target, or whoever an event is about, that is not chosen yet. */
export type Verdict = boolean | 'depends';

/** Whether admission reads this leaf at the action's target (mechanics/policy.ts: read, tagsOf,
 * statusActive, and target_present). */
export const readsTarget = (p: Policy) =>
  p.op === 'target_present' ||
  (p.op === 'status_active' && p.subject === 'target') ||
  ((p.op === 'fact_compare' || p.op === 'fact_at_least') && !!p.subject && !p.npc && !p.item) ||
  (p.op === 'has_tag' && !p.item && !p.barrier && !p.room && p.subject !== 'room');
/** Whether it reads whoever a rule's event is about. */
const readsSubject = (p: Policy) =>
  (p.op === 'status_active' && p.subject === 'subject') ||
  (p.op === 'resource_compare' && !!p.subject);

/** Whether `p` holds on `world` for the player; `target` is an entity id, none while none is chosen; `event`: it is a
 * rule's, whose event brings its own sounds and smells (senses.ts `perceived`). */
export function verdict(world: World, p: Policy, target?: string, event?: boolean): Verdict {
  if (p.op === 'not') {
    const v = verdict(world, p.item, target, event);
    return v === 'depends' ? v : !v;
  }
  if (p.op === 'all' || p.op === 'any') {
    const all = p.op === 'all';
    const kids = p.items.map((k) => verdict(world, k, target, event));
    if (kids.includes(!all)) return !all; // one settles it, whatever the target
    return kids.includes('depends') ? 'depends' : all;
  }
  if (event && p.op === 'cue_perceived') return 'depends';
  if (readsSubject(p) || (!target && readsTarget(p))) return 'depends';
  return holds(world, world.character, p, { target: target as EntityId, steps: { n: 0 } });
}

/** What is so now for the thing leaf `p` reads, as the kernel counts it; undefined where the verdict says it all. */
export function now(
  world: World,
  p: Policy,
  target?: string,
): string | number | boolean | undefined {
  const me = world.character;
  switch (p.op) {
    case 'fact_compare':
    case 'fact_at_least':
      return !target && readsTarget(p)
        ? undefined
        : (read(world, me, p, target as EntityId) as string | number | boolean | undefined);
    case 'quest_state':
      return questOf(world, me, p.quest)?.[1].state;
    case 'time_window':
      return hourOf(world.cartridge, world.state.clock);
    case 'visited_count':
      return visits(world, me, world.roomIds[refString(p.room)]!);
    case 'level_compare':
      return levelling(world, me)?.level ?? 1;
    case 'stat_compare':
      return attribute(world, me, p.attribute);
    case 'skill_compare':
      return skill(world, me, p.skill);
    case 'resource_compare':
      return p.subject ? undefined : poolNow(world, p);
    case 'population_count':
      return livingCount(world, p.plan);
    case 'barrier_state':
      return barrierState(world, p.barrier);
    case 'sky': {
      const f = (['lunar', 'weather', 'season', 'tide'] as const).find((k) => p[k] !== undefined)!;
      return skyPhase(world.cartridge, world.context, world.state.clock, f);
    }
  }
  return undefined;
}

/** The player's pool: a percent of its maximum where the leaf asks for one, rounded down as it is met. */
function poolNow(world: World, p: Extract<Policy, { op: 'resource_compare' }>) {
  const body = bodyOf(world, world.character)!;
  const is = pool(world, body, p.resource);
  if (is === undefined || p.at_least_percent === undefined) return is;
  return Math.floor((is * 100) / resourceSpec(world, body, p.resource)!.maximum);
}

/** The hour person `ref`'s schedule last sent them where they are; undefined where they are somewhere else, or have none. */
export function scheduledAt(world: World, ref: string): number | undefined {
  const npc = world.cartridge.npcs?.[ref];
  const day = npc?.daily_schedule ?? {};
  const hours = Object.keys(day).map(Number);
  const at = whereIs(world, ref);
  if (!hours.length || typeof at === 'string' || !('room' in at)) return undefined;
  const hour = hourOf(world.cartridge, world.state.clock);
  const last = Math.max(...(hours.some((h) => h <= hour) ? hours.filter((h) => h <= hour) : hours)); // before the first: yesterday's last
  const rooms = [day[last]!, ...(npc?.schedule_cases?.[last] ?? []).map((c) => c.room)];
  return rooms.some((r) => refString(r) === at.room) ? last : undefined;
}

/** Where the person or item `ref` is: a room's ref, with whom (`player`, another's ref), `dead`, or nowhere yet. */
export type Where = { room: string } | { held: string } | 'dead' | 'none';
export function whereIs(world: World, ref: string): Where {
  const id = world.entityIds[ref];
  const refOf = (ids: Readonly<Record<string, string>>, of: string) =>
    Object.keys(ids).find((r) => ids[r] === of);
  if (!id || !world.entities[id]) return 'none';
  if (!living(world, id)) return 'dead';
  const at = world.state.containers[id];
  if (!at) return 'none';
  const room = refOf(world.roomIds, at);
  if (room) return { room };
  if (at === bodyOf(world, world.character)) return { held: 'player' };
  const by = refOf(world.entityIds, at);
  return by ? { held: by } : 'none';
}

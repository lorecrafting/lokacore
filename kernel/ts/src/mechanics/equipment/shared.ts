// What of an actor's is worn (21 §8), for every mechanic that asks.
import type { EntityId } from '../../contracts.gen.ts';
import { values, type World } from '../../runtime/decision.ts';

/** True when `at` is one of `body`'s slot holders: what it contains is worn. */
export const wornIn = (world: World, at: EntityId | undefined, body: EntityId | undefined) =>
  values(world.slots).some((h) => h === at && world.state.containers[h] === body);

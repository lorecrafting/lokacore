// The registered world checks for the tests and the simulator: runtime/world.ts holds, plus the one
// that needs runtime/invariants.ts, which the app does not carry (lint/rules/ts-app-no-invariants.yml).
import { check } from './invariants.ts';
import { terminal } from './created.ts';
import { has, keys, type World } from './decision.ts';
import { holds as worldHolds } from './world.ts';

// Every container is a room or a contained entity, so with no cycle (the linear observation
// check, which also holds each declared capacity) every chain of containers ends at a room.
const containmentAcyclic = (world: World) =>
  keys(world.state.containers).every((id) => {
    const c = world.state.containers[id];
    return (
      id !== world.consumed &&
      (has(world.rooms, c) ||
        has(world.state.containers, c) ||
        (c === world.consumed && terminal(world, id)))
    );
  }) &&
  check('containment_acyclic', {
    state: { containers: world.state.containers, capacities: world.capacities },
    result: { changes: [] },
  });

/** True when the registered invariant holds for the world; throws for an unknown id. */
export const holds = (id: string, world: World): boolean =>
  id === 'containment_acyclic' ? containmentAcyclic(world) : worldHolds(id, world);

import { hydrate } from './created.ts';
import { compose, exceeded, type Fault, type Limit, type Spent } from '../foundation/compose.ts';
import type { DeltaOp } from '../contracts.gen.ts';
import { admitted, row, type State, type World } from './decision.ts';
import { maxima } from '../mechanics/resource.ts';

/** The two sections that grow with a world's timers and things, as a proposal's last slice left them. */
export type Own = { jobs?: State['jobs']; containers?: State['containers'] | undefined };

// The state after composing `ops` over the world's state, the fact defaults, the declared
// capacities, the resource specs and the barriers' initial states, or composition's fault. Only
// written sections join the state, so a world that never sets a fact, resource, cooldown,
// barrier or job keeps its earlier state hash. A budget fault names its limit (compose exceeded).
// `own` holds the sections an earlier slice of the same proposal copied: they are written in place,
// so the caller lets go of that slice's state (loka-tf2yw.21). Every other section is copied before it is written.
// `due` is what the due jobs spent, which the whole proposal does not pay again.
export function apply(
  world: World,
  ops: readonly DeltaOp[],
  final = true,
  own: Own = {},
  due?: Spent,
): { state: State; world: World; own: Own } | { fault: Fault; limit?: Limit } {
  const result = compose(base(world), { ops }, final, due);
  if ('fault' in result)
    return result.fault.code === 'budget_exceeded'
      ? { ...result, limit: exceeded(base(world), ops, final, due)! }
      : result;
  // ponytail: copies each written section but `own`'s per call (O(rows)); persistent maps when big.
  const written: Record<string, Record<string, unknown>> = {};
  let clock = world.state.clock;
  for (const { target, value } of result.changes) {
    if (target.kind === 'clock') clock = value as number;
    const [name, at] = row(target) ?? [];
    if (!name) continue;
    written[name] ??= own[name as keyof Own] ?? { ...world.state[name] };
    if (target.kind === 'quest' && value === null) delete written[name][at!];
    else written[name][at!] = value;
  }
  const state = { ...world.state, ...written, clock } as State;
  const hydrated = hydrate(world, state);
  const { jobs = own.jobs, containers = own.containers } = written as Own;
  return hydrated
    ? { state, world: hydrated, own: { jobs, containers } }
    : { fault: { kind: 'fault', code: 'precondition_failed' } };
}

/** What compose reads for `world`: its state, the fact defaults, capacities, resource specs and maxima and
 * the barriers' initial states. */
export const base = (world: World) =>
  ({
    ...world.state,
    fuel_specs: world.fuelSpecs,
    known_entities: world.knownEntities,
    corpse_templates: world.corpseTemplates,
    population_specs: world.populationSpecs,
    fact_defaults: world.factDefaults,
    capacities: world.capacities,
    liquid_specs: world.liquidSpecs,
    resource_specs: world.resourceSpecs,
    entity_resource_specs: world.entityResourceSpecs,
    resource_maxima: Object.assign({}, ...admitted(world).map(([, body]) => maxima(world, body))),
    barrier_initial: world.barrierInitial,
  }) as unknown as Parameters<typeof compose>[0];

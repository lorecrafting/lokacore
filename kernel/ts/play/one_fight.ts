// One fight of the matrix (kernel/ts/play/fight.ts), played with the real round code: its seed's world, the player's body
// moved to the target, then a round at a time until it ends.
import type { Command, DecisionResult, EntityId, PopulationPlan } from '../src/contracts.gen.ts';
import { decode } from '../src/foundation/canonical.ts';
import { elapsedCommandId, id } from '../src/foundation/id_source.ts';
import type { Cartridge, World } from '../src/index.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import { stepElapsed } from '../src/runtime/world.ts';
import { checked, KERNEL, type Kernel } from '../test/sim.ts';
import { wielded } from './wield.ts';

export type Outcome =
  | { end: 'win'; rounds: number; hp: number }
  | { end: 'death' | 'timeout' | 'fled' | 'unborn' }
  | { end: 'refused'; code: string };
export type Find = (w: World) => EntityId | undefined;
export type Row = { experience: number; allocated: Record<string, number> };
export type Matrix = {
  c: Cartridge;
  worlds: World[];
  rounds: number;
  builds: string[];
  wield?: string; // the weapon the player carries into every fight (an item key)
  plain: boolean; // seed 1 takes the plain step too
};

const RUN = id('loka-fights', 'run', 0);
const ELAPSED: Kernel = { ...KERNEL, step: stepElapsed as Kernel['step'] };

// One seed's play: seed 1 keeps every invariant through the simulator's checked step; later seeds
// take the plain step (checking every step took 359 s on the showcase, cartridge.md).
function session(w: World, seed: number, plain: boolean) {
  const p = {
    w,
    n: 0,
    play(kernel: Kernel, command: Command): DecisionResult {
      if (plain || seed > 1) {
        const s = kernel.step(p.w, command, ++p.n);
        p.w = s.world;
        return s.decision;
      }
      const r = checked(kernel, p.w, command, ++p.n);
      if (r.failure)
        throw new Error(`seed ${seed} step ${p.n}: ${r.failure.id} ${r.failure.detail}`);
      p.w = r.world;
      return decode(r.bytes.slice(0, r.bytes.indexOf('\n'))) as unknown as DecisionResult;
    },
  };
  return p;
}
type Session = ReturnType<typeof session>;

// One fight: an unborn target is elapsed to a birth, one wander interval at a time; then the
// player's body joins it with the level's row, and `wield` in hand, and attacks.
export function fight(m: Matrix, s: number, find: Find, row?: Row, plan?: PopulationPlan): Outcome {
  const { rounds, wield } = m;
  const seed = s + 1;
  const p = session(m.worlds[s]!, seed, m.plain);
  let foe = find(p.w);
  for (let k = 0; !foe && k < rounds; k++) {
    p.play(ELAPSED, elapsed(p.w, plan!.wander_interval));
    foe = find(p.w);
  }
  if (!foe) return { end: 'unborn' };
  const { w } = p;
  const containers = { ...w.state.containers, [w.body]: w.state.containers[foe]! };
  const levelling = row && { levelling: { ...w.state.levelling, [w.character]: row } };
  // The weapon goes into its slot's holder, as `holders` put it in at genesis (fresh.ts): the
  // item's own location is replaced, so a sword left in another room is still the one in hand.
  const held = wield && wielded(p.w, wield);
  // The weapon's own move goes into `containers` the fight just built, not a map of its own: a map
  // from the untouched state would put the foe's room back as it was.
  const moved = held ? { ...containers, [held.move[0]]: held.move[1] } : containers;
  p.w = {
    ...w,
    state: { ...w.state, containers: moved, ...levelling, ...(held && { facts: held.facts }) },
  };
  const payload = { type: 'attack', actor_id: w.character, target_id: foe };
  const command = { id: id('loka-fights', String(seed), p.n + 1), world_context_id: w.context };
  const attack = p.play(KERNEL, { ...command, payload } as Command);
  if (attack.kind === 'rejected') return { end: 'refused', code: attack.error.code };
  if (attack.kind === 'fault') return { end: 'refused', code: `fault ${attack.code}` };
  return combat(p, foe, rounds, attack);
}

// Each step delivers one combat round, until a death, the target out of the player's room (fled:
// it fled, or its pack withdrew with it), or the round cap. With `initiative` the Attack was round 1.
function combat(p: Session, foe: EntityId, rounds: number, attack: DecisionResult): Outcome {
  const body = p.w.body;
  const { initiative, interval } = p.w.cartridge.world!.combat!;
  for (let r = 1; r <= rounds; r++) {
    const decision = r === 1 && initiative ? attack : p.play(ELAPSED, elapsed(p.w, interval));
    const events = decision.kind === 'accepted' ? decision.events : [];
    const died = events.flatMap((e) =>
      e.payload.type === 'entity_died' ? [e.payload.victim_id] : [],
    );
    if (died.includes(body)) return { end: 'death' };
    if (died.includes(foe))
      return { end: 'win', rounds: r, hp: level(p.w, body, resourceRef(p.w, 'hp'))! };
    const { containers } = p.w.state;
    if (containers[foe] !== containers[body]) return { end: 'fled' };
  }
  return { end: 'timeout' };
}

// The authority's elapsed delivery of the next `by` logical seconds.
function elapsed(w: World, by: number): Command {
  const [from, until] = [w.state.clock, w.state.clock + by];
  const payload = { type: 'elapsed', actor_id: w.character, run_id: RUN, from, until };
  const cid = elapsedCommandId(RUN, w.context, from, until);
  return { id: cid, world_context_id: w.context, payload } as Command;
}

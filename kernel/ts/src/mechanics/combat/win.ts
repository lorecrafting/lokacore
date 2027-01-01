// What a kill is worth (mechanics.md "A win"): the one test of whether the foe could have struck back,
// read by practice (round_attack.ts) and experience (credit.ts), and the list an encounter keeps for it.
import type {
  CharacterId,
  DefinitionRef,
  DeltaOp,
  EncounterRow,
  EntityId,
} from '../../contracts.gen.ts';
import type { World } from '../../runtime/decision.ts';
import { same } from '../../foundation/compose.ts';
import { visible } from '../light/shared.ts';
import { barring } from '../status/bars.ts';
import { statusKey } from '../status/shared.ts';
import { attackRefused, engaged } from './shared.ts';

const barred = (world: World, foe: EntityId) => !!barring(world, foe)('attack');

/**
 * The foes still without a chance to strike back as a round ends, `world` being as it ends and `foes` those left in
 * the fight, as `encounter.advance` carries them: no field for none. Round 1 draws from all of them, a later round
 * from the list so far.
 */
export function held(world: World, row: EncounterRow, foes: readonly EntityId[]) {
  const helpless_ids = foes.filter((id) => noChanceYet(row, id) && barred(world, id));
  return helpless_ids.length ? { helpless_ids } : {};
}

const noChanceYet = (row: EncounterRow, foe: EntityId) =>
  row.round === 1 || !!row.helpless_ids?.includes(foe);

/**
 * Whether `foe` had no chance to strike back, `world` being the one the killing blow (or the whole cast)
 * found: in the fight `row`, held at each round's end so far and still held; in none, held, or not one `actor` could
 * have attacked (a sanctuary, a seat, an unseen or unattackable foe).
 */
export const helpless = (
  world: World,
  actor: CharacterId,
  foe: EntityId,
  row: EncounterRow | undefined = engaged(world, foe)?.row,
) =>
  row
    ? noChanceYet(row, foe) && barred(world, foe)
    : barred(world, foe) || !visible(world, actor, foe) || !!attackRefused(world, actor, foe);

/** `world` with the statuses `victim`'s death ended, `after` its fatal op, still on it. */
export function asStruck(world: World, victim: EntityId, after: readonly DeltaOp[]): World {
  const ended = after.flatMap((o) =>
    o.op === 'status.transition' && o.body_id === victim && o.expected
      ? [[statusKey(victim, o.status), o.expected]]
      : [],
  );
  const statuses = { ...world.state.statuses, ...Object.fromEntries(ended) };
  return { ...world, state: { ...world.state, statuses } };
}

/** The experience a win over `npc` is worth (row 4): 0 for one `levelling.kills` does not list. */
export const worth = (world: World, npc: DefinitionRef | undefined) =>
  world.cartridge.world?.levelling?.kills?.find((k) => same(k.npc, npc))?.experience ?? 0;

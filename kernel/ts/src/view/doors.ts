// The door verbs the GameView lists on an exit's door and on a lid (protocol.md GameView): each one
// step would accept now, and each refused with the author's words (barrier opens_reason, closes_reason).
import type {
  AdvertisedAction,
  CharacterId,
  CommandPayload,
  ErrorCode,
  GameError,
} from '../contracts.gen.ts';
import { refusal, type ActionSet, type Offered } from '../commands/actions.ts';
import * as barrier from '../mechanics/barrier/rule.ts';
import type { World } from '../runtime/decision.ts';
import { refusedBy } from './item_pairs.ts';

type Ask = [world: World, actor: CharacterId, a: Offered, set: ActionSet, site: barrier.Site];

export const door = (a: Offered) =>
  a.command === 'knock' || Object.hasOwn(barrier.MOVES, a.command);

// Why step would refuse door verb `a` by `actor` at `site` (an exit's direction or an item's id)
// now, else undefined: admission (refusal), then barrier@1's checks (barrier.transition).
function refused(...[world, actor, a, set, site]: Ask): ErrorCode | GameError | undefined {
  const steps = { n: 0 }; // mutate-skip: one step of the limit
  const payload = { type: a.command, ...site, actor_id: actor } as CommandPayload;
  const code = refusal(world, payload, steps, a.key, set);
  if (code) return code;
  const t =
    a.command === 'knock'
      ? barrier.knock(world, actor, site.direction!)
      : barrier.transition(world, actor, a.command, site, steps);
  return typeof t === 'string' || 'code' in t ? t : undefined;
}
export const doorOffered = (...ask: Ask) => typeof refused(...ask) !== 'string';
/** The refusal of a listed door verb in the author's words, else undefined. */
export function doorTold(...ask: Ask) {
  const why = refused(...ask);
  return typeof why === 'object' ? why : undefined;
}

/** The verbs of an exit's door, of what `listed` takes. */
export const exitDoor = (
  listed: (fits: (a: Offered) => boolean) => AdvertisedAction[],
  ...[world, actor, set, site]: [World, CharacterId, ActionSet, barrier.Site]
) =>
  listed((a) => door(a) && doorOffered(world, actor, a, set, site)).map((a) =>
    refusedBy(a, doorTold(world, actor, set[a.action_key]!, set, site)),
  );

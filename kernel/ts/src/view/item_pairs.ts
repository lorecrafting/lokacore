// Put and Give list one offer per admitted [item, target] pair on the held item (book-ui.md
// "Item details"); every other action keeps its one offer.
import { LIMITS } from '../contracts.gen.ts';
import type { AdvertisedAction, CharacterId, EntityId, GameError } from '../contracts.gen.ts';
import { giveRefused, keepsakes, recipient } from '../mechanics/containment/shared.ts';
import { visible } from '../mechanics/light/shared.ts';
import { boxes } from '../mechanics/locks.ts';
import { movable } from '../runtime/created.ts';
import type { Steps, World } from '../runtime/decision.ts';

/** The page's own count: never past the limit, so nothing on the page is false for its cost (protocol.md "Budgets"). */
export const unmetered = (): Steps => ({ n: -Number.MAX_SAFE_INTEGER });

/**
 * One drawing's pairs. Who and what is in reach is looked up once, for all the items; `put` and
 * `give` count each family's own work, and one past its limit replaces the whole offer of each item
 * still to come, never a part of its pairs, and never another offer of the page. Use on and Fill or
 * Pour count theirs the same way.
 */
export function itemPairs(
  world: World,
  actor: CharacterId,
  body: EntityId | undefined,
  steps: Steps, // the page's own
  put: Steps,
  give: Steps,
) {
  let open: ReturnType<typeof boxes> | undefined;
  let people: EntityId[] | undefined;
  return (id: string | undefined, command: string, shown: AdvertisedAction) => {
    if (command !== 'put' && command !== 'give') return [shown];
    const item = id as EntityId;
    if (!body || world.state.containers[item] !== body) return [];
    if (command === 'put') {
      if (!movable(world, item)) return [];
      if (!open) {
        open = boxes(world, actor, body, put);
        // As the press refuses a container the actor does not see (commands/action_input.ts hiddenTarget).
        if (typeof open !== 'string')
          for (const id of open.keys()) if (!visible(world, actor, id, steps)) open.delete(id);
      }
      if (open === 'budget_exceeded') return [spent(shown)];
      const found = open;
      const into = [...found].filter(([, { over }]) => !over.has(item)).map(([id]) => id);
      return pairs(item, into, shown, put, (id) => found.get(id)!.refused);
    }
    // A refused item lists no Give pair; exhaustion still replaces the offer.
    if (!shown.available) return shown.reason.code === 'budget_exceeded' ? [shown] : [];
    // The view offers only a recipient the actor sees (dark, concealed); the rule stays as is.
    people ??= (Object.keys(world.entities) as EntityId[]).filter(
      (id) =>
        world.entities[id].kind === 'npc' &&
        visible(world, actor, id, steps) &&
        !recipient(world, id, world.state.containers[body]!),
    );
    return pairs(item, people, shown, give);
  };
}

/** What may be given at all, item by item; the things no one may give are looked up once. */
export function giveAdmission(world: World, give: Steps) {
  let kept: ReturnType<typeof keepsakes> | undefined;
  return (item: EntityId) => giveRefused(world, item, give, (kept ??= keepsakes(world, give)));
}

/** A listed offer with the refusal its author worded, if any. */
export const refusedBy = (a: AdvertisedAction, reason?: GameError): AdvertisedAction =>
  reason && a.available ? { ...a, available: false, reason } : a;

const spent = (shown: AdvertisedAction): AdvertisedAction => ({
  ...shown,
  available: false,
  reason: { code: 'budget_exceeded' },
});

function pairs(
  item: EntityId,
  targets: EntityId[],
  shown: AdvertisedAction,
  cost: Steps,
  refused?: (id: EntityId) => GameError | undefined,
) {
  cost.n += targets.length;
  if (cost.n > LIMITS.query_steps) return [spent(shown)];
  return targets.map((id) => refusedBy({ ...shown, target_ids: [item, id] }, refused?.(id)));
}

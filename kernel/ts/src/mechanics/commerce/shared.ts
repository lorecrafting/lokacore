import {
  LIMITS,
  type CharacterId,
  type CommandPayload,
  type EntityId,
  type ErrorCode,
  type ShopItemView,
  type ShopOffer,
  type TextKey,
} from '../../contracts.gen.ts';
import {
  bodyOf,
  refString,
  type Steps,
  type World,
  type NpcEntity,
} from '../../runtime/decision.ts';
import { living } from '../death/shared.ts';
import { engaged } from '../combat/shared.ts';
import { transfer } from '../resource.ts';
import { carrying, giveRefused } from '../containment/shared.ts';
import { selected } from '../containment/stock.ts';
import { status } from '../skills.ts';
import { disposition } from '../disposition.ts';
import { value } from '../fact.ts';

// A stock offer (toolbox row W11) prices by the count of its set the NPC holds; a friendly discount
// (toolbox row 15) takes the NPC's disposition (row G11), a skill one the skill.
function buyPrice(world: World, actor: CharacterId, npc: EntityId, o: ShopOffer, steps: Steps) {
  const held = o.stock ? selected(world, o.stock.items, npc, o.stock.items.length, steps) : [];
  if (typeof held === 'string') return held;
  const base = held.length ? o.stock!.buy[held.length - 1] : o.buy;
  const d = (world.entities[npc] as NpcEntity).shop!.buy_discount;
  return d &&
    (d.friendly
      ? disposition(world, actor, npc, steps) === 'friendly'
      : status(world, actor, d.skill!, steps).usable)
    ? Math.max(d.minimum, Math.floor((base * d.numerator) / d.denominator))
    : base;
}

// The payee's purse alone refuses the price, which the payer can pay: not the payer's shortfall
// (loka-hcnlh.107). Any other failure (a short payer, a source with gain) stays insufficient_resource.
const unpaid = (world: World, payer: EntityId, payee: EntityId, npc: NpcEntity, price: number) =>
  transfer(world, payer, payee, npc.shop!.resource, price, {}, false)
    ? ('purse_full' as const)
    : ('insufficient_resource' as const);

// A destination with a capacity refuses one more item when full.
function room(world: World, destination: EntityId, steps: Steps) {
  if (world.capacities[destination] === undefined) return undefined;
  let held = 0;
  for (const at of Object.values(world.state.containers)) {
    if (++steps.n > LIMITS.query_steps) return 'budget_exceeded' as const;
    if (at === destination) held++;
  }
  return held >= world.capacities[destination] ? ('invalid_state' as const) : undefined;
}

/**
 * One current offer query serves both the rule and Peg's page; no stock reservation. A hostile
 * shopkeeper (toolbox row G11) refuses as a stale price does.
 */
// size: allow 47, the row 33 stolen-offer match joins the one offer query
export function exchange(
  world: World,
  actor: CharacterId,
  provider: EntityId,
  item: EntityId,
  verb: 'buy' | 'sell',
  price: number,
  steps: Steps = { n: 0 },
) {
  if (++steps.n > LIMITS.query_steps) return 'budget_exceeded' as const;
  const body = bodyOf(world, actor);
  const npc = world.entities[provider];
  if (body && engaged(world, body)) return 'invalid_state' as const;
  if (!body || !npc || !world.entities[item]) return 'not_found' as const;
  if (npc.kind !== 'npc' || !npc.shop) return 'invalid_target' as const;
  if (!living(world, provider) || world.state.containers[provider] !== world.state.containers[body])
    return 'not_present' as const;
  const offer = npc.shop.offers.find((o) => world.entityIds[refString(o.item)] === item);
  if (!offer) return 'invalid_target' as const;
  const current = verb === 'buy' ? buyPrice(world, actor, provider, offer, steps) : offer.sell;
  if (typeof current === 'string') return current;
  if (price !== current || disposition(world, actor, provider, steps) === 'hostile')
    return 'invalid_state' as const;
  const [source, destination] = verb === 'buy' ? [provider, body] : [body, provider];
  // A stock offer moves the first instance of its set the source holds (toolbox row W11).
  const first = offer.stock ? selected(world, offer.stock.items, source, 1, steps) : [item];
  if (typeof first === 'string') return first;
  const moved = first[0];
  if (moved === undefined || world.state.containers[moved] !== source) return 'not_owned' as const;
  // A fence buys only stolen goods, others only clean (rows 33, 34); not_stolen: pass-1 GE3.
  const theft = world.cartridge.world?.theft;
  if (
    verb === 'sell' &&
    theft &&
    (value(world, actor, theft.stolen, moved) === true) !== (offer.stolen === true)
  )
    return offer.stolen ? ('not_stolen' as const) : ('invalid_state' as const);
  const custody =
    verb === 'buy' ? carrying(world, body, steps)(moved) : giveRefused(world, moved, steps);
  if (custody) return custody;
  const full = room(world, destination, steps);
  if (full) return full;
  const paid = transfer(world, destination, source, npc.shop.resource, price);
  return paid
    ? { body, source, destination, paid, moved, shop: npc.shop }
    : unpaid(world, destination, source, npc, price);
}

// An exchange's refusal as its shared code, and the cause that tells it apart (GameError, ShopAction).
export const refusal = (r: Exclude<ReturnType<typeof exchange>, object>) =>
  r === 'not_stolen'
    ? { code: 'invalid_state' as const }
    : r === 'purse_full'
      ? { code: 'insufficient_resource' as const, cause: r }
      : { code: r };

/** `barred`: why the viewer may not `buy` or `sell` at all now, whatever the row (view/services.ts). */
export function shelf(
  world: World,
  viewer: CharacterId,
  provider: EntityId,
  barred: (command: CommandPayload, steps: Steps) => ErrorCode | undefined,
): ShopItemView[] | undefined {
  const npc = world.entities[provider];
  if (npc?.kind !== 'npc' || !npc.shop) return;
  const steps = { n: 0 };
  return npc.shop.offers.map((o) => {
    const item_id = world.entityIds[refString(o.item)];
    const action = (verb: 'buy' | 'sell') => {
      const quoted = verb === 'buy' ? buyPrice(world, viewer, provider, o, steps) : o.sell;
      const price = typeof quoted === 'number' ? quoted : o.buy; // past the budget exchange refuses
      const command = { type: verb, actor_id: viewer, provider_id: provider, item_id };
      const bar = barred({ ...command, quoted_price: price }, steps);
      const result = bar
        ? undefined
        : exchange(world, viewer, provider, item_id, verb, price, steps);
      const why = bar ? { code: bar } : typeof result === 'string' ? refusal(result) : undefined;
      return {
        price,
        available: !why,
        ...(why && { reason: why.code }),
        ...(why && 'cause' in why && { cause: why.cause }),
        ...(result === 'not_stolen' && { message: { key: 'shop.not_stolen' as TextKey } }),
      };
    };
    return {
      item_id,
      name: world.entities[item_id].short,
      buy: action('buy'),
      sell: action('sell'),
    };
  });
}

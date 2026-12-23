// size: allow 340, reconciles conserved penny receipts and shelf custody at each original commit; both receipt line forms
import type {
  Command,
  DecisionResult,
  DefinitionRef,
  DeltaOp,
  EntityId,
  Shop,
  Text,
} from '../../../kernel/ts/src/contracts.gen.ts';
import { key, same } from '../../../kernel/ts/src/foundation/compose.ts';
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import { vary } from '../../../kernel/ts/src/mechanics/alternates.ts';
import { refString, type World, type Accepted } from '../../../kernel/ts/src/runtime/decision.ts';
import type { Db, Meta } from './store.ts';
import { acquiredOnce } from './shop-event.ts';
const SAID = { buy: 'commerce.bought', sell: 'commerce.sold' } as const; // the generic lines commerce/rule.ts said until loka-hcnlh.116
type Row = {
  command_id: string;
  actor_id: string;
  command: string;
  response: string;
  revision: number;
};
function invalid(): never {
  throw new SyntaxError('malformed JSON: inconsistent shop payment');
}

// size: allow 60, one ordered reconciliation loop joins exact money and custody evidence
export function commerceSave(fresh: World, world: World, db: Db, meta: Meta, revision: number) {
  let rows: ReturnType<typeof receipts> | undefined;
  for (const [provider, npc] of Object.entries(world.entities)) {
    if (npc.kind !== 'npc' || !npc.shop) continue;
    const shop = npc.shop,
      spec = world.resourceSpecs[key(shop.resource)];
    const balances = startingBalances(fresh, world, shop.resource, spec.start);
    const custody = offerCustody(fresh, shop);
    for (const { command, decision } of (rows ??= receipts(world, db, meta, revision))) {
      const money = decision.delta.ops.filter(
        (o): o is Money => o.op === 'resource.adjust' && same(o.resource, shop.resource),
      );
      const p = command.payload;
      const shopped = p.type === 'buy' || p.type === 'sell';
      // Each receipt is checked once, under its own shop; another shop's moves only its own currency.
      const seller = shopped ? p.provider_id : (provider as EntityId);
      const sellerShop = (world.entities[seller] as { shop?: Shop } | undefined)?.shop;
      if (!sellerShop) invalid();
      if (shopped && seller === provider)
        shopReceipt(world, provider, shop, custody, command, decision);
      const [payer, recipient] = p.type === 'buy' ? [world.body, seller] : [seller, world.body];
      const payments = shopped
        ? same(sellerShop.resource, shop.resource)
          ? [{ payer, recipient, amount: p.quoted_price }]
          : []
        : money.length
          ? owed(world, command, decision, money)
          : [];
      settle(money, shop.resource, payments, balances, spec, shopped);
      for (const op of decision.delta.ops)
        if (op.op === 'entity.transfer' && Object.hasOwn(custody, op.entity_id)) {
          if (
            custody[op.entity_id] !== op.source_id ||
            !custodyEvidence(world, command, decision, op)
          )
            invalid();
          custody[op.entity_id] = op.destination_id;
        }
    }
    for (const [entity, expected] of Object.entries(balances))
      if (
        world.state.resources?.[
          key({ kind: 'resource', resource: shop.resource, entity_id: entity })
        ]?.value !== expected
      )
        invalid();
    for (const [entity, holder] of Object.entries(custody))
      if (!world.entities[entity] || world.state.containers[entity] !== holder) invalid();
  }
}

// A stock offer's items (row W11) are not tracked: a trade job may move them. Each item starts with
// its starting holder: the shop for a clean offer, any NPC for a fence's stolen one (row 33).
function offerCustody(fresh: World, shop: Shop): Record<string, EntityId> {
  return Object.fromEntries(
    shop.offers
      .filter((o) => !o.stock)
      .map((o) => {
        const id = fresh.entityIds[refString(o.item)]!;
        return [id, fresh.state.containers[id]!];
      }),
  );
}

/** The player's purse and each NPC's the new game made; one a population spawns has a template's start and no purse. */
function startingBalances(fresh: World, world: World, resource: DefinitionRef, start: number) {
  const balances: Record<string, number> = { [world.body]: start };
  for (const [entity_id, e] of Object.entries(world.entities)) {
    const purse = fresh.state.resources?.[key({ kind: 'resource', resource, entity_id })];
    if (e.kind === 'npc' && purse) balances[entity_id] = purse.value;
  }
  return balances;
}

// An elapsed row moving no money and no entity changes nothing below; most elapsed rows are that.
function receipts(world: World, db: Db, meta: Meta, revision: number) {
  const rows = db.getAllSync<Row>(
    `SELECT command_id,actor_id,command,response,revision FROM receipt
    WHERE scope=? AND json_extract(response,'$.kind')='accepted' AND (json_extract(command,'$.payload.type')<>'elapsed'
      OR instr(response,'entity.transfer') OR instr(response,'resource.adjust')) ORDER BY revision`,
    `story/${meta.lineage_id}/${world.character}`,
  );
  let previous = 0;
  return rows.map((row) => {
    if (!Number.isSafeInteger(row.revision) || row.revision <= previous || row.revision > revision)
      invalid();
    previous = row.revision;
    const command: Command = JSON.parse(row.command),
      decision: DecisionResult = JSON.parse(row.response);
    if (
      validate('Command', command).length ||
      validate('DecisionResult', decision).length ||
      command.id !== row.command_id ||
      command.world_context_id !== world.context ||
      row.actor_id !== world.character ||
      !('actor_id' in command.payload) ||
      command.payload.actor_id !== world.character ||
      decision.kind !== 'accepted'
    )
      invalid();
    return { command, decision };
  });
}

// A receipt opens with the shop's own line or the generic one with its actor, each as the command varies it (row W7);
// never rebuild the short. A rule the exchange set off may say more after it.
function said(world: World, { id }: Command, d: Accepted, shop: string, generic: string) {
  const [line] = d.narration ?? [];
  const lines = [{ key: shop }, { key: generic, participants: { actor: world.body } }] as Text[];
  const parts = (l: Text) => [l.key, l.participants ?? null];
  return !!line && vary(world.cartridge, id, lines).some((l) => same(parts(line), parts(l)));
}

// An opted Buy quote or stock offer (row W11) depends on the count held then: check only its shape.
function shopReceipt(
  world: World,
  provider: string,
  shop: Shop,
  custody: Record<string, EntityId>,
  command: Command,
  d: Accepted,
) {
  const p = command.payload;
  if (p.type !== 'buy' && p.type !== 'sell') invalid();
  const outcome = p.type === 'buy' ? 'bought' : 'sold';
  const offer = shop.offers.find((o) => world.entityIds[refString(o.item)] === p.item_id);
  const source = p.type === 'buy' ? provider : world.body,
    destination = p.type === 'buy' ? world.body : provider;
  // not a rule's, but for its restock of the same ware, which joins the exchange's group (hs-1)
  const moves = d.delta.ops.filter(
    (o): o is Transfer => o.op === 'entity.transfer' && o.writer_group === 0,
  );
  const moved = moves[0]?.entity_id as EntityId;
  if (
    p.provider_id !== provider ||
    !offer ||
    (!(p.type === 'buy' && (shop.buy_discount || offer.stock)) &&
      p.quoted_price !== offer[p.type]) ||
    moves.some((o) => o.entity_id !== moved) ||
    (!offer.stock && (moved !== p.item_id || custody[moved] !== source)) ||
    !same(moves[0], {
      op: 'entity.transfer',
      writer_group: 0,
      entity_id: moved,
      source_id: source,
      destination_id: destination,
    }) ||
    d.outcome !== outcome ||
    !said(world, command, d, shop[outcome], SAID[p.type])
  )
    invalid();
  if (!acquiredOnce(world, command, d, moved, destination)) invalid();
}

/** Whether the command itself moved the coin of `op`: a rule's is stamped with its time, whatever group it joined. */
const own = (op: Money) => op.at === undefined;

/** What `command` itself pays in the coin of `money`, each payment exact; none for one with no price in it (a scripted
 * action's cost), or whose price was not due, whose moves only have to follow on (`settle`). */
function owed(world: World, command: Command, d: Accepted, money: readonly Money[]): Payment[] {
  const p = command.payload;
  const currency = money[0]!.resource;
  if (p.type === 'use_transport') {
    const route = world.cartridge.transports?.[refString(p.route)];
    if (!route) invalid();
    // A waived fare leaves no mark on its receipt but the coin it did not take.
    if (!same(route.currency, currency) || !money.some(own)) return [];
    if (p.quoted_fare !== route.fare) invalid();
    const recipient = world.entityIds[refString(route.recipient)];
    return [{ payer: world.body, recipient, amount: route.fare }];
  }
  if (p.type === 'use_service') {
    const service = world.cartridge.services?.[refString(p.service)];
    if (!service) invalid();
    if (!same(service.currency, currency)) return [];
    if (
      p.quoted_price !== service.price ||
      world.entityIds[refString(service.provider)] !== p.provider_id
    )
      invalid();
    const fee = { payer: world.body, recipient: p.provider_id, amount: service.price };
    return service.price ? bankPayments(world, command, fee) : []; // a barter has no fee
  }
  return p.type === 'choose' && d.outcome !== 'check_failed'
    ? answerPayment(world, p, currency)
    : [];
}

function answerPayment(
  world: World,
  p: Extract<Command['payload'], { type: 'choose' }>,
  currency: DefinitionRef,
) {
  const choice = world.state.choices?.[p.continuation_id];
  if (!choice) invalid();
  if (choice.source.kind === 'scene') return [];
  const option = world.cartridge.dialogues?.[refString(choice.source)]?.choices[p.choice_id];
  if (!option) invalid();
  const { lesson_payment: lesson, payment } = option;
  const price = lesson ?? payment;
  if (!price || !same(price.resource, currency)) return [];
  if (choice.status !== 'resolved' || choice.choice_id !== p.choice_id) invalid();
  const role = (of?: string) => choice.roles.find((r) => r.role === of)?.entity_id;
  const [payer, recipient] = lesson
    ? [world.body, role(lesson.to)]
    : [role(payment!.from), world.body];
  if (!payer || !recipient) invalid();
  return [{ payer, recipient, amount: price.amount }];
}

type Transfer = Extract<DeltaOp, { op: 'entity.transfer' }>;
/** Whether `op` is the move the player's own handling `p` of an item makes. */
function handled(world: World, p: Command['payload'], op: Transfer) {
  if (p.type === 'take') return op.destination_id === world.body;
  if (p.type === 'drop')
    return op.source_id === world.body && Object.hasOwn(world.rooms, op.destination_id);
  if (p.type === 'put') return op.source_id === world.body && op.destination_id === p.container_id;
  if (p.type === 'give') return op.source_id === world.body && op.destination_id === p.recipient_id;
  if (p.type === 'wear')
    return op.source_id === world.body && Object.values(world.slots).includes(op.destination_id);
  if (p.type === 'remove')
    return (
      op.destination_id === world.body &&
      op.source_id !== null &&
      Object.values(world.slots).includes(op.source_id)
    );
  return false;
}

// Whether receipt `d` may hold move `op` of a ware. Where the player's own command names what it moves, its first move is
// checked. Any other is the engine's (eaten, crafted, given in talk, a corpse's, a crow's, a rule's), and it has as many
// causes as the engine has mechanics: it only has to follow on from the ware's last holder, as the caller checks. A list
// of the causes known here refused honest saves (loka-kgd.224).
function custodyEvidence(world: World, { payload: p }: Command, d: Accepted, op: Transfer) {
  const first = d.delta.ops.find((o) => o.op === 'entity.transfer' && o.entity_id === op.entity_id);
  if (op !== first) return true; // a rule's, of what the command has moved
  const commands = op.writer_group === 0;
  if (p.type === 'recover_corpse')
    return op.source_id === p.corpse_id
      ? commands && d.outcome === 'corpse_recovered' && op.destination_id === world.body
      : !commands;
  // a dev host's alone: a release refuses the save before this (receipt-save.ts)
  if (p.type === 'dev_hold_item')
    return world.entityIds[refString(p.item)] === op.entity_id
      ? commands && op.destination_id === world.body
      : !commands;
  if (HANDLED.includes(p.type))
    return 'item_id' in p && p.item_id === op.entity_id
      ? commands && handled(world, p, op)
      : !commands;
  return true; // buy, sell: shopReceipt checks the exchange
}
const HANDLED: string[] = ['take', 'drop', 'put', 'give', 'wear', 'remove'];

/**
 * The fee with any bank pair (toolbox row 25): `amount` moves between the body and the vault after
 * a deposit's fee and before a withdraw's.
 */
function bankPayments(world: World, command: Command, fee: Payment) {
  const p = command.payload;
  const benefit =
    p.type === 'use_service' && world.cartridge.services?.[refString(p.service)]?.benefit;
  if (!benefit || (benefit.op !== 'deposit' && benefit.op !== 'withdraw')) return [fee];
  const vault = world.entityIds[refString(benefit.vault)];
  const deposit = benefit.op === 'deposit';
  const [payer, recipient] = deposit ? [world.body, vault] : [vault, world.body];
  const bank = { payer, recipient, amount: benefit.amount };
  return deposit ? [fee, bank] : [bank, fee];
}

type Payment = { payer: string; recipient: string; amount: number };

type Money = Extract<DeltaOp, { op: 'resource.adjust' }>;
/** Takes `ops`, the receipt's moves of `resource`, through `balances`: each of `payments` in turn, its two moves side by
 * side and exact, and any other following on from what its holder had. `only`: the command moves no other coin itself. */
function settle(
  ops: readonly Money[],
  resource: DefinitionRef,
  payments: readonly Payment[],
  balances: Record<string, number>,
  { minimum, maximum }: { minimum: number; maximum: number },
  only: boolean,
) {
  const due = [...payments];
  const move = (entity_id: string, by: number) => ({
    op: 'resource.adjust',
    writer_group: 0,
    resource,
    entity_id,
    from: balances[entity_id],
    to: (balances[entity_id] ?? NaN) + by,
  });
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i]!;
    const [next] = due;
    const pair = next && [move(next.payer, -next.amount), move(next.recipient, next.amount)];
    const paid = !!pair && same(ops.slice(i, i + 2), pair);
    if (!paid && only && own(op)) invalid();
    for (const o of paid ? ops.slice(i, i + 2) : [op]) {
      const had = balances[o.entity_id];
      if (had !== undefined && had !== o.from) invalid();
      if (paid && (had === undefined || o.to < minimum || o.to > maximum)) invalid();
      if (had !== undefined) balances[o.entity_id] = o.to; // none for a purse no new game made
    }
    if (paid) (due.shift(), i++);
  }
  if (due.length) invalid();
}

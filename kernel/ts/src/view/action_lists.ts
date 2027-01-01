// size: allow 376, a move refused by a full queue (loka-yv6fu.2); the viewer's one composed set is handed to every helper; food, water, practical skills, local Knock, G7 get locks and row 33 theft and the row FD7 ask share the composed view list; the viewer is threaded (loka-kgd.150.5); the hotbar's cooldown pair (loka-x6t.135)
import {
  aimedRefused,
  craftRefused,
  policyRefusal,
  queueRefused,
} from '../mechanics/scripted_action/shared.ts';
import { running as modalScene } from '../mechanics/scene/shared.ts';
import { foodActions } from './food.ts';
import { useActions } from './use.ts';
import { bandageActions } from './bleed.ts';
import { liquidActions } from './liquid.ts';
import { readActions } from './read_actions.ts';
import * as light from '../mechanics/light/shared.ts';
import { harvest } from '../mechanics/containment/harvest.ts';
import { escapeDirections } from '../mechanics/combat/flee.ts';
// The GameView lists of an actor's ActionSet (commands/actions.ts resolved; 04 §14, §19; 00 §4.10).
import { LIMITS } from '../contracts.gen.ts';
import type {
  AdvertisedAction,
  CharacterId,
  CommandPayload,
  EntityId,
  ErrorCode,
  Key,
  TargetSpec,
} from '../contracts.gen.ts';
import {
  admission,
  cooling,
  detailAt,
  refusal,
  resolved,
  type ActionSet,
  type Offered,
} from '../commands/actions.ts';
import { bodyOf, type Steps, type World, type NpcEntity } from '../runtime/decision.ts';
import { oneTalk } from '../mechanics/dialogue/fall_through.ts';
import { MODAL, speaks, talkRefused } from '../mechanics/dialogue/shared.ts';
import { holds } from '../mechanics/policy.ts';
import * as barrier from '../mechanics/barrier/rule.ts';
import * as equipment from '../mechanics/equipment/rule.ts';
import * as position from '../mechanics/position/shared.ts';
import { cmp } from '../foundation/validate.ts';
import { carrying } from '../mechanics/containment/shared.ts';
import { unpaid } from '../mechanics/resource.ts';
import { giveAdmission, itemPairs, unmetered } from './item_pairs.ts';
import { theftRefused } from '../mechanics/containment/theft.ts';
import { movable as movableItem } from '../runtime/created.ts';
import { attackRefused } from '../mechanics/combat/shared.ts';
import { askRefused } from '../mechanics/speech/ask.ts';
import { combatOffered } from './combat.ts';
import * as expedition from '../mechanics/expedition/shared.ts';
import { reach } from '../mechanics/lookups.ts';
import { chainRefused } from '../mechanics/locks.ts';

// Shared query context projects exact offers in priority/key order. Scripted actions bind their detail (a
// use scripted action, row G4, lists only its pairs on the held tool, view/use.ts);
// door/equipment/light/food helpers use the same admission as their command rules.
// An actor's current position is not offered again.
const HIDDEN = [
  'where',
  'recover_corpse',
  'consume',
  'bandage',
  'buy',
  'sell',
  'use_service',
  'read',
  'fill',
  'pour',
  ...MODAL,
];
const hidden = (world: World, actor: CharacterId, a: Offered) =>
  HIDDEN.includes(a.command) || (a.command === 'continue' && !modalScene(world, actor));
const byPriority =
  (set: Record<string, Offered>) => (a: { action_key: string }, b: { action_key: string }) =>
    set[b.action_key]!.priority - set[a.action_key]!.priority || cmp(a.action_key, b.action_key);

// size: allow 60, one composed ActionSet/query context projects item and exact-subject Notice offers
export function lists(world: World, actor: CharacterId, steps = unmetered()) {
  const set = resolved(world, actor);
  const at = position.positionOf(world, actor);
  const current = Object.keys(position.VERBS).find((v) => position.VERBS[v]![0] === at);
  const body = bodyOf(world, actor);
  const [put, give, use, pour] = [{ n: 0 }, { n: 0 }, { n: 0 }, { n: 0 }]; // mutate-skip: one step of the limit
  const take = takeAdmission(world, actor, body, steps);
  const admit = { take, give: giveAdmission(world, give) };
  const paired = itemPairs(world, actor, body, steps, put, give);
  const here = (a: Offered, d = detailAt(world, a)) =>
    [undefined, 'spell', 'move'].includes(a.scripted?.target.kind) ||
    (d !== undefined &&
      world.details[d].room === world.state.containers[body!] &&
      light.visible(world, actor, d, steps));
  const listed = (fits: (a: Offered) => boolean, id?: string, scope?: string) =>
    Object.values(set)
      .filter((a) => fits(a) && here(a) && !hidden(world, actor, a))
      .filter((a) => movable(world, a, id) && combatOffered(world, actor, body, a, id))
      .filter((a) => a.speaker === undefined || a.speaker === id)
      .sort((a, b) => b.priority - a.priority || cmp(a.key, b.key))
      .flatMap((a) =>
        paired(id, a.command, advertise(world, actor, a, set, admit, steps, id, scope)),
      );
  const liquid = (id: string) => liquidActions(world, actor, id, set, steps, pour);
  return {
    set,
    notice: (id: string) =>
      listed((a) => noticeOffer(world, a, id), id, 'inspectable_details').concat(liquid(id)),
    place: [
      ...listed(
        (a) =>
          a.target.kind === 'none' &&
          !detailScripted(world, a) &&
          !door(a) &&
          !equip(a) &&
          !light.VERBS.includes(a.command) &&
          a.command !== current,
      ),
      ...readActions(world, actor, set, steps),
    ].sort(byPriority(set)),
    of: (scope: string, id: string, nested = false) =>
      oneTalk(
        set,
        listed((a) => entityOffered(world, actor, a, set, scope, id, nested, steps), id, scope),
      ).concat(
        liquid(id),
        foodActions(world, actor, id, set, steps),
        useActions(world, actor, id, set, steps, use),
        bandageActions(world, actor, id, set, steps),
        readActions(world, actor, set, steps, id as EntityId),
      ),
    worn: (id: string) =>
      listed((a) => entityOffered(world, actor, a, set, 'worn', id, false, steps), id).concat(
        liquid(id),
        foodActions(world, actor, id, set, steps),
        useActions(world, actor, id, set, steps, use),
      ),
    door: (direction: Key) => listed((a) => door(a) && usable(world, actor, a, set, { direction })),
  };
}

function takeAdmission(world: World, actor: CharacterId, body: EntityId | undefined, steps: Steps) {
  let carry: ReturnType<typeof carrying> | undefined;
  return (item: EntityId) => {
    if (!body || world.entities[item]?.kind !== 'item') return 'invalid_target' as const;
    if (world.state.containers[item] === body) return 'invalid_state' as const;
    const reached = reach(world, body, item, steps);
    if (typeof reached === 'string') return reached;
    if (!reached) return theftRefused(world, actor, body, item, steps); // the take rule's twin
    const locked = chainRefused(world, actor, item, 'get', steps);
    if (locked) return locked;
    carry ??= carrying(world, body, steps);
    return carry(item);
  };
}

function entityOffered(
  world: World,
  actor: CharacterId,
  a: Offered,
  set: ActionSet,
  scope: string,
  id: string,
  nested: boolean,
  steps: Steps,
) {
  if (scope === 'worn' && !light.VERBS.includes(a.command))
    return a.command === 'cast' // an aimed spell at the light slot's lantern (loka-x6t.109)
      ? !!a.scripted && !aimedRefused(world, actor, a.scripted, id, steps)
      : a.command === 'remove' &&
          (fits(world, actor, a, set, id) || !!heldOn(world, actor, a, set, id));
  if (light.VERBS.includes(a.command))
    return (
      ['inventory', 'worn'].includes(scope) &&
      !nested &&
      lightOffered(world, actor, a, set, id as EntityId, steps)
    );
  return door(a)
    ? a.command !== 'knock' &&
        lidded(world, id) &&
        usable(world, actor, a, set, { target_id: id as EntityId })
    : nested
      ? !!a.engine && a.command === 'take'
      : a.target.kind === 'entity' &&
        a.target.scopes.includes(scope as never) &&
        (!equip(a) || fits(world, actor, a, set, id)) &&
        (a.command !== 'ask' || !!(world.entities[id] as NpcEntity | undefined)?.ask) && // row FD7
        !aimedRefused(world, actor, a.scripted, id, steps);
}

const commanded = (a: Offered) =>
  [...light.VERBS, 'harvest', 'expedition'].includes(a.command) ||
  (a.command === 'cast' && !!a.scripted);

// `a` as listed for `actor` (on entity `id` in `scope`, if any): a door verb on an item is aimed
// at it, with the item's scope and no input, so target_ids [id] fills target_id (commands/invocation.ts).
// size: allow 60, exact detail harvest, the row FD7 ask and a scripted action's reason (loka-j64e, pass-1 R1) join shared action admission and projection
function advertise(
  world: World,
  actor: CharacterId,
  a: Offered,
  set: ActionSet,
  admit: Record<'take' | 'give', (item: EntityId) => ErrorCode | undefined>,
  steps: { n: number },
  id?: string,
  scope?: string,
): AdvertisedAction {
  const aimed = scope !== undefined && door(a);
  const patch = id && a.command === 'harvest' && world.details[id]?.harvest;
  const target_ids = targetsFor(world, actor, a, id);
  const shown = {
    action_key: a.key,
    ...(commanded(a) && { command: a.command }),
    label: patch && !a.input.includes('method') ? patch.label : worded(world, a, id),
    target: aimed ? ({ kind: 'entity', scopes: [scope] } as TargetSpec) : a.target,
    input: aimed ? [] : a.input,
    ...(target_ids && { target_ids }),
    ...(patch && { target_ids: [id as EntityId] }),
  };
  const admitted = admittedNow(world, actor, a);
  const target = (a.scripted && a.command !== 'cast' ? detailAt(world, a) : id) as
    EntityId | undefined;
  const gathered = harvestOffered(world, actor, a, set, target, steps);
  const excursion = expedition.actionRefused(world, actor, a, target);
  const talk =
    a.command === 'talk' &&
    (speaks(world, target)
      ? talkRefused(world, actor, target, a.dialogue, steps) && 'invalid_state'
      : 'not_found');
  const refused = holds(world, actor, a.policy, { target, steps })
    ? (heldOn(world, actor, a, set, target) ?? craftRefused(world, a.scripted, actor, steps)) // hs-10
    : policyRefusal(a.scripted); // the command's refusal of a failed policy, with its reason
  const code =
    refused?.code ??
    (talk ||
      (a.command === 'flee' && !escapeDirections(world, actor).length
        ? 'invalid_state'
        : undefined) ||
      (typeof admitted === 'string' ? admitted : undefined) ||
      (typeof gathered === 'string' ? gathered : undefined) ||
      excursion ||
      ((a.command === 'take' || a.command === 'give') && target !== undefined
        ? admit[a.command as 'take' | 'give'](target)
        : undefined) ||
      (a.command === 'attack' && target !== undefined
        ? attackRefused(world, actor, target)
        : undefined) ||
      (a.command === 'ask' && target !== undefined
        ? askRefused(world, actor, target, steps)
        : undefined));
  // The unpaid cost names itself (pass-1 R1); an authored refusal wins.
  const short = unpaid(world, bodyOf(world, actor)!, admitted, a.scripted?.costs ?? []);
  const reason = code && (refused ?? (typeof code === 'object' ? code : { code, ...short }));
  const cooled = reason?.code === 'cooldown' && a.scripted && cooling(world, a.scripted, actor);
  return reason ? { available: false, ...shown, reason, ...cooled } : { available: true, ...shown };
}

function harvestOffered(
  world: World,
  actor: CharacterId,
  a: Offered,
  set: ActionSet,
  target: EntityId | undefined,
  steps: Steps,
) {
  if (a.command !== 'harvest' || target === undefined) return;
  const method = a.input.includes('method') ? ('careful' as const) : undefined;
  const code = refusal(
    world,
    { type: 'harvest', actor_id: actor, target_id: target, ...(method && { method }) },
    steps,
    a.key,
    set,
  );
  return code ?? harvest(world, actor, target, steps, method);
}

const door = (a: Offered) => a.command === 'knock' || Object.hasOwn(barrier.MOVES, a.command);
// Only an item with a barrier can take a door verb; skips usable's admission for every other entity.
const lidded = (world: World, id: string) => {
  const e = world.entities[id];
  return e?.kind === 'item' && e.barrier !== undefined;
};
// Never with the place: a targetless wear or remove is never accepted (its Command needs item_id).
const equip = (a: Offered) => equipment.VERBS.includes(a.command);
// Row 6a: an item's authored Wear or Remove label, else the engine's action.<verb>.
const worded = (world: World, a: Offered, id?: string) => {
  const e = id === undefined ? undefined : world.entities[id];
  return (a.engine && e?.kind === 'item' && e.equip?.[a.command as 'wear' | 'remove']) || a.label;
};
// Why step would refuse equipment verb `a` by `actor` on `item` now, else undefined: admission
// (refusal), then equipment@1's checks (equipment.transfer).
function equipRefused(world: World, actor: CharacterId, a: Offered, set: ActionSet, item: string) {
  const payload = { type: a.command, item_id: item, actor_id: actor } as CommandPayload;
  const t =
    refusal(world, payload, { n: 0 }, a.key, set) ??
    equipment.transfer(world, actor, a.command, item as EntityId);
  return Array.isArray(t) ? undefined : t;
}
const fits = (world: World, actor: CharacterId, a: Offered, set: ActionSet, item: string) =>
  !equipRefused(world, actor, a, set, item);
const isMove = (a: Offered) => a.scripted?.target.kind === 'move';
// A move's cost and cooldown wait for the round that uses it (mechanics.md "Moves").
const admittedNow = (world: World, actor: CharacterId, a: Offered) =>
  a.scripted && !isMove(a) ? admission(world, a.scripted, actor, bodyOf(world, actor)!) : undefined;
// The curse holding a worn item on (mechanics.md Held on): its Remove stays listed with it (loka-x6t.38);
// or the full queue a move cannot join.
function heldOn(world: World, actor: CharacterId, a: Offered, set: ActionSet, item?: string) {
  if (isMove(a)) return queueRefused(world, bodyOf(world, actor)!);
  const r =
    a.command === 'remove' && item !== undefined && equipRefused(world, actor, a, set, item);
  return typeof r === 'object' && r.cause === 'cursed' ? r : undefined;
}

// True when step would accept door verb `a` by `actor` at `site` (an exit's direction or an
// item's id) now: admission (refusal), then barrier@1's checks (barrier.transition).
function usable(world: World, actor: CharacterId, a: Offered, set: ActionSet, site: barrier.Site) {
  const steps = { n: 0 };
  const payload = { type: a.command, ...site, actor_id: actor } as CommandPayload;
  return (
    !refusal(world, payload, steps, a.key, set) &&
    typeof (a.command === 'knock'
      ? barrier.knock(world, actor, site.direction!)
      : barrier.transition(world, actor, a.command, site, steps)) !== 'string'
  );
}

function movable(world: World, a: Offered, id?: string): boolean {
  return (
    !id ||
    movableItem(world, id as EntityId) ||
    !['take', 'drop', 'give', 'wear', 'remove'].includes(a.command)
  );
}

function noticeOffer(world: World, a: Offered, id: string) {
  return (
    (a.command === 'expedition' && expedition.atDetail(world, id)) ||
    (a.command === 'harvest' &&
      !!world.details[id]?.harvest &&
      (!a.input.includes('method') || world.details[id]?.harvest?.careful?.action === a.key)) ||
    detailAt(world, a) === id
  );
}

function lightOffered(
  world: World,
  actor: CharacterId,
  a: Offered,
  set: ActionSet,
  item: EntityId,
  steps: Steps,
) {
  const supply = a.command === 'refuel' ? light.sourceSupply(world, item) : undefined;
  const payload = {
    type: a.command,
    actor_id: actor,
    item_id: item,
    ...(supply && { supply_id: supply }),
  } as CommandPayload;
  return (
    !refusal(world, payload, steps, a.key, set) &&
    typeof light.transition(world, actor, a.command, item, supply) !== 'string'
  );
}

function targetsFor(world: World, actor: CharacterId, a: Offered, id?: string) {
  if (a.quest && a.speaker) return []; // the offer names its own target (loka-vx2v)
  if ((a.command === 'expedition' || a.command === 'cast') && id) return [id as EntityId];
  return id && light.VERBS.includes(a.command)
    ? [id as EntityId, ...(a.command === 'refuel' ? [light.refillSupply(world, actor, id)!] : [])]
    : undefined;
}

// A scripted action aimed at a detail is its NoticeView's card only (loka-x6t.120).
const detailScripted = (world: World, a: Offered) => detailAt(world, a) !== undefined;

// size: allow 310, one table of captions per kind and the one lookup over them
// The captions of a quest's, a person's, an item's and a spawn's fields, in plain words (docs/design/builder-words.md), and every
// other kind's by its own file: their pages, their All settings sheets and every Add name a field alike.
import { plain } from '../../../../kernel/ts/play/card.ts';
import { abilityCaption, percent } from './abilitycaptions.ts';
import type { Obj, Step } from './formwrite.ts';
import { ANY, ATTACK, HELD, ITEM, SCENE, STEP } from './itemcaptions.ts';
import { say, told } from '../../../../kernel/ts/play/say.ts';
import { detailSaid } from './given.ts';
import { known } from './known.ts';
import { RULE } from './order.ts';
import { thingCaption } from './thingcaptions.ts';
import { worldCaption, WORLD_KINDS } from './worldcaptions.ts';
import { names } from './sentencepick.tsx'; // a cycle: read at render time only

/** A quest's fields' captions, by the names on the way to each (a list's places left out). */
const QUEST: Record<string, string> = {
  name: 'Name',
  offer: 'Offered by',
  'offer.label': 'Words the player presses',
  'offer.target': 'Who or what offers it',
  'offer.target.npc': 'Person',
  'offer.target.room': 'Room',
  'offer.target.detail': 'Thing there',
  'offer.policy': 'Only if',
  objective: 'Goal',
  'objective.evidence': 'Met by',
  'objective.policy': 'What must be true',
  'objective.item_acquired': 'Item to get',
  deadline: 'Time limit',
  'deadline.after': 'Runs out after (game seconds)',
  'deadline.at': 'Runs out at (game seconds)',
  'deadline.outcome': 'Ends as',
  'deadline.fact': 'Fact set as it runs out',
  'deadline.trust_fact': 'Standing fact',
  'deadline.trust_amount': 'Change to it as it runs out',
  repeatable: 'Can be taken again',
  patrol: 'Patrol',
  'patrol.npc': 'Who leads',
  'patrol.route': 'Rooms in order',
  'patrol.initial_cursor': 'Starts at room (the first is 0)',
  'patrol.checkpoints': 'Marks',
  'patrol.required': 'Marks needed',
  'patrol.trust_fact': 'Fact set when it is done',
  'patrol.narration': 'Words when it is done',
  expedition: 'Expedition',
  'expedition.route': 'Steps in order',
  'expedition.route.from': 'From',
  'expedition.route.direction': 'Exit',
  'expedition.route.to': 'To',
  'expedition.footprint': 'Rooms they may stay in',
  'expedition.start_room': 'Room it starts in',
  'expedition.start_detail': 'Thing there that starts it',
  'expedition.shelter_room': 'Room with shelter',
  'expedition.shelter_detail': 'Thing there that shelters',
  'expedition.actions': 'Actions',
  'expedition.actions.start': 'Action that starts it',
  'expedition.actions.restart': 'Action that starts it again',
  'expedition.actions.shelter': 'Action that takes shelter',
  'expedition.population': 'Spawn that hunts them',
  'expedition.survived_fact': 'Fact set when it is done',
  'expedition.faction': 'Standing fact',
  'expedition.faction_delta': 'Change to it when done',
  'expedition.narration': 'Words as it goes',
  'expedition.narration.start': 'As it starts',
  'expedition.narration.restart': 'As it starts again',
  'expedition.narration.shelter': 'As they take shelter',
  'expedition.narration.completed': 'As it is done',
  'expedition.narration.failed': 'As it fails',
  exchange: 'Swaps items',
  'exchange.npc': 'Who swaps',
  'exchange.outgoing': 'Items the player gives',
  'exchange.incoming': 'Items the player gets',
  'exchange.quantity': 'Items each way in one swap',
  'exchange.contribution': 'Fact that adds up the standing gained',
  'exchange.faction': 'Standing fact',
  'exchange.increment': 'Added to standing for each swap',
  journal: 'Journal',
  'journal.active': 'While it runs',
  'journal.active_variants': 'Other words while it runs',
  'journal.active_variants.when': 'Only if',
  'journal.active_variants.text': 'Words',
  'journal.objectives_met': 'Once the goal is met',
  'journal.resolved': 'Once it ends',
  'journal.failed': 'Once it fails',
  'journal.abandoned': 'Once it is given up',
  'journal.outcomes': 'Words for one ending',
  'journal.hints': 'Hints',
  'journal.hints.active': 'Hints while it runs',
  'journal.hints.active.text': 'Words',
  'journal.hints.active.after': 'After (real minutes)',
  'journal.hints.objectives_met': 'Hints once the goal is met',
  'journal.hints.objectives_met.text': 'Words',
  'journal.hints.objectives_met.after': 'After (real minutes)',
};
/** The caption of a quest's field at `path` (from the quest's own fields on); none where its own name says it. */
function questCaption(path: Step[], value?: unknown) {
  const last = path.at(-1);
  if (path[0] !== 'journal' || typeof last !== 'number')
    return path[1] === 'outcomes' && path.length === 3
      ? `Words for “${String(last).replaceAll('_', ' ')}”`
      : QUEST[path.filter((s) => typeof s === 'string').join('.')];
  const after = (value as { after?: number } | null)?.after;
  return after === undefined ? `Words ${last + 1}` : `After ${after} real minutes`;
}

/** A person's, the same way. */
const PERSON: Record<string, string> = {
  daily_schedule: 'Schedule',
  'daily_schedule.when': 'Only if',
  'daily_schedule.room': 'Room',
  'daily_schedule.walks': 'Walks there',
  'daily_schedule.goal': 'Words as they leave',
  hp: 'Hit points',
  'hp.minimum': 'Lowest',
  'hp.maximum': 'Highest',
  'hp.start': 'Starts at',
  'hp.gain': 'Regains each hour',
  ...ATTACK,
  resistances: 'Resistances',
  immune: 'Immunities',
  drops: 'Drops',
  'drops.item': 'Item',
  'drops.chance': 'Chance (%)',
  disposition: 'Attitude',
  'disposition.hostile': 'Hostile if',
  'disposition.friendly': 'Friendly if',
  'disposition.engage': 'Words as they attack',
  'disposition.attacks_on_arrival': 'Attacks when they walk in',
  'disposition.refuse': 'Words while hostile',
  'disposition.arrest': 'Arrests instead of attacking',
  'disposition.arrest.to': 'Room they are taken to',
  'disposition.arrest.narration': 'Words as they arrest',
  resource_starts: 'Coin and pools',
  shop: 'Shop',
  'shop.resource': 'Currency',
  'shop.offers': 'Sells and buys',
  'shop.offers.item': 'Item',
  'shop.offers.buy': 'The player pays',
  'shop.offers.sell': 'The player gets',
  'shop.offers.stolen': 'Buys only stolen ones',
  'shop.offers.stock': 'Price by how many are left',
  'shop.offers.stock.items': 'Items sold as one',
  'shop.offers.stock.buy': 'Price with 1 left, 2 left…',
  'shop.bought': 'Words when the player buys',
  'shop.sold': 'Words when the player sells',
  'shop.buy_discount': 'Discount',
  'shop.buy_discount.numerator': 'Price times',
  'shop.buy_discount.denominator': 'Divided by',
  'shop.buy_discount.minimum': 'Never below',
  'shop.buy_discount.friendly': 'While they are friendly',
  'shop.buy_discount.skill': 'With this skill',
  services: 'Which services',
  name_variants: 'Other names',
  'name_variants.when': 'Only if',
  'name_variants.name': 'Name',
  description_variants: 'Other descriptions',
  'description_variants.when': 'Only if',
  'description_variants.description': 'Description',
};
function itemCaption(path: Step[], value?: unknown) {
  const at = path.filter((s) => typeof s === 'string').join('.');
  if (typeof path.at(-1) !== 'number') return ITEM[at] ?? ANY.find(([is]) => is.test(at))?.[1];
  if (HELD[at]) return nameOf(HELD[at], value);
  if (at === 'edible.applies')
    return nameOf('status', plain(value) ? (value.status ?? value) : value);
  if (at === 'affects' && plain(value)) {
    const n = value.modifier as number | undefined; // none: still to be typed
    return `${nameOf('attribute', value.attribute)} ${Number(n) > 0 ? '+' : ''}${n ?? '…'}`;
  }
  return undefined;
}
export const nameOf = (kind: string, v: unknown) => {
  const key = plain(v) ? v.key : v;
  if (kind === 'detail') return detailSaid(v as Obj);
  return key ? (names(kind, String(key)) ?? String(key).replaceAll('_', ' ')) : '…';
};
/** A case of an hour: where they go, and when; a plain room is for when no case before it holds. */
function hourCase(v: unknown) {
  if (!plain(v) || !Object.hasOwn(v, 'room')) return `Otherwise: ${nameOf('room', v)}`;
  const when = v.when as Obj | undefined;
  const group = !when || ['all', 'any', 'not'].includes(String(when.op));
  const only = group ? '…' : told(say(when, names));
  return `${nameOf('room', v.room)}${when ? `, if ${only}` : ''}`;
}
/** Where an hour of a schedule sends them, in one line. */
export function hourWords(v: unknown): string {
  if (Array.isArray(v))
    return v.map(hourCase).join('; ').replace('; Otherwise', '; otherwise') || '…';
  return plain(v) && v.walks ? `${nameOf('room', v.room)}, on foot` : nameOf('room', v);
}
/** One of a list, by what it says: a ware with its prices, a drop with its chance; none for another list's. */
const entry: Record<string, (v: Obj) => string> = {
  'shop.offers': (v) =>
    `${nameOf('item', v.item)}: the player pays ${v.buy ?? '…'}, gets ${v.sell ?? '…'}`,
  drops: (v) => `${nameOf('item', v.item)}: ${v.chance ?? '…'}%`,
};
/** One of a list of keys, by its thing's name. */
const KEYS: Record<string, string> = {
  immune: 'status',
  services: 'service',
  'shop.offers.stock.items': 'item',
};
function personCaption(path: Step[], value?: unknown) {
  const last = path.at(-1);
  if (path[0] === 'daily_schedule' && path.length === 2)
    return value === undefined ? `From ${last}` : `From ${last}: ${hourWords(value)}`; // in an area's one file
  // the hour is over what is in it, so is no part of its name
  const own = path[0] === 'daily_schedule' ? [path[0], ...path.slice(2)] : path;
  const at = own.filter((s) => typeof s === 'string').join('.');
  if (typeof last === 'number') {
    if (path[0] === 'daily_schedule') return hourCase(value);
    if (KEYS[at]) return nameOf(KEYS[at], value);
    return plain(value) ? entry[at]?.(value) : undefined;
  }
  if (path[0] === 'resistances' && path.length === 2) return percent(String(last));
  return PERSON[at];
}
/** A spawn's, the same way. */
const SPAWN: Record<string, string> = {
  npc: 'Who',
  home: 'They come in at',
  area: 'And walk to',
  cap: 'Most alive at once',
  day_target: 'Alive by day',
  night_target: 'Alive by night',
  night_start: 'Night begins at hour',
  night_end: 'Night ends at hour',
  replacement_delay: 'Respawn time (game seconds)',
  wander_interval: 'Time between moves (game seconds)',
  item: 'Item each carries',
  corpse: 'What each leaves behind',
  floor: 'Always kept alive',
  chance: 'Chance one comes at each move (%)',
  birth_when: 'Spawns only if',
  wander_when: 'Moves only if',
  member_role: 'Hunter or prey',
  hunts: 'Follows tracks to the player',
  trail: 'Leaves tracks',
  walks: 'Goes through doors',
  pack: 'Fights as a pack',
  'pack.flight_below_percent': 'Flees below (% of hit points)',
  'pack.flight_fare': 'Not used (0)',
  'pack.narration': 'Words as they fight',
  'pack.narration.helper_joined': 'As another joins',
  'pack.narration.primary_changed': 'As the player faces another',
  'pack.narration.pack_withdrew': 'As the last one goes',
  'pack.narration.enemy_fled': 'As one flees',
  sight: 'Flees when it sees the player',
  'sight.delay': 'After (game seconds)',
  'sight.narration': 'Words as it flees',
  scavenge: 'Picks things up',
  'scavenge.items': 'What they pick up',
  'scavenge.drop_rooms': 'Rooms they pick it up in',
  'scavenge.nest': 'Container they bring it to',
  'scavenge.corridor': 'Rooms on the way, in order',
  'scavenge.interval': 'Time between steps (game seconds)',
  'scavenge.narration': 'Words as they go',
  'scavenge.narration.acquired': 'As one picks it up',
  'scavenge.narration.carrying': 'While one carries it',
  'scavenge.narration.delivered': 'As one puts it away',
  'scavenge.narration.fallback': 'As one gives up and drops it',
  'scavenge.narration.shoo': 'As the player shoos one off',
};
/** One of a spawn's lists, by its thing's name; an exit's words by its direction. */
const IN: Record<string, string> = {
  'scavenge.items': 'item',
  'scavenge.drop_rooms': 'room',
  'scavenge.corridor': 'room',
};
function spawnCaption(path: Step[], value?: unknown) {
  const last = path.at(-1);
  const at = path.filter((s) => typeof s === 'string').join('.');
  if (typeof last === 'number') return IN[at] && nameOf(IN[at], value);
  if (/^(pack\.narration\.enemy_fled|sight\.narration)\./.test(at)) return `Going ${last}`;
  return SPAWN[at];
}
/** A cutscene's; an answer of a dream's by its place. */
function sceneCaption(path: Step[], value?: unknown) {
  const at = path.filter((s) => typeof s === 'string').join('.');
  if (typeof path.at(-1) !== 'number') return SCENE[at];
  if (at === 'on_end.assign' && plain(value)) return nameOf('fact', value.fact);
  if (at === 'steps' && plain(value)) return STEP[String(value.type)];
  return at === 'steps.choices' ? `Answer ${Number(path.at(-1)) + 1}` : undefined;
}
const OWN: Record<string, typeof personCaption | undefined> = {
  scenes: sceneCaption,
  quests: questCaption,
  npcs: personCaption,
  items: itemCaption,
  populations: spawnCaption,
  ...Object.fromEntries(
    WORLD_KINDS.map((k) => [
      k,
      (path: Step[], value?: unknown) => worldCaption(k, path, value, nameOf),
    ]),
  ),
  ...Object.fromEntries(
    ['actions', 'skills', 'statuses'].map((k) => [
      k,
      (path: Step[], value?: unknown) => abilityCaption(k, path, value, nameOf),
    ]),
  ),
};
/** The caption of the field at `path` of one of `kind`, from its own fields on; none where its schema name stays. */
export const ownCaption = (kind: string | undefined, path: Step[], value?: unknown) =>
  OWN[kind ?? '']?.(path, value) ??
  thingCaption(kind ?? '', path, value, nameOf) ??
  (/^(extends|with|abstract)$/.test(path.join()) ? RULE[path[0]!] : undefined); // any kind can follow a pattern
known.caption = ownCaption; // formwrite.ts names a write by it, and cannot import it (a cycle at load)

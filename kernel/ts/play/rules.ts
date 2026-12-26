// The Rules block's tables (docs/rnd/gui-editor-design-2026-11-04.md §4.5); its logic is card.ts.
import EVENT_BOUND from './event_bound.json' with { type: 'json' };
import STEP_CONTEXTS from './step_contexts.json' with { type: 'json' };
import STEP_FIELDS from './step_fields.json' with { type: 'json' };

// a field named other than its kind (content/leaf_refs.ex: a policy's or step's `with`, `plan`;
// content/reactions.ex:36: a trigger's filters; the quest schema's descriptions: an expedition's,
// patrol's, exchange's and deadline's fields); `<parent>.<name>` first where one name means two kinds
export const PICK_NAMES: Record<string, string> = {
  services: 'service',
  items: 'item',
  daily_schedule: 'room', // an hour's room key
  with: 'npc',
  plan: 'population',
  victim: 'npc',
  attacker: 'npc',
  target: 'npc',
  witness: 'npc',
  kind: 'liquid',
  accept: 'quest', // dialogues.ex:362
  'route.from': 'room',
  to: 'room', // every DefinitionRef `to` names a room: an exit's, an arrest's, a route stop's
  'patrol.route': 'room',
  'transport.route': 'transport', // an InspectableDetail transport's stop: the route it belongs to
  start_room: 'room',
  shelter_room: 'room',
  footprint: 'room',
  checkpoints: 'room',
  trust_fact: 'fact',
  survived_fact: 'fact',
  faction: 'fact',
  contribution: 'fact',
  item_acquired: 'item',
  incoming: 'item',
  outgoing: 'item',
  site: 'room',
  vessel: 'item',
  vault: 'npc',
  account: 'fact',
  stock: 'resource',
  recovery: 'resource',
  custody: 'room',
  output: 'item',
  // the schemas' own words for each (schemas/source): what the field's description says it names
  ammo: 'resource',
  currency: 'resource',
  supply: 'item',
  nest: 'item',
  corpse: 'item',
  key_item: 'item',
  npc_corpse: 'item',
  player_corpse: 'item',
  allies: 'npc',
  provider: 'npc',
  recipient: 'npc',
  'attack_profile.effect': 'bleed',
  'bandage.effect': 'bleed',
  applies: 'status',
  cures: 'status',
  grants: 'topic',
  immune: 'status',
  ruin: 'status',
  weathering: 'status',
  credit: 'fact',
  discovered: 'fact',
  entitlement: 'fact',
  fight: 'fact',
  identified: 'fact',
  learned: 'fact',
  member: 'fact',
  riding: 'fact',
  stay: 'fact',
  stolen: 'fact',
  area: 'room',
  bottom: 'room',
  corridor: 'room',
  destination: 'room',
  drop_rooms: 'room',
  entered: 'room',
  entry: 'room',
  home: 'room',
  recovery_rooms: 'room',
  rooms: 'room',
  shrine: 'room',
  surface: 'room',
  emotes: 'emote',
  liquid_source: 'liquid',
  population: 'population',
  structures: 'structure',
  reverse: 'transport',
};

// the step context each node kind's steps compile in (content/steps.ex `check/5` callers)
const CONTEXT: Record<string, string> = {
  reaction: 'reaction',
  action: 'action',
  dialogue: 'choice',
  service: 'service',
};

/**
 * Whether the picker offers branch `b` on a `kind` node (the inspector's selection): a step op the compiler refuses in that
 * context (content/steps.ex:14 `@ops`; a reaction's `damage`) is not; every other branch is.
 */
export function offered(b: { properties?: { op?: { const?: unknown } } }, kind: string) {
  const ctx = CONTEXT[kind];
  const op = String(b.properties?.op?.const);
  const where = (STEP_CONTEXTS as Record<string, string[]>)[op];
  return !ctx || !Object.hasOwn(STEP_CONTEXTS, op) || where.includes(ctx);
}

const WRITES = 'status.apply status.cure fact.assign fact.adjust fact.stamp resource.adjust'.split(
  ' ',
);
/** Whether rule `r` changes something, tells the player nothing and is not marked `silent` (content/lint.ex `file`). */
export function mute(r: { steps?: { op?: string }[]; silent?: boolean }) {
  const ops = Array.isArray(r.steps) ? r.steps.map((s) => s?.op ?? '') : [];
  return r.silent !== true && ops.some((o) => WRITES.includes(o)) && !ops.includes('narrate');
}

/** Whether a rule that runs later (its `after`, or a `wait` before the step) may take step `op`, or its `field`
 * (content/waits.ex). */
export const waits = (op: string, field = '') =>
  !EVENT_BOUND.ops.includes(op) &&
  !(EVENT_BOUND.fields as Record<string, string[]>)[op]?.includes(field);

/** Whether step `op` takes `field` on a `kind` node: a context may run a step only in part (content/steps.ex). */
export function takes(op: string, field: string, kind: string) {
  const some = (STEP_FIELDS as Record<string, Record<string, string[]>>)[op]?.[CONTEXT[kind] ?? ''];
  return !some || some.includes(field);
}

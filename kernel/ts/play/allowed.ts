// The add menu's gates: which fields a card offers, as the compiler accepts them (split from card.ts).
import REGISTRY from '../../../protocol/capability_registry.json' with { type: 'json' };
export { INSTALLED } from '../src/index.ts'; // Build reaches the kernel through play/ only

type Obj = Record<string, unknown>;

// Each field's owning capabilities, as UNDECLARED_CAPABILITY checks them (content/); a field it omits needs none.
const VARIANT = 'description_variant';
const OWNERS: Record<string, string> = {
  'npcs.ask': 'speech topic',
  'npcs.attack': 'combat', // world.combat needs it (combat.ex requirements); NEEDS has the rest
  'npcs.cues': 'sense_cue',
  'npcs.daily_schedule': 'schedule',
  'npcs.description_variants': VARIANT,
  'npcs.name_variants': VARIANT,
  'npcs.shop': 'commerce',
  'items.affects': 'attribute', // derived.ex owner/2
  'items.bandage': 'bleed combat skill food', // bleed.ex gate/1
  'items.cues': 'sense_cue',
  'items.description_variants': VARIANT,
  // food.ex:43-46 valid?
  'items.edible': 'food resource containment',
  'items.fuel': 'light',
  'items.name_variants': VARIANT,
  'items.readable': 'readable', // resolve.ex:338-344 via entities.ex:54; capability_registry.json:463
  'items.room_line_variants': VARIANT,
  'npcs.room_line_variants': VARIANT,
  'items.slot': 'equipment',
  'items.tags': 'tag',
  'items.vessel': 'liquid', // liquids.ex gate
  'items.weapon': 'skill', // its skill is a skill definition (skills.ex weapon)
  'rooms.cues': 'sense_cue',
  // resolve.ex:391-394 via room_parts.ex:83 (darkness, capability_registry.json:428)
  'rooms.dark': 'light',
  'rooms.dark_description': 'light',
  'rooms.details': 'inspectable_detail',
  'rooms.site': 'construction',
  'rooms.tags': 'tag',
  'rooms.variants': VARIANT,
  'quests.expedition': 'expedition movement quest fact combat death population', // expedition.ex:29-32
  'quests.patrol': 'patrol movement quest dialogue fact death', // patrol.ex:31-33
  'dialogues.keyword': 'speech', // keywords.ex:15: speech@1 owns `spoken`
  // check_kinds.ex:26: check@1 owns check_passed
  'dialogues.choices.check': 'check',
  // escort.ex:10: escort@1 owns the escort definition
  'dialogues.choices.escort': 'escort',
  // dialogues.ex:383: containment@1 owns item_acquired
  'dialogues.choices.receive': 'containment',
  'actions.check': 'check', // its check_passed (scripted_actions.ex:125)
  'actions.tip': 'fact', // its fact_changed (action_tips.ex:40)
  'populations.trail': 'fact', // its fact_changed (trails.ex:139; capability_registry.json:143)
  'populations.hunts': 'fact',
  'actions.policy': 'policy', // its least `all` (resolve.ex:415)
  'reactions.when': 'policy',
  'reactions.once': 'policy fact', // lowered to a fact and a guard on it (reaction_once.ex)
  'reactions.cooldown': 'policy fact',
  'dialogues.choices.once': 'policy fact', // dialogue_once.ex
  'barriers.opens_when': 'policy',
  'barriers.closes_when': 'policy',
  'barriers.tags': 'tag',
  'structures.tags': 'tag',
  'topics.used_when': 'policy',
  'statuses.cues': 'sense_cue',
  'dialogues.policy': 'policy',
  'dialogues.choices.policy': 'policy', // a choice's policy is a root too (dialogue_links.ex:12; policies.ex:26)
  'populations.birth_when': 'policy',
  'populations.wander_when': 'policy',
  // emote@1 owns every room's, NPC's or item's ambient (emotes.ex:3-4, :25)
  'npcs.ambient': 'emote',
  'items.ambient': 'emote',
  'rooms.ambient': 'emote',
};

// Beyond capabilities: an NPC's attack needs world.combat and the NPC's hp (combat.ex npc_profiles).
const NEEDS: Record<string, (doc: Obj, world: Obj, hidden: string[]) => boolean> = {
  'npcs.attack': (doc, world) => doc.hp !== undefined && world.combat !== undefined,
  // death.ex drop_table: only a fight's death drops, and only a person who heals nothing back
  'npcs.drops': (doc, world) =>
    world.death !== undefined && (doc.hp as Obj | undefined)?.gain === 0 && !doc.spawn_template,
  'npcs.locks': (_, world) => world.theft !== undefined, // theft.ex unarmed
  'npcs.mount': (doc, world) => world.mount !== undefined && !doc.spawn_template, // mounts.ex
  'npcs.daily_schedule': (doc) => doc.spawn_template !== true, // calendar.ex template_schedules
  'items.weapon': (doc) => doc.slot === 'wield' && doc.edible === undefined, // skills.ex weapon
  // affects need a slot (derived.ex:77); a bandage is no container, worn or eaten thing (bleed.ex:88-91)
  'items.affects': (doc) => doc.slot !== undefined,
  'items.bandage': (doc) =>
    doc.slot === undefined && doc.edible === undefined && doc.container !== true,
  'items.slot': (doc) => doc.bandage === undefined && doc.edible === undefined && !patterned(doc),
  // food.ex:43-46 valid?: nothing eaten is a container, worn, a weapon, a fuel or a vessel
  'items.edible': (doc) =>
    doc.bandage === undefined &&
    doc.container !== true &&
    !['capacity', 'slot', 'weapon', 'block_chance', 'fuel', 'vessel'].some((f) =>
      Object.hasOwn(doc, f),
    ),
  // derived.ex:64
  'items.equip': (doc) => doc.slot !== undefined,
  'items.container': (doc) => doc.bandage === undefined && doc.edible === undefined, // a corpse template must be one (death.ex)
  'items.fuel': uneaten,
  // liquids.ex vessel, mass: it has a weight, and is no template
  'items.vessel': (doc) =>
    uneaten(doc) && (doc.mass_grams !== undefined || inherits(doc)) && !patterned(doc),
  'items.barrier': (doc) => (doc.container === true || inherits(doc)) && !patterned(doc), // entities.ex receptacles
  'items.identified': (doc) => doc.affects !== undefined || inherits(doc), // derived.ex identified
  // entities.ex:227-232 receptacles: a container's; death.ex:137: no template's
  'items.capacity': (doc) => doc.container === true && !patterned(doc),
  // skills.ex:230-231: an off-hand item's; skills.ex:245-256: the world's combat narrates a block
  'items.block_chance': (doc, world) =>
    doc.slot === 'off_hand' && !!((world.combat as Obj)?.narration as Obj)?.block,
  'actions.duration': (d, w) => !w.time_policy && !/"status\.apply"/.test(JSON.stringify(d)), // INVALID_TIME_POLICY (scripted_actions.ex:88): the whole cartridge.json; duration_status (:94); ponytail: also hides it beside a permanent status, which status.ex:72 lets through
  'actions.craft': (doc) => (doc.target as Obj | undefined)?.kind !== 'spell', // replenish.ex:59
  'reactions.zone': (doc) => (doc.on as Obj | undefined)?.room === undefined, // ReactionRule: a zone forbids on.room
  'quests.repeatable': (doc) => doc.exchange !== undefined && !run(doc), // exchanges.ex:94-95
  // exchanges.ex valid_quest?: a swap takes no offer and no deadline
  'quests.offer': (doc) => !run(doc) && doc.exchange === undefined,
  'quests.deadline': (doc) => !run(doc) && doc.exchange === undefined,
  'quests.exchange': (doc) => !run(doc) && doc.offer === undefined && doc.deadline === undefined,
  'liquids.amount': (doc) => doc.resource !== undefined, // dependentRequired, defs.schema.json:11423
  'barriers.opens_reason': (doc) => doc.opens_when !== undefined, // dependentRequired, as amount
  'barriers.closes_reason': (doc) => doc.closes_when !== undefined,
  'statuses.pierced_by': (doc) => doc.concealment !== undefined, // status.ex pierced_by
  'skills.hidden': (doc) => doc.prerequisite !== undefined, // dependentRequired, defs.schema.json:13641
  'skills.ranks': (doc) => Array.isArray(doc.growth), // skills.ex:107-108; card.ts SEEDS sizes it
  'items.intended_level': (doc) => doc.affects !== undefined, // derived.ex:70-71
  'populations.floor': (doc) => doc.chance === undefined && (doc.day_target as number) >= 1, // population.ex:117
  'populations.sight': (doc) => doc.member_role === 'prey', // population.ex:153
  'populations.trail': (_, world) => world.trails !== undefined, // trails.ex:140
  'populations.hunts': (_, world) => world.trails !== undefined,
  'dialogues.entry': (doc) => doc.keyword === undefined, // dialogue_links.ex:205-206; one per npc: the compile's
  'dialogues.keyword': (doc) => doc.entry === undefined && doc.riddle === undefined, // keywords.ex:16
  'dialogues.name': (doc, _, hidden) => !teaches(doc, hidden), // skills.ex:157
  // keywords.ex:16; skills.ex:158; a quest or riddle ends the talk, so no then leaves it (dialogue_links.ex:394)
  'dialogues.riddle': (doc, _, hidden) =>
    doc.keyword === undefined && !teaches(doc, hidden) && !linked(doc),
  'dialogues.quest': (doc) => !linked(doc), // dialogue_links.ex:394
  // the quest's evidence names the mechanic and it has none of the others: expedition.ex:99-100, patrol.ex:18-19
  'quests.expedition': (doc) =>
    solo(doc, 'expedition', 'offer repeatable deadline exchange patrol'),
  'quests.patrol': (doc) => solo(doc, 'patrol', 'offer repeatable deadline exchange'),
};
/** What it needs may be its parent's, which is not read here: offered, and the compiler says. */
const inherits = (doc: Obj) => doc.extends !== undefined;
/** Made only by a death or a spawn (`location` template), so nothing holds or fills it (death.ex `template`). */
const patterned = (doc: Obj) => (doc.location as Obj | undefined)?.in === 'template';
function uneaten(doc: Obj) {
  // food.ex:43-46, the other way round
  return doc.edible === undefined;
}
const solo = (doc: Obj, by: string, not: string) =>
  (doc.objective as Obj | undefined)?.evidence === by &&
  !not.split(' ').some((f) => Object.hasOwn(doc, f));
// a patrol or expedition quest takes no offer, repeatable, deadline or exchange (the same lines, the other way)
const run = (doc: Obj) => Object.hasOwn(doc, 'patrol') || Object.hasOwn(doc, 'expedition');
const choicesOf = (doc: Obj) => Object.values((doc.choices ?? {}) as Record<string, Obj>);
// skills.ex:166-170 teaches?: a choice's top-level step acquires a hidden skill (`hidden` are its keys)
export const teaches = (doc: Obj, hidden: string[]) =>
  choicesOf(doc).some((c) =>
    ((c.steps ?? []) as Obj[]).some((s) => hidden.includes(s.skill as string)),
  );
// a then or then_failed to a dialogue; `end` is never checked (dialogue_links.ex:402-404)
const linked = (doc: Obj) =>
  choicesOf(doc).some((c) => ['then', 'then_failed'].some((f) => c[f] && c[f] !== 'end'));

/** Why a field the registry holds is not in a card's add menu: the owning capabilities the cartridge
 * lacks (`caps`), and whether one of the field's own needs fails (`needs`: a field the definition
 * lacks, or the world's shape — the card names the first only). */
export type Blocked = { field: string; caps: string[]; needs: boolean };

/** Whether the compiler would take field `f`: every `OWNERS` capability `requires.capabilities` (`caps`)
 * declares, and the field's own need (definition `doc`, cartridge.json's `world`, the hidden skills' keys)
 * met. `allowed` and `blocked` are its two halves, so the halves cannot disagree. */
const fits = (kind: string, f: string, caps: object, doc: Obj, world: Obj, hidden: string[]) => {
  const owners = OWNERS[`${kind}.${f}`]?.split(' ') ?? [];
  const need = NEEDS[`${kind}.${f}`];
  return owners.every((o) => Object.hasOwn(caps, o)) && (!need || need(doc, world, hidden));
};

/** The menu's fields the compiler would take; the rest would not compile (UNDECLARED_CAPABILITY). */
export const allowed = (
  kind: string,
  menu: string[],
  caps: object,
  doc: Obj = {},
  world: Obj = {},
  hidden: string[] = [],
) => menu.filter((f) => fits(kind, f, caps, doc, world, hidden));

/** The menu's fields it would not, each with why. An unexplained absence is the bug (loka-wfrgk.94): the
 * author sees the option greyed with its reason, not gone. `caps` is read from the same `OWNERS` that
 * refused it, so it cannot drift from `allowed`; `needs` says a definition field the card would want. */
export const blocked = (
  kind: string,
  menu: string[],
  caps: object,
  doc: Obj = {},
  world: Obj = {},
  hidden: string[] = [],
): Blocked[] =>
  menu
    .filter((f) => !fits(kind, f, caps, doc, world, hidden))
    .map((f) => ({
      field: f,
      caps: (OWNERS[`${kind}.${f}`]?.split(' ') ?? []).filter((o) => !Object.hasOwn(caps, o)),
      needs: !!NEEDS[`${kind}.${f}`],
    }));

// each policy op to its owning capability (refs.ex `owners`): no other source field names one as its `op`
const POLICY = new Map(REGISTRY.flatMap((c) => (c.policies ?? []).map((p) => [p, c.key])));

/** The capabilities `caps` lacks that a policy op in `value` needs: the compiler's UNDECLARED_CAPABILITY. */
export const lacking = (value: unknown, caps: object) => {
  const out = new Set<string>();
  const walk = (v: unknown) => {
    if (!v || typeof v !== 'object') return;
    const key = POLICY.get((v as Obj).op as string);
    if (key && !Object.hasOwn(caps, key)) out.add(key);
    Object.values(v).forEach(walk);
  };
  walk(value);
  return [...out];
};

/** The add menu of a card whose registry fields `addable` yields: the fields the cartridge takes, and the
 * ones it refuses with why. `cart` absent means cartridge.json is unread, so the menu stays empty. */
export const cardMenuWith = (
  kind: string,
  fields: string[],
  cart:
    | {
        requires?: { capabilities?: object };
        world?: Record<string, unknown>;
        time_policy?: unknown;
      }
    | undefined,
  doc: unknown = {},
): { allowed: string[]; blocked: Blocked[] } => {
  if (!cart) return { allowed: [], blocked: [] };
  const caps = cart.requires?.capabilities ?? {};
  const mine = (doc && typeof doc === 'object' && !Array.isArray(doc) ? doc : {}) as Obj; // a half-typed draft
  const world = { ...cart.world, time_policy: cart.time_policy }; // the clock stands beside `world`; NEEDS reads both
  return {
    allowed: allowed(kind, fields, caps, mine, world),
    blocked: blocked(kind, fields, caps, mine, world),
  };
};

/** The cartridge.json write that lets blocked field `f` in (Add…'s Mechanics, book-ui.md "Build: the
 * generic sheet"): one op per missing owning capability, at its registry version. None when
 * the field's own need fails or a capability is not in the registry: the row stays greyed. */
export const turnOn = (
  kind: string,
  f: string,
  cart: { requires?: { capabilities?: object }; world?: Record<string, unknown> },
  doc: Obj = {},
) => {
  const need = NEEDS[`${kind}.${f}`];
  if (need && !need(doc, cart.world ?? {}, [])) return undefined;
  const caps = cart.requires?.capabilities ?? {};
  const missing = (OWNERS[`${kind}.${f}`]?.split(' ') ?? []).filter((o) => !Object.hasOwn(caps, o));
  return missing.length ? declaring(missing) : undefined;
};
/** The cartridge.json ops that declare `caps`, each at its registry version; none when one is not in the registry. */
export const declaring = (caps: string[]) => {
  const rows = caps.map((o) => REGISTRY.find((c) => c.key === o));
  if (!rows.every((c) => c)) return undefined;
  return rows.map((c) => ({ path: ['requires', 'capabilities', c!.key], value: c!.version }));
};
/** The writes that go before `value`, as its policy ops need them: cartridge.json's, or none. */
export const declares = (
  value: unknown,
  cart: { doc: { requires?: { capabilities?: object } }; was: string },
) => {
  const ops = declaring(lacking(value, cart.doc.requires?.capabilities ?? {}));
  return ops?.length ? [['cartridge.json', cart.was, ops] as [string, string, typeof ops]] : [];
};

// what the game sends for itself, or a page's own button sends: nobody offers one in a room
const UNOFFERED = /^(dev_|elapsed|run_job|continue|choose|close_choice|raise_attribute)/;
/** The commands a room's `actions` may name beside the game's own (scripted_actions.ex `known`). */
export const COMMANDS = REGISTRY.flatMap((c) => c.commands ?? []).filter((k) => !UNOFFERED.test(k));

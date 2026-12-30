// The sentence's words (docs/system/book-ui.md, The sentence): each condition's, event's and step's
// pattern, the picker's groups and the closed vocabularies' words; say.ts reads them. A pattern's `{field}` is
// a word that can be changed, `{field|word}` reads `word` while the field is open, and `[…]` stands only when its
// fields are written. kernel/ts/test/say.test.ts holds them to the schema.
type Obj = Record<string, unknown>;
export type Pattern = string | ((v: Obj) => string);
export const has = (v: Obj, f: string) => v[f] !== undefined;
const WHOSE = '[ for {npc}][ for {item}][ for {subject}][ toward {with}]';
const SEEN = '[ and {witness} sees it]';
const less = (v: Obj, f: string) => typeof v[f] === 'number' && (v[f] as number) < 0;
const tagged = (v: Obj) => ['item', 'barrier', 'room'].find((f) => has(v, f)) ?? 'subject';
const sky = (v: Obj) =>
  has(v, 'season')
    ? '{season}'
    : has(v, 'tide')
      ? '{tide} tide'
      : has(v, 'lunar')
        ? '{lunar} moon'
        : '{weather}';
const pool = (v: Obj) =>
  has(v, 'at_least_percent') ? '{at_least_percent} of full {resource}' : '{at_least} {resource}';
/** Of a quest's states the one that is no word for the quest itself: `the goal is met`. */
const goalMet = (v: Obj) => v.state === 'objectives_complete';

/** Each condition, as it reads and turned round by a `not`. */
export const IF: Record<string, [Pattern, Pattern]> = {
  has_item: ['the player has {item}', 'the player does not have {item}'],
  wearing: ['the player wears something tagged {tag}', 'the player wears nothing tagged {tag}'],
  level_compare: ['the player is level {at_least} or more', 'the player is below level {at_least}'],
  stat_compare: [
    'the player’s {attribute} is {at_least} or more',
    'the player’s {attribute} is below {at_least}',
  ],
  skill_compare: [
    'the player’s {skill} is {at_least} or more',
    'the player’s {skill} is below {at_least}',
  ],
  resource_compare: [
    (v) => `{subject|the player} has ${pool(v)} or more`,
    (v) => `{subject|the player} has less than ${pool(v)}`,
  ],
  status_active: ['{subject} has {status}', '{subject} does not have {status}'],
  visited_count: [
    'the player has been in {room} {at_least} or more',
    'the player has been in {room} fewer than {at_least}',
  ],
  light_off: ['the player holds no lit light', 'the player holds a lit light'],
  quest_state: [
    (v) => (goalMet(v) ? 'in {quest}, {state}' : '{quest} is {state}'),
    (v) => (goalMet(v) ? 'in {quest}, it is not so that {state}' : '{quest} is not {state}'),
  ],
  quest_ready: ['the goal of {quest} is met', 'the goal of {quest} is not met'],
  fact_compare: [`{fact}${WHOSE} is {equals}`, `{fact}${WHOSE} is not {equals}`],
  fact_at_least: [`{fact}${WHOSE} is {at_least} or more`, `{fact}${WHOSE} is below {at_least}`],
  time_since: [
    `it has been {at_least} or more since {fact}${WHOSE}`,
    `it has been less than {at_least} since {fact}${WHOSE}`,
  ],
  escort_state: ['the escort in {quest} is {state}', 'the escort in {quest} is not {state}'],
  npc_present: ['{npc} is here', '{npc} is not here'],
  item_present: [
    'something tagged {tag} is on the floor here',
    'nothing tagged {tag} is on the floor here',
  ],
  population_count: [
    '{at_least} or more of {plan} are alive',
    'fewer than {at_least} of {plan} are alive',
  ],
  cue_perceived: ['{npc} can {sense} it', '{npc} cannot {sense} it'],
  barrier_state: ['{barrier} is {equals}', '{barrier} is not {equals}'],
  target_present: ['the target is here', 'the target is not here'],
  has_tag: [(v) => `{${tagged(v)}} is {tag}`, (v) => `{${tagged(v)}} is not {tag}`],
  time_window: ['it is between {from} and {to}', 'it is not between {from} and {to}'],
  sky: [(v) => `it is ${sky(v)}`, (v) => `it is not ${sky(v)}`],
  named: ['{key} holds', '{key} does not hold'],
};

/** Each event a rule waits for. An open filter reads as the widest word. */
export const WHEN: Record<string, Pattern> = {
  entity_entered_room: (v) => `{${v.player ? 'player' : 'npc'}|anyone} enters {room|any room}`,
  rested: 'the player rests in {room|any room}',
  spoken: 'the player says {word|anything} near {npc|anyone}[, {loudness}]',
  asked: 'the player asks {npc|anyone} about {topic|anything}[, {answered}]',
  choice_opened: 'the player is given a choice',
  choice_resolved: 'the player picks {choice|any answer}',
  item_acquired: `someone takes {item|anything}${SEEN}`,
  item_dropped: `the player drops {item|anything} in {room|any room}${SEEN}`,
  shooed: 'the player shoos off the one carrying {item|anything} in {room|any room}',
  barrier_changed: '{barrier|any door} becomes {to|open, closed or locked}',
  filled: 'the player fills something with {kind|any liquid}',
  poured: 'the player pours out {kind|any liquid}',
  drank: 'the player drinks {kind|any liquid}',
  quest_activated: '{quest|any quest} starts',
  quest_resolved: '{quest} ends with {outcome}',
  quest_failed: '{quest|any quest} fails with {outcome|any outcome}',
  scene_ended: '{scene|any scene} ends',
  story_point_reached: '{story_point|any story point} is reached with {outcome|any outcome}',
  fact_changed: '{fact} changes',
  custom_event: '{custom|any custom event} happens',
  action_completed: `the player does {action|anything}${SEEN}`,
  check_passed: `the player passes {check|any check}${SEEN}`,
  check_failed: `the player fails {check|any check}${SEEN}`,
  level_reached: 'the player reaches {level|any level}',
  attack_result: `{attacker|anyone} attacks {target|anyone}[ and {hit}]${SEEN}`,
  entity_died: `{victim|anyone} dies in {room|any room}${SEEN}`,
  player_woke: 'the player wakes after dying',
  status_applied: '{status|any status} starts',
  status_ticked: '{status|any status} ticks',
  status_expired: '{status|any status} ends',
  clock_hour: 'every hour',
};

/** Each step, a command. */
export const THEN: Record<string, Pattern> = {
  'fact.assign': `set {fact}${WHOSE} to {value}`,
  'fact.adjust': (v) =>
    less(v, 'amount') ? `subtract {amount} from {fact}${WHOSE}` : `add {amount} to {fact}${WHOSE}`,
  'fact.stamp': `set {fact}${WHOSE} to the current time`,
  'quest.activate': 'start {quest}',
  'quest.resolve': 'end {quest} with {outcome}',
  'quest.fail': 'fail {quest} with {outcome}',
  narrate: 'show text', // its words stand under it (OPEN)
  emote: '{npc|the one it is about} plays {emote}[ to {to}]',
  'npc.move': (v) =>
    `move ${has(v, 'plan') ? 'everyone from {plan}' : '{npc|the one it is about}'} to {room|the room it happened in}`,
  'item.move': 'move the item to {room}',
  'population.spawn': 'spawn one group of {plan}',
  'population.suppress': 'stop {plan} spawning for {duration}',
  'replenish.run': 'restock {replenish}',
  'barrier.set': (v) =>
    has(v, 'tag') ? 'set every door here tagged {tag} to {to}' : 'set {barrier} to {to}',
  'status.apply': (v) => {
    const f = ['co_present', 'item', 'room'].find((k) => has(v, k)) ?? 'npc|the one it is about';
    return `apply {status} to {${f}}[ tagged {tag}]`;
  },
  'status.cure': 'remove {status}',
  'resource.adjust': (v) =>
    less(v, 'by') ? 'subtract {by} from {resource}' : 'add {by} to {resource}',
  damage: 'deal {amount} {kind} damage to {npc|the target}',
  'experience.grant': 'give {amount} XP',
  'skill.acquire': 'teach {skill}',
  'topic.grant': 'unlock topic {topic}',
  'light.ignite': 'light {item|the target}',
  'event.emit': 'trigger {event}',
  end_talk: 'end the conversation',
  end_story: 'end the story for good',
  build: 'build {structure} {direction}[ of {site}][, paid with {escrow}][, kept as {fact}]',
  wait: 'later, after {seconds}',
  entitlement: 'a right to use, kept as {fact}[, paid with {escrow}]',
  meal: 'a meal from {stock}, taking {debit}, giving {amount} {recovery}',
  drink: 'a drink of {liquid} from {vessel}, giving {amount} {recovery}',
  repair: 'repair the wielded weapon by {amount}, kept as {fact}',
  claim: 'hand over the order of {service}',
  cancel: 'cancel the order of {service}',
  deposit: 'hand {amount} to {vault}, kept as {account}',
  withdraw: 'take {amount} back from {vault}, kept as {account}',
  mend: 'mend the building {direction} of {site}[, paid with {escrow}]',
  raze: 'pull down the building {direction} of {site}',
};

/** The fields no pattern says: each stands under its sentence as its own row. */
export const OPEN: Record<string, string[]> = { narrate: ['text'] };

/** The fields of which a branch takes one: writing one takes the others away. */
export const ONE_OF: Record<string, string[][]> = {
  resource_compare: [['at_least'], ['at_least_percent']],
  has_tag: [['subject'], ['item'], ['barrier'], ['room']],
  sky: [['lunar'], ['weather'], ['season'], ['tide']],
  fact_compare: [['npc'], ['item'], ['subject']],
  fact_at_least: [['npc'], ['item'], ['subject']],
  time_since: [['npc'], ['item']],
  'fact.assign': [['npc'], ['item']],
  'fact.adjust': [['npc'], ['item']],
  'fact.stamp': [['npc'], ['item']],
  entity_entered_room: [['npc'], ['player']],
  'npc.move': [['npc'], ['plan']],
  'barrier.set': [['barrier'], ['tag']],
  'status.apply': [['npc'], ['item'], ['room'], ['co_present', 'tag']],
};
const ONE = 'the one it is about';
/** A closed vocabulary's words, by field; by `<branch>.<field>` where another branch's field has other words. */
export const SAID: Record<string, Record<string, string>> = {
  'quest_state.state': {
    active: 'running',
    objectives_complete: 'the goal is met',
    resolved: 'ended',
    failed: 'failed',
    abandoned: 'given up',
  },
  subject: { target: 'the target', self: 'the player', subject: ONE, room: 'this room' },
  sense: { sound: 'hear', smell: 'smell', heat: 'feel the heat of' },
  loudness: { whisper: 'in a whisper', say: 'in a normal voice', shout: 'in a shout' },
  to: { subject: ONE },
  player: { true: 'the player' },
  answered: { true: 'and is answered', false: 'and is not answered' },
  hit: { true: 'hits', false: 'misses' },
  direction: Object.fromEntries(
    ['north', 'south', 'east', 'west', 'up', 'down'].map((d) => [
      d,
      { up: 'on top', down: 'underneath' }[d] ?? d,
    ]),
  ),
};
// fields holding a word of their own, never a definition's key
export const WORD =
  'state equals value to tag word outcome choice custom check event weather tide season lunar key'.split(
    ' ',
  );
/** The picker's groups, in their order. */
export const GROUPS = {
  if: [
    [
      'The player',
      'has_item wearing level_compare stat_compare skill_compare resource_compare status_active visited_count light_off',
    ],
    [
      'What has happened',
      'quest_state quest_ready fact_compare fact_at_least time_since escort_state',
    ],
    [
      'Here and now',
      'npc_present item_present population_count cue_perceived barrier_state target_present has_tag',
    ],
    ['Sky and hour', 'time_window sky'],
    ['Named', 'named'],
  ],
  when: [
    ['Someone moves', 'entity_entered_room rested'],
    ['Someone speaks', 'spoken asked choice_opened choice_resolved'],
    ['Things', 'item_acquired item_dropped shooed barrier_changed filled poured drank'],
    [
      'The story',
      'quest_activated quest_resolved quest_failed scene_ended story_point_reached fact_changed custom_event',
    ],
    ['Doing', 'action_completed check_passed check_failed level_reached'],
    [
      'Body and fight',
      'attack_result entity_died player_woke status_applied status_ticked status_expired',
    ],
    ['Time', 'clock_hour'],
  ],
  then: [
    ['Facts', 'fact.assign fact.adjust fact.stamp'],
    ['Quest', 'quest.activate quest.resolve quest.fail'],
    ['Text', 'narrate emote'],
    [
      'People and things',
      'npc.move item.move population.spawn population.suppress replenish.run barrier.set',
    ],
    [
      'The player',
      'status.apply status.cure resource.adjust damage experience.grant skill.acquire topic.grant light.ignite',
    ],
    ['Other', 'event.emit end_talk end_story build wait'],
    [
      'What a service gives',
      'entitlement meal drink repair claim cancel deposit withdraw mend raze',
    ],
  ],
} as const satisfies Record<string, readonly (readonly [string, string])[]>;

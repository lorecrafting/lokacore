// An action's, a spell's, a skill's and a status's fields in plain words (docs/design/builder-words.md), and the order
// their pages show them in; read by captions.ts and form.tsx.
import { WORLD_FLAT, WORLD_READS } from './worldcaptions.ts';
import type { Obj, Step } from './formwrite.ts';
import { ANY } from './itemcaptions.ts';

/** An action's and a spell's (an action whose target is a word), by the names on the way to each. */
const ACTION: Record<string, string> = {
  target: 'Kind of action',
  'target.kind': 'Kind',
  'target.room': 'Room',
  'target.detail': 'Thing there',
  'target.tool': 'What it is used with',
  'target.tool.tag': 'An item tagged',
  'target.tool.liquid': 'A container holding',
  'target.word': 'Spoken word',
  'target.learned': 'Fact that says it is learned',
  'target.aimed': 'Cast at someone or something',
  'target.scopes': 'Where it is looked for',
  'target.aimed.scopes': 'Where they are looked for',
  'target.at': 'Whom its statuses fall on, instead of the player',
  'target.strike': 'It strikes',
  'target.strike.attacks': 'Swings',
  'target.strike.chance': 'Added to the chance to hit (%)',
  'target.strike.damage': 'Added to the damage of each hit',
  'target.strike.narration': 'Its own words for the blow',
  'target.strike.narration.hit': 'When it hits',
  'target.strike.narration.miss': 'When it misses',
  aliases: 'Words the player can type',
  policy: 'Only if',
  reason: 'Words when it cannot be done',
  costs: 'Cost',
  'costs.resource': 'Pool',
  'costs.amount': 'Amount',
  check: 'Test',
  'check.key': 'Key',
  'check.kind': 'Luck alone',
  'check.chance': 'Chance (%)',
  'check.resource': 'Pool',
  'check.difficulty': 'At least',
  'check.attribute': 'Attribute',
  'check.skill': 'Skill',
  'check.npc': 'Against this person’s',
  'check.rating': 'At least',
  'check.plan': 'Spawn whose trail is looked for',
  'check.failure': 'Words when it fails',
  outcomes: 'What happens',
  'outcomes.success': 'When it works',
  'outcomes.failure': 'When the test fails',
  craft: 'Makes something',
  'craft.consume': 'Uses up',
  'craft.consume.items': 'Items it can use',
  'craft.consume.quantity': 'How many',
  'craft.consume.reason': 'Words when they have too few',
  'craft.consume.to': 'Where used items go',
  'craft.yield': 'Gives',
  'craft.yield.items': 'Items it can give',
  'craft.yield.from': 'Where they come from',
  duration: 'Takes (game seconds)',
  cooldown: 'Not again for (game seconds)',
  priority: 'Place in the list (higher is first)',
  tip: 'Words the first time only',
  command: 'Built-in action it runs',
  input: 'What the player gives with it',
  accessibility: 'Words for a screen reader',
};
const IN_ACTION: [RegExp, string][] = [
  [/^outcomes\.\w+\.steps$/, 'Then'],
  [/^outcomes\.\w+\.narration$/, 'Words'],
  [/^outcomes\.\w+\.narration\.actor$/, 'What the player reads'],
  [/^outcomes\.\w+\.narration\.observers$/, 'What others there read'],
  [/^outcomes\.\w+\.narration\.participants$/, 'Who and what the words name'],
  [/\.participants\.\w+\.npc$/, 'Person'],
  [/\.participants\.\w+\.item$/, 'Item'],
  [/\.participants\.\w+\.role$/, 'Kind'],
  [/^outcomes\.\w+\.cues$/, 'What people there can notice'],
  [/^craft\.\w+\.(to|from)\.in$/, 'Kind of place'],
  [/^craft\.\w+\.(to|from)\.room$/, 'Room'],
  [/^craft\.\w+\.(to|from)\.npc$/, 'Person'],
  [/^craft\.\w+\.(to|from)\.item$/, 'Container'],
];
const SKILL: Record<string, string> = {
  profession: 'Heading it is listed under',
  requirement: 'What it asks, in words',
  prerequisite: 'Can be learned if',
  hidden: 'Hidden until it can be learned',
  learned: 'Words as it is learned',
  qualification: 'Works only if',
  growth: 'Uses to reach each level',
  ranks: 'Name of each level',
  'ranks.name': 'Name',
  'ranks.reached': 'Words as it is reached',
};
const STATUS: Record<string, string> = {
  kind: 'Good or bad',
  duration: 'Lasts (game seconds)',
  tick_every: 'Takes effect every (game seconds)',
  resource: 'Pool it changes',
  per_tick: 'Change each time',
  ticks: 'Pools it changes',
  'ticks.resource': 'Pool',
  'ticks.per_tick': 'Change each time',
  modifies: 'Changes attributes',
  'modifies.attribute': 'Attribute',
  'modifies.modifier': 'Added',
  resistances: 'Resistances',
  blocks: 'Actions it stops',
  allows: 'The only actions it leaves',
  fear: 'Makes them flee a fight',
  movement: 'Moving',
  'movement.cost_percent': 'Cost of each move (%)',
  'movement.passes': 'Ground it lets them cross',
  perception: 'Senses',
  'perception.sight': 'Sight',
  'perception.hearing': 'Hearing',
  concealment: 'Hides them',
  pierced_by: 'Seen through with',
  'pierced_by.attribute': 'Attribute of the one who looks',
  'pierced_by.skill': 'Skill of the one who hides',
  narration: 'Messages',
  'narration.applied': 'As it starts',
  'narration.tick': 'Each time it takes effect',
  'narration.expired': 'As it ends',
  'narration.observed': 'As it starts on someone the player sees',
  'narration.skipped': 'As it costs them a turn in a fight',
  cues: 'Noticed from rooms nearby',
};
const OWN: Record<string, Record<string, string>> = { actions: ACTION, skills: SKILL, statuses: STATUS }; // prettier-ignore

/** The caption of the field at `path` of an action, skill or status; `named` a kind's thing by its key. */
export function abilityCaption(
  kind: string,
  path: Step[],
  value: unknown,
  named: (kind: string, v: unknown) => string,
) {
  const last = path.at(-1);
  const at = path.filter((s) => typeof s === 'string').join('.');
  if (typeof last === 'number') return entry(at, last, (value ?? {}) as Obj, value, named);
  if (path[0] === 'resistances' && path.length === 2) return percent(String(last));
  const inside = kind === 'actions' ? [...IN_ACTION, ...ANY] : ANY;
  return OWN[kind]![at] ?? inside.find(([is]) => is.test(at))?.[1];
}
/** One of a list, by what it says. */
function entry(
  at: string,
  i: number,
  v: Obj,
  value: unknown,
  named: (kind: string, v: unknown) => string,
) {
  const signed = (n: unknown) => (Number(n) > 0 ? `+${n}` : String(n ?? '…'));
  if (at === 'costs') return `${v.amount ?? '…'} ${named('resource', v.resource)}`;
  if (at === 'ticks') return `${named('resource', v.resource)} ${signed(v.per_tick)}`;
  if (at === 'modifies') return `${named('attribute', v.attribute)} ${signed(v.modifier)}`;
  if (at === 'ranks') return `Level ${i + 1}`;
  if (at === 'growth') return `Level ${i + 2}: after ${value ?? '…'} uses`;
  return /^craft\.\w+\.items$/.test(at) ? named('item', value) : undefined;
}
/** A kind of damage's resistance. */
export const percent = (kind: string) => {
  const said = kind.replaceAll('_', ' ');
  return `${said[0]!.toUpperCase()}${said.slice(1)} (%)`;
};

/** Each kind's fields in the order its page shows them, and those of a field that holds some. */
export const READS: Record<string, string> = {
  actions: 'name target aliases policy reason costs check outcomes craft duration cooldown tip priority', // prettier-ignore
  'actions.target': 'word learned aimed',
  'actions.outcomes.success': 'steps narration',
  skills: 'name profession requirement prerequisite hidden learned qualification growth ranks',
  statuses: 'name kind duration tick_every resource per_tick ticks modifies resistances blocks allows fear movement perception concealment pierced_by narration cues', // prettier-ignore
  populations: 'npc home area cap day_target night_target night_start night_end replacement_delay wander_interval', // prettier-ignore
  ...WORLD_READS,
};
/** What stands open on its page, not folded: what it does and says. */
export const FLAT: Record<string, string[]> = {
  actions: ['outcomes', 'outcomes.success', 'outcomes.success.narration', 'target.aimed'],
  statuses: ['narration'],
  dialogues: ['choices'],
  ...WORLD_FLAT,
};
/** A choice's words, by the engine's; its underscores read as spaces where it has none. */
const CHOICE: Record<string, string> = {
  buff: 'good',
  debuff: 'bad',
  dark_sight: 'sees in the dark',
  see_invisible: 'sees the invisible',
  room_occupants: 'people here',
  room_contents: 'items here',
  inventory: 'items they carry',
  real_elapsed: 'follows the real clock',
  offline_private: 'one player, offline',
  online_private: 'one player, online',
  party: 'a few players together',
  shared_area: 'many players in one place',
  kept: 'stays with them',
  corpse: 'stays on the corpse',
  true: 'yes',
  false: 'no',
  // how a room's actions join those there already (commands/actions.ts `apply`)
  union: 'added',
  override: 'added, in place of any alike',
  replace: 'only these',
  subtract: 'taken away',
  intersect: 'only these, of those there',
  // what a patrol or an escort does; `start` and `complete` say it
  rejoin: 'take up again',
  restart: 'start again',
  continue: 'go on',
  presentation_only: 'as the game goes on',
  modal: 'fills the page',
  permanent: 'until cured',
};
/** A fact's: whose value it is. */
const SCOPE: Record<string, string> = { player: 'each player', instance: 'the whole world' };
/** A choice the engine names and refuses: a fact is a player's or the world's (cartridge_installed.ts `installedStage`). */
export const offered = (kind: string | undefined, o: unknown) =>
  kind !== 'facts' || !['party', 'realm'].includes(String(o));
/** Whether a conversation opens by talking: left out, it takes its turn. */
const OPENS: Record<string, string> = {
  true: 'before any other',
  false: 'only from another conversation',
};
export const choice = (kind: string | undefined, o: unknown, field?: Step) => {
  const own = kind === 'facts' ? SCOPE : kind === 'dialogues' && field === 'entry' ? OPENS : {};
  return own[String(o)] ?? CHOICE[String(o)] ?? String(o).replaceAll('_', ' ');
};

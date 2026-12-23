// A sheet's fields in the order an author uses them (audit F4.4, loka-hcnlh.133): its name, its
// description, its other words, where it is, then the rest as the file has them, then its mechanics.
// Only a definition's own fields move: an author-keyed map's keys (a `resource_starts` named `name`) stay.
import type { Step } from './formwrite.ts';

const WORDS = new Set(['room_line', 'keywords', 'words', 'dark_description']); // and each `*_variants`
const PLACE = new Set(['room', 'location', 'exits']);

const rank = (k: string, mechanic: boolean) =>
  k === 'name' || k === 'title'
    ? 0
    : k === 'description'
      ? 1
      : WORDS.has(k) || k.endsWith('_variants')
        ? 2
        : PLACE.has(k)
          ? 3
          : mechanic
            ? 5
            : 4;

/** `keys` by use; a stable sort, so each group keeps the file's order. `own`: the definition's fields. */
export const byUse = (keys: string[], own: object, mechanics: string[]) =>
  keys
    .map((k) => [Object.hasOwn(own, k) ? rank(k, mechanics.includes(k)) : 4, k] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, k]) => k);

/** A rule's fields as it reads: when, only if (drawn while empty too: `Always`), then, and how often. */
export const asRule = (keys: string[]) => {
  const read = ['on', 'when', 'steps', 'once', 'cooldown', 'after'];
  const rest = keys.filter((k) => !read.includes(k));
  return [...read.filter((k) => k === 'when' || keys.includes(k)), ...rest];
};
/** A rule's own fields' captions. */
export const RULE: Record<string, string> = {
  once: 'Once',
  cooldown: 'Not again for (seconds)',
  after: 'After (seconds)',
  silent: 'Quiet',
  zone: 'Every room of zone',
};

/** A room's own fields' captions. */
export const ROOM: Record<string, string> = {
  dark: 'Dark',
  dark_description: 'Description in the dark',
  variants: 'Other descriptions',
  sound: 'Sound',
  ambient: 'Ambient lines',
  cues: 'Cues',
  tags: 'Tags',
  sanctuary: 'No fighting',
  site: 'Building site',
  locks: 'Locks',
  actions: 'Actions offered',
  zones: 'Zones',
  details: 'Details',
};

/** A conversation's fields' captions, a line's and an answer's. */
export const TALK: Record<string, string> = {
  prompt: 'They say',
  choices: 'Answers',
  narration: 'Reply',
  narration_variants: 'Other replies',
  once: 'Only once',
  asked: 'Dim once picked',
  sitting: 'Hidden until the next talk',
  check: 'Test',
  payment: 'They pay the player',
  lesson_payment: 'The player pays',
  hand_over: 'The player gives an item',
  receive: 'They give an item',
  accept: 'Starts a quest',
  availability: 'Open between',
  story_point: 'Reaches a story point',
  escort: 'They follow the player',
  patrol: 'Patrol',
  exchange: 'Swaps quest items',
  order: 'Place in the list',
  entry: 'Always opens first',
  keyword: 'Opens on a word',
  riddle: 'Riddle',
  quest: 'Settles a quest',
};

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
  'objective.policy': 'What must be true',
  'objective.item_acquired': 'Item to get',
  deadline: 'Time limit',
  'deadline.after': 'Runs out after (seconds of game time)',
  'deadline.at': 'Runs out at (seconds of game time)',
  'deadline.outcome': 'Ends as',
  repeatable: 'Repeatable',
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
export function questCaption(path: Step[], value?: unknown) {
  const last = path.at(-1);
  if (path[0] !== 'journal' || typeof last !== 'number')
    return path[1] === 'outcomes' && path.length === 3
      ? `Words for “${String(last).replaceAll('_', ' ')}”`
      : QUEST[path.filter((s) => typeof s === 'string').join('.')];
  const after = (value as { after?: number } | null)?.after;
  return after === undefined ? `Words ${last + 1}` : `After ${after} real minutes`;
}

// a list item's head (audit F4.8): its tag, its name, else the definition it names (an offer's item)
const HEADS = ['op', 'type', 'event', 'kind', 'name', 'title', 'item'];
const head = (value: unknown) =>
  HEADS.map((k) => (value as Record<string, unknown> | null)?.[k]).find(
    (v): v is string => typeof v === 'string' && v !== '', // a `~` is `{prose}`, never a bare tag
  );
/** A field's caption: a top-level `name` or `title` reads `Name` (builder-words.md); a list item its
 * head (`narrate`), else its place; else its schema name. */
export const caption = (path: Step[], value?: unknown) =>
  path.length === 1 && (path[0] === 'name' || path[0] === 'title')
    ? 'Name'
    : path.length === 1 && path[0] === 'description'
      ? 'Description'
      : (typeof path.at(-1) === 'number' && head(value)) || String(path.at(-1));
/** A list's one element named from the list's field: `steps` a step, `allies` an ally, `passes` a pass. */
export const singular = (path: Step[]) => {
  const k = path.at(-1);
  if (path.at(-2) === 'hints') return 'hint'; // a quest's, by stage
  if (k === 'active_variants') return 'other words';
  return typeof k === 'string'
    ? k.replace(/ies$/, 'y').replace(/(?<=ss|ias)es$|(?<!s)s$/, '')
    : 'item';
};

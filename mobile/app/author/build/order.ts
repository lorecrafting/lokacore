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

/** A definition's fields in its kind's own order `reads`, then the rest as the file has them. */
export const asRead = (reads: string, keys: string[]) => {
  const first = reads.split(' ').filter((k) => keys.includes(k));
  return [...first, ...keys.filter((k) => !first.includes(k))];
};

/** A rule's fields as it reads: when, only if (drawn while empty too: `Always`), then, and how often. */
export const asRule = (keys: string[]) => {
  const read = ['on', 'when', 'steps', 'once', 'cooldown', 'after'];
  const rest = keys.filter((k) => !read.includes(k));
  return [...read.filter((k) => k === 'when' || keys.includes(k)), ...rest];
};
/** A sentence's field is headed by its part of the rule; one named for what it decides (`opens_when`) keeps its name. */
export const HEADED: Record<string, string> = {
  on: 'When',
  when: 'Only if',
  policy: 'Only if',
  steps: 'Then',
};
/** A rule's own fields' captions. */
export const RULE: Record<string, string> = {
  once: 'Once',
  cooldown: 'Not again for (game seconds)',
  after: 'After (game seconds)',
  silent: 'Quiet',
  zone: 'Every room of zone',
  extends: 'Pattern',
  abstract: 'Is a pattern',
  with: 'What the pattern asks for',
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
  label: 'Words',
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
  entry: 'How it opens',
  keyword: 'Opens on a word',
  riddle: 'Riddle',
  quest: 'Settles a quest',
};

// a list item's head (audit F4.8): its tag, its name, else the definition it names (an offer's item)
const HEADS = ['op', 'type', 'event', 'kind', 'name', 'title', 'item'];
const head = (value: unknown) =>
  HEADS.map((k) => (value as Record<string, unknown> | null)?.[k]).find(
    (v): v is string => typeof v === 'string' && v !== '', // a `~` is `{prose}`, never a bare tag
  );
// the parts a sentence opens in boxes of their own (sentencepick.tsx): never a file's own section, as an area's `items`
const INNER: Record<string, string> = {
  at_least: 'At least',
  at_least_percent: 'At least (% full)',
  items: 'They hand over',
  quantity: 'How many',
  custody: 'Kept in',
  output: 'They get',
  ready_after: 'Ready after (game seconds)',
};
/** A field's caption: a top-level `name` or `title` reads `Name` (builder-words.md); a list item its
 * head (`narrate`), else what it is one of, and its place; else its schema name as words. */
export const caption = (path: Step[], value?: unknown, keyed?: true) =>
  path.length === 1 && (path[0] === 'name' || path[0] === 'title')
    ? 'Name'
    : path.length === 1 && path[0] === 'description'
      ? 'Description'
      : typeof path.at(-1) === 'number'
        ? head(value) || numbered(path, keyed)
        : (path.length > 1 && INNER[String(path.at(-1))]) ||
          String(path.at(-1)).replaceAll('_', ' ');
/** One of a list, by its place: `Other name 1`. */
const numbered = (path: Step[], keyed?: true) => {
  const one = singular(path.slice(0, -1), keyed);
  return `${one.slice(0, 1).toUpperCase()}${one.slice(1)} ${Number(path.at(-1)) + 1}`;
};
// lists whose field names no one thing
const ONE: Record<string, string> = {
  ...{ applies: 'status', affects: 'bonus', immune: 'immunity', aliases: 'word' },
  ...{ modifies: 'attribute', ticks: 'pool', blocks: 'action', allows: 'action', growth: 'level' },
  ...{ ranks: 'level name', costs: 'cost', assign: 'fact' },
  ...{ name_variants: 'other name', description_variants: 'other description' },
  room_line_variants: 'other line in the room',
  ...{
    recovery_rooms: 'room',
    drop_rooms: 'room',
    corridor: 'room',
    variants: 'other description',
    death_credit: 'kill',
  },
};
/** A list's one element named from the list's field: `steps` a step, `allies` an ally, `passes` a pass. */
export const singular = (path: Step[], keyed?: true) => {
  const k = path.at(-1);
  if (path.at(-2) === 'daily_schedule') return 'case'; // of an hour
  if (keyed) return 'item'; // an author's map key is no field name
  if (path.at(-2) === 'hints') return 'hint'; // a quest's, by stage
  if (k === 'active_variants') return 'other words';
  if (typeof k === 'string' && Object.hasOwn(ONE, k)) return ONE[k]!;
  return typeof k === 'string'
    ? k.replace(/ies$/, 'y').replace(/(?<=ss|ias)es$|(?<!s)s$/, '')
    : 'item';
};

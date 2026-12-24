// The captions of the world's settings, its pools and attributes, and of a liquid, a bleed, a transport and a structure, in
// plain words (docs/design/builder-words.md; slice 19), by the names on the way to each field, and the order each page shows.
import { plain } from '../../../../kernel/ts/play/card.ts';
import type { Obj, Step } from './formwrite.ts';
import { LIST, SETTINGS, struck } from './settingscaptions.ts';

const POOL: Record<string, string> = {
  minimum: 'Lowest',
  maximum: 'Highest',
  name: 'Name',
  start: 'Starts at',
  gain: 'Regains each time',
  gain_every: 'Time between (game seconds)',
  regen: 'Regains by how they rest',
  'regen.every': 'Every (game seconds)',
  'regen.by_position': 'How much',
  'regen.by_position.standing': 'Standing',
  'regen.by_position.sitting': 'Sitting',
  'regen.by_position.resting': 'Resting',
  'regen.by_position.sleeping': 'Sleeping',
  bands: 'Words for how full it is',
};
const OWN: Record<string, Record<string, string>> = {
  cartridge: SETTINGS,
  liquids: {
    name: 'Name',
    unit_label: 'Counted in',
    grams_per_unit: 'Weight of one (grams)',
    drink_amount: 'How many in a drink',
    resource: 'Pool a drink restores',
    amount: 'By how much',
    applies: 'Statuses it gives',
    'applies.status': 'Status',
    'applies.duration': 'Lasts (game seconds)',
    cures: 'Statuses it cures',
  },
  bleeds: {
    duration: 'Lasts (game seconds)',
    tick_every: 'Takes hit points every (game seconds)',
    hp_loss: 'Hit points each time',
    narration: 'Messages',
    'narration.applied': 'As it starts',
    'narration.refreshed': 'As it starts again',
    'narration.tick': 'Each time it takes hit points',
    'narration.expired': 'As it ends',
  },
  transports: {
    name: 'Words the player presses',
    room: 'From room',
    detail: 'Thing there that boards it',
    destination: 'To room',
    reverse: 'The way back',
    fare: 'Fare',
    currency: 'Paid in',
    recipient: 'Paid to',
    narration: 'Words as they travel',
    recovery_rooms: 'Free while their corpse is in',
    action: 'Action that boards it',
  },
  structures: {
    name: 'Name of the room it becomes',
    description: 'Description',
    variants: 'Other descriptions',
    'variants.when': 'Only if',
    'variants.description': 'Description',
    locks: 'Who can go in',
    'locks.enter': 'Only if',
    max_per_owner: 'Most one player can own',
    weathering: 'Status it has when new or mended',
    ruin: 'Status that mending cures',
    tags: 'Tags',
  },
};

/** An answer's that has someone follow the player or walk a patrol: its own fields, which an answer has too. */
const LEAD: Record<string, string> = { npc: 'Who', quest: 'For quest', transition: 'What it does' };
export const talkCaption = (path: Step[]) =>
  path.length === 4 && ['escort', 'patrol'].includes(String(path[2]))
    ? LEAD[String(path[3])]
    : undefined;

/** One of a list, by what it says; `named` a kind's thing by its key. */
function entry(at: string, value: unknown, named: (kind: string, v: unknown) => string) {
  const v: Obj = plain(value) ? value : {};
  const of = (kind: string, w: unknown) => named(kind, w);
  if (/^calendar\.(solar|\w+\.phases|weather)$/.test(at)) return String(v.phase ?? '…');
  if (at === 'world.death_credit' || at === 'world.levelling.kills') return of('npc', v.npc);
  if (at === 'world.combat.allies') return of('npc', value);
  if (at === 'world.water.routes') return `${of('room', v.surface)} to ${of('room', v.bottom)}`;
  if (at === 'world.bell_cue.rooms' || at === 'recovery_rooms') return of('room', value);
  if (/\.terms$/.test(at)) return of('attribute', v.attribute);
  if (/(^|\.)bands$|^world\.combat\.(conditions|tiers)$/.test(at))
    return `From ${v.at_percent ?? '…'}%`;
  if (at === 'applies') return of('status', v.status ?? value);
  if (at === 'cures') return of('status', value);
  return undefined;
}
/** The caption of the field at `path` of one of these kinds, its own fields first. */
export function worldCaption(
  kind: string,
  path: Step[],
  value: unknown,
  named: (kind: string, v: unknown) => string,
) {
  const last = path.at(-1);
  const names = path.filter((s) => typeof s === 'string');
  // a pool's and an attribute's fields are under its key, in the file's one map; an ancestry's too
  if (kind === 'resources' || kind === 'attributes') {
    if (names.length < 3) return names.length === 1 ? HEAD[kind] : named(kind.slice(0, -1), last);
    names.splice(0, 2);
  }
  if (names[0] === 'ancestries' && names.length > 1) {
    if (names.length === 2) return undefined; // its key
    names[1] = '*';
  }
  const at = names.join('.');
  if (typeof last === 'number')
    return at === 'world.levelling.thresholds'
      ? `Level ${last + 2}: at ${value ?? '…'}`
      : entry(at, value, named);
  if (/^world\.combat\.(narration|tiers)\.\w+$/.test(at)) {
    const line = struck(String(last));
    if (line) return line;
  }
  const own = kind === 'resources' || kind === 'attributes' ? POOL : OWN[kind]!;
  return own[at] ?? LIST.find(([is]) => is.test(at))?.[1];
}
const HEAD: Record<string, string> = { resources: 'Pools', attributes: 'Attributes' };
export const WORLD_KINDS = [...Object.keys(OWN), ...Object.keys(HEAD)];

/** The order each page shows its fields in (abilitycaptions.ts `READS`). */
export const WORLD_READS: Record<string, string> = {
  cartridge: 'title entry chapters ancestries speech alternates time_policy calendar',
  'cartridge.calendar': 'start hours_per_day units_per_hour subdivisions_per_hour solar season lunar weather tide', // prettier-ignore
  resources: 'resources',
  attributes: 'attributes',
  liquids: 'name unit_label grams_per_unit drink_amount resource amount applies cures',
  bleeds: 'duration tick_every hp_loss narration',
  transports:
    'name room detail destination reverse fare currency recipient narration recovery_rooms action',
  structures: 'name description variants locks max_per_owner weathering ruin tags',
};
/** What stands open on its page (abilitycaptions.ts `FLAT`). */
export const WORLD_FLAT: Record<string, string[]> = {
  bleeds: ['narration'],
  resources: ['resources'],
  attributes: ['attributes'],
  structures: ['locks'],
  cartridge: ['calendar', 'time_policy', 'world.levelling', 'world.movement', 'world.carry'],
};

// An object's Add… (split from form.tsx, size; audit F4.7): its absent fields under Settings, then at
// the root the fields its cartridge's capabilities gate (allowed.ts) under Mechanics, the refused
// ones greyed with why. Each option shows its schema description; a pick closes the list.
import type { ReactElement } from 'react';
import { Text } from 'react-native';
import { least, type Shape } from '../../../../kernel/ts/play/generic.ts';
import { LABEL, side, WORDS } from './form.tsx';
import {
  id,
  opened,
  ops,
  own,
  toggle,
  type At,
  type Mechanics,
  type Step,
  type Write,
} from './formwrite.ts';
import { ownCaption } from './captions.ts';
import { waitGoes } from './given.ts';
import { unmarked } from './lengths.ts';
import { setNew } from './newstep.ts';
import { about } from './note.tsx';
import { calendar, hourOf } from './play.tsx'; // a cycle: read at render time only
import { reveal } from './reveal.ts';
import { ed, run } from './roomedit.tsx';
import { act, greyed } from './sheet.tsx';

type Props = Extract<Shape, { as: 'object' }>;
/** What a field needs that is not another field of the thing. */
const MOVES = 'needs movement points that come back by themselves';
const WANTS: Record<string, string> = {
  'npcs.attack': 'needs hit points, and fights in this game',
  'npcs.drops': 'needs fights in this game, and hit points that do not come back',
  'npcs.locks': 'needs Stealing in World settings',
  'npcs.mount': 'needs Riding in World settings',
  'items.affects': 'needs Worn on',
  'items.barrier': 'needs Holds items',
  'items.block_chance': 'needs Worn on set to off_hand, and fights that can block',
  'items.capacity': 'needs Holds items',
  'items.equip': 'needs Worn on',
  'items.identified': 'needs Bonuses while worn',
  'items.intended_level': 'needs Bonuses while worn',
  'items.weapon': 'needs Worn on set to wield',
  'actions.duration': 'not while time passes by itself, nor on an action that gives a status',
  'liquids.resource': MOVES,
  'liquids.amount': MOVES,
};
/** What a world has once a module is on, in the words of the pages: a greyed row never says the module's key. */
export const HAS: Record<string, string> = {
  alternates: 'lines told in other words',
  attribute: 'attributes',
  barrier: 'doors and gates',
  bleed: 'bleeding',
  calendar: 'a calendar',
  check: 'chance checks',
  combat: 'fights',
  commerce: 'shops',
  construction: 'building sites',
  containment: 'things that hold things',
  death: 'death',
  description_variant: 'descriptions that change',
  dialogue: 'conversations',
  emote: 'ambient lines',
  equipment: 'things to wear',
  escort: 'escorts',
  expedition: 'expeditions',
  fact: 'facts',
  faction: 'factions',
  food: 'food',
  inspectable_detail: 'details to look at',
  knowledge: 'what the player knows',
  light: 'light and dark',
  liquid: 'drinks',
  movement: 'movement',
  narration: 'told lines',
  patrol: 'patrols',
  policy: 'conditions',
  population: 'spawns',
  position: 'sitting and lying',
  quest: 'quests',
  reaction: 'rules',
  readable: 'things to read',
  relationship: 'standing with people',
  resource: 'pools',
  scene: 'scenes',
  schedule: 'schedules',
  scripted_action: 'things done on their own words',
  sense_cue: 'sounds and smells',
  service: 'services',
  skill: 'skills',
  speech: 'words said aloud',
  status: 'statuses',
  tag: 'tags',
  target_resolution: 'telling like things apart',
  tide: 'tides',
  topic: 'topics',
  transport: 'transports',
  water: 'deep water',
};
export const needs = (caps: string[]) =>
  `needs ${caps.map((c) => HAS[c]).join(' and ')} in this game`;
const why = (kind: string | undefined, b: Mechanics['blocked'][number]) =>
  b.on
    ? needs(b.caps) + WORDS.turnOn // F10.2: the row turns it on
    : (WANTS[`${kind}.${b.field}`] ?? (b.caps.length ? needs(b.caps) : WORDS.first));
/** Turn a greyed mechanic on: a field that starts with a value brings its module (turns.ts); one with none is
 * revealed empty once the module is on, before the write, as web reloads on it. */
const turn = (at: At, start: (k: string) => unknown, k: string, on: Write) => () => {
  if (start(k) !== undefined) return void setNew(at, [k], start(k));
  const empty = id(at, [k]);
  reveal(empty, true);
  void run(() => ed.change(on).catch((e) => (reveal(empty, false), Promise.reject(e))));
};

type Named = Props & { label?: string; first?: () => void }; // one field's Add has words of its own (`addOne`), and what goes before its write
/** What Add… calls field `k`. */
const called = (at: At, path: Step[], s: Named, k: string) =>
  s.label ??
  unmarked(ownCaption(at.kind, [...path.slice(at.entry ?? 0), k]) ?? k) +
    (s.required.includes(k) ? ` ${WORDS.required}` : '');

/** A press on an Add…: it closes the list, and opens what it adds. */
const picked = (menu: string, adds: string, f: () => unknown) => () => (
  opened.delete(menu),
  opened.add(adds),
  f()
);
/** What a nested field starts with where the least the schema takes is not fit to play (seed.ts is the root fields'). */
const STARTS: Record<string, () => unknown> = {
  wake_after: () => 3 * hourOf(calendar()), // three of the world's own hours
};
/** Add…'s two groups for the object at `path`: its absent fields, and at the root its absent mechanics. */
function rows(at: At, path: Step[], s: Named, shown: (k: string) => boolean, menu: string) {
  const m = at.mech; // the root only (field)
  const blocked = (m?.blocked ?? []).map((b) => b.field); // Mechanics greys these, offering Turn on
  const theirs = new Set([...(m?.allowed ?? []), ...(m?.hide ?? []), ...blocked]);
  const start = (k: string) => at.seed?.(k) ?? STARTS[k]?.() ?? least(s.props[k], at.defs);
  // Add… offers no field whose first write the gate would refuse (generic.tsx `gate`)
  const refused = (k: string) =>
    start(k) === undefined || blocked.includes(k)
      ? undefined
      : at.gate?.(own(at, ops([...path, k], start(k)))); // as it would be sent (formwrite.ts `send`)
  const shut = (k: string, f: () => unknown) => picked(menu, id(at, [...path, k]), f);
  const said = (k: string) => (s.label ? undefined : about(at, s.props[k])); // each option's description
  const name = (k: string) => called(at, path, s, k);
  const pick = (k: string) => shut(k, () => (s.first?.(), setNew(at, [...path, k], start(k))));
  const add = (k: string, no = refused(k), key = `add ${k} ${menu}`) =>
    no
      ? greyed(name(k), no, key, undefined, said(k))
      : act(name(k), pick(k), undefined, key, undefined, said(k));
  const hidden = (k: string) => shown(k) || !Object.hasOwn(s.props, k) || !!refused(k);
  const turned = (b: Mechanics['blocked'][number], k = b.field) =>
    greyed(
      name(k),
      why(at.kind, b),
      `mechanic ${k} ${menu}`,
      b.on && shut(k, () => (s.first?.(), turn(at, start, k, b.on!)())),
      said(k),
    );
  return [
    Object.keys(s.props)
      .filter((k) => !shown(k) && !theirs.has(k))
      .map((k) => add(k)),
    [
      ...(m?.allowed ?? [])
        .filter((k) => !hidden(k))
        .map((k) => add(k, '', `mechanic ${k} ${menu}`)),
      ...(m?.blocked ?? []).filter((b) => !hidden(b.field)).map((b) => turned(b)),
    ],
  ] as const;
}

/** Beside what cannot be before the game has fights; its press is `begin`. */
export const needsFights = () =>
  ['needs fights in this game.', waitGoes(), 'Turn on'].filter(Boolean).join(' ');
/** Sets up the game's fights, or only its death, whole (`loka.new`): their settings, their words, two corpses and the
 * pools they need; what the world has of them is kept. */
export const begin = (kind: 'fights' | 'death') =>
  void run(() => ed.call('new', { kind, name: 'body' }));

/** The Add of root field `k` alone, or of `path`'s, called `label`: nothing where the file has it or cannot take it, or not
 * until it has another field first. */
export function addOne(
  at: At,
  s: Props,
  k: string,
  label: string,
  first?: () => void,
  path: Step[] = [],
) {
  if (at.mech?.blocked.some((b) => b.field === k && !b.on && k !== 'duration')) return []; // that one says why (WANTS)
  const only = { ...s, props: { [k]: s.props[k]! }, label, first };
  return rows(at, path, only, () => false, id(at, ['+', ...path, k])).flat();
}

/** An object's Add…: it opens or closes one list, Settings then Mechanics, each headed at the root. */
export function adds(at: At, path: Step[], s: Props, shown: (k: string) => boolean) {
  const menu = id(at, [...path, '+']);
  const [fields, mechanics] = rows(at, path, s, shown, menu);
  if (!fields.length && !mechanics.length) return [];
  const head = act(WORDS.add, () => toggle(menu), opened.has(menu), `add ${menu}`);
  if (!opened.has(menu)) return [side(path, head)];
  const group = (title: string, rows: readonly ReactElement[]) =>
    at.mech && rows.length
      ? [
          <Text key={`${title} ${menu}`} style={LABEL} accessibilityRole="header">
            {title}
          </Text>,
          ...rows,
        ]
      : rows; // a nested Add… has fields only: no heading
  return [head, ...group(WORDS.fields, fields), ...group(WORDS.mechanics, mechanics)].map((row) =>
    side(path, row),
  ); // each row keeps the sheet's sides
}

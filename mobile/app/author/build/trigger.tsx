// A modal scene's or a dream's trigger in Build (slice 5.2, scene-structure-rulings §4, loka-hcnlh.153;
// scene_trigger.ts): its kinds, values and outcomes as picks, each writing the whole new on, a
// quest's typed outcome, and the quest a switch left; behind one press on when it plays (slice 12).
import { Text, TextInput, View } from 'react-native';
import {
  kindOf,
  leftover,
  offers,
  outcomeRefused,
  outcomesOf,
  type Kind,
  type On,
} from '../../../../kernel/ts/play/scene_trigger.ts';
import { buildType, space } from '../../book/tokens.ts';
import { firstWords } from '../../../../kernel/ts/play/script.ts';
import { unwritten } from '../prose_rules.ts';
import { ink } from './build.ts';
import { INPUT } from './form.tsx';
import { BUSY, discardField, drafts, focusing, id, keep, mine, opened, ops, send, sends, still, takenBack, toggle, typeIn, type At, type Step } from './formwrite.ts'; // prettier-ignore
import { refString, type DefinitionRef } from '../../../../kernel/ts/play/now.ts';
import { given, said } from './given.ts';
import { areaName } from './homes.tsx'; // a cycle: read at render time only
import { known } from './known.ts';
import { row, tell } from './roomedit.tsx';
import { ordered } from './refs.ts';
import { names } from './sentencepick.tsx'; // a cycle: read at render time only
import { act } from './sheet.tsx';
import { asks, conflicts } from './theirs.tsx';
import { field as pick } from './world.tsx';

export const WORDS = {
  when: 'Plays when',
  named: (when: string) => `When ${when}`,
  outcome: 'Ending', // a quest's or a story point's
  badOutcome: 'not a key, or another scene starts on it',
  unused: (q: string) => `${q} is now unused`,
  unset: 'nothing yet: pick when',
  start: 'a new game starts',
  enters: (room: string) => `the player enters ${room}`,
  entersArea: (area: string) => `the player enters the area ${area}`,
  rests: (detail: string, room: string) => `the player sleeps at ${detail} in ${room}`,
  point: (p: string, o: string) => `${p} reaches ${o}`,
  says: (answer: string) => `the player says “${answer}”`,
  quest: (q: string, o: string) => `${q} ends as ${o}`,
  action: (a: string) => `the player does ${a}`,
  kind: {
    start: 'A new game starts',
    entered: 'They enter a room',
    entered_area: 'They enter an area',
    story_point: 'A story point is reached',
    quest: 'A quest ends',
    action: 'They do an action',
    rest: 'They sleep in a paid bed',
  } as Record<Kind, string>,
  value: { entered: 'Room', story_point: 'Story point', quest: 'Quest', action: 'Action' } as Record<string, string>, // prettier-ignore
};
const KINDS: Kind[] = [
  'start',
  'entered',
  'entered_area',
  'story_point',
  'quest',
  'action',
  'rest',
];
const LABEL = { ...buildType.heading, color: ink('dim') };

type Put = (o: On | undefined) => unknown;
/** A row of trigger picks, `now` lit (first when none offers it); a pick puts
 * `next(v)`. */
const picks = (
  put: Put,
  what: string,
  vs: unknown[],
  next: (v: never) => On | undefined,
  now: unknown,
  name = (v: string) => v,
) => (
  <View style={{ ...row, flexWrap: 'wrap' }}>
    {(!now || vs.includes(now) ? vs : [now, ...vs]).map((v) =>
      act(
        name(String(v)),
        () => v === now || put(next(v as never)),
        undefined,
        `${what} ${String(v)}`,
        v === now,
      ),
    )}
  </View>
);

const spaced = (key: string) => key.replaceAll('_', ' ');
const keyOf = (v: unknown) => {
  const of = v as { key?: unknown; param?: unknown } | undefined;
  return String(of?.key ?? of?.param ?? v); // a short key, a ref, or what a pattern leaves to be given
};
const bed = (on: On) => on.rest as { room?: unknown; detail?: unknown };
/** Whether it is a dream, which plays as the player sleeps. */
export const dreams = (doc: Record<string, unknown>) =>
  doc.control === 'presentation_only' || kindOf(doc.on as On) === 'rest';
/** Whether the scene's sheet draws Plays when: a modal scene, or a dream (presentation_only on rest). */
export const playsWhen = (doc: Record<string, unknown>) =>
  doc.control === 'modal' || kindOf(doc.on as On) === 'rest';
/** A value pick's word: the on's value, a bed its detail and room. */
const named = (kind: Kind, o: On) =>
  kind === 'rest' ? `${String(bed(o).detail)} in ${keyOf(bed(o).room)}` : String(o[kind]);
const called = (kind: string, v: unknown) => names(kind, keyOf(v)) ?? spaced(keyOf(v)); // a story point has no name
/** Whether `on` names a whole moment: a child, or one half made, may have a part of it alone. */
export function told(on: On) {
  const kind = kindOf(on);
  if (kind === 'rest') return bed(on)?.room !== undefined && bed(on).detail !== undefined;
  const ends = kind === 'story_point' || kind === 'quest';
  return on[kind] !== undefined && (!ends || on.outcome !== undefined);
}
/** `all` without the kinds of moment that `mine`, once it names one, takes the place of: the game may still hold the last. */
export const moment = (mine: On = {}, all: On = {}): On =>
  Object.hasOwn(mine, kindOf(mine))
    ? Object.fromEntries(Object.entries(all).filter(([k]) => k === kindOf(mine) || !KINDS.includes(k as Kind))) // prettier-ignore
    : all;
type Points = Record<
  string,
  { outcomes: Record<string, { choice?: string; dialogue?: DefinitionRef }> } // neither where a cutscene brings it
>;
/** The answer that brings story point `point`, a name only its files have, to `outcome`, in the player's words. */
function saidFor(point: unknown, outcome: unknown) {
  const all = (given?.canon() as unknown as { story_points?: Points } | undefined)?.story_points;
  const [, of] = Object.entries(all ?? {}).find(([ref]) => ref.endsWith(`/${keyOf(point)}`)) ?? [];
  const by = of?.outcomes[keyOf(outcome)];
  // of the game, not the file, which is read only once its page opens: a list and the page then say the same
  const line = by?.dialogue && given?.canon().dialogues?.[refString(by.dialogue)];
  const answers = line?.choices as Record<string, { label?: string }> | undefined;
  const label = answers?.[by!.choice!]?.label;
  const words = label ? said(label) : '~';
  return unwritten(words) ? undefined : WORDS.says(firstWords(words)); // none yet: by the point's own name
}
/** When the scene plays, in words (F9.2). */
export function plays(on: On, kind = kindOf(on)) {
  if (!Object.keys(on).length) return WORDS.unset;
  if (kind === 'start') return WORDS.start;
  if (kind === 'entered') return WORDS.enters(called('room', on.entered));
  if (kind === 'entered_area') return WORDS.entersArea(areaName(keyOf(on.entered_area)));
  if (kind === 'rest') return WORDS.rests(keyOf(bed(on).detail), called('room', bed(on).room));
  if (kind === 'action') return WORDS.action(called('action', on.action));
  if (kind === 'story_point')
    return (
      saidFor(on.story_point, on.outcome) ??
      WORDS.point(called('story_point', on.story_point), spaced(keyOf(on.outcome)))
    );
  return WORDS.quest(called('quest', on.quest), spaced(keyOf(on.outcome)));
}

/** Writes the whole on; an ending typed for the quest it left, and not taken, goes with that. */
const switched = (at: At, path: Step[], next: On, busy?: string) =>
  send(at, ops(path, next), undefined, busy).then(
    (ok) => (ok && discardField(id(at, [...path, 'outcome'])), ok),
  );
/** What `kind`'s `offered` start on, by name: a bed and an area in a row, the rest a long-list field (world.tsx). */
function values(at: At, path: Step[], kind: Kind, offered: On[], on: On, put: Put) {
  if (kind === 'start' || !Object.keys(on).length) return null;
  if (kind === 'rest' || kind === 'entered_area')
    return picks(
      put,
      'value',
      offered.map((o) => named(kind, o)),
      (v: string) => offered.find((o) => named(kind, o) === v),
      named(kind, on),
      kind === 'rest' ? undefined : areaName,
    );
  const now = keyOf(on[kind]);
  const keys = [...new Set([now, ...offered.map((o) => keyOf(o[kind]))])];
  const all = ordered(kind === 'entered' ? 'room' : kind, keys, known.nodes, known.story, known.rooms, known.here()); // prettier-ignore
  return pick(
    `value ${id(at, path)}`,
    WORDS.value[kind]!,
    now,
    { kind: kind === 'entered' ? 'room' : kind, ...all },
    (k, busy) => {
      const next = offered.find((o) => keyOf(o[kind]) === k);
      return next && switched(at, path, next, busy);
    },
  );
}

/** Cutscene `ref`, which has no name, by when it plays; none for one that has a name, or whose moment is not set. */
export function whenPlays(ref: string) {
  const on = (given?.canon() as { scenes?: Record<string, { on?: On }> })?.scenes?.[ref]?.on;
  return known.story?.names?.[ref] || !on || !Object.keys(on).length
    ? undefined
    : WORDS.named(plays(on));
}
/** The kinds it can play on, its kind's values, then a point's outcomes or a quest's typed one: a pick writes the whole on
 * at `path`; `end` is the scene's on_end (a dream's memory is no bed). */
export function triggers(at: At, path: Step[], on: On = {}, end?: unknown) {
  const t = known.story!.triggers;
  const key = sceneOf(at);
  const all = offers(t, key, known.nodes, on, end);
  const set = Object.keys(on).length > 0;
  const kind = kindOf(on);
  const put = (next: On | undefined) => next && switched(at, path, next);
  const offered = KINDS.filter((k) => all[k].length || (set && k === kind));
  return (
    <View key={id(at, path)} style={{ paddingHorizontal: space.md }}>
      {picks(
        put,
        'kind',
        offered,
        (k: Kind) => (set && k === kind ? undefined : all[k][0]),
        set ? kind : '',
        (k) => WORDS.kind[k as Kind],
      )}
      {values(at, path, kind, all[kind], on, put)}
      {set && ending(at, path, on, all.story_point, put)}
    </View>
  );
}
/** The quest a switch of it left with nothing to start (`<q> is now unused`). */
export function unused(at: At, on: On = {}) {
  const gone = leftover(known.story!.triggers, sceneOf(at), on);
  return gone && WORDS.unused(gone);
}
/** When it plays, in words; pressed, what else it can play on (a pattern's, which the plain form draws; scene.tsx). */
export function trigger(at: At, path: Step[], on: On = {}, end?: unknown) {
  const fold = `when ${id(at, path)}`;
  const open = opened.has(fold);
  const gone = unused(at, on);
  return (
    <View key={id(at, path)} style={{ marginTop: space.md }}>
      <Text style={{ ...LABEL, paddingHorizontal: space.md }}>{WORDS.when}</Text>
      <View style={row}>{act(plays(on), () => toggle(fold), open, 'when')}</View>
      {open && triggers(at, path, on, end)}
      {gone && <Text style={{ ...LABEL, paddingHorizontal: space.md }}>{gone}</Text>}
    </View>
  );
}

const sceneOf = (at: At) => at.file.replace(/^.*\//, '').replace(/\.json$/, '');
/** The ending a story point (one of its own) or a quest (typed) is reached with; none for the other kinds. */
function ending(at: At, path: Step[], on: On, points: On[], put: Put) {
  const kind = kindOf(on);
  if (kind !== 'story_point' && kind !== 'quest') return null;
  return [
    <Text key="ending" style={LABEL}>
      {WORDS.outcome}
    </Text>,
    kind === 'quest'
      ? questOutcome(at, path, on)
      : picks(
          put,
          'outcome',
          outcomesOf(points, on),
          (o: string) => ({ story_point: on.story_point, outcome: o }),
          on.outcome,
        ),
  ];
}

/** A quest trigger's outcome, typed; written on blur unless outcomeRefused refuses it. */
function questOutcome(at: At, path: Step[], on: On) {
  const k = id(at, [...path, 'outcome']);
  const box = `${k}${at.spot ?? ''}`;
  const was = String(on.outcome ?? '');
  const write = () => {
    const o = drafts.get(k)?.trim();
    if (conflicts(k, was)) return known.redraw(); // kept, and asked about below
    if (o === undefined || o === was) return (drafts.delete(k), takenBack(box, k)); // untyped or unchanged
    if (outcomeRefused(known.story!.triggers, sceneOf(at), on, o))
      return (tell(WORDS.badOutcome), known.redraw()); // kept
    drafts.delete(k);
    const ran = send(at, ops(path, { quest: on.quest, outcome: o }), undefined, BUSY);
    const s = { key: k, v: o, was };
    void sends(ran, s)!.then((ok) => (ok ? mine(box, was, o, k) : keep(k, o, box, was))); // not written: leaving again writes it
  };
  return [
    <TextInput
      key={`${on.quest} ${still(box, was, k)}`}
      accessibilityLabel={WORDS.outcome}
      defaultValue={drafts.get(k) ?? was}
      style={INPUT}
      onChangeText={(v) => typeIn(box, k, v)}
      {...focusing(box, write)}
    />,
    asks(box, k, was, write),
  ];
}

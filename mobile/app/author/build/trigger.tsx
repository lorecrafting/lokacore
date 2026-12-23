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
import { space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { INPUT } from './form.tsx';
import { BUSY, drafts, id, keep, opened, ops, send, toggle, type At, type Step } from './formwrite.ts'; // prettier-ignore
import { areaName } from './homes.tsx'; // a cycle: read at render time only
import { known } from './known.ts';
import { row, tell } from './roomedit.tsx';
import { ordered } from './refs.ts';
import { names } from './sentencepick.tsx'; // a cycle: read at render time only
import { act } from './sheet.tsx';
import { field as pick } from './world.tsx';

export const WORDS = {
  when: 'Plays when',
  outcome: 'Ending', // a quest's or a story point's
  badOutcome: 'not a key, or another scene starts on it',
  unused: (q: string) => `${q} is now unused`,
  unset: 'nothing yet: pick when',
  start: 'a new game starts',
  enters: (room: string) => `the player enters ${room}`,
  entersArea: (area: string) => `the player enters the area ${area}`,
  rests: (detail: string, room: string) => `the player sleeps at ${detail} in ${room}`,
  point: (p: string, o: string) => `${p} reaches ${o}`,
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
const LABEL = { ...type.label, color: ink('dim') };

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

const keyOf = (v: unknown) => String((v as { key?: unknown })?.key ?? v); // a short key or a ref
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
const called = (kind: string, v: unknown) => names(kind, keyOf(v)) ?? keyOf(v);
/** When the scene plays, in words (F9.2). */
function plays(on: On, kind: Kind) {
  if (!Object.keys(on).length) return WORDS.unset;
  if (kind === 'start') return WORDS.start;
  if (kind === 'entered') return WORDS.enters(called('room', on.entered));
  if (kind === 'entered_area') return WORDS.entersArea(areaName(String(on.entered_area)));
  if (kind === 'rest') return WORDS.rests(String(bed(on).detail), called('room', bed(on).room));
  if (kind === 'action') return WORDS.action(called('action', on.action));
  if (kind === 'story_point')
    return WORDS.point(called('story_point', on.story_point), String(on.outcome));
  return WORDS.quest(called('quest', on.quest), String(on.outcome));
}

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
      return next && send(at, ops(path, next), undefined, busy);
    },
  );
}

/** When it plays, in words; pressed, its kinds with an offer, then its value's, then a point's outcomes or a quest's
 * typed one, then the quest a switch left (`<q> is now unused`). A pick writes the whole on at `path`;
 * `end` is the scene's on_end (a dream's memory is no bed). */
export function trigger(at: At, path: Step[], on: On = {}, end?: unknown) {
  const t = known.story!.triggers;
  const key = sceneOf(at);
  const all = offers(t, key, known.nodes, on, end);
  const set = Object.keys(on).length > 0;
  const kind = kindOf(on);
  const put = (next: On | undefined) => next && send(at, ops(path, next));
  const gone = leftover(t, key, on);
  const fold = `when ${id(at, path)}`;
  const open = opened.has(fold);
  const offered = KINDS.filter((k) => all[k].length || (set && k === kind));
  return (
    <View key={id(at, path)} style={{ paddingHorizontal: space.md, marginTop: space.md }}>
      <Text style={LABEL}>{WORDS.when}</Text>
      <View style={{ ...row, paddingHorizontal: 0 }}>
        {act(plays(on, kind), () => toggle(fold), open, 'when')}
      </View>
      {open &&
        picks(
          put,
          'kind',
          offered,
          (k: Kind) => (set && k === kind ? undefined : all[k][0]),
          set ? kind : '',
          (k) => WORDS.kind[k as Kind],
        )}
      {open && values(at, path, kind, all[kind], on, put)}
      {open && set && ending(at, path, on, all.story_point, put)}
      {gone && <Text style={LABEL}>{WORDS.unused(gone)}</Text>}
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
  const k = `outcome ${id(at, path)} ${on.quest} ${on.outcome}`;
  const write = () => {
    const o = drafts.get(k)?.trim();
    drafts.delete(k);
    if (o === undefined || o === on.outcome) return; // untyped or unchanged
    if (outcomeRefused(known.story!.triggers, sceneOf(at), on, o)) tell(WORDS.badOutcome);
    else
      void send(at, ops(path, { quest: on.quest, outcome: o }), undefined, BUSY).then(
        (ok) => ok || keep(k, o), // not written: leaving again writes it
      );
  };
  return (
    <TextInput
      key={k}
      accessibilityLabel={WORDS.outcome}
      defaultValue={drafts.get(k) ?? String(on.outcome ?? '')}
      style={INPUT}
      onChangeText={(v) => void drafts.set(k, v)}
      onBlur={write}
    />
  );
}

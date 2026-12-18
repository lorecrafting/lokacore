// A modal scene's or a dream's trigger in Build (slice 5.2, scene-structure-rulings §4, loka-hcnlh.153;
// scene_trigger.ts, the panel's ModalScene): its kinds, values and outcomes as picks, each writing the whole new on, a
// quest's typed outcome, and the quest a switch left. Labels are placeholders.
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
import { BUSY, drafts, id, keep, ops, send, type At, type Step } from './formwrite.ts';
import { known } from './room.tsx';
import { row, tell } from './roomedit.tsx';
import { act } from './sheet.tsx';

export const WORDS = {
  on: 'on',
  outcome: 'outcome',
  badOutcome: 'not a key, or another scene starts on it',
  unused: (q: string) => `${q} is now unused`,
  plays: (when: string) => `Plays when: ${when}`,
  start: 'the world starts',
  enters: (room: string) => `the player enters ${room}`,
  entersArea: (area: string) => `the player enters area ${area}`,
  rests: (detail: string, room: string) => `the player rests at ${detail} in ${room}`,
  point: (p: string, o: string) => `${p} reaches ${o}`,
  quest: (q: string, o: string) => `${q} is ${o}`,
  action: (a: string) => `${a} succeeds`,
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

/** A row of trigger picks, `now` lit (first when none offers it, as the panel's Pick); a pick puts
 * `next(v)`. */
const picks = (
  put: (o: On | undefined) => unknown,
  what: string,
  vs: unknown[],
  next: (v: never) => On | undefined,
  now: unknown,
) => (
  <View style={{ ...row, flexWrap: 'wrap' }}>
    {(now === undefined || vs.includes(now) ? vs : [now, ...vs]).map((v) =>
      act(
        String(v),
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
/** Whether the scene's sheet draws Plays when: a modal scene, or a dream (presentation_only on rest). */
export const playsWhen = (doc: Record<string, unknown>) =>
  doc.control === 'modal' || kindOf(doc.on as On) === 'rest';
/** A value pick's word: the on's value, a bed its detail and room. */
const named = (kind: Kind, o: On) =>
  kind === 'rest' ? `${String(bed(o).detail)} in ${keyOf(bed(o).room)}` : String(o[kind]);
/** When the scene plays, in words (F9.2). */
function plays(on: On, kind: Kind) {
  if (kind === 'start') return WORDS.start;
  if (kind === 'entered') return WORDS.enters(keyOf(on.entered));
  if (kind === 'entered_area') return WORDS.entersArea(String(on.entered_area));
  if (kind === 'rest') return WORDS.rests(String(bed(on).detail), keyOf(bed(on).room));
  if (kind === 'action') return WORDS.action(keyOf(on.action));
  if (kind === 'story_point') return WORDS.point(keyOf(on.story_point), String(on.outcome));
  return WORDS.quest(keyOf(on.quest), String(on.outcome));
}

/** The trigger: its kinds with an offer, then its value's, then a point's outcomes or a quest's
 * typed one, then the quest a switch left (`<q> is now unused`). A pick writes the whole on at `path`;
 * `end` is the scene's on_end (a dream's memory is no bed). */
export function trigger(at: At, path: Step[], on: On = {}, end?: unknown) {
  const t = known.story!.triggers;
  const key = at.file.replace(/^.*\//, '').replace(/\.json$/, '');
  const all = offers(t, key, known.nodes, on, end);
  const kind = kindOf(on);
  const put = (next: On | undefined) => next && send(at, ops(path, next));
  const gone = leftover(t, key, on);
  return (
    <View key={id(at, path)} style={{ paddingLeft: space.md }}>
      <Text style={LABEL}>{WORDS.plays(plays(on, kind))}</Text>
      {picks(
        put,
        'kind',
        KINDS.filter((k) => all[k].length || k === kind),
        (k: Kind) => (k === kind ? undefined : all[k][0]),
        kind,
      )}
      {kind !== 'start' &&
        picks(
          put,
          'value',
          [...new Set(all[kind].map((o) => named(kind, o)))],
          (v: string) => all[kind].find((o) => named(kind, o) === v),
          named(kind, on),
        )}
      {kind === 'story_point' &&
        picks(
          put,
          'outcome',
          outcomesOf(all.story_point, on),
          (o: string) => ({ story_point: on.story_point, outcome: o }),
          on.outcome,
        )}
      {kind === 'quest' && questOutcome(at, path, t, key, on)}
      {gone && <Text style={LABEL}>{WORDS.unused(gone)}</Text>}
    </View>
  );
}

/** A quest trigger's outcome, typed; written on blur unless outcomeRefused refuses it. */
function questOutcome(
  at: At,
  path: Step[],
  t: Parameters<typeof leftover>[0], // mutate-skip: a type
  key: string,
  on: On,
) {
  const k = `outcome ${id(at, path)} ${on.quest} ${on.outcome}`;
  const write = () => {
    const o = drafts.get(k)?.trim();
    drafts.delete(k);
    if (o === undefined || o === on.outcome) return; // untyped or unchanged
    if (outcomeRefused(t, key, on, o)) tell(WORDS.badOutcome);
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

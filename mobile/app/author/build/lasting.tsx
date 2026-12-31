// A length of game time in a box of Build's: typed and shown in days, hours, minutes and seconds, by the calendar's own hour and
// day, written in game seconds; beside it what it comes to in real time, where the world's time follows the real clock.
import { Text, TextInput } from 'react-native';
import type { Shape } from '../../../../kernel/ts/play/generic.ts';
import { buildType } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { INPUT } from './form.tsx'; // a cycle: read at render time only
import {
  BUSY,
  drafts,
  focusing,
  id,
  keep,
  sends,
  set,
  still,
  takenBack,
  typeIn,
  wrote,
  type At,
  type Obj,
  type Step,
  mine,
} from './formwrite.ts';
import { known } from './known.ts';
import { newest } from './latest.ts';
import { asks, conflicts } from './theirs.tsx';
import { notTaken } from './numbers.ts';
import { isMoment, seconds, spelled, type Units } from './lengths.ts';
import { about } from './madepage.tsx';
import { calendar, dayOf, hourOf } from './play.tsx';
import { rate } from './questjournal.tsx';
import { headed } from './sentence.tsx';

const WORDS = {
  how: 'Type a time, such as 2 days, 3 hours or 90 minutes.',
  real: (long: string) => `About ${long} of real time.`,
};

const units = (): Units => [
  ['day', dayOf(calendar())],
  ['hour', hourOf(calendar())],
  ['minute', 60],
  ['second', 1],
];
export const timed = (n: number) => spelled(n, units());
/** The box of the length `value` at `path`; undefined for any other field. Written when it is left; what is no length stays in it,
 * and it says how. */
// size: allow 53, one field: its draft, what it says of it, its write and its box read one another
export function lengthAt(at: At, path: Step[], node: Obj | undefined, s: Shape, drawn: unknown) {
  const value = newest(at.file, at.was, path) ?? drawn;
  const { name, lasts } = headed(at, path, s, value);
  if (!lasts || s.as !== 'scalar' || s.type === 'string') return undefined;
  const key = id(at, path);
  const box = `${key}${at.spot ?? ''}`;
  const shown = typeof value === 'number' ? timed(value) : '';
  const draft = drafts.get(key);
  const none = (t?: string) => t === undefined || (value === undefined && !t.trim()); // an optional one may be left empty
  const why = (t?: string) => {
    if (none(t)) return undefined;
    const n = seconds(t!, units());
    return Number.isNaN(n) ? WORDS.how : notTaken(node, at.defs, n, timed);
  };
  const write = (): unknown => {
    const t = drafts.get(key);
    const n = none(t) ? value : seconds(t!, units());
    if (why(t) || conflicts(key, shown)) return known.redraw();
    drafts.delete(key);
    if (n === value) return (takenBack(box, key), t === undefined || known.redraw()); // what it said of the last try goes
    const now = spelled(n as number, units());
    void sends(set(at, path, n, BUSY), { key, v: now, was: shown })?.then((ok) =>
      ok ? (mine(box, shown, now, key), wrote(key)) : keep(key, t!, box, shown),
    );
  };
  const by = rate();
  // The wait after dying takes no real time: the clock moves on at once.
  const passes = !isMoment(name) && path.at(-1) !== 'wake_after';
  const real = by && by !== 1 && typeof value === 'number' && value > 0 && passes;
  const bad = why(draft);
  return [
    <TextInput
      key={`${key} ${still(box, shown, key)}`}
      accessibilityLabel={name}
      defaultValue={draft ?? shown}
      style={INPUT}
      selectTextOnFocus={draft === undefined}
      onChangeText={(t) => typeIn(box, key, t)}
      {...focusing(box, write)}
    />,
    (bad || real) && (
      <Text
        key={`${key} real`}
        aria-live="polite"
        style={{ ...buildType.note, color: ink(bad ? 'danger' : 'dim') }}
      >
        {bad ?? WORDS.real(about(Math.max(1, Math.round((value as number) / by!))))}
      </Text>
    ),
    !bad && asks(box, key, shown, write),
  ];
}

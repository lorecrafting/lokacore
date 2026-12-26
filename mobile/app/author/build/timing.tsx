// The last edit's timing, at the foot of the playtest's page (play.tsx); it left the strip (audit F2.1).
import { Text } from 'react-native';
import {
  BUDGET,
  loadOf,
  total,
  within,
  type Loaded,
  type Timings,
} from '../../../../kernel/ts/play/timings.ts';
import { buildType } from '../../book/tokens.ts';
import { ink } from './build.ts';

const SLOW = 2000; // under it, nothing to say
const LATE = 60_000; // no reload takes so long: the Book was opened later
/** The last edit, when it was slow: dim, as nothing in it is the author's to mend. */
export function timing(t: Timings | undefined, loaded?: Loaded) {
  if (!t) return null;
  const load = loadOf(t, loaded);
  if (load > LATE) return null;
  const ok = within(t, load);
  if (total(t, load) < SLOW) return null;
  return (
    <Text
      key="timing"
      accessibilityLabel={`Last edit timing, ${ok ? 'within' : 'over'} ${BUDGET[t.kind]} ms`}
      style={{ ...buildType.hint, color: ink('dim') }}
    >
      {`Your last change took ${(total(t, load) / 1000).toFixed(1)} s to show.`}
    </Text>
  );
}

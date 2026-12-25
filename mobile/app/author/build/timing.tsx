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
import { type } from '../../book/tokens.ts';
import { ink } from './build.ts';

const LATE = 60_000; // no reload takes so long: the Book was opened later
/** The last edit: dim ink within its budget (no `ok` token), `warning` over. */
export function timing(t: Timings | undefined, loaded?: Loaded) {
  if (!t) return null;
  const load = loadOf(t, loaded);
  if (load > LATE) return null;
  const ok = within(t, load);
  return (
    <Text
      key="timing"
      accessibilityLabel={`Last edit timing, ${ok ? 'within' : 'over'} ${BUDGET[t.kind]} ms`}
      style={{ ...type.small, color: ink(ok ? 'dim' : 'warning') }}
    >
      {`Your last change took ${(total(t, load) / 1000).toFixed(1)} s to show.`}
    </Text>
  );
}

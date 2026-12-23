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

/** The last edit: dim ink within its budget (no `ok` token), `warning` over. */
export function timing(t: Timings | undefined, loaded?: Loaded) {
  if (!t) return null;
  const load = loadOf(t, loaded);
  const ok = within(t, load);
  const parts = [t.compile, t.publish, ...(load ? [load] : [])].join(' + ');
  return (
    <Text
      key="timing"
      accessibilityLabel={`Last edit timing, ${ok ? 'within' : 'over'} ${BUDGET[t.kind]} ms`}
      style={{ ...type.small, color: ink(ok ? 'dim' : 'warning') }}
    >
      {`${t.kind} ${parts} = ${total(t, load)} ms`}
    </Text>
  );
}

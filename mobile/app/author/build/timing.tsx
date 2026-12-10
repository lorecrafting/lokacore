// The Tools tab's small lines (docs/system/book-ui.md#author-mode-dev-only, Tools): each reader's
// one-line purpose, and the last edit's timing, which Play shows (it left the strip, audit F2.1).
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

/** What each Tools reader is for, by its tab's word (tools.tsx shelf). Builder words, agent-written. */
export const PURPOSE: Record<string, string> = {
  Play: 'Change this play: checkpoints, time, room, facts and level.',
  State: 'What the game holds now: room, people, pools, quests and facts.',
  Why: 'Why each action or conversation here is offered or not.',
  Step: 'What the last step changed, and every rule that looked.',
  Numbers: 'Balance reports for pools, levels and fights.',
  Worlds: 'Switch to another world, or make a new one.',
};

/** The last edit, as the panel's Timing (centre.tsx): dim ink within its budget (no `ok` token), `warning` over. */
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

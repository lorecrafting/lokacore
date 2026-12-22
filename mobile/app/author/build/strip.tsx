// The Build strip's look (docs/system/book-ui.md#author-mode): its row, its warnings, the Build switch
// and the keep-my-place notice; Build.tsx holds the state they draw.
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { opacity, size, space, type } from '../../book/tokens.ts';
import { ink, playsLastGood, refusal, said } from './build.ts';
import { nameOf } from './refs.ts';
import { known } from './room.tsx';
import type { Message } from '../live.ts';
import { dropLine, WORDS as LEFT } from './linedraft.ts';
import { act, CONTROL } from './sheet.tsx';
import { strip } from './source.ts';
import type { Place } from './Build.tsx';

const WORDS = {
  build: 'Build',
  on: '✎ Build',
  drop: 'Drop the rest',
  back: 'Back to checkpoint',
  room: 'Start in this room',
  lastGood: 'Playing the last good build',
  building: 'Building…',
};
export const STRIP = {
  minHeight: size.touch,
  flexDirection: 'row',
  alignItems: 'center',
  gap: space.md,
  flexWrap: 'wrap',
  // public/index.html's viewport-fit=cover draws under the notch; RN-web passes env() through
  paddingLeft: `max(${space.md}px, env(safe-area-inset-left))` as never,
  paddingRight: `max(${space.md}px, env(safe-area-inset-right))` as never,
  borderBottomWidth: size.rule,
} as const;
export const TOP = { paddingTop: 'env(safe-area-inset-top)' as never }; // the top strip only, not the Notice under it
export const warn = (text: ReactNode) => (
  <Text aria-live="polite" style={{ ...type.small, color: ink('warning') }}>
    {text}
  </Text>
);
/** A Book line left with what was typed in it unsaved, and Discard for those words. */
export const leftLine = (id?: string) =>
  id ? (
    <>
      {warn(LEFT.unsaved(id))}
      {act(LEFT.discard, () => (dropLine(id), strip.redraw()))}
    </>
  ) : null;
/** Beside Checks while a refusal stands (audit F2.2): play has not taken the refused change. */
export const lastGood = (m: Pick<Message, 'diagnostics' | 'kept'>) =>
  playsLastGood(m) && warn(WORDS.lastGood);
/** A gesture's compile not yet answered (audit F3.5): `Building…`, and the old page dimmed under it. */
export const building = (on: boolean) => (on ? WORDS.building : '');
export const page = (on: boolean) => [PAGE, on && DIM];
const PAGE = { flex: 1 }; // mutate-skip: layout
const DIM = { opacity: opacity.disabled };
const ref = (r: string) => nameOf(r, known.story, known.rooms);
export const talks = (key: string) =>
  known.nodes.some((n) => n.kind === 'dialogue' && n.ref.endsWith(`:dialogue/${key}`));
/** The keep-my-place notice, while the recorded path's replay stands refused. */
export function Notice({ placed, room }: { placed?: Place; room?: string }) {
  const at = placed?.place();
  if (at?.refused === undefined) return null;
  return (
    <View style={{ ...STRIP, backgroundColor: ink('bg'), borderColor: ink('line') }}>
      {warn(refusal(at.steps, at.refused, (step) => said(step, ref, talks)))}
      {act(WORDS.drop, placed!.drop)}
      {at.checkpoint ? act(WORDS.back, placed!.back) : null}
      {room ? act(WORDS.room, () => placed!.startIn(room)) : null}
    </View>
  );
}
/** The Build switch: on, it reads as on, in action ink. */
export const buildSwitch = (on: boolean, flip: () => void) => (
  <Pressable
    accessibilityRole="switch"
    aria-checked={on} // react-native-web drops accessibilityState.checked
    accessibilityLabel={WORDS.build}
    onPress={flip}
    style={CONTROL}
  >
    <Text style={{ ...type.control, color: ink(on ? 'action' : 'fg') }}>
      {on ? WORDS.on : WORDS.build}
    </Text>
  </Pressable>
);

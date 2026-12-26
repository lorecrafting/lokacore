// The Build strip's look (docs/system/book-ui.md#author-mode): its row, its warnings, the Build switch
// and the keep-my-place notice; Build.tsx holds the state they draw.
import { cloneElement, createElement, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { opacity, size, space, type } from '../../book/tokens.ts';
import { ink, playsLastGood, refusal, said } from './build.ts';
import { nameOf } from './refs.ts';
import { known } from './known.ts';
import type { Message } from '../live.ts';
import { COLUMN } from './pane.tsx';
import { act, CONTROL, tabbed } from './sheet.tsx';
import type { Place } from './Build.tsx';

const WORDS = {
  build: 'Build',
  on: '✎',
  drop: 'Discard the rest',
  back: 'Back to checkpoint',
  room: 'Start in this room',
  lastGood: 'Playing the last good build',
  building: 'Building…',
};
const STRIP = {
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
/** The top strip only, not the Notice under it: one row. */
export const BAR = {
  ...STRIP,
  backgroundColor: ink('bg'),
  borderColor: ink('line'),
  flexWrap: 'nowrap',
  gap: space.sm,
  // the page's margins, so its words, the pane's and the strip's stand on the same lines
  paddingLeft: `max(${space.page}px, env(safe-area-inset-left))` as never,
  paddingTop: 'env(safe-area-inset-top)' as never,
} as const;
export const WIDEBAR = { ...BAR, paddingRight: space.page };
const NEWS = {
  minHeight: type.small.lineHeight + space.xs,
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'flex-end',
  columnGap: space.md,
  paddingHorizontal: space.page, // the page's margin, under the strip's
  backgroundColor: ink('bg'),
} as const;
/** What comes and goes, in a place that is always there, so news neither moves the page (a page that moves loses the
 * press on it, loka-4ndk5) nor covers what can be pressed: in the strip over the page when wide, else a line under it. */
export const news = (style: object | undefined, ...items: ReactNode[]) =>
  createElement(
    View,
    { key: 'news', testID: 'loka-news', style: { ...NEWS, ...style } },
    ...items.map((i) => i || null), // an empty text is no child of a View, which logs it at every draw
  );
export const BESIDE = { flex: 1, paddingHorizontal: 0 }; // mutate-skip: layout
export const ABOVE = { backgroundColor: ink('card') }; // over a phone's panel, its own paper
/** The strip's left end; the tabs stand at its right when `wide`. */
export const over = (wide: boolean, ...items: ReactNode[]) =>
  createElement(View, { key: 'over', style: { ...HALF, ...(wide && { flex: 1 }) } }, ...items);
const HALF = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: space.md,
  paddingRight: space.page,
} as const; // mutate-skip: layout
/** Undo's own place, kept while there is nothing to undo; ink, as it can be pressed now.
 * After a refused Undo, Open source stands there. */
export const undoing = (label: string | undefined, press: () => void, short = label) => (
  <View key="undo" style={{ marginLeft: 'auto', flexShrink: 1, minWidth: size.touch }}>
    {label &&
      cloneElement(act(short!, press, undefined, 'undo', undefined, undefined, 'undo'), {
        accessibilityLabel: label, // a phone has room for no more than `short`
      } as object)}
  </View>
);
export const warn = (text: ReactNode) => (
  <Text aria-live="polite" style={{ ...type.small, color: ink('warning') }}>
    {text}
  </Text>
);
/** Beside Checks while a refusal stands (audit F2.2): play has not taken the refused change. */
export const lastGood = (m: Pick<Message, 'diagnostics' | 'kept'>) =>
  playsLastGood(m) && warn(WORDS.lastGood);
/** A gesture's compile not yet answered (audit F3.5): `Building…`, and the old page dimmed under it. */
export const busy = (on: boolean) => (on ? WORDS.building : '');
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

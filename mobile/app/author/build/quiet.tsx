// The parts Build's pages are made of (loka-mgcff). They are its design language: a page is built from these alone, so
// there is no other place that says how one looks. Your words are the Book's own type (type.body). Seen all together in
// stories/QuietParts.stories.tsx. None writes: what a page hands them does.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { radius, size, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { pen } from './room.tsx';
import { act } from './sheet.tsx';

const WORDS = { add: '＋ Add to it', rest: 'Everything else' };

/** A line that can be changed, its pencil in the margin: always there, dim until its line is open. No `run`, no pencil: it
 * is only read here. */
export const line = (
  label: string,
  open: boolean,
  run: (() => void) | undefined,
  children: ReactNode,
) => (
  <View key={label} style={LINE}>
    <View style={MARGIN}>{run && pen(label, run, undefined, open, open)}</View>
    <View style={REST}>{children}</View>
  </View>
);
/** What the player reads, as they read it. */
export const words = (said: ReactNode) => (
  <Text key="words" style={{ ...type.body, color: ink('fg') }}>
    {said}
  </Text>
);
/** A word in a sentence that is pressed: a thing's name, dotted, which opens it; or a value, ruled, which opens its picker. */
const pressed = (text: string, key: string, run: () => void, style: object, expanded?: boolean) => (
  <Text
    key={key}
    accessibilityRole="button"
    accessibilityLabel={text}
    aria-expanded={expanded} // the web draws no accessibilityState (act.tsx)
    accessibilityState={expanded === undefined ? undefined : { expanded }}
    onPress={run}
    {...({
      onKeyDown: (e: KeyboardEvent) =>
        (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), run()),
    } as object)}
    style={style}
  >
    {text}
  </Text>
);
export const name = (text: string, run: () => void, key = text) =>
  pressed(text, `name ${key}`, run, { ...type.named, color: ink('fg') });
export type Value = { text: string; key: string; open: boolean; press: () => void };
/** What a thing is or does, in Build's dim voice. `values` in it are ruled while it is being edited, and plain before. */
export const sentence = (said: (string | Value)[], editing: boolean) => (
  <Text key="said" style={DIM}>
    {said.map((p, i) =>
      typeof p === 'string'
        ? p
        : editing
          ? pressed(p.text, `${i} ${p.key}`, p.press, p.open ? OPEN : RULED, p.open)
          : p.text,
    )}
  </Text>
);
/** The one tray under a sentence: what the pressed value may be. */
export const picker = (children: ReactNode) => (
  <View key="picker" style={TRAY}>
    {children}
  </View>
);
export type Stop = { key: string; head: string; children: ReactNode };
/** Things that happen in order, one under another. */
export const path = (stops: Stop[]) => (
  <View key="path" style={PATH}>
    {stops.map((s) => (
      <View key={s.key}>
        <Text style={HEAD}>{s.head}</Text>
        {s.children}
      </View>
    ))}
  </View>
);
type Fold = { open: boolean; turn: () => void; body: () => ReactNode };
/** The end of every page, shut: what can be added, and all that is rare. */
export const foot = (add: Fold | undefined, rest: Fold) => (
  <View key="foot" style={FOOT}>
    <View style={ROW}>
      {add && act(WORDS.add, add.turn, add.open, 'add')}
      {act(WORDS.rest, rest.turn, rest.open, 'rest')}
    </View>
    {add?.open && add.body()}
    {rest.open && rest.body()}
  </View>
);

// mutate-skip: layout and looks, all of it below
const LINE = { flexDirection: 'row', marginBottom: space.xl } as const;
// a line of words tall, so the pencil stands level with the first one however tall its touch box is
const MARGIN = {
  ...{ width: size.touch, marginLeft: -space.md, height: type.body.lineHeight },
  justifyContent: 'center',
} as const;
const REST = { flex: 1, minWidth: 0 } as const;
const DIM = { ...type.body, fontSize: type.log.fontSize, color: ink('dim') } as const;
const RULED = {
  color: ink('fg'),
  textDecorationLine: type.named.textDecorationLine,
  textDecorationColor: ink('action'),
  textUnderlineOffset: space.xs,
} as object;
const OPEN = { ...RULED, color: ink('action') } as object;
const TRAY = {
  backgroundColor: ink('bg'),
  borderRadius: radius.card,
  marginTop: space.md,
  paddingVertical: space.sm,
} as const;
const PATH = {
  borderLeftWidth: size.rule,
  borderColor: ink('line'),
  paddingLeft: space.page,
  rowGap: space.page,
} as const;
const HEAD = { ...type.control, color: ink('dim') } as const;
const FOOT = {
  marginLeft: size.touch - space.md, // under the words, clear of the margin
  borderTopWidth: size.rule,
  borderColor: ink('line'),
  paddingTop: space.sm,
} as const;
const ROW = { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.page } as const;

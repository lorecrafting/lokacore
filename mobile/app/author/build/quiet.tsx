// The parts Build's pages are made of (loka-mgcff), its design language: a page is built from these alone. Your words are
// the Book's own type (type.body). All are seen in stories/QuietParts.stories.tsx. None writes: what a page hands them does.
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { buildType, radius, size, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { BESIDE } from './fieldstyle.ts';
import { enterTray } from './focus.ts';
import { pen } from './room.tsx';
import { act } from './act.tsx';
import { begun, once } from './begun.ts';
import { known } from './known.ts';

const WORDS = { add: '＋ Add to it', rest: 'Everything else' };

/** A line that can be changed, its pencil in the margin: always there, dim until its line is open. No `run`, no pencil: it
 * is only read here. */
export const line = (
  label: string,
  open: boolean,
  run: (() => void) | undefined,
  children: ReactNode,
) => (
  <View key={label} testID="loka-line" style={LINE}>
    <View style={MARGIN}>{run && pen(label, run, undefined, open, open)}</View>
    {children}
  </View>
);
/** A line that is all one press: what it says in short, and under it, open, what it holds. */
export const fold = (said: string, open: boolean, run: () => void, body: () => ReactNode) => (
  <View key="fold">
    <View style={LINE}>
      {pressed(said, 'said', run, TALL, open)}
      <View style={MARGIN} pointerEvents="none">
        <Text
          aria-hidden
          style={{
            ...BESIDE,
            position: 'static',
            paddingLeft: space.xs,
            color: ink(open ? 'action' : 'dim'),
          }}
        >
          ✎
        </Text>
      </View>
    </View>
    {open && body()}
  </View>
);
/** What stands under a line's words and shares their pencil. */
export const under = (children: ReactNode) => (
  <View key="under" style={{ marginTop: space.sm }}>
    {children}
  </View>
);
/** A page's title that is itself a line to change, as a rule's is when it happens. */
export const title = (text: string) => (
  <Text key="title" style={TITLE}>
    {text}
  </Text>
);
/** What the player reads, as they read it. */
export const words = (said: ReactNode) => (
  <Text key="words" style={{ ...type.body, color: ink('fg') }}>
    {said}
  </Text>
);
/** A word in a sentence that is pressed: a thing's name, dotted, which opens it; or a value, ruled, which opens its picker. */
const pressed = (
  text: ReactNode,
  key: string,
  run: () => void,
  style: object,
  expanded?: boolean,
  role: 'button' | 'link' = 'button', // a button is drawn as a box, which no line breaks within
  label = text as string,
) => (
  <Text
    key={key}
    accessibilityRole={role}
    accessibilityLabel={label}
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
const led = (text: string, key: string, run: () => void, style: object, turns?: Value['turns']) =>
  pressed(text, key, run, style, turns?.open, 'link', turns?.label);
/** A value alone in a line of its own words (sentence.tsx), ruled as one of `sentence`'s being edited. */
export const value = (text: string, key: string, run: () => void, open?: boolean, label = text) =>
  pressed(text, key, run, open ? OPEN : RULED, open, 'button', label);
export const name = (text: string, run: () => void, key = text, alone = {}) =>
  led(text, `name ${key}`, run, { ...type.named, color: ink('fg'), ...alone });
known.name = name; // refused.tsx cannot import it (a cycle at load)
/** What the player may say or do, as a press: it plays what follows. */
export const ask = (text: string, key: string, run: () => void, open: boolean) =>
  pressed(text, `ask ${key}`, run, ASK, open);
/** What follows it, set in. */
export const reply = (children: ReactNode) => (
  <View key="reply" style={REPLY}>
    {children}
  </View>
);
/** `leads`: its press opens its own page where the sentence is only read; `turns`: more of the sentence, `label` to a screen reader. */
export type Value = {
  text: string;
  key: string;
  open: boolean;
  press: () => void;
  leads?: () => void;
  turns?: { label: string; open: boolean };
};
const STOP = /^[.,%”]+/; // stands on the line of the value before it
const START = /“$/; // of the value after it
/** What a thing is or does, in Build's dim voice. Its values are ruled while it is edited, each over its picker; before, a
 * thing it names is a dotted name, as on the player's page, and leads to its own, and any other is plain. */
export const sentence = (pieces: (string | Value)[], editing: boolean) => (
  <Text key="said" style={DIM}>
    {begun(editing ? pieces : once(pieces)).map((p, i, said) => {
      const live = (x?: string | Value) => typeof x === 'object' && (editing || !!x.leads);
      const [before, after] = [said[i - 1], said[i + 1]];
      if (typeof p === 'string') {
        const own = live(before) ? p.replace(STOP, '') : p;
        return live(after) ? own.replace(START, '') : own;
      }
      if (!live(p)) return p.text;
      const start = typeof before === 'string' && START.exec(before)?.[0];
      const stop = typeof after === 'string' && STOP.exec(after)?.[0];
      const value = editing
        ? pressed([start, <Text key="v" style={p.open ? OPEN : RULED}>{p.text}</Text>, stop], `${i} ${p.key}`, p.press, BOX, p.open, 'button', p.text) // prettier-ignore
        : led(p.text, `${i} ${p.key}`, p.leads!, LED, p.turns);
      if (editing || (!start && !stop)) return value; // a value being edited is a box: they stand in it
      return (
        <Text key={i} style={JOINED}>
          {start}
          {value}
          {stop}
        </Text>
      );
    })}
  </Text>
);
/** The one tray under a sentence: what the pressed value may be. */
export const picker = (children: ReactNode) => (
  <View key="picker" ref={enterTray} style={TRAY}>
    {children}
  </View>
);
export type Stop = { key: string; head: string; children: ReactNode };
/** Things that happen in order, one under another. */
export const path = (stops: Stop[]) => (
  <View key="path" style={PATH}>
    {stops.map((s) => (
      <View key={s.key}>
        <View style={STOP_AT} />
        <Text style={[HEAD, !s.children && LONE]}>{s.head}</Text>
        <View style={OUT}>{s.children}</View>
      </View>
    ))}
  </View>
);
/** A dot for each of `n` pages, the one shown full; a press turns to it. */
export const dots = (
  n: number,
  at: number,
  name: (n: number) => string,
  go: (i: number) => void,
) => (
  <View key="dots" style={DOTS}>
    {Array.from({ length: n }, (_, i) => (
      <Pressable
        key={i}
        accessibilityRole="button"
        accessibilityLabel={name(i + 1)}
        aria-current={i === at}
        onPress={() => go(i)}
        style={DOT}
      >
        <View style={[MARK, i === at && FULL]} />
      </Pressable>
    ))}
  </View>
);
type Fold = { open: boolean; turn: () => void; body: () => ReactNode };
/** Opens `one`, and shuts the other. */
const turning = (one: Fold, other?: Fold) => () => {
  if (!one.open && other?.open) other.turn();
  one.turn();
};
const dim = (label: string, run: () => void, open: boolean, key: string) =>
  act(label, run, open, key, undefined, undefined, 'rare');
/** The end of every page, shut: what can be added, and all that is rare; one of them open at a time. */
export const foot = (add: Fold | undefined, rest: Fold, first?: ReactNode) => (
  <View key="foot" style={FOOT}>
    <View style={ROW}>
      {first}
      {add && dim(WORDS.add, turning(add, rest), add.open, 'add')}
      {dim(WORDS.rest, turning(rest, add), rest.open, 'rest')}
    </View>
    {add?.open && picker(add.body())}
    <View style={OUT}>{rest.open && rest.body()}</View>
  </View>
);

// mutate-skip: layout and looks, all of it below
/** How far left of a line its pencil stands: what sets lines in sets it, so all of a page's stand in one column. */
const IN = '--loka-pencil';
const setIn = (by: number) => ({ [IN]: `${space.md - space.page - by}px` }) as object;
const LINE = { marginBottom: space.lg, paddingHorizontal: space.md } as const;
// a line of words tall, so the pencil is level with the first; it stands in the page's margin, over which its box reaches
const MARGIN = {
  position: 'absolute',
  left: `var(${IN}, ${space.md - space.page}px)` as never,
  zIndex: 1,
  height: type.body.lineHeight,
  justifyContent: 'center',
} as const;
const TITLE = { ...buildType.title, color: ink('fg'), textAlign: 'center' } as const;
const DIM = { ...type.body, color: ink('dim') } as const;
// a touch target tall, its words where a line's stand
const AIR = (size.touch - type.body.lineHeight) / 2;
const TALL = { ...DIM, paddingVertical: AIR, marginVertical: -AIR } as const;
const BOX = { position: 'relative', zIndex: 2 } as object; // over the pencil's touch box, which reaches past the start of its line
const RULED = {
  ...BOX,
  whiteSpace: 'normal', // within JOINED
  color: ink('fg'),
  textDecorationLine: type.named.textDecorationLine,
  textDecorationColor: ink('action'),
  textUnderlineOffset: space.xs,
} as object;
const LED = { ...RULED, ...type.named, textDecorationColor: ink('fg') } as object; // as the Book's own names
const JOINED = { whiteSpace: 'nowrap' } as object; // web: a value is a box, which a line may break after
const OPEN = { ...RULED, color: ink('action') } as object;
const TRAY = {
  backgroundColor: ink('card'),
  borderRadius: radius.card,
  marginTop: space.md,
  paddingVertical: space.sm,
} as const;
const ASK = {
  ...type.body,
  color: ink('action'),
  paddingVertical: AIR,
  marginVertical: -AIR,
} as const;
const REPLY = { paddingLeft: space.page, ...setIn(space.page) } as const;
const PATH = {
  borderLeftWidth: size.rule,
  borderColor: ink('line'),
  paddingLeft: space.page,
  ...setIn(space.page + size.rule),
  rowGap: space.md, // its lines have their own under them
  marginBottom: space.lg,
} as const;
const DOTS = { flexDirection: 'row', flexWrap: 'wrap', marginLeft: -space.md } as const;
const DOT = {
  minWidth: size.touch / 2,
  minHeight: size.touch,
  alignItems: 'center',
  justifyContent: 'center',
} as const;
const MARK = {
  width: space.sm,
  height: space.sm,
  borderRadius: space.sm,
  borderWidth: size.rule,
  borderColor: ink('dim'),
} as const;
const FULL = { backgroundColor: ink('action'), borderColor: ink('action') } as const;
/** The dot on the path's rule at a stop. */
const STOP_AT = {
  ...MARK,
  position: 'absolute',
  left: -space.page - (space.sm + size.rule) / 2,
  top: (buildType.heading.lineHeight - space.sm) / 2,
  backgroundColor: ink('bg'),
} as const;
const HEAD = { ...buildType.heading, color: ink('dim') } as const;
const LONE = { marginBottom: space.lg } as const; // over what follows it
const FOOT = {
  marginHorizontal: space.md,
  borderTopWidth: size.rule,
  borderColor: ink('line'),
  paddingTop: space.sm,
} as const;
const OUT = { marginHorizontal: -space.md } as const; // what stands there has rows with their own padding
const ROW = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  columnGap: space.lg,
} as const;

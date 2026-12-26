// Everything in Build an author presses: one act in its weights, and the greyed one that says why not
// (docs/BOOK-UI-COMPONENTS.md, author-mode marks).
import { Pressable, Text } from 'react-native';
import { buildType, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { hint, note } from './note.tsx';
import { CONTROL } from './pane.tsx';

/** An act's weight: plain, in ink with a faint rule; `main`, one to a screen; `rare`, seldom pressed or taking
 * away; `tab`, the strip's and a tab row's. Red is the main act's and, on the page, the player's own links'. */
const FACE = {
  plain: { ...buildType.note, color: ink('fg'), textDecorationColor: ink('line') },
  main: { ...buildType.strip, color: ink('action'), textDecorationColor: ink('action') },
  rare: { ...buildType.note, color: ink('dim'), textDecorationColor: 'transparent' },
  tab: { ...buildType.strip, color: ink('dim'), textDecorationColor: 'transparent' },
  alarm: { ...buildType.strip, color: ink('warning'), textDecorationColor: 'transparent' }, // a tab with words not saved
  undo: { ...buildType.strip, color: ink('fg'), textDecorationColor: 'transparent' }, // the strip's one act
} as const;
type Weight = keyof typeof FACE;
const LINE = { ...CONTROL, maxWidth: '100%' } as const; // a long label wraps in its row, not past the edge. mutate-skip: layout
const TAB = { ...CONTROL, alignItems: 'center' } as const; // even gaps in a row of short names
const RULE = {
  textDecorationLine: type.named.textDecorationLine,
  textUnderlineOffset: space.xs,
} as object;
// the current pick or open tab: ink over a rule of ink; its row's others dim, with none
const chosen = (on: boolean) => ({
  color: ink(on ? 'fg' : 'dim'),
  textDecorationColor: on ? ink('fg') : 'transparent',
});
/** The label of the act whose press is running: `run` names the Undo chip by it (roomedit.tsx). */
export let pressing = '';
// a long name (a file path) breaks where it would overflow the sheet, never past its edge (loka-hcnlh.68)
const WRAP = { wordBreak: 'break-word' } as object;
export const face = (weight: Weight, on?: boolean) => ({
  ...FACE[weight],
  ...RULE,
  ...WRAP,
  ...(on !== undefined && chosen(on)),
  ...(weight === 'alarm' && { color: FACE.alarm.color }), // open or shut
});
/** The state a button says, or none. */
const state = (expanded?: boolean, selected?: boolean) =>
  expanded === undefined && selected === undefined
    ? undefined
    : { ...(expanded !== undefined && { expanded }), ...(selected !== undefined && { selected }) };
export const act = (
  label: string,
  run: () => void,
  expanded?: boolean,
  key = label,
  selected?: boolean,
  about?: string, // a field's schema description, beneath its name (form.tsx `about`)
  weight: Weight = 'plain',
) => {
  const tab = weight === 'tab' || weight === 'alarm';
  const on = tab ? !!(selected ?? expanded) : selected;
  const name = (
    <Text key="n" numberOfLines={tab || weight === 'undo' ? 1 : undefined} style={face(weight, on)}>
      {label}
    </Text>
  );
  // one child without a description: tests and callers read `children.props` of a plain button
  return (
    <Pressable
      key={key}
      accessibilityRole="button"
      {...hint(label, about)}
      aria-expanded={expanded} // the web draws no accessibilityState (loka-hcnlh.59)
      accessibilityState={state(expanded, selected)}
      onPress={() => void ((pressing = label), run(), (pressing = ''))} // a write started later is unnamed
      style={tab ? TAB : LINE}
    >
      {about ? [name, note(about)] : name}
    </Pressable>
  );
};
type Run = () => void;
export const main = (label: string, run: Run, key = label) =>
  act(label, run, undefined, key, undefined, undefined, 'main');
export const rare = (label: string, run: Run, key = label) =>
  act(label, run, undefined, key, undefined, undefined, 'rare');
/** A tab: `selected` in a row of tabs, `expanded` for one that opens and closes a sheet. */
export const tabbed = (
  label: string,
  run: Run,
  expanded?: boolean,
  selected?: boolean,
  key = label,
) => act(label, run, expanded, key, selected, undefined, 'tab');

/** A control that cannot act yet, dim with why ('' where it is said beside it); pressable only given `run` (a greyed Mechanics row of Add… turns one on). */
export const greyed = (
  label: string,
  why: string,
  key: string,
  run?: () => void,
  about?: string, // as `act`'s, beneath the reason
) => (
  <Pressable
    key={key}
    accessibilityRole="button"
    {...hint(`${label}, ${why}`, about)}
    accessibilityState={{ disabled: !run }}
    disabled={!run}
    onPress={run}
    style={CONTROL}
  >
    <Text style={{ ...buildType.note, color: ink('dim') }}>{label}</Text>
    {why ? <Text style={{ ...buildType.hint, color: ink(run ? 'fg' : 'dim') }}>{why}</Text> : null}
    {note(about)}
  </Pressable>
);
/** `act`, dim while `why` says it cannot act; `beside`: said by the control next to it. */
export const unless = (
  why: string | undefined,
  label: string,
  run: Run,
  key: string,
  beside = false,
) => (why === undefined ? act(label, run, undefined, key) : greyed(label, beside ? '' : why, key));

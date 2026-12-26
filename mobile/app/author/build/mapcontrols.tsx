// The Build map's controls (map.tsx): its glyphs, and (slice 6.5b)
// its keys on the ground while it has the focus: an arrow selects the nearest room that way, Enter selects, Shift-Enter goes there,
// PageUp and PageDown step levels, `+` `-` zoom by M.step and `0` fits. map.tsx hands in its acts.
import { Pressable, Text, View } from 'react-native';
import * as map from '../../../../kernel/ts/play/map.ts';
import { M, type MapRoom } from '../../../../kernel/ts/play/map.ts';
import { buildType, size } from '../../book/tokens.ts';
import { ink, ROW } from './build.ts';
import { unwritten } from '../prose_rules.ts';
import { CONTROL } from './sheet.tsx';

/** A room in a box, the bar or a button (loka-hcnlh.131): its title, or its key as words marked unwritten (never `~`). */
export const titled = (r: MapRoom) =>
  r.title && !unwritten(r.title) ? r.title : `${r.key.replaceAll('_', ' ')} · unwritten`;

/** A room's box: see-through, as an exit may pass behind it, but for its name. */
export function boxed(name: string, zoom: number, is: { here: boolean; selected: boolean }) {
  const label = map.label(name, zoom);
  const paper = ink(is.selected ? 'action' : 'card');
  return (
    <View
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        width: M.w * zoom,
        height: M.h * zoom,
        ...(is.selected && { backgroundColor: paper }),
        borderWidth: is.here ? size.speechBar : size.rule, // the ring is Map's
        borderColor: ink(is.here ? (is.selected ? 'fg' : 'action') : 'dim'),
      }}
    >
      {label && (
        <Text
          numberOfLines={label.lines}
          style={{
            ...buildType.hint,
            lineHeight: M.line,
            color: ink(is.selected ? 'bg' : 'fg'),
            backgroundColor: paper,
            textAlign: 'center',
          }}
        >
          {label.text}
        </Text>
      )}
    </View>
  );
}

/** The name of the control held, hovered or focused, shown beside the controls (F3.3). */
let tip = '';
let held = false; // the name a hold set, which letting go clears; a click leaves a hover's or focus's
const show = (name: string, redraw: () => void) => void (name !== tip && ((tip = name), redraw()));
const TIP = { ...buildType.hint, color: ink('dim'), flex: 1, textAlign: 'right' } as const; // mutate-skip: layout, the name fills the row's left
export const named = () => (
  <Text numberOfLines={1} style={TIP}>
    {tip}
  </Text>
);
/** A control glyph; without `run` it is disabled, in `dim`. A hold, hover or focus sets `tip`, letting
 * go clears it, and `redraw` shows the change. */
export const glyph = (
  g: { glyph: string; name: string; drop?: number },
  redraw: () => void,
  run?: () => void,
) => (
  <Pressable
    key={g.name}
    accessibilityRole="button"
    accessibilityLabel={g.name}
    accessibilityState={{ disabled: !run }}
    disabled={!run}
    onPress={run}
    onLongPress={() => ((held = true), show(g.name, redraw))} // held: the name, and no press
    onHoverIn={() => show(g.name, redraw)}
    onFocus={() => show(g.name, redraw)}
    onPressOut={() => held && ((held = false), show('', redraw))}
    onHoverOut={() => show('', redraw)}
    onBlur={() => show('', redraw)}
    style={{ ...CONTROL, minWidth: ROW, alignItems: 'flex-end' }} // the last ends on the pane's margin
  >
    <Text
      style={{
        ...buildType.strip,
        color: ink(run ? 'fg' : 'dim'),
        transform: [{ translateY: g.drop ?? 0 }],
      }}
    >
      {g.glyph}
    </Text>
  </Pressable>
);

export type Acts = {
  pick: (key: string) => void;
  goTo: (key: string) => void;
  step: (by: number) => void;
  zoom: (f: number) => void;
  fit: () => void;
};
type Key = Pick<
  KeyboardEvent,
  'key' | 'shiftKey' | 'metaKey' | 'ctrlKey' | 'altKey' | 'preventDefault' | 'stopPropagation'
>;

/** Runs the map act key `e` asks for on level `z` of `rooms`, from the selection (else the
 * current room, else the first): the key goes no further (the Book's walk keys). */
export function mapKey(
  e: Key,
  rooms: MapRoom[],
  z: number,
  selected: string | undefined,
  here: string | undefined,
  a: Acts,
) {
  if (e.metaKey || e.ctrlKey || e.altKey) return; // the browser's zoom chords stay the browser's
  const level = map.onLevel(rooms, z);
  const from = map.entry(level, selected, here);
  const all = map.levels(rooms);
  const i = all.indexOf(z);
  const acts: Record<string, (() => unknown) | undefined> = {
    Enter: () => from && (e.shiftKey ? a.goTo(from.key) : a.pick(from.key)),
    PageUp: () => i < all.length - 1 && a.step(1),
    PageDown: () => i > 0 && a.step(-1),
    '+': () => a.zoom(M.step),
    '=': () => a.zoom(M.step),
    '-': () => a.zoom(1 / M.step),
    '0': a.fit,
  };
  const next = e.key.startsWith('Arrow') && from && map.nearest(level, from, e.key);
  const run = e.key.startsWith('Arrow') ? () => next && a.pick(next.key) : acts[e.key];
  if (!run) return;
  e.preventDefault();
  e.stopPropagation();
  run();
}

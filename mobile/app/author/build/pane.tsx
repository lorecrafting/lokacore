// The docked sheet's width (docs/system/book-ui.md, Wide layout; audit F14.1): a sheet beside the
// Book's full column, and the Map's pane, half the free width or more, its left edge dragged.
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { size } from '../../book/tokens.ts';
import { ink } from './build.ts';

/** From `at` (the page column and half of it again) a sheet docks beside the Book instead of rising
 * over it, and the notebook column opens, `width` wide; a sheet widens to `most` while the Book
 * keeps its full column. */
export const DOCK = { at: size.column + size.column / 2, width: size.column / 2, most: 480 };

const WORDS = { edge: 'Map width' };
// The Map pane's dragged width; 0 until dragged, half the free width. Held for the session only: a
// reload or a new tab starts at half again (no Builder field, nothing written).
let chosen = 0;
const within = (n: number, least: number, most: number) => Math.min(Math.max(n, least), most);

/** Docked or not, the docked sheet's width, and the Map pane's edge (null for any other sheet). The
 * free width is the window less the notebook column; the Book keeps half a column at least. */
export function usePane(notebook: boolean, map: boolean) {
  const window = useWindowDimensions().width;
  const [, redraw] = useState(0);
  const free = window - (notebook ? DOCK.width : 0);
  const [least, most] = [free / 2, free - DOCK.width];
  const width = map
    ? within(chosen || least, least, most)
    : within(free - size.column, DOCK.width, DOCK.most);
  const to = (w: number) => redraw((chosen = within(w, least, most)));
  const edge = map ? <Edge key="edge" width={width} least={least} most={most} to={to} /> : null;
  return [window >= DOCK.at, width, edge] as const;
}

type Pe = {
  nativeEvent: { pointerId: number; clientX: number; button: number };
  currentTarget: { setPointerCapture: (id: number) => void };
  preventDefault: () => void; // no text selected under the drag
};
let grabbed: [x: number, width: number] | undefined; // where a drag on the edge began
/** The Map pane's left edge: a drag or Left and Right move it, a touch target astride the rule. */
function Edge(p: { width: number; least: number; most: number; to: (w: number) => void }) {
  const keys = { ArrowLeft: size.touch, ArrowRight: -size.touch } as Record<string, number>;
  return (
    <View
      role="separator"
      aria-label={WORDS.edge}
      aria-orientation="vertical"
      aria-valuenow={Math.round(p.width)}
      aria-valuemin={Math.round(p.least)}
      aria-valuemax={Math.round(p.most)}
      focusable
      {...({
        onKeyDown: (e: KeyboardEvent) =>
          keys[e.key] && (e.preventDefault(), p.to(p.width + keys[e.key])),
        onPointerDown: (e: Pe) =>
          e.nativeEvent.button === 0 && // the main button or a touch; not a right-click
          (e.preventDefault(),
          e.currentTarget.setPointerCapture(e.nativeEvent.pointerId),
          (grabbed = [e.nativeEvent.clientX, p.width])),
        onPointerMove: (e: Pe) => grabbed && p.to(grabbed[1] + grabbed[0] - e.nativeEvent.clientX),
        onPointerUp: () => (grabbed = undefined),
        onPointerCancel: () => (grabbed = undefined),
      } as object)}
      style={EDGE}
    >
      <View style={BAR} /* mutate-skip: drawing */ />
    </View>
  );
}
const EDGE = {
  position: 'absolute', // mutate-skip: layout
  left: -size.touch / 2, // astride the pane's rule
  top: '50%', // mutate-skip: layout
  marginTop: -size.touch / 2, // mutate-skip: layout
  width: size.touch,
  height: size.touch,
  zIndex: 1, // mutate-skip: layout, over the Book's edge
  alignItems: 'center', // mutate-skip: layout
  justifyContent: 'center', // mutate-skip: layout
  cursor: 'col-resize', // mutate-skip: layout
  userSelect: 'none', // mutate-skip: layout
  touchAction: 'none', // the page neither scrolls nor zooms under the drag
} as object;
const BAR = { width: size.rule * 4, height: size.touch, backgroundColor: ink('line') }; // mutate-skip: drawing

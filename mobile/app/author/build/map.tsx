// size: allow 450, the level's view, its gestures, its edits and its drawing share the sheet's module state
// The Build map (docs/rnd/in-game-builder-mode-2026-11-19.md §4.7, slice 4.2): the /story map's rooms on
// one level as boxes at their cells, exits as lines, the current room marked. A tap selects and never
// plays; Go there and Sheet act on the selection. ⌃ ⌄ step levels; − + ⤢, drag on empty ground, pinch
// and wheel move the view with kernel/ts/play/map.ts's math.
// Slice 4.3: ＋, Join…, Move…, a tap placing an unplaced room, Area…: roomedit's `ed`, one Undo each.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as map from '../../../../kernel/ts/play/map.ts';
import { M } from '../../../../kernel/ts/play/map.ts';
import { freeKey } from '../../../../kernel/ts/play/mapedit.ts';
import { boxed, glyph, mapKey, named, titled } from './mapcontrols.tsx';
import { buildType, size, space } from '../../book/tokens.ts';
import { ink, ROW } from './build.ts';
import { known } from './known.ts';
import { ed, openNamed, refusal, run, runNew } from './roomedit.tsx';
import { moveTo } from './areapick.tsx';
import { act, sheets } from './sheet.tsx';

// ponytail: placeholder chrome; the designer words it (the owner writes player-facing words only).
const WORDS = {
  map: 'Map',
  title: (z: number) => `Level ${z}`,
  // ponytail: `drop` moves each chevron's ink to the row's (− + ⤢) ink centre, measured in the web
  // Book's fallback font; re-measure if the control font changes.
  up: { glyph: '⌃', name: 'Level up', drop: 4.5 },
  down: { glyph: '⌄', name: 'Level down', drop: -2.7 },
  out: { glyph: '−', name: 'Zoom out' },
  in: { glyph: '+', name: 'Zoom in' },
  fit: { glyph: '⤢', name: 'Fit' },
  unplaced: (n: number) => `Unplaced (${n}):`,
  selected: (name: string) => `${name} — selected`,
  go: 'Go there',
  sheet: 'Edit',
  grow: (dir: string) => `New room ${dir}`,
  plus: '＋',
  growAct: (dir: string) => `＋ ${dir}`,
  join: 'Join…',
  joined: 'Join', // the Undo chip's name for a join, and for a placing:
  placed: 'Place',
  move: 'Move…',
  area: 'Area…',
  cancel: 'Cancel',
  joining: (name: string) => `${name} — tap a room to join`,
  moving: (name: string) => `${name} — tap an empty cell`,
  self: 'Tap another room to join',
};

type Point = { x: number; y: number };
/** The least zoom: a cell a touch target wide, so each room's target (its cell) is one and none overlap. */
const LEAST = size.touch / M.cell;
const SLOP = size.touch / 4; // a tap's slop
let z: number | undefined; // the level stepped to; until then the map follows the current room
let view: { v: map.View; z: number } | undefined; // and the level it shows
const PICKED = 'loka-build-map'; // the selection, kept across the reload a structural compile brings
let selected = globalThis.localStorage?.getItem(PICKED) || undefined;
let mode: 'join' | 'move' | 'area' | undefined; // Join…, Move… or Area… on the selection
let born: string | undefined; // the room ＋ just made, selected before /story has it
export const unborn = () => void ((born = undefined), (known.born = '')); // what a gesture made, put back
let box: map.Box = { w: 0, h: 0 };
const down = new Map<number, Point>(); // the pointers held on the ground
let grab: { at: Point[]; v: map.View } | undefined; // the pointers and view when the gesture last changed
let panned = false; // the held press moved past a tap's slop: the room under it selects nothing
let paint = () => {}; // the drawing's own redraw: a drag or pinch redraws the map, not the Book
let hooks = { go: (_room: string) => {}, here: (): string | undefined => undefined };

const rooms = () => known.rooms;
export const chosen = () => rooms().find((r) => r.key === selected);
/** The level shown: the one stepped to while it still has rooms, else the current room's, else the lowest.
 * Not stored: a call before the Book knows its room must not pin the lowest level. */
function level() {
  const all = map.levels(rooms());
  return z !== undefined && all.includes(z) ? z : map.levelOf(rooms(), hooks.here(), all[0] ?? 0);
}
const extent = () => map.bounds(map.onLevel(rooms(), level()));
/** `at`'s cell in the middle of the ground, at `zoom`. */
const centred = (at: map.At, zoom: number) => {
  const c = map.centre(at);
  return { zoom, x: box.w / 2 - c.x * zoom, y: box.h / 2 - c.y * zoom };
};
/** The level fitted with one cell round all its rooms, where any selection's ＋ handles sit; one too
 * big at `least` is shown at it, centred on the selection, else the current room, else its middle. */
function fitted(least = LEAST) {
  const shown = map.onLevel(rooms(), level());
  const at = (shown.find((r) => r.key === selected) ?? shown.find((r) => r.key === hooks.here()))
    ?.at;
  const e = map.bounds(shown);
  const b = { x0: e.x0 - M.cell, y0: e.y0 - M.cell, x1: e.x1 + M.cell, y1: e.y1 + M.cell };
  return !at || map.fit(b, box, 0).zoom >= least ? map.fit(b, box, least) : centred(at, least);
}
/** The view; a level newly shown (first, or as the current room took the stairs) opens where its names can be read. */
const seen = () => (view?.z === level() ? view.v : (view = { v: fitted(M.read), z: level() }).v);
const set = (v: map.View) => ((view = { v: map.keep(v, extent(), box), z: level() }), paint());
const centre = (): Point => ({ x: box.w / 2, y: box.h / 2 });
const zoom = (f: number, p = centre(), from = seen()) => set(map.zoomAt(from, f, p, LEAST));
/** Up (+1) or down (-1) a level; seen() fits it. The Book redraws: the title is the frame's. */
function step(by: number) {
  const all = map.levels(rooms());
  z = all[all.indexOf(level()) + by];
  known.redraw();
}

type Ground = { getBoundingClientRect: () => { left: number; top: number } };
/** A pointer on the ground's surface (a room's own offsets would be the room's). */
const pointer = (e: { clientX: number; clientY: number }, on: Ground): Point => {
  const r = on.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
const regrab = () => (grab = { at: [...down.values()], v: seen() });
type Pe = {
  nativeEvent: { pointerId: number; clientX: number; clientY: number };
  target: unknown;
  currentTarget: Ground & { setPointerCapture: (id: number) => void };
};
/** Every pointer is held; none is captured yet, so a room under a tap still gets its press. */
function press(e: Pe) {
  if (!down.size) panned = false;
  down.set(e.nativeEvent.pointerId, pointer(e.nativeEvent, e.currentTarget));
  regrab();
}
/** Past a tap's slop (or with two pointers) one pointer pans; two pinch about their midpoint. */
function move(e: Pe) {
  const id = e.nativeEvent.pointerId;
  if (!grab || !down.has(id)) return;
  const p = pointer(e.nativeEvent, e.currentTarget);
  const [a0, b0] = grab.at as [Point, Point]; // as many as held: press and lift regrab
  if (!panned && !b0 && Math.hypot(p.x - a0.x, p.y - a0.y) < SLOP) return; // still a tap
  if (!panned) for (const held of down.keys()) e.currentTarget.setPointerCapture(held);
  panned = true;
  down.set(id, p);
  const [a, b] = [...down.values()];
  if (!b) return set({ ...grab.v, x: grab.v.x + a.x - a0.x, y: grab.v.y + a.y - a0.y });
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const v = {
    ...grab.v,
    x: grab.v.x + mid.x - (a0.x + b0.x) / 2,
    y: grab.v.y + mid.y - (a0.y + b0.y) / 2,
  };
  zoom(Math.hypot(a.x - b.x, a.y - b.y) / Math.hypot(a0.x - b0.x, a0.y - b0.y), mid, v);
}
function lift(e: Pe, cancelled = false) {
  const tap = !cancelled && !panned && down.size === 1;
  down.delete(e.nativeEvent.pointerId);
  if (down.size) regrab();
  else grab = undefined;
  if (tap) put(pointer(e.nativeEvent, e.currentTarget));
}
/** A tap on an empty cell, in Move… or with an unplaced room selected, sets the room there; on an
 * empty map it lays every room out (mapedit `first`: `bin/loka new layout`, the first room sorted at
 * 0,0,0). A room takes its own tap. */
function put(p: Point) {
  const r = chosen();
  if (!r || (r.at && mode !== 'move')) return;
  const at = { ...map.cellAt(seen(), p), z: level() };
  if (map.onLevel(rooms(), at.z).some((o) => o.at!.x === at.x && o.at!.y === at.y)) return;
  mode = undefined;
  void run(() => (rooms().some((o) => o.at) ? ed.place(r, at) : ed.first()), '', WORDS.placed);
}
/** The wheel zooms about the cursor; React Native Web forwards no onWheel. */
const wheel = (e: WheelEvent) => {
  e.preventDefault();
  zoom(Math.exp(-e.deltaY / 100), pointer(e, e.currentTarget as HTMLElement));
};
/** The ground's ref: the wheel and keys on mount; on unmount, drop a gesture whose pointers never lifted. */
function wheeled(node: HTMLElement | null) {
  if (node)
    return (
      node.addEventListener('wheel', wheel, { passive: false }),
      node.addEventListener('keydown', keyed),
      (node.tabIndex = 0), // a click on the ground focuses it: its keys are the map's
      addEventListener('keydown', esc)
    );
  removeEventListener('keydown', esc);
  down.clear();
  grab = mode = undefined; // a mode left open ends with the sheet
}

/** The level's exits as rotated bars (MapDrawing.tsx's Line), box edge to box edge, drawn under the
 * boxes, which it shows through but for the name: a room between two joined rooms hides no line. */
function lines(s: Seen, drawn: map.MapRoom[]) {
  const [hw, hh] = [(M.w / 2) * s.v.zoom, (M.h / 2) * s.v.zoom];
  return map.edges(drawn).map((e) => {
    const [a, b] = [screen(s, s.at.get(e.from)!), screen(s, s.at.get(e.to)!)];
    const [p, q] = [map.rim(a, b, hw, hh), map.rim(b, a, hw, hh)];
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    const style = {
      position: 'absolute',
      left: (p.x + q.x) / 2 - len / 2,
      top: (p.y + q.y) / 2 - size.rule / 2,
      width: len,
      height: size.rule,
      backgroundColor: ink('dim'), // Map's line: `line` is under 3:1 on `card`
      transform: [{ rotate: `${(Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI}deg` }],
    } as const;
    return <View key={`${e.from} ${e.to}`} pointerEvents="none" style={style} />;
  });
}

const CENTRED = { justifyContent: 'center', alignItems: 'center' } as const;
type Seen = { v: map.View; here?: string; at: Map<string, map.At> };
/** A room's cell centre on screen. */
const screen = (s: Seen, at: map.At) => {
  const c = map.centre(at);
  return { x: c.x * s.v.zoom + s.v.x, y: c.y * s.v.zoom + s.v.y };
};
const pick = (key: string) => ((selected = key), (mode = undefined), known.redraw());
const cancel = () => ((mode = undefined), known.redraw());
const redraw = () => known.redraw(); // a control's tip shown or cleared
/** Esc leaves Join…, Move… or Area… writing nothing, as Cancel does. */
const esc = (e: KeyboardEvent) => e.key === 'Escape' && mode && cancel();
const goTo = (key: string) => ((z = undefined), hooks.go(key));
const fit = () => set(fitted());
// the ground's keys, from it or a room in it: a focused room's Enter and Space are its press, and an
// open Join… or Move… takes taps
const keyed = (e: KeyboardEvent) =>
  !mode &&
  (e.target === e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) &&
  mapKey(e, rooms(), level(), selected, hooks.here(), { pick, goTo, step, zoom, fit });
/** Join… then a tap on `b`: an exit from the selection toward it and the way back. */
function join(b: map.MapRoom) {
  const a = chosen()!;
  const dir = map.toward(a.at!, b.at!);
  if (dir) mode = undefined; // a tap on the room itself keeps Join… armed
  void run(async () => (dir ? ed.link(a, dir, b) : WORDS.self), '', WORDS.joined);
}
/** ＋: a new room `dir` of `r` (`room_<n>`, its words `~`), selected; its form opens on its name. */
const grown = async (r: map.MapRoom, dir: string) => {
  const key = freeKey('room', 'room', known.nodes, []);
  const file = await ed.grow(r, dir, key);
  born = selected = key;
  openNamed(key, file, known.open);
};
const grow = (r: map.MapRoom, dir: string) => void runNew(() => grown(r, dir), '', WORDS.grow(dir));
/** ＋ on each free side of the selection (else the current room) on this level, in the empty cell. */
function plusses(s: Seen) {
  const r = chosen() ?? rooms().find((r) => r.key === hooks.here());
  if (mode || !r?.at || r.at.z !== level()) return null;
  const cell = M.cell * s.v.zoom;
  return map
    .grows(r, rooms())
    .filter((dir) => !map.STEP[dir]![2])
    .map((dir) => {
      const [dx, dy] = map.STEP[dir]!;
      const { x, y } = screen(s, { ...r.at!, x: r.at!.x + dx, y: r.at!.y + dy });
      return (
        <Pressable
          key={`grow ${dir}`}
          accessibilityRole="button"
          accessibilityLabel={WORDS.grow(dir)}
          onPress={() => panned || grow(r, dir)}
          style={{
            ...CENTRED,
            position: 'absolute',
            left: x - cell / 2, // mutate-skip: layout; the target centres on its cell
            top: y - cell / 2, // mutate-skip: layout
            width: cell,
            height: cell,
          }}
        >
          <Text style={{ ...buildType.strip, color: ink('fg') }}>{WORDS.plus}</Text>
        </Pressable>
      );
    });
}

/** A room: its button is its whole cell (at LEAST a touch target), its box drawn centred in it. */
function room(s: Seen, r: map.MapRoom) {
  const { x, y } = screen(s, r.at!);
  const cell = M.cell * s.v.zoom;
  const marks = { here: r.key === s.here, selected: r.key === selected };
  return (
    <Pressable
      key={r.key}
      accessibilityRole="button"
      accessibilityLabel={map.name({ ...r, title: titled(r) }, marks)}
      accessibilityState={{ selected: marks.selected }}
      onPress={() => panned || (mode === 'join' ? join(r) : mode === 'move' || pick(r.key))}
      style={{
        ...CENTRED,
        position: 'absolute',
        left: x - cell / 2, // mutate-skip: layout; the target centres on its cell
        top: y - cell / 2, // mutate-skip: layout
        width: cell,
        height: cell,
      }}
    >
      {boxed(titled(r), s.v.zoom, marks)}
    </Pressable>
  );
}

type Layout = { nativeEvent: { layout: { width: number; height: number } } };
/** The ground's new size keeps the rooms where they are, but brings a selection the bar now covers back above it. */
const resized = ({ nativeEvent: { layout: l } }: Layout) => {
  const [w, h] = [l.width, l.height - size.rule]; // the map draws under the rule
  if (w === box.w && h === box.h) return;
  const next = { w, h };
  const at = chosen()?.at;
  const { z = 0, v } = (box.w && view) || {}; // none: seen() fits once the level has rooms
  view = v && { z, v: map.resized(v, box, next, at?.z === z ? at : undefined) };
  box = next;
  paint();
};
const GROUND = {
  flexGrow: 1, // all the height the pane has left
  flexBasis: size.column / 3, // mutate-skip: layout; its least, the rest scrolls
  overflow: 'hidden',
  borderTopWidth: size.rule,
  borderColor: ink('line'),
  touchAction: 'none', // the page neither scrolls nor zooms under a drag or pinch
} as object;

/** The level's exits and rooms, once the ground has a size. A component: a gesture redraws only it. */
function Drawing({ drawn }: { drawn: map.MapRoom[] }) {
  const [, bump] = useState(0); // mutate-skip: any start value redraws the same
  paint = () => bump((n) => n + 1);
  const s: Seen | undefined =
    box.w && drawn.length
      ? { v: seen(), here: hooks.here(), at: new Map(drawn.map((r) => [r.key, r.at!])) }
      : undefined;
  return (
    <View
      ref={wheeled as never}
      onLayout={resized}
      onPointerDown={press as never}
      onPointerMove={move as never}
      onPointerUp={lift as never}
      onPointerCancel={((e: Pe) => lift(e, true)) as never}
      style={GROUND}
    >
      {s && lines(s, drawn)}
      {s && drawn.map((r) => room(s, r))}
      {s && plusses(s)}
    </View>
  );
}

// mutate-skip: layout; rows pad their edges as seeas.tsx's ROW
const row = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: space.md,
  paddingHorizontal: space.page,
} as const;
const BAR = {
  borderTopWidth: size.rule,
  borderColor: ink('line'),
  paddingTop: space.sm,
};
/** The selection's words and acts, or the open mode's; a just-grown room: Go there and Sheet only. */
function bar(r: map.MapRoom | undefined) {
  const words =
    mode === 'join'
      ? WORDS.joining
      : mode === 'move' || (r && !r.at)
        ? WORDS.moving
        : WORDS.selected;
  const free = r ? map.grows(r, rooms()).filter((dir) => map.STEP[dir]![2]) : [];
  return (
    <View key="bar" style={BAR}>
      <Text
        aria-live="polite"
        style={{ ...buildType.note, color: ink('fg'), paddingHorizontal: space.page }}
      >
        {words(r ? titled(r) : selected!)}
      </Text>
      {mode === 'area' && moveTo(r!)}
      <View style={row}>
        {mode
          ? act(WORDS.cancel, cancel)
          : [
              act(WORDS.go, () => goTo(selected!)),
              act(WORDS.sheet, () => known.open(`room:${selected}`)),
              r?.at?.z === level() && act(WORDS.join, () => ((mode = 'join'), known.redraw())),
              r?.at && act(WORDS.move, () => ((mode = 'move'), known.redraw())),
              r && act(WORDS.area, () => ((mode = 'area'), known.redraw())),
              ...free.map((dir) => act(WORDS.growAct(dir), () => grow(r!, dir))),
            ]}
      </View>
    </View>
  );
}
/** Its levels and zoom, on the title's row, the name of the one held or pointed at beside them. */
function controls() {
  const all = map.levels(rooms());
  const at = all.indexOf(level());
  return (
    <View style={TOOLS}>
      {named()}
      {all.length > 1 && [
        glyph(WORDS.up, redraw, at < all.length - 1 ? () => step(1) : undefined),
        glyph(WORDS.down, redraw, at > 0 ? () => step(-1) : undefined),
      ]}
      {glyph(WORDS.out, redraw, () => zoom(1 / M.step))}
      {glyph(WORDS.in, redraw, () => zoom(M.step))}
      {glyph(WORDS.fit, redraw, fit)}
    </View>
  );
}
const TOOLS = {
  flex: 1,
  // the five controls: where they do not fit beside the title they go under it, whatever name is shown
  minWidth: `calc(5 * ${ROW})` as never,
  flexDirection: 'row',
  alignItems: 'center',
} as const; // mutate-skip: layout
function body() {
  if (rooms().some((r) => r.key === born)) born = undefined;
  if (selected && selected !== born && rooms().length && !rooms().some((r) => r.key === selected))
    selected = undefined; // renamed or deleted
  localStorage.setItem(PICKED, selected ?? '');
  const unplaced = rooms().filter((r) => !r.at);
  return [
    refusal(),
    <Drawing key="ground" drawn={map.onLevel(rooms(), level())} />,
    selected ? bar(chosen()) : null,
    unplaced.length ? (
      <View key="unplaced" style={row}>
        <Text style={{ ...buildType.note, color: ink('dim') }}>
          {WORDS.unplaced(unplaced.length)}
        </Text>
        {unplaced.map((r) =>
          act(titled(r), () => pick(r.key), undefined, `unplaced ${r.key}`, r.key === selected),
        )}
      </View>
    ) : null,
  ];
}

/** Registers the map sheet; Build.tsx hands in Go there (start in the room) and the Book's room. */
export function mapSheet(given: typeof hooks) {
  hooks = given;
  sheets.map = { title: () => WORDS.title(level()), body, bleeds: true, controls };
}

export { WORDS as MAP };

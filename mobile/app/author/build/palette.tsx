// Build's commands and keys (slice 6.5b; the search they are found by, search.tsx): each command run as the Builder gesture
// it names. The keys, over the Book while Build is on: Cmd-K puts the cursor in the Project panel's search, Esc clears it,
// Cmd-Z presses the Undo chip, Cmd-E opens the top sheet's source (POST /open).
import { type MapRoom } from '../../../../kernel/ts/play/map.ts';
import { COMMANDS, type Item } from '../../../../kernel/ts/play/palette.ts';
import { textField } from '../prose_rules.ts';
import { type Builder } from './build.ts';
import { adding, made } from './contents.tsx';
import { seeks } from './focus.ts';
import { aimAt } from './formwrite.ts';
import { KIND, openKind } from './kindlist.ts';
import { chosen } from './map.tsx';
import { held, known } from './known.ts';
import { addTo } from './roomedit.tsx';
import { focusSearch, inSearch, PART, seek, sought } from './search.tsx';
import { FILE, show } from './settings.tsx';
import { parts } from './sheet.tsx';
import { openFromStrip } from './source.ts';
import { goTo } from './story.tsx';
import { visit } from './things.ts';
import { askWorld } from './worlds.tsx';

type Hooks = {
  state: () => Builder & { undoable: boolean }; // on, the open sheets (the top last), whether the Undo chip shows
  undo: () => boolean; // presses the Undo chip; false when there is none
  hold: { toggle: () => void };
};
let hooks: Hooks;
const top = () => hooks.state().sheets?.at(-1);
export { COMMANDS }; // the rows palette.test.ts counts (mobile tests reach the kernel only through here)

/** On the map's selected room; none selected, the map opens to pick one. */
const onRoom = (then: (r: MapRoom) => unknown) => () => {
  const r = chosen();
  return r ? then(r) : known.open('map');
};
const add = (dir: 'npcs' | 'items') =>
  onRoom((r) => addTo(r, dir, known.nodes, held(), known.open));
/** Each command's gesture, by COMMANDS id. */
export const RUN: Record<string, () => unknown> = {
  ...Object.fromEntries(
    COMMANDS.filter((c) => c.id.startsWith('new-')).map((c) => [c.id, () => made(c.id.slice(4))]),
  ),
  'new-world': () => (adding(), askWorld()),
  hold: () => (hooks.hold.toggle(), known.redraw()),
  undo: () => hooks.undo(),
  go: onRoom((r) => goTo(r.key)),
  'map-grow': () => known.open('map'), // ＋ and Area… take a direction or an area on the map
  'map-area': () => known.open('map'),
  'map-npc': add('npcs'),
  'map-item': add('items'),
  'map-exits': onRoom((r) => known.open(`room:${r.key}`)), // its exits' edits are the room sheet's
};

/** A found row's gesture: a command's, a beat on the panel's Story, a kind on its row, else the page it names. */
export function pick(i: Item) {
  if (i.kind === 'command') return RUN[i.id]?.();
  if (i.kind === 'beat') return known.open('story');
  if (i.id.startsWith(KIND)) return (openKind(i.id), seek(''), known.open('contents'));
  if (i.id.startsWith(PART)) {
    const part = i.id.slice(PART.length);
    return (show(part), seeks(part), visit(`def:${FILE}`));
  }
  if (i.kind === 'words' && i.key) aimAt('text.json', [i.key]); // no thing's: its line among the texts
  return visit(i.id, i.ref);
}
/** Whether the world has its map's layout: it has one, which holds every room. */
export const laidOut = () => known.rooms.some((r) => r.at);
/** Undo is offered only while there is a write to undo, New map layout while there is none. */
export const commandListed = (i: Item) =>
  i.id === 'undo' ? hooks.state().undoable : i.id !== 'new-layout' || !laidOut();

const mod = (e: KeyboardEvent) => (e.metaKey || e.ctrlKey) && !e.altKey;
/** Whether the Builder took key `e`: off Build, or with nothing to do, the Book gets it. */
function took(e: KeyboardEvent) {
  const k = e.key.toLowerCase();
  if (!hooks.state().on) return false;
  if (mod(e) && k === 'k') return (known.open('contents'), focusSearch(), true);
  // only from its own field: a search kept while the author is elsewhere leaves Esc to what is there
  if (e.key === 'Escape') return inSearch(e.target) && !!sought() && (seek(''), true);
  if (mod(e) && k === 'z' && !e.shiftKey)
    return !textField(e.target as HTMLElement) && hooks.undo();
  if (!mod(e) || k !== 'e') return false;
  const [s, arg] = parts(top() ?? '');
  const file = s?.file?.(arg);
  return !!file && (void openFromStrip({ file }), true);
}
/** Build's keys, ahead of the Book's own (capture on the window). */
export const keys = (e: KeyboardEvent) => took(e) && (e.preventDefault(), e.stopPropagation());
/** Build.tsx's call: its state and gestures; then the keys listen. */
export function paletteWith(given: Hooks) {
  hooks = given;
  globalThis.addEventListener?.('keydown', keys, true);
}

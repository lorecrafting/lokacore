// The missing lines one after another (docs/design/build-open-page.md, Checks; slice 17): a line pressed in Checks opens
// where it is written, the cursor in it, and a bar at the pane's foot says how many there are and goes on to the next.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { size, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { aimAt, focusing, id, type At, type Step } from './formwrite.ts';
import { known } from './known.ts';
import { INSET } from './pane.tsx';
import { leaving, refused } from './roomedit.tsx';
import { act, main } from './sheet.tsx';

const WORDS = {
  of: (n: number, all: number) => `${n} of ${all}`,
  next: 'Next',
  done: 'Done',
  stop: 'Stop',
};
/** A file with lines still to write, each by its path or `line N` (GET /todo). */
export type Todo = { file: string; words: number; placeholders: string[] };
type Line = { file: string; at: string };
/** The lines as they were at the start, which of them is open, and whether its box still waits for the cursor. */
type Walk = { lines: Line[]; i: number; due: boolean };
const KEPT = 'loka-build-onward'; // web reloads the page on each line saved
let walk: Walk | null = JSON.parse(globalThis.sessionStorage?.getItem(KEPT) ?? 'null');
const keep = (next: Walk | null) => {
  walk = next;
  globalThis.sessionStorage?.setItem(KEPT, JSON.stringify(next));
};

/** The path of line `at` in `file`. */
export const pathOf = (file: string, at: string): Step[] =>
  file === 'text.json' ? [at] : at.split('.').map((s) => (/^\d+$/.test(s) ? +s : s));
/** The sheet the lines of `file` are written on: a cutscene's pages are on its scene's. */
export const sheetOf = (file: string) => `def:${file.replace(/\.cut$/, '.json')}`;
const inJson = (file: string) => file.endsWith('.json');

/** Goes through the lines of `todos` from line `at` of `file`, or the first. */
export function onward(todos: Todo[], file?: string, at?: string) {
  const lines = todos.flatMap((t) => t.placeholders.map((p) => ({ file: t.file, at: p })));
  const i = lines.findIndex((l) => file === undefined || (l.file === file && l.at === at));
  if (i >= 0) open({ lines, i, due: true });
}
function open(next: Walk) {
  keep(next);
  const { file, at } = next.lines[next.i]!;
  if (inJson(file)) {
    aimAt(file, pathOf(file, at));
    focusing(id({ file } as At, pathOf(file, at)), () => {}).onFocus(); // a box drawn new takes the cursor itself
  }
  known.open(sheetOf(file));
  land();
}
/** How many of the lines of its file line `i` has from itself on: a page split above moves none of those. */
const left = ({ lines }: Walk, i: number) =>
  lines.slice(i).filter((l) => l.file === lines[i]!.file).length;
/** The box line `walk.i` is written in, once it is drawn. */
function box({ lines, i }: Walk): HTMLElement | null | undefined {
  const { file, at } = lines[i]!;
  if (inJson(file)) {
    const key = id({ file } as At, pathOf(file, at));
    const its = [...document.querySelectorAll<HTMLElement>('[data-aimed]')];
    return its.find((el) => el.dataset.aimed === key)?.querySelector('textarea, input');
  }
  const empty = [...document.querySelectorAll('textarea')].filter((el) => el.placeholder && !el.value); // prettier-ignore
  return empty.at(-left(walk!, i));
}
const WAIT = 50; // ms between looks, for as long as a slow sheet takes to load. mutate-skip: a pause
/** Puts the cursor in the open line's box as soon as there is one. */
export function land(tries = 80) {
  if (!walk?.due || !globalThis.document) return;
  const el = box(walk);
  if (!el) return void (tries && setTimeout(() => land(tries - 1), WAIT));
  keep({ ...walk, due: false });
  el.focus({ preventScroll: true });
  el.scrollIntoView?.({ block: 'center' });
}

/** The next line still missing after the open one, by `todos` as last heard; back to Checks after the last. The words the
 * press just left are saved first; refused, the line stays open and says why. */
async function next(todos: Todo[]) {
  const [from, last] = [walk, leaving()];
  if (last) await last;
  if (!walk || walk !== from || (last && refused())) return; // a second quick press goes no further
  const now = new Map(todos.map((t) => [t.file, t.placeholders]));
  const missing = (l: Line, i: number) =>
    !now.size || // not heard yet, as after a reload: no line is known to be written
    (inJson(l.file)
      ? !!now.get(l.file)?.includes(l.at)
      : (now.get(l.file)?.length ?? 0) >= left(walk!, i));
  const i = walk.lines.findIndex((l, j) => j > walk!.i && missing(l, j));
  if (i >= 0) return open({ ...walk, i, due: true });
  stop();
  known.open('checks');
}
function stop() {
  keep(null);
  known.redraw();
}
/** How much of the window a phone's keyboard covers. */
function useKeyboard() {
  const [covered, set] = useState(0);
  useEffect(() => {
    const seen = globalThis.visualViewport;
    if (!seen) return;
    const look = () =>
      set(seen.scale === 1 ? Math.max(0, globalThis.innerHeight - seen.height - seen.offsetTop) : 0); // prettier-ignore
    for (const on of ['resize', 'scroll'] as const) seen.addEventListener(on, look);
    look();
    return () => {
      for (const on of ['resize', 'scroll'] as const) seen.removeEventListener(on, look);
    };
  }, []);
  return covered;
}
/** Whether sheet `sheet` is the open line's. */
export const walking = (sheet: string) => !!walk && sheetOf(walk.lines[walk.i]!.file) === sheet;
/** The bar at the foot of the open line's sheet, above a phone's keyboard. */
export function Onward({ todos }: { todos: Todo[] }) {
  const covered = useKeyboard();
  if (!walk) return null;
  const last = walk.i === walk.lines.length - 1;
  return (
    <View style={{ ...BAR, marginBottom: covered }}>
      <Text style={{ ...type.small, color: ink('dim') }}>
        {WORDS.of(walk.i + 1, walk.lines.length)}
      </Text>
      {main(last ? WORDS.done : WORDS.next, () => void next(todos))}
      {act(WORDS.stop, stop)}
    </View>
  );
}
const BAR = {
  ...INSET,
  paddingHorizontal: space.page,
  flexDirection: 'row',
  alignItems: 'center',
  columnGap: space.lg,
  borderTopWidth: size.rule,
  borderColor: ink('line'),
} as const; // mutate-skip: layout

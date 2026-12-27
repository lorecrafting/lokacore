// The missing lines one after another (docs/system/book-ui.md, Checks): a line pressed in Checks opens
// where it is written, the cursor in it, and a bar at the pane's foot says how many there are and goes on to the next.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { buildType, size, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { unwrittenBox } from './cutpages.tsx';
import { aim, aimAt, drafts, id, unaim, world, type At, type Step } from './formwrite.ts';
import { known } from './known.ts';
import { INSET } from './pane.tsx';
import { sheetFor } from './refs.ts';
import { leaving, refused } from './roomedit.tsx';
import { act, main, stack } from './sheet.tsx';

const WORDS = {
  of: (n: number, all: number) => `${n} of ${all}`,
  next: 'Next',
  done: 'Done',
  stop: 'Stop',
};
/** A file with lines still to write, each by its path or `line N` (GET /todo). */
export type Todo = { file: string; words: number; placeholders: string[] };
type Line = { file: string; at: string };
/** World `of`'s lines as they were at the start, which of them is open, and whether its box still waits for the cursor. */
type Walk = { of?: string; lines: Line[]; i: number; due: boolean };
const KEPT = 'loka-build-onward'; // web reloads the page on each line saved
let kept: Walk | null = JSON.parse(globalThis.sessionStorage?.getItem(KEPT) ?? 'null');
const keep = (next: Walk | null) => {
  kept = next;
  globalThis.sessionStorage?.setItem(KEPT, JSON.stringify(next));
};

const here = () => world.sheets ?? world.page;
/** The walk, unless it is another world's (worlds.tsx switches in the same tab). */
const walk = () => (kept?.of === here() ? kept : null);

/** The path of line `at` in `file`: a number is a place in a list, but for an hour, which is a key. */
export const pathOf = (file: string, at: string): Step[] =>
  file === 'text.json'
    ? [at]
    : at.split('.').map((s, i, all) => (/^\d+$/.test(s) && all[i - 1] !== 'daily_schedule' ? +s : s)); // prettier-ignore
/** The sheet the lines of `file` are written on: a cutscene's pages are on its scene's. */
export const sheetOf = (file: string) => `def:${file.replace(/\.cut$/, '.json')}`;
/** The sheet line `at` of `file` is written on: a quest's own page where that has its box, else its fields. */
const lineSheet = ({ file, at }: Line) =>
  /\bquests\/\w+\.json$/.test(file) && ON_QUEST.includes(at)
    ? sheetFor(file, known.files)
    : sheetOf(file);
const ON_QUEST = ['name', 'journal.active', 'journal.objectives_met'];
const inJson = (file: string) => file.endsWith('.json');

/** Goes through the lines of `todos` from line `at` of `file`, or the first. */
export function onward(todos: Todo[], file?: string, at?: string) {
  const lines = todos.flatMap((t) => t.placeholders.map((p) => ({ file: t.file, at: p })));
  const i = lines.findIndex((l) => file === undefined || (l.file === file && l.at === at));
  if (i >= 0) open({ of: here(), lines, i, due: true }, known.open);
}
function open(next: Walk, show: (sheet: string) => void) {
  keep(next);
  const { file, at } = next.lines[next.i]!;
  if (inJson(file)) {
    aimAt(file, pathOf(file, at));
  }
  show(lineSheet(next.lines[next.i]!));
  setTimeout(land); // once the sheet is drawn over a page that may have the same box
}
/** How many of the lines of its file line `i` has from itself on: a page split above moves none of those. */
const left = ({ lines }: Walk, i: number) =>
  lines.slice(i).filter((l) => l.file === lines[i]!.file).length;
/** The box line `i` is written in, by its name (formwrite.ts `focusing`); a `.scene`'s has none. */
function boxOf(w: Walk, i = w.i) {
  const { file, at } = w.lines[i]!;
  if (inJson(file)) return id({ file } as At, pathOf(file, at));
  return file.endsWith('.cut') ? unwrittenBox(file, left(w, i)) : undefined;
}
const WAIT = 50; // ms between looks, for as long as a slow sheet takes to load. mutate-skip: a pause
/** Puts the cursor in the open line's box as soon as there is one. */
export function land(tries = 80) {
  const w = walk();
  if (!w?.due || !globalThis.document) return;
  const key = boxOf(w);
  const el = [...document.querySelectorAll<HTMLElement>('[data-box]')].find(
    (e) => e.dataset.box === key && !e.closest('[inert]'),
  );
  if (!el) return void (tries && setTimeout(() => land(tries - 1), WAIT));
  keep({ ...w, due: false });
  el.focus({ preventScroll: true });
  el.scrollIntoView?.({ block: 'center' });
}

/** The next line still missing after the open one, by `todos` as last heard; back to Checks after the last. The words the
 * press just left are saved first; not written, now or before, the line stays open, the cursor back in its box. */
async function next(todos?: Todo[]) {
  const [from, last] = [walk(), leaving()];
  if (last) await last;
  const w = walk();
  if (!w || w.i !== from?.i || w.lines !== from.lines) return; // a second quick press goes no further
  if ((last && refused()) || drafts.has(boxOf(w) ?? '')) return (keep({ ...w, due: true }), land());
  const now = new Map(todos?.map((t) => [t.file, t.placeholders]));
  const missing = (l: Line, i: number) =>
    !todos || // not heard yet, as after a reload: no line is known to be written
    (inJson(l.file)
      ? !!now.get(l.file)?.includes(l.at)
      : (now.get(l.file)?.length ?? 0) >= left(w, i));
  const i = w.lines.findIndex((l, j) => j > w.i && missing(l, j));
  if (i >= 0) return open({ ...w, i, due: true }, stack.swap); // in the place of the last, so Back is Checks
  stop();
  stack.swap('checks');
}
function stop() {
  keep(null);
  unaim(aim.key); // no line left framed as if the next letters went there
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
export function walking(sheet: string) {
  const w = walk();
  return !!w && lineSheet(w.lines[w.i]!) === sheet;
}
/** The bar at the foot of the open line's sheet, above a phone's keyboard. */
export function Onward({ todos }: { todos?: Todo[] }) {
  const covered = useKeyboard();
  const w = walk();
  if (!w) return null;
  const last = w.i === w.lines.length - 1;
  return (
    <View style={{ ...BAR, marginBottom: covered }}>
      <Text style={{ ...buildType.note, color: ink('dim') }}>
        {WORDS.of(w.i + 1, w.lines.length)}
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

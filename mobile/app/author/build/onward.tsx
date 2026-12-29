// The missing lines one after another (docs/system/book-ui.md, Checks): a line pressed in Checks opens
// where it is written, the cursor in it, and a bar at the pane's foot says how many there are and goes on to the next.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { buildType, size, space } from '../../book/tokens.ts';
import { boxes, typeNew } from './ahead.ts';
import { ink } from './build.ts';
import { unwrittenBox } from './cutpages.tsx';
import { ahead, scroller } from './focus.ts';
import { aim, aimAt, drafts, id, unaim, world, type At, type Step } from './formwrite.ts';
import { load } from './generic.tsx'; // a cycle: read at render time only
import { isBox } from './hold.ts';
import { known } from './known.ts';
import { latest } from './latest.ts';
import { INSET } from './pane.tsx';
import { sheetFor } from './refs.ts';
import { leaving, refused, running } from './roomedit.tsx';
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
  if (!el || ahead()) return void (tries && setTimeout(() => land(tries - 1), WAIT));
  keep({ ...w, due: false });
  if (!isBox(document.activeElement)) el.focus({ preventScroll: true }); // else what was typed ahead is there
  el.scrollIntoView?.({ block: 'center' });
}

/** The place of the next line still missing after `w`'s open one, by `todos` as last heard; -1 after the last. */
function after(w: Walk, todos?: Todo[]) {
  const now = new Map(todos?.map((t) => [t.file, t.placeholders]));
  const missing = (l: Line, i: number) =>
    !todos || // not heard yet, as after a reload: no line is known to be written
    (inJson(l.file)
      ? !!now.get(l.file)?.includes(l.at)
      : (now.get(l.file)?.length ?? 0) >= left(w, i));
  return w.lines.findIndex((l, j) => j > w.i && missing(l, j));
}
/** The next line, or back to Checks after the last. The words the press just left are saved first; not written, now or
 * before, the line stays open, the cursor back in its box. */
async function next(todos?: Todo[]) {
  const [from, last] = [walk(), leaving()];
  if (last) await last;
  const w = walk();
  if (!w || w.i !== from?.i || w.lines !== from.lines) return; // a second quick press goes no further
  if ((last && refused()) || drafts.has(boxOf(w) ?? '')) return (keep({ ...w, due: true }), land());
  const i = after(w, todos);
  if (i >= 0) return open({ ...w, i, due: true }, stack.swap); // in the place of the last, so Back is Checks
  stop();
  stack.swap('checks');
}
/** Whether the page still shows `file` as it was before the last save: a write from it would be refused. */
function stale(file = '') {
  const was = inJson(file) ? load(file)?.was : undefined;
  return !!was && latest(file, was) !== was;
}
let heard: Todo[] | undefined; // what is still to write, as the walk's bar last drew it
/** From box `from` of the walk's open line to the next line, with what is typed on the way; after the last, nowhere. */
function walksOn(w: Walk, from: HTMLTextAreaElement) {
  const i = after(w, heard);
  if (i < 0) return !!from.value.trim() && (from.blur(), true);
  const moved = () => !!walk() && walk()!.i !== w.i;
  const went = typeNew(
    () => running() || stale(walk()?.lines[walk()!.i]!.file),
    () => boxOf(moved() ? walk()! : { ...w, i }),
  ); // it takes the cursor: the words are being saved
  void next(heard).then(() => went(moved()));
  return true;
}
/** From box `from`, whose first words these are, to the page's next line without saved words, its row opened, once
 * these are saved and drawn: written sooner, the next would be over the file as it was. None, nowhere. */
function goesOn(from: HTMLTextAreaElement) {
  const later = (e: Element) => from.compareDocumentPosition(e) & 4 && !e.closest('[inert]');
  const page = scroller(from) ?? document;
  const all = [...page.querySelectorAll<HTMLElement>('[data-first], [data-unwritten]')];
  const unsaved = (e: HTMLElement) => drafts.has(e.dataset.box ?? '');
  const to = all.find((e) => later(e) && (!(e as HTMLTextAreaElement).value || unsaved(e)));
  if (!to) return from.blur();
  const file = from.dataset.box!.split(':[')[0];
  const went = typeNew(
    () => running() || stale(file),
    () => to.dataset.box ?? to.querySelector<HTMLElement>('[data-box]')?.dataset.box,
  ); // the cursor goes back to words that are refused
  const saving = leaving();
  to.querySelector<HTMLElement>('[role="button"], button')?.click();
  void Promise.resolve(saving).then(() => went(!saving || !refused()));
}
/** Tab in a box, or Enter in one of one line, goes on to the next line to write, where its words are the first it has. */
function on(e: KeyboardEvent) {
  const box = e.target as HTMLTextAreaElement;
  const { box: key, one, first } = box.dataset ?? {};
  if (!key || e.isComposing || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
  const enter = e.key === 'Enter';
  if (!enter && e.key !== 'Tab') return;
  const w = walk();
  const took = () => {
    if (enter && one === undefined) return first !== undefined && !box.value; // a break before the first word is none
    if (w && key === boxOf(w)) return walksOn(w, box);
    return first !== undefined && !!box.value.trim() && (goesOn(box), true);
  };
  if (took()) (e.preventDefault(), e.stopPropagation());
}
globalThis.document?.addEventListener?.('keydown', on, true); // react-native-web lets none past a box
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
  useEffect(() => void (heard = todos));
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

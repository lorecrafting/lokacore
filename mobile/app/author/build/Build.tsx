// size: allow 323, the chrome: the strip, the sheet host and the seam are one closure over the builder state
// Build mode's chrome (docs/system/book-ui.md#author-mode; slice 1.2): the Build toggle and strip,
// the sheet host, auto-hold. Only the author preview requires it (author/seam.test.ts: `BUILD`).
import { cloneElement, useEffect, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import type { Message } from '../live.ts';
import type { Step } from '../place.ts';
import { install as seam } from './seam.ts';
import { paletteWith } from './palette.tsx';
import { changed, heard as told, notSaved, settle, shut } from './field.tsx';
import type { Hooks, Wrote } from './field.tsx';
import {
  badge,
  cleared,
  closed,
  count,
  ink,
  keep,
  opened,
  restored,
  swapped,
  toggled,
  type Builder,
} from './build.ts';
import { ghostSheet, known, pencil, story } from './room.tsx';
import { chip, ghostLines, seeWith, unsee, type Game } from './seeas.tsx';
import { icons, sceneLine, titled } from './talk.tsx';
import { ways } from './ways.tsx';
import { after, still, under } from './here.tsx';
import { CONTENTS, toContents } from './contents.tsx';
import { startPinned, toolsWith, type Hooks as Tools, type Said } from './tools.tsx';
import { addWith, WORDS as ADD } from './add.tsx';
import './generic.tsx'; // registers the def:<file> sheet
import { MAP, mapSheet, measured, unborn } from './map.tsx';
import { storySheet } from './story.tsx';
import './flow.tsx'; // registers the flow:<ref> sheet
import { WORDS as RECENT } from './recent.tsx';
import { undo as putBackIds } from '../../../../kernel/ts/play/mapedit.ts';
import { compiled, io, onSaved, onWrite, refused, run, running, working } from './roomedit.tsx';
import { checked, reheard, unrefuse } from './checks.tsx';
import { act, Column, DOCK, Frame, parts, sheets, stack, stepBack, tabbed } from './sheet.tsx';
import { strip } from './source.ts';
import { BAR, busy, buildSwitch, lastGood, news, page, Notice, undoing, warn } from './strip.tsx';
export { Sheet, sheets } from './sheet.tsx';
export { drawn, unsee } from './seeas.tsx';
export { updated } from './tools.tsx';
export { altClick } from './source.ts';
export { api, start } from './page.ts';
import { api as fetched, kept } from './page.ts';
import { plays, world } from './formwrite.ts';
import { hold } from './hold.ts';
export { tagged } from '../prose_rules.ts';
const WORDS = {
  held: 'Saving paused while you type', // builder word (audit F2.6): a Hold with writes waiting
  undo: (w: Wrote | Gesture) => `Undo ${'ids' in w ? (w.what ?? '') : RECENT.edit}`.trim(), // a Book line's: Recent's word
  source: 'Open source',
};
const KEPT = 'loka-build-undo'; // the chip: a map gesture's compile reloads the Book
type Gesture = { ids: number[]; what: string }; // a sheet's gesture: its journal ids, oldest first, and its name
let builder: Builder = { on: false };
let heard: Message & Said = { text: {}, said: [] };
let api: Hooks['api'] | undefined;
let undo: Wrote | Gesture | undefined; // the last write (a field's, or a sheet's gesture), until the next or leaving Build
let notBack: Wrote | undefined; // a refused put-back
let stopped = ''; // a gesture's put-back refused
let redrawStrip = () => {};
let mapped = () => {}; // the map has come: the strip and the Book's pencil draw again
let notebookChip: { focus?: () => void } | null = null; // Close hands the focus back here
let inColumn = false; // the focus is inside the notebook column
let refocus = false; // narrowing closed the column with the focus in it: Project takes it
let wideNow = false; // the last Strip drew wide (the notebook a column)
let opener: { focus?: () => void } | null | undefined; // what had focus before the first sheet opened
/** What the keep-my-place notice reads and does; panel.tsx hands it in per game. */
export type Place = Game & {
  place: () => { steps: Step[]; refused?: number; checkpoint?: Step[] };
  drop: () => void;
  back: () => void;
  startIn: (room: string) => void;
} & NonNullable<ReturnType<Tools['game']>>; // the Tools tab's paths
let placed: Place | undefined;
export const place = (p: Place) => void ((placed = p), seeWith(p, () => mapped()), startPinned(p));
mapSheet({ go: (room) => placed?.startIn(room), here: (known.here = () => placed?.here()) });
storySheet((room) => placed?.startIn(room));
onSaved((ids, what) => wrote({ ids, what }));
onWrite((hide) => undo && (hide ? ((undo = undefined), redrawStrip()) : forget())); // any other write (Recent's undo too) ends the chip
toolsWith({ game: () => placed, hold, heard: () => heard });
paletteWith({
  state: () => ({ ...builder, undoable: !!undo, placeholders: heard.placeholders ?? {} }),
  close: () => back('palette'),
  undo: () => !!undo && (void putBack(undo), true),
  hold,
});
/** Opens a sheet on the stack (or pops back to it); the first remembers the focus to return. */
export function open(id: string) {
  show(opened(builder, id), id);
}
stack.swap = (id) => show(swapped(builder, id), id);
function show(next: Builder, id: string) {
  if (!builder.sheets) opener = globalThis.document?.activeElement as typeof opener;
  if (id === 'checks') unrefuse();
  set(next);
  redrawStrip();
  shut();
}
/** Close: every sheet, back to the page, the focus where it was before the first opened. */
function close() {
  set(cleared(builder));
  redrawStrip();
  opener?.focus?.();
}
/** Back: closes the top sheet (or `id`), or shows its kind's step back; the last returns the focus. */
function back(id?: string) {
  const prev = !id && stepBack(builder.sheets?.at(-1) ?? '');
  if (prev) return stack.swap(prev);
  set(closed(builder, id));
  redrawStrip();
  if (!builder.sheets) opener?.focus?.();
}
const around = {
  ways: (map: ReactNode) => (builder.on ? ways(map) : undefined),
  after: (id: string) => (builder.on ? after(id) : undefined),
  under: () => (builder.on ? under() : undefined),
  still,
};
/** `book`: the Book's word bindings, redraw, page.ts's api and the world it shows (panel.tsx), for the field. */
export function install(
  book: Pick<Hooks, 'seen' | 'said' | 'redraw'> & { api: typeof fetched; world: string },
) {
  plays(book.world);
  api = book.api;
  seam(around, {
    ...book,
    api: (path, sent) => book.api(path, sent, world.page), // a line's words go to its own world only
    on: () => builder.on,
    focus: hold.focus,
    commit: hold.commit,
    wrote,
    unsee,
    pencil: (shown, key) => {
      const room = !key && pencil(shown, placed?.here(), open); // the page's own title (no thing's name key): its ghosts follow
      return room ? (
        <>
          {room}
          {ghostLines(open, ghostSheet)}
        </>
      ) : (
        titled(placed, open, key)
      );
    },
    icons: (key, words) => icons(placed, open, key, words),
    scene: sceneLine,
  });
  builder = restored(localStorage);
  void kept<Wrote | Gesture>(book.api, KEPT).then((w) => w && builder.on && !undo && showUndo(w));
  mapped = () => (redrawStrip(), book.redraw());
  story(api, mapped, back, open);
  addEventListener('pagehide', hold.leave);
}
export function hear(message: Message & Said) {
  heard = message;
  known.said = message.diagnostics ?? [];
  compiled(); // a reload follows within ms, or none comes (refused, held)
  reheard(message);
  unsee(); // any live message ends it (fail safe)
  hold.heard(message.held);
  told(message.unconfirmed?.map((u) => u.key));
  changed(message.changed);
  void settle();
  story(api, mapped, back, open); // a compile may have added, moved or renamed rooms
}
const set = (next: Builder) => {
  builder = next;
  keep(localStorage, next);
};
/** A field saved: its Undo chip until the next write or leaving Build, and the room Start in this room goes back to. */
function wrote(w: Wrote | Gesture) {
  unsee();
  const room = placed?.here();
  set({ ...builder, ...(room && { room }) });
  notBack = undefined;
  stopped = '';
  showUndo(w);
}
/** The Undo chip for `w`, kept so the reload a structural compile brings shows it on. */
function showUndo(w: Wrote | Gesture) {
  undo = w;
  localStorage.setItem(KEPT, JSON.stringify({ w }));
  redrawStrip();
}
const forget = () => ((undo = undefined), localStorage.setItem(KEPT, 'null'));
const leave = () => localStorage.getItem(KEPT) && forget(); // a hidden chip too (loka-hcnlh.167)
async function putBack(w: Wrote | Gesture) {
  if ('ids' in w && running()) return; // a gesture still writing: the chip stays for a later press
  forget();
  redrawStrip();
  // the chip's own ids, not the editor's newest: after a reload the editor's journal is gone
  if ('ids' in w) {
    unborn();
    // on the strip, as no sheet may be open; only the Undo's own refusal (a field's busy note is the sheet's)
    stopped = (await run(() => putBackIds(io, [...w.ids]))) ? '' : refused();
    return redrawStrip();
  }
  const undone = io.post('undo', { id: w.id, key: w.key, words: w.words }); // io: it dims under Building… too
  const { ok } = await undone.catch(() => ({ ok: false })); // the server down: not undone, said so
  notBack = ok ? undefined : w;
  redrawStrip();
}
const openBack = () => void api!('/open', { key: notBack!.key, words: notBack!.words });
/** Checks, titled with each kind's count: each row goes to its line; one on this page closes the
 * sheets to show its field, unless wide (docked sheets cover no Book). */
sheets.checks = {
  title: () => badge(heard, strip.drawn, notSaved()),
  body: () =>
    checked(heard, api!, () => !wideNow && set({ ...builder, sheets: undefined }), redrawStrip),
};
/** Add's More…: Contents, in the column when wide (opening it when shut), else as a sheet over Add. */
function more() {
  toContents();
  if (!wideNow) open('contents');
  else if (builder.notebook === undefined) column();
}
addWith({ stack: () => builder.sheets, more });
/** The strip's `Project` from DOCK.at: opens or closes the column (a Project sheet gives way to it);
 * closing returns the focus to it, after a reload too. */
function column() {
  const open = builder.notebook === undefined;
  const rest = open && builder.sheets?.includes('contents') ? closed(builder, 'contents') : builder;
  set({ ...rest, notebook: open ? 0 : undefined });
  redrawStrip();
  if (!open) notebookChip?.focus?.();
}
const CHIP = { ref: (el: typeof notebookChip) => void (notebookChip = el) } as object;
const columnChip = (on: boolean) => cloneElement(tabbed(CONTENTS.contents, column, on, on), CHIP);
/** A strip chip that opens sheet `id`, or closes it when it is the top sheet. */
const pad = (label: string, id: string, top?: string, weight?: 'alarm') => {
  const press = () => (top === id ? back(id) : open(id));
  return act(label, press, top === id, label, undefined, undefined, weight ?? 'tab');
};
/** Add, Project (a column chip when wide, else a sheet chip), Map and Checks. */
const sheetChips = (wide: boolean, top?: string) => (
  <>
    {pad(ADD.add, 'add', top)}
    {wide
      ? columnChip(builder.notebook !== undefined)
      : cloneElement(pad(CONTENTS.contents, 'contents', top), CHIP)}
    {pad(MAP.map, 'map', top)}
    {pad(count(heard, notSaved()), 'checks', top, notSaved() ? 'alarm' : undefined)}
  </>
);
const scrolled = (n: Builder) => set({ ...builder, scroll: n.scroll }); // the stack's, not the column's
const notebook = () =>
  builder.notebook === undefined ? null : (
    <Column
      open={{ on: true, sheets: ['contents:column'], scroll: builder.notebook }}
      saved={(n) => set({ ...builder, notebook: n.scroll })}
      close={column}
      held={(inside) => void (inColumn = inside)}
    />
  );
/** Wide from DOCK.at; narrowing closes the column, and the focus inside it goes to Project. */
function useWide() {
  const wide = (wideNow = useWindowDimensions().width >= DOCK.at);
  if (!wide && builder.notebook !== undefined) {
    refocus = inColumn; // narrowed
    inColumn = false;
    set({ ...builder, notebook: undefined });
  }
  useEffect(() => {
    if (!refocus) return;
    refocus = false;
    notebookChip?.focus?.(); // the narrow chip's ref is set by now: refs attach before effects
  });
  return wide;
}
/** The news line: there while Build is on, else only with something to say. */
function newsLine() {
  const status = heard.held && heard.pending && !running() ? WORDS.held : busy(working());
  const told = [
    builder.on && lastGood(heard),
    chip(),
    (builder.on || status) && warn(status), // empty too: a live region is read only when it was there before
    notBack && warn(RECENT.notUndone(notBack.file)),
    ...[stopped, strip.note].map((t) => t && warn(t)),
  ];
  return builder.on || told.some(Boolean) ? news(...told) : null;
}
/** The strip at `size.touch`: Build, Add, Project, Map, Checks, then Undo at the right
 * end, then the news line. */
export function Strip({ children }: { children: ReactNode }) {
  const [, redraw] = useState({});
  redrawStrip = strip.redraw = () => redraw({});
  const wide = useWide();
  const change = (next: Builder) => (set(next), unsee(), redraw({}), shut());
  const top = builder.sheets?.at(-1);
  return (
    <View style={{ flex: 1 }} /* mutate-skip: layout */>
      <View style={BAR}>
        {buildSwitch(builder.on, () => (builder.on && leave(), change(toggled(builder))))}
        {builder.on ? sheetChips(wide, top) : null}
        {undo || !notBack
          ? undoing(undo && WORDS.undo(undo), () => void putBack(undo!))
          : undoing(WORDS.source, openBack)}
      </View>
      {newsLine()}
      <Notice placed={placed} room={builder.room} />
      <View
        style={{ flex: 1, flexDirection: 'row' }} /* mutate-skip: layout */
        onLayout={measured('book')} // the phone sheet is half this row
      >
        {notebook()}
        <View
          style={page(working())} /* the Book keeps its place as sheets open */
          testID="loka-book" /* page.ts reads the page's palette under it */
        >
          {children}
        </View>
        {top && parts(top)[0] ? (
          <Frame open={builder} saved={scrolled} back={() => back()} close={close} />
        ) : null}
      </View>
    </View>
  );
}

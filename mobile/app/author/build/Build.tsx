// size: allow 323, the chrome: the strip, the sheet host and the seam are one closure over the builder state
// Build mode's chrome (docs/system/book-ui.md#author-mode; slice 1.2): the Build toggle and strip,
// the sheet host, auto-hold. Only the author preview requires it (author/seam.test.ts: `BUILD`).
import { cloneElement, useState, type ReactNode } from 'react';
import { View } from 'react-native';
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
  PLACES,
  restored,
  shown,
  swapped,
  toggled,
  type Builder,
} from './build.ts';
import { known } from './known.ts';
import { ghostSheet, story, titleOf } from './room.tsx';
import { ways } from './ways.tsx';
import { chip, ghostLines, seeWith, unsee, type Game } from './seeas.tsx';
import { icons, sceneLine, titled } from './talk.tsx';
import { after, onItsPage, still, under, wasOn } from './here.tsx';
import { CONTENTS } from './contents.tsx';
import { playing, playWith, startPinned, type Hooks as Play, type Said } from './play.tsx';
import { addWith, WORDS as ADD } from './add.tsx';
import './generic.tsx'; // registers the def:<file> sheet
import './quest.tsx'; // and quest:<key>
import { MAP, mapSheet, unborn } from './map.tsx';
import { storySheet } from './story.tsx';
import './area.tsx'; // registers the area:<a> sheet
import './flow.tsx'; // registers the flow:<ref> sheet
import { WORDS as RECENT } from './recent.tsx';
import { undo as putBackIds } from '../../../../kernel/ts/play/mapedit.ts';
import { compiled, io, onSaved, onWrite, refused, run, running, working } from './roomedit.tsx';
import { checked, missing, reheard, unrefuse } from './checks.tsx';
import { land, Onward, walking } from './onward.tsx';
import { act, Frame, parts, TABS, sheets, stack, stepBack } from './sheet.tsx';
import { roomy, useSpine } from './pane.tsx';
import { visited } from './things.ts';
import { strip } from './source.ts';
import {
  ABOVE,
  BAR,
  BESIDE,
  busy,
  buildSwitch,
  lastGood,
  news,
  over,
  page,
  Notice,
  undoing,
  warn,
  WIDEBAR,
} from './strip.tsx';
export { Sheet, sheets } from './sheet.tsx';
export { drawn, unsee } from './seeas.tsx';
export { updated } from './play.tsx';
export { altClick } from './source.ts';
export { api, start } from './page.ts';
import { api as fetched, kept } from './page.ts';
import { plays, world } from './formwrite.ts';
import { hold } from './hold.ts';
import { opens, refocus, tabRef, toTab } from './focus.ts';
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
let wideNow = false; // the last Strip drew the pane beside the page
/** What the keep-my-place notice reads and does; panel.tsx hands it in per game. */
export type Place = Game & {
  place: () => { steps: Step[]; refused?: number; checkpoint?: Step[] };
  drop: () => void;
  back: () => void;
  startIn: (room: string) => void;
} & NonNullable<ReturnType<Play['game']>>; // the playtest page's paths
let placed: Place | undefined;
export const place = (p: Place) => void ((placed = p), seeWith(p, () => mapped()), startPinned(p));
mapSheet({ go: (room) => placed?.startIn(room), here: (known.here = () => placed?.here()) });
storySheet((room) => placed?.startIn(room));
onSaved((ids, what) => wrote({ ids, what }));
onWrite((hide) => undo && (hide ? ((undo = undefined), redrawStrip()) : forget())); // any other write (Recent's undo too) ends the chip
playWith({ game: () => placed, heard: () => heard });
paletteWith({
  state: () => ({ ...builder, undoable: !!undo }),
  undo: () => !!undo && (void putBack(undo), true),
  hold,
});
/** Opens a sheet on the stack (or pops back to it); the first remembers the focus to return. */
export function open(id: string) {
  show(opened(builder, id), id);
}
stack.swap = (id) => show(swapped(builder, id), id);
function show(next: Builder, id: string) {
  if (bare()) opens();
  if (wideNow && PLACES.includes(id)) toTab(id); // its title takes no focus
  if (id === 'checks') unrefuse();
  visited(id);
  set(next);
  redrawStrip();
  shut();
}
/** No sheet is open: only the page, or the page and a place beside it. */
const bare = () => shown(builder, wideNow).every((id) => wideNow && PLACES.includes(id));
/** Close (a phone's): every sheet, back to the page, the focus where it was before the first opened. */
function close() {
  set(cleared(builder));
  redrawStrip();
  refocus();
}
/** Back: closes the top sheet (or `id`), or shows its kind's step back; the last returns the focus. */
function back(id?: string) {
  const prev = !id && stepBack(builder.sheets?.at(-1) ?? '');
  if (prev) return stack.swap(prev);
  set(closed(builder, id));
  redrawStrip();
  if (bare()) refocus(shown(builder, wideNow)[0]); // else the title of the sheet left on top takes it
}
const around = {
  ways: (map: ReactNode) => (builder.on ? ways(map, placed?.here()) : undefined),
  after: (id: string) => (builder.on ? after(id) : undefined),
  under: (ids?: string[]) => (builder.on ? under(ids) : undefined),
  thing: (id: string) => (builder.on ? onItsPage(id) : undefined),
  reopen: () => (builder.on ? wasOn() : undefined),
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
    pencil: (_, key) => titled(placed, open, key),
    title: (shown) => {
      const key = titleOf(shown);
      return key ? { key, after: ghostLines(open, ghostSheet) } : undefined;
    },
    icons: (key, words) => icons(placed, key, words),
    scene: sceneLine,
  });
  builder = restored(localStorage);
  void kept<Wrote | Gesture>(book.api, KEPT).then((w) => w && builder.on && !undo && showUndo(w));
  mapped = () => (redrawStrip(), book.redraw());
  story(api, mapped, back, open);
  addEventListener('pagehide', hold.leave);
  land(); // a line whose box was not drawn yet when the page reloaded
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
 * sheets to show its field, unless wide (the pane covers no page). */
sheets.checks = {
  title: () => badge(heard, strip.drawn, notSaved()),
  body: () =>
    checked(heard, api!, () => !wideNow && set({ ...builder, sheets: undefined }), redrawStrip),
};
addWith({ stack: () => builder.sheets, more: () => open('contents') });
Object.assign(TABS, { contents: CONTENTS.contents, map: MAP.map, checks: count({}) });
/** The places' tabs: the one at the pane's foot is chosen. Its own press comes back to it from the sheets over it,
 * and on a phone, once there, shuts it; beside the page, once there, it does nothing. */
const tabs = (ids: string[]) =>
  PLACES.map((id) => {
    const unsaved = id === 'checks' && !!notSaved();
    const label = id === 'checks' ? count(heard, notSaved()) : TABS[id]!;
    const press = () => (ids.length > 1 || ids[0] !== id ? open(id) : wideNow || back(id));
    const weight = unsaved ? 'alarm' : 'tab';
    const tab = act(label, press, undefined, id, ids[0] === id, undefined, weight);
    return cloneElement(tab, tabRef(id) as object);
  });
const top = () => builder.sheets?.at(-1);
const flip = (id: string) => (top() === id ? back(id) : open(id));
const add = () =>
  act(ADD.add, () => flip('add'), top() === 'add', ADD.add, undefined, undefined, 'tab');
const scrolled = (id: string, y: number) => set({ ...builder, at: { ...builder.at, [id]: y } });
/** The pane beside the page from WIDE. Narrowed, a place alone there gives the page back, its focus to its tab. */
function useWide() {
  const spine = useSpine();
  if (wideNow && !spine && builder.on && bare()) {
    toTab(shown(builder, true)[0]!);
    set(cleared(builder));
  }
  wideNow = !!spine;
  roomy(wideNow);
  return builder.on ? spine : undefined;
}
/** The news line: there while Build is on, else only with something to say. */
function newsLine(style?: object) {
  const status = heard.held && heard.pending && !running() ? WORDS.held : busy(working());
  const told = [
    builder.on && playing(top() === 'play', () => flip('play')),
    builder.on && lastGood(heard),
    chip(),
    (builder.on || status) && warn(status), // empty too: a live region is read only when it was there before
    notBack && warn(RECENT.notUndone(notBack.file)),
    ...[stopped, strip.note].map((t) => t && warn(t)),
  ];
  return builder.on || told.some(Boolean) ? news(style, ...told) : null;
}
/** The strip at `size.touch`: over the page Build, Add and, when wide, the news; over the pane Project, Map and
 * Checks; Undo at the right end. */
const bar = (spine: number | undefined, ids: string[], flip: () => void) => (
  <View style={spine ? WIDEBAR : BAR}>
    {over(spine, buildSwitch(builder.on, flip), builder.on && add(), spine && newsLine(BESIDE))}
    {builder.on && tabs(ids)}
    {undo || !notBack
      ? undoing(undo && WORDS.undo(undo), () => void putBack(undo!))
      : undoing(WORDS.source, openBack)}
  </View>
);
/** Build's chrome round the Book, `children`: the strip, the news, the page and its pane. */
export function Strip({ children }: { children: ReactNode }) {
  const [, redraw] = useState({});
  redrawStrip = strip.redraw = () => redraw({});
  const spine = useWide();
  const change = (next: Builder) => (set(next), unsee(), redraw({}), shut());
  const ids = builder.on ? shown(builder, !!spine) : [];
  return (
    <View style={{ flex: 1 }} /* mutate-skip: layout */>
      {bar(spine, ids, () => (builder.on && leave(), change(toggled(builder))))}
      {!spine && newsLine(ids.length ? ABOVE : undefined)}
      <Notice placed={placed} room={builder.room} />
      <View style={{ flex: 1, flexDirection: 'row' }} /* mutate-skip: layout */>
        <View
          style={page(working(), spine)} /* the Book keeps its place as sheets open */
          testID="loka-book" /* page.ts reads the page's palette under it */
        >
          {children}
        </View>
        {ids.length && parts(ids.at(-1)!)[0] ? (
          <Frame
            ids={ids}
            at={builder.at}
            wide={!!spine}
            scrolled={scrolled}
            back={() => back()}
            close={close}
            foot={walking(ids.at(-1)!) && <Onward todos={missing(heard, api!, redrawStrip)} />}
          />
        ) : null}
      </View>
    </View>
  );
}

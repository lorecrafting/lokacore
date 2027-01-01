// size: allow 373, the chrome: the strip, the sheet host and the seam are one closure over the builder state
// Build mode's chrome (docs/system/book-ui.md#author-mode; slice 1.2): the Build toggle and strip,
// the sheet host, auto-hold. Only the author preview requires it (author/seam.test.ts: `BUILD`).
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import type { Walk } from '../../book/Text.tsx';
import { loads, type Message } from '../live.ts';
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
  isPage,
  keep,
  laid,
  opened,
  PLACES,
  restored,
  swapped,
  toggled,
  uncovered,
  type Builder,
} from './build.ts';
import { needed } from './given.ts';
import { known, unheard } from './known.ts';
import { story, titleOf } from './room.tsx';
import { ways } from './ways.tsx';
import { chip, seeWith, unsee, type Game } from './seeas.tsx';
import { icons, sceneLine, titled } from './talk.tsx';
import { beside, goBack, itsTitle, onItsPage, pageName, reveal, still, under } from './here.tsx';
import { adding, CONTENTS } from './contents.tsx';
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
import { compiled, io, left, onSaved, onWrite, run, running, working } from './roomedit.tsx';
import { checked, mends, missing, reheard, unrefuse } from './checks.tsx';
import { landed } from './landed.ts';
import { land, Onward, walking } from './onward.tsx';
import { act, Frame, parts, TABS, sheets, stack, stepBack } from './sheet.tsx';
import { ASIDE, COLUMN, roomy, useWide } from './pane.tsx';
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
export { oncePaused } from './hold.ts';
import type { api as fetched } from './page.ts';
import {
  before,
  forgetAll,
  keepLast,
  restored as restoredUndo,
  setBehind,
  type Done,
} from './undos.ts';
import { plays, world } from './formwrite.ts';
import { back as backIn } from './back.ts';
import { hold } from './hold.ts';
import { opens, refocus, tabbed, toTab } from './focus.ts';
import { lastRefusal, NEWS, refusal } from './refused.tsx';
export { tagged } from '../prose_rules.ts';
export { Unbroken } from './unbroken.tsx';
const WORDS = {
  held: 'The page updates when you leave this box', // builder word (audit F2.6): a Hold with writes waiting
  paused: 'Updates paused', // builder word (loka-mgcff.29): the same, and leaving the box would not end it
  undo: (w: Done) => `Undo ${'ids' in w ? (w.what ?? '') : RECENT.edit}`.trim(), // a Book line's: Recent's word
  source: 'Open source',
};
let builder: Builder = { on: false };
let heard: Message & Said = { text: {}, said: [] };
let api: Hooks['api'] | undefined;
let undo: Done | undefined; // the last write (a field's, or a sheet's gesture), until the next or leaving Build
let notBack: Wrote | undefined; // a refused put-back
let redrawStrip = () => {};
let mapped = () => {}; // the map has come: the strip and the Book's pencil draw again
let wideNow = false; // the last Strip drew the pane beside the page
/** What the keep-my-place notice reads and does; panel.tsx hands it in per game. */
export type Place = Game & {
  place: () => { steps: Step[]; refused?: number; checkpoint?: Step[] };
  drop: () => void;
  back: () => void;
  startIn: (room: string) => void;
  goTo: (room: string) => string;
} & NonNullable<ReturnType<Play['game']>>; // the playtest page's paths
let placed: Place | undefined;
export const place = (p: Place) => void ((placed = p), seeWith(p, () => mapped()), startPinned(p));
/** To `room`, in sight of it on a wide window; what the playtest lost by it, if anything, is said on the strip. */
const goTo = (room: string) => {
  if (wideNow) set(uncovered(builder));
  strip.note = placed?.goTo(room) ?? '';
  redrawStrip();
};
mapSheet({ go: goTo, here: (known.here = () => placed?.here()) });
storySheet(goTo);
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
  // the Book's page is its own: what stands over it and beside it shuts, so the press is seen to do something
  if (wideNow && id === `room:${known.here()}`) {
    const [foot] = builder.sheets ?? [];
    set(cleared(builder));
    redrawStrip();
    return foot ? refocus(foot) : undefined; // what was pressed is gone with them
  }
  show(opened(builder, id, wideNow), id);
}
stack.swap = (id) => show(swapped(builder, id), id);
function show(next: Builder, id: string) {
  if (!unheard(strip.note)) strip.note = '';
  if (bare()) opens();
  if (wideNow && PLACES.includes(id)) toTab(id); // its title takes no focus
  if (id === 'checks') unrefuse();
  visited(id);
  set(next);
  redrawStrip();
  shut();
}
/** Whether a sheet stands over the Book's page. */
const covered = () => builder.on && !!(wideNow ? laid(builder.sheets ?? []).over : top());
/** No sheet is open over the Book's page: only it, or it and what stands beside it. */
const bare = () => (builder.sheets ?? []).every((id) => wideNow && !isPage(id));
/** Close: back to the Book's page, the focus where it was before the first opened; on a wide window what stands beside it stays. */
function close() {
  const [foot] = builder.sheets ?? [];
  set(wideNow && isPage(builder.sheets?.at(-1)) ? uncovered(builder) : cleared(builder));
  redrawStrip();
  refocus(foot);
}
/** Back: closes the top sheet (or `id`), or shows its kind's step back; the last returns the focus. */
function back(id?: string) {
  const prev = !id && stepBack(builder.sheets?.at(-1) ?? '');
  if (prev) return stack.swap(prev);
  const [foot] = builder.sheets ?? [];
  set(closed(builder, id));
  redrawStrip();
  if (bare()) refocus(foot); // else the title of the sheet left on top takes it
}
const around = {
  ways: (map: ReactNode, walk: Walk) => (builder.on ? ways(map, placed?.here(), walk) : undefined),
  beside: (ids: string[]) => (builder.on ? beside(ids) : undefined),
  under: (ids?: string[]) => (builder.on ? under(ids) : undefined),
  thing: (id: string) => (builder.on ? onItsPage(id) : undefined),
  reopen: () => goBack(builder.on),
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
    wrote,
    unsee,
    pencil: (_, key) => titled(placed, open, key),
    title: (shown, thing) => (thing ? undefined : titleOf(shown)) ?? itsTitle(shown),
    reveal,
    icons: (key, words) => icons(placed, key, words),
    scene: sceneLine,
  });
  builder = restored(localStorage);
  void restoredUndo(book.api).then((w) => w && builder.on && !undo && showUndo(w));
  mapped = () => (landed(), redrawStrip(), book.redraw());
  story(api, mapped, back, open);
  addEventListener('pagehide', hold.leave);
  // a page over the Book's: its walk keys (book/Footer.tsx, on the window) would move a player no one sees
  globalThis.document?.addEventListener?.('keydown', (e) => {
    if (/^(Arrow|Page)/.test(e.key) && covered()) e.stopPropagation();
  });
  backIn();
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
  if (next.sheets?.at(-1) !== builder.sheets?.at(-1)) left(); // a refusal is of the page it was made on (final review F23)
  builder = next;
  keep(localStorage, next);
};
/** A field saved: its Undo chip until the next write or leaving Build, and the room Start in this room goes back to. */
function wrote(w: Done) {
  unsee();
  const room = placed?.here();
  set({ ...builder, ...(room && { room }) });
  notBack = undefined;
  showUndo(w);
}
/** The Undo chip for `w`, kept so the reload a structural compile brings shows it on. */
function showUndo(w: Done) {
  if (undo) setBehind(undo); // a line's write puts no chip away first, as a sheet's does (onWrite)
  keepLast((undo = w));
  redrawStrip();
}
const forget = () => (setBehind(undo), (undo = undefined));
const leave = () => (forgetAll(), (undo = undefined));
async function putBack(w: Done) {
  if ('ids' in w && running()) return; // a gesture still writing: the chip stays for a later press
  forget();
  toTab('add'); // the chip goes, and the focus with it
  redrawStrip();
  // the chip's own ids, not the editor's newest: after a reload the editor's journal is gone
  if ('ids' in w) {
    unborn();
    const ok = await run(() => putBackIds(io, [...w.ids]));
    return ok ? backFrom(w) : redrawStrip();
  }
  const undone = io.post('undo', { id: w.id, key: w.key, words: w.words }); // io: it dims under Building… too
  const { ok } = await undone.catch(() => ({ ok: false })); // the server down: not undone, said so
  notBack = ok ? undefined : w;
  return ok ? backFrom(w) : redrawStrip();
}
/** `w` taken back: the chip is the write before it. */
async function backFrom(w: Done) {
  redrawStrip();
  const last = api && (await before(api, w));
  if (last && !undo) showUndo(last); // else one was written since
}
const openBack = () => void api!('/open', { key: notBack!.key, words: notBack!.words });
/** Checks, titled with each kind's count: each row goes to its line; one on this page closes the
 * sheets to show its field, unless wide (the pane covers no page). */
sheets.checks = {
  title: () => badge(needed(heard), strip.drawn, notSaved(), mends(heard)),
  body: () =>
    checked(heard, api!, () => set(wideNow ? uncovered(builder) : cleared(builder)), redrawStrip),
};
known.sheets = () => builder.sheets ?? [];
addWith(adding);
Object.assign(TABS, { contents: CONTENTS.contents, map: MAP.map, checks: count({}) });
/** The places' tabs: the one open is chosen. Its own press shuts it where it is in sight, else comes back to it from the
 * sheets over it. */
const tabs = (ids: string[]) =>
  PLACES.map((id) => {
    const unsaved = id === 'checks' && !!notSaved();
    const label = id === 'checks' ? count(needed(heard), notSaved(), mends(heard)) : TABS[id]!;
    const press = () => ((wideNow ? laid(ids).beside : ids.at(-1)) === id ? back(id) : open(id));
    const weight = unsaved ? 'alarm' : 'tab';
    return tabbed(id, act(label, press, undefined, id, ids.includes(id), undefined, weight));
  });
const top = () => builder.sheets?.at(-1);
const flip = (id: string) => (top() === id ? back(id) : open(id));
const add = () =>
  tabbed('add', act(ADD.add, () => flip('add'), top() === 'add', ADD.add, undefined, undefined, 'tab')); // prettier-ignore
const scrolled = (id: string, y: number) => set({ ...builder, at: { ...builder.at, [id]: y } });
/** The pane stands beside the page from WIDE. */
function useWideNow() {
  wideNow = useWide();
  roomy(wideNow);
  return builder.on && wideNow;
}
/** A write or its compile is on its way, or the page still plays the game before it: its reload waits for the author to pause. */
const coming = () => working() || !loads(heard.sha256);
/** The news line: there while Build is on, else only with something to say. */
function newsLine(style?: object) {
  const typed = heard.held && heard.pending && !running();
  const status = typed ? (hold.paused() ? WORDS.paused : WORDS.held) : busy(coming());
  const told = [
    builder.on && playing(top() === 'play', () => flip('play')),
    builder.on && lastGood(heard),
    chip(),
    (builder.on || status) && warn(status), // empty too: a live region is read only when it was there before
    notBack && warn(RECENT.notUndone(notBack.file)),
    builder.on && refusal(NEWS),
    strip.note && !lastRefusal().why.includes(strip.note) && warn(strip.note), // said once
  ];
  return builder.on || told.some(Boolean) ? news(style, ...told) : null;
}
const undoes = () =>
  undo || !notBack
    ? undoing(undo && WORDS.undo(undo), () => void putBack(undo!), wideNow ? undefined : 'Undo')
    : undoing(WORDS.source, openBack);
const aside = () => [newsLine(BESIDE), undoes()];
/** The strip at `size.touch`: Build and Add; when wide the news and Undo, then Project, Map and Checks at the right end, so
 * nothing that comes or goes moves them; on a phone Undo is last. */
const bar = (wide: boolean, ids: string[], flip: () => void) => (
  <View style={wide ? WIDEBAR : BAR}>
    {over(wide, buildSwitch(builder.on, flip), builder.on && add(), wide && aside())}
    {builder.on && tabs(ids)}
    {!wide && undoes()}
  </View>
);
/** Build's chrome round the Book, `children`: the strip, the news, the page and its pane. */
export function Strip({ children }: { children: ReactNode }) {
  const [, redraw] = useState({});
  redrawStrip = strip.redraw = () => redraw({});
  const wide = useWideNow();
  const change = (next: Builder) => (set(next), unsee(), redraw({}), shut());
  const ids = ((builder.on && builder.sheets) || []).filter((id) => parts(id)[0]);
  const { over, beside } = wide ? laid(ids) : { over: ids.at(-1) };
  const frame = (id: string, where?: 'over' | 'beside') => (
    <Frame
      {...{ id, scrolled, close, at: builder.at, wide: where, page: pageName() }}
      under={ids.slice(0, ids.indexOf(id)).findLast((x) => !where || isPage(x) === isPage(id))}
      back={() => back(id === ids.at(-1) ? undefined : id)}
      foot={walking(id) && <Onward todos={missing(heard, api!, redrawStrip)} />}
    />
  );
  return (
    <View style={{ flex: 1 }} /* mutate-skip: layout */>
      {bar(wide, ids, () => (builder.on && leave(), change(toggled(builder))))}
      {!wide && newsLine(ids.length ? ABOVE : undefined)}
      <Notice placed={placed} room={builder.room} />
      <View style={{ flex: 1, flexDirection: 'row' }} /* mutate-skip: layout */>
        {wide && <View key="margin" style={ASIDE} />}
        <View key="page" style={wide ? { width: COLUMN } : { flex: 1 }}>
          <View
            {...({ inert: !!over, dataSet: { spot: 'book' } } as object)} // under it, no press, key or screen reader reaches the Book
            style={page(coming())} /* the Book keeps its place as sheets open */
            testID="loka-book" /* page.ts reads the page's palette under it */
          >
            {children}
          </View>
          {over && frame(over, wide ? 'over' : undefined)}
        </View>
        {beside ? frame(beside, 'beside') : wide && <View style={ASIDE} />}
      </View>
    </View>
  );
}

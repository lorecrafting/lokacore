// Author preview only (`?dev=1` on the web dev cartridge; never the pinned save): my place for Build
// (clock, checkpoints, cheats, each line's source; docs/system/cartridge.md#author-preview) and live.ts's
// text overlay, all through the kernel's paths: skewed clocks, replayed `invoke`.
import { useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';
import type { localSession } from '../../authority/local-story/session';
import chapter from '../../../protocol/fixtures/toolbox_showcase_hash.json';
import { behind, listen, overlay, type Message } from './live.ts';
import { advanced, dropRest, recording, replay, steps, type Place, type Step } from './place.ts';
import { sendCheat, type Cheat } from './cheat.ts';
import { factRows, roomKey, shown, type Canon } from './shown.ts';
import { worded } from '../book/words.ts';
import { bind, clicked, lost, nextPage, wordsIn } from './prose_rules.ts';

export { frozenClock } from './place.ts';

export type Opened = NonNullable<ReturnType<ReturnType<typeof localSession>['game']>>;
/** words -> text key, filled as the Book resolves text, so a clicked line names its source. */
const seen = new Map<string, string>();
const said = new Map<string, string>(); // text key -> its words before binding, as the source has them
export const devClock =
  process.env.EXPO_PUBLIC_LOKA_DEV_CARTRIDGE === '1' &&
  Platform.OS === 'web' &&
  new URLSearchParams(location.search).get('dev') === '1';
// the builder (its Book seam in book/Text.tsx, the Build strip), required behind the same gate
const build: typeof import('./build/Build.tsx') | undefined =
  process.env.EXPO_PUBLIC_LOKA_DEV_CARTRIDGE === '1' ? require('./build/Build.tsx') : undefined;
/** The Build strip App draws above the Book in the author preview; undefined elsewhere. */
export const Building = devClock ? build?.Strip : undefined;
/** Its net under the Book (build/unbroken.tsx), likewise. */
export const Unbroken = devClock ? build?.Unbroken : undefined;
// Lazy: App.tsx imports this module in a release too, which must not parse the chapter for it.
type Manifest = { id: string; version: string; title: string; time_policy?: { rate: number } };
type Parsed = Canon & { manifest: Manifest };
let parsed: Parsed | undefined;
const canon = () => (parsed ??= JSON.parse(chapter.canonical) as Parsed);
let redrawBook = () => {}; // the mounted App's, once useAuthorPanel runs
if (devClock) {
  const world = canon().manifest.id;
  build?.install({ seen, said, redraw: () => redrawBook(), api: build.api, world });
  worded.note = (words, key) => bind(seen, words, key); // a line as shown, bound too
  worded.made = new Map(); // an open conversation re-words its lines from the overlay (loka-wfrgk.19)
}
const g = globalThis as { loka_dev_skew?: number }; // ms the dev clock has moved both host clocks
export const skew = () => g.loka_dev_skew ?? 0;

// Inputs saved per artifact hash in localStorage; replayed once on a reload into another artifact.
const PLACE = 'loka-place';
function saved(): Place | undefined {
  try {
    const p = JSON.parse(localStorage.getItem(PLACE) ?? 'null') as Place | null;
    if (p && typeof p.hash === 'string' && Array.isArray(p.steps)) return p;
  } catch {} // a stale or hand-edited value is forgotten, not fatal to the Book
}
const place: Place = (devClock && saved()) || { hash: chapter.sha256, steps: [] };
let placeNote = '';
let refused: number | undefined; // the step a replay was refused at, which Build can drop
const savePlace = () => localStorage.setItem(PLACE, JSON.stringify(place));
const keep = (step: Step) => {
  if (place.hash !== chapter.sha256) return; // a broken path waits for the edit that mends it
  place.steps.push(step);
  savePlace();
};
export const resetPlace = () => {
  place.hash = chapter.sha256;
  place.steps = [];
  delete place.stopped;
  refused = undefined;
  placeNote = '';
  savePlace();
};
/** At page load: a path due a replay gets a fresh game. `renewed`: the one dev save, pinned to another
 * edit (an undo included), was just started over, so every path replays. */
export function bootPlace(
  session: {
    game(): Opened | undefined;
    startOver(): string | undefined;
  },
  renewed = false,
) {
  if (renewed) return restorePlace(session.game(), true);
  const due = place.hash !== chapter.sha256 && place.stopped?.hash !== chapter.sha256;
  const why = due && session.game() ? session.startOver() : undefined; // no game: a save that did not open stays as evidence
  if (why) placeNote = `Place: not replayed (${why}); this is the old save.`;
  else restorePlace(session.game());
}
export function restorePlace(game: Opened | undefined, renewed = false) {
  if (!game) return;
  if (!renewed && place.hash === chapter.sha256) {
    // an edit undone: a stop recorded for that edit no longer describes the path
    delete place.stopped;
    return savePlace();
  }
  if (!renewed && place.stopped?.hash === chapter.sha256) {
    // this save holds the path up to the stop: replaying would re-send those steps
    ({ at: refused, note: placeNote } = place.stopped);
    return;
  }
  let outcome: ReturnType<typeof replay>;
  try {
    outcome = replay(
      place.steps,
      game,
      (ms) => {
        g.loka_dev_skew = skew() + ms;
      },
      canon().manifest.time_policy?.rate,
    );
  } catch (e) {
    // a hand-edited checkpoint or stale place with a malformed step must not stop the boot
    outcome = { done: 0, failed: `malformed step (${(e as Error).message})` };
  }
  const { done, failed } = outcome;
  if (failed) {
    refused = outcome.refused && done;
    placeNote = `Place: ${failed}; stopped after ${done} of ${steps(place.steps.length)}. Fix the edit, or Start over to record again.`;
    console.warn(placeNote);
    place.stopped = { hash: chapter.sha256, at: refused, note: placeNote };
    savePlace();
    return;
  }
  placeNote = `Place: replayed ${steps(done)} on load`;
  place.hash = chapter.sha256;
  delete place.stopped;
  savePlace();
}
const recorded = new WeakMap<Opened, Opened>(); // one wrapper per game, so the Book sees one identity
/** In the author preview, the game with every accepted input recorded; elsewhere the game itself. */
export function played(game: Opened | undefined) {
  if (!devClock || !game) return game;
  if (!recorded.has(game))
    recorded.set(game, {
      ...game,
      text: (asked) => {
        const key = build?.drawn(asked) ?? asked; // Preview as: a variant's words, bound as its own
        const words = overlay[key] ?? game.text(key);
        const shown = build?.tagged(key, words) ?? words; // two `~` lines show apart
        bind(seen, shown, key);
        said.set(key, words);
        return shown;
      },
      invoke: recording(game, keep),
    });
  return recorded.get(game)!;
}

// Moves both host clocks forward by game minutes at the cartridge's rate, so the kernel's own
// elapsed path delivers the time (none before D11 selection).
function advance(minutes: number, game: Opened) {
  const rate = canon().manifest.time_policy?.rate;
  if (!rate) placeNote = 'This world has no clock (no time_policy); there is no time to advance.';
  if (!rate || !Number.isSafeInteger(minutes) || minutes <= 0) return;
  const ms = Math.ceil((minutes * 60_000) / rate);
  const stopped = advanced(ms, (by) => (g.loka_dev_skew = skew() + by), game, keep, rate);
  if (stopped) placeNote = stopped;
}

// placeholder words
const RESTARTED = 'The playtest started again: the player could not leave where they were.';
type Tools = {
  redraw: (next: object) => void;
  session: { game: () => Opened | undefined };
  startOver: () => unknown;
};
// Jumping to a checkpoint starts the game over and replays the file's steps (Build fetched them).
function jumpTo(steps: Step[], { session, startOver }: Tools, checkpoint = place.checkpoint) {
  const before = session.game();
  startOver();
  const game = session.game();
  if (!game || game === before) return; // a refused start over keeps this game and its place
  place.hash = ''; // not this artifact's path yet: restorePlace replays it
  place.steps = [...steps]; // its own list: a recorded step must not grow the checkpoint it came from
  place.checkpoint = checkpoint; // Back to checkpoint (the Build strip) replays it
  restorePlace(game);
}

// The Book's state as the notebook's readers show it (build/reading.tsx).
const stateOf = (game: Opened) => ({
  // The words a collision cost, and whether the page draws them now: `onPage` is what decides
  // whether clearing `seen` per render would be enough (docs/rnd/line-key-binding-2026-11-15.md).
  lost: [...lost].map(([words, keys]) => ({
    words,
    keys: [...keys],
    onPage: [...document.querySelectorAll('[dir="auto"]')].some((el) => wordsIn(el) === words),
  })),
  hash: chapter.sha256,
  title: canon().manifest.title,
  placeNote,
  refused,
  steps: place.steps,
  facts: factRows(game.facts(), canon().facts),
  shown: shown(game.view().view, played(game)!.text, canon(), game.entityIds(), game.roomIds()),
});
// Alt-click (Option-click) on a Book line opens its source in the owner's editor (build/source.ts).
const onClick = (e: MouseEvent) => {
  build?.altClick(e, clicked(seen, said, wordsIn(e.target as HTMLElement)));
};
// Through `played`, so an accepted cheat is a recorded step `bin/loka check` replays.
const askCheat = (game: Opened, cheat: Cheat) =>
  (placeNote = sendCheat(played(game)!, cheat, canon().manifest, place.stopped?.note));
const heard = (message: Message) => build?.hear(message);
const loaded = { sha256: chapter.sha256, at: Date.now() }; // this Book's load (timings.ts loadOf)
const placeHooks = (game: Opened, latest: { current: Tools }) => ({
  ...{ game, canon, loaded, state: () => stateOf(game) }, // ghost lines', Preview as's, Timing's, readers'
  place: () => ({
    steps: place.steps,
    refused,
    stopped: !!place.stopped,
    checkpoint: place.checkpoint,
  }),
  jump: (steps: Step[]) => jumpTo(steps, latest.current, steps),
  advance: (minutes: number) => ((placeNote = ''), advance(minutes, game), placeNote),
  cheat: (cheat: Cheat) => (placeNote = sendCheat(played(game)!, cheat, canon().manifest)),
  here: () => roomKey(game.roomIds(), game.view().view.place.id),
  undoStep: () => jumpTo(dropRest(place.steps, place.steps.length - 1), latest.current),
  drop: () => refused !== undefined && jumpTo(dropRest(place.steps, refused), latest.current),
  back: () => jumpTo(place.checkpoint ?? [], latest.current),
  again: () => void ((placeNote = ''), jumpTo([], latest.current)),
  /** The player put in `room`, pockets and quests kept; only where the game refuses that (a fight, a scene) does it
   * start again there. Returns what to tell the author, '' when they were just moved. */
  goTo: (room: string): string => {
    const why = askCheat(game, { op: 'go_to_room', room });
    if (!why || why === place.stopped?.note) return '';
    const here = roomKey(game.roomIds(), game.view().view.place.id) === room;
    const known = Object.hasOwn((canon() as { rooms?: object }).rooms ?? {}, room);
    if (here || !known) return here ? '' : why;
    latest.current.startOver();
    const fresh = latest.current.session.game();
    if (!fresh || fresh === game) return why;
    return askCheat(fresh, { op: 'go_to_room', room }) || RESTARTED;
  },
  startIn: (room: string) => {
    const before = latest.current.session.game();
    jumpTo([], latest.current);
    const fresh = latest.current.session.game();
    if (fresh && fresh !== before) askCheat(fresh, { op: 'go_to_room', room }); // a refused start over stays put
  },
});
const follow = behind(
  chapter.sha256,
  () => location.reload(),
  () => sessionStorage,
);
/** Runs Build's place hooks, clicked lines and live overlay for `game` while mounted; App calls it only in the author preview. */
export function useAuthorPanel(tools: Tools, game: Opened | undefined) {
  const latest = useRef(tools); // App's closures change per render; the hooks live per game
  latest.current = tools;
  // As App draws, not after: the Book's first pages ask Build which page a reload goes back to.
  useMemo(() => void (devClock && game && build?.place(placeHooks(game, latest))), [game]);
  useEffect(() => {
    if (!devClock || !game) return;
    document.addEventListener('click', onClick, true);
    // Bindings are per page: a wording drawn here must not cost a later page its field.
    const unsubscribe = game.subscribe((u) => (nextPage(seen), build?.updated(u)));
    redrawBook = () => latest.current.redraw({});
    const unlisten = listen((message) => (heard(message), follow(message), redrawBook())); // a text overlay redraws in place
    const stop = build?.start();
    return () => {
      document.removeEventListener('click', onClick, true);
      unsubscribe();
      unlisten();
      stop?.();
    };
  }, [game]);
}

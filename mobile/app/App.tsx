// size: allow 313, the save's spare copy: its files, the copy on hide and the press that plays on (loka-zdq12.10)
// The Expo app shell (R6 SM, SM2): the book view over the real local authority and
// expo-sqlite, or the screen for a save that does not open. The shell owns every phone-only API
// (SQLite, fonts, Alert, the key-value store) and injects them; the logic is in
// authority/local-story/session.ts, the drawing in book/ and SaveError.tsx.
import { hidePulses, tickPulse } from './clock-tick';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, PixelRatio, Platform, View } from 'react-native';
import { getRandomValues, randomUUID } from 'expo-crypto';
import { useFonts } from 'expo-font';
import {
  deleteDatabaseSync,
  openDatabaseAsync,
  openDatabaseSync,
  type SQLiteDatabase,
} from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import { INSTALLED, KERNEL_ID, localSession } from '../authority/local-story/session';
import type { Db } from '../authority/local-story/store.ts';
import { phoneFiles, webFiles } from './spare-files.ts';
import { webDb } from './sqlite-web.ts';
import Book, { type Shell } from './book/Book.tsx';
import { hint } from './book/model.ts';
import {
  bootPlace,
  Building,
  Unbroken,
  devClock,
  frozenClock,
  played,
  reload,
  resetPlace,
  skew,
  useAuthorPanel,
} from './author/panel.tsx';
import { effectStores, pageLight, readingSize } from './book/reading.ts';
import { LABEL } from './book/labels.ts';
import { locked } from './book/words.ts';
import chapter from '../../protocol/fixtures/toolbox_showcase_hash.json';
import carries from './carries.json'; // the older releases this one opens the saves of (docs/system/save.md)
import { SaveError } from './SaveError';

// The bundled fonts (OFL, book/fonts/OFL-*.txt); the shell loads them, the renderer only names them.
export const fonts = {
  IMFellEnglish: require('./book/fonts/IMFellEnglish.ttf'),
  IMFellEnglishSC: require('./book/fonts/IMFellEnglishSC.ttf'),
  EBGaramond: require('./book/fonts/EBGaramond.ttf'),
};

// Opened once per process, kept on globalThis so a Fast Refresh does not open a second handle
// (mobile lessons: a second handle on the same file crashes). A new file name: a save from before
// R6 S3a has no identity row, so it would open as corrupt. Start over closes the handle before it
// deletes the file (expo refuses to delete an open database).
// deleteDatabaseSync leaves a -journal; SQLite discards one beside a new, empty file.
// The bundled chapter is the toolbox showcase (retired chapter: docs/decisions/owner-decision-retire-first-chapter-2026-10-21.md). One fixed
// save name: web keeps a storage slot per file, so after a content change or a kernel_api bump the pinned-release
// refusal offers Start over; earlier chapters' saves stay untouched.
// ponytail: no story picker until the approved release needs one.
// The author preview (metro.config.js) keeps one save per kernel_api and clock, never the release save: the
// browser keeps a pool file for each save for good, so a save per edit would pile up (loka-wfrgk.58). A
// dev save pinned to another edit starts over (its file and trace stay) and the place replays.
const devCartridge = process.env.EXPO_PUBLIC_LOKA_DEV_CARTRIDGE === '1';
if (devCartridge && !__DEV__) throw new Error('a release build must bundle the pinned chapter');
const NAME = devCartridge
  ? `loka-dev${devClock ? '-frozen' : ''}-${INSTALLED.kernel_api}.db` // two clocks never share a save
  : 'loka-showcase.db';
// The build's kernel version (ADR-075 §3): the commit metro.config.js stamped, always -dirty in a
// development bundle (it can change after the stamp); no stamp: the zero commit, -dirty.
const commit = process.env.EXPO_PUBLIC_KERNEL_COMMIT ?? `${'0'.repeat(40)}-dirty`;
const kernel_version = `${KERNEL_ID}@${commit}${__DEV__ && !commit.endsWith('-dirty') ? '-dirty' : ''}`;
let db: SQLiteDatabase | undefined;
const g = globalThis as {
  loka_session?: ReturnType<typeof localSession>;
  loka_web_opening?: Promise<ReturnType<typeof localSession>>;
  loka_clock_cleanup?: () => void;
  loka_dev_hash?: string;
};
// An edited cartridge replaces the open game: the cached session still plays the old one.
if (
  devCartridge &&
  Platform.OS === 'web' &&
  (g.loka_dev_hash ??= chapter.sha256) !== chapter.sha256
)
  reload();
const close = () => {
  db?.closeSync();
  db = undefined;
};
const createSession = (open: () => Db) =>
  (g.loka_session ??= localSession(
    open,
    () => {
      close();
      deleteDatabaseSync(NAME);
    },
    { ...chapter, carries },
    // Each NEW decision's kernel.decision_latency (11 §13), on the iPhone (Android descoped): select
    // the actual platform before Android evidence resumes.
    {
      newId: randomUUID,
      latency:
        Platform.OS === 'web' ? undefined : { host: 'hermes_ios', now: () => performance.now() },
      kernel_version,
      // The author preview plays the one seed and frozen clock of `bin/loka check` (no random: the
      // template world); only its dev clock can move them, so any other dev build keeps real time.
      ...(devClock
        ? { time: frozenClock(skew), dev: true } // mutate-skip: preview host wiring; the gate is pinned in dev-cheats.test
        : {
            random: getRandomValues,
            time: { wall: () => Date.now(), monotonic: () => performance.now() },
          }),
    },
    // No spare copy of the author preview's save.
    devCartridge
      ? undefined
      : (Platform.OS === 'web' ? webFiles : phoneFiles)(NAME, { held: () => db, close }),
  ));
let session = g.loka_session;
if (Platform.OS !== 'web') session ??= createSession(() => (db = openDatabaseSync(NAME)));

// Start over destroys the save: it asks first (10 §31). A fresh book keeps the hints and settings held here.
const shell: Shell = {
  confirm: (go) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`${LABEL.startOverAsk} ${LABEL.startOverLoses}`)) go();
    } else
      Alert.alert(LABEL.startOverAsk, LABEL.startOverLoses, [
        { text: LABEL.cancel, style: 'cancel' },
        { text: LABEL.startOver, style: 'destructive', onPress: go },
      ]);
  },
  learned: hint(Storage, 'hint.learned'),
  openLink: (url) => void Linking.openURL(url).catch(() => {}), // it cannot open: the page stays
  reading: { ...readingSize(Storage, 'reading.size'), fontScale: () => PixelRatio.getFontScale() },
  light: pageLight(Storage, 'page.light'),
  effects: effectStores(Storage),
};

type Clock = {
  game: NonNullable<ReturnType<ReturnType<typeof localSession>['game']>>;
  active: boolean;
  draining: boolean;
  booked: boolean; // the Book has subscribed, so it sees the catch-up (away recap, book-ui.md)
  timer?: ReturnType<typeof setTimeout>;
  ticked?: number;
  stalled?: boolean;
  cleanup: () => void;
};
const current = (c: Clock) => session?.game() === c.game && g.loka_clock_cleanup === c.cleanup;
function cancel(c: Clock) {
  if (c.timer !== undefined) clearTimeout(c.timer);
  c.timer = undefined;
}
function schedule(c: Clock, delay = 0) {
  if (!current(c) || !c.active || c.timer !== undefined) return;
  c.timer = setTimeout(() => tick(c), delay);
}
function tick(c: Clock) {
  c.timer = undefined;
  if (!current(c) || !c.active) return;
  const held = c.game.pendingInvocation(),
    draining = c.draining;
  const status = c.game.pulse(tickPulse(c, performance.now()));
  if (!current(c) || !c.active) return;
  if (status.kind !== 'ready' && status.kind !== 'catching_up') return cancel(c);
  c.draining = status.kind === 'catching_up';
  schedule(c, c.draining || draining || held ? 0 : 250);
}
function resume(c: Clock) {
  if (!current(c) || !c.active || !c.booked) return;
  c.ticked = performance.now(); // a stall before the first tick must still read as one
  const status = c.game.pulse('resume');
  if (!current(c) || !c.active) return;
  c.draining = status.kind === 'catching_up';
  if (status.kind === 'ready' || c.draining) schedule(c);
  else cancel(c);
}
function transition(c: Clock, active: boolean) {
  if (!current(c) || c.active === active) return;
  const hide = hidePulses(c, performance.now());
  c.active = active;
  c.draining = false;
  c.ticked = undefined; // this transition's own pulse settles the gap
  c.stalled = false;
  cancel(c);
  if (active) return resume(c);
  for (const pulse of hide) if (current(c)) c.game.pulse(pulse);
  if (current(c)) session!.copy(); // after the pause is saved
}

type Recovery = { notify?: (healthy: boolean) => void; booked?: boolean; onBooked?: () => void };
// The Book's shell, telling the clock when the Book is healthy again and when it has subscribed.
const shellFor = (recovered: { current: Recovery }): Shell => ({
  ...shell,
  recovered: (healthy) => recovered.current.notify?.(healthy),
  subscribed: (on) => {
    recovered.current.booked = on;
    if (on) recovered.current.onBooked?.();
  },
});
function useElapsed(
  game: ReturnType<ReturnType<typeof localSession>['game']>,
  recovered: { current: Recovery },
) {
  useEffect(() => {
    g.loka_clock_cleanup?.();
    if (!game) return;
    const c: Clock = {
      game,
      active: AppState.currentState === 'active',
      draining: false,
      // Only an authored recap waits: without it (Chapter 1) the clock starts as before.
      booked: !!recovered.current.booked || game.view().view.recap_after === undefined,
      cleanup: () => {},
    };
    const listener = AppState.addEventListener('change', (state) =>
      transition(c, state === 'active'),
    );
    c.cleanup = () => {
      cancel(c);
      listener.remove();
      if (g.loka_clock_cleanup === c.cleanup) g.loka_clock_cleanup = undefined;
      recovered.current.notify = recovered.current.onBooked = undefined;
    };
    g.loka_clock_cleanup = c.cleanup;
    recovered.current.notify = (healthy) => {
      if (healthy) schedule(c);
      else cancel(c);
    };
    recovered.current.onBooked = () => {
      if (c.booked) return;
      c.booked = true;
      resume(c);
    };
    resume(c);
    return c.cleanup;
  }, [game]);
}

function useWebSession() {
  const [, redrawBoot] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'web' || session) return;
    // The worker must finish its first WASM/OPFS open before any synchronous save calls.
    g.loka_web_opening ??= openDatabaseAsync(NAME)
      .then((opened) => {
        db = opened;
        return createSession(() => webDb((db ??= openDatabaseSync(NAME))));
      })
      .catch((error) =>
        createSession(() => {
          throw error;
        }),
      );
    let live = true;
    g.loka_web_opening.then((opened) => {
      session = opened;
      const renewed =
        devCartridge && !opened.game() && opened.failed()?.kind === 'pinned_release_missing';
      if (renewed) opened.startOver();
      if (devClock) bootPlace(opened, renewed);
      if (live) redrawBoot((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, []);
  return session;
}

// size: allow 42, the book, the save error with its two ways on, and the preview's Build around either
export default function App() {
  const activeSession = useWebSession();
  const [loaded, fontError] = useFonts(fonts);
  const [starts, setStarts] = useState(0); // a start over opens a fresh book (its log, its pages)
  const [, redraw] = useState({});
  const game = activeSession?.game();
  const recovered = useRef<Recovery>({});
  const [bookShell] = useState(() => shellFor(recovered));
  useElapsed(game, recovered);
  const fresh = (go: () => string | void) => () => {
    const before = activeSession!.game();
    const why = go() ?? undefined;
    // Only a start over (or a spare copy) that replaced the game opens a fresh book; a failed one keeps
    // this book and its log (which says why), so the log must not restart.
    if (activeSession!.game() !== before) {
      if (devClock) resetPlace();
      setStarts((n) => n + 1);
    } else redraw({});
    return why;
  };
  const startOver = fresh(() => activeSession!.startOver());
  useAuthorPanel({ redraw, session: { game: () => activeSession?.game() }, startOver }, game);
  if (!activeSession) return null;
  if (!loaded && !fontError) return null;
  // In the author preview Build stays above a save that did not open: the files are fixed there. Not above one another tab
  // has open: Build edits there, and each would write over the other's words.
  const elsewhere = !game && locked(activeSession.failed()!);
  const book = game ? (
    <Book key={starts} game={played(game)!} shell={bookShell} startOver={startOver} />
  ) : (
    <SaveError
      failed={activeSession.failed()!}
      startOver={() => shell.confirm(startOver)}
      playOn={fresh(() => activeSession.restore())}
      tryAgain={Platform.OS === 'web' ? () => location.reload() : undefined}
      haptics={shell.effects?.haptics?.get()}
      dev={devClock}
    />
  );
  const net = Unbroken && <Unbroken startOver={startOver}>{book}</Unbroken>;
  return Building && !elsewhere ? <Building>{net}</Building> : book;
}

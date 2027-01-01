// The screen for a save that does not open (OFF-07; 10 §32; docs/system/book-ui.md, Chapters, scenes and recovery).
import { useEffect } from 'react';
import { SafeAreaView } from 'react-native';
import { haptic } from './book/haptic';
import { Control, Page } from './book/pages.tsx';
import { Text } from './book/Text.tsx';
import { note, PaletteContext, useFocusRing } from './book/palette.ts';
import { color, type } from './book/tokens.ts';
import { detail, locked } from './book/words.ts';
import type { Failed } from '../packages/game-view/session.ts';
import { LABEL } from './book/labels.ts';

// The web save's worker did not answer in time (Safari, loka-hcnlh.19.2): a reload starts a fresh one.
// ponytail: a timeout a reload cannot clear (a result over 64 MB) offers Try again on every reload.
const retryable = (f: Failed) => locked(f) || /^Sync operation timeout/.test(f.message);
const PLAIN: Record<string, string> = {
  save_corrupt: 'The save is damaged and cannot be read.',
  pinned_release_missing: 'This save was made with a different version of the game.',
  unsupported_save_format:
    'The save was made by a newer version of the app. Update the app to go on.',
  // builder-only placeholder (loka-hcnlh.100.1): the designer words it
  cartridge_error: "The world's files do not build. The save and the files are untouched.",
};

// The spare copy's day (yyyymmdd, save.md), written the reader's own way, and the press that plays on from it.
function Copy(p: { from: number; playOn: () => void }) {
  const [year, month, day] = [
    Math.floor(p.from / 10000),
    Math.floor(p.from / 100) % 100,
    p.from % 100,
  ];
  const words = new Date(year, month - 1, day).toLocaleDateString(undefined, { dateStyle: 'long' });
  return (
    <>
      <Text style={note(color.light, type)}>{LABEL.copyFrom.replace('{day}', words)}</Text>
      <Control label={LABEL.playOnFromCopy} onPress={p.playOn} />
    </>
  );
}

/**
 * The screen for a save that does not open (book-ui.md, Chapters, scenes and recovery).
 * - Use: App, when the save fails to open; no GameView behind it.
 * - Rules: an error haptic on arrival, no sound; the Page's centred variant; `startOver` asks first: it destroys the save (10 §31; the
 *   shell's confirm); `tryAgain` (a page reload on web) reopens the save, offered on the other-tab lock and a worker timeout,
 *   and in a dev build (`dev`, `?dev=1`) on any other failure with a message but a cartridge error
 *   (ponytail: a reload cannot clear a damaged or newer save; it redraws the same screen).
 *   A spare copy of a damaged save (`failed.spare`, its day) goes above Start over and asks nothing: its line says what is lost.
 * - States: release; format; corrupt; corrupt with a spare copy; locked; timed out; cartridge error (dev only: the error text); dev (kind and message).
 * - Story: RecoveryPages.stories.tsx
 */
export function SaveError({
  failed,
  startOver,
  playOn,
  tryAgain,
  haptics = true,
  dev = false,
}: {
  failed: Failed;
  startOver: () => void;
  playOn?: () => void; // from the spare copy
  tryAgain?: () => void;
  haptics?: boolean; // no Book here to give the haptic module the setting
  dev?: boolean;
}) {
  const paper = color.light; // no GameView here, so no solar phase
  useFocusRing(paper); // outside the Book, so its ring is not installed
  const why = detail(failed, dev);
  const kind = failed.spare ? 'save_corrupt' : failed.kind; // a copy is offered only for damage
  useEffect(() => {
    if (haptics) haptic('error');
  }, [failed.kind]);
  return (
    <PaletteContext value={paper}>
      <SafeAreaView style={{ flex: 1, backgroundColor: paper.bg }}>
        <Page centred title={PLAIN[kind!] ?? 'The game cannot go on yet.'}>
          {why ? <Text style={note(paper, type)}>{why}</Text> : null}
          {tryAgain &&
            (retryable(failed) ||
              (dev && !!failed.message && failed.kind !== 'cartridge_error')) && (
              <Control label={LABEL.tryAgain} onPress={tryAgain} />
            )}
          {failed.spare && playOn && <Copy from={failed.spare} playOn={playOn} />}
          {failed.startOver && <Control label={LABEL.startOver} onPress={startOver} />}
        </Page>
      </SafeAreaView>
    </PaletteContext>
  );
}

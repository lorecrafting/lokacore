// Ghost lines and Preview as (docs/rnd/in-game-builder-mode-2026-11-19.md §4.5, slice 2.5): under the
// room page's title in Build, what this room holds that the page does not draw, each opening its
// sheet; on the Room sheet, each variant not in force redraws the room's words as it would. Preview as
// only swaps the words the Book reads (panel.tsx `played`); it never writes, invokes or ticks, and
// any write, page change or live message ends it. Labels are placeholders, the owner's to replace.
import { Text, View } from 'react-native';
import type { GameSubscription } from '../../../packages/game-view/session.ts';
import { ghosts, type Ghost } from '../../../../kernel/ts/play/ghosts.ts';
import { space, type } from '../../book/tokens.ts';
import { GHOST } from './fieldstyle.ts';
import { give, given, said, type Game } from './given.ts';
import { act } from './sheet.tsx';
import { unwritten } from '../prose_rules.ts';

export type { Game };
const WORDS = {
  see: 'Preview as',
  seeing: (when: string) => `Previewing: ${when} · Exit`,
  ghost: (words: string, reason: string, edit: boolean) =>
    `${words}, ${reason}${edit ? ', edit' : ''}`,
};
let redraw = () => {};
let as: { base: string; ghost: Ghost; at: string } | undefined; // the drawn words' key, the variant, the place
/** Build.tsx hands in the game (per game) and the Book's and strip's redraw. */
export const seeWith = (game: Game, again: () => void) => (
  (as = undefined),
  give(game),
  (redraw = again)
); // a new game (a jump, a start over) ends it
/** This room's ghosts, none before a game, off a room or for a place with no game (a test's). */
function here(): Ghost[] {
  const room = given?.here();
  if (!given?.game || !room) return [];
  const { game, canon } = given;
  return ghosts(game.view().view, canon(), room, game.entityIds());
}

/** The key the Book draws for `key`: while Preview as is on, the variant's in place of the room's words. */
export const drawn = (key: string) => (as?.base === key ? as.ghost.words : key);
/** Ends Preview as; true when it was on (the press that ended it does nothing more). */
export function unsee() {
  if (!as) return false;
  as = undefined;
  redraw();
  return true;
}
/** A game update: a new room (a page change) or new words in force end Preview as; the clock's pulses do not. */
export const updated = (u: GameSubscription) =>
  u.kind === 'state' &&
  (u.projection.view.place.id !== as?.at || u.projection.view.place.description.key !== as?.base) &&
  unsee();

type Open = (id: string) => void;
type Sheet = (g: Ghost) => string | undefined;
/** The Room sheet's ghost rows for `room`, wrapped whole, each opening its sheet, a variant's (this
 * sheet) none but Preview as; only for the page's own room. */
export function ghostRows(room: string, open: Open, sheet: Sheet) {
  const shown = room === given?.here() ? here() : [];
  if (!shown.length) return [];
  const { place } = given!.game.view().view;
  const elsewhere: Sheet = (g) => (g.kind === 'variant' ? undefined : sheet(g));
  return shown.map((g, i) => (
    <View key={`as:${i}`} style={ROW}>
      {ghostLine(g, open, elsewhere, WRAP)}
      {g.kind === 'variant' &&
        act(WORDS.see, () => see(place.description.key, g, place.id), undefined, `see:${i}`)}
    </View>
  ));
}

const see = (base: string, ghost: Ghost, at: string) => ((as = { base, ghost, at }), redraw());
/** The strip's chip while Preview as is on: what is seen, and a press goes back to the page's words. */
export const chip = () => (as ? act(WORDS.seeing(as.ghost.reason), unsee) : null);

/** Under the room title, one line per ghost, each cut to one line (owner, 2026-11-23: every ghost
 * shown, not collapsed). */
export const ghostLines = (open: Open, sheet: Sheet) =>
  here().map((g) => ghostLine(g, open, sheet));
function ghostLine(g: Ghost, open: Open, sheet: Sheet, wrap?: object) {
  const id = sheet(g);
  const told = said(g.words);
  const at = g.words.split('.'); // `npc.<key>.room_line`: ruling 9, never `~`
  const words = unwritten(told) ? `${at[1]} ${at.at(-1)!.replace(/_/g, ' ')}` : told;
  return line(
    `${words} · ${g.reason}`,
    WORDS.ghost(words, g.reason, !!id),
    id ? () => open(id) : undefined,
    wrap,
  );
}
const line = (shown: string, label: string, press?: () => void, wrap?: object) => (
  <Text
    key={`ghost:${shown}`}
    numberOfLines={wrap ? undefined : 1}
    accessibilityRole={press ? 'button' : undefined}
    accessibilityLabel={label}
    onPress={press && ((e) => (e.stopPropagation(), press()))}
    style={{ ...GHOST, ...wrap }}
  >
    {shown}
  </Text>
);
const ROW = { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md } as const;
const WRAP = { flex: 1, lineHeight: type.small.lineHeight, paddingVertical: space.sm }; // mutate-skip: style

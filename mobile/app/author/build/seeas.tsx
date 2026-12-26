// Ghost lines and Preview as (docs/rnd/in-game-builder-mode-2026-11-19.md §4.5, slice 2.5): under the
// room page's title in Build, what this room holds that the page does not draw, each opening its
// sheet; in the page's foot, each other description redraws the room's words as it would. Preview as
// only swaps the words the Book reads (panel.tsx `played`); it never writes, invokes or ticks, and
// any write, page change or live message ends it. Labels are placeholders, the owner's to replace.
import { Text, View } from 'react-native';
import type { GameSubscription } from '../../../packages/game-view/session.ts';
import { DARK, ghosts, NOT_HERE, type Ghost } from '../../../../kernel/ts/play/ghosts.ts';
import { plain } from '../../../../kernel/ts/play/text.ts';
import { buildType, size, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { GHOST } from './fieldstyle.ts';
import { opened, toggle } from './formwrite.ts';
import { give, given, said, type Game } from './given.ts';
import { names } from './sentencepick.tsx';
import { refusal, unsaid } from './roomedit.tsx';
import { act } from './sheet.tsx';
import { goThere, whereWords, whyRows } from './whynot.tsx';
import { unwritten } from '../prose_rules.ts';

export type { Game };
const WORDS = {
  see: 'Preview as',
  seeing: (when: string) => `Previewing: ${when} · Exit`,
  ghost: (words: string, reason: string, edit: boolean) =>
    `${words}, ${reason}${edit ? ', edit' : ''}`,
  why: (reason: string, words: string) => `${reason}: why, ${words}`,
  where: (is: string) => `Now: ${is}.`,
  free: 'Nothing keeps it back but another conversation, or its place in one.',
  dark: 'It is dark, or the player is blinded. A lit light shows what is only in the dark.',
  idle: 'It has no condition. A cost, a wait or something it needs may keep it back.',
  others: (n: number) => `${n} other descriptions`,
  away: (all: string[]) => `${all.length} people not here now: ${all.join(', ')}`,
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
  return ghosts(game.view().view, canon(), room, game.entityIds(), names, game.world?.());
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

/** What is not shown now, counted: the room's other descriptions, and who and what else keeps out of sight. */
export function hidden() {
  const all = here();
  const other = all.filter((g) => g.kind === 'variant').length;
  const rest = all.length - other;
  return [
    ...(other ? [`${other} other description${other === 1 ? '' : 's'}`] : []),
    ...(rest ? [`${rest} not shown now`] : []),
  ];
}
type Open = (id: string) => void;
type Sheet = (g: Ghost) => string | undefined;
/** The other descriptions of the page's own room, `room`, in its foot, so they scroll with it: each with why it is not
 * in force on a line of its own, and Preview as. Two or more are one line, which opens to theirs. */
export function others(room: string, open: () => void) {
  const all = here().filter((g) => g.kind === 'variant');
  if (!all.length) return null;
  const { place } = given!.game.view().view;
  const fold = `others ${room}`;
  const shown = all.length < 2 || opened.has(fold);
  return (
    <View key="others">
      {all.length > 1 && (
        <View style={ROW}>
          {act(WORDS.others(all.length), () => toggle(fold), shown, 'others')}
        </View>
      )}
      {shown &&
        all.map((g, i) => (
          <View key={`as:${i}`} style={ASIDE}>
            <View style={BESIDE}>
              <View style={BOTH}>{halves(g, open, WHOLE)}</View>
              {act(WORDS.see, () => see(place.description.key, g, place.id), undefined, `see:${i}`)}
            </View>
            {opened.has(whyKey(g)) && why(g)}
          </View>
        ))}
    </View>
  );
}

const see = (base: string, ghost: Ghost, at: string) => ((as = { base, ghost, at }), redraw());
/** The strip's chip while Preview as is on: what is seen, and a press goes back to the page's words. */
export const chip = () => (as ? act(WORDS.seeing(as.ghost.reason), unsee) : null);

/** A ghost's words, a link's as its own; unwritten, its key and field: `npc.<key>.room_line` is never `~` (ruling 9). */
function wordsOf(g: Ghost) {
  const told = said(g.words);
  const at = g.words.split('.');
  return unwritten(told) ? `${at[1]} ${at.at(-1)!.replace(/_/g, ' ')}` : plain(told);
}
const AWAY = 'why away'; // the fold of the people not here
const whyKey = (g: Ghost) => `why ${g.kind} ${g.ref} ${g.words}`;
/** Under the room title, one line per ghost, each cut to one line; two or more people not here, one between them
 * (owner, 2026-12-22, over 2026-11-23's one each), which opens to theirs. */
export function ghostLines(open: Open, sheet: Sheet) {
  const all = here().filter((g) => g.kind !== 'variant'); // the foot's (others)
  const away = all.filter((g) => g.kind === 'npc' && g.reason === NOT_HERE);
  const each = (g: Ghost) => [onPage(g, open, sheet), opened.has(whyKey(g)) && why(g)];
  if (away.length < 2) return all.flatMap(each);
  const label = WORDS.away(away.map(wordsOf));
  const shown = opened.has(AWAY);
  return [
    part(label, label, () => toggle(AWAY), shown, GHOST, AWAY),
    ...(shown ? away.flatMap(each) : []),
    ...all.filter((g) => !away.includes(g)).flatMap(each),
  ];
}
/** One press on a ghost's line, cut to one line unless `lines` says; the title it stands in takes no part in it. */
const part = (
  shown: string,
  label: string,
  press: (() => void) | undefined,
  expanded: boolean | undefined,
  style: object,
  key: string,
  lines = 1,
) => (
  <Text
    key={key}
    numberOfLines={lines}
    accessibilityRole={press ? 'button' : undefined}
    accessibilityLabel={label}
    aria-expanded={expanded} // the web draws no accessibilityState (act.tsx)
    accessibilityState={expanded === undefined ? undefined : { expanded }}
    onPress={press && ((e) => (e.stopPropagation(), press()))}
    style={style}
  >
    {shown}
  </Text>
);
/** A ghost's line: its words, which open its sheet, then its reason, which opens why. */
function onPage(g: Ghost, open: Open, sheet: Sheet) {
  const id = sheet(g);
  return (
    <View key={`ghost:${whyKey(g)}`} style={LINE}>
      {halves(g, id ? () => open(id) : undefined)}
    </View>
  );
}
/** Its words and its reason; the reason after them, or in `whole` under them and never cut. */
function halves(g: Ghost, open: (() => void) | undefined, whole?: object) {
  const [words, key] = [wordsOf(g), whyKey(g)];
  const ask = given?.game.world ? () => (unsaid(), toggle(key)) : undefined;
  const why = WORDS.why(g.reason, words);
  const asked = ask && opened.has(key);
  return [
    part(words, WORDS.ghost(words, g.reason, !!open), open, undefined, CUT, 'words'),
    whole
      ? part(g.reason, why, ask, asked, whole, 'why', 0)
      : part(`· ${g.reason}`, why, ask, asked, REASON, 'why'),
  ];
}
/** Under a ghost's line, why it is not shown: its conditions, else where it is. */
function why(g: Ghost) {
  const w = given?.game.world?.();
  if (!w) return null;
  const placed = g.kind === 'npc' || g.kind === 'item';
  return (
    <View
      key={`open:${whyKey(g)}`}
      {...({ onClick: (e: Event) => e.stopPropagation() } as object)} // a press here is not a Look at the room
      style={UNDER}
    >
      {refusal()}
      {placed && (
        <View style={{ ...ROW, paddingHorizontal: 0, columnGap: space.md }}>
          <Text style={SAID}>{WORDS.where(whereWords(w, g.ref))}</Text>
          {goThere(w, g.ref, g.ref)}
        </View>
      )}
      {g.when ? whyRows(g.when, g.about) : bare(g, placed)}
    </View>
  );
}
/** What keeps back a ghost with no condition of its own; a placed one's place has said it, but for the dark. */
function bare(g: Ghost, placed: boolean) {
  if (g.reason === DARK) return <Text style={SAID}>{WORDS.dark}</Text>;
  return placed ? null : <Text style={SAID}>{g.kind === 'action' ? WORDS.idle : WORDS.free}</Text>;
}
const LINE = { ...GHOST, display: 'flex', flexDirection: 'row' } as const; // mutate-skip: style
const SAID = { ...buildType.note, color: ink('fg'), textAlign: 'left' } as const; // mutate-skip: style
const CUT = {
  ...buildType.note,
  color: ink('dim'),
  lineHeight: GHOST.lineHeight,
  minWidth: size.touch,
  textAlign: 'left',
  flexShrink: 99, // the words give way before the reason, which is what a press asks about
} as const; // mutate-skip: style
const REASON = { ...CUT, flexShrink: 1, marginLeft: space.xs } as const; // mutate-skip: style
const UNDER = {
  display: 'flex',
  alignItems: 'flex-start',
  paddingLeft: space.lg,
  paddingBottom: space.sm,
} as const; // mutate-skip: style
const ROW = { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md } as const;
const WHOLE = { ...CUT, lineHeight: buildType.note.lineHeight, minHeight: size.touch } as const; // mutate-skip: style
const BESIDE = { ...ROW, alignItems: 'flex-start', columnGap: space.md } as const; // mutate-skip: layout
const BOTH = { flex: 1, minWidth: 0 } as const; // mutate-skip: layout
const ASIDE = {
  marginLeft: space.md,
  borderColor: ink('dim'),
  borderLeftWidth: size.speechBar,
  borderStyle: 'dashed',
} as const; // mutate-skip: style

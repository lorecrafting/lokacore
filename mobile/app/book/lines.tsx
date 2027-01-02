// size: allow 324, a fight's entry and its harm (loka-yv6fu.9); an absence's notes (loka-x6t.46)
// Entity lines, log lines and a press's fault (their doc comments).
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Text } from './Text.tsx';
import type { GameView } from '../../packages/game-view/session.ts';
import { plain } from './model.ts';
import { LABEL } from './labels.ts';
import { InkText, Reanimated } from './fade.ts';
import { logMark, markDrawn, type DetailLine } from './logs.ts';
import { GiltLine } from './GiltLine.tsx';
import { useDry } from './press.ts';
import { KEPT, lineText, worded } from './words.ts';
import { grouped, type RecapLine } from './recap.ts';
import { Control, Tap } from './pages.tsx';
import { narrated, note, prose, usePalette, useType } from './palette.ts';
import { motion, size, space, type } from './tokens.ts';

// Web keys on a Text or View: react-native-web forwards onKeyDown, React Native's types lack it.
export const onKey = (f: (key: string) => unknown) =>
  ({
    onKeyDown: (e: { key: string; preventDefault: () => void }) => f(e.key) && e.preventDefault(),
  }) as object;

/**
 * A MUD line that opens a detail: the name, then `rest` verbatim, a carried-item note below.
 * - Use: every row that opens a detail: held and worn, Inside, notices, Contents entries; never
 *   the room's people and items (Here).
 * - Rules: the whole line is the touch target, in its own touch-high box, so a run of lines
 *   steps by that box. Name: the shown text in order, then ", open".
 * - Story: EntityLine.stories.tsx
 */
export function EntityLine(p: { name: string; rest?: string; note?: string; onPress: () => void }) {
  const c = usePalette();
  const t = useType();
  // A trailing space ends the first line, so the shown text reads like the name (it hangs unseen).
  const gap = p.note ? ' ' : '';
  return (
    <Tap
      label={`${p.name}${p.rest ?? ''}${p.note ? ` ${p.note}` : ''}, open`}
      pulse="selection"
      onPress={p.onPress}
    >
      {p.rest ? (
        <Text style={prose(c, t)}>
          <Text style={type.named}>{p.name}</Text>
          {p.rest + gap}
        </Text>
      ) : (
        <Text style={{ ...prose(c, t), ...type.named }}>{p.name + gap}</Text>
      )}
      {
        p.note ? (
          <Text style={note(c, t)}>{p.note}</Text>
        ) : null /* '' is no bare string on native */
      }
    </Tap>
  );
}

/**
 * A dim body line that is not pressable and carries no action.
 * - Use: a sense cue, a page's "save not confirmed", a priced page's balance, a held item's
 *   holder; never a Text the page styles. A detail page with nothing to do draws no Note
 *   (owner pick mvlyb5x2m9i3).
 * - Story: Note.stories.tsx
 */
export function Note({ children }: { children: string }) {
  return <Text style={note(usePalette(), useType())}>{children}</Text>;
}

/**
 * The log: one Text per narration record, never records joined.
 * - Use: room, detail and combat logs; no lines, no block.
 * - Rules: narration and the Book's speech echo in ink. Every line the Book composes itself is a
 *   narrated event: one present-tense second-person sentence (`You learn Cooking.`), never a `Label:
 *   value`, drawn once in ink italic (palette.ts `narrated`; book-ui.md Line placement, loka-lsqi).
 *   A refused line is a narrated event with no tag or chip (owner pick mvlyp3gphp2t); its reason
 *   word stays in its accessible name (`locked, The way west is locked.`, as the live region reads
 *   it). A speech line (speaker bar) waits until the log projects a speaker. A line no page has
 *   drawn yet dries in, a narrated event `motion.dry.lag` later; a quiet merge, a page return and
 *   restored history do not. `keep` hides lines without renumbering the rest. A log
 *   with round marks (the combat log, logs.ts `newRound`) draws each round as its own block: `space.sm`
 *   inside, `space.xl` between (book-ui.md, Live combat response). A fight's line that tells harm to the player is
 *   in `danger`.
 * - States: narration (a repeated quiet line reads `<line> (N times)`); narrated event; refused;
 *   harm; an away recap or a closed fight, drawn as AwayRecap; drying; rounds.
 * - Story: LogLines.stories.tsx
 */
export function LogLines({
  lines,
  keep,
  rounds: run,
  reword,
}: {
  lines: readonly DetailLine[];
  keep?: (line: DetailLine) => boolean; // shows only these; the rest still count as drawn
  rounds?: true; // combat: a round's lines run on, one blank line between rounds (owner 2026-11-04)
  reword?: true; // a conversation: the author preview re-words each line from its keys (worded.made)
}) {
  const { gone, drawn, rounds } = logMark(lines);
  const t = useType();
  useEffect(() => markDrawn(lines), [gone + lines.length]);
  // A line's number, also its stable key; a round's first number keys its block.
  const starts = new Set(rounds);
  const blocks: [number, ReactNode[]][] = [[gone, []]];
  lines.forEach((line, i) => {
    const n = gone + i;
    if (starts.has(n) && blocks.at(-1)![1].length) blocks.push([n, []]);
    if (lineText(line) && (!keep || keep(line)))
      blocks.at(-1)![1].push(<LogLine key={n} line={line} fresh={n >= drawn} reword={reword} />);
  });
  const shown = blocks.filter(([, b]) => b.length);
  if (!shown.length) return null;
  return (
    // The walk tells log lines from refusal notes by this id (walkthrough/walk.ts live).
    // Always nested, so a second round arriving remounts no line (a drying line keeps drying).
    <View testID="log-lines" style={{ gap: run ? t.log.lineHeight : space.xl }}>
      {shown.map(([n, b]) => (
        <View key={n} style={{ gap: run ? 0 : space.sm }}>
          {b}
        </View>
      ))}
    </View>
  );
}

// `fresh` is read once: the redraw after this one must not cut the drying, and an old line stays a
// plain Text, so a long log carries no animation.
// size: allow 41, an entry is a recap or a fight (loka-yv6fu.9)
function LogLine({ line, fresh, reword }: { line: DetailLine; fresh: boolean; reword?: true }) {
  const c = usePalette();
  const t = useType();
  const dries = useRef(fresh).current;
  if (typeof line === 'object' && ('recap' in line || 'fight' in line)) {
    const entry =
      'fight' in line ? (
        <AwayRecap lines={line.fight} heading={line.text} rounds />
      ) : (
        <AwayRecap lines={grouped(line.recap)} notes={line.notes} />
      );
    return dries ? <DryBlock>{entry}</DryBlock> : entry;
  }
  const mark = typeof line === 'object' && 'mark' in line && line.mark;
  const plain = typeof line === 'string' || 'quiet' in line || 'level' in line || !!mark;
  const ink = mark === 'harm' ? c.danger : c.fg;
  const style = plain ? { ...t.log, color: ink } : narrated(c, t);
  const stored = plain ? lineText(line) : line.text;
  const words = (reword && worded.made?.get(stored)?.()) || stored;
  const name =
    typeof line === 'object' && 'reason' in line
      ? { accessibilityLabel: `${line.reason}, ${words}` }
      : {};
  if (dries && typeof line === 'object' && ('level' in line || 'gilt' in line)) {
    const hold = 'level' in line && line.first ? motion.first.hold : undefined;
    return (
      <GiltLine style={style} hold={hold}>
        {words}
      </GiltLine>
    );
  }
  return dries ? (
    <DryLine style={style} lag={plain ? 0 : motion.dry.lag} {...name}>
      {words}
    </DryLine>
  ) : (
    <Text style={style} {...name}>
      {words}
    </Text>
  );
}

function DryLine(p: {
  style: { color: string };
  lag: number;
  accessibilityLabel?: string;
  children: string;
}) {
  const { style, lag, ...rest } = p;
  return <InkText style={[style, useDry(style.color, lag)]} {...rest} />;
}

const DryBlock = ({ children }: { children: ReactNode }) => (
  <Reanimated.View style={useDry()}>{children}</Reanimated.View>
);

/**
 * A room log entry after an absence or a fight (book-ui.md, Away recap; Live combat response, After a fight).
 * - Use: the room log (LogLines), a fight under its page's title; the Chronicle's day headings (`heading` "Day N"),
 *   in the Journal and in the closed book.
 * - Rules: a dim italic Tap heading, named with ", show" or ", hide", only with lines to show; open,
 *   one line per group, " (N times)" after a repeat; `milestone` lines named "<line>, story point".
 *   `notes` follow, always shown, as narrated events. Wording pending the designer (loka-x6t.14).
 * - States: collapsed; open; notes, with and without the heading; milestone; rounds (a fight's, one blank line between).
 * - Story: AwayRecap.stories.tsx
 */
// size: allow 49, the heading, its lines and the notes are one entry (loka-x6t.46)
export function AwayRecap({
  lines,
  notes = [],
  heading = LABEL.awayRecap,
  open: first = false,
  milestone = () => false,
  rounds,
}: {
  lines: readonly RecapLine[];
  notes?: readonly string[]; // after an absence: what is still open, what is on the player's mind
  heading?: string;
  open?: boolean;
  milestone?: (line: string) => boolean; // the Chronicle: a story point's line in body type
  rounds?: true; // a fight: a round's lines run on, one blank line between rounds, as LogLines
}) {
  const c = usePalette();
  const t = useType();
  const [open, setOpen] = useState(first);
  return (
    <View style={{ gap: rounds ? 0 : space.sm }}>
      {lines.length > 0 && (
        <Tap label={`${heading}, ${open ? 'hide' : 'show'}`} onPress={() => setOpen(!open)}>
          <Text style={{ ...t.log, color: c.dim, ...type.italic }}>{heading}</Text>
        </Tap>
      )}
      {open &&
        lines.map(({ line, count, round }, i) => {
          const shown = count > 1 ? `${line} (${count} times)` : line;
          return milestone(line) ? (
            <Text key={i} style={prose(c, t)} accessibilityLabel={`${shown}, story point`}>
              {shown}
            </Text>
          ) : (
            <Text
              key={i}
              style={{ ...t.log, color: c.fg, marginTop: round ? t.log.lineHeight : 0 }}
            >
              {shown}
            </Text>
          );
        })}
      {notes.map((n) => (
        <Text key={n} style={narrated(c, t)}>
          {n}
        </Text>
      ))}
    </View>
  );
}

// An inline link inside running prose (Here's names, RoomPage's linked fixtures): `type.named`, no
// touch box (the inline-link exception, BOOK-UI-COMPONENTS.md), named "<words>, open", Enter or Space
// presses it on the web. A function, not a component: the Book's test text helpers read Text
// children only, and a component would need its own story and catalogue line.
export const nameLink = (
  name: string,
  onPress: () => void,
  key?: string | number,
  role?: 'link', // it leaves the book: the role says so, so the name is its words alone
) => (
  <Text
    key={key}
    style={type.named}
    accessibilityRole={role ?? 'button'}
    accessibilityLabel={role ? name : `${name}, open`}
    onPress={onPress}
    {...onKey((k) => (k === 'Enter' || k === ' ') && (onPress(), true))} // web Text has no key press
  >
    {name}
  </Text>
);

/**
 * The Book's live region: each new batch of World, combat and refused lines, read once by a screen
 * reader and not seen (book-ui.md, Announcements).
 * - Use: once, in the Book, outside PageTurn, so a page turn never reads it again.
 * - Rules: polite; a new key per batch remounts the text, so a repeated line is read again.
 * - Story: Heard.stories.tsx
 */
export function Heard({ said }: { said: { key: number; text: string } }) {
  return (
    <View aria-live="polite" style={unseen}>
      <Text
        key={said.key}
        numberOfLines={1} // mutate-skip: layout, not logic
        unseen
      >
        {said.text}
      </Text>
    </View>
  );
}

// Read by a screen reader, not seen: one pixel, clipped.
export const unseen = {
  position: 'absolute',
  width: size.unseen,
  height: size.unseen,
  overflow: 'hidden',
} as const;

/**
 * A press that threw (a damaged page, a full disk): its message, and Start over beside the retry
 * that any press still sends (03 §14).
 * - Use: Passing, after a press throws.
 * - Rules: the message sits outside the button, since its accessibilityLabel replaces the
 *   children it reads. Its error haptic is BookView's, which no page turn mounts again; no sound.
 *   `stopped`, a rule of ours that failed: the save is good, so it says so, and Start over is in Settings (loka-oehox), or here where a fight, a
 *   scene or the ancestry choice leaves no way to Settings (`noSettings`).
 * - Story: Live.stories.tsx
 */
export function Fault(p: {
  fault: string;
  stopped?: boolean;
  noSettings?: boolean;
  startOver: () => void;
}) {
  const c = usePalette();
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ ...useType().small, color: c.dim }}>{p.fault}</Text>
      {p.stopped && <Text style={{ ...useType().small, color: c.dim }}>{KEPT}</Text>}
      {(!p.stopped || p.noSettings) && <Control label={LABEL.startOver} onPress={p.startOver} />}
    </View>
  );
}

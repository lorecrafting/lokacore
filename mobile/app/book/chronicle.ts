// Toolbox row FD6, the Chronicle (book-ui.md, Chronicle details): the story's committed narration
// grouped by day, each day's lines as the away recap groups them. Nothing is stored.
import { LINE_WORDS } from '../../packages/game-view/line_words.ts';
import type { ChronicleEntry, GameView } from '../../packages/game-view/session.ts';
import { rendered } from './logs.ts';
import { grouped, type RecapLine } from './recap.ts';
import { lineText } from './words.ts';

export type ChronicleDay = { day: number; lines: RecapLine[]; milestones: Set<string> };

/** Days in entry order (ascending), each shown line once with its count; a line is a milestone
 * when any receipt that showed it on that day reached a story point. The engine's routine lines
 * (take, drop, give, put, doors, wear, position, move, flight, buy, sell: LINE_WORDS) and the talk
 * prompt (`dialogue.<npc>.prompt`) stay out (PM ruling,
 * loka-kgd.185). */
export function days(
  entries: readonly ChronicleEntry[],
  view: GameView,
  text: (key: string) => string,
) {
  const out: (Omit<ChronicleDay, 'lines'> & { lines: string[] })[] = [];
  for (const e of entries)
    for (const line of rendered(story(e.record), view, text, false).map(lineText)) {
      let d = out.at(-1);
      if (d?.day !== e.day) out.push((d = { day: e.day, lines: [], milestones: new Set() }));
      d.lines.push(line);
      if (e.milestone) d.milestones.add(line);
    }
  return out.map((d): ChronicleDay => ({ ...d, lines: grouped(d.lines) }));
}

/** The closing Chronicle's days (book-ui.md, The closed book): the story points alone, or where the
 * story reached none, what the Journal lists. */
export function lastDays(...[entries, view, text]: Parameters<typeof days>) {
  const points = days(entries.filter((e) => e.milestone), view, text); // prettier-ignore
  return points.length ? points : days(entries, view, text);
}

// Combat lines go by their original index, so they leave before the filter shifts the indexes.
const story = (r: ChronicleEntry['record']) => ({
  ...r,
  combat_lines: undefined,
  lines: r.lines.filter(
    (l, i) =>
      !r.combat_lines?.includes(i) &&
      !LINE_WORDS.has(l.key) &&
      !/^dialogue\.[^.]+\.prompt$/.test(l.key),
  ),
});

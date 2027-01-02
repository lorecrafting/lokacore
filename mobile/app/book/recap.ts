// Toolbox row W27, the away recap (book-ui.md, Away recap): while the cartridge authors a threshold,
// an elapsed settlement's World lines are held until it settles, then logged as one recap entry
// (grouped when drawn) when it spanned the threshold, else as ordinary lines. Nothing is stored.
import type { GameView } from '../../packages/game-view/session.ts';
import { LABEL } from './labels.ts';
import type { Logs } from './logs.ts';
import { recapped } from './rounds.ts';
import { end } from './spirit.ts';

// `round`: a fight's round starts at this line.
export type RecapLine = { line: string; count: number; round?: true };

/** One group per distinct shown line, in first-seen order, with how often it was seen. */
export function grouped(lines: readonly string[]): RecapLine[] {
  const counts = new Map<string, number>();
  for (const line of lines) counts.set(line, (counts.get(line) ?? 0) + 1);
  return [...counts].map(([line, count]) => ({ line, count }));
}

/**
 * Where a background update's World entries go: the open settlement's, when a threshold is authored
 * and no press is retained (a press during catch-up ends the recap; its lines log in order).
 */
export function holding(s: Logs, was: GameView, now: GameView) {
  if (now.recap_after === undefined || s.retry) return undefined;
  // A room change (a death's recovery room) ends the recap: the rest of the settlement logs.
  return (s.away ??= { from: was.place.id === now.place.id ? was.time : Infinity, log: [] });
}

/** Once time stops catching up: a recap log entry if the settlement spanned the threshold, else lines. */
export function settle(s: Logs) {
  const away = s.away;
  if (!away || s.status.kind === 'catching_up') return;
  s.away = undefined;
  const { time, recap_after } = s.projection.view;
  if (
    s.status.kind === 'ready' &&
    recap_after !== undefined &&
    away.log.length > 0 &&
    time - away.from >= recap_after
  ) {
    const last = s.log.at(-1);
    const at = end(s.log);
    // A second absence before any other line adds to the same entry.
    if (typeof last === 'object' && 'recap' in last) {
      last.recap.push(...away.log);
      (s.merged ??= []).push(last.text); // no new entry, so the live region reads the heading again
    } else s.log.push({ recap: [...away.log], text: LABEL.awayRecap });
    recapped(s, at);
  } else s.log.push(...away.log);
}

/** A press ends an open settlement: its held lines go to the log before the press's own. */
export function pressedAway(s: Logs) {
  if (s.away) s.log.push(...s.away.log);
  s.away = undefined;
}

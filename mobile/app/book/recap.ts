// Toolbox row W27, the away recap (book-ui.md, Away recap): while the cartridge authors a threshold,
// an elapsed settlement's World lines are held until it settles, then logged as one recap entry
// (grouped when drawn) when it spanned the threshold, else as ordinary lines. The entry also names
// what is still open and what is known and not used. Nothing is stored.
import type { GameView } from '../../packages/game-view/session.ts';
import { LABEL } from './labels.ts';
import { headQuest, unfinished } from './model.ts';
import type { Logs } from './logs.ts';
import { recapped } from './rounds.ts';
import { end } from './spirit.ts';
import { comings, sentence } from './words.ts';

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
  const from = was.place.id === now.place.id ? was.time : Infinity;
  s.away ??= { from, was, log: [], told: [], foes: [] };
  if (was.combat) s.away.foes.push(was.combat.opponent_id);
  return s.away;
}

// Three names, in the view's order, then how many more: "A is", "A and B are", "A, B, C and 2 more are".
function named(all: string[]) {
  const names = all.length > 3 ? [...all.slice(0, 3), LABEL.more(all.length - 3)] : all;
  const last = names.at(-1);
  return sentence(
    names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${last} are` : `${last} is`,
  );
}

/** The entry's last lines: the open quests the running head does not show, and the open hooks. */
function notes(view: GameView, text: (key: string) => string): string[] {
  const head = headQuest(view);
  const quests = view.journal.filter((q) => unfinished(q) && q !== head);
  const hooks = view.topics?.filter((t) => t.open) ?? [];
  return [
    ...(quests.length ? [LABEL.stillOpen(named(quests.map((q) => text(q.title))))] : []),
    ...(hooks.length ? [LABEL.onYourMind(named(hooks.map((t) => text(t.label))))] : []),
  ];
}

/** Once time stops catching up: a recap log entry if the settlement spanned the threshold, else lines. */
export function settle(s: Logs, text: (key: string) => string) {
  const away = s.away;
  if (!away || s.status.kind === 'catching_up') return;
  s.away = undefined;
  const { view } = s.projection;
  const { time, recap_after } = view;
  if (s.status.kind !== 'ready' || recap_after === undefined || time - away.from < recap_after) {
    s.log.push(...away.log);
    return;
  }
  const last = s.log.at(-1);
  const at = end(s.log);
  // A second absence before any other line adds to the same entry, and its notes replace the old.
  const was = typeof last === 'object' && 'recap' in last ? last : undefined;
  // Comings and goings by who was here then and is now: someone back where they were is no news.
  const recap = [
    ...(was?.recap ?? []),
    ...away.told,
    ...comings(away.was, view, text, [], away.foes),
  ];
  const left = notes(view, text);
  // Only the newest recap says what is open: an older one keeps what happened (one with nothing else draws nothing).
  for (const l of s.log)
    if (typeof l === 'object' && 'recap' in l)
      Object.assign(l, { notes: [], text: l.recap.length ? LABEL.awayRecap : '' });
  const entry = {
    recap,
    notes: left,
    text: [...(recap.length ? [LABEL.awayRecap] : []), ...left].join(' '),
  };
  if (was && !entry.text) s.log.pop();
  else if (was) {
    Object.assign(was, entry);
    (s.merged ??= []).push(entry.text); // no new entry, so the live region reads it again
  } else if (entry.text) s.log.push(entry);
  recapped(s, at);
}

/** A press ends an open settlement: its held lines go to the log before the press's own. */
export function pressedAway(s: Logs) {
  if (s.away) s.log.push(...s.away.log);
  s.away = undefined;
}

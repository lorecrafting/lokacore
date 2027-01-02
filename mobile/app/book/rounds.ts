// A fight's lines (book-ui.md, Live combat response): what its page draws of a round, what the live
// region reads of it, and the one entry the closed fight leaves in its room's log.
import type { GameView, NarrationRecord, RoundMark } from '../../packages/game-view/session.ts';
import { dropLines, logMark, newRound, trimLog, type DetailLine, type Logs } from './logs.ts';
import type { RecapLine } from './recap.ts';
import { lineText, withoutHeading } from './words.ts';

/** A fight's place in its room's log, as positions that survive a trim; `to` once it has closed. */
export type Fight = { from: number; to?: number; rounds: number[] };

/** Where the room log's next line lands, past the lines an open settlement holds. */
export const next = (s: Logs) => logMark(s.log).gone + s.log.length + (s.away?.log.length ?? 0);

const markOf = (l: DetailLine): RoundMark | undefined =>
  typeof l === 'object' && 'mark' in l ? l.mark : undefined;

/** A new view's fight: one that opens takes its place in the room's log, one that closes ends there. */
export function placeFight(s: Logs, was: GameView, now: GameView) {
  if (now.combat && now.combat.encounter_id !== was.combat?.encounter_id) {
    dropLines(s.combatLog);
    s.fight = { from: next(s), rounds: [] };
  }
  s.closing = !!was.combat && !now.combat;
  if (!s.closing) return;
  s.ended = was.combat;
  if (s.fight) s.fight.to = next(s);
}

// A closing receipt's lines all end the fight on its Combat page, whatever their key (book-ui.md,
// Closure); so do a spell's cast in the fight (a foe's Cast a spell…, loka-x6t.109.5).
export const closing = (
  last: NarrationRecord,
  was: GameView,
  now: GameView,
  cast = false,
): NarrationRecord =>
  was.combat && (!now.combat || cast)
    ? { ...last, combat_lines: last.lines.map((_, i) => i) }
    : last;

/** One update or press settles at most one receipt: one round. */
export function startRound(s: Logs) {
  newRound(s.combatLog);
  s.fight?.rounds.push(next(s));
}

/** The lines the fight's page draws: never a swing count, nor a condition its last one told word for word. */
export function drawRound(s: Logs, lines: readonly DetailLine[]) {
  for (const l of lines) {
    const mark = markOf(l);
    const told = s.combatLog.filter((d) => markOf(d) === 'condition').at(-1);
    if (mark === 'count' || (mark === 'condition' && told && lineText(told) === lineText(l)))
      continue;
    s.combatLog.push(l);
  }
}

/** Before a round of an open fight is logged: the live region reads its dropped move and its harm, nothing else. */
export function hush(
  s: Logs,
  last: NarrationRecord,
  was: GameView,
  now: GameView,
  lines: readonly DetailLine[],
) {
  if (!last.round || !now.combat || now.combat.encounter_id !== was.combat?.encounter_id) return;
  lines.forEach((l, i) => {
    if (!['harm', 'dropped'].includes(markOf(l)!)) (s.hushed ??= new Set()).add(next(s) + i);
  });
}

/** Before a closing receipt is logged: the fight's entry ends at its first death's line. */
export function closeFight(s: Logs, last: NarrationRecord, now: GameView) {
  if (s.closing && s.fight)
    s.fight.to = next(s) + withoutHeading(last.lines.slice(0, last.death_line), now).length;
}

/** A settlement's held lines became one recap entry at `at`: the fight's entry takes none of it. */
export function recapped(s: Logs, at: number) {
  s.hushed = undefined;
  if (!s.fight) return;
  s.fight.from = Math.min(s.fight.from, next(s));
  if (s.fight.to !== undefined) s.fight.to = Math.min(s.fight.to, at);
}

/** Once the live region has read the logs: a closed fight becomes its entry, and each log keeps its last 200 lines. */
export function trimLogs(s: Logs, title?: string) {
  foldFight(s, title);
  const room = s.fight ? [] : [s.log]; // an open fight's lines wait whole for their entry
  [...room, s.combatLog, ...s.details.values()].forEach((lines) => trimLog(lines));
}

/** The closed fight's lines, once read, become one entry under its title; later lines keep their numbers. */
function foldFight(s: Logs, title = 'Combat') {
  if (s.fight?.to === undefined || s.away) return;
  const { from, to, rounds } = s.fight;
  s.fight = undefined;
  const mark = logMark(s.log);
  const at = from - mark.gone;
  const lines = s.log.slice(at, to! - mark.gone);
  if (!lines.length) return;
  const fight = lines.flatMap((l, i): RecapLine[] => {
    const said = typeof l === 'object' && 'recap' in l ? [l.text, ...l.recap] : [lineText(l)];
    return said.map((line, k) => ({
      line,
      count: 1,
      ...(i && !k && rounds.includes(from + i) && { round: true }),
    }));
  });
  s.log.splice(at, lines.length, { fight, text: title });
  mark.gone += lines.length - 1;
  mark.drawn = Math.max(mark.drawn, mark.gone + at); // the lines before it do not dry again
}

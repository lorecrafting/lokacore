// A fight's lines (book-ui.md, Live combat response): what its page draws of a round, what the live
// region reads of it, and the one entry the closed fight leaves in its room's log.
import type { GameView, NarrationRecord, RoundMark } from '../../packages/game-view/session.ts';
import { LABEL } from './labels.ts';
import { dropLines, logMark, newRound, trimLog, type DetailLine, type Logs } from './logs.ts';
import type { RecapLine } from './recap.ts';
import { lineText, withoutHeading } from './words.ts';

/** A fight's place in its room's log, as positions that survive a trim; `to` and `of` once it has closed. */
export type Fight = { from: number; to?: number; of?: GameView['combat']; rounds: number[] };

/** Where the room log's next line lands, past the lines an open settlement holds. */
export const next = (s: Logs) => logMark(s.log).gone + s.log.length + (s.away?.log.length ?? 0);

type Title = (of: GameView['combat']) => string | undefined;
const fights = (s: Logs) => [...(s.past ?? []), ...(s.fight ? [s.fight] : [])];

const markOf = (l: DetailLine): RoundMark | undefined =>
  typeof l === 'object' && 'mark' in l ? l.mark : undefined;

/** A new view's fight: one that opens takes its place in the room's log, one that closes ends there. */
export function placeFight(s: Logs, was: GameView, now: GameView) {
  const same = now.combat?.encounter_id === was.combat?.encounter_id;
  if (!same && was.combat && s.fight) Object.assign(s.fight, { to: next(s), of: was.combat });
  if (!same && now.combat) {
    dropLines(s.combatLog);
    if (s.fight) (s.past ??= []).push(s.fight);
    s.fight = { from: next(s), rounds: [] };
  }
  s.closing = !!was.combat && !now.combat;
  if (s.closing) s.ended = was.combat;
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

/** Before a closing receipt is logged: the fight's entry ends at its first death's line, and a fight
 * the same receipt opened starts after it. */
export function closeFight(s: Logs, last: NarrationRecord, was: GameView, now: GameView) {
  if (!was.combat || was.combat.encounter_id === now.combat?.encounter_id) return;
  const shut = now.combat ? s.past?.at(-1) : s.fight;
  if (!shut) return;
  const after = (line?: number) => next(s) + withoutHeading(last.lines.slice(0, line), now).length;
  shut.to = after(last.death_line);
  if (now.combat) s.fight!.from = after();
}

/** A settlement's held lines became one recap entry at `at`: the fight's entry takes none of it. */
export function recapped(s: Logs, at: number) {
  s.hushed = undefined;
  for (const f of fights(s)) {
    f.from = Math.min(f.from, next(s));
    if (f.to !== undefined) f.to = Math.min(f.to, at);
    f.rounds = f.rounds.filter((r) => r <= at);
  }
}

/** Once the live region has read the logs: a closed fight becomes its entry, and each log keeps its last 200 lines. */
export function trimLogs(s: Logs, title: Title) {
  if (!s.away) {
    for (const f of fights(s)) foldFight(s, f, title); // the oldest first: a fold moves the lines before it
    s.past = undefined;
    if (s.fight?.of) s.fight = undefined;
  }
  const room = s.fight ? [] : [s.log]; // an open fight's lines wait whole for their entry
  [...room, s.combatLog, ...s.details.values()].forEach((lines) => trimLog(lines));
}

/** The closed fight's lines, once read, become one entry under its title; later lines keep their numbers. */
function foldFight(s: Logs, { from, to, of, rounds }: Fight, title: Title) {
  if (to === undefined) return;
  const mark = logMark(s.log);
  const at = from - mark.gone;
  const lines = s.log.slice(at, Math.max(at, to - mark.gone));
  if (!lines.length) return;
  const fight = lines.flatMap((l, i): RecapLine[] => {
    const said =
      typeof l === 'object' && 'recap' in l
        ? [...(l.recap.length ? [LABEL.awayRecap] : []), ...l.recap, ...l.notes]
        : [lineText(l)];
    return said.map((line, k) => ({
      line,
      count: 1,
      ...(i && !k && rounds.includes(from + i) && { round: true }),
    }));
  });
  s.log.splice(at, lines.length, { fight, text: title(of) ?? 'Combat' });
  mark.gone += lines.length - 1;
  mark.drawn = Math.max(mark.drawn, mark.gone + at); // the lines before it do not dry again
}

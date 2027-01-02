// The death and its return (book-ui.md, Falling; Spirit state): after a death with `revival`, Let go
// lands on the World page in the spirit state, its lines held to the rise. Wall-clock time; nothing is stored.
import type { GameView, NarrationRecord } from '../../packages/game-view/session.ts';
import { arrival, cueLines, logMark, narrationLines, type DetailLine, type Logs } from './logs.ts';
import { lineText } from './words.ts';

export type Spirit = {
  lines: string[]; // the revival lines' text, in order
  seconds: number;
  at: number; // when Let go was pressed, ms
  shown: number; // revival lines logged so far
  held: DetailLine[]; // the return receipt's lines and any arriving meanwhile, logged at the rise
  read: number; // how many of them the dead page's live region already read
};

/** How many of n revival lines are due `ms` after landing: line k at k × seconds / (n − 1). */
export const due = (n: number, seconds: number, ms: number) =>
  n < 2 || ms >= seconds * 1000 ? n : Math.floor((ms * (n - 1)) / (seconds * 1000)) + 1;

/** The whole seconds left before the rise card is available. */
export const left = (seconds: number, ms: number) => Math.max(0, Math.ceil(seconds - ms / 1000));

/** Ms until the next line dries, the next whole second passes or zero; undefined once nothing is left. */
export function next(sp: Spirit, ms: number) {
  const n = sp.lines.length;
  if (left(sp.seconds, ms) === 0) return undefined;
  const line = sp.shown < n && n > 1 ? (sp.shown * sp.seconds * 1000) / (n - 1) - ms : Infinity;
  return Math.max(0, Math.min(line, 1000 - (ms % 1000), sp.seconds * 1000 - ms));
}

type Say = (key: string) => string;

// A log position that survives a trim or a room change's reset: lines ever pushed, not an index.
export const end = (lines: DetailLine[]) => logMark(lines).gone + lines.length;
const since = (lines: DetailLine[], at: number) =>
  lines.splice(Math.max(0, at - logMark(lines).gone));

// The player's death, from its receipt: a fight it closed is the one they fell in; else the room
// it left (or is in) shows the dead page (book-ui.md, Dead page), whatever page was open.
export function fall(s: Logs, command_id: string, from = end(s.log)) {
  s.died = command_id;
  if (s.down) return; // book-ui.md, A second death: the page keeps the first death
  s.woke = from; // before the receipt's own lines
  if (s.closing) s.fell = s.ended;
  else
    [s.down, s.ended] = [
      s.room ?? { title: s.projection.view.place.title.key, log: [] },
      undefined,
    ];
}

/** The death's own lines, before the return's (logs.ts, arrival): the page of the death tells them, and
 * the live region reads them there once. The room's log keeps them only when the player wakes in the
 * room they died in; the fight's page has them already. */
export function tell(s: Logs, last: NarrationRecord, now: GameView, text: Say, was: GameView) {
  const lines = last.lines.slice(0, arrival(s, last));
  if (!lines.length) return;
  const own = { ...last, lines, combat_lines: undefined, round: undefined, cue: undefined };
  const [told] = narrationLines(own, now, text, false, was);
  if (s.room) {
    s.down?.log.push(...told!);
    (s.merged ??= []).push(...told!.map(lineText));
  } else s.log.push(...told!);
  s.woke = end(s.log);
}

const fellIn = (s: Logs) => !!s.ended && s.fell === s.ended;
/** The page's death (book-ui.md, Falling): the closed fight's, or the dead page's room until Let go; a
 * fault ends the dead page, as a reopen does. */
export function fallen(s: Logs, text: Say) {
  if (s.fault) s.down = undefined;
  const dead = s.down && {
    title: text(s.down.title),
    log: s.down.log,
    lines: s.log.slice(0, drawn(s)), // its own only
  };
  return { fell: fellIn(s), dead };
}
/** The dead page's end in the log once the next update came: later lines wait for Let go, unread. */
export const drawn = (s: Logs) =>
  s.down?.to === undefined ? undefined : Math.max(0, s.down.to - logMark(s.log).gone);
const dead = (s: Logs) => (fellIn(s) || s.down ? s.projection.view.revival : undefined);

/** Fallen in a fight, where the return's lines start in the log: unread until Let go, the rise or a new
 * fight, so read once. The dead page reads its receipt's as its own log, so they are not held back there. */
export const unheard = (s: Logs) =>
  fellIn(s) && !s.projection.view.combat && s.woke !== undefined
    ? Math.max(0, s.woke - logMark(s.log).gone)
    : undefined;

/** Let go or Back to World closes the ended page or the dead page; Let go with `revival` begins the
 * spirit state, unless a scene is open (it shows instead, book-ui.md Dead page). */
export function letGo(s: Logs, text: Say) {
  const [revival, read, to] = [dead(s), !!s.down, s.down?.to ?? Infinity];
  s.ended = s.down = undefined;
  if (read) s.log.push(...cueLines(s, s.projection.view, text)); // held off the dead page
  if (!revival || s.projection.view.scene) return false;
  const held = since(s.log, s.woke ?? end(s.log));
  s.spirit = {
    lines: revival.lines.map(text),
    seconds: revival.seconds,
    at: Date.now(),
    shown: 0,
    held,
    read: read ? Math.min(held.length, to - (s.woke ?? 0)) : 0, // what the dead page drew
  };
  return true;
}

/** An update in the spirit state: its new lines held; a fault, or an encounter, chapter or scene arriving, ends it
 * (wake's count). */
export function haunt(s: Logs, from: number, chapter: number | undefined) {
  const { combat, scene, chapter: now } = s.projection.view;
  if (combat && s.fight) s.fight.from += s.spirit!.held.length; // what was held logs before the fight
  s.spirit!.held.push(...since(s.log, from));
  return s.fault || combat || scene || now?.index !== chapter ? wake(s) : 0;
}

/** The rise: the held lines logged, the rest of the revival dropped; how many the dead page read. */
export function wake(s: Logs) {
  const read = s.spirit?.read ?? 0;
  s.log.push(...(s.spirit?.held ?? []));
  s.spirit = undefined;
  return read;
}

/** The spirit state's due lines logged; what its card and clock show. */
export function haunting(s: Logs, now: number) {
  const sp = s.spirit;
  if (!sp) return undefined;
  const ms = now - sp.at,
    n = due(sp.lines.length, sp.seconds, ms);
  s.log.push(...sp.lines.slice(sp.shown, n));
  sp.shown = n;
  const spent = Math.min(1, ms / (sp.seconds * 1000)); // the ring drains by elapsed over total
  return {
    seconds: sp.seconds,
    left: left(sp.seconds, ms),
    fraction: 1 - spent,
    next: next(sp, ms),
  };
}

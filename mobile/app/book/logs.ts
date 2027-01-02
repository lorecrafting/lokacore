// size: allow 315, a dead player is told no cue until the waking (loka-czoln); a death's own lines stay on its page (loka-ui449)
// Separate committed combat history from ordinary room/detail narration.
import type { Spirit } from './spirit.ts';
import type {
  Game,
  GameView,
  Projection,
  ElapsedStatus,
  NarrationRecord,
  DecisionResult,
  RoundMark,
} from '../../packages/game-view/session.ts';
import type { Button } from './presenter.ts';
import type { RecapLine } from './recap.ts';
import { drawRound, placeFight, type Fight } from './rounds.ts';
import { cueLine } from './model.ts';
import { LABEL } from './labels.ts';
import { lineText, lineWords, withoutHeading, worded } from './words.ts';
type Say = (key: string) => string;

// One log line per narration record, then the cue (book-ui.md, Live action freshness; pass-1 UO):
// [World lines, combat lines].
export const narrationLines = (
  last: NarrationRecord | undefined,
  view: GameView,
  text: Say,
  past = false,
  was?: GameView,
) => [
  [
    ...rendered(last, view, text, false, was),
    // A restored cue is past: a narrated event says so before it (loka-lsqi, no colon label).
    ...(last?.cue && past
      ? [{ text: 'You remember what you heard earlier.', event: true as const }]
      : []),
    last?.cue ? text(last.cue.key) : '',
  ].filter(Boolean),
  rendered(last, view, text, true, was),
];

export const rendered = (
  last: NarrationRecord | undefined,
  view: GameView,
  text: Say,
  combat: boolean,
  was?: GameView,
) =>
  withoutHeading(
    (last?.lines ?? []).filter((_, i) => !!last?.combat_lines?.includes(i) === combat),
    view,
  ).map((line): DetailLine => {
    const words = fullLine(line, text, view, was);
    // By its key, never its words: a cartridge chooses both (book-ui.md, Gilt).
    if (line.key === view.levelling?.level_up)
      return { text: words, level: true, first: was?.levelling?.level === 1 };
    const mark = last!.round?.[last!.lines.indexOf(line)];
    return mark ? { text: words, mark } : words;
  });

// A refused line (a barred exit) leads with its reason tag (LogLines's doc comment); a quiet line
// keeps its structured identity and count, `text` with " (N times)" once merged (logLines); an away
// recap (recap.ts) holds its settlement's lines and its notes, `text` what is read of it.
export type DetailLine =
  | string
  | { text: string; event: true; gilt?: true }
  | { text: string; level: true; first: boolean }
  | { kind: 'refused'; reason: string; text: string }
  | { quiet: string; plain: string; times: number; text: string }
  | { mark: RoundMark; text: string } // a fight's line, in a world with a queue (rounds.ts)
  | { recap: string[]; notes: string[]; text: string }
  | { fight: RecapLine[]; text: string }; // a closed fight in its room's log, under its title (rounds.ts)
export type Logs = {
  log: DetailLine[];
  combatLog: DetailLine[];
  details: Map<string, DetailLine[]>;
  retry?: { button: Button; detail?: string; item?: string; to?: string; invocation?: string };
  left?: string; // Leave pressed with this speaker's choice open: history cleared once the close commits
  projection: Projection;
  status: ElapsedStatus;
  recovered?: boolean;
  narrationId?: string;
  deed?: NarrationRecord; // the last press whose events the cues read (book-ui.md, Lever and latch)
  died?: string; // the command of the last death read, the cue bus's edge (book-ui.md, Falling)
  confirmedRead?: string;
  returnWorld?: boolean | 'section';
  returnDetail?: string;
  visits?: number; // the page visit a quiet line belongs to, counted when the open pages change
  open?: string;
  merged?: string[]; // lines the live region reads though the room log gets none new: merged quiet lines, a death's (spirit.ts, tell)
  fault?: string;
  title?: { id: string; said?: string }; // the Combat page's: a page turn remounts the page (combat-title.ts)
  // An open elapsed settlement: the view it began at, its held World entries, one per line, and those
  // of them (`told`) that are no one's coming or going, and every foe met in it: a dead one has not left.
  away?: { from: number; was: GameView; log: string[]; told: string[]; foes: string[] };
  ended?: GameView['combat']; // a closed encounter's page, until Back to World (book-ui.md, Closure)
  fell?: GameView['combat']; // the encounter the player died in: its page closes on Let go
  fight?: Fight; // the open fight's place in the room log, until its entry (rounds.ts)
  past?: Fight[]; // closed ones another fight followed before their entry
  hushed?: Set<number>; // the room log's lines the live region skips (rounds.ts)
  closing?: boolean; // this view closed a fight (resetLogs), so a death in it is that fight's
  woke?: number; // where the last death's return starts in the log (spirit.ts, end): held in the spirit state
  spirit?: Spirit; // the spirit state, from Let go to the rise (spirit.ts)
  room?: { title: string; log: DetailLine[] }; // the room this view left, with its log (resetLogs): a death outside a fight keeps it
  down?: Logs['room'] & { to?: number }; // the dead page's (book-ui.md, Dead page): the room died in, until Let go (spirit.ts)
  noted?: Set<string>; // the cue lines logged this room visit
  lies?: true; // the player lies dead until a waking still to come (NarrationRecord)
};

// The display table (book-ui.md Line placement): the player's own buy, sale, take or put, its
// receipt routed to the page it was pressed on, is quiet. Its identity is structured: key, bindings,
// actor, pressed target and page visit. A receipt here is the player's own press, so its one line
// is theirs (another person's action never comes back as the press's receipt).
const QUIET = ['commerce.bought', 'commerce.sold', 'item.taken', 'item.put'];
export function quietOf(
  s: Logs,
  lines: NarrationRecord['lines'] | undefined,
  target?: unknown,
  page?: string,
) {
  const l = lines?.length === 1 ? lines[0]! : undefined;
  // A take or put pressed on the item's own page is in place: quiet is a container's page only.
  const own = Array.isArray(target) && l?.key.startsWith('item.') && target[0] === page;
  if (l && QUIET.includes(l.key) && !own)
    return JSON.stringify([l.key, l.bindings, l.participants?.actor, target, s.visits]);
}

// Every line lands in the room log; `page` (the open page's history) keeps it in place too, unless
// it is quiet: then it is the room log's only, and merges into an equal quiet line just before it.
export function logLines(s: Logs, lines: DetailLine[], page?: DetailLine[], quiet?: string) {
  if (!quiet || !page || lines.length !== 1) {
    page?.push(...lines);
    s.log.push(...lines);
    return;
  }
  const plain = lineText(lines[0]!);
  const last = s.log.at(-1);
  if (typeof last !== 'object' || !('quiet' in last) || last.quiet !== quiet)
    return void s.log.push({ quiet, plain, times: 1, text: plain });
  last.times++;
  last.text = `${plain} (${last.times} times)`;
  (s.merged ??= []).push(plain);
}

// Each log's lines by a number that never shifts: `gone` counts the lines dropped from its front, and
// `drawn` is the first number no page has drawn yet, so a page return or a trim re-dries nothing and
// a quiet merge, in place, is not new (LogLines). `rounds` holds the numbers that begin a receipt's
// lines, so the combat log draws each round as its own block (book-ui.md, Live combat response).
const marks = new WeakMap<
  readonly DetailLine[],
  { gone: number; drawn: number; rounds: number[] }
>();
export const logMark = (lines: readonly DetailLine[]) => {
  const mark = marks.get(lines) ?? { gone: 0, drawn: 0, rounds: [] };
  marks.set(lines, mark);
  return mark;
};
export const markDrawn = (lines: readonly DetailLine[]) => {
  const mark = logMark(lines);
  mark.drawn = mark.gone + lines.length;
};
export const dropLines = (lines: DetailLine[], count = lines.length) => {
  const n = Math.max(count, 0);
  const mark = logMark(lines);
  mark.gone += n;
  mark.rounds = mark.rounds.filter((r) => r > mark.gone);
  return lines.splice(0, n);
};
// The next lines pushed begin a new round (one receipt, one press or one update).
export const newRound = (lines: readonly DetailLine[]) => {
  const mark = logMark(lines);
  const next = mark.gone + lines.length;
  if (next > mark.gone && mark.rounds.at(-1) !== next) mark.rounds.push(next);
};

export const trimLog = (lines: DetailLine[]) => dropLines(lines, lines.length - 200);

export function restoredLogs(game: Game, text: Say): Logs {
  const last = game.lastNarration();
  const { view } = game.view();
  const s: Logs = {
    log: [],
    combatLog: [],
    details: new Map(),
    narrationId: last?.command_id,
    projection: game.view(),
    status: { kind: 'ready' },
    lies: last?.lies,
    ...(view.combat && { fight: { from: 0, rounds: [] } }),
  };
  const [narrated, combat] = narrationLines(last && arrived(s, last), view, text, true);
  const speaker = view.choice && (view.choice.speaker_id ?? 'conversation');
  const page = last?.detail_id ?? speaker;
  if (last?.read && page) detailLines(s, page).push(...narrated);
  else
    logLines(
      s,
      narrated,
      page ? detailLines(s, page) : undefined,
      quietOf(s, last?.lines, last?.detail_id),
    );
  s.log.push(...combat);
  drawRound(s, combat);
  // A talk receipt already holds its prompt (received.ts conversationLines guards the same way).
  if (speaker && !last?.lines.some((l) => l.key === view.choice!.prompt.key))
    detailLines(s, speaker).push(
      lineWords(
        { key: view.choice!.prompt.key, participants: { speaker: view.choice!.speaker_id } },
        text,
        view,
      ),
    );
  s.log.push(...cueLines(s, view, text));
  [s.log, s.combatLog, ...s.details.values()].forEach(markDrawn); // history never dries
  return s;
}

// Each sense cue is one plain World line the first time it shows in a room visit (book-ui.md,
// Sense cues details); one that stops and comes back is not logged again; none on the dead page or
// while the player lies dead.
export function cueLines(s: Logs, view: GameView, text: Say) {
  return (s.down || s.lies ? [] : (view.cues ?? [])).flatMap((c) => {
    const line = cueLine(c, text);
    if ((s.noted ??= new Set()).has(line)) return [];
    s.noted.add(line);
    return [line];
  });
}

export function savedNarration(game: Game, s: Logs, command_id?: string) {
  try {
    return game.lastNarration(command_id);
  } catch (e) {
    s.fault = `Saved result; narration recovery unavailable: ${(e as Error).message}`;
  }
}

export function resetLogs(s: Logs, now: GameView) {
  const was = s.projection.view;
  s.room = undefined; // staying, a death's dead page is this room (spirit.ts fall)
  if (was.place.id !== now.place.id) {
    markDrawn((s.room = { title: was.place.title.key, log: dropLines(s.log) }).log); // drawn: no dry
    s.noted = new Set();
    s.away = s.fight = s.past = undefined; // held lines belong to the room left, as its log
  }
  placeFight(s, was, now);
}

export const combatResult = (d: Extract<DecisionResult, { kind: 'accepted' }> | undefined) =>
  !!d &&
  (['engaged', 'fled'].includes(d.outcome) ||
    d.events.some((e) => e.payload.type === 'attack_result'));

function fullLine(
  line: NarrationRecord['lines'][number],
  text: Say,
  view: GameView,
  was?: GameView,
): string {
  const sentence = lineWords(line, text, view, was);
  if (line.key !== 'item.recovered' || typeof line.bindings?.item !== 'string') return sentence;
  const full = `${sentence} ${text(line.bindings.item)}.`;
  worded.note?.(full, line.key);
  return full;
}

export function detailLines(s: Logs, id: string) {
  if (!s.details.has(id)) s.details.set(id, []);
  return s.details.get(id)!;
}

// Drops each history whose page is not open (book-ui.md Detail-page order), so a late write for a
// closed page is gone by its next visit; a dream's (resumed, not revisited) and an open choice's
// speaker's (its question, as on a cold reopen) stay. A change of open pages is a new visit.
export function visit(s: Logs, open: (string | undefined)[]) {
  const at = JSON.stringify(open);
  if (at !== s.open) s.visits = (s.visits ?? 0) + 1;
  s.open = at;
  const choice = s.projection.view.choice;
  const keep = [...open, choice && (choice.speaker_id ?? 'conversation')];
  for (const id of s.details.keys())
    if (!keep.includes(id) && !id.startsWith('dream:')) s.details.delete(id);
}

// Leave the conversation: a fresh history; an open choice's waits for its close to commit.
export function leaveLog(s: Logs, id: string, open: boolean) {
  if (open) s.left = id;
  else dropLines(s.details.get(id) ?? []);
}

// The committed close of that Leave (its close_choice, or the talk's authored exit) empties the
// history before the reply's own lines; a refused one keeps the question.
export function closedLog(s: Logs, accepted: boolean) {
  if (s.retry?.button.label !== LABEL.leaveConversation || !s.left) return;
  if (accepted) dropLines(s.details.get(s.left) ?? []);
  s.left = undefined;
}

// A flight's or a death's lines stay with the fight; the room reached opens at its arrival line
// (book-ui.md Line placement, loka-glj8), cut by record index before any line is worded.
// No line from the arrival on belongs to the fight left behind.
export const arrived = (s: Logs, last: NarrationRecord): NarrationRecord => {
  const at = arrival(s, last);
  return at
    ? { ...last, lines: last.lines.slice(at), combat_lines: undefined, round: undefined }
    : last;
};
// How many of the receipt's lines come before that arrival. A death with no waking line in its receipt
// has none after: the player lies dead, or fell in a fight that tells no waking. A second death's wait
// whole (book-ui.md, Dead page). ponytail: the record names an arrival (combat-receipt.ts) only for a
// fight's waking line, so off a fight the return room tells all of a waking death's lines, and in one with
// no waking line a rule's line after the fall stays on the fight's page. Upgrade: name it for every death.
export const arrival = (s: Logs, last: NarrationRecord) =>
  last.died && s.down?.to !== undefined
    ? 0
    : (last.arrival ?? (last.died && (last.lies || s.closing) ? last.lines.length : 0));

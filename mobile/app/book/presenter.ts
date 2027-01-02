// size: allow 318, a fight told to its page, its reader and its entry (loka-yv6fu.9); a rule's fault keeps the save (loka-oehox); a waking hours after a death is no absence (loka-czoln)
// The book's words and state over a Game: the offered actions as buttons, the log of what each
// press said, and who came or went. The engine returns structured results; every sentence here is
// the app's own (docs/decisions/owner-decision-presenter-split-2026-10-02.md). No mechanics.
import type {
  Game,
  GameView,
  Reply,
  GameSubscription,
  NarrationRecord,
} from '../../packages/game-view/session.ts';
import { comings, lineText, replyLine, sayers } from './words.ts';
import { actionContext, buttonsOf, intentOf } from './model.ts';

/** A tappable action: its text, the intent it sends, its freshness token and context (Book UI). */
export type Button = {
  label: string;
  action_key: string;
  command?: string; // semantic display metadata; invocation retains its authored key
  target_ids: string[];
  input: object;
  detail_id?: string; // UI owner only; concrete participants retain their wire target contract
  place?: true; // a concrete target offered among GameView's place actions
  pick?: { reason?: string }; // a row of a Pick list (pick.ts); with a reason, its unavailable form
  refused?: string; // the unavailable form, whose press still sends: the engine's refusal is logged
  token?: string; // none: no freshness check (a test's hand-made button)
  context?: string; // only projected buttons can refresh across an unchanged live update
};

/** A card's identity, its React key: two offers that share a label (two Talk dialogues) stay two. */
export const cardKey = (b: Button) =>
  [b.action_key, b.target_ids.join(','), JSON.stringify(b.input)].join(':');

type Say = (key: string) => string;

export type { DetailLine } from './logs.ts';
import {
  arrived,
  cueLines,
  closedLog,
  detailLines,
  visit,
  leaveLog,
  logLines,
  narrationLines,
  quietOf,
  resetLogs,
  restoredLogs,
  type Logs,
} from './logs.ts';
import { named, received } from './received.ts';
import { days, lastDays } from './chronicle.ts';
import { holding, pressedAway, settle } from './recap.ts';
import { drawn, end, fall, fallen, haunt, haunting, letGo, tell, unheard, wake } from './spirit.ts';
import { heard, type Said } from './heard.ts';
import { keptTitle } from './combat-title.ts';
import { closeFight, closing, drawRound, hush, startRound, trimLogs } from './rounds.ts';

function background(
  game: Game,
  update: Extract<GameSubscription, { kind: 'state' }>,
  s: Logs,
  text: Say,
) {
  [s.status, s.returnWorld, s.returnDetail] = [update.status, false, undefined];
  if (update.status.kind === 'error') s.fault = update.status.message;
  if (update.status.kind === 'fault') s.fault = `Time stopped: ${update.status.code}`;
  if (update.status.kind === 'replaced') s.fault = 'This game has been replaced; reopen it.';
  if (s.projection.token === update.projection.token) return;
  const was = s.projection.view,
    now = update.projection.view;
  resetLogs(s, now);
  const away = holding(s, was, now),
    from = end(s.log) + (away?.log.length ?? 0); // a death logs what is held first (narrate)
  if (s.down) s.down.to ??= end(s.log); // the dead page's lines end at the next update (spirit.ts)
  s.projection = update.projection;
  let last: ReturnType<Game['lastNarration']>;
  try {
    last = game.lastNarration();
  } catch (e) {
    s.fault = (e as Error).message;
    return;
  }
  // The hours a dead player lies are no absence, however late the waking (book-ui.md, Away recap).
  if (s.lies && away) away.from = Infinity;
  s.lies = last?.lies;
  // World entries: to the log, or held by the open settlement (book-ui.md, Away recap).
  if (!s.lies) (away?.log ?? s.log).push(...comings(was, now, text));
  if (last && last.command_id === s.narrationId) return;
  if (last) narrate(s, closing(last, was, now), was, now, away, text, from);
}

// A new receipt's lines: World (or the open settlement's lines), and its detail or conversation.
function narrate(
  s: Logs,
  last: NarrationRecord,
  was: GameView,
  now: GameView,
  away: Logs['away'],
  text: Say,
  from: number,
) {
  const [lines, combat] = narrationLines(last, now, text, false, was);
  drawRound(s, combat);
  closeFight(s, last, was, now);
  s.narrationId = last.command_id;
  // A death ends the recap, as a room change does, and is read at once (book-ui.md, Away recap).
  if (last.died && away) away.from = Infinity;
  if (last.died) {
    s.log.push(...(away?.log.splice(0) ?? []));
    away = undefined;
    fall(s, last.command_id, from);
    tell(s, last, now, text, was);
  }
  if (last.missed) s.deed = last; // a round's miss comes on the clock (book-ui.md, Fight music)
  const to = last.detail_id
    ? detailLines(s, last.detail_id)
    : now.choice && detailLines(s, now.choice.speaker_id ?? 'conversation');
  // Read text stays on its page, a room change's fight lines on Combat; the log opens at the arrival.
  if (!last.read) {
    const said = narrationLines(arrived(s, last), now, text, false, was).flat();
    hush(s, last, was, now, said);
    if (away) for (const log of [away.log, away.told]) log.push(...said.map(lineText));
    else s.log.push(...said);
  }
  // A quiet receipt settled in the background is the room log's only, as when restored.
  if (lines.length && !quietOf(s, last.lines, last.detail_id)) to?.push(...lines);
}

const confirmed = (reply: Reply) =>
  reply.kind === 'saved' && ['accepted', 'rejected'].includes(reply.decision.kind);

function finished(game: Game, reply: Reply, was: GameView, s: Logs, text: Say) {
  s.fault =
    reply.kind === 'save_corrupt'
      ? reply.message
      : reply.kind === 'fault'
        ? `Time stopped: ${reply.code}`
        : reply.kind === 'saved' && reply.decision.kind === 'fault'
          ? `Time stopped: ${reply.decision.code}`
          : undefined;
  closedLog(s, reply.kind === 'saved' && reply.decision.kind === 'accepted');
  const line = s.fault ? '' : received(game, reply, was, s, text);
  const now = game.view().view,
    direction = (s.retry?.button.input as { direction?: string } | undefined)?.direction,
    // The exit taken warns once, after the movement line (book-ui.md, Room page anatomy).
    // ponytail: the place-change check (a refused press keeping a stale move retry) has no fixture test.
    warning =
      was.place.id !== now.place.id && was.exits.find((e) => e.direction === direction)?.warning;
  if (!s.fault) s.log.push(...(warning ? [text(warning)] : []), ...cueLines(s, now, text));
  if (s.fault) Object.assign(s, { returnWorld: false, returnDetail: undefined });
  s.projection = game.view();
  s.status =
    reply.kind === 'save_corrupt'
      ? { kind: 'error', reason: 'save_corrupt', message: reply.message }
      : reply.kind === 'fault'
        ? reply
        : reply.kind === 'saved' && reply.decision.kind === 'fault'
          ? { kind: 'fault', code: reply.decision.code }
          : { kind: 'ready' };
  s.recovered = confirmed(reply) && !s.fault;
  s.retry = undefined;
  return line;
}

function liveButton(game: Game, b: Button, label: Say, text: Say, generation: number): Button {
  const { view, token } = game.view();
  return b.token &&
    b.token !== token &&
    !game.pending() &&
    b.context &&
    b.context === actionContext(view, b, generation) &&
    buttonsOf(view, label, text).some(
      (offered) => actionContext(view, offered, generation) === b.context,
    )
    ? { ...b, token }
    : b;
}

function pressed(game: Game, b: Button, detail: string | undefined, s: Logs, text: Say): string {
  s.returnWorld = s.recovered = false;
  pressedAway(s); // an open settlement's held lines log before the press's own
  s.returnDetail = s.confirmedRead = undefined;
  if (!game.pending() && b.action_key === 'give' && b.target_ids.length !== 2) return '';
  const was = game.view().view;
  const [item, to] = named(b, was);
  s.retry ??= {
    button: { ...b, target_ids: [...b.target_ids], input: { ...b.input } },
    detail,
    item: item && text(item),
    to: to && text(to),
  };
  let reply: Reply;
  try {
    reply = game.invoke(intentOf(b));
  } catch (e) {
    s.fault = (e as Error).message;
    s.status = { kind: 'error', message: s.fault };
    s.retry.invocation = game.pendingInvocation();
    return '';
  }
  if (game.pending() && reply.kind !== 'pending' && reply.kind !== 'catching_up') {
    const lines = replyLine(reply, text, game.view().view, undefined, was);
    logLines(s, lines, was.combat ? s.combatLog : detail ? detailLines(s, detail) : undefined);
    return lines.map(lineText).join(' ');
  }
  if (reply.kind === 'pending' || reply.kind === 'catching_up') {
    s.retry.invocation =
      reply.kind === 'catching_up' ? reply.invocation_id : game.pendingInvocation();
    s.recovered = reply.kind === 'catching_up' && ['ready', 'catching_up'].includes(s.status.kind);
    s.status = { kind: reply.kind };
    if (s.recovered) s.fault = undefined;
    return '';
  }
  // Prerequisite state notifications have already consumed ambient changes at the settled frame.
  return finished(game, reply, s.projection.view, s, text);
}

function updated(game: Game, update: GameSubscription, s: Logs, text: Say): boolean {
  s.recovered = false;
  if (update.kind === 'state') {
    background(game, update, s, text);
    settle(s, text);
    // Cues are present tense: never held for the away recap; they log once it settles.
    if (!s.away) s.log.push(...cueLines(s, s.projection.view, text));
    return false;
  }
  if (!s.retry || update.invocation_id !== s.retry.invocation) return false;
  finished(game, update.reply, update.before.view, s, text);
  return true;
}

// Whether a press's answer has not come, and the button that sent it.
const unconfirmed = (game: Game, s: Logs) => ({
  pending: s.status.kind === 'pending' || (s.status.kind === 'error' && game.pending()),
  unsaved: s.retry?.button,
});

function screen(game: Game, s: Logs, label: Say, text: Say, generation: number, was?: Said) {
  const { view, token } = game.view();
  const ghost = haunting(s, Date.now()); // its due lines first, so the live region reads them
  const said = heard(s, view, was, unheard(s) ?? drawn(s)); // before the trim, which drops lines from the front
  const titled = (c: GameView['combat']) => keptTitle(s, c, text, game.opener);
  trimLogs(s, titled);
  said.log = unheard(s) ?? drawn(s) ?? s.log.length;
  const buttons: Button[] = buttonsOf(view, label, text).map((b) => ({
    ...b,
    token,
    context: actionContext(view, b, generation),
  }));
  return {
    view,
    died: s.died,
    deed: s.deed,
    text,
    label,
    buttons,
    log: s.log,
    combatLog: s.combatLog,
    said,
    chronicle: () => (view.closed ? lastDays : days)(game.chronicle(), view, text), // read when its page opens
    title: titled(view.combat ?? s.ended),
    detail: (id: string) => s.details.get(id) ?? [],
    leave: (id: string) => leaveLog(s, id, game.view().view.choice?.speaker_id === id),
    ...unconfirmed(game, s),
    catchingUp: s.status.kind === 'catching_up',
    fault: s.fault,
    stopped: s.fault?.startsWith('Time stopped'), // a rule of ours that failed: the save is good
    noSettings: !!(view.scene || view.combat || view.ancestry_choices), // no way there: Book.tsx statusLine
    returnWorld: s.returnWorld,
    returnDetail: s.returnDetail,
    confirmedRead: s.confirmedRead,
    ended: s.ended,
    ...fallen(s, text),
    spirit: ghost,
    treatment: s.fault ? undefined : view.scene?.treatment, // a fault shows the scene plain (book-ui.md, Book treatments)
  };
}

/** World/detail logs, buttons and presses for one game. */
export function presenter(game: Game) {
  const { text, label } = sayers(game);
  const s = restoredLogs(game, text);
  let generation = 0; // Player receipts invalidate old controls even if the context cycles back.
  let said: Said | undefined;
  const credit = (read: number) => said && (said.log += read); // the dead page read some
  return {
    screen: () => {
      const shown = screen(game, s, label, text, generation, said);
      said = shown.said;
      return shown;
    },
    update: (update: GameSubscription) => {
      startRound(s); // one update or press settles at most one receipt: one round
      const [from, chapter] = [end(s.log), s.projection.view.chapter?.index];
      const terminal = updated(game, update, s, text);
      if (s.spirit) credit(haunt(s, from, chapter));
      if (terminal && s.recovered) generation++;
      return terminal;
    },
    recovered: () => !!s.recovered,
    died: () => s.died, // screen() moves the live region's mark: read the death bare
    // A pending retry keeps the original detail, even when retried from the world.
    press: (b: Button, detail?: string) => {
      startRound(s);
      const line = pressed(game, liveButton(game, b, label, text, generation), detail, s, text);
      if (s.recovered) generation++;
      return line;
    },
    // ponytail: the spirit clock starts at Let go, a page turn before the page lands (spec: the landing).
    leaveCombat: () => void (letGo(s, text) && said && (said.log = s.log.length)), // revival: new to the live region
    rise: () => credit(wake(s)),
    visit: (open: (string | undefined)[]) => visit(s, open),
    startOverFailed(why?: string) {
      if (why !== undefined) s.log.push({ text: `Start over fails. ${why}`, event: true });
    },
  };
}

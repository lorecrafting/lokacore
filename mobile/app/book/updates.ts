// The Book's live updates: each GameView update redraws its pages, restores a remounted pending
// Read or corpse Take, and turns the page on a terminal result.
import { useEffect, useRef } from 'react';
import type { Game, GameSubscription } from '../../packages/game-view/session.ts';
import type { BookProps } from './Book.tsx';
import { WORDS } from './buttons.ts';
import {
  conversation,
  initialPages,
  pagesAfter,
  restoredItemPages,
  things,
  type Page,
} from './model.ts';
import { restoredNoticePages } from './notices.tsx';
import type { presenter } from './presenter.ts';
import { reopened } from './Text.tsx';

export type Presenter = ReturnType<typeof presenter>;
type Screen = ReturnType<Presenter['screen']>;

export type BookState = {
  restoreInvocation: { current: string | undefined };
  current: { current: { stack: Page[]; view: ReturnType<Presenter['screen']>['view'] } };
  setStack: (stack: Page[]) => void;
  setFlip: (next: (f: { turn: number; dir: 1 | -1 }) => { turn: number; dir: 1 | -1 }) => void;
  redraw: (next: (n: number) => number) => void;
};

// A word that opens a conversation (the elder answers "ward") turns to it, as Talk does, whether
// its press settles at once or later.
export const wordTurn = (next: Page[], key: string, was: Screen['view'], now: Screen['view']) =>
  WORDS.includes(key) && !was.choice && now.choice ? [...next, conversation(now)] : next;

// An accepted Open turns from the container's item page to its Inside page (book-ui.md, Item details).
export const openTurn = (
  next: Page[],
  target: string | undefined,
  was: Screen['view'],
  now: Screen['view'],
) => {
  const top = next.at(-1);
  const state = (v: Screen['view']) => things(v).find((e) => e.id === target)?.state;
  return top?.kind === 'thing' &&
    top.id === target &&
    state(was) !== 'open' &&
    state(now) === 'open'
    ? [...next, { kind: 'inside' as const, id: target }]
    : next;
};

export function resultPages(next: Page[], screen: ReturnType<Presenter['screen']>) {
  if (screen.returnWorld && !screen.view.combat) {
    // A Drop from a Contents section keeps that section, as its Back does (loka-8lpm).
    const at =
      screen.returnWorld === 'section' ? next.findLastIndex((p) => p.kind === 'contents') : -1;
    return at >= 0 ? next.slice(0, at + 2) : [];
  }
  if (!screen.returnDetail) return next;
  const index = next.findIndex((p) => p.kind === 'thing' && p.id === screen.returnDetail);
  if (index >= 0) return next.slice(0, index + (next[index + 1]?.kind === 'inside' ? 2 : 1)); // its Inside page stays
  const corpse: Page[] = [{ kind: 'thing', id: screen.returnDetail }];
  return pagesAfter(corpse, screen.view, screen.view);
}
export function firstPages(s: Screen): Page[] {
  if (s.view.closed) return []; // its Chronicle
  const pages = [
    ...restoredNoticePages(s),
    ...restoredItemPages(s.view, s.detail),
    ...initialPages(s.view),
  ];
  const id = reopened(); // the builder's, when nothing else is open, if it can still be read here
  return pages.length || !id ? pages : pagesAfter([{ kind: 'thing', id }], s.view, s.view);
}

const detailId = (page: Page) =>
  page.kind === 'thing' || page.kind === 'notice'
    ? page.id
    : page.kind === 'dialogue'
      ? (page.speaker ?? 'conversation')
      : undefined;
// A closed NPC, item or notice page drops its visit's history, by any route (book-ui.md
// Detail-page order); every redraw sweeps, so a reply that lands after its page closed is gone too.
const visit = (pr: Presenter, stack: Page[]) => pr.visit(stack.map(detailId));

export function useUpdates(p: BookProps, pr: Presenter, s: BookState) {
  const stack = s.current.current.stack;
  const resumes = useRef(0);
  useEffect(() => visit(pr, stack), [pr, stack]);
  useEffect(() => {
    let live = true;
    const unsubscribe = p.game.subscribe((update) => {
      if (update.kind === 'state' && update.resumed) resumes.current++;
      if (live) applyUpdate(p, pr, s, update);
    });
    p.shell.subscribed?.(true);
    return () => {
      live = false;
      unsubscribe();
      p.shell.subscribed?.(false);
    };
  }, [p.game, pr, p.shell.recovered]);
  return { resumes: resumes.current };
}

function applyUpdate(p: BookProps, pr: Presenter, s: BookState, update: GameSubscription) {
  const { current, setStack, setFlip, redraw } = s;
  const before = current.current;
  const fell = pr.died();
  const terminal = pr.update(update);
  const after = pr.screen();
  const died = !!after.dead && after.died !== fell; // the dead page, not a fight's close: turn to it from any page
  let next = died ? [] : pagesAfter(before.stack, before.view, after.view);
  next = restoredCompletion(p, s, update, after, next);
  if (terminal) next = resultPages(next, after);
  if (terminal && update.kind === 'completion')
    next = wordTurn(next, update.intent.action_key, before.view, after.view);
  if (terminal && update.kind === 'completion')
    next = openTurn(next, update.intent.target_ids[0], before.view, after.view);
  current.current = { stack: next, view: after.view };
  visit(pr, next);
  setStack(next);
  if ((terminal || died) && next !== before.stack && (!died || before.stack.length))
    setFlip((f) => ({ turn: f.turn + 1, dir: 1 }));
  redraw((n) => n + 1);
  if (after.pending || after.fault) p.shell.recovered?.(false);
  else if (pr.recovered()) p.shell.recovered?.(true);
}

// A remounted pending Read or corpse Take has no local retry context.
function restoredCompletion(
  p: BookProps,
  s: BookState,
  update: GameSubscription,
  after: Screen,
  next: Page[],
) {
  if (update.kind !== 'completion' || update.invocation_id !== s.restoreInvocation.current)
    return next;
  s.restoreInvocation.current = undefined;
  if (
    update.reply.kind === 'saved' &&
    update.reply.decision.kind === 'accepted' &&
    update.reply.decision.outcome === 'read'
  )
    next = [...restoredItemPages(after.view, after.detail, update.intent.target_ids[0]), ...next];
  if (
    update.reply.kind === 'saved' &&
    update.reply.decision.kind === 'accepted' &&
    update.reply.decision.outcome === 'taken'
  )
    next = takenPages(p, update.reply.command_id, after, next);
  return next;
}

// A restored corpse Take returns to the corpse's page once its receipt names the pickup.
function takenPages(p: BookProps, command_id: string | undefined, after: Screen, next: Page[]) {
  let receipt: ReturnType<Game['lastNarration']>;
  try {
    receipt = p.game.lastNarration(command_id);
  } catch {
    receipt = undefined; // presenter owns the storage fault shown to the player
  }
  if (receipt && receipt.command_id === command_id && receipt.pickup_name && receipt.detail_id)
    return resultPages(next, { ...after, returnDetail: receipt.detail_id, returnWorld: false });
  return next;
}

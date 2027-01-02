// The real game `bin/loka roam` plays (docs/design/story-tooling.md §2b W1) and what counts as a break
// in it: a button on offer that is not accepted, time that does not move on, a rule's answer that is
// dropped, an error thrown, a save that does not reopen as it was, and a page with nothing left to press.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { DecisionResult, GameView } from '../src/contracts.gen.ts';
import { encode, type Json } from '../src/foundation/canonical.ts';
import { frozenClock, replay, type Step } from '../../../mobile/app/author/place.ts';
import type { Intent } from '../../../mobile/packages/game-view/session.ts';
import {
  KERNEL_ID,
  openGame,
  type Bundled,
} from '../../../mobile/authority/local-story/session.ts';
import { dropped, memory } from './checkpoints.ts';
import { presses } from './press.ts';

/** What one step did: the saved decision, or why it is a break. */
export type Sent = { why?: string; decision?: Extract<DecisionResult, { kind: 'accepted' }> };
export type Opened = ReturnType<typeof opened>;

export const thrown = (e: unknown) => `threw ${(e as Error).message}`;

/** One game over a save file of its own; `load` opens the file again, as a new launch does. A `kept` save is played
 * on as an updated app would, but for the copy of it: the one here is a copy. */
function saved(bundled: Bundled, kept?: Uint8Array) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-roam-'));
  const file = join(dir, 'save.db');
  if (kept) writeFileSync(file, kept);
  let ids = kept ? 1_000_000 : 0; // mutate-skip: any start past the ids the save holds
  let moved = 0; // mutate-skip: any start
  let sql: DatabaseSync | undefined;
  const shut = () => sql?.isOpen && sql.close();
  const host = {
    kernel_version: `${KERNEL_ID}@${'0'.repeat(40)}`,
    newId: () => `aaaaaaaa-0000-4000-8000-${(++ids).toString().padStart(12, '0')}`, // mutate-skip: any unique id
    time: frozenClock(() => moved),
    ...(kept ? { spare: () => {} } : { dev: true }),
  };
  return {
    file,
    move: (ms: number) => (moved += ms),
    dropped: () => dropped(sql!),
    load() {
      shut();
      sql = new DatabaseSync(file);
      return openGame(memory(sql), bundled, host);
    },
    close() {
      shut();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** The first open. A kept save's clock starts at once, as after a reopen below: a story with a recap leaves the time
 * away to the first pulse, and the wait to come would count as that. */
function begun({ load, close }: ReturnType<typeof saved>, kept: boolean) {
  try {
    const game = load();
    if (kept) game.pulse('active');
    return game;
  } catch (e) {
    close();
    throw e;
  }
}

/** A new game to play and to judge, or a `kept` save opened in `bundled`; `close` removes its `file`. */
export function opened(bundled: Bundled, kept?: Uint8Array) {
  const own = saved(bundled, kept);
  const { file, load, move, close, dropped } = own;
  let game = begun(own, !!kept);
  const view = () => game.view().view as GameView;
  const seen = () => ({ ...view(), entity_order: Object.keys(game.world().entities) });
  return {
    file,
    game: () => game,
    view,
    offered: () => presses(view(), game),
    close,
    /** One step as `bin/loka check` replays it. */
    send(step: Step): Sent {
      let decision: Sent['decision'];
      const invoke = (intent: Intent) => {
        const reply = game.invoke(intent);
        if (reply.kind === 'saved') decision = reply.decision as Sent['decision'];
        return reply;
      };
      const { failed } = replay([step], { ...game, invoke }, move, undefined);
      const why = failed?.replace(/^step 1 /, '') ?? dropped();
      return why === undefined ? { decision } : { why };
    },
    /** The save closed and opened again; why the page, or the order the rules read, is not as it was. */
    reopen(): string | undefined {
      const before = seen();
      try {
        game = load();
      } catch (e) {
        return `the save does not reopen: ${(e as Error).message}`;
      }
      const why = differs(before, seen());
      // An open game's clock starts at its first pulse; without it the wait to come counts as time
      // away, which a replay that never reopens would not repeat.
      game.pulse('active');
      return why;
    },
  };
}

/** The long wait of a player, in real milliseconds. */
export const LONG = 600_000;

/** Why a player is stuck here: the story goes on, and even after a long wait the page has no button. */
export function stuck(open: Opened, send: Opened['send'] = open.send): string | undefined {
  const pressable = () => open.view().closed || open.offered().length > 0;
  if (pressable()) return undefined;
  const { why } = send({ advance: LONG });
  return why ?? (pressable() ? undefined : 'nothing to press, and time changes nothing');
}

function differs(before: object, after: object) {
  const [a, b] = [before, after] as Record<string, Json>[];
  const parts = Object.keys({ ...a, ...b }).filter(
    (k) => encode(a![k] ?? null) !== encode(b![k] ?? null),
  );
  return parts.length ? `the reopened game differs in ${parts.join(', ')}` : undefined;
}

/** An intent without the id of the open choice, which each run of a path issues afresh. */
const pressed = ({ action_key, target_ids, input }: Intent) =>
  encode({ action_key, target_ids, input: { ...input, continuation_id: '' } } as unknown as Json);

const onOffer = (open: Opened, step: Step) =>
  !('intent' in step) || open.offered().some((o) => pressed(o) === pressed(step.intent));

/** What breaks at the end of `steps` in a new game, if they still lead there. Only the last press is
 * looked up on its page: one that is accepted on the way needs no offer. */
function breakOf(open: Opened, steps: Step[]): string | undefined {
  try {
    for (const step of steps.slice(0, -1)) if (open.send(step).why) return undefined;
    const last = steps.at(-1);
    if (last && !onOffer(open, last)) return undefined;
    return (last && open.send(last).why) ?? stuck(open) ?? open.reopen();
  } catch (e) {
    return thrown(e);
  } finally {
    open.close();
  }
}

/** `steps` with every part taken out that the same break does not need: halves first, then smaller
 * parts, at last every pair (sit and stand go only together) and every step. Nothing when the steps
 * do not break in one sitting: the walk also reopened the save on its way. */
export function shrinkSteps(bytes: Bundled, steps: Step[]): Step[] | undefined {
  const why = breakOf(opened(bytes), steps);
  if (!why) return undefined;
  let kept = steps;
  for (let size = steps.length >> 1; size; size = size === 3 ? 2 : size >> 1)
    for (let end = kept.length; end >= size; end -= size > 2 ? size : 1) {
      const without = kept.filter((_, n) => n < end - size || n >= end);
      if (without.length && breakOf(opened(bytes), without) === why) kept = without;
    }
  return kept;
}

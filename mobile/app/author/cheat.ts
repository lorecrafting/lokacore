// Build's cheats (docs/system/cartridge.md#author-preview): the playtest changed by hand, as ordinary invocations
// place.ts records and replays like any other.
import type { Intent, Reply } from '../../packages/game-view/session.ts';
import { caughtUp, describe, type Replayable } from './place.ts';

/** Build's dev-only ask (docs/system/cartridge.md#author-preview), by definition key. */
export type Cheat =
  | { op: 'go_to_room'; room: string }
  | { op: 'set_fact'; fact: string; value: boolean | number | string }
  | { op: 'set_level'; level: number; points: Record<string, number> }
  | { op: 'hold_item'; item: string }
  | { op: 'apply_status'; status: string };

/** A cheat as the ordinary invocation the session decides and records. */
export function cheatIntent(
  cheat: Cheat,
  { id, version }: { id: string; version: string },
  token: string,
): Intent {
  const ref = (kind: string, key: string) => ({
    cartridge_id: id,
    cartridge_version: version,
    kind,
    key,
  });
  const input = () => {
    if (cheat.op === 'go_to_room') return { room: ref('room', cheat.room) };
    if (cheat.op === 'hold_item') return { item: ref('item', cheat.item) };
    if (cheat.op === 'apply_status') return { status: ref('status', cheat.status) };
    if (cheat.op === 'set_fact') return { fact: ref('fact', cheat.fact), value: cheat.value };
    const allocated = Object.entries(cheat.points).map(([key, points]) => ({
      attribute: ref('attribute', key),
      points,
    }));
    return { level: cheat.level, allocated };
  };
  return {
    action_key: `dev_${cheat.op}`,
    target_ids: [],
    input: input(),
    view_freshness_token: token,
  } as unknown as Intent;
}

const REFUSED: Record<Cheat['op'], Record<string, string>> = {
  go_to_room: {
    not_found: 'no such room in this world',
    invalid_state:
      'already there, the room is underwater, or in a fight, not standing, in water, riding, escorting, leading a group, on a patrol or expedition, in a scene, at an open choice or before the ancestry choice; finish that first',
  },
  set_fact: {
    not_found: 'no such fact in this world',
    invalid_state:
      'already that value, the wrong type or range, per subject, owned by a mechanic, or the ancestry choice is still open',
  },
  set_level: {
    not_found: 'no such attribute in this world',
    invalid_state:
      'already that level and those points, no levelling, past the top level, fewer points than already allocated, or more points than the level grants',
  },
  hold_item: {
    not_found: 'no such item in the game',
    invalid_state:
      'already held, used up, too heavy to carry, or the ancestry choice is still open',
  },
  apply_status: {
    not_found: 'no such status in this world',
    invalid_state:
      'it is already on the player for longer or for good, something keeps it off, the player is dead, or the ancestry choice is still open',
  },
};
const LABEL: Record<Cheat['op'], string> = {
  go_to_room: 'Go to room',
  set_fact: 'Set fact',
  set_level: 'Set level',
  hold_item: 'Hold item',
  apply_status: 'Apply status',
};
/** The author's plain words for a cheat's reply; empty when it was accepted. */
export function cheatNote(op: Cheat['op'], reply: Reply) {
  if (reply.kind === 'saved' && reply.decision.kind === 'accepted') return '';
  const code =
    reply.kind === 'saved' && reply.decision.kind === 'rejected' && reply.decision.error.code;
  return `${LABEL[op]} ${reply.kind === 'pending' ? 'not confirmed' : 'refused'}: ${(code && REFUSED[op][code]) || describe(reply)}.`;
}

/**
 * Sends a cheat once the time due is delivered: a reply held for catch-up would land on a later pulse,
 * unrecorded and after the author read it as refused. Returns the note: `kept` (a stop note still true of
 * the path) when the cheat was accepted, so a cheat does not hide why the replay stopped.
 */
export function sendCheat(
  game: Replayable,
  cheat: Cheat,
  manifest: { id: string; version: string },
  kept = '',
) {
  const after = caughtUp(game);
  if (after !== 'ready') return `Not sent, the game is still catching up: ${after}.`;
  return cheatNote(cheat.op, game.invoke(cheatIntent(cheat, manifest, game.view().token))) || kept;
}

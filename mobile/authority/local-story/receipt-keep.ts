// Which receipts a save keeps (save.md, Receipts): the newest, and the older ones a reader still needs.
import type { Command } from '../../../kernel/ts/src/contracts.gen.ts';
import { units } from '../../../kernel/ts/src/mechanics/calendar.ts';
import type { Accepted, World } from '../../../kernel/ts/src/runtime/decision.ts';
import { routine } from '../../packages/game-view/line_words.ts';
import { combatLines } from './combat-lines.ts';
import { corrupt, unreadable, type Db } from './store.ts';

/** How many of the newest receipts stay whole: room to debug a player's report, not derived. */
const WINDOW = 1000;

/** The session's own invocation ids, numbered from 1 in a run: they compare as their numbers. */
const SESSION = '00000000-0000-4000-8000-';
export const sessionId = (n: number) => `${SESSION}${n.toString(16).padStart(12, '0')}`;
export const pressed = (invocation_id: string) => invocation_id.startsWith(SESSION);

/** The highest session id with a receipt in `scope`, 0 without one: ids continue from it (a new game's
 * scope starts again at 1). One step by the receipts' key. */
export function lastId(db: Db, scope: string): number {
  const last = db.getFirstSync<{ id: string | null }>(
    `SELECT max(invocation_id) AS id FROM receipt WHERE scope = ?
     AND invocation_id BETWEEN ? AND ? || 'ffffffffffff'`,
    scope,
    SESSION,
    SESSION,
  )!.id;
  return last ? parseInt(last.slice(-12), 16) : 0;
}

type Row = { row: number; invocation_id: string; command: string; response: string };

/**
 * Deletes the receipt that this commit's own pushed out of the window, unless a reader still needs it.
 * Runs in the commit's transaction. Each receipt is judged as it leaves (again while coalesced ticks
 * replace the newest one), never later: one kept as then the newest of its kind stays, and nothing
 * dropped is needed later.
 */
export function prune(db: Db, next: World, scope: string) {
  try {
    const r = db.getFirstSync<Row>(
      `SELECT rowid AS row, invocation_id, command, response FROM receipt NOT INDEXED
       WHERE rowid = (SELECT max(rowid) FROM receipt) - ? AND scope = ?`,
      WINDOW,
      scope,
    );
    if (r && !needed(db, next, scope, r)) db.runSync('DELETE FROM receipt WHERE rowid = ?', r.row);
  } catch (e) {
    // A damaged old receipt stays, as at open, and never stops a press.
    if (!unreadable(e) && !corrupt(e) && !(e instanceof TypeError)) throw e;
  }
}

function needed(db: Db, next: World, scope: string, r: Row) {
  const d = JSON.parse(r.response) as Accepted;
  const newer = (what: string) => {
    const { found } = db.getFirstSync<{ found: number }>(
      `SELECT EXISTS (SELECT rowid FROM receipt NOT INDEXED
       WHERE rowid > ? AND scope = ? AND (${what})) AS found`,
      r.row,
      scope,
    )!;
    return found;
  };
  if (r.invocation_id === sessionId(lastId(db, scope))) return true; // the next press's id follows it
  if (d.kind !== 'accepted') return false;
  const died = d.events.some(
    (e) => e.payload.type === 'entity_died' && !e.payload.victim_definition,
  );
  return (
    told(next, d) ||
    crossesDay(next, d) ||
    opensFight(next, d) ||
    /^dev_/.test((JSON.parse(r.command) as Command).payload.type) || // receipt-save.ts, CHEATS
    !newer(`json_extract(response, '$.kind') = 'accepted'`) || // the open's newestReceipt
    // The narration a reopen shows. A Take's may be no corpse's (narration.ts), so none counts as newer.
    ((!!d.narration?.length || d.outcome === 'taken' || died) &&
      !newer(`json_array_length(response, '$.narration') > 0`))
  );
}

/** A line the Chronicle shows, now or once the fight now on is over. */
function told(w: World, d: Accepted) {
  const lines = d.narration ?? [];
  const fight = combatLines(w, d, lines, true);
  return lines.some((l, i) => !fight.includes(i) && !routine(l.key));
}

/** The Chronicle's day of a later entry is the last advance kept before it: a dropped one crosses none. */
function crossesDay(w: World, d: Accepted) {
  const { day } = units(w.cartridge);
  return d.delta.ops.some(
    (o) => o.op === 'time.advance' && Math.floor(o.from / day) !== Math.floor(o.to / day),
  );
}

/** The Combat page asks who opened a fight for as long as it is on (combat-receipt.ts, opener). */
const opensFight = (w: World, d: Accepted) =>
  d.delta.ops.some(
    (o) => o.op === 'encounter.open' && w.state.encounters?.[o.encounter_id]?.status === 'open',
  );

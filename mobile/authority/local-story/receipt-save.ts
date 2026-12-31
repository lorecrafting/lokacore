import { knowledgeSave } from './knowledge-save.ts';
import { patrolSave } from './patrol-save.ts';
import { expeditionSave } from './expedition-save.ts';
import { newestReceipt } from './receipt-history.ts';
import { liquidSave } from './liquid-save.ts';
import { dialogueSave } from './dialogue-save.ts';
import { escortSave } from './escort-save.ts';
import { jobSave } from './job-save.ts';
import type { World } from '../../../kernel/ts/src/runtime/decision.ts';
import type { Db, Meta } from './store.ts';

// A save holding an accepted cheat opens only on a dev host. Only its receipt says so (and it
// stays: receipt-keep.ts), so this one read passes over them all: SQLite's text search, then a match's
// JSON alone. JSON.parse, as a replay reads the command: json_extract takes a duplicate key's first; an escape (char 92) may spell the type.
// ponytail: under 1 ms per 1,000 receipts on the M1; a mark in the save itself would end it.
const CHEATS = `SELECT command FROM receipt WHERE (instr(command,'dev_') OR instr(command,char(92)))
  AND json_extract(response,'$.kind')='accepted'`;
const hasDevReceipt = (db: Db) =>
  db
    .getAllSync<{ command: string }>(CHEATS)
    .some((r) => /^dev_/.test(JSON.parse(r.command)?.payload?.type));

/** The rows a next command would trip on, and the newest receipt; no other receipt is read back
 * (save.md, What reopen proves). */
export function receiptRecovery(
  fresh: World,
  world: World,
  db: Db,
  meta: Meta,
  revision: number,
  dev = false,
) {
  if (!dev && hasDevReceipt(db)) throw new SyntaxError('malformed JSON: a dev save');
  newestReceipt(world, db, meta, revision);
  jobSave(fresh, world);
  knowledgeSave(world);
  patrolSave(world);
  expeditionSave(world);
  liquidSave(fresh, world);
  dialogueSave(world);
  escortSave(world);
}

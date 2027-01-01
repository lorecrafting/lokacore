// One run of the app on real files: real SQLite, a real rename for the phone's move, and each statement and file
// operation told before it happens, so a test can fail or kill the process there.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { localSession, type Bundled } from '../session.ts';
import type { Files } from '../spare.ts';
import type { Db } from '../store.ts';

/** One run of the app on the save in `dir`. `step` is told each statement and file operation before it happens. */
export function launch(
  dir: string,
  wall: number,
  b: Bundled,
  {
    step = (_: string) => {},
    move = renameSync,
    given = (_: DatabaseSync) => {}, // the connection as SQLite hands it over
  } = {},
) {
  const path = (suffix: string) => join(dir, `save.db${suffix}`);
  const held: { sql?: DatabaseSync } = {};
  const adapt = (sql: DatabaseSync): Db & { closeSync(): void } => ({
    execSync: (q) => (step(q), void sql.exec(q)),
    runSync: (q, ...p) => (step(q), sql.prepare(q).run(...p)),
    getFirstSync: <T>(q: string, ...p: (string | number | null)[]) =>
      (sql.prepare(q).get(...p) ?? null) as T | null,
    getAllSync: <T>(q: string, ...p: (string | number | null)[]) => sql.prepare(q).all(...p) as T[],
    isInTransactionSync: () => sql.isTransaction,
    closeSync: () => (step('close'), sql.close()),
  });
  const close = () => {
    if (held.sql?.isOpen) held.sql.close();
    held.sql = undefined;
  };
  const files: Files = {
    path,
    open: (suffix) => (step(`open ${suffix}`), adapt(new DatabaseSync(path(suffix)))),
    remove: (suffix) => (step(`remove ${suffix}`), rmSync(path(suffix), { force: true })),
    keep() {
      close();
      step('keep');
      move(path(''), path('.kept'));
    },
  };
  const session = localSession(
    () => {
      step('open');
      given((held.sql = new DatabaseSync(path(''))));
      return adapt(held.sql);
    },
    () => (close(), step('remove'), rmSync(path(''))),
    b,
    {
      kernel_version: `loka-kernel@${'0'.repeat(40)}`,
      newId: randomUUID,
      time: { wall: () => wall, monotonic: () => 0 },
    },
    files,
  );
  return { session, close, sql: () => held.sql! };
}
export type App = ReturnType<typeof launch>;
export const press = ({ session }: App) =>
  assert.equal(
    session.game()!.invoke({ action_key: 'look' as never, target_ids: [], input: {} }).kind,
    'saved',
  );
export const run = ({ sql }: App) => sql().prepare('SELECT run_id FROM save').get()!.run_id;
export const names = (dir: string) => readdirSync(dir).sort();
export const day = (dir: string, suffix: string) => {
  const sql = new DatabaseSync(join(dir, `save.db${suffix}`)); // not read-only: a killed process's journal rolls back
  try {
    return Number(sql.prepare('PRAGMA user_version').get()!.user_version);
  } finally {
    sql.close();
  }
};

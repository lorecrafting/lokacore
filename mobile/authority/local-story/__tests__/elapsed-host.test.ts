// Controlled host clocks and real rollback-journal SQLite for elapsed integration regressions.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { after } from 'node:test';
import { encode, type Json } from '../../../../kernel/ts/src/foundation/canonical.ts';
import { read } from '../../../../kernel/ts/test/read.ts';
import { newWorld } from '../../../../kernel/ts/src/index.ts';
import { receiptHistory } from '../receipt-history.ts';
import { cartridgeOf, CONTEXT, openGame, SEED } from '../session.ts';
import { load, type Db } from '../store.ts';

// The engine drops a rule's answer to a due job whatever its fault, a bug of its own too, so a file whose tests leave
// one here fails at its end. A test that expects some takes them out.
export const dropped: string[] = [];
after(() => assert.equal(dropped.length, 0, `${process.argv[1]} dropped:\n${dropped.join('\n')}`));

export function elapsedBundle(policy: object = {}, calendar: object = {}) {
  const c = structuredClone(read('protocol/fixtures/cartridge_ferry_hash.json').value);
  c.manifest.time_policy = { profile: 'real_elapsed', rate: 50, ...policy };
  c.manifest.requires.kernel_api.at_least = '1.1';
  c.calendar = { ...c.calendar, start: 64800, ...calendar };
  for (const scripted of Object.values(c.scripted_actions) as any[]) delete scripted.duration;
  return bundled(c);
}

/** A cartridge as the host's {canonical, sha256}: the kernel's canonical text, so its content hash holds. */
export function bundled(c: Json) {
  const canonical = encode(c);
  return { canonical, sha256: createHash('sha256').update(canonical).digest('hex') };
}

export function sqliteHost(
  path = ':memory:',
  clock = { wall: 10000, mono: 0 },
  kernel_version = `loka-kernel@${'0'.repeat(40)}`,
) {
  const sql = new DatabaseSync(path);
  sql.exec('PRAGMA page_size = 512');
  const fault = { kind: '' as '' | 'failed' | 'lost', armed: false, reads: false, inserted: false };
  const readFault = () => {
    if (fault.reads) sql.prepare('SELECT * FROM unavailable_elapsed_reads').get();
  };
  const db: Db = {
    execSync(q) {
      const before = sql.isTransaction;
      try {
        sql.exec(q);
      } catch (e) {
        if (fault.armed && before) {
          fault.armed = false;
          fault.reads = true;
        }
        throw e;
      }
      if (fault.armed && fault.kind === 'lost' && before && !sql.isTransaction) {
        fault.armed = false;
        fault.reads = true;
        throw new Error('lost COMMIT acknowledgement');
      }
    },
    runSync(q, ...p) {
      if (fault.armed && fault.kind === 'failed' && !fault.inserted) {
        fault.inserted = true;
        sql.exec('INSERT INTO child VALUES (1)'); // real deferred constraint: COMMIT fails
      }
      if (String(p[0]).includes('"evaluation.delivery_dropped"')) dropped.push(String(p[0]));
      return sql.prepare(q).run(...p);
    },
    getFirstSync<T>(q: string, ...p: (string | number | null)[]) {
      readFault();
      return (sql.prepare(q).get(...p) ?? null) as T | null;
    },
    getAllSync<T>(q: string, ...p: (string | number | null)[]) {
      readFault();
      return sql.prepare(q).all(...p) as T[];
    },
    isInTransactionSync: () => sql.isTransaction,
  };
  let n = 0;
  const host = {
    kernel_version,
    newId: () => `aaaaaaaa-0000-4000-8000-${(++n).toString().padStart(12, '0')}`,
    time: { wall: () => clock.wall, monotonic: () => clock.mono },
  };
  return { sql, db, host, clock, fault };
}

export function elapsedHost(
  path = ':memory:',
  clock = { wall: 10000, mono: 0 },
  bundle = elapsedBundle(),
  kernel_version = `loka-kernel@${'0'.repeat(40)}`,
) {
  const p = sqliteHost(path, clock, kernel_version);
  return { ...p, bundle, game: openGame(p.db, bundle, p.host) };
}

// Cold-reopens the save file at `path` on a fresh connection through openGame, the app's launch
// path (its refusal, e.g. save_corrupt, throws); each sampler save file gets one call after its
// last scripted move (loka-dgl6). The caller's committed connection may stay open. A launch no
// longer replays receipts, so this does: determinism stays covered for every sampler.
export function coldReopen(
  path: string,
  bundle: ReturnType<typeof elapsedBundle>,
  kernel_version?: string,
) {
  const { db, sql } = elapsedHost(path, undefined, bundle, kernel_version);
  const fresh = newWorld(cartridgeOf(bundle), CONTEXT as never, SEED as never);
  const saved = load(db, fresh, () => assert.fail('the save exists'), true)!;
  receiptHistory(fresh, saved.world, db, saved.meta, saved.revision);
  sql.close();
}

export const checkpoint = (sql: DatabaseSync) => ({
  ...sql.prepare('SELECT wall_ms, remainder, target FROM elapsed').get(),
});
export const receipts = (sql: DatabaseSync) =>
  sql.prepare('SELECT count(*) AS n FROM receipt').get()!.n;

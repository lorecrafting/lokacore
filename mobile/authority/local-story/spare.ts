// One spare copy of the save a day (docs/system/save.md, The spare copy): two names beside the save, and only a
// copy that the game itself opened is marked good, by its day, before the older one goes.
import { corrupt, identityOf, type Db } from './store.ts';

/** The files beside the save, by what follows its name ('' is the save itself); the app passes them in. */
export type Files = {
  open(suffix: string): Db & { closeSync(): void };
  remove(suffix: string): void; // a missing file: nothing to do
  path(suffix: string): string; // the name SQLite writes it under
  /** Closes the save and sets it aside as `.kept`: no file is left under the save's name. */
  keep(): void;
};
export type Copy = { suffix: string; day: number };

function use<T>(files: Files, suffix: string, f: (db: Db) => T): T {
  const db = files.open(suffix);
  try {
    return f(db);
  } finally {
    db.closeSync();
  }
}

// `fullfsync`: the copy is on the disk, not in the drive's cache, before anything older goes.
const write = (files: Files, db: Db, suffix: string) =>
  db.execSync(`PRAGMA fullfsync = ON; VACUUM INTO '${files.path(suffix).replaceAll("'", "''")}'`);

const count = (db: Db, pragma: 'user_version' | 'page_count') =>
  db.getFirstSync<Record<string, number>>(`PRAGMA ${pragma}`)![pragma]!;

function dayOf(files: Files, suffix: string) {
  let day = 0;
  try {
    day = use(files, suffix, (db) => count(db, 'user_version'));
  } catch (e) {
    if (!corrupt(e)) throw e; // an I/O error: the copy may be good
  }
  if (!day) files.remove(suffix); // never finished, or only made by looking for it
  return day;
}

/** The copies marked good, the newest first. A name that cannot be read hides no good copy under the other. */
function marked(files: Files): Copy[] {
  const copies: Copy[] = [];
  let unread: unknown;
  for (const suffix of ['.a', '.b'])
    try {
      const day = dayOf(files, suffix);
      if (day) copies.push({ suffix, day });
    } catch (e) {
      unread = e;
    }
  if (unread && !copies.length) throw unread;
  return copies.sort((x, y) => y.day - x.day);
}

/** Of a run that was started over: the app stopped before it forgot the copy. */
function abandoned(files: Files, db: Db, { suffix }: Copy) {
  const run = quietly(() => use(files, suffix, identityOf)?.run_id);
  return !!run && run !== identityOf(db)?.run_id;
}

// The daily open reads the rows it needs and no more; this reads every page and index entry.
function intact(db: Db) {
  const [found] = db.getAllSync<{ integrity_check: string }>('PRAGMA integrity_check(1)');
  if (found?.integrity_check !== 'ok')
    throw new Error(`the copy is malformed: ${found?.integrity_check}`);
}

function make(files: Files, opens: (db: Db) => void, at: Date, db: Db, whole = false) {
  const today = at.getFullYear() * 10000 + (at.getMonth() + 1) * 100 + at.getDate();
  const copies = marked(files);
  if (!identityOf(db)) throw new Error('no save to copy'); // emptied while it was played: its copy would open as a new game
  const stale = copies.some((copy) => abandoned(files, db, copy)); // or a damaged run_id reads as another run's
  if (!whole && !stale && copies.some(({ day }) => day === today)) return;
  const old = copies[0]?.suffix;
  const to = old === '.a' ? '.b' : '.a';
  files.remove(to);
  try {
    if (count(db, 'user_version')) db.execSync('PRAGMA user_version = 0'); // a save played on from a copy still has its day
    write(files, db, to);
    use(files, to, (db) => {
      if (whole) intact(db);
      opens(db);
      db.execSync(`PRAGMA fullfsync = ON; PRAGMA user_version = ${today}`);
    });
  } catch (e) {
    files.remove(to);
    throw e;
  } finally {
    db.execSync('PRAGMA fullfsync = OFF');
  }
  if (old) files.remove(old);
  if (stale) ['.kept', '.kept-journal'].forEach(files.remove);
}

/** Start over: nothing of the old run is offered in the new game. */
const forget = (files: Files) => ['.a', '.b', '.kept', '.kept-journal'].forEach(files.remove);

/** What `f` answers; a failure may not hide what the caller already knows. */
export function quietly<T>(f: () => T): T | undefined {
  try {
    return f();
  } catch {
    return undefined; // mutate-skip: what falling off the end answers too
  }
}

/** `opens` is the open every start makes: it throws on a save the game refuses. `now` is the wall clock. */
export const spareCopy = (files: Files, opens: (db: Db) => void, now: () => number) => ({
  /** Makes today's copy of the open save, once a day. A failure leaves the older copy; the next hide tries again. */
  copy: (db: Db) => quietly(() => make(files, opens, new Date(now()), db)),
  /** A copy of the save as it is now, every page of it checked, before a fit writes (fit.ts); throws when none could be made. */
  whole: (db: Db) => make(files, opens, new Date(now()), db, true),
  /** The newest good copy the game opens now; one it refuses stays. Throws where one may be good but cannot be opened now. */
  find: () =>
    marked(files).find(({ suffix }) => {
      try {
        use(files, suffix, opens);
        return true;
      } catch (e) {
        if (corrupt(e) || (e as { cause?: { kind?: string } }).cause?.kind) return false;
        throw e; // a full disk, a lock: Start over would delete it unseen
      }
    }),
  /** A save without tables beside a good copy was lost: refused, never a new game without a word. */
  refuseLost(db: Db) {
    const none = quietly(() => !db.getFirstSync('SELECT 1 FROM sqlite_master')); // a damaged file: the open says so
    if (!none || !marked(files).length) return;
    const cause = { kind: 'save_corrupt', replace: true, empty: !count(db, 'page_count') };
    throw Object.assign(new Error('the save is empty'), { cause });
  },
  /** Plays on from the copy, which stays; the damaged save is set aside, and an empty one, holding nothing, goes. */
  restore(suffix: string, empty: boolean | undefined, remove: () => void) {
    if (empty) remove();
    else files.keep();
    try {
      use(files, suffix, (db) => write(files, db, ''));
    } catch {
      files.remove(''); // half a file would be set aside over the damaged save by the next press
    }
  },
  forget: () => forget(files),
});

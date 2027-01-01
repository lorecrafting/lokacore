// The files beside the save (authority/local-story/spare.ts) on the phone and in the browser.
import { File, Paths } from 'expo-file-system';
import {
  backupDatabaseSync,
  defaultDatabaseDirectory,
  deleteDatabaseSync,
  openDatabaseSync,
  type SQLiteDatabase,
} from 'expo-sqlite';
import type { Files } from '../authority/local-story/spare.ts';
import { corrupt } from '../authority/local-story/store.ts';
import { webDb } from './sqlite-web.ts';

/** `held` is the open save, `close` closes it. */
type Save = { held: () => SQLiteDatabase | undefined; close: () => void };
const path = (name: string) => (suffix: string) => `${defaultDatabaseDirectory}/${name}${suffix}`;

/** expo-file-system's `document` holds expo-sqlite's own directory. */
export function phoneFiles(name: string, { close }: Save): Files {
  const file = (suffix: string) => new File(Paths.document, 'SQLite', name + suffix);
  const remove = (suffix: string) => {
    if (file(suffix).exists) file(suffix).delete();
  };
  return {
    path: path(name),
    remove,
    open: (suffix) => openDatabaseSync(name + suffix),
    keep() {
      close();
      for (const suffix of ['-journal', '']) remove(`.kept${suffix}`); // never an old journal beside a new `.kept`
      for (const suffix of ['', '-journal'])
        if (file(suffix).exists) file(suffix).moveSync(file(`.kept${suffix}`));
    },
  };
}

/** A browser cannot rename a file. SQLite's backup copies a save with a damaged page, but not one whose
 * first page is gone or that is cut short: that one is lost (save.md, The spare copy). */
export function webFiles(name: string, { held, close }: Save): Files {
  const remove = (suffix: string) => deleteDatabaseSync(name + suffix);
  const open = (suffix: string) => {
    const db = openDatabaseSync(name + suffix);
    return { ...webDb(db), closeSync: () => db.closeSync() };
  };
  const keep = () => {
    remove('.kept');
    const kept = openDatabaseSync(`${name}.kept`);
    let whole = true;
    try {
      backupDatabaseSync({ sourceDatabase: held()!, destDatabase: kept });
    } catch (e) {
      if (!corrupt(e)) throw e; // a full disk: the save stays
      whole = false;
    } finally {
      kept.closeSync();
    }
    if (!whole) remove('.kept');
    close();
    remove('');
  };
  return { path: path(name), remove, open, keep };
}

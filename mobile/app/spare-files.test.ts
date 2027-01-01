// How the phone and the browser set a damaged save aside (save.md, The spare copy), over real files.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'; // prettier-ignore
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { spareFiles } from './__tests__/spare-files.ts';

const folder = (t: TestContext) => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-spare-files-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'SQLite'));
  const at = (name: string) => join(dir, 'SQLite', name);
  const read = () =>
    Object.fromEntries(
      readdirSync(join(dir, 'SQLite')).map((name) => [name, readFileSync(at(name), 'utf8')]),
    );
  return { dir, at, read };
};

// Breaks: the phone looks outside expo-sqlite's folder; the move refuses over an earlier `.kept`; the save's journal
// stays, or an earlier `.kept-journal` is left beside the new file, where SQLite would roll it back into it.
test('the phone moves the closed save and its journal together over an earlier kept one', (t) => {
  const { dir, at, read } = folder(t);
  let open = true;
  class File {
    path: string;
    constructor(...parts: string[]) {
      this.path = join(...parts);
    }
    get exists() {
      return existsSync(this.path);
    }
    delete() {
      rmSync(this.path);
    }
    moveSync(to: File) {
      assert.ok(!open && !to.exists); // expo refuses a target that exists
      renameSync(this.path, to.path);
    }
  }
  const files = spareFiles({}, { File, Paths: { document: dir } }).phoneFiles('save.db', {
    held: () => undefined,
    close: () => void (open = false),
  });
  writeFileSync(at('save.db.kept'), 'earlier');
  writeFileSync(at('save.db.kept-journal'), 'earlier journal');
  writeFileSync(at('save.db'), 'damaged');
  writeFileSync(at('save.db.a'), 'copy');
  files.keep();
  assert.deepEqual(read(), { 'save.db.a': 'copy', 'save.db.kept': 'damaged' });
  writeFileSync(at('save.db'), 'again');
  writeFileSync(at('save.db-journal'), 'journal');
  files.keep();
  assert.deepEqual(read(), { 'save.db.a': 'copy', 'save.db.kept': 'again', 'save.db.kept-journal': 'journal' }); // prettier-ignore
});

// Breaks: a full disk deletes the browser's only damaged save; a save SQLite cannot copy stops the player from playing
// on, or leaves an empty `.kept` that looks like it.
test('the browser keeps what SQLite copies, loses what it cannot, and deletes nothing on another failure', (t) => {
  const { at, read } = folder(t);
  const keep = (backup: () => void) => {
    for (const name of ['save.db', 'save.db.kept']) writeFileSync(at(name), `old ${name}`);
    const sqlite = {
      openDatabaseSync: (name: string) => (writeFileSync(at(name), ''), { closeSync() {} }),
      deleteDatabaseSync: (name: string) => rmSync(at(name), { force: true }),
      backupDatabaseSync: backup,
    };
    const save = { held: () => undefined, close() {} };
    spareFiles(sqlite).webFiles('save.db', save).keep();
  };
  keep(() => writeFileSync(at('save.db.kept'), 'damaged'));
  assert.deepEqual(read(), { 'save.db.kept': 'damaged' });
  keep(() => {
    throw new Error('Error code 26: file is not a database');
  });
  assert.deepEqual(read(), {});
  assert.throws(() =>
    keep(() => {
      throw new Error('Error code 13: database or disk is full');
    }),
  );
  assert.equal(read()['save.db'], 'old save.db');
});

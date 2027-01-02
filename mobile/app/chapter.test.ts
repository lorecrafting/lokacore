// size: allow 596, its cases share one app module run with its native parts replaced
// Execute the app shell with native APIs replaced by controlled Node equivalents.
// This checks the real App -> localSession -> SQLite path, without rendering a phone UI.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { compiled } from '../authority/local-story/__tests__/compiled.ts';
import { checkpoint, elapsedHost } from '../authority/local-story/__tests__/elapsed-host.test.ts';
import { localSession, openGame } from '../authority/local-story/session.ts';
import type { Files } from '../authority/local-story/spare.ts';
import type { Db } from '../authority/local-story/store.ts';
import { LABEL } from './book/labels.ts';
import { locked } from './book/words.ts';
import { hidePulses, tickPulse } from './clock-tick.ts';
import { webDb } from './sqlite-web.ts';

// The pinned app: no author preview, so App mounts the Book alone (author/panel.tsx).
const panel = {
  devClock: false,
  played: (g: unknown) => g,
  restorePlace() {},
  resetPlace() {},
  skew: () => 0,
  useAuthorPanel() {},
};

const stores = { readingSize: () => ({}), pageLight: () => ({}), effectStores: () => ({}) };
const require = createRequire(import.meta.url);
const ts = require('typescript');
const adapt = (sql: DatabaseSync): Db => ({
  execSync: (s) => void sql.exec(s),
  runSync: (s, ...p) => sql.prepare(s).run(...p),
  getFirstSync: <T>(s: string, ...p: (string | number | null)[]) =>
    (sql.prepare(s).get(...p) ?? null) as T | null,
  getAllSync: <T>(s: string, ...p: (string | number | null)[]) => sql.prepare(s).all(...p) as T[],
  isInTransactionSync: () => sql.isTransaction,
});

// Breaks: the app bundles a retired chapter or Lantern again, keys its save name by content (web keeps a
// slot per file forever), opens a save pinned to another showcase build without the refusal and
// Start over, or opens/deletes an older save, including the Start over that deletes an unreadable
// showcase file. Saved pins, the opening room and untouched old save bytes are the assertions.
test('the app opens and replaces only its showcase save, preserving Lantern, sampler and retired-chapter saves', () => {
  const showcase = JSON.parse(
    readFileSync(
      new URL('../../protocol/fixtures/toolbox_showcase_hash.json', import.meta.url),
      'utf8',
    ),
  ) as { sha256: string };
  const dir = mkdtempSync(join(tmpdir(), 'loka-app-chapter-'));
  const lanternPath = join(dir, 'loka-lantern.db');
  const sql = new DatabaseSync(lanternPath);
  openGame(
    adapt(sql),
    JSON.parse(
      readFileSync(
        new URL('../../protocol/fixtures/cartridge_lantern_hash.json', import.meta.url),
        'utf8',
      ),
    ),
    {
      kernel_version: `loka-kernel@${'0'.repeat(40)}`,
      newId: randomUUID,
    },
  );
  sql.close();
  const samplerPath = join(dir, 'loka-old-sampler.db');
  const old = new DatabaseSync(samplerPath);
  openGame(
    adapt(old),
    JSON.parse(
      readFileSync(
        new URL('../../protocol/fixtures/containers_cartridge_sampler_hash.json', import.meta.url),
        'utf8',
      ),
    ),
    {
      kernel_version: `loka-kernel@${'0'.repeat(40)}`,
      newId: randomUUID,
      time: { wall: () => 10000, monotonic: () => 0 },
    },
  );
  old.close();
  const retiredPath = join(dir, 'loka-retired-chapter.db');
  writeFileSync(retiredPath, 'retired chapter save'); // bytes the app must never open or delete
  const checksum = () =>
    [lanternPath, samplerPath, retiredPath].map((path) =>
      createHash('sha256').update(readFileSync(path)).digest('hex'),
    );
  const before = checksum();
  const showcasePath = join(dir, 'loka-showcase.db');
  writeFileSync(showcasePath, 'not a sqlite save'); // Start over must delete this file, only this
  const connections: DatabaseSync[] = [];
  let id = 0;
  const native = {
    openDatabaseSync: (name: string) => {
      const connection = new DatabaseSync(join(dir, name));
      connections.push(connection);
      return { ...adapt(connection), closeSync: () => connection.close() };
    },
    deleteDatabaseSync: (name: string) => rmSync(join(dir, name)),
  };
  const modules: Record<string, unknown> = {
    react: {},
    'react-native': { Platform: { OS: 'ios' } },
    'expo-crypto': {
      randomUUID: () => `aaaaaaaa-0000-4000-8000-${String(++id).padStart(12, '0')}`,
    },
    'expo-font': {},
    'expo-sqlite': native,
    'expo-sqlite/kv-store': {},
    '../authority/local-story/session': { localSession, KERNEL_ID: 'loka-kernel' },
    './sqlite-web.ts': { webDb },
    './spare-files.ts': { phoneFiles: () => undefined },
    './clock-tick': { hidePulses, tickPulse },
    './book/Book.tsx': {},
    './book/model.ts': { hint: () => ({}) },
    './book/reading.ts': stores,
    './book/labels.ts': { LABEL },
    './book/words.ts': { locked },
    './SaveError': {},
    './author/panel.tsx': panel,
  };
  const js = ts.transpileModule(readFileSync(new URL('App.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
  }).outputText;
  const run = (__DEV__ = false) => {
    const globals: { loka_session?: ReturnType<typeof localSession> } = {};
    runInNewContext(js, {
      exports: {},
      require: (name: string) => {
        if (name.endsWith('.json'))
          return JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
        if (name.endsWith('.ttf')) return 1;
        assert.ok(Object.hasOwn(modules, name), name);
        return modules[name];
      },
      globalThis: globals,
      process: { env: { EXPO_PUBLIC_KERNEL_COMMIT: '0'.repeat(40) } },
      __DEV__,
      performance,
    });
    return globals.loka_session!;
  };
  try {
    let session = run();
    assert.equal(session.game(), undefined);
    assert.equal(session.failed()?.startOver, true);
    assert.equal(session.startOver(), undefined);
    assert.equal(session.game()!.view().view.place.title.key, 'room.crossroads_inn.title');
    const pin = () => {
      const database = new DatabaseSync(showcasePath, { readOnly: true });
      try {
        return JSON.parse(database.prepare('SELECT pin FROM save').get()!.pin as string);
      } finally {
        database.close();
      }
    };
    assert.equal(pin().cartridge_id, 'toolbox_showcase');
    assert.equal(pin().content_hash, showcase.sha256);
    assert.equal(session.startOver(), undefined);
    assert.equal(pin().cartridge_id, 'toolbox_showcase');

    // A later showcase build: the same file, pinned to a release of other rules this app does not bundle.
    for (const c of connections) if (c.isOpen) c.close();
    const edit = new DatabaseSync(showcasePath);
    edit
      .prepare('UPDATE save SET pin = ?')
      .run(JSON.stringify({ ...pin(), content_hash: '0'.repeat(64), rules_hash: '0'.repeat(64) }));
    edit.close();
    session = run();
    assert.equal(session.game(), undefined);
    // Breaks: a changed-hash save refused as save_corrupt, which Start over would replace blind.
    assert.equal(session.failed()?.kind, 'pinned_release_missing');
    assert.equal((session.failed() as { replace?: boolean }).replace, false);
    // Breaks: a sound save that waits for a release that opens it is offered for deletion, or the web preview is stuck.
    assert.equal(session.failed()?.startOver, false);
    assert.equal(run(true).failed()?.startOver, true);
    assert.equal(pin().content_hash, '0'.repeat(64));
    assert.deepEqual(checksum(), before);
  } finally {
    for (const c of connections) if (c.isOpen) c.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

// Breaks: the new chapter silently opens an old exact pin or deletes it before explicit Start over.
test('a save from a different cartridge is refused intact until explicit Start over', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-chapter-pin-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'chapter.db');
  const prior = JSON.parse(
    readFileSync(
      new URL('../../protocol/fixtures/cartridge_dusk_hash.json', import.meta.url),
      'utf8',
    ),
  );
  const current = JSON.parse(
    readFileSync(
      new URL('../../protocol/fixtures/toolbox_showcase_hash.json', import.meta.url),
      'utf8',
    ),
  );
  const host = {
    kernel_version: `loka-kernel@${'0'.repeat(40)}`,
    newId: randomUUID,
    time: { wall: () => 10000, monotonic: () => 0 },
  };
  const old = new DatabaseSync(path);
  openGame(adapt(old), prior, host);
  old.close();
  const before = createHash('sha256').update(readFileSync(path)).digest('hex');
  const sql = new DatabaseSync(path);
  let removed = false;
  try {
    const session = localSession(
      () => adapt(sql),
      () => {
        removed = true;
      },
      current,
      host,
    );
    assert.equal(session.game(), undefined);
    assert.equal(session.failed()?.kind, 'pinned_release_missing');
    assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), before);
    assert.equal(removed, false);
    assert.equal(session.startOver(), undefined);
    assert.ok(session.game());
    assert.equal(
      JSON.parse(sql.prepare('SELECT pin FROM save').get()!.pin as string).content_hash,
      current.sha256,
    );
    assert.equal(removed, false);
  } finally {
    sql.close();
  }
});

// The actual App module receives controlled platform clocks/events and real rollback-journal SQLite.
// Native scheduling is controlled input; assertions concern confirmed worlds/checkpoints, not calls.
function appHost(files?: Files) {
  const chapter = compiled('cartridges/toolbox_showcase');
  const a = elapsedHost(':memory:', { wall: 10000, mono: 0 }, chapter);
  const state: any[] = [],
    effects = new Map<number, { deps: unknown[]; cleanup?: () => void }>();
  const queued: (() => void)[] = [],
    timers = new Map<number, { due: number; f: () => void }>();
  const listeners = new Set<(state: string) => void>();
  let slot = 0,
    timerId = 0,
    timerTime = 0,
    appState = 'active';
  const useState = (initial: any) => {
    const i = slot++;
    if (!(i in state)) state[i] = typeof initial === 'function' ? initial() : initial;
    return [
      state[i],
      (v: any) => {
        state[i] = typeof v === 'function' ? v(state[i]) : v;
      },
    ];
  };
  const modules: Record<string, unknown> = {
    react: {
      useState,
      useRef: (v: any) => useState(() => ({ current: v }))[0],
      useEffect: (f: () => () => void, deps: unknown[]) => {
        const i = slot++,
          old = effects.get(i);
        if (
          old &&
          deps.length === old.deps.length &&
          deps.every((d, j) => Object.is(d, old.deps[j]))
        )
          return;
        queued.push(() => {
          old?.cleanup?.();
          effects.set(i, { deps, cleanup: f() });
        });
      },
    },
    'react/jsx-runtime': { jsx: (type: unknown, props: unknown) => ({ type, props }) },
    'react-native': {
      Alert: {},
      Platform: { OS: 'ios' },
      AppState: {
        get currentState() {
          return appState;
        },
        addEventListener: (_: string, f: (state: string) => void) => {
          listeners.add(f);
          return { remove: () => listeners.delete(f) };
        },
      },
    },
    'expo-crypto': { randomUUID },
    'expo-font': { useFonts: () => [true] },
    'expo-sqlite': {
      openDatabaseSync: () => ({ ...a.db, closeSync: () => a.sql.close() }),
      deleteDatabaseSync: () => {},
    },
    'expo-sqlite/kv-store': {},
    '../authority/local-story/session': { localSession, KERNEL_ID: 'loka-kernel' },
    './sqlite-web.ts': { webDb },
    './spare-files.ts': { phoneFiles: () => files },
    './clock-tick': { hidePulses, tickPulse },
    './book/Book.tsx': { default: 'Book' },
    './book/model.ts': { hint: () => ({}) },
    './book/reading.ts': stores,
    './book/labels.ts': { LABEL },
    './book/words.ts': { locked },
    './SaveError': {},
    './author/panel.tsx': panel,
  };
  const globals: { loka_session?: ReturnType<typeof localSession> } = {},
    exports: any = {};
  const js = ts.transpileModule(readFileSync(new URL('App.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(js, {
    exports,
    globalThis: globals,
    process: { env: { EXPO_PUBLIC_KERNEL_COMMIT: '0'.repeat(40) } },
    __DEV__: false,
    Date: { now: () => a.clock.wall },
    performance: { now: () => a.clock.mono },
    setTimeout: (f: () => void, delay: number) => {
      const id = ++timerId;
      timers.set(id, { due: timerTime + delay, f });
      return id;
    },
    clearTimeout: (id: number) => timers.delete(id),
    require: (name: string) =>
      name.endsWith('.json') ? chapter : name.endsWith('.ttf') ? 1 : modules[name],
  });
  let book: any;
  const draw = () => {
    slot = 0;
    book = exports.default();
    for (const e of queued.splice(0)) e();
    return book;
  };
  const unmount = () => {
    for (const e of effects.values()) e.cleanup?.();
    effects.clear();
  };
  draw();
  book.props.shell.subscribed(true); // the showcase has an authored recap: the clock waits for the Book
  return {
    ...a,
    get game() {
      return globals.loka_session!.game()!;
    },
    get shell() {
      return book.props.shell;
    },
    draw,
    unmount,
    change: (next: string) => {
      appState = next;
      for (const f of listeners) f(next);
    },
    callback: () => [...timers.values()][0]?.f,
    next: () => {
      const task = [...timers].sort((x, y) => x[1].due - y[1].due)[0];
      if (!task) return;
      timers.delete(task[0]);
      timerTime = task[1].due;
      task[1].f();
    },
    startOver: () => {
      book.props.startOver();
      draw();
    },
    close: () => {
      unmount();
      a.sql.close();
    },
  };
}

// Breaks: App uses latency/Mono for resume, credits inactive time twice, or fails to pause fractions.
test('actual App pause and resume preserve 9ms plus 11ms as exactly one logical unit', () => {
  const h = appHost();
  try {
    h.next();
    h.clock.wall = 10009;
    h.clock.mono = 9;
    h.change('background');
    assert.deepEqual(checkpoint(h.sql), { wall_ms: 10009, remainder: 450, target: 25200 });
    h.clock.wall = 10020;
    h.change('background');
    h.change('active');
    assert.equal(h.game.view().view.time, 25201);
    assert.deepEqual(checkpoint(h.sql), { wall_ms: 10020, remainder: 0, target: 25201 });
    h.change('active');
    assert.deepEqual(checkpoint(h.sql), { wall_ms: 10020, remainder: 0, target: 25201 });
  } finally {
    h.close();
  }
});

// Breaks: App makes no spare copy when it is hidden, or makes it before the pause is saved, so that playing on from the
// copy counts the time just before the hide twice (save.md, The spare copy).
test('actual App copies the save on its first hide of the day, after the pause is saved', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-app-spare-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = (suffix: string) => join(dir, `save.db${suffix}`);
  const open = (suffix: string) => {
    const sql = new DatabaseSync(path(suffix));
    return { ...adapt(sql), closeSync: () => sql.close() };
  };
  const remove = (suffix: string) => rmSync(path(suffix), { force: true });
  const h = appHost({ path, open, remove, keep: () => assert.fail('nothing is damaged') });
  try {
    h.next();
    [h.clock.wall, h.clock.mono] = [10009, 9];
    h.change('inactive');
    const copy = new DatabaseSync(path('.a'));
    assert.deepEqual(checkpoint(copy), { wall_ms: 10009, remainder: 450, target: 25200 });
    copy.close();
  } finally {
    h.close();
  }
});

// Breaks: App's hide skips the stall check, or a resume leaves no tick for a stall before the first one.
test('actual App caps a hide after a stall before the first tick at one in-game day', () => {
  const h = appHost();
  try {
    h.next();
    h.change('background');
    h.change('active');
    const start = checkpoint(h.sql).target;
    const year = 365 * 86400 * 1000;
    h.clock.wall += year;
    h.clock.mono += year;
    h.change('background');
    assert.equal(checkpoint(h.sql).target - start, 86400);
  } finally {
    h.close();
  }
});

// Breaks: pending storage keeps an autonomous retry alive, or confirmed recovery never re-arms App.
test('actual App stops unknown storage wakeups and resumes after confirmed user recovery', () => {
  const h = appHost();
  try {
    h.next();
    h.clock.wall = 10001;
    h.clock.mono = 1;
    h.fault.kind = 'lost';
    h.fault.armed = true;
    h.next();
    h.fault.reads = false;
    h.clock.wall = 10021;
    h.clock.mono = 21;
    for (let n = 0; n < 3; n++) h.next();
    assert.deepEqual(checkpoint(h.sql), { wall_ms: 10001, remainder: 50, target: 25200 });
    h.fault.reads = true;
    h.change('background');
    h.clock.wall = 11021;
    h.change('active');
    h.fault.reads = false;
    h.clock.wall = 12021;
    for (let n = 0; n < 3; n++) h.next();
    assert.deepEqual(checkpoint(h.sql), { wall_ms: 10001, remainder: 50, target: 25200 });
    assert.equal(h.game.view().view.time, 25200);
    const reply = h.game.invoke({ action_key: 'look' as never, target_ids: [], input: {} });
    assert.equal(reply.kind, 'saved');
    assert.equal(h.game.view().view.time, 25301);
    h.shell.recovered(true); // The real Shell callback injected into Book, after confirmed retry.
    h.clock.wall = 12041;
    h.clock.mono = 41;
    h.next();
    assert.equal(h.game.view().view.time, 25302);
    assert.deepEqual(checkpoint(h.sql), { wall_ms: 12041, remainder: 50, target: 25302 });
    h.fault.armed = true;
    h.clock.wall = 12042;
    h.clock.mono = 42;
    assert.equal(
      h.game.invoke({ action_key: 'look' as never, target_ids: [], input: {} }).kind,
      'pending',
    );
    const held = h.game.pendingInvocation();
    h.shell.recovered(false); // A user attempt blocks a wakeup that App had already queued.
    h.fault.reads = false;
    h.clock.wall = 12062;
    h.clock.mono = 62;
    for (let n = 0; n < 3; n++) h.next();
    assert.deepEqual(checkpoint(h.sql), { wall_ms: 12042, remainder: 100, target: 25302 });
    assert.equal(h.game.pendingInvocation(), held);
  } finally {
    h.close();
  }
});

// Breaks: a stale callback remains authoritative after effect cleanup/remount or Start over.
test('old App wakeups cannot mutate the same remounted Game or a replacement save', () => {
  const h = appHost();
  try {
    const departed = h.callback()!;
    h.unmount();
    h.draw();
    h.clock.wall = 10020;
    h.clock.mono = 20;
    departed();
    assert.deepEqual(checkpoint(h.sql), { wall_ms: 10000, remainder: 0, target: 25200 });
    const oldRun = h.sql.prepare('SELECT run_id FROM save').get()!.run_id;
    const oldWake = h.callback()!;
    h.startOver();
    const newRun = h.sql.prepare('SELECT run_id FROM save').get()!.run_id;
    assert.notEqual(newRun, oldRun);
    h.clock.wall = 11020;
    h.clock.mono = 1020;
    oldWake();
    assert.equal(h.game.view().view.time, 25200);
    assert.deepEqual(checkpoint(h.sql), { wall_ms: 10020, remainder: 0, target: 25200 });
    assert.equal(h.sql.prepare('SELECT count(*) AS n FROM receipt').get()!.n, 0);
  } finally {
    h.close();
  }
});

// Breaks: App bundling its chapter without the list beside it, so that no older save is ever carried
// (docs/system/save.md, When the rules changed).
test('actual App opens the save with its list of carried releases', () => {
  const js = ts.transpileModule(readFileSync(new URL('App.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  let bundle: any;
  const localSession = (...args: unknown[]) => void (bundle = args[2]);
  const modules: Record<string, unknown> = {
    'react-native': { Platform: { OS: 'ios' } },
    '../authority/local-story/session': { localSession, INSTALLED: {} },
    './book/reading.ts': stores,
    './spare-files.ts': { phoneFiles() {} },
    './book/model.ts': { hint: () => ({}) },
    '../../cartridges/toolbox_showcase/releases/carries.json': ['an older release'],
    '../../protocol/fixtures/toolbox_showcase_hash.json': { sha256: 'the chapter' },
  };
  runInNewContext(js, {
    exports: {},
    globalThis: {},
    process: { env: {} },
    __DEV__: false,
    require: (name: string) => modules[name] ?? {},
  });
  assert.equal(bundle.sha256, 'the chapter');
  assert.deepEqual(bundle.carries, ['an older release']);
});

// Breaks: Build gone from over a save that did not open, whose files are mended there; or over one another tab has open, where
// it would write over that tab's words (loka-mgcff.20).
test('Build stands over a save that does not open, but not over one open in another tab', () => {
  const js = ts.transpileModule(readFileSync(new URL('App.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const drawn = (failed: { kind: string; message: string }) => {
    const exports: any = {};
    const session = { game: () => undefined, failed: () => failed };
    const modules: Record<string, unknown> = {
      react: { useState: (v: any) => [typeof v === 'function' ? v() : v], useRef: (current: any) => ({ current }), useEffect() {} }, // prettier-ignore
      'react/jsx-runtime': { jsx: (type: unknown) => type },
      'react-native': { Platform: { OS: 'ios' } },
      'expo-font': { useFonts: () => [true] },
      '../authority/local-story/session': { localSession: () => session, INSTALLED: {} },
      './book/model.ts': { hint: () => ({}) },
      './book/reading.ts': stores,
      './book/words.ts': { locked },
      './SaveError': { SaveError: 'the error alone' },
      './spare-files.ts': { phoneFiles() {} },
      './author/panel.tsx': { ...panel, Building: 'Build over it' },
    };
    runInNewContext(js, {
      exports,
      globalThis: {},
      process: { env: {} },
      __DEV__: true,
      require: (name: string) => modules[name] ?? {},
    });
    return exports.default();
  };
  const held = 'Access Handles cannot be created'; // Chrome's words for a file another tab holds
  assert.equal(drawn({ kind: 'cartridge_error', message: 'No room.' }), 'Build over it');
  assert.equal(drawn({ kind: 'corrupt', message: held }), 'the error alone');
  // its message says so, not its kind: a damaged save keeps Build over it
  assert.equal(drawn({ kind: 'corrupt', message: 'Not a save.' }), 'Build over it');
});

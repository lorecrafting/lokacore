import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

// The patch run on upstream's pool and module (the install is already patched, so the warm-up and
// the release are taken out first).
const fixture = mkdtempSync(join(tmpdir(), 'loka-sqlite-pool-'));
after(() => rmSync(fixture, { recursive: true, force: true }));
const installed = dirname(createRequire(import.meta.url).resolve('expo-sqlite/package.json'));
const moduleRoot = join(fixture, 'node_modules/expo-sqlite');
mkdirSync(join(moduleRoot, 'web/wa-sqlite'), { recursive: true });
cpSync(join(installed, 'package.json'), join(moduleRoot, 'package.json'));
for (const name of ['WorkerChannel.ts', 'worker.ts'])
  cpSync(join(installed, 'web', name), join(moduleRoot, 'web', name));
const webModule = join(moduleRoot, 'web/SQLiteModule.ts');
const upstreamModule = readFileSync(join(installed, 'web/SQLiteModule.ts'), 'utf8').replace(
  /    \/\/ loka-hcnlh\.19\.5 release\n[\s\S]*?reload\(\);\n    \}\);\n/,
  '',
);
assert.ok(!upstreamModule.includes('pagehide'));
writeFileSync(webModule, upstreamModule);
for (const name of ['FacadeVFS', 'VFS', 'sqlite-constants']) {
  cpSync(
    join(installed, 'web/wa-sqlite', `${name}.js`),
    join(moduleRoot, 'web/wa-sqlite', `${name}.js`),
  );
}
const open = 'await handle.createSyncAccessHandle()';
const pool = join(moduleRoot, 'web/wa-sqlite/AccessHandlePoolVFS.js');
const upstream = readFileSync(join(installed, 'web/wa-sqlite/AccessHandlePoolVFS.js'), 'utf8')
  .replaceAll(/warmed\(await [^;]*\);/g, `${open};`)
  .split('\n// loka-hcnlh.19.2 warm-up')[0];
assert.ok(!upstream.includes('warmed'));
writeFileSync(pool, upstream);
cpSync(join(import.meta.dirname, 'patch-sqlite-web.cjs'), join(fixture, 'patch.cjs'));
execFileSync(process.execPath, [join(fixture, 'patch.cjs')]);
writeFileSync(
  join(moduleRoot, 'package.json'),
  JSON.stringify({ type: 'module', version: '57.0.7' }),
);

// WebKit's sync handle: a write past its granted capacity needs the page's main thread, free only
// while the open is async; once the sync bridge spins, such a write never returns.
let spinning = false;
type File = { size: number; capacity: number; data: Uint8Array };
const syncHandle = (f: File) => ({
  getSize: () => f.size,
  read: (into: Uint8Array, { at }: { at: number }) => {
    const bytes = new Uint8Array(into.buffer, into.byteOffset, into.byteLength);
    bytes.set(f.data.subarray(at, at + bytes.length));
    return bytes.length;
  },
  write(from: Uint8Array, { at }: { at: number }) {
    const end = at + from.byteLength;
    if (end > f.capacity) {
      if (spinning) throw new Error('write waits on the main thread');
      f.capacity = end;
    }
    if (end > f.data.length) {
      const data = new Uint8Array(end);
      data.set(f.data);
      f.data = data;
    }
    f.data.set(new Uint8Array(from.buffer, from.byteOffset, from.byteLength), at);
    f.size = Math.max(f.size, end);
    return from.byteLength;
  },
  truncate: (n: number) => void (f.size = n),
  flush() {},
  close() {},
});
// An existing save: a pool file whose header names the main database (upstream's on-disk format:
// path, flags SQLITE_OPEN_MAIN_DB, then its digest), with one 4 KB page after the header.
function header(path: string) {
  const header = new Uint8Array(8192);
  new TextEncoder().encodeInto(path, header);
  new DataView(header.buffer).setUint32(512, 0x100);
  let [h1, h2] = [0xdeadbeef, 0x41c6ce57];
  for (const value of header.subarray(0, 516)) {
    h1 = Math.imul(h1 ^ value, 2654435761);
    h2 = Math.imul(h2 ^ value, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  header.set(new Uint8Array(new Uint32Array([h1 >>> 0, h2 >>> 0]).buffer), 516);
  return header;
}

// A fresh browser with those `saves`, and a pool module evaluated under its user agent.
async function opened(userAgent: string, held = 0, saves = ['/loka.db']) {
  spinning = false;
  const files: File[] = [];
  const file = (f: File) => (
    files.push(f),
    {
      kind: 'file',
      createSyncAccessHandle: async () => {
        if (held-- > 0) throw new DOMException('held', 'NoModificationAllowedError');
        return syncHandle(f);
      },
    }
  );
  const saved = saves.map((path) => file({ size: 8192, capacity: 8192, data: header(path) }));
  const dir = {
    getDirectoryHandle: async () => dir,
    getFileHandle: async () => file({ size: 0, capacity: 0, data: new Uint8Array(0) }),
    async *[Symbol.asyncIterator]() {
      yield* saved.map((f, i) => [`saved${i}`, f]);
    },
  };
  const storage = { getDirectory: async () => dir };
  Object.defineProperty(globalThis, 'navigator', {
    value: { userAgent, storage },
    configurable: true,
  });
  const url = `${pathToFileURL(pool).href}?ua=${encodeURIComponent(userAgent)}`;
  const { AccessHandlePoolVFS } = await import(url);
  const vfs = await AccessHandlePoolVFS.create('/loka', {});
  await vfs.addCapacity(1); // a free pool file for the journal, beside the save
  return { vfs, files };
}
const SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
const CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';
const flags = new DataView(new ArrayBuffer(4));

// Breaks (loka-hcnlh.19.2): Safari's pool takes no headroom at open, so the first save write that
// grows a file stalls the page and times out; or the headroom stays in the save, not truncated.
test('on Safari the save and a new journal grow by sync writes, and the save keeps its size', async () => {
  const { vfs } = await opened(SAFARI);
  spinning = true;
  assert.equal(vfs.jOpen('/loka.db', 1, 0x100 | 0x2, flags), 0);
  const size = new DataView(new ArrayBuffer(8));
  vfs.jFileSize(1, size);
  assert.equal(size.getBigInt64(0, true), 4096n); // one page: no headroom left in the save
  // A write ending near 31 MB: the whole headroom, not a sliver of it, is granted at open.
  assert.equal(vfs.jWrite(1, new Uint8Array(4096), 31 * 1024 * 1024), 0);
  assert.equal(vfs.jOpen('/loka.db-journal', 2, 0x800 | 0x4 | 0x2, flags), 0);
  assert.equal(vfs.jWrite(2, new Uint8Array(64 * 1024), 0), 0);
});

// Breaks (loka-hcnlh.117): a reload that opens the save before the page before has let go of it reads
// "already open in another tab" with one tab open; or a save another tab does hold is waited on for good.
test('a save still held by the page before opens once it is let go; a held one is refused', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const ticking = setInterval(() => t.mock.timers.tick(200), 1);
  t.after(() => clearInterval(ticking));
  const { vfs } = await opened(CHROME, 5);
  assert.equal(vfs.jOpen('/loka.db', 1, 0x100 | 0x2, flags), 0);
  await assert.rejects(opened(CHROME, Infinity), { name: 'NoModificationAllowedError' });
});

// Breaks: a browser whose six pool files each hold a save (one per kernel_api) opening no new one, `unable to
// open database file`; or an old save's file given to the new one.
test('a pool full of old saves makes room for a new save and the hints, each with its journal', async () => {
  const saves = [1, 2, 3, 4, 5, 6].map((n) => `/loka-dev-${n}.db`);
  const { vfs } = await opened(CHROME, 0, saves);
  const made = ['/loka-dev-7.db', '/loka-dev-7.db-journal', '/hints', '/hints-journal'];
  assert.deepEqual(
    [...made, ...saves].map((path, i) =>
      vfs.jOpen(path, i, i < 4 ? 0x100 | 0x4 | 0x2 : 0x100 | 0x2, flags),
    ),
    Array(10).fill(0),
  );
});

// Breaks: Chromium, which grants growth inside the worker, pays a 32 MB write per pool file per open.
test('on Chromium the pool writes no headroom', async () => {
  const { files } = await opened(CHROME);
  assert.ok(files.every((f) => f.capacity < 1024 * 1024));
});

// Breaks (loka-hcnlh.19.5): a page left for the back/forward cache keeps its worker, so the pool's
// OPFS handles stay taken and the Book opened again reads "already open in another tab"; the worker
// ends at pagehide, before the Book's hide handler saves its pause point (that save then spins 5 s
// on the ended worker); or a restored page lets the Book resume on the ended worker before reloading.
function page() {
  const source = ts.transpileModule(readFileSync(webModule, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  // An event reaches window's capturing listeners, then document's, then window's bubbling ones.
  const capture = new EventTarget();
  const document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  const bubble = new EventTarget();
  const workers: { terminated: boolean }[] = [];
  const calls: boolean[] = []; // per save call: whether its worker had ended
  let reloads = 0;
  const window = {
    location: { href: 'https://loka.test/', reload: () => reloads++ },
    addEventListener: (type: string, listener: EventListener, captured?: boolean) =>
      (captured ? capture : bubble).addEventListener(type, listener),
  };
  class Worker {
    terminated = false;
    constructor() {
      workers.push(this);
    }
    addEventListener() {}
    terminate() {
      this.terminated = true;
    }
  }
  const stubs: Record<string, unknown> = {
    expo: { NativeModule: class {}, registerWebModule: (Module: new () => object) => new Module() },
    './WorkerChannel': {
      invokeWorkerSync: (worker: Worker) => calls.push(worker.terminated),
      invokeWorkerAsync: async () => {},
    },
  };
  const exports: { default?: { NativeDatabase: new (path: string) => { initSync(): void } } } = {};
  new Function('require', 'exports', 'window', 'document', 'Worker', source)(
    (name: string) => stubs[name],
    exports,
    window,
    document,
    Worker,
  );
  const db = new exports.default!.NativeDatabase('loka.db');
  db.initSync();
  // The Book's AppState handler saves on hide and resumes on show, both through the worker.
  document.addEventListener('visibilitychange', () => db.initSync());
  const fire = (event: Event) => [capture, document, bubble].forEach((t) => t.dispatchEvent(event));
  return {
    workers,
    calls,
    reloads: () => reloads,
    fire,
    visibility(state: string) {
      document.visibilityState = state;
      fire(new Event('visibilitychange'));
    },
    show: (persisted: boolean) => fire(Object.assign(new Event('pageshow'), { persisted })),
    save: () => db.initSync(),
  };
}

test('the leaving page ends its save worker after the hide save', () => {
  const p = page();
  p.show(false); // a first load
  p.fire(new Event('pagehide'));
  p.visibility('hidden');
  assert.deepEqual([p.calls, p.workers[0].terminated], [[false, false], true]);
  p.save(); // a save call after leaving starts no worker to take the handles again
  assert.deepEqual([p.workers.length, p.reloads()], [1, 0]);
});

test('a page hidden before it leaves ends its worker at pagehide', () => {
  const p = page();
  p.visibility('hidden');
  p.fire(new Event('pagehide'));
  assert.deepEqual([p.calls, p.workers[0].terminated], [[false, false], true]);
});

test('a page restored from the cache reloads before the Book resumes', () => {
  const p = page();
  p.fire(new Event('pagehide'));
  p.visibility('hidden');
  p.visibility('visible'); // restored, visible before pageshow
  assert.deepEqual([p.calls.length, p.reloads()], [2, 1]);
  p.show(true);
  assert.equal(p.reloads(), 2);
});

test('a tab switched away and back keeps its save worker', () => {
  const p = page();
  p.visibility('hidden');
  p.visibility('visible');
  assert.deepEqual(
    [p.calls, p.workers[0].terminated, p.reloads()],
    [[false, false, false], false, 0],
  );
});

test('an install with an older release patched in refuses', () => {
  const patched = readFileSync(webModule, 'utf8');
  const create = "    worker = new Worker(new URL('./worker', window.location.href));\n";
  writeFileSync(
    webModule,
    upstreamModule.replace(create, `${create}    // loka-hcnlh.19.5 release\n`),
  );
  try {
    assert.throws(
      () => execFileSync(process.execPath, [join(fixture, 'patch.cjs')], { stdio: 'pipe' }),
      /an older release is patched in/,
    );
  } finally {
    writeFileSync(webModule, patched);
  }
});

// The write path beside another program (docs/system/cartridge.md#author-preview): what it saves while a /new runs is never the
// new thing's, and a kill between two steps of a write loses no file. Public sample worlds, the real `mix loka.new`, real processes.
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs, { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'; // prettier-ignore
import { once } from 'node:events';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test, type TestContext } from 'node:test';
import { sha256 } from '../play/guard.ts';
import { writer } from '../play/write.ts';

const SAMPLE = join(import.meta.dirname, '../../../cartridges/resource_sampler');
const [bin, path] = [mkdtempSync(join(tmpdir(), 'loka-outside-bin-')), process.env.PATH];
before(() => {
  // CI has mix and no mise. loka.new stops before it reads, and again when it has written, until the test lets it on
  const stop = (at: string) =>
    `touch '${bin}/${at}'; until [ -e '${bin}/go-${at}' ]; do sleep 0.05; done`;
  const sh = `#!/bin/sh\nshift 2\n${stop('reads')}\n"$@" || exit 1\n${stop('wrote')}\n`;
  writeFileSync(join(bin, 'mise'), sh);
  chmodSync(join(bin, 'mise'), 0o755);
  process.env.PATH = `${bin}:${path}`;
});
after(() => {
  process.env.PATH = path;
  rmSync(bin, { recursive: true, force: true });
});

/** A copy of a sample world and its write routes. */
function world(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-outside-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, 'resource_sampler');
  cpSync(SAMPLE, root, { recursive: true });
  const read = (rel: string) =>
    existsSync(join(root, rel)) ? readFileSync(join(root, rel), 'utf8') : null;
  return { root, read, ...writer(root, () => {}) };
}
type World = ReturnType<typeof world>;

/** Another program's save, a real second process's. */
const saved = (w: World, rel: string, bytes: string) => {
  const save = 'mkdir -p "$(dirname "$1")" && printf %s "$2" > "$1"';
  execFileSync('sh', ['-c', save, 'sh', join(w.root, rel), bytes]);
};
/** Runs `then` once, right after the write path's next `op` of `rel`: a read of it, or a rename into its place. */
function onceAfter(
  t: TestContext,
  w: World,
  op: 'readFileSync' | 'renameSync',
  rel: string,
  then: () => void,
) {
  const [real, path] = [fs[op] as any, join(realpathSync(w.root), rel)];
  const back = () => ((fs[op] = real), syncBuiltinESMExports());
  (fs as any)[op] = (...args: unknown[]) => {
    const out = real(...args);
    if (args[op === 'renameSync' ? 1 : 0] === path) (back(), then());
    return out;
  };
  syncBuiltinESMExports();
  t.after(back);
}

/** New person `pip`, and another program's saves while its loka.new stands `at` that stop; `last` runs before it is let on. */
async function making(
  w: World,
  at: 'reads' | 'wrote',
  saves: Record<string, string>,
  last = () => {},
) {
  for (const f of ['reads', 'wrote', 'go-reads', 'go-wrote']) rmSync(join(bin, f), { force: true });
  const made = w.post('/new', { kind: 'npcs', name: 'pip' });
  const other = at === 'reads' ? 'wrote' : 'reads';
  writeFileSync(join(bin, `go-${other}`), '');
  let ended = false; // loka.new may fail before it is there
  void made.catch(() => {}).then(() => (ended = true));
  while (!ended && !existsSync(join(bin, at))) await new Promise((r) => setTimeout(r, 20));
  for (const [rel, bytes] of Object.entries(saves)) saved(w, rel, bytes);
  w.seen(); // the watcher's burst
  last();
  writeFileSync(join(bin, `go-${at}`), '');
  const [status, body] = (await made) as [number, any];
  w.seen();
  return { status, body };
}
const entries = async (w: World) => {
  const [, all] = (await w.get('/journal')) as [number, { by: string; files: string[] }[]];
  return all.flatMap((e) => e.files.map((f) => `${e.by} ${f}`)).sort();
};

for (const at of ['reads', 'wrote'] as const) {
  // Breaks (loka-hcnlh.179): the new thing's entry is all that changed while it was made, so its Undo, or its gesture's
  // put-back, takes another program's save back without a word, in a file of its own and in one that New writes too.
  test(`Undo of a new thing leaves what another program saved as loka.new ${at}`, async (t) => {
    const w = world(t);
    const room = w.read('rooms/mill_yard.json')!.replace('{', '{ ');
    const cartridge = w.read('cartridge.json')!.replace('Resource Sampler', 'Psi');
    const made = await making(w, at, { 'rooms/mill_yard.json': room, 'cartridge.json': cartridge });
    assert.deepEqual([made.status, made.body.files], [200, ['cartridge.json', 'npcs/pip.json']]);
    const both = JSON.parse(w.read('cartridge.json')!);
    assert.deepEqual([both.title, both.requires.capabilities.containment], ['Psi', 1]);
    assert.equal(w.read('rooms/mill_yard.json'), room);
    assert.deepEqual(await entries(w), [
      'editor cartridge.json',
      'editor npcs/pip.json',
      'outside cartridge.json',
      'outside rooms/mill_yard.json',
    ]);
    assert.equal((await w.post('/undo', { id: made.body.id }))[0], 200);
    assert.deepEqual(['npcs/pip.json', 'cartridge.json', 'rooms/mill_yard.json'].map(w.read), [
      null,
      cartridge,
      room,
    ]);
  });

  // Breaks: the file another program made under the new thing's name written over, or taken for New's and removed by its Undo.
  test(`a file another program makes under the new name as loka.new ${at} is kept, and New refused`, async (t) => {
    const w = world(t);
    const made = await making(w, at, { 'npcs/pip.json': '{}\n' });
    assert.deepEqual(made, { status: 400, body: 'npcs/pip exists in npcs/pip.json' });
    assert.equal(w.read('npcs/pip.json'), '{}\n');
    assert.equal(w.read('cartridge.json'), readFileSync(join(SAMPLE, 'cartridge.json'), 'utf8'));
    assert.deepEqual(await entries(w), ['outside npcs/pip.json']);
  });

  // Break: New written beside the same name saved in an area's own file, where none of New's files is: two of it, and no compile.
  test(`the new name taken in an area as loka.new ${at} is refused`, async (t) => {
    const w = world(t);
    const made = await making(w, at, { 'areas/mill.json': '{"npcs": {"pip": {}}}' });
    assert.deepEqual(made, { status: 400, body: 'npcs/pip exists in areas/mill.json' });
    assert.equal(w.read('npcs/pip.json'), null);
  });
}

// Breaks (review of #1042): what another program saves between a file's last read and its write is written over, or removed, and
// is in no file, no entry and no Undo. Each save is a real process's, made at that very moment.
test('a save after the last look at a file New writes is kept, and New made on top of it', async (t) => {
  const w = world(t);
  const mine = w.read('cartridge.json')!.replace('Resource Sampler', 'Psi');
  const save = () => saved(w, 'cartridge.json', mine);
  const made = await making(w, 'wrote', {}, () =>
    onceAfter(t, w, 'readFileSync', 'cartridge.json', save),
  );
  assert.equal(made.status, 200);
  assert.equal(JSON.parse(w.read('cartridge.json')!).title, 'Psi');
  assert.ok((await entries(w)).includes('outside cartridge.json'));
  assert.equal((await w.post('/undo', { id: made.body.id }))[0], 200);
  assert.deepEqual([w.read('cartridge.json'), w.read('npcs/pip.json')], [mine, null]);
});
test('a save between two of its writes stops New, and neither it nor one over the first is lost', async (t) => {
  const w = world(t);
  const made = await making(w, 'wrote', {}, () =>
    onceAfter(t, w, 'renameSync', 'cartridge.json', () => {
      saved(w, 'npcs/pip.json', '{}\n');
      saved(w, 'cartridge.json', '{"id": "psi"}\n');
    }),
  );
  assert.deepEqual(made, { status: 400, body: 'npcs/pip exists in npcs/pip.json' });
  const now = ['npcs/pip.json', 'cartridge.json'].map(w.read);
  assert.deepEqual(now, ['{}\n', '{"id": "psi"}\n']);
  assert.deepEqual(await entries(w), ['outside cartridge.json', 'outside npcs/pip.json']);
});
test('a save as an Undo is under way is kept, and nothing is taken back', async (t) => {
  const w = world(t);
  const [room, moved] = ['rooms/mill_yard.json', 'areas/mill/rooms/mill_yard.json'];
  const was = w.read(room)!;
  const [, { id }] = (await w.post('/move', { file: room, was: sha256(was), area: 'mill' })) as any;
  onceAfter(t, w, 'renameSync', room, () => saved(w, moved, '{"name": "psi"}\n'));
  const [status, body] = (await w.post('/undo', { id })) as any;
  assert.deepEqual([status, body.file], [409, moved]);
  assert.deepEqual([room, moved].map(w.read), [null, '{"name": "psi"}\n']);
});
// Breaks: the newer write taken back and the older not, with an answer that says nothing was; or the newer one's file written
// twice for nothing (and a compile with it), though the older could be seen to have changed.
for (const op of ['readFileSync', 'renameSync'] as const)
  test(`a save as an Undo of two writes is under way (${op}) is kept, and neither is taken back`, async (t) => {
    const w = world(t);
    const files = ['rooms/mill_yard.json', 'rooms/wayside.json'];
    const ids: number[] = [];
    for (const file of files) {
      const ops = [{ path: ['name'], value: 'psi' }];
      const sent = { file, was: sha256(w.read(file)), ops };
      ids.push(((await w.post('/change', sent)) as any)[1].id);
    }
    const [older, newer] = files.map(w.read);
    const at = statSync(join(w.root, files[1]!)).mtimeMs;
    onceAfter(t, w, op, files[op === 'renameSync' ? 1 : 0]!, () =>
      saved(w, files[0]!, '{"name": "chi"}\n'),
    );
    const [status, body] = (await w.post('/undo', { ids })) as any;
    assert.deepEqual([status, body.file], [409, files[0]]);
    assert.deepEqual(files.map(w.read), ['{"name": "chi"}\n', newer]);
    if (op === 'readFileSync') assert.equal(statSync(join(w.root, files[1]!)).mtimeMs, at);
    w.seen();
    assert.deepEqual(await entries(w), [...files.map((f) => `editor ${f}`), `outside ${files[0]}`]);
    saved(w, files[0]!, older!);
    assert.equal((await w.post('/undo', { ids }))[0], 200, 'once it can be, both');
  });
test('a move there and back is taken back in one request', async (t) => {
  // Break: the place it was in between, which holds nothing before and after, is removed once more, and throws.
  const w = world(t);
  const [room, moved] = ['rooms/mill_yard.json', 'areas/mill/rooms/mill_yard.json'];
  const bytes = w.read(room);
  const ids: number[] = [];
  for (const [file, area] of [
    [room, 'mill'],
    [moved, null],
  ] as const)
    // prettier-ignore
    ids.push(((await w.post('/move', { file, was: sha256(bytes), area })) as any)[1].id);
  assert.equal((await w.post('/undo', { ids }))[0], 200);
  assert.deepEqual([room, moved].map(w.read), [bytes, null]);
});
test('a save as a line of a scene is set is kept', async (t) => {
  const w = world(t);
  const file = 'scenes/rope.scene';
  saved(w, file, '* omicron\nthen: rope\n');
  onceAfter(t, w, 'readFileSync', file, () => saved(w, file, '* sigma\nthen: rope\n'));
  const sent = { file, line: 2, was: 'then: rope', value: 'end' };
  assert.equal((await w.post('/set', sent))[0], 200);
  assert.equal(w.read(file), '* sigma\nthen: end\n');
});

// Break: New made again for ever while another program saves without a stop, and the page waiting with it.
test('New is refused when another program does not stop saving', { timeout: 30_000 }, async (t) => {
  const w = world(t);
  const quick = mkdtempSync(join(tmpdir(), 'loka-outside-bin-'));
  const was = process.env.PATH;
  t.after(() => ((process.env.PATH = was), rmSync(quick, { recursive: true })));
  writeFileSync(join(quick, 'mise'), '#!/bin/sh\n', { mode: 0o755 });
  process.env.PATH = `${quick}:${was}`;
  let n = 0;
  const again = () => {
    writeFileSync(join(w.root, 'text.json'), `{"n": "${n++}"}\n`);
    onceAfter(t, w, 'readFileSync', 'text.json', again);
  };
  again();
  const [status, body] = await w.post('/new', { kind: 'npcs', name: 'pip' });
  assert.equal(status, 409);
  assert.match(String(body), /^Another program keeps saving/);
});

// Breaks: a New that fails midway leaves some of its files, with no Undo and taken for another program's, or the one it was
// writing as a `.tmp`. Both faults are real: its folder is read-only, or an empty folder stands in the file's place.
for (const [fault, dir, mode] of [
  [/EACCES/, 'npcs', 0o555],
  [/EISDIR/, 'npcs/pip.json', 0o755],
] as const)
  test(`a New whose second file cannot be written leaves none: ${fault.source}`, async (t) => {
    const w = world(t);
    mkdirSync(join(w.root, dir), { mode, recursive: true });
    await assert.rejects(making(w, 'reads', {}), fault);
    w.seen();
    assert.equal(w.read('cartridge.json'), readFileSync(join(SAMPLE, 'cartridge.json'), 'utf8'));
    assert.deepEqual(await entries(w), []);
  });

const PLAY = join(import.meta.dirname, '../play');
// Break (loka-hcnlh.179): the Undo of a move takes the moved file away before the old one is written back, so a server killed
// between the two leaves it nowhere. The kill is real, after the first step that changes a source file.
test('a kill midway through the Undo of a move leaves the file', (t) => {
  const w = world(t);
  const room = w.read('rooms/mill_yard.json');
  const killed = `
    import fs from 'node:fs';
    import { syncBuiltinESMExports } from 'node:module';
    import { writer } from '${PLAY}/write.ts';
    const w = writer(process.argv[1], () => {});
    const was = process.argv[2];
    const [, { id }] = await w.post('/move', { file: 'rooms/mill_yard.json', was, area: 'mill' });
    for (const op of ['rmSync', 'renameSync']) {
      const real = fs[op];
      fs[op] = (from, ...rest) => {
        real(from, ...rest);
        if (op === 'renameSync' || !from.endsWith('.tmp')) process.kill(process.pid, 'SIGKILL');
      };
    }
    syncBuiltinESMExports();
    await w.post('/undo', { id });`;
  const args = ['--input-type=module', '-e', killed, w.root, sha256(room)!];
  assert.equal(spawnSync(process.execPath, args).signal, 'SIGKILL');
  assert.deepEqual(['rooms/mill_yard.json', 'areas/mill/rooms/mill_yard.json'].map(w.read), [
    room,
    room,
  ]);
});

// Break (loka-hcnlh.179): a checkpoint written in place, so a save cut short leaves half of it where the old one stood. The
// fault is a real one: the process may write no file past a few blocks.
test('a checkpoint whose save is cut short keeps what it held', async (t) => {
  const w = world(t);
  const serving = `
    import { serve } from '${PLAY}/live.ts';
    console.log(await serve(0, process.argv[1], 'none.json').port);`;
  const held = '{"steps":[]}\n';
  mkdirSync(join(w.root, 'checkpoints'));
  writeFileSync(join(w.root, 'checkpoints/gate.json'), held);
  const limited = 'ulimit -f 8; exec "$@"';
  const args = [
    '-c',
    limited,
    'sh',
    process.execPath,
    '--input-type=module',
    '-e',
    serving,
    w.root,
  ];
  const server = spawn('sh', args, { stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => server.kill());
  const port = String((await once(server.stdout, 'data'))[0]).trim();
  const body = JSON.stringify({ steps: Array(10_000).fill({ advance: 1 }) });
  const sent = fetch(`http://127.0.0.1:${port}/checkpoints/gate`, { method: 'PUT', body });
  assert.notEqual(await sent.then((r) => r.status, String), 204);
  assert.equal(w.read('checkpoints/gate.json'), held);
});

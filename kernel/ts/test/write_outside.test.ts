// The write path beside another program (docs/system/cartridge.md#author-preview): what it saves while a /new runs is never the
// new thing's, and a kill between two steps of a write loses no file. Public sample worlds, the real `mix loka.new`, real processes.
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; // prettier-ignore
import { once } from 'node:events';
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

/** New person `pip`, and another program's saves while its loka.new stands `at` that stop. */
async function making(w: World, at: 'reads' | 'wrote', saves: Record<string, string>) {
  for (const f of ['reads', 'wrote', 'go-reads', 'go-wrote']) rmSync(join(bin, f), { force: true });
  const made = w.post('/new', { kind: 'npcs', name: 'pip' });
  const other = at === 'reads' ? 'wrote' : 'reads';
  writeFileSync(join(bin, `go-${other}`), '');
  let ended = false; // loka.new may fail before it is there
  void made.catch(() => {}).then(() => (ended = true));
  while (!ended && !existsSync(join(bin, at))) await new Promise((r) => setTimeout(r, 20));
  const save = 'mkdir -p "$(dirname "$1")" && printf %s "$2" > "$1"';
  for (const [rel, bytes] of Object.entries(saves))
    execFileSync('sh', ['-c', save, 'sh', join(w.root, rel), bytes]);
  w.seen(); // the watcher's burst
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

// Break: a New that fails midway leaves some of its files, with no Undo and taken for another program's. The fault is real: its
// folder is read-only.
test('a New whose second file cannot be written leaves none', async (t) => {
  const w = world(t);
  mkdirSync(join(w.root, 'npcs'), { mode: 0o555 });
  await assert.rejects(making(w, 'reads', {}), /EACCES/);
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
